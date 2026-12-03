# ==============================================================================
# TudoParts & Cia · Agente Sincronizador Local (Uniplus Desktop Yoda -> Locaweb)
# ==============================================================================
# Roda em qualquer PC/Servidor na rede interna da empresa (ex: 192.168.15.210)
# Sem necessidade de abrir porta no roteador nem instalar programas extras.
# ==============================================================================

param(
    [string]$YodaUrl          = "https://192.168.15.210:8443",
    [string]$YodaAuth         = "dW5pcGx1czpsNGd0cjFjazJyc3ByM25nY2wzZW50",
    [string]$LojaApiUrl       = "https://tudopartsecia.com.br/api/v1",
    [string]$SyncToken        = "tp_uniplus_sync_2026",
    [string]$FilialId         = "10",
    [int]$TamanhoLote         = 50,
    [int]$MaxPages            = 1000,
    [bool]$EnviarPedidosDav   = $false
)

$ErrorActionPreference = "Stop"

# Diretório de logs ao lado do script
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$LogDir = Join-Path $ScriptDir "logs"
if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Path $LogDir | Out-Null }
$LogFile = Join-Path $LogDir "sync.log"

function Write-Log {
    param([string]$Message, [string]$Level = "INFO")
    $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $line = "[$ts] [$Level] $Message"
    Write-Host $line
    Add-Content -Path $LogFile -Value $line -Encoding UTF8
}

# TLS 1.2 + desabilita Expect100Continue + aceita certificado SSL auto-assinado do Yoda (curl -k)
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
[Net.ServicePointManager]::Expect100Continue = $false
if (-not ([System.Management.Automation.PSTypeName]'TrustAllCertsPolicy').Type) {
    Add-Type @"
using System.Net;
using System.Security.Cryptography.X509Certificates;
public class TrustAllCertsPolicy : ICertificatePolicy {
    public bool CheckValidationResult(ServicePoint srvPoint, X509Certificate certificate, WebRequest request, int certificateProblem) {
        return true;
    }
}
"@
}
[System.Net.ServicePointManager]::CertificatePolicy = New-Object TrustAllCertsPolicy

$script:AccessToken = $null

function Get-YodaToken {
    $tokenUrl = "$($YodaUrl.TrimEnd('/'))/oauth/token"
    Write-Log "Autenticando OAuth2 no Servidor Yoda ($tokenUrl)..."
    $headers = @{
        "Authorization" = "Basic $YodaAuth"
        "Content-Type"  = "application/x-www-form-urlencoded"
        "Accept"        = "application/json"
    }
    $body = "grant_type=client_credentials&scope=public-api"
    $resp = Invoke-RestMethod -Uri $tokenUrl -Method Post -Headers $headers -Body $body -TimeoutSec 20
    if (-not $resp.access_token) {
        throw "Servidor Yoda nao retornou access_token."
    }
    $script:AccessToken = $resp.access_token
    Write-Log "Token OAuth2 obtido com sucesso (validade: $($resp.expires_in)s)."
    return $script:AccessToken
}

