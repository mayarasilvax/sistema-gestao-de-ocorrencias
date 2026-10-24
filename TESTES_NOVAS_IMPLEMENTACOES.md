# Testes das novas implementações — PI II

## Executar os testes automatizados

Abra o PowerShell na raiz do repositório. Pré-requisitos: dependências Node instaladas (`npm ci`), .NET SDK 10, dotnet-ef 10 e dependências .NET restauradas. Não precisa configurar JWT ou senhas para a suíte da API: ela gera credenciais temporárias.

```powershell
npm test
npm run test:api
```

`npm test`: 27 testes unitários das regras usadas pelo formulário. Compila apenas os módulos de domínio para `.test-build`, ignorada pelo Git; usa o executor de testes do Node, sem nova dependência.

`npm run test:api`: 83 verificações de integração HTTP, incluindo o fluxo anterior e novos cenários. O script inicia sua própria API em porta livre e usa SQLite temporário. Não usa o banco manual nem o Azure. Se o build indicar arquivo em uso, pare a API manual com Ctrl+C e execute novamente.

A suíte da API informa o diretório dos logs e do arquivo `resultado-testes.json`. Esse JSON inclui horário, ambiente, resultado individual, total aprovado e se a execução terminou. `concluido: false` indica execução incompleta, mesmo que as verificações anteriores tenham passado. Um erro interrompe a suíte e deve ser investigado antes do aceite.

Verificação complementar de compilação e análise estática (detecta também imports ausentes, como Plus e Trash2):

```powershell
npx tsc --noEmit
npm run lint
```

## Cobertura automatizada

| Requisito | Regras do frontend | API e persistência |
| --- | --- | --- |
| CPF | Com/sem pontuação, ausente/vazio, dígito incorreto, repetido, curto, letras, erro na segunda vítima | Formatos válidos persistidos; inválidos rejeitados com 400; tentativa inválida não conclui ocorrência |
| RG | Documento opcional no fechamento | Texto com letras e pontuação persistido; limite de 30 aceito e 31 rejeitado |
| Hospital livre | Nome fora do catálogo aceito; encaminhamento sem hospital bloqueado | Nome fora do catálogo persistido; branco e 201 caracteres rejeitados; 200 aceitos |
| Detalhes de apoio | Órgãos com descrições aceitos; apoio sem órgão bloqueado | Duas descrições distintas recuperadas; branco e 401 caracteres rejeitados; 400 aceitos no texto completo |
| UF | Catálogo com 27 opções únicas, incluindo DF | XX rejeitado; mg aceito e normalizado para MG |
| Materiais removidos | Fechamento sem os dois campos antigos permitido | Relatório concluído sem enviar propriedades de materiais |
| Fluxo existente | Fechamento sem vítimas permitido | JWT, perfis, sequência, auditoria, filtros, dashboard, concorrência e CORS continuam verificados |

A suíte usa nomes fictícios e CPF apenas como massa para verificar dígitos, sem associação a identidade. Não utilize documentos reais.

## Roteiro manual no navegador

Use a API e o frontend locais já configurados. Após publicar a nova versão, repita os casos no Azure e registre o commit implantado. Os testes automatizados acima não verificam PostgreSQL, layout, impressão nem comportamento do navegador.

Preparação: identificar URL, data, versão/commit e navegador; usar as contas fictícias de Plantonista (101235) e Bombeiro (101234), com as senhas do ambiente. Criar uma ocorrência, registrar os quatro marcadores e abrir o relatório como Bombeiro. Repetir a preparação quando um caso exigir uma nova ocorrência, pois uma ficha concluída não pode ser fechada novamente.

