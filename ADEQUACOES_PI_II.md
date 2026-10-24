# Adequações do PI II após o teste com a comunidade

Registro técnico: 23/10/2026. Base: requisitos fornecidos pelo grupo e Plano_Conclusao_PI_II_Bombeiros_2026.pdf. Este documento não substitui o relatório acadêmico nem a avaliação do orientador.

## Solicitações implementadas

| Requisito | Implementação | Aceite |
| --- | --- | --- |
| CPF e RG da vítima | Campos opcionais, preservados no relatório, consulta e impressão. CPF validado no frontend e na API; RG textual até 30 caracteres. | Salvar, consultar e imprimir documentos fictícios; repetir sem documentos. CPF inválido deve impedir conclusão. |
| Nome do hospital | Seleção existente e campo livre de até 200 caracteres. | Informar unidade fora do catálogo e conferir após salvar. |
| Descrição do apoio | Campo por órgão selecionado, por exemplo número de viatura. | Salvar dois órgãos com descrições diferentes e conferir a consulta. |
| UF predefinida | Lista fechada com 26 estados e DF; API rejeita siglas inexistentes. | Usar teclado para selecionar UF; requisição com XX deve retornar 400. |
| Materiais utilizados | Seção removida do fechamento e da visualização do relatório; não é mais requisito para concluir. Registros antigos permanecem armazenados. | Concluir relatório sem preencher materiais; conferir ficha antiga sem exibir a seção. |

CPF verifica formato e dígitos, não identidade. Dados pessoais são opcionais para permitir vítima não identificada. Usar somente informações fictícias na avaliação. Materiais foram removidos do formulário após esclarecimento do solicitante; a API mantém os campos legados opcionais para compatibilidade com dados já gravados.

Os novos dados reutilizam o armazenamento JSON existente: não há nova migration para estes campos. Descrições de apoio são armazenadas como `Órgão — descrição`, mantendo o contrato de lista de textos; não são um campo independente para análises. Hospital é registrado na lista geral da ocorrência, sem associação individual obrigatória por vítima.

## Correspondência com os requisitos acadêmicos

| Item | Evidência no projeto | O que registrar no relatório |
| --- | --- | --- |
| Framework web e Javascript | Next.js, React e TypeScript compilado para JavaScript | Arquitetura e exemplos do fluxo |
| Banco de dados | EF Core; PostgreSQL no Azure e SQLite local | Modelo, persistência e justificativa |
| API | ASP.NET Core; contrato openapi.yaml; cliente HTTP | Endpoints, autenticação e integração. Confirmar com orientador a interpretação do requisito de API própria. |
| Nuvem | Frontend e API em App Service, banco PostgreSQL | Evidências da versão publicada e teste completo após nova publicação |
| Controle de versão | Repositório Git e GitHub | Fazer revisão, commit e push das alterações; identificar commit avaliado |
| Acessibilidade | Rótulos, controles nativos e atalho para pular ao conteúdo principal | Teste manual de teclado, foco, zoom, contraste e leitor de tela; sem alegação de conformidade integral |
| Testes | Script de integração HTTP, regras, permissões e persistência; lint e TypeScript | Comandos, resultado esperado/obtido, ambiente, data e falhas corrigidas |
| Análise de dados (opcional) | Dashboard de totais e distribuições | Interpretar apenas resultados reais ou explicitamente simulados |

## Verificação técnica executada

Em 23/10/2026, o script `backend/GestorOcorrencias.Api/scripts/testar-fluxo-local.ps1` passou em 53 verificações usando API real e SQLite temporário isolado. Inclui autenticação, autorização, sequência de marcadores, protocolo, concorrência, persistência, UF inválida, CPF inválido e recuperação dos novos campos. Também passaram ESLint e `tsc --noEmit`.

```powershell
pwsh -NoProfile -File .\backend\GestorOcorrencias.Api\scripts\testar-fluxo-local.ps1
npm run lint
npx tsc --noEmit
```

Esses resultados não comprovam automaticamente a execução no PostgreSQL ou no navegador publicado. Não houve publicação no Azure nesta rodada.

## Aceite manual antes da próxima avaliação

1. Publicar backend e frontend a partir do mesmo commit revisado. Confirmar `/health/live` e `/health/ready` com 200 e `/dashboard` sem token com 401.
2. Como Plantonista, abrir uma ocorrência fictícia e registrar os quatro marcadores; como Bombeiro, concluir com CPF/RG, hospital livre e descrição de apoio. Reabrir a ficha e imprimir.
3. Repetir com vítima não identificada e documentos vazios. Repetir sem encaminhamento e sem apoio; conferir ausência dos dados desmarcados.
4. Testar CPF incorreto, UF inexistente via API e perfil sem permissão; conferir mensagens e ausência de gravação indevida.
5. Percorrer login, abertura e fechamento somente com Tab, Shift+Tab, Enter e Espaço. Conferir atalho ao conteúdo, foco visível, rótulos, mensagens de erro e ausência de bloqueios. Conferir zoom de 200%, tela pequena, contraste e leitura dos controles com leitor de tela.
6. Registrar data, versão, ambiente, tarefa, resultado esperado/obtido e evidência sem dados reais. Coletar feedback: campo ausente? termo confuso? informação dispensável? tarefa demorada? Priorizar e justificar cada decisão.

## Pendências fora do código

Registrar participantes por papel, contexto da atividade, tarefas e feedback real da comunidade; obter as autorizações previstas no AVA; atualizar relatório, referências e evidências; preparar vídeo e avaliação colaborativa. Não inventar resultados de acessibilidade ou avaliação comunitária. As adequações implementadas ainda precisam de confirmação dos profissionais do quartel.

## Suíte ampliada das novas implementações

Em 23/10/2026 passaram 17 testes unitários de regras e 83 verificações de integração da API. A suíte inclui documentos opcionais, CPF formatado e inválido, limites de RG/hospital/apoio, persistência de descrições distintas e conclusão sem materiais. Consulte TESTES_NOVAS_IMPLEMENTACOES.md para execução e roteiro manual. O número anterior de 53 verificações registra a rodada anterior, antes desta ampliação.

## Adequações de acessibilidade

Implementados agrupamento semântico, erros associados, foco previsível, navegação por teclado, tabelas equivalentes aos gráficos, contraste de bordas/foco, revisão antes de assinar, aviso de expiração e rascunhos por usuário/aba. Consulte ACESSIBILIDADE_NBR17225.md para evidências e pendências. A suíte unitária passou a ter 27 testes; a API mantém 83 verificações.