function Invoke-YodaApi {
    param(
        [string]$Path,
        [string]$Method = "GET",
        [object]$BodyObj = $null,
        [bool]$Retry401 = $true
    )
    if (-not $script:AccessToken) {
        Get-YodaToken | Out-Null
    }
    $url = "$($YodaUrl.TrimEnd('/'))$Path"
    $headers = @{
        "Authorization" = "Bearer $($script:AccessToken)"
        "Accept"        = "application/json"
    }

    try {
        if ($null -ne $BodyObj -and ($Method -eq "POST" -or $Method -eq "PUT")) {
            $jsonStr = $BodyObj | ConvertTo-Json -Depth 12 -Compress
            $bytes = [System.Text.Encoding]::UTF8.GetBytes($jsonStr)
            $resp = Invoke-WebRequest -Uri $url -Method $Method -Headers $headers -ContentType "application/json; charset=utf-8" -Body $bytes -UseBasicParsing -TimeoutSec 60
        } else {
            $resp = Invoke-WebRequest -Uri $url -Method $Method -Headers $headers -ContentType "application/json" -UseBasicParsing -TimeoutSec 120
        }
        $rawBytes = $resp.RawContentStream.ToArray()
        if ($rawBytes -and $rawBytes.Length -gt 0) {
            $utf8Text = [System.Text.Encoding]::UTF8.GetString($rawBytes)
            return ($utf8Text | ConvertFrom-Json)
        }
        if ($resp.Content) {
            return ($resp.Content | ConvertFrom-Json)
        }
        return $null
    } catch {
        $statusCode = 0
        if ($_.Exception.Response) {
            try { $statusCode = [int]$_.Exception.Response.StatusCode } catch {}
        }
        if ($statusCode -eq 401 -and $Retry401) {
            Write-Log "Token expirado (HTTP 401). Renovando token OAuth2..." "WARN"
            Get-YodaToken | Out-Null
            return Invoke-YodaApi -Path $Path -Method $Method -BodyObj $BodyObj -Retry401 $false
        }
        throw $_
    }
}

function Extract-YodaItems {
    param([object]$Data)
    if ($null -eq $Data) { return @() }
    if ($Data -is [System.Array]) { return $Data }
    foreach ($prop in @("value", "content", "items", "data", "registros", "saldos", "saldoEstoque", "produtos")) {
        if ($Data.PSObject.Properties[$prop]) {
            $val = $Data.$prop
            if ($null -eq $val) { return @() }
            if ($val -is [System.Array]) { return $val }
            return @($val)
        }
    }
    return @($Data)
}

function Get-YodaPaginated {
    param([string]$Endpoint, [int]$Limit = 100, [int]$MaxPaginas = 300, [int]$StartOffset = 0)
    $all = New-Object System.Collections.ArrayList
    $prevFirstKey = $null
    for ($page = $StartOffset; $page -lt ($StartOffset + $MaxPaginas); $page++) {
        $sep = if ($Endpoint -match "\?") { "&" } else { "?" }
        $path = "${Endpoint}${sep}offset=${page}&limit=${Limit}"
        $data = Invoke-YodaApi -Path $path -Method "GET"
        $items = @(Extract-YodaItems -Data $data)

        if ($items.Count -eq 0) { break }

        $firstKey = ($items[0] | ConvertTo-Json -Depth 2 -Compress)
        if ($null -ne $prevFirstKey -and $firstKey -eq $prevFirstKey) {
            Write-Log "  ... $Endpoint -> pagina $page repetiu a pagina anterior, encerrando paginacao." "WARN"
            break
        }
        $prevFirstKey = $firstKey

        foreach ($it in $items) { [void]$all.Add($it) }

        if ((($page - $StartOffset + 1) % 10) -eq 0) {
            Write-Log "  ... $Endpoint -> pagina $page ($($all.Count) registros lidos ate agora)"
        }
        if ($items.Count -lt $Limit) { break }
        if ($items.Count -gt $Limit) {
            Write-Log "  ... $Endpoint retornou $($items.Count) registros de uma vez (acima do limit=$Limit); encerrando paginacao."
            break
        }
    }
    return ,$all.ToArray()
}

function Invoke-LojaApi {
    param([string]$Route, [string]$Method = "GET", [object]$BodyObj = $null)
    $url = "$($LojaApiUrl.TrimEnd('/'))/$($Route.TrimStart('/'))"
    $headers = @{
        "X-Sync-Token" = $SyncToken
        "Accept"       = "application/json"
    }
    try {
        if ($null -ne $BodyObj -and ($Method -eq "POST" -or $Method -eq "PUT")) {
            $jsonStr = $BodyObj | ConvertTo-Json -Depth 10 -Compress
            $bytes = [System.Text.Encoding]::UTF8.GetBytes($jsonStr)
            return Invoke-RestMethod -Uri $url -Method $Method -Headers $headers -ContentType "application/json; charset=utf-8" -Body $bytes -TimeoutSec 60
        } else {
            return Invoke-RestMethod -Uri $url -Method $Method -Headers $headers -TimeoutSec 30
        }
    } catch {
        $detalhe = $_.Exception.Message
        if ($_.Exception.Response) {
            try {
                $sr = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
                $respBody = $sr.ReadToEnd()
                if ($respBody) { $detalhe = "$detalhe | Resposta: $($respBody.Substring(0, [Math]::Min(280, $respBody.Length)))" }
            } catch {}
        }
        throw $detalhe
    }
}

