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
    [string]$FilialId         = "1",
    [int]$TamanhoLote         = 150,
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

# Habilita TLS 1.2 e aceita certificado SSL auto-assinado do Servidor Yoda (equivalente a curl -k)
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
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
        if ($BodyObj -ne $null -and ($Method -eq "POST" -or $Method -eq "PUT")) {
            $jsonStr = $BodyObj | ConvertTo-Json -Depth 12 -Compress
            $bytes = [System.Text.Encoding]::UTF8.GetBytes($jsonStr)
            return Invoke-RestMethod -Uri $url -Method $Method -Headers $headers -ContentType "application/json; charset=utf-8" -Body $bytes -TimeoutSec 30
        } else {
            return Invoke-RestMethod -Uri $url -Method $Method -Headers $headers -ContentType "application/json" -TimeoutSec 30
        }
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

function Get-YodaPaginated {
    param([string]$Endpoint, [int]$Limit = 100, [int]$MaxPages = 300)
    $all = New-Object System.Collections.ArrayList
    for ($page = 0; $page -lt $MaxPages; $page++) {
        $sep = if ($Endpoint -match "\?") { "&" } else { "?" }
        $path = "${Endpoint}${sep}offset=${page}&limit=${Limit}"
        $data = Invoke-YodaApi -Path $path -Method "GET"

        $items = @()
        if ($data -is [System.Array]) {
            $items = $data
        } elseif ($data -ne $null) {
            if ($data.PSObject.Properties["value"]) { $items = @($data.value) }
            elseif ($data.PSObject.Properties["content"]) { $items = @($data.content) }
            elseif ($data.PSObject.Properties["items"]) { $items = @($data.items) }
            else { $items = @($data) }
        }

        if ($items.Count -eq 0) { break }
        foreach ($it in $items) { [void]$all.Add($it) }
        if ($items.Count -lt $Limit) { break }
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
    if ($BodyObj -ne $null -and ($Method -eq "POST" -or $Method -eq "PUT")) {
        $jsonStr = $BodyObj | ConvertTo-Json -Depth 12 -Compress
        $bytes = [System.Text.Encoding]::UTF8.GetBytes($jsonStr)
        return Invoke-RestMethod -Uri $url -Method $Method -Headers $headers -ContentType "application/json; charset=utf-8" -Body $bytes -TimeoutSec 60
    } else {
        return Invoke-RestMethod -Uri $url -Method $Method -Headers $headers -TimeoutSec 30
    }
}

# ==============================================================================
# EXECUÇÃO PRINCIPAL
# ==============================================================================
$sw = [System.Diagnostics.Stopwatch]::StartNew()
Write-Log "=================================================================="
Write-Log "Iniciando sincronizacao TudoParts <-> Uniplus Yoda ($YodaUrl)"

try {
    # 1. Autenticar no Yoda
    Get-YodaToken | Out-Null

    # 2. Carregar grupos (hierarquia)
    $gruposMap = @{}
    try {
        $grupos = Get-YodaPaginated -Endpoint "/public-api/v1/commons/hierarquia" -Limit 100 -MaxPages 20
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
    Write-Log "Consultando saldos de estoque no Yoda (/public-api/v2/saldo-estoque)..."
    $saldosRaw = Get-YodaPaginated -Endpoint "/public-api/v2/saldo-estoque" -Limit 100 -MaxPages 300
    $saldosMap = @{}
    foreach ($s in $saldosRaw) {
        $codP = if ($s.produto) { ([string]$s.produto).Trim() } else { "" }
        if ($codP -eq "") { continue }
        $qtd = 0.0
        if ($s.saldo -ne $null) { $qtd = [double]$s.saldo }
        elseif ($s.saldoPrevisto -ne $null) { $qtd = [double]$s.saldoPrevisto }
        if (-not $saldosMap.ContainsKey($codP)) { $saldosMap[$codP] = 0.0 }
        $saldosMap[$codP] += $qtd
    }
    Write-Log "Saldos de estoque lidos: $($saldosMap.Count) produtos."

    # 4. Carregar todos os produtos (/public-api/v1/produtos)
    Write-Log "Consultando catalogo de produtos no Yoda (/public-api/v1/produtos)..."
    $produtosRaw = Get-YodaPaginated -Endpoint "/public-api/v1/produtos" -Limit 100 -MaxPages 300
    Write-Log "Total de produtos retornados pelo Yoda: $($produtosRaw.Count)"

    if ($produtosRaw.Count -eq 0) {
        Write-Log "Nenhum produto retornado pelo Yoda. Abortando envio para proteger o catalogo." "WARN"
        exit 0
    }

    # Monta lista enxuta com apenas os campos relevantes de e-commerce (deixa o envio super rapido!)
    $produtosEnxutos = New-Object System.Collections.ArrayList
    $todosCodigos = New-Object System.Collections.ArrayList

    foreach ($p in $produtosRaw) {
        $cod = if ($p.codigo) { ([string]$p.codigo).Trim() } else { "" }
        $nom = if ($p.nome) { ([string]$p.nome).Trim() } else { "" }
        if ($cod -eq "" -or $nom -eq "") { continue }

        [void]$todosCodigos.Add($cod)

        $item = @{
            codigo             = $cod
            nome               = $nom
            preco              = $p.preco
            precos             = $p.precos
            unidadeMedida      = $p.unidadeMedida
            ean                = $p.ean
            referencia         = $p.referencia
            codigoFabricante   = $p.codigoFabricante
            codigoGrupoProduto = $p.codigoGrupoProduto
            idGrupoProduto     = $p.idGrupoProduto
            nomeGrupoProduto   = $p.nomeGrupoProduto
            categoriaEcommerce = $p.categoriaEcommerce
            peso               = $p.peso
            pesoShop           = $p.pesoShop
            alturaShop         = $p.alturaShop
            larguraShop        = $p.larguraShop
            comprimentoShop    = $p.comprimentoShop
            nomeFornecedor     = $p.nomeFornecedor
            descricaoShop      = $p.descricaoShop
            infoShop           = $p.infoShop
            observacao         = $p.observacao
            caminhoImagem      = $p.caminhoImagem
            imagens            = $p.imagens
            tags               = $p.tags
            inativo            = $p.inativo
        }
        [void]$produtosEnxutos.Add($item)
    }

    # 5. Enviar em lotes para a loja na Locaweb
    $total = $produtosEnxutos.Count
    $totalNovos = 0
    $totalAtualizados = 0
    $totalRemovidos = 0
    $loteNum = 0

    for ($i = 0; $i -lt $total; $i += $TamanhoLote) {
        $loteNum++
        $fim = [Math]::Min($i + $TamanhoLote - 1, $total - 1)
        $slice = @($produtosEnxutos[$i..$fim])
        $ehUltimo = ($fim -ge ($total - 1))

        # Filtra saldos somente dos itens deste lote para reduzir payload
        $saldosLote = @{}
        foreach ($it in $slice) {
            $c = $it.codigo
            if ($saldosMap.ContainsKey($c)) {
                $saldosLote[$c] = $saldosMap[$c]
            }
        }

        $payload = @{
            produtos      = $slice
            saldos        = $saldosLote
            grupos        = $gruposMap
            filial_id     = $FilialId
            lote_index    = $loteNum
            finalizar     = $ehUltimo
            agente_origem = "$($env:COMPUTERNAME) ($YodaUrl)"
        }
        if ($ehUltimo) {
            $payload["todos_codigos"] = $todosCodigos.ToArray()
        }

        Write-Log "Enviando lote #$loteNum ($($slice.Count) itens) para TudoParts..."
        $resPush = Invoke-LojaApi -Route "uniplus/sync-push" -Method "POST" -BodyObj $payload
        if (-not $resPush.ok) {
            throw "Erro ao enviar lote #${loteNum}: $($resPush.erro)"
        }
        $totalNovos       += [int]$resPush.novos
        $totalAtualizados += [int]$resPush.atualizados
        $totalRemovidos   += [int]$resPush.removidos
    }

    Write-Log "Catalogo sincronizado! Novos: $totalNovos | Atualizados: $totalAtualizados | Removidos: $totalRemovidos"

    # 6. (Opcional) Puxar pedidos novos da loja e lancar DAV no Yoda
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
}
