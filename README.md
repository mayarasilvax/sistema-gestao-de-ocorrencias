# Gestor de Ocorrências - Corpo de Bombeiros

Protótipo acadêmico do Projeto Integrador II da UNIVESP. Frontend Next.js/TypeScript e API ASP.NET Core 10 com Entity Framework Core. Fluxo: abertura -> marcadores de deslocamento -> relatório final -> consulta e auditoria. Use somente dados fictícios.

## Teste automatizado local

Pré-requisitos: .NET SDK 10, ferramenta `dotnet-ef` 10, Node.js e PowerShell 7. As dependências precisam estar instaladas (`npm ci` e `dotnet restore backend/GestorOcorrencias.Api/GestorOcorrencias.Api.csproj`).

Na raiz do repositório, execute:

```powershell
& .\backend\GestorOcorrencias.Api\scripts\testar-fluxo-local.ps1
```

O script compila a API, aplica migrations SQLite em um banco novo na pasta temporária, cria contas fictícias com credenciais aleatórias e testa o fluxo e respostas inválidas. Ele usa uma porta livre, encerra sua própria API e restaura as variáveis do processo ao terminar. Não usa o banco local existente nem o Azure. Os logs e o banco fictício ficam no caminho informado ao final. Nenhum token ou senha é impresso.

## Teste manual com interface e API local

1. Configure os segredos locais da API uma única vez. No PowerShell, use leitura protegida para as duas senhas fictícias. Não grave esses valores no Git.

```powershell
$projeto = '.\backend\GestorOcorrencias.Api\GestorOcorrencias.Api.csproj'
$chaveTeste = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
dotnet user-secrets set 'Jwt:Key' $chaveTeste --project $projeto
foreach ($perfil in @('Plantonista', 'Bombeiro')) {
    $senhaProtegida = Read-Host "Senha fictícia para $perfil" -AsSecureString
    $credencialTeste = [Net.NetworkCredential]::new('', $senhaProtegida)
    dotnet user-secrets set "DevUsers:${perfil}:Senha" $credencialTeste.Password --project $projeto
}
Remove-Variable chaveTeste, senhaProtegida, credencialTeste
```

Não substitua uma chave local já usada por outras sessões sem necessidade. O comando acima configura somente o ambiente local; não altera os segredos do Azure. O seeder cria usuários ausentes e não troca a senha de usuários já existentes.

2. Prepare o SQLite e execute a API em um terminal dedicado:

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:Database__Provider = 'Sqlite'
$env:ConnectionStrings__DefaultConnection = "Data Source=$PWD\backend\GestorOcorrencias.Api\gestor-local-testes.db"
dotnet ef database update --project .\backend\GestorOcorrencias.Api
dotnet run --project .\backend\GestorOcorrencias.Api --launch-profile http
```

O arquivo `gestor-local-testes.db` é dedicado aos testes manuais e ignorado pelo Git. API em `http://localhost:5050`.

3. No arquivo `.env.local` da raiz:

```dotenv
NEXT_PUBLIC_API_MODE=http
NEXT_PUBLIC_API_BASE_URL=http://localhost:5050
```

4. Em outro terminal na raiz:

```powershell
npm run dev
```

Abra `http://localhost:3000`. Plantonista: matrícula `101235`; Bombeiro: matrícula `101234`. Use as senhas fictícias configuradas. Abra uma ocorrência como Plantonista, registre os quatro marcadores, saia e entre como Bombeiro para concluir o relatório. Consulte novamente e confira a auditoria.

## Demonstração simulada

Com `NEXT_PUBLIC_API_MODE=mock`, o frontend usa localStorage e dados fictícios, sem consultar a API C#. A autenticação é simulada apenas nesse modo. As rotas `src/app/api` também são simulações em memória; não substituem a persistência real.

## Nuvem

