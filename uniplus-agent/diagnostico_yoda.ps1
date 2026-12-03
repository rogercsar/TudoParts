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

function Get-YodaJson {
    param([string]$Path)
    $resp = Invoke-WebRequest -Uri "$Yoda$Path" -Headers $hdr -UseBasicParsing -TimeoutSec 20
    $bytes = $resp.RawContentStream.ToArray()
    $txt = [System.Text.Encoding]::UTF8.GetString($bytes)
    return ($txt | ConvertFrom-Json)
}

function Try-Get {
    param([string]$Label, [string]$Path)
    Write-Host "`n=== $Label ($Path) ===" -ForegroundColor Cyan
    try {
        $resp = Invoke-WebRequest -Uri "$Yoda$Path" -Headers $hdr -UseBasicParsing -TimeoutSec 20
        $bytes = $resp.RawContentStream.ToArray()
        $txt = [System.Text.Encoding]::UTF8.GetString($bytes)
        if ($txt.Length -gt 2000) { $txt = $txt.Substring(0, 2000) + "... [truncado]" }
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

Write-Host "`n=== 1) Todas as Filiais (resumo) ===" -ForegroundColor Cyan
try {
    $filiais = Get-YodaJson "/public-api/v1/commons/filial?offset=0&limit=50"
    foreach ($f in $filiais) {
        Write-Host ("id={0} | codigo={1} | cnpj={2} | {3}" -f $f.id, $f.codigo, $f.cnpj, $f.razaosocial)
    }
} catch { Write-Host "ERRO filiais: $($_.Exception.Message)" -ForegroundColor Yellow }

Write-Host "`n=== 2) Todos os Locais de Estoque (resumo) ===" -ForegroundColor Cyan
try {
    $locais = Get-YodaJson "/public-api/v1/commons/localestoque?offset=0&limit=50"
    foreach ($l in $locais) {
        Write-Host ("id={0} | idfilial={1} | codigo={2} | desc={3} | ecommerce={4} | inativo={5}" -f $l.id, $l.idfilial, $l.codigo, $l.descricao, $l.enviarsaldoestoqueecommerce, $l.inativo)
    }
} catch { Write-Host "ERRO locais: $($_.Exception.Message)" -ForegroundColor Yellow }

Write-Host "`n=== 3) Produtos ativos de amostra e teste /v1/saldo-estoque ===" -ForegroundColor Cyan
$codigosTeste = @("257609")
try {
    $prodsAtivos = Get-YodaJson "/public-api/v1/produtos?inativo.eq=0&offset=0&limit=3"
    foreach ($p in $prodsAtivos) {
        Write-Host ("Produto: codigo={0} | ref={1} | nome={2} | preco={3}" -f $p.codigo, $p.referencia, $p.nome, $p.preco)
        if ($p.codigo -and ($codigosTeste -notcontains $p.codigo)) { $codigosTeste += "$($p.codigo)" }
    }
} catch { Write-Host "ERRO produtos ativos: $($_.Exception.Message)" -ForegroundColor Yellow }

$codManual = Read-Host "`nDigite um codigo de produto que voce sabe ter saldo > 0 no Uniplus (ou pressione Enter para testar apenas os codigos de amostra)"
if (-not [string]::IsNullOrWhiteSpace($codManual)) {
    $c = $codManual.Trim()
    $codigosTeste = @($c) + @($codigosTeste | Where-Object { $_ -ne $c })
}

foreach ($cod in ($codigosTeste | Select-Object -First 2)) {
    Try-Get "Produto $cod (completo para ver precos/filiais)" "/public-api/v1/produtos?codigo.eq=$cod"
    foreach ($f in @("", "1", "6", "7", "10")) {
        $q = if ($f -eq "") { "?produto=$cod" } else { "?produto=$cod&filial=$f" }
        Try-Get "V1 saldo-estoque ($q)" "/public-api/v1/saldo-estoque$q"
    }
    foreach ($loc in @("11", "12", "15")) {
        Try-Get "V1 saldo-estoque (?produto=$cod&localEstoque=$loc)" "/public-api/v1/saldo-estoque?produto=$cod&localEstoque=$loc"
    }
    Try-Get "V2 saldo-estoque (?produto=$cod)" "/public-api/v2/saldo-estoque?produto=$cod"
    Try-Get "V2 saldo-estoque (?produto=$cod&filial=6)" "/public-api/v2/saldo-estoque?produto=$cod&filial=6"
    Try-Get "V2 saldo-estoque (?produto=$cod&filial=10)" "/public-api/v2/saldo-estoque?produto=$cod&filial=10"
}

Try-Get "4) Saldo v2 sem filtro" "/public-api/v2/saldo-estoque?offset=0&limit=5"
Try-Get "5) V2 saldo-estoque currenttimemillis=1" "/public-api/v2/saldo-estoque?currenttimemillis=1&offset=0&limit=5"
Try-Get "6) V2 saldo-estoque alteradoEmMaiorOuIgual=1" "/public-api/v2/saldo-estoque?alteradoEmMaiorOuIgual=1&offset=0&limit=5"
Try-Get "7) V2 saldo-estoque filial=6" "/public-api/v2/saldo-estoque?filial=6&offset=0&limit=5"
Try-Get "8) V2 saldo-estoque filial=10" "/public-api/v2/saldo-estoque?filial=10&offset=0&limit=5"
Try-Get "9) V2 saldo-estoque localEstoque=15" "/public-api/v2/saldo-estoque?localEstoque=15&offset=0&limit=5"