| ID | Passos | Resultado esperado |
| --- | --- | --- |
| UI-01 | Na abertura, selecionar UF com mouse e teclado | Lista oferece 26 estados e DF; não permite texto arbitrário |
| UI-02 | No fechamento, marcar vítimas, adicionar duas e remover uma | Botões funcionam sem erro; permanece somente a vítima esperada |
| UI-03 | Preencher CPF 52998224725 e RG 00TESTE-X; em outra ocorrência usar 529.982.247-25 | Ambos formatos válidos permitem conclusão; consulta e impressão preservam os dados |
| UI-04 | Informar 11111111111, depois 52998224724 | Mensagem de CPF inválido; conclusão bloqueada. Corrigir o valor remove a pendência |
| UI-05 | Adicionar duas vítimas; deixar CPF inválido apenas na segunda | Validação identifica a pendência; removê-la ou corrigir o CPF libera esse requisito |
| UI-06 | Deixar nome, CPF e RG da vítima sem preencher, mantendo o estado | Vítima não identificada permite concluir; nenhum documento é inventado |
| UI-07 | Marcar encaminhamento e preencher Hospital Fictício de Testes fora da lista | Nome livre permite concluir e aparece na consulta e impressão |
| UI-08 | Marcar encaminhamento sem escolher/preencher hospital | Pendência de hospital aparece e impede concluir |
| UI-09 | Preencher hospital, marcar que não houve encaminhamento e voltar a marcar sim | Nome anterior foi limpo; exige informar o destino novamente |
| UI-10 | Selecionar dois órgãos; informar Viatura TESTE-01 e Equipe TESTE-02 | Cada descrição acompanha o órgão correto na consulta e impressão |
| UI-11 | Marcar apoio sem selecionar órgão | Pendência de órgão aparece e impede concluir |
| UI-12 | Preencher encaminhamento e apoio; depois marcar ambos como não e concluir | Consulta não mostra hospital/apoio desmarcados |
| UI-13 | Concluir com os demais requisitos válidos | Seção de materiais não aparece no formulário nem na ficha; não há pendência de materiais |
| UI-14 | Após salvar, atualizar a página e entrar novamente com a outra conta | Dados continuam disponíveis e assinatura corresponde ao Bombeiro autenticado |
| UI-15 | Abrir impressão com Ctrl+P | CPF, RG, hospital e descrições aparecem legíveis; materiais não aparecem; conferir que não há cortes |
| UI-16 | Usar Tab, Shift+Tab, Enter e Espaço no login, abertura e fechamento | Atalho ao conteúdo, foco visível, seleção de UF, adicionar/remover vítima e mensagens acessíveis; sem bloqueio de teclado |
| UI-17 | Usar zoom de 200% e largura de celular | Campos, erros e botões continuam legíveis e utilizáveis; conferir impressão separadamente |
| UI-18 | Tentar abrir relatório como Plantonista e como usuário desconectado | Acesso controlado; API não permite fechamento sem perfil autorizado |

## Ficha de execução e evidência

Copie o modelo para cada rodada. Preencha apenas resultados realmente observados.

- Data/hora:
- Responsável/papel:
- Ambiente e URL (local ou Azure):
- Commit/versão:
- Navegador:
- ID do teste:
- Protocolo fictício utilizado:
- Resultado esperado:
- Resultado observado:
- Situação: aprovado / reprovado / não executado
- Evidência: nome da captura, vídeo ou arquivo JSON
- Problema e decisão do grupo:

Para o relatório, classifique `npm test` como testes unitários de regras, `npm run test:api` como integração HTTP com persistência e os casos UI como testes funcionais manuais, incluindo acessibilidade. A avaliação com profissionais registra também usabilidade e aceitação. Não declare cobertura de acessibilidade completa apenas por executar estes passos.

## Execução técnica registrada

Em 23–24/10/2026: 27 testes unitários aprovados e 83 verificações de integração aprovadas em API local com SQLite temporário. A validação manual dos novos campos foi relatada pelo responsável pelo projeto; a matriz acima fica disponível para nova execução documentada. O fluxo publicado no Azure deve ser validado após a publicação desta versão.

A rodada de acessibilidade acrescentou testes de aviso de expiração e correção de idade. O fechamento passou a usar os botões Revisar e concluir ocorrência e Confirmar e assinar. Consulte ACESSIBILIDADE_NBR17225.md para os novos casos de teclado, rascunho e apresentação.
