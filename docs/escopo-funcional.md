1.⁠ ⁠O sistema é um Gestor de Ocorrências para o Quartel do Corpo de Bombeiros. Ele acompanha a emergência desde a hora que o rádio toca até a entrega da ficha final preenchida.
2.⁠ ⁠A ocorrência nasce como EM ANDAMENTO assim que é criada (gerando um número automático tipo 2026-09-0001).
3.⁠ ⁠A guarnição vai para a rua e o plantonista registra os tempos via rádio.
4.⁠ ⁠Quando as viaturas voltam, o status muda para AGUARDANDO RELATÓRIO.
5.⁠ ⁠A ocorrência só muda para CONCLUÍDA após o bombeiro preencher os dados finais obrigatoriamente (se teve óbito, qual hospital recebeu a vítima, apoio da polícia, materiais usados e o relato final).

As Telas do Sistema Front-end
1.⁠ ⁠Tela de Login e Identificação: Entrada segura com matrícula/CPF e senha para identificar o bombeiro de plantão.
2.⁠ ⁠Tela de Registro de Chamado e Despacho Rápido (Abertura): Geração automática da numeração sequencial (AAAA-MM-0001). 
Formulário rápido: origem do chamado (rádio, telefone, presencial), endereço completo e natureza da ocorrência.
Seleção rápida das viaturas e equipes que estão saindo da garagem.
3.⁠ ⁠Central de Ocorrências e Marcadores Temporais: Lista de ocorrências ativas no momento.
Botões rápidos de 1 clique para registrar os horários via rádio (Saída da garagem, Chegada ao local, Regresso, Chegada ao quartel).
4.⁠ ⁠Tela de Preenchimento Final e APH (Fechamento Obrigatório): 
Formulário ativado após o retorno da equipe.
Campos obrigatórios: Houve vítimas? Teve óbito? Encaminhou para qual hospital? Teve apoio da Polícia Militar/outros órgãos? Quais materiais foram gastos? Relato narrativo assinado.
5.⁠ ⁠Tela de Consulta e Busca Avançada:
Pesquisa por número do protocolo, intervalo de datas, bairro, presença de polícia ou registros de óbito.
Visualização da ficha completa e botão para gerar PDF/Certidão.

Back-end
API e Regras de Negócio:
Gerador do protocolo no padrão ANO-MÊS-SEQUENCIAL.
Validador de campos: impede que o botão "Concluir" seja clicado se faltarem dados de hospital, óbito ou polícia.
Banco de Dados (Relacional): Tabelas para salvar: ocorrencias, equipes_viaturas, atendimento_aph e usuarios_bombeiros.
Trilha de Segurança e Log: Registro automático de qual bombeiro abriu, alterou ou fechou cada ficha.