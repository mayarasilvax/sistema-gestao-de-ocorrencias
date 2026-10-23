# Preparação para testes - 18/10/2026

## Alterações aplicadas

- API recebe e persiste solicitante e matrícula do criador na abertura.
- Filtros de datas, óbito e apoio policial implementados; datas seguem Brasília.
- Validação de domínio, endereço, equipe e viaturas no servidor; fechamento rejeita combinações contraditórias e quantidades inválidas.
- Respostas 400/401/403/404/409/422 padronizadas; falhas internas não expõem detalhes ao navegador.
- CORS configurável por `Cors:AllowedOrigins`, com localhost:3000 como padrão.
- Login informa papel; páginas e botões respeitam os perfis na interface. A API continua sendo responsável pela autorização.
- Sessão HTTP é encerrada após 401 ou detecção de expiração. O login deixa de oferecer senha simulada no modo HTTP.
- Porta padrão da API local alinhada para 5050. Artefatos de publicação ignorados pelo Git.
- Endpoints de diagnóstico `/health/live` e `/health/ready`.
- Script reproduzível de teste local com SQLite isolado e contas fictícias temporárias.
- README e informações de autenticação do OpenAPI atualizados.

## Roteiro de aceite manual

1. Entrar como Plantonista e abrir chamado com solicitante, endereço, equipe e viatura fictícios.
2. Confirmar protocolo, criador e auditoria; recarregar e conferir persistência.
3. Registrar saída, chegada ao local, regresso e chegada ao quartel nessa ordem.
4. Confirmar que o Plantonista não pode fechar e o Bombeiro não pode abrir nem registrar horários.
5. Entrar como Bombeiro e concluir relatório válido; voltar à consulta e conferir campos e assinatura.
6. Testar busca, datas, óbito, apoio policial e impressão.
7. Conferir teclado, foco visível, labels e mensagens de erro nas telas utilizadas.
8. Repetir o percurso na Vercel/Azure depois de resolver a conexão PostgreSQL e publicar as correções.

## Limites desta preparação

Verificação executada: 49 checagens HTTP aprovadas em SQLite temporário, incluindo os dois perfis, token expirado, validações, fluxo completo, persistência, filtros, auditoria, CORS e duas aberturas simultâneas com protocolos distintos. ESLint, build de produção Next.js e builds da API e do projeto de migrations PostgreSQL concluídos. O build C# informa um aviso NU1510 sobre dependência possivelmente redundante; o Next.js informa que ignorou um lockfile da pasta superior. Nenhum dos avisos impediu os builds. O script de teste Azure recebeu ajuste de compatibilidade e foi verificado sintaticamente, sem execução remota.

Não foi realizado teste interativo das telas no navegador nesta rodada. O roteiro acima permanece necessário para validar a experiência e a acessibilidade.

As alterações são locais, sem commit ou push automático. Alterações anteriores do usuário foram preservadas, incluindo o suporte a PostgreSQL. O banco existente e os recursos Azure não foram alterados. Os ZIPs/publicações antigos precisam ser regenerados antes de publicar.

Builds e testes SQLite não comprovam execução no PostgreSQL. A infraestrutura de rede, o domínio real da Vercel, o deploy atualizado e a avaliação no quartel continuam como verificações externas necessárias.
