$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Net.Http

$baseUrl = "http://localhost:5050"

# Solicita a senha localmente, sem exibi-la no terminal.
$credencial = Get-Credential -UserName "101235" -Message "Senha do plantonista"

$loginBody = @{
    identificador = "101235"
    senha = $credencial.GetNetworkCredential().Password
} | ConvertTo-Json

# Obtém o token JWT.
$login = Invoke-RestMethod `
    -Uri "$baseUrl/auth/login" `
    -Method Post `
    -ContentType "application/json" `
    -Body $loginBody

Remove-Variable credencial, loginBody

# Prepara duas ocorrências fictícias.
function NovaOcorrenciaTeste($identificador) {
    return @{
        origem = "TELEFONE"
        natureza = "OUTROS"
        titulo = "TESTE CONCORRENCIA $identificador"
        descricaoInicial = "Ocorrência fictícia para testar protocolos simultâneos."
        gravidade = "BAIXA"
        viaturasIds = @("vtr-01")
        equipeIds = @("bm-01")
        endereco = @{
            cep = "01001000"
            logradouro = "Rua Fictícia de Testes"
            numero = "100"
            complemento = ""
            pontoReferencia = ""
            bairro = "Centro"
            cidade = "São Paulo"
            uf = "SP"
        }
    } | ConvertTo-Json -Depth 6
}

# Configura o cliente HTTP autenticado.
$client = [System.Net.Http.HttpClient]::new()
$client.DefaultRequestHeaders.Authorization =
    [System.Net.Http.Headers.AuthenticationHeaderValue]::new(
        "Bearer", $login.token
    )

function NovaRequisicao($json) {
    $requisicao = [System.Net.Http.HttpRequestMessage]::new(
        [System.Net.Http.HttpMethod]::Post,
        "$baseUrl/ocorrencias"
    )

    $requisicao.Content = [System.Net.Http.StringContent]::new(
        $json,
        [System.Text.Encoding]::UTF8,
        "application/json"
    )

    return $requisicao
}

$req1 = NovaRequisicao (NovaOcorrenciaTeste "A")
$req2 = NovaRequisicao (NovaOcorrenciaTeste "B")

Write-Host "`nEnviando duas ocorrências simultaneamente..."

# As duas requisições são iniciadas antes de aguardar qualquer resposta.
$tarefa1 = $client.SendAsync($req1)
$tarefa2 = $client.SendAsync($req2)

$resposta1 = $tarefa1.GetAwaiter().GetResult()
$resposta2 = $tarefa2.GetAwaiter().GetResult()

$conteudo1 = $resposta1.Content.ReadAsStringAsync().GetAwaiter().GetResult()
$conteudo2 = $resposta2.Content.ReadAsStringAsync().GetAwaiter().GetResult()

Write-Host "`nRESULTADO 1:"
Write-Host "HTTP:" ([int]$resposta1.StatusCode)
Write-Host $conteudo1

Write-Host "`nRESULTADO 2:"
Write-Host "HTTP:" ([int]$resposta2.StatusCode)
Write-Host $conteudo2

if ($resposta1.IsSuccessStatusCode -and $resposta2.IsSuccessStatusCode) {
    $numero1 = ($conteudo1 | ConvertFrom-Json).numero
    $numero2 = ($conteudo2 | ConvertFrom-Json).numero

    if ($numero1 -and $numero2 -and $numero1 -ne $numero2) {
        Write-Host "`nSUCESSO: protocolos distintos!" -ForegroundColor Green
        Write-Host "$numero1 / $numero2"
    }
    else {
        Write-Host "`nATENCAO: verificar os protocolos." -ForegroundColor Yellow
    }
}
else {
    Write-Host "`nUma requisicao falhou. Precisamos analisar os resultados." -ForegroundColor Yellow
}

$req1.Dispose()
$req2.Dispose()
$resposta1.Dispose()
$resposta2.Dispose()
$client.Dispose()