function Build-CompactProduct {
    param([object]$p, [hashtable]$GruposMap, [string]$FilialLimpa)

    $cod = if ($p.codigo) { ([string]$p.codigo).Trim() } else { "" }
    $nom = if ($p.nome) { ([string]$p.nome).Trim() } else { "" }
    if ($cod -eq "" -or $nom -eq "") { return $null }

    # Resolve preco da filial localmente (evita enviar array enorme de precos no JSON)
    $precoFinal = 0.0
    if ($null -ne $p.preco) {
        try { $precoFinal = [double]$p.preco } catch {}
    }
    if ($p.precos -and $FilialLimpa -ne "") {
        foreach ($pf in @($p.precos)) {
            $pfFil = if ($pf.filial) { ([string]$pf.filial -replace "\D", "") } else { "" }
            if ($pfFil -eq $FilialLimpa -and $null -ne $pf.preco) {
                try {
                    $v = [double]$pf.preco
                    if ($v -gt 0) { $precoFinal = $v; break }
                } catch {}
            }
        }
    }

    # Resolve nome do grupo localmente
    $grupoNome = ""
    if ($p.categoriaEcommerce -and $p.categoriaEcommerce.nome) {
        $grupoNome = ([string]$p.categoriaEcommerce.nome).Trim()
    } elseif ($p.nomeGrupoProduto) {
        $grupoNome = ([string]$p.nomeGrupoProduto).Trim()
    } else {
        $gCod = ""
        if ($p.codigoGrupoProduto) { $gCod = [string]$p.codigoGrupoProduto }
        elseif ($p.idGrupoProduto) { $gCod = [string]$p.idGrupoProduto }
        if ($gCod -ne "" -and $GruposMap.ContainsKey($gCod)) {
            $grupoNome = $GruposMap[$gCod]
        }
    }
    if ($grupoNome -eq "") { $grupoNome = "GERAL" }

    $item = @{
        codigo           = $cod
        nome             = $nom
        preco            = $precoFinal
        nomeGrupoProduto = $grupoNome
        unidadeMedida    = if ($p.unidadeMedida) { ([string]$p.unidadeMedida).Trim() } else { "UN" }
        inativo          = if ($p.inativo -eq 1 -or $p.inativo -eq $true -or $p.inativo -eq "S") { 1 } else { 0 }
    }

    if ($p.ean) { $item["ean"] = ([string]$p.ean).Trim() }
    if ($p.referencia) { $item["referencia"] = ([string]$p.referencia).Trim() }
    elseif ($p.codigoFabricante) { $item["codigoFabricante"] = ([string]$p.codigoFabricante).Trim() }

    if ($p.pesoShop -and [double]$p.pesoShop -gt 0) { $item["pesoShop"] = [double]$p.pesoShop }
    elseif ($p.peso -and [double]$p.peso -gt 0) { $item["peso"] = [double]$p.peso }

    if ($p.alturaShop -and [double]$p.alturaShop -gt 0) { $item["alturaShop"] = [double]$p.alturaShop }
    if ($p.larguraShop -and [double]$p.larguraShop -gt 0) { $item["larguraShop"] = [double]$p.larguraShop }
    if ($p.comprimentoShop -and [double]$p.comprimentoShop -gt 0) { $item["comprimentoShop"] = [double]$p.comprimentoShop }
    if ($p.nomeFornecedor) { $item["nomeFornecedor"] = ([string]$p.nomeFornecedor).Trim() }

    if ($p.descricaoShop) { $item["descricaoShop"] = ([string]$p.descricaoShop).Trim() }
    elseif ($p.infoShop) { $item["infoShop"] = ([string]$p.infoShop).Trim() }
    elseif ($p.observacao) { $item["observacao"] = ([string]$p.observacao).Trim() }

    if ($p.caminhoImagem) { $item["caminhoImagem"] = ([string]$p.caminhoImagem).Trim() }
    if ($p.imagens -and @($p.imagens).Count -gt 0) { $item["imagens"] = @($p.imagens | Select-Object -First 3) }
    if ($p.tags -and @($p.tags).Count -gt 0) { $item["tags"] = @($p.tags) }

    return $item
}

