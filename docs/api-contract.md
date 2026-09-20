# Contrato da API — Gestor de Ocorrências

Documento de referência para a implementação do **back-end**. O front-end já
está pronto e consome exatamente estes endpoints.

> **Referência executável:** os Route Handlers em `src/app/api/**` implementam
> este contrato rodando. Em caso de dúvida sobre um formato, rode o projeto e
> chame o endpoint — o comportamento ali é o esperado.
>
> **Tipos:** `src/lib/api/contratos.ts` (DTOs) e `src/lib/domain/types.ts`
> (modelo). São a fonte da verdade; este documento é a prosa que os acompanha.

## Sumário

- [Convenções](#convenções)
- [Regras de negócio](#regras-de-negócio)
- [Endpoints](#endpoints)
- [Modelo de dados](#modelo-de-dados)
- [Como o front troca o mock pela API real](#como-o-front-troca-o-mock-pela-api-real)

---

## Convenções

| Item | Definição |
|---|---|
| Base URL | configurável; o front usa `NEXT_PUBLIC_API_BASE_URL` |
| Formato | JSON em UTF-8 |
| Datas | ISO-8601 com fuso (`2026-09-20T15:30:07.000-03:00`) |
| Autenticação | `Authorization: Bearer <token>` em toda rota que escreve |
| Idioma | campos e enums em português, como no modelo de domínio |

### Formato de erro

Toda resposta de erro usa o mesmo envelope:

```json
{
  "erro": {
    "codigo": "FECHAMENTO_INCOMPLETO",
    "mensagem": "Preencha todos os campos obrigatórios antes de concluir.",
    "campos": [
      { "campo": "hospitaisDestino", "mensagem": "Informe para qual hospital a vítima foi encaminhada." }
    ]
  }
}
```

`campos` é opcional e só aparece em erros de validação. O front usa essa lista
para destacar os campos pendentes.

| Código | HTTP | Quando |
|---|---|---|
| `CREDENCIAIS_INVALIDAS` | 401 | matrícula ou senha incorreta |
| `NAO_AUTENTICADO` | 401 | token ausente, inválido ou expirado |
| `NAO_ENCONTRADO` | 404 | protocolo inexistente |
| `DADOS_INVALIDOS` | 400 / 422 | corpo malformado ou campos de abertura faltando |
| `TRANSICAO_INVALIDA` | 409 | ação incompatível com o status atual |
| `FECHAMENTO_INCOMPLETO` | 422 | APH sem os campos obrigatórios |

---

## Regras de negócio

Estas regras estão implementadas em `src/lib/domain/regras.ts` e **precisam ser
replicadas no servidor** — a validação no cliente é conveniência de UX, nunca
garantia de integridade.

### 1. Protocolo sequencial

Padrão **`AAAA-MM-NNNN`**, com o sequencial reiniciando a cada mês.

```
2026-09-0001   primeira ocorrência de setembro/2026
2026-09-0002   segunda
2026-10-0001   primeira de outubro/2026
```

O número é gerado pelo servidor na criação. O cliente nunca o envia.

> ⚠️ **Concorrência:** duas aberturas simultâneas não podem receber o mesmo
> número. Use uma sequence por ano-mês no banco ou um índice único em
> `ocorrencias.numero` com retry — não calcule com `SELECT MAX(...)` sem lock.

### 2. Ciclo de vida

```
EM_ANDAMENTO ──► AGUARDANDO_RELATORIO ──► CONCLUIDA
```

| Transição | Gatilho |
|---|---|
| — → `EM_ANDAMENTO` | abertura do chamado |
| `EM_ANDAMENTO` → `AGUARDANDO_RELATORIO` | registro do marcador `chegadaQuartel` |
| `AGUARDANDO_RELATORIO` → `CONCLUIDA` | fechamento com APH válido |

Não há transição de volta. Ocorrência concluída não reabre (retorne
`TRANSICAO_INVALIDA`).

### 3. Marcadores temporais encadeados

A ordem é obrigatória e cada marcador só pode ser registrado **uma vez**:

```
saidaGaragem → chegadaLocal → regresso → chegadaQuartel
```

Tentar registrar um marcador cujo anterior ainda não existe deve retornar
`TRANSICAO_INVALIDA`. `abertura` é preenchido automaticamente na criação.

### 4. Trava do fechamento

O botão "Concluir" do front só libera quando **todas** as condições abaixo
passam. O servidor deve reaplicá-las:

| Campo | Regra |
|---|---|
| `houveVitimas` | booleano obrigatório; se `true`, `vitimas` não pode estar vazio |
| `houveObito` | booleano obrigatório; se `true`, ao menos uma vítima com `estado: "OBITO"` |
| `houveEncaminhamentoHospitalar` | booleano obrigatório; se `true`, `hospitaisDestino` não pode estar vazio |
| `houveApoioExterno` | booleano obrigatório; se `true`, `orgaosApoio` não pode estar vazio |
| materiais | `materiaisUtilizados` não vazio **ou** `nenhumMaterialUtilizado: true` — nunca ambos |
| `relatoFinal` | mínimo de **30** caracteres após `trim()` |
| `responsavelMatricula` | obrigatório (assinatura) |

`assinadoEm` é preenchido **pelo servidor** no instante do fechamento; o
cliente não envia esse campo.

### 5. Trilha de auditoria

Toda ação registra automaticamente uma entrada em `auditoria` com a ação
(`ABERTURA`, `MARCADOR_TEMPORAL`, `EDICAO`, `FECHAMENTO`), a descrição, a
matrícula e o nome do bombeiro, e o instante. O cliente nunca escreve nessa
lista.

---

## Endpoints

### `POST /auth/login`

Autentica o bombeiro de plantão. **Não exige token.**

```jsonc
// requisição
{ "identificador": "101234", "senha": "123456" }  // matrícula ou CPF
```

```jsonc
// 200
{
  "token": "<jwt>",
  "usuario": {
    "matricula": "101234",
    "nome": "Cap. Ana Ribeiro",
    "patente": "Capitã",
    "quartel": "3º Batalhão de Bombeiros Militar"
  }
}
```

Erro: `401 CREDENCIAIS_INVALIDAS`.

---

### `GET /ocorrencias`

Lista paginada com os filtros da busca avançada.

| Query param | Tipo | Observação |
|---|---|---|
| `q` | string | busca livre em protocolo, título, descrição, bairro, logradouro e cidade |
| `status` | enum | `EM_ANDAMENTO` · `AGUARDANDO_RELATORIO` · `CONCLUIDA` |
| `natureza` | enum | ver [naturezas](#natureza) |
| `bairro` | string | comparação exata, sem diferenciar maiúsculas |
| `de` | `YYYY-MM-DD` | data de abertura, inclusiva |
| `ate` | `YYYY-MM-DD` | data de abertura, inclusiva |
| `comObito` | `true` | apenas fichas com `aph.houveObito === true` |
| `comApoioPolicial` | `true` | apenas fichas com algum órgão contendo "polícia" |
| `pagina` | int | base 1, padrão `1` |
| `porPagina` | int | padrão `20` |

```jsonc
// 200
{
  "dados": [ /* Ocorrencia[] */ ],
  "total": 58,        // total ANTES da paginação
  "pagina": 1,
  "porPagina": 20
}
```

Ordenação padrão: **abertura decrescente** (mais recentes primeiro).

---

### `POST /ocorrencias` 🔒

Abre o chamado e despacha a guarnição.

```jsonc
// requisição
{
  "origem": "RADIO",
  "natureza": "INCENDIO_RESIDENCIAL",
  "gravidade": "ALTA",
  "titulo": "Incêndio em residência",
  "descricaoInicial": "Chamado recebido via rádio…",
  "solicitante": { "nome": "Maria", "telefone": "(34) 99999-0000" },
  "endereco": {
    "cep": "38400-000",
    "logradouro": "Rua das Acácias",
    "numero": "100",
    "complemento": "Fundos",
    "bairro": "Centro",
    "cidade": "Uberlândia",
    "uf": "MG",
    "pontoReferencia": "Próximo ao posto"
  },
  "viaturasIds": ["vtr-01"],
  "equipeIds": ["bm-01", "bm-03"]
}
```

Obrigatórios: `titulo`, `endereco.logradouro`, `endereco.bairro` e ao menos
uma viatura em `viaturasIds`.

**`201`** com a `Ocorrencia` criada (status `EM_ANDAMENTO`, `numero` gerado e
`marcadores.abertura` preenchido). Erros: `401`, `422 DADOS_INVALIDOS`.

---

### `GET /ocorrencias/{numero}`

Ficha completa pelo protocolo. **`200`** com a `Ocorrencia`, ou
`404 NAO_ENCONTRADO`.

> `{numero}` é o protocolo (`2026-09-0001`), não um id interno. Ele é o
> identificador que o bombeiro digita e lê no rádio.

---

### `POST /ocorrencias/{numero}/marcadores` 🔒

Registra um horário informado via rádio.

```jsonc
// requisição
{
  "marcador": "saidaGaragem",       // saidaGaragem | chegadaLocal | regresso | chegadaQuartel
  "registradoEm": "2026-09-20T15:32:00-03:00"   // opcional; ausente = agora
}
```

**`200`** com a `Ocorrencia` atualizada. Registrar `chegadaQuartel` também
muda o status para `AGUARDANDO_RELATORIO`.

Erros: `404`, `409 TRANSICAO_INVALIDA` (fora de ordem, repetido, ou ficha já
concluída).

---

### `POST /ocorrencias/{numero}/fechamento` 🔒

Preenchimento final obrigatório. Só aceito quando o status é
`AGUARDANDO_RELATORIO`.

```jsonc
// requisição — AtendimentoAPH sem `assinadoEm`
{
  "houveVitimas": true,
  "vitimas": [
    { "id": "v1", "nome": "João", "idade": 42, "sexo": "M", "estado": "FERIDA_GRAVE", "hospitalDestino": "Hospital Regional" }
  ],
  "houveObito": false,
  "houveEncaminhamentoHospitalar": true,
  "hospitaisDestino": ["Hospital Regional"],
  "houveApoioExterno": true,
  "orgaosApoio": ["Polícia Militar"],
  "materiaisUtilizados": [
    { "id": "m1", "nome": "Água", "quantidade": 3000, "unidade": "L" }
  ],
  "nenhumMaterialUtilizado": false,
  "relatoFinal": "Guarnição combateu as chamas com duas linhas de mangueira…",
  "responsavelMatricula": "101234",
  "responsavelNome": "Cap. Ana Ribeiro"
}
```

**`200`** com a `Ocorrencia` concluída. Erros: `404`,
`409 TRANSICAO_INVALIDA`, `422 FECHAMENTO_INCOMPLETO` (com `campos`
detalhando cada pendência).

---

### `GET /dashboard`

Indicadores e séries dos gráficos.

```jsonc
// 200
{
  "totais": {
    "emAndamento": 3, "aguardandoRelatorio": 2, "concluidas": 53,
    "noMes": 15, "comObito": 6, "comApoioPolicial": 30
  },
  "tempoMedioRespostaMin": 18,     // abertura → chegadaLocal; null se não houver dados
  "tempoMedioEmpenhoMin": 116,     // abertura → chegadaQuartel
  "porStatus":   [{ "chave": "CONCLUIDA", "label": "Concluída", "total": 53 }],
  "porNatureza": [{ "chave": "RESGATE_VEICULAR", "label": "Resgate veicular", "total": 13 }],
  "porOrigem":   [{ "chave": "RADIO", "label": "Rádio", "total": 20 }],
  "porBairro":   [{ "chave": "Centro", "label": "Centro", "total": 8 }],
  "porDia": [
    { "data": "2026-08-22", "abertas": 2, "concluidas": 2 }
  ]
}
```

Detalhes esperados pelo front:

- `porDia` traz **30 dias corridos**, incluindo dias com zero ocorrências —
  senão a linha do gráfico fica com buracos.
- `porBairro` vem limitado aos **6 maiores**.
- As listas `porX` vêm ordenadas por `total` decrescente.
- Os tempos médios são em **minutos inteiros**, ou `null` quando não há
  marcadores suficientes para calcular.

---

### `GET /catalogos`

Tabelas de domínio usadas pelos formulários (viaturas, bombeiros, hospitais,
órgãos de apoio, materiais e bairros). No MVP o front usa constantes locais;
no sistema definitivo estas listas devem vir daqui.

---

## Modelo de dados

Sugestão de tabelas relacionais, alinhada ao que o README pedia:

| Tabela | Conteúdo |
|---|---|
| `ocorrencias` | dados do chamado, endereço, status, marcadores temporais |
| `equipes_viaturas` | vínculo N:N entre ocorrência, viaturas e bombeiros |
| `atendimento_aph` | preenchimento final, vítimas, materiais, relato, assinatura |
| `usuarios_bombeiros` | matrícula, nome, patente, credenciais |
| `auditoria_ocorrencias` | trilha de quem abriu, alterou e fechou cada ficha |

### Enums

#### Status
`EM_ANDAMENTO` · `AGUARDANDO_RELATORIO` · `CONCLUIDA`

#### Origem
`RADIO` · `TELEFONE` · `PRESENCIAL` · `APP_190`

#### Natureza
`INCENDIO_RESIDENCIAL` · `INCENDIO_VEICULAR` · `INCENDIO_VEGETACAO` ·
`RESGATE_VEICULAR` · `ATENDIMENTO_PRE_HOSPITALAR` · `SALVAMENTO_ALTURA` ·
`SALVAMENTO_AQUATICO` · `CAPTURA_ANIMAL` · `PRODUTO_PERIGOSO` ·
`DESABAMENTO` · `OUTROS`

#### Gravidade
`BAIXA` · `MEDIA` · `ALTA` · `CRITICA`

#### Estado da vítima
`ILESA` · `FERIDA_LEVE` · `FERIDA_GRAVE` · `OBITO`

---

## Como o front troca o mock pela API real

Nenhuma tela precisa mudar. Basta configurar duas variáveis:

```bash
NEXT_PUBLIC_API_MODE=http
NEXT_PUBLIC_API_BASE_URL=https://api.exemplo.gov.br
```

O `src/lib/api/client.ts` passa então a fazer `fetch` real, enviando o token
no header `Authorization`. Enquanto isso não acontece, ele resolve tudo
localmente sobre o `localStorage`.

### Pontos de atenção para a migração

1. **CORS** — liberar a origem do front e o header `Authorization`.
2. **Sessão** — o MVP guarda o token no `localStorage`. Em produção, prefira
   cookie `httpOnly` + `SameSite`, e mova a guarda de rota do
   `src/app/(app)/layout.tsx` para um `middleware.ts`.
3. **Paginação** — o campo `total` precisa ser a contagem antes do recorte da
   página, senão a contagem de resultados da tela de consulta fica errada.
4. **Acentuação** — os filtros `q` e `bairro` recebem texto acentuado; garanta
   a decodificação correta da query string e, no banco, comparação
   `unaccent`/case-insensitive.