Frontend e API: Azure App Service. Banco: PostgreSQL Flexible Server. O fluxo publicado foi validado pelo responsável pelo projeto em outubro de 2026. Alterações locais posteriores precisam de nova publicação e novo teste de aceite. Consulte PUBLICACAO_FRONTEND_AZURE.md.

No App Service, mantenha as configurações existentes e acrescente a origem real da interface:

```text
ASPNETCORE_ENVIRONMENT=Production
Database__Provider=PostgreSQL
Jwt__Key=<segredo no Azure>
ConnectionStrings__DefaultConnection=<conexão PostgreSQL com SSL no Azure>
Cors__AllowedOrigins__0=https://web-gestor-ocorrencias-dev.azurewebsites.net
```

Não use barra final na origem CORS. Para mais origens, use índices `__1`, `__2`, etc. Não use wildcard para contornar problemas de configuração. As variáveis de build do frontend são `NEXT_PUBLIC_API_MODE=http` e `NEXT_PUBLIC_API_BASE_URL=https://HOST-REAL-DA-API`; exigem novo build/deploy.

Diagnóstico público da API:

- `GET /health/live`: processo respondendo.
- `GET /health/ready`: 200 se o banco está acessível, 503 se indisponível. Não retorna credenciais nem detalhes da exceção.
- `GET /dashboard` sem token: 401 esperado.

Para retomar a falha de rede: confirme que App Service e PostgreSQL estão iniciados; teste TCP do terminal SSH do App Service; confira acesso público e endereços de saída autorizados. Não adicione regras indiscriminadamente. Aplique migrations PostgreSQL pelo projeto separado ou script SQL revisado; o startup não atualiza o banco automaticamente.

**Atenção:** `backend/GestorOcorrencias.Api/publish/` e `api.zip` são artefatos de publicação anteriores. Refaça o `dotnet publish` e o ZIP com caminhos POSIX antes de um novo deploy. Nenhuma publicação é executada pelo teste local.

## Verificações de código

```powershell
npm run lint
npm run build
dotnet build .\backend\GestorOcorrencias.Api
dotnet build .\backend\GestorOcorrencias.PostgresMigrations
```

O build do frontend baixa Inter e JetBrains Mono do Google Fonts e precisa de rede. `openapi.yaml` descreve o contrato; o backend real está em `backend/`. O token do protótipo fica em localStorage; a API verifica assinatura, expiração e papel. A interface encerra sessões expiradas e respostas 401.

## Limites e preparação da avaliação

Catálogos de equipe e viaturas são estáticos. Os filtros avançados de data e apoio são aplicados em memória após a consulta para manter compatibilidade entre os dois provedores, adequado ao volume de demonstração; volumes maiores exigem otimização. A impressão usa o navegador. Não há integração operacional com a central dos bombeiros.

Os testes locais não comprovam o fluxo na nuvem nem substituem teste manual de teclado, foco, contraste e validação com profissionais do quartel. Registre tarefas realizadas, resultados, feedback e limitações para o relatório acadêmico. Consulte `PREPARACAO_TESTES.md` para as alterações desta rodada e o roteiro de aceite.

## Adequações após o teste com a comunidade

Consulte [ADEQUACOES_PI_II.md](ADEQUACOES_PI_II.md) para requisitos, alterações, evidências técnicas e validações acadêmicas pendentes.

## Testes das novas implementações

Execute `npm test` para as regras do frontend e `npm run test:api` para integração com banco temporário. Consulte [TESTES_NOVAS_IMPLEMENTACOES.md](TESTES_NOVAS_IMPLEMENTACOES.md) para os cenários, evidências e roteiro manual de interface e impressão.

## Acessibilidade

Consulte [ACESSIBILIDADE_NBR17225.md](ACESSIBILIDADE_NBR17225.md) para as adequações, limites da avaliação e roteiro complementar baseado na NBR 17225:2025. O relatório agora inclui revisão antes de assinar e rascunho recuperável na mesma aba/conta após novo login.
