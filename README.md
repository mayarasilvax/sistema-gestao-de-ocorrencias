# Gestor de Ocorrências — Corpo de Bombeiros

Front-end do sistema integrado de registro e consulta de ocorrências do Corpo
de Bombeiros. Acompanha a emergência desde o momento em que o rádio toca até a
entrega da ficha final preenchida.

> **Escopo:** este repositório é **somente front-end**. O back-end ainda não
> foi desenvolvido — os dados são mockados no navegador e o contrato esperado
> da API está documentado em [`docs/api-contract.md`](docs/api-contract.md).

## Sumário

- [Como rodar](#como-rodar)
- [O que o sistema faz](#o-que-o-sistema-faz)
- [Telas](#telas)
- [Arquitetura](#arquitetura)
- [Stack](#stack)
- [Deploy](#deploy)
- [Documentação](#documentação)

## Como rodar

```bash
npm install
npm run dev
```

Acesse <http://localhost:3000>.

### Acesso de demonstração

A autenticação é simulada. Use qualquer matrícula do catálogo de bombeiros com
uma senha de 4 caracteres ou mais:

| Matrícula | Senha | Bombeiro |
|---|---|---|
| `101234` | `123456` | Cap. Ana Ribeiro |
| `101236` | `123456` | Sgt. Paulo Teixeira |

A tela de login tem um atalho que preenche essas credenciais.

### Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | ambiente de desenvolvimento |
| `npm run build` | build de produção |
| `npm run start` | sobe o build de produção |
| `npm run lint` | ESLint |

## O que o sistema faz

Uma ocorrência percorre três estados, e a passagem entre eles é controlada:

```
EM ANDAMENTO ──────► AGUARDANDO RELATÓRIO ──────► CONCLUÍDA
   abertura          chegada ao quartel            APH validado
```

1. **Abertura** — o chamado chega (rádio, telefone, presencial ou app) e vira
   uma ficha com protocolo automático no padrão `AAAA-MM-NNNN`
   (ex.: `2026-09-0001`, com o sequencial reiniciando todo mês).
2. **Rua** — o plantonista registra os horários informados via rádio com um
   clique: saída da garagem, chegada ao local, regresso e chegada ao quartel.
   A ordem é encadeada — não dá para marcar a chegada antes da saída.
3. **Fechamento** — quando a guarnição volta, a ficha passa a aguardar o
   relatório. Ela **só é concluída** depois que o bombeiro preenche óbito,
   hospital de destino, apoio de outros órgãos, materiais gastos e o relato
   final assinado. O botão "Concluir" fica travado até lá, com a lista de
   pendências visível na tela.

Toda ação alimenta uma **trilha de auditoria** com quem fez, o quê e quando.

## Telas

| Rota | Tela |
|---|---|
| `/login` | Identificação do plantonista (matrícula/CPF + senha) |
| `/` | Início: atalhos, indicadores e gráficos do plantão |
| `/ocorrencias/nova` | Registro de chamado e despacho rápido |
| `/ocorrencias` | Central de ocorrências e marcadores temporais |
| `/ocorrencias/{numero}` | Ficha completa, linha do tempo e auditoria |
| `/ocorrencias/{numero}/fechamento` | Preenchimento final e APH (obrigatório) |
| `/consulta` | Busca avançada e geração de PDF/certidão |
| `/dashboard` | Painel operacional completo |

A geração de PDF usa a caixa de impressão do navegador, com folha de estilo
dedicada (`@media print`) que remove a navegação e os botões.

## Arquitetura

### A camada de mock

O ponto central do projeto: **a regra de negócio é escrita uma vez só** e roda
em dois lugares.

```
                  src/lib/mock/handlers.ts
                  (regra de negócio, pura)
                           │
            ┌──────────────┴──────────────┐
            ▼                             ▼
   repositório em memória        repositório localStorage
            │                             │
            ▼                             ▼
     src/app/api/**              src/lib/api/client.ts
   (contrato HTTP real)            (usado pelas telas)
```

- **`src/app/api/**`** — Route Handlers que implementam o contrato HTTP de
  verdade. Servem como *referência executável* para quem for construir o
  back-end: é possível chamar os endpoints com `curl` e ver o comportamento
  esperado, incluindo os códigos de erro.
- **`src/lib/api/client.ts`** — o que as telas usam. Em modo `mock` resolve
  localmente sobre o `localStorage`, então a demo persiste os dados entre
  recarregamentos e funciona na Vercel (onde funções serverless são stateless
  e um store em memória no servidor se perderia entre requisições).

Nenhuma regra fica duplicada entre os dois caminhos.

### Plugando o back-end real

Não é preciso mexer em nenhuma tela — apenas configurar:

```bash
NEXT_PUBLIC_API_MODE=http
NEXT_PUBLIC_API_BASE_URL=https://api.exemplo.gov.br
```

Veja [`.env.example`](.env.example).

### Organização

```
src/
├── app/
│   ├── (app)/           telas autenticadas (início, ocorrências, consulta, dashboard)
│   ├── api/             Route Handlers — o contrato HTTP executável
│   └── login/           tela de acesso
├── components/
│   ├── comuns/          cartão de seção, selo de status, formatadores
│   ├── graficos/        gráficos e indicadores (Recharts)
│   ├── layout/          cabeçalho e navegação
│   ├── ocorrencias/     marcadores, linha do tempo, bloco de APH
│   ├── sessao/          provedor de sessão
│   └── ui/              componentes shadcn/ui
└── lib/
    ├── api/             contratos (DTOs), cliente e sessão
    ├── domain/          tipos, catálogos e regras de negócio
    ├── hooks/           carregamento de dados
    └── mock/            handlers, repositórios e massa de demonstração
```

### Sobre os gráficos

As cores passaram por validação automatizada de **faixa de luminosidade, piso
de croma, separação para daltonismo (protanopia/deuteranopia) e contraste**,
em modo claro e escuro. Duas consequências de design:

- Gráficos de contagem por natureza, bairro ou origem são **série única** e
  usam uma cor só — colorir cada barra de um tom diferente gastaria o canal de
  identidade para recodificar o que o comprimento da barra já mostra.
- O gráfico de status usa a **paleta reservada de estado**, sempre acompanhada
  de rótulo e valor, para que a leitura nunca dependa apenas da cor.

## Stack

| Camada | Escolha |
|---|---|
| Framework | Next.js 16 (App Router) |
| Linguagem | TypeScript |
| Estilo | Tailwind CSS v4 |
| Componentes | shadcn/ui (Base UI) |
| Gráficos | Recharts |
| Formulários | React Hook Form + Zod |
| Ícones | Lucide |

O visual segue os mockups aprovados: cabeçalho vermelho-bombeiro, fundo
cinza-azulado e cartões brancos com faixa vermelha à esquerda. Há suporte a
modo escuro, com degraus de cor próprios (não é a inversão automática do tema
claro).

## Deploy

Projeto pronto para a Vercel: importe o repositório e faça o deploy sem
configuração adicional. Em modo mock não há variáveis obrigatórias.

## Documentação

| Documento | Conteúdo |
|---|---|
| [`docs/api-contract.md`](docs/api-contract.md) | **Contrato completo da API** — endpoints, payloads, erros e regras que o back-end precisa implementar |
| [`docs/escopo-funcional.md`](docs/escopo-funcional.md) | Escopo original do sistema, como levantado |