$script:TotalNovos = 0
$script:TotalAtualizados = 0
$script:TotalRemovidos = 0
$script:SyncMarker = ""
$script:LoteCounter = 0

function Send-LoteComRetry {
    param(
        [array]$Itens,
        [hashtable]$SaldosMap,
        [bool]$EhInicio = $false,
        [bool]$EhFinal = $false,
        [bool]$EhCompleto = $false
    )
    if ($Itens.Count -eq 0 -and -not $EhFinal) { return }

    $saldosLote = @{}
    foreach ($it in $Itens) {
        $c = $it.codigo
        if ($SaldosMap.ContainsKey($c)) {
            $saldosLote[$c] = $SaldosMap[$c]
        }
    }

    $script:LoteCounter++
    $loteAtual = $script:LoteCounter

    $payload = @{
        produtos      = @($Itens)
        saldos        = $saldosLote
        filial_id     = $FilialId
        lote_index    = $loteAtual
        inicio        = $EhInicio
        finalizar     = $EhFinal
        completo      = $EhCompleto
        agente_origem = "$($env:COMPUTERNAME) ($YodaUrl)"
    }
    if ($script:SyncMarker -ne "") {
        $payload["sync_marker"] = $script:SyncMarker
    }

    try {
        $resPush = Invoke-LojaApi -Route "uniplus/sync-push" -Method "POST" -BodyObj $payload
        if (-not $resPush.ok) {
            throw "Erro no servidor: $($resPush.erro)"
        }
        if ($script:SyncMarker -eq "" -and $resPush.sync_marker) {
            $script:SyncMarker = [string]$resPush.sync_marker
        }
        $script:TotalNovos       += [int]$resPush.novos
        $script:TotalAtualizados += [int]$resPush.atualizados
        $script:TotalRemovidos   += [int]$resPush.removidos
    } catch {
        # Se lote grande falhar (ex: WAF/400) e puder dividir, divide ao meio automaticamente
        if ($Itens.Count -gt 10) {
            Write-Log "Lote #$loteAtual ($($Itens.Count) itens) falhou: $($_.Exception.Message). Dividindo pela metade e reenviando..." "WARN"
            $meio = [Math]::Floor($Itens.Count / 2)
            $parte1 = @($Itens[0..($meio - 1)])
            $parte2 = @($Itens[$meio..($Itens.Count - 1)])
            Send-LoteComRetry -Itens $parte1 -SaldosMap $SaldosMap -EhInicio $EhInicio -EhFinal $false -EhCompleto $false
            Send-LoteComRetry -Itens $parte2 -SaldosMap $SaldosMap -EhInicio $false -EhFinal $EhFinal -EhCompleto $EhCompleto
        } else {
            throw $_
        }
    }
}

# ==============================================================================
# EXECUÇÃO PRINCIPAL
# ==============================================================================
$LockFile = Join-Path $LogDir "sync.lock"
if (Test-Path $LockFile) {
    try {
        $oldPid = [int]((Get-Content $LockFile -Raw).Trim())
        $proc = Get-Process -Id $oldPid -ErrorAction SilentlyContinue
        if ($proc -and $proc.ProcessName -match "powershell|pwsh") {
            Write-Log "Outra sincronizacao ja esta em andamento (PID $oldPid). Ignorando execucao simultanea." "WARN"
            exit 0
        }
    } catch {}
}
Set-Content -Path $LockFile -Value $PID -Encoding ASCII

