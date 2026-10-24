# Acessibilidade — adequações do Gestor de Ocorrências

Referência adotada pelo projeto: [ABNT NBR 17225:2025](https://mwpt.com.br/wp-content/uploads/2025/04/ABNT-NBR-17225-Acessibilidade-Digital.pdf). Este registro relaciona mudanças do código e evidências de teste; não constitui certificação integral da norma.

## Implementações

| Área e itens de referência | Mudança no sistema | Onde conferir |
| --- | --- | --- |
| Teclado e foco: 5.1; navegação: 5.7 | Foco com contorno sólido; contraste próprio no cabeçalho; foco no título ao trocar de página; atalho ao conteúdo; filtros de status como botões de seleção nativos | Layout autenticado, CSS global, central |
| Formulários: 5.9.3, 5.9.6–5.9.10 | Perguntas Sim/Não com rádios em fieldset/legend; grupos por vítima; campos obrigatórios e opcionais identificados; erros associados por aria-describedby; campos inválidos identificados; resumo com links para correção | Abertura e fechamento |
| Alterações dinâmicas: 5.13.8 | Inclusão/remoção de vítima anunciada; foco no nome ao incluir e na vítima restante ao remover; contagem de pendências e resultados anunciada; carregamento com texto | Fechamento, central e consulta |
| Contraste: 5.11 | Bordas de entrada mais escuras no tema claro; ajuste correspondente no escuro; foco sólido e alvos principais de 44 pixels na escala padrão | CSS global e botões |
| Gráficos: 5.2.4; tabelas: 5.6 | Todos os tipos de gráficos têm dados equivalentes em tabela com título e cabeçalhos; gráficos visuais não geram paradas redundantes de teclado | Início e dashboard |
| Apresentação e texto: 5.10, 5.12 | Navegação quebra linhas; títulos sem truncamento nas regiões principais; botões permitem quebra; campos e grupos cabem em tela estreita; parágrafos limitados a 80ch; respeito à preferência de movimento reduzido e cores forçadas | CSS, cabeçalho e componentes comuns |
| Autenticação: 5.9.18 | Autocomplete preservado; colar senha permitido; controle para mostrar/ocultar; botão Renovar acesso e aviso nos dois minutos finais da sessão HTTP | Login, rodapé, provedor da sessão |
| Tempo e reautenticação: 5.16.2 e recomendação 5.16.5 | Renovação por novo login e retorno ao endereço anterior; rascunho de abertura e fechamento recuperável pela mesma conta | Sessão e hook de rascunhos |
| Prevenção de erro: 5.9.11–5.9.12 | Etapa de revisão com confirmação explícita antes da assinatura definitiva do relatório | Fechamento |
| Semântica: 5.3, 5.4, 5.13 | Idioma pt-BR e títulos únicos preservados; seções nomeadas; navegação estilizada com links nativos; notificações nomeadas em português | Layouts e componentes comuns |

A duração do JWT continua sendo validada pela API. A interface não renova nem aceita um token expirado: solicita autenticação novamente.

## Rascunhos e privacidade

O navegador guarda somente os campos do formulário no sessionStorage da própria aba, separados por matrícula, tipo de formulário e protocolo. Senha e JWT não são incluídos no rascunho. A restauração considera validade de 24 horas desde a última edição. Sair explicitamente remove todos os rascunhos da aba; confirmar o relatório remove o respectivo rascunho. O fechamento também oferece Apagar rascunho com confirmação. Renovar acesso e expiração preservam os campos para a mesma conta. Outro usuário não recebe o destino de retomada nem o rascunho anterior.

Se o armazenamento estiver bloqueado ou sem espaço, o formulário continua funcionando em memória; atualizar ou fechar a aba poderá perder esse conteúdo. Na avaliação acadêmica, use dados fictícios.

## Verificações executadas em 23–24/10/2026

- `npm test`: 27 testes unitários aprovados, incluindo validação de CPF, idade e estados do aviso de expiração.
- `npm run test:api`: 83 verificações de integração aprovadas com banco SQLite temporário. Preserva as verificações de papéis e autenticação da API.
- `npm run lint`: aprovado sem erros ou avisos.
- Build de produção aprovado após permitir o download das fontes já utilizadas pelo projeto.
- Navegador interno, modo mock: abertura fictícia completa, sequência de marcadores, fechamento com revisão/assinatura e consulta do resultado executados.
- Rascunhos: campos da abertura e fechamento recuperados após atualizar; fechamento recuperado no endereço anterior após Renovar acesso e novo login com a mesma conta.
- Teclado: setas alternaram os rádios Sim/Não; Enter abriu a tabela de dados do gráfico; foco no título de página, no nome da vítima adicionada, no resumo de pendências e no CPF por link verificado na árvore de acessibilidade.
- Formulário de fechamento em quadro de 320 pixels e texto a 200%: área útil de 305 pixels devido à barra vertical, scrollWidth de 305, sem transbordamento horizontal. A correção incluiu botões e menu com quebra de linha.
- Paleta calculada: borda clara sobre branco 4,08:1; borda escura sobre a superfície escura 5,89:1; foco vermelho sobre branco e branco sobre o cabeçalho 6,78:1. São medições dos pares de cores, não uma auditoria de todas as combinações de estados.

As verificações de interface em modo mock não comprovam a versão publicada no Azure. Os testes HTTP locais usam API real e SQLite separadamente.

## Roteiro de aceite manual complementar

| ID | Ação | Resultado esperado | Situação desta rodada |
| --- | --- | --- | --- |
| A11Y-01 | Tab desde o início, acionar Pular para conteúdo | Foco chega ao conteúdo sem percorrer o menu | Implementado; confirmar em NVDA |
| A11Y-02 | Usar setas no Sim/Não e Espaço em caixas de seleção | Escolha muda por teclado com pergunta e seleção compreensíveis | Rádios verificados no navegador |
| A11Y-03 | Adicionar duas vítimas e remover uma | Foco permanece previsível e alteração é anunciada | Inclusão/remoção e foco na inclusão verificados; confirmar foco após remoção e leitura falada |
| A11Y-04 | CPF inválido e botão Revisar | Resumo recebe foco; link leva ao CPF; mensagem oferece correção | Verificado no navegador |
| A11Y-05 | Enviar abertura sem dados | Resumo de erros e campos associados | Erros verificados no navegador; foco ajustado para resumo |
| A11Y-06 | Abrir as tabelas dos gráficos com Enter | Títulos, cabeçalhos e valores acessíveis | Série diária verificada; repetir em leitor de tela para todas |
| A11Y-07 | Preencher rascunho, renovar acesso e autenticar com a mesma conta | Retorna ao formulário com dados preservados | Verificado no fechamento |
| A11Y-08 | Repetir com conta diferente | Não exibe nem restaura dados da conta anterior | Separação implementada; conferir manualmente |
| A11Y-09 | Sair e entrar novamente | Rascunhos da aba apagados | Implementado; conferir manualmente |
| A11Y-10 | Observar os dois minutos finais de uma sessão HTTP | Aviso compreensível e opção de novo login | Limites cobertos por teste unitário; conferir aviso em sessão real |
| A11Y-11 | Tela estreita e texto 200% | Sem perda de controles nem rolagem horizontal do formulário | Fechamento verificado; repetir nas demais telas |
| A11Y-12 | Aplicar espaçamento personalizado: linha 1,5; parágrafo 2em; letras 0,12em; palavras 0,16em | Conteúdo sem cortes ou sobreposição | Pendente de avaliação manual |
| A11Y-13 | Ativar cores forçadas/alto contraste do Windows e movimento reduzido | Foco, estados e controles perceptíveis | Suporte implementado; confirmar no sistema operacional |
| A11Y-14 | Concluir e imprimir ocorrência fictícia | Confirmação anterior ao envio; consulta e impressão legíveis | Conclusão verificada; impressão deve ser repetida pelo grupo |

Para registrar a evidência, anote data, versão/commit, ambiente, navegador, tecnologia assistiva, ID do caso, resultado observado e captura. A avaliação falada com NVDA e a verificação dos requisitos restantes da norma são necessárias antes de declarar conformidade integral.

A implementação dos agrupamentos e avisos segue também as orientações do W3C: [grupos de campos](https://www.w3.org/WAI/tutorials/forms/grouping/), [mensagens de formulários](https://www.w3.org/WAI/tutorials/forms/notifications/) e [avaliação inicial](https://www.w3.org/WAI/test-evaluate/preliminary/).
