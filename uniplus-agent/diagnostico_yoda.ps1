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
        if ($txt.Length -gt 1200) { $txt = $txt.Substring(0, 1200) + "... [truncado]" }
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

Try-Get "1) Todas as Filiais" "/public-api/v1/commons/filial?offset=0&limit=50"
Try-Get "2) Todos os Locais de Estoque" "/public-api/v1/commons/localestoque?offset=0&limit=50"
Try-Get "3) Saldo v2 com saldo.gt=0" "/public-api/v2/saldo-estoque?saldo.gt=0&offset=0&limit=5"
Try-Get "4) Saldo v2 com localEstoque=1" "/public-api/v2/saldo-estoque?filial=1&localEstoque=1&offset=0&limit=5"
Try-Get "5) Commons saldoestoque" "/public-api/v1/commons/saldoestoque?offset=0&limit=3"
Try-Get "6) Commons complementoprodutofilial" "/public-api/v1/commons/complementoprodutofilial?offset=0&limit=3"
Try-Get "7) V1 saldo-estoque" "/public-api/v1/saldo-estoque?offset=0&limit=3"
Try-Get "8) Movimentacao estoque v2" "/public-api/v2/movimentacao-estoque?offset=0&limit=3"
Try-Get "9) Produto com codigo 2179B" "/public-api/v1/produtos?codigo.eq=2179B"
Try-Get "10) Produto com codigo 1481" "/public-api/v1/produtos?codigo.eq=1481"
Try-Get "11) Produtos com caminhoImagem preenchido" "/public-api/v1/produtos?caminhoImagem.gt=0&offset=0&limit=3"