$sw = [System.Diagnostics.Stopwatch]::StartNew()
Write-Log "=================================================================="
Write-Log "Iniciando sincronizacao TudoParts <-> Uniplus Yoda ($YodaUrl | Filial $FilialId)"

try {
    # 1. Autenticar no Yoda
    Get-YodaToken | Out-Null

    # 2. Carregar grupos (hierarquia)
    $gruposMap = @{}
    try {
        $grupos = Get-YodaPaginated -Endpoint "/public-api/v1/commons/hierarquia" -Limit 100 -MaxPaginas 20
        foreach ($g in $grupos) {
            $gid = if ($g.id) { [string]$g.id } elseif ($g.codigo) { [string]$g.codigo } else { "" }
            $gnm = if ($g.descricao) { [string]$g.descricao } elseif ($g.nome) { [string]$g.nome } else { "" }
            if ($gid -ne "" -and $gnm -ne "") { $gruposMap[$gid] = $gnm.Trim() }
        }
        Write-Log "Grupos carregados do Yoda: $($gruposMap.Count)"
    } catch {
        Write-Log "Aviso ao buscar grupos (seguindo mesmo assim): $($_.Exception.Message)" "WARN"
    }

    # 3. Carregar saldos de estoque (/public-api/v2/saldo-estoque)
    Write-Log "Consultando saldos de estoque no Yoda (/public-api/v2/saldo-estoque | Filial $FilialId)..."
    $saldosRaw = @()
    try {
        if ($FilialId -ne "") {
            $saldosRaw = Get-YodaPaginated -Endpoint "/public-api/v2/saldo-estoque?currenttimemillis=1&filial=$FilialId" -Limit 100 -MaxPaginas $MaxPages -StartOffset 0
        }
        if ($saldosRaw.Count -eq 0) {
            Write-Log "  Tentando /public-api/v2/saldo-estoque?currenttimemillis=1 (todas as filiais)..." "WARN"
            $saldosRaw = Get-YodaPaginated -Endpoint "/public-api/v2/saldo-estoque?currenttimemillis=1" -Limit 100 -MaxPaginas $MaxPages -StartOffset 0
        }
        if ($saldosRaw.Count -eq 0 -and $FilialId -ne "") {
            Write-Log "  Tentando /public-api/v2/saldo-estoque?filial=$FilialId..." "WARN"
            $saldosRaw = Get-YodaPaginated -Endpoint "/public-api/v2/saldo-estoque?filial=$FilialId" -Limit 100 -MaxPaginas $MaxPages -StartOffset 0
        }
        if ($saldosRaw.Count -eq 0) {
            Write-Log "  Tentando /public-api/v2/saldo-estoque sem filtro..." "WARN"
            $saldosRaw = Get-YodaPaginated -Endpoint "/public-api/v2/saldo-estoque" -Limit 100 -MaxPaginas $MaxPages -StartOffset 0
        }
    } catch {
        Write-Log "Aviso ao consultar /public-api/v2/saldo-estoque: $($_.Exception.Message)" "WARN"
    }

    $saldosMap = @{}
    foreach ($s in $saldosRaw) {
        $codP = ""
        if ($s.PSObject.Properties["produto"] -and $s.produto) { $codP = ([string]$s.produto).Trim() }
        elseif ($s.PSObject.Properties["codigoProduto"] -and $s.codigoProduto) { $codP = ([string]$s.codigoProduto).Trim() }
        elseif ($s.PSObject.Properties["codigo"] -and $s.codigo) { $codP = ([string]$s.codigo).Trim() }
        if ($codP -eq "") { continue }

        $qtd = 0.0
        if ($s.PSObject.Properties["saldo"] -and $null -ne $s.saldo) { $qtd = [double]$s.saldo }
        elseif ($s.PSObject.Properties["saldoDisponivel"] -and $null -ne $s.saldoDisponivel) { $qtd = [double]$s.saldoDisponivel }
        elseif ($s.PSObject.Properties["saldoPrevisto"] -and $null -ne $s.saldoPrevisto) { $qtd = [double]$s.saldoPrevisto }
        elseif ($s.PSObject.Properties["estoque"] -and $null -ne $s.estoque) { $qtd = [double]$s.estoque }
        elseif ($s.PSObject.Properties["quantidade"] -and $null -ne $s.quantidade) { $qtd = [double]$s.quantidade }

        if (-not $saldosMap.ContainsKey($codP)) { $saldosMap[$codP] = 0.0 }
        $saldosMap[$codP] += $qtd
    }
    $comSaldoPositivo = @($saldosMap.Values | Where-Object { $_ -gt 0 }).Count
    Write-Log "Saldos de estoque lidos: $($saldosMap.Count) produtos (com saldo > 0: $comSaldoPositivo | registros brutos: $($saldosRaw.Count))."
    if ($saldosRaw.Count -gt 0 -and $saldosMap.Count -eq 0) {
        $sampleSaldo = ($saldosRaw[0] | ConvertTo-Json -Depth 4 -Compress)
        Write-Log "Amostra bruta de saldo-estoque: $sampleSaldo" "WARN"
    }

    # 4. Streaming de Produtos (/public-api/v1/produtos -> envia em lotes de 50 a medida que le)
    Write-Log "Consultando e enviando catalogo de produtos em tempo real..."
    $filialLimpa = ($FilialId -replace "\D", "")
    $buffer = New-Object System.Collections.ArrayList
    $totalLidosYoda = 0
    $primeiroEnvio = $true
    $catalogoCompleto = $false
    $prevFirstProdCode = $null

    for ($page = 0; $page -lt $MaxPages; $page++) {
        $data = Invoke-YodaApi -Path "/public-api/v1/produtos?offset=${page}&limit=100" -Method "GET"
        $items = @(Extract-YodaItems -Data $data)

        if ($items.Count -eq 0) {
            $catalogoCompleto = $true
            break
        }

        $firstProdCode = if ($items[0].codigo) { [string]$items[0].codigo } else { "" }
        if ($null -ne $prevFirstProdCode -and $firstProdCode -ne "" -and $firstProdCode -eq $prevFirstProdCode) {
            Write-Log "Pagina $page repetiu o codigo inicial ($firstProdCode). Encerrando paginacao." "WARN"
            $catalogoCompleto = $true
            break
        }
        $prevFirstProdCode = $firstProdCode

        foreach ($p in $items) {
            $totalLidosYoda++
            $compact = Build-CompactProduct -p $p -GruposMap $gruposMap -FilialLimpa $filialLimpa
            if ($null -ne $compact) {
                [void]$buffer.Add($compact)
            }

            if ($buffer.Count -ge $TamanhoLote) {
                $loteEnvio = @($buffer.ToArray())
                $buffer.Clear()
                Send-LoteComRetry -Itens $loteEnvio -SaldosMap $saldosMap -EhInicio $primeiroEnvio -EhFinal $false -EhCompleto $false
                $primeiroEnvio = $false
            }
        }

        if ((($page + 1) % 5) -eq 0) {
            Write-Log "  Progresso: pagina $($page + 1) | Lidos do Yoda: $totalLidosYoda | Gravados na loja (Novos: $($script:TotalNovos), Atualizados: $($script:TotalAtualizados))"
        }

        if ($items.Count -lt 100) {
            $catalogoCompleto = $true
            break
        }
    }

    if ($totalLidosYoda -eq 0) {
        Write-Log "Nenhum produto retornado pelo Yoda. Abortando para proteger o catalogo." "WARN"
        exit 0
    }

    # Envia lote restante e finaliza sessao de sincronizacao (espelho exclusivo)
    $restante = @($buffer.ToArray())
    Send-LoteComRetry -Itens $restante -SaldosMap $saldosMap -EhInicio $primeiroEnvio -EhFinal $true -EhCompleto $catalogoCompleto

    Write-Log "Catalogo sincronizado! Lidos: $totalLidosYoda | Novos: $($script:TotalNovos) | Atualizados: $($script:TotalAtualizados) | Removidos: $($script:TotalRemovidos) | Completo: $catalogoCompleto"

    # 5. (Opcional) Puxar pedidos novos da loja e lancar DAV no Yoda
    if ($EnviarPedidosDav) {
        Write-Log "Verificando pedidos pendentes na loja para envio de DAV ao Yoda..."
        $pendRes = Invoke-LojaApi -Route "uniplus/pedidos-pendentes" -Method "GET"
        $pedidos = @($pendRes.pedidos)
        Write-Log "Pedidos pendentes encontrados: $($pedidos.Count)"

        foreach ($pd in $pedidos) {
            try {
                $doc = ""
                if ($pd.cliente -and $pd.cliente.cnpj) { $doc = ($pd.cliente.cnpj -replace "\D", "") }
                $itensDav = @()
                $nr = 1
                foreach ($it in $pd.itens) {
                    $q = if ($it.quantidade) { [double]$it.quantidade } else { [double]$it.qtd }
                    $vu = if ($it.valor_unitario) { [double]$it.valor_unitario } else { [double]$it.preco }
                    $itensDav += @{
                        nrItem              = $nr++
                        produto             = [string]$it.codigo
                        quantidade          = $q
                        precoUnitario       = $vu
                        precoTotal          = [Math]::Round($q * $vu, 2)
                        informacaoAdicional = if ($it.nome) { ([string]$it.nome).Substring(0, [Math]::Min(120, ([string]$it.nome).Length)) } else { "" }
                    }
                }

                $davObj = @{
                    filial               = $FilialId
                    data                 = (Get-Date -Format "yyyy-MM-dd")
                    codigoECommerce      = [string]$pd.dav
                    origemVendaEcommerce = "TudoParts"
                    observacao           = "Pedido E-commerce TudoParts $($pd.dav)"
                    valor                = [double]$pd.total
                    valorFrete           = if ($pd.frete -and $pd.frete.valor) { [double]$pd.frete.valor } else { 0.0 }
                    desconto             = if ($pd.pagamento -and $pd.pagamento.desconto) { [double]$pd.pagamento.desconto } else { 0.0 }
                    nomeCliente          = if ($pd.cliente -and $pd.cliente.nome) { [string]$pd.cliente.nome } else { "Cliente E-commerce" }
                    itens                = $itensDav
                }
                if ($doc -ne "") { $davObj["cnpjCpfCliente"] = $doc }

                $resDav = Invoke-YodaApi -Path "/public-api/v1/davs" -Method "POST" -BodyObj @{ dav = $davObj }
                $codGerado = if ($resDav.codigoGerado) { [string]$resDav.codigoGerado } else { $null }
                Invoke-LojaApi -Route "uniplus/pedido-sincronizado" -Method "POST" -BodyObj @{
                    pedido_id          = [string]$pd.id
                    codigo_dav_uniplus = $codGerado
                } | Out-Null
                Write-Log "Pedido $($pd.dav) enviado ao Yoda com sucesso! DAV gerado: $codGerado"
            } catch {
                Write-Log "Erro ao enviar pedido $($pd.dav) ao Yoda: $($_.Exception.Message)" "ERROR"
            }
        }
    }

    $sw.Stop()
    Write-Log "Sincronizacao finalizada com sucesso em $([Math]::Round($sw.Elapsed.TotalSeconds, 1))s."
    exit 0
} catch {
    Write-Log "FALHA NA SINCRONIZACAO: $($_.Exception.Message)" "ERROR"
    exit 1
} finally {
    Remove-Item -Path $LockFile -Force -ErrorAction SilentlyContinue
}
