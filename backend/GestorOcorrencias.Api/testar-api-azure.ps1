
$ErrorActionPreference = "Stop"

$hostApi = az webapp show `
    --resource-group "rg-gestor-ocorrencias-dev" `
    --name "api-gestor-ocorrencias-dev" `
    --query "defaultHostName" `
    --output tsv

if ($LASTEXITCODE -ne 0 -or -not $hostApi) {
    throw "Não foi possível obter o endereço da API."
}

$api = "https://$hostApi"
$senhaSegura = Read-Host "Senha fictícia do Plantonista" -AsSecureString

try {
    $credencial = [System.Net.NetworkCredential]::new("", $senhaSegura)

    $dadosLogin = @{
        identificador = "101235"
        senha = $credencial.Password
    } | ConvertTo-Json -Compress

    Write-Host "Testando login..."

    $login = Invoke-RestMethod `
        -Uri "$api/auth/login" `
        -Method Post `
        -ContentType "application/json; charset=utf-8" `
        -Body $dadosLogin

    Write-Host "Login realizado com sucesso!"

    Write-Host "Consultando dashboard..."

    $dashboard = Invoke-RestMethod `
        -Uri "$api/dashboard" `
        -Method Get `
        -Headers @{
            Authorization = "Bearer $($login.token)"
        }

    Write-Host "Dashboard consultado com sucesso!"
    $dashboard | ConvertTo-Json -Depth 5
}
catch {
    # ErrorDetails funciona no Windows PowerShell e no PowerShell 7.
    # Não depende de GetResponseStream, ausente no HttpResponseMessage do PS7.
    $mensagem = 'Falha na comunicação com a API.'
    if ($_.ErrorDetails.Message) {
        try {
            $respostaErro = $_.ErrorDetails.Message | ConvertFrom-Json
            if ($respostaErro.erro.mensagem) { $mensagem = $respostaErro.erro.mensagem }
        } catch { }
    }
    throw $mensagem
}
finally {
    Remove-Variable senhaSegura, credencial, dadosLogin, login `
        -ErrorAction SilentlyContinue
}
