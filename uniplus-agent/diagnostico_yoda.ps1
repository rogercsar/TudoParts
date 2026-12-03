[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
[Net.ServicePointManager]::Expect100Continue = $false
Add-Type @"
using System.Net;
using System.Security.Cryptography.X509Certificates;
public class TrustAllCertsDiag : ICertificatePolicy {
    public bool CheckValidationResult(ServicePoint srvPoint, X509Certificate certificate, WebRequest request, int certificateProblem) { return true; }
}
"@
[System.Net.ServicePointManager]::CertificatePolicy = New-Object TrustAllCertsDiag

$Yoda = "https://192.168.15.210:8443"
$tokResp = Invoke-RestMethod -Uri "$Yoda/oauth/token" -Method Post `
    -Headers @{ Authorization = "Basic dW5pcGx1czpsNGd0cjFjazJyc3ByM25nY2wzZW50"; "Content-Type" = "application/x-www-form-urlencoded" } `
    -Body "grant_type=client_credentials&scope=public-api" -TimeoutSec 15
$tok = $tokResp.access_token
$hdr = @{ Authorization = "Bearer $tok"; Accept = "application/json" }

function Try-Get {
    param([string]$Label, [string]$Path)
    Write-Host "`n=== $Label ($Path) ===" -ForegroundColor Cyan
    try {
        $resp = Invoke-WebRequest -Uri "$Yoda$Path" -Headers $hdr -UseBasicParsing -TimeoutSec 20
        $bytes = $resp.RawContentStream.ToArray()
        $txt = [System.Text.Encoding]::UTF8.GetString($bytes)
        if ($txt.Length -gt 800) { $txt = $txt.Substring(0, 800) + "... [truncado]" }
        Write-Host $txt
    } catch {
        Write-Host "ERRO: $($_.Exception.Message)" -ForegroundColor Yellow
        if ($_.Exception.Response) {
            try {
                $sr = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
                Write-Host "BODY: $($sr.ReadToEnd())" -ForegroundColor Yellow
            } catch {}
        }
    }
}

Try-Get "1) Filiais" "/public-api/v1/commons/filial?offset=0&limit=10"
Try-Get "2) Locais de Estoque" "/public-api/v1/commons/localestoque?offset=0&limit=10"
Try-Get "3) Saldo v2 sem filtro" "/public-api/v2/saldo-estoque?offset=0&limit=5"
Try-Get "4) Saldo v2 com filial=1" "/public-api/v2/saldo-estoque?filial=1&offset=0&limit=5"
Try-Get "5) Saldo v2 com filial.eq=1" "/public-api/v2/saldo-estoque?filial.eq=1&offset=0&limit=5"
Try-Get "6) Saldo v2 por produto.eq=257609" "/public-api/v2/saldo-estoque?produto.eq=257609"
Try-Get "7) Saldo variacao prod=257609" "/public-api/v2/saldo-estoque/variacao?produto=257609&filial=1"
Try-Get "8) Produtos com enviaECommerce=1" "/public-api/v1/produtos?enviaECommerce.eq=1&offset=0&limit=3"

Write-Host "`n=== 9) Buscando produtos com preco > 0 e/ou imagem nas primeiras 500 pecas ===" -ForegroundColor Cyan
$comImagem = 0
$comPreco = 0
$comEcommerce = 0
$amostraImg = $null
$amostraPreco = $null
for ($pg = 0; $pg -lt 5; $pg++) {
    $prods = Invoke-RestMethod -Uri "$Yoda/public-api/v1/produtos?offset=$pg&limit=100" -Headers $hdr -TimeoutSec 20
    foreach ($p in @($prods)) {
        if ([double]($p.preco) -gt 0) {
            $comPreco++
            if (-not $amostraPreco) { $amostraPreco = $p }
        }
        if ($p.enviaECommerce -eq 1) { $comEcommerce++ }
        if (($p.caminhoImagem -and $p.caminhoImagem.Trim() -ne "") -or ($p.imagens -and @($p.imagens).Count -gt 0)) {
            $comImagem++
            if (-not $amostraImg) { $amostraImg = $p }
        }
    }
}
Write-Host "Nos 500 primeiros produtos: comPreco=$comPreco | comEnviaECommerce=$comEcommerce | comImagem=$comImagem"
if ($amostraImg) {
    Write-Host "Amostra COM imagem: codigo=$($amostraImg.codigo) nome=$($amostraImg.nome) caminhoImagem=$($amostraImg.caminhoImagem) imagens=$($amostraImg.imagens | ConvertTo-Json -Compress)"
}
if ($amostraPreco) {
    Write-Host "Amostra COM preco: codigo=$($amostraPreco.codigo) nome=$($amostraPreco.nome) preco=$($amostraPreco.preco) precos=$($amostraPreco.precos | ConvertTo-Json -Compress)"
    Try-Get "10) Saldo v2 da amostra com preco ($($amostraPreco.codigo))" "/public-api/v2/saldo-estoque?produto.eq=$($amostraPreco.codigo)"
    Try-Get "11) Saldo variacao da amostra ($($amostraPreco.codigo))" "/public-api/v2/saldo-estoque/variacao?produto=$($amostraPreco.codigo)"
}
