#Requires -Version 7.0
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$apiDir = Split-Path $PSScriptRoot -Parent
$project = Join-Path $apiDir 'GestorOcorrencias.Api.csproj'
$artifacts = Join-Path ([IO.Path]::GetTempPath()) ('gestor-teste-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $artifacts | Out-Null
$listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
$listener.Start()
$port = $listener.LocalEndpoint.Port
$listener.Stop()
$url = "http://127.0.0.1:$port"
$senhaTeste = [guid]::NewGuid().ToString('N') + '!aA1'
$vars = @{
    ASPNETCORE_ENVIRONMENT = 'Development'
    ASPNETCORE_URLS = $url
    Database__Provider = 'Sqlite'
    ConnectionStrings__DefaultConnection = "Data Source=$(Join-Path $artifacts 'teste.db')"
    Jwt__Key = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
    DevUsers__Plantonista__Senha = $senhaTeste
    DevUsers__Bombeiro__Senha = $senhaTeste
}
$previous = @{}
$process = $null
$script:checks = 0
$script:results = [Collections.Generic.List[object]]::new()
$script:completed = $false
$started = [DateTimeOffset]::UtcNow
function Confirmar($Condition, [string]$Message) {
    $script:results.Add([pscustomobject]@{ teste = $Message; aprovado = [bool]$Condition; dataUtc = [DateTimeOffset]::UtcNow.ToString('o') })
    if (-not $Condition) { throw "FALHOU: $Message" }
    $script:checks++
    Write-Host "OK: $Message"
}
function Chamar([string]$Path, [string]$Method = 'GET', $Body = $null, [string]$Token = '', [int]$Status = 200) {
    $params = @{ Uri = "$url$Path"; Method = $Method; SkipHttpErrorCheck = $true; TimeoutSec = 30 }
    if ($Token) { $params.Headers = @{ Authorization = "Bearer $Token" } }
    if ($null -ne $Body) {
        $params.ContentType = 'application/json; charset=utf-8'
        $params.Body = [Text.Encoding]::UTF8.GetBytes(($Body | ConvertTo-Json -Depth 12 -Compress))
    }
    $response = Invoke-WebRequest @params
    Confirmar ([int]$response.StatusCode -eq $Status) "$Method $Path retorna $Status"
    if ($response.Content) { return $response.Content | ConvertFrom-Json }
}
try {
    foreach ($key in $vars.Keys) {
        $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
        [Environment]::SetEnvironmentVariable($key, $vars[$key], 'Process')
    }
    dotnet build $project --no-restore *> (Join-Path $artifacts 'build.log')
    if ($LASTEXITCODE -ne 0) { throw "Build falhou. Consulte $artifacts" }
    dotnet ef database update --project $project --no-build *> (Join-Path $artifacts 'migrations.log')
    if ($LASTEXITCODE -ne 0) { throw "Migrations falharam. Consulte $artifacts" }
    $dll = Join-Path $apiDir 'bin/Debug/net10.0/GestorOcorrencias.Api.dll'
    $process = Start-Process dotnet -ArgumentList ('"' + $dll + '"') -WorkingDirectory $apiDir -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $artifacts 'api.log') -RedirectStandardError (Join-Path $artifacts 'api-error.log')
    $ready = $false
    for ($i = 0; $i -lt 40; $i++) {
        if ($process.HasExited) { throw "API encerrou. Consulte $artifacts" }
        try {
            $probe = Invoke-WebRequest "$url/health/ready" -TimeoutSec 2 -SkipHttpErrorCheck
            if ($probe.StatusCode -eq 200) { $ready = $true; break }
        } catch { }
        Start-Sleep -Milliseconds 250
    }
    Confirmar $ready 'API e banco temporário disponíveis'
    $null = Chamar '/dashboard' -Status 401
    $null = Chamar '/auth/login' POST @{ identificador = '101235'; senha = 'invalida' } -Status 401
    $invalid = Chamar '/auth/login' POST @{} -Status 400
    Confirmar ($invalid.erro.codigo -eq 'DADOS_INVALIDOS') 'Validação usa contrato de erro'
    $plantonista = Chamar '/auth/login' POST @{ identificador = '101235'; senha = $senhaTeste }
    $bombeiro = Chamar '/auth/login' POST @{ identificador = '101234'; senha = $senhaTeste }
    Confirmar ($plantonista.usuario.papel -eq 'PLANTONISTA' -and $bombeiro.usuario.papel -eq 'BOMBEIRO') 'Login informa os dois perfis'
    $pt = $plantonista.token
    $bt = $bombeiro.token
    function Base64Url([byte[]]$Bytes) { [Convert]::ToBase64String($Bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_') }
    $header = Base64Url ([Text.Encoding]::UTF8.GetBytes('{"alg":"HS256","typ":"JWT"}'))
    $payload = Base64Url ([Text.Encoding]::UTF8.GetBytes((@{
        iss = 'GestorOcorrencias.Api'; aud = 'GestorOcorrencias.Frontend'
        exp = [DateTimeOffset]::UtcNow.AddMinutes(-10).ToUnixTimeSeconds()
    } | ConvertTo-Json -Compress)))
    $hmac = [Security.Cryptography.HMACSHA256]::new([Text.Encoding]::UTF8.GetBytes($vars.Jwt__Key))
    try { $expired = "$header.$payload." + (Base64Url ($hmac.ComputeHash([Text.Encoding]::UTF8.GetBytes("$header.$payload")))) }
    finally { $hmac.Dispose() }
    $null = Chamar '/dashboard' -Token $expired -Status 401
    $body = @{
        origem = 'TELEFONE'; natureza = 'OUTROS'; gravidade = 'BAIXA'
        titulo = 'TESTE AUTOMATICO FICTICIO'; descricaoInicial = 'Registro sem dados reais.'
        solicitante = @{ nome = 'Solicitante Fictício'; telefone = '0000000000' }
        endereco = @{ logradouro = 'Rua de Testes'; numero = '100'; bairro = 'Centro'; cidade = 'Uberlândia'; uf = 'mg' }
        viaturasIds = @('vtr-01'); equipeIds = @('bm-01')
    }
    $null = Chamar '/ocorrencias' POST $body $bt 403
    $invalidBody = $body.Clone(); $invalidBody.equipeIds = @()
    $null = Chamar '/ocorrencias' POST $invalidBody $pt 400
    $invalidBody = $body.Clone(); $invalidBody.natureza = 'INVALIDA'
    $null = Chamar '/ocorrencias' POST $invalidBody $pt 400
    $invalidBody = $body.Clone(); $invalidBody.equipeIds = $null
    $null = Chamar '/ocorrencias' POST $invalidBody $pt 400
    $invalidBody = $body.Clone(); $invalidBody.endereco = $null
    $null = Chamar '/ocorrencias' POST $invalidBody $pt 400
    $invalidBody = $body.Clone(); $invalidBody.endereco = $body.endereco.Clone(); $invalidBody.endereco.uf = 'XX'
    $null = Chamar '/ocorrencias' POST $invalidBody $pt 400
    $created = Chamar '/ocorrencias' POST $body $pt 201
    $numero = $created.numero
    Confirmar ($created.solicitante.nome -eq 'Solicitante Fictício' -and $created.criadoPor -eq '101235' -and $created.endereco.uf -eq 'MG') 'Solicitante, criador e endereço persistidos'
    $null = Chamar '/ocorrencias/inexistente' -Token $pt -Status 404
    $null = Chamar "/ocorrencias/$numero/marcadores" POST @{ marcador = 'chegadaLocal' } $pt 409
    $null = Chamar "/ocorrencias/$numero/marcadores" POST @{ marcador = 'saidaGaragem' } $bt 403
    foreach ($marker in @('saidaGaragem', 'chegadaLocal', 'regresso', 'chegadaQuartel')) {
        $current = Chamar "/ocorrencias/$numero/marcadores" POST @{ marcador = $marker } $pt
    }
    Confirmar ($current.status -eq 'AGUARDANDO_RELATORIO') 'Sequência libera relatório final'
    $null = Chamar "/ocorrencias/$numero/marcadores" POST @{ marcador = 'chegadaQuartel' } $pt 409
    $null = Chamar "/ocorrencias/$numero/fechamento" POST @{} $bt 422
    $closedBody = @{
        houveVitimas = $false; vitimas = @(); houveObito = $false
        houveEncaminhamentoHospitalar = $false; hospitaisDestino = @()
        houveApoioExterno = $true; orgaosApoio = @('Polícia Militar')
        relatoFinal = 'Atendimento fictício encerrado para verificação automatizada do sistema.'
        responsavelMatricula = 'forjado'; responsavelNome = 'Forjado'
    }
    $null = Chamar "/ocorrencias/$numero/fechamento" POST $closedBody $pt 403
    $inconsistent = $closedBody.Clone()
    $inconsistent.vitimas = @(@{ id = 'vit-01'; estado = 'OBITO' })
    $null = Chamar "/ocorrencias/$numero/fechamento" POST $inconsistent $bt 422
    $inconsistent = $closedBody.Clone()
    $inconsistent.vitimas = $null
    $null = Chamar "/ocorrencias/$numero/fechamento" POST $inconsistent $bt 400
    $closedBody.houveVitimas = $true
    $closedBody.vitimas = @(@{ id='teste-vitima'; nome='Vítima fictícia'; estado='ILESA'; cpf='11111111111'; rg='00TESTE-X' })
    $null = Chamar "/ocorrencias/$numero/fechamento" POST $closedBody $bt 400
    foreach ($cpfInvalido in @('52998224724', '123', '5299822472A')) {
        $closedBody.vitimas[0].cpf = $cpfInvalido
        $null = Chamar "/ocorrencias/$numero/fechamento" POST $closedBody $bt 400
    }
    $closedBody.vitimas[0].cpf = '52998224725'
    $closedBody.vitimas[0].rg = 'R' * 31
    $null = Chamar "/ocorrencias/$numero/fechamento" POST $closedBody $bt 400
    $closedBody.vitimas[0].rg = '00TESTE-X'
    foreach ($hospitalInvalido in @('   ', ('H' * 201))) {
        $invalidClose = $closedBody.Clone()
        $invalidClose.houveEncaminhamentoHospitalar = $true
        $invalidClose.hospitaisDestino = @($hospitalInvalido)
        $null = Chamar "/ocorrencias/$numero/fechamento" POST $invalidClose $bt 422
    }
    foreach ($apoioInvalido in @('   ', ('A' * 401))) {
        $invalidClose = $closedBody.Clone()
        $invalidClose.orgaosApoio = @($apoioInvalido)
        $null = Chamar "/ocorrencias/$numero/fechamento" POST $invalidClose $bt 422
    }
    $unchanged = Chamar "/ocorrencias/$numero" -Token $pt
    Confirmar ($unchanged.status -eq 'AGUARDANDO_RELATORIO' -and $unchanged.auditoria.Count -eq 5) 'Tentativas inválidas não concluem nem acrescentam auditoria'

    $closedBody.houveEncaminhamentoHospitalar = $true
    $closedBody.hospitaisDestino = @('Hospital fictício fora do catálogo')
    $closedBody.orgaosApoio = @('Polícia Militar — Viatura TESTE-01', 'SAMU — Equipe TESTE-02')
    $closed = Chamar "/ocorrencias/$numero/fechamento" POST $closedBody $bt
    Confirmar ($closed.status -eq 'CONCLUIDA' -and $closed.aph.responsavelMatricula -eq '101234') 'Fechamento assinado pelo usuário do JWT'
    $null = Chamar "/ocorrencias/$numero/fechamento" POST $closedBody $bt 409
    $saved = Chamar "/ocorrencias/$numero" -Token $pt
    Confirmar ($saved.auditoria.Count -eq 6 -and $saved.aph.relatoFinal -eq $closedBody.relatoFinal) 'Consulta recupera relatório e seis registros de auditoria'
    Confirmar ($saved.aph.vitimas[0].cpf -eq '52998224725' -and $saved.aph.vitimas[0].rg -eq '00TESTE-X') 'Documentos fictícios persistidos'
    Confirmar ($saved.aph.hospitaisDestino[0] -eq 'Hospital fictício fora do catálogo' -and $saved.aph.orgaosApoio[0] -like '*TESTE-01*') 'Hospital e descrição de apoio persistidos'
    Confirmar ($saved.aph.orgaosApoio.Count -eq 2 -and $saved.aph.orgaosApoio[1] -eq 'SAMU — Equipe TESTE-02') 'Descrições de órgãos distintos não se misturam'
    Confirmar (-not $closedBody.ContainsKey('materiaisUtilizados') -and -not $closedBody.ContainsKey('nenhumMaterialUtilizado')) 'Fechamento aceito sem enviar campos de materiais'
    $filtered = Chamar '/ocorrencias?comObito=true' -Token $pt
    Confirmar ($filtered.total -eq 0) 'Filtro de óbito exclui registro sem óbito'
    $filtered = Chamar '/ocorrencias?comApoioPolicial=true' -Token $pt
    Confirmar ($filtered.total -eq 1) 'Filtro de apoio policial inclui registro correspondente'
    $filtered = Chamar '/ocorrencias?de=2099-01-01' -Token $pt
    Confirmar ($filtered.total -eq 0) 'Data inicial é aplicada'
    $filtered = Chamar '/ocorrencias?ate=2000-01-01' -Token $pt
    Confirmar ($filtered.total -eq 0) 'Data final é aplicada'
    $null = Chamar '/ocorrencias?de=2026-02-01&ate=2026-01-01' -Token $pt -Status 400
    $dashboard = Chamar '/dashboard' -Token $pt
    Confirmar ($dashboard.totais.concluidas -eq 1) 'Dashboard lê os dados persistidos'
    $client = [Net.Http.HttpClient]::new()
    try {
        $client.DefaultRequestHeaders.Authorization = [Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer', $pt)
        $json = $body | ConvertTo-Json -Depth 12 -Compress
        $contentA = [Net.Http.StringContent]::new($json, [Text.Encoding]::UTF8, 'application/json')
        $contentB = [Net.Http.StringContent]::new($json, [Text.Encoding]::UTF8, 'application/json')
        try {
            $taskA = $client.PostAsync("$url/ocorrencias", $contentA)
            $taskB = $client.PostAsync("$url/ocorrencias", $contentB)
            $responseA = $taskA.GetAwaiter().GetResult()
            $responseB = $taskB.GetAwaiter().GetResult()
            try {
                Confirmar ($responseA.StatusCode -eq 201 -and $responseB.StatusCode -eq 201) 'Duas aberturas simultâneas são aceitas'
                $numberA = ($responseA.Content.ReadAsStringAsync().GetAwaiter().GetResult() | ConvertFrom-Json).numero
                $numberB = ($responseB.Content.ReadAsStringAsync().GetAwaiter().GetResult() | ConvertFrom-Json).numero
                Confirmar ($numberA -ne $numberB -and $numberA -ne $numero -and $numberB -ne $numero) 'Protocolos simultâneos são distintos'
            } finally { $responseA.Dispose(); $responseB.Dispose() }
        } finally { $contentA.Dispose(); $contentB.Dispose() }
    } finally { $client.Dispose() }
    $cors = Invoke-WebRequest "$url/ocorrencias" -Method Options -Headers @{ Origin = 'http://localhost:3000'; 'Access-Control-Request-Method' = 'POST'; 'Access-Control-Request-Headers' = 'authorization,content-type' } -SkipHttpErrorCheck
    Confirmar ($cors.Headers['Access-Control-Allow-Origin'] -eq 'http://localhost:3000') 'CORS permite origem local configurada'
    $blocked = Invoke-WebRequest "$url/ocorrencias" -Method Options -Headers @{ Origin = 'https://origem-nao-autorizada.invalid'; 'Access-Control-Request-Method' = 'POST' } -SkipHttpErrorCheck
    Confirmar (-not $blocked.Headers.ContainsKey('Access-Control-Allow-Origin')) 'CORS não autoriza origem desconhecida'
    # Casos adicionais usam novas ocorrências e não afetam as contagens verificadas acima.
    foreach ($caso in @(
        @{ nome = 'Vítima não identificada sem CPF/RG'; vitima = @{ id = 'sem-documentos'; estado = 'ILESA' }; hospitais = @(); orgaos = @() },
        @{ nome = 'CPF com pontuação e limites de texto'; vitima = @{ id = 'formatado'; estado = 'ILESA'; cpf = '529.982.247-25'; rg = ('R' * 30) }; hospitais = @(('H' * 200)); orgaos = @(('A' * 400)) }
    )) {
        $nova = Chamar '/ocorrencias' POST $body $pt 201
        foreach ($marker in @('saidaGaragem', 'chegadaLocal', 'regresso', 'chegadaQuartel')) {
            $null = Chamar "/ocorrencias/$($nova.numero)/marcadores" POST @{ marcador = $marker } $pt
        }
        $dados = @{
            houveVitimas = $true; vitimas = @($caso.vitima); houveObito = $false
            houveEncaminhamentoHospitalar = ($caso.hospitais.Count -gt 0); hospitaisDestino = $caso.hospitais
            houveApoioExterno = ($caso.orgaos.Count -gt 0); orgaosApoio = $caso.orgaos
            relatoFinal = 'Relatório fictício para verificar campos opcionais e limites de texto.'
        }
        $null = Chamar "/ocorrencias/$($nova.numero)/fechamento" POST $dados $bt
        $lida = Chamar "/ocorrencias/$($nova.numero)" -Token $pt
        Confirmar ($lida.status -eq 'CONCLUIDA' -and $lida.aph.vitimas[0].cpf -eq $caso.vitima.cpf -and $lida.aph.vitimas[0].rg -eq $caso.vitima.rg) "$($caso.nome): documentos recuperados"
        Confirmar (($lida.aph.hospitaisDestino -join '|') -eq ($caso.hospitais -join '|') -and ($lida.aph.orgaosApoio -join '|') -eq ($caso.orgaos -join '|')) "$($caso.nome): hospital e apoio recuperados"
    }
    $script:completed = $true
    Write-Host "`nAPROVADO: $script:checks verificações. Logs e banco fictício: $artifacts"
}
finally {
    if ($process -and -not $process.HasExited) { Stop-Process -Id $process.Id -ErrorAction SilentlyContinue }
    foreach ($key in $previous.Keys) { [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process') }
    [pscustomobject]@{
        inicioUtc = $started.ToString('o'); fimUtc = [DateTimeOffset]::UtcNow.ToString('o')
        ambiente = 'API local / SQLite temporário'; concluido = $script:completed
        verificacoesAprovadas = $script:checks; resultados = @($script:results.ToArray())
    } | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $artifacts 'resultado-testes.json') -Encoding utf8
    Write-Host "Evidência dos testes: $(Join-Path $artifacts 'resultado-testes.json')"

}
