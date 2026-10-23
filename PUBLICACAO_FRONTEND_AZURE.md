# Publicação do frontend no Azure - 18/10/2026

O Next.js foi preparado para gerar um servidor standalone quando `AZURE_STANDALONE=true`. O modo padrão de build continua disponível. As variáveis públicas são definidas antes do build, portanto alterações posteriores no painel não substituem a URL já compilada no JavaScript.

## Pacote desta rodada

- Frontend: `frontend-gestor-azure-20261018.zip`.
- API compilada: `https://api-gestor-ocorrencias-dev-bxh5dwdcecceb8dn.chilecentral-01.azurewebsites.net`.
- Modo: HTTP real; a configuração local `.env.local` não foi alterada nem incluída no ZIP.
- Artefatos entregues em `C:\Users\Lucas\Documents\Codex\2026-10-18\ol\outputs`.
- Script de implantação: `Publicar_Frontend_Azure.ps1`, na mesma pasta do ZIP.

O pacote contém o servidor rastreado do Next.js, `public/`, `.next/static/` e os binários Linux x64/glibc do Sharp/libvips nas versões exigidas pelo Sharp instalado. O ponto de entrada `azure-start.cjs` define escuta em `0.0.0.0`, respeita `PORT` e usa 8080 como padrão. A inicialização no App Service é `node azure-start.cjs`.

Os arquivos `public` e `.next/static` precisam acompanhar o servidor standalone, conforme a [documentação do Next.js](https://nextjs.org/docs/app/api-reference/config/next-config-js/output). O App Service exige escuta na porta indicada pelo ambiente, conforme a [documentação Node.js do Azure](https://learn.microsoft.com/en-us/azure/app-service/quickstart-nodejs).

## O que o script faz

1. Confere SHA-256 do pacote, assinatura ativa, endereço da API e plano Linux existente.
2. Consulta o runtime Node.js 24 LTS. Se indisponível, para antes de criar o frontend.
3. Cria `web-gestor-ocorrencias-dev` no mesmo plano da API ou reutiliza esse aplicativo se já estiver nesse plano.
4. Configura HTTPS, startup Node.js e desativa o build remoto, pois o pacote já está compilado.
5. Publica o ZIP e verifica a tela `/login` e seu CSS.

Nenhum plano novo é criado e nenhum SKU é alterado. Os recursos e limites do plano existente serão compartilhados com a API. A disponibilidade do nome global, a capacidade do plano e as políticas da assinatura serão validadas pelo Azure na execução. A API e o PostgreSQL não são modificados por esse script.

## Verificações locais realizadas

- Build de produção Next.js e TypeScript concluídos.
- ZIP com 1.459 arquivos, sem caminhos internos Windows, íntegro e com arquivos de ambiente excluídos.
- URL da API Azure encontrada no JavaScript compilado; URL `localhost:5050` ausente dos chunks públicos.
- Servidor do pacote iniciado localmente com Node.js 24; `/login` retornou 200 e exibiu a interface de acesso real, sem instrução de autenticação simulada.
- CSS da página retornou 200.
- Script PowerShell validado sintaticamente; seu deploy não foi executado pelo agente devido ao bloqueio já identificado de acesso à sessão Azure CLI.

O teste local foi executado em Windows. A inicialização efetiva em Linux e o acesso público precisam ser confirmados pelo script após a publicação.

## Etapa seguinte

Após o script informar o endereço real do frontend, configurar `Cors__AllowedOrigins__0` na API para essa origem HTTPS exata, preservando outras origens necessárias. Só depois validar login, abertura, marcadores, fechamento e consulta no navegador.

O frontend publicado não comprova integração autenticada enquanto o CORS e o percurso completo não forem verificados.
