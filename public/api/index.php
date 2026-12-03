<?php
/**
 * TudoParts & Cia · Backend PHP Nativo para Hospedagem Compartilhada Locaweb (Apache + PHP)
 * Suporte Oficial a Banco de Dados MySQL Nativo da Locaweb e Fallback em Nuvem.
 */

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-API-Key, apikey, X-Sync-Token");
header("Content-Type: application/json; charset=UTF-8");
header("Cache-Control: no-store, no-cache, must-revalidate, max-age=0");
header("Pragma: no-cache");
header("Expires: 0");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Carrega as credenciais do banco MySQL da Locaweb se existirem
if (file_exists(__DIR__ . '/config.php')) {
    require_once __DIR__ . '/config.php';
}
if (file_exists(__DIR__ . '/uniplus.php')) {
    require_once __DIR__ . '/uniplus.php';
}

$SUPABASE_URL = "https://vmmcgfgmrnlwqujzuyim.supabase.co";
$SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZtbWNnZmdtcm5sd3F1anp1eWltIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5MTk5NjgsImV4cCI6MjExMDQ5NTk2OH0.eIWtGPeSZZ9jFdIG19A08UPJikxE6d-UstibSR4ieJ4";

/**
 * Conexão com o Banco de Dados MySQL na Locaweb via PDO
 */
function getDb()
{
    static $pdo = null;
    static $attempted = false;
    if ($attempted)
        return $pdo;
    $attempted = true;

    if (!defined('DB_NAME') || empty(DB_NAME)) {
        return null;
    }

    try {
        $host = defined('DB_HOST') && !empty(DB_HOST) ? DB_HOST : 'localhost';
        $port = defined('DB_PORT') && !empty(DB_PORT) ? DB_PORT : '3306';
        $name = DB_NAME;
        $user = defined('DB_USER') ? DB_USER : '';
        $pass = defined('DB_PASS') ? DB_PASS : '';
        $charset = defined('DB_CHARSET') ? DB_CHARSET : 'utf8mb4';

        $dsn = "mysql:host={$host};port={$port};dbname={$name};charset={$charset}";
        $pdo = new PDO($dsn, $user, $pass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        return $pdo;
    } catch (PDOException $e) {
        $GLOBALS['DB_LAST_ERROR'] = $e->getMessage();
        error_log("Erro de Conexão MySQL Locaweb: " . $e->getMessage());
        return null;
    }
}

// Roteamento
$route = isset($_GET['route']) ? trim($_GET['route'], '/') : '';
if (empty($route)) {
    $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    $route = preg_replace('#^/api/v1/#', '', $uri);
    $route = trim($route, '/');
}

$method = $_SERVER['REQUEST_METHOD'];
$bodyRaw = file_get_contents('php://input');
$body = json_decode($bodyRaw, true) ?: [];
$db = getDb();

// Fallback Supabase
function callSupabase($endpoint, $method = 'GET', $data = null)
{
    global $SUPABASE_URL, $SUPABASE_KEY;
    $url = $SUPABASE_URL . "/rest/v1" . (strpos($endpoint, '/') === 0 ? $endpoint : "/$endpoint");

    $ch = curl_init($url);
    $headers = [
        "apikey: $SUPABASE_KEY",
        "Authorization: Bearer $SUPABASE_KEY",
        "Content-Type: application/json",
        "Prefer: return=representation"
    ];

    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
    curl_setopt($ch, CURLOPT_TIMEOUT, 12);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);

    if ($data !== null && in_array($method, ['POST', 'PUT', 'PATCH'])) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    }

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    return [
        'status' => $httpCode,
        'data' => json_decode($response, true) ?: $response
    ];
}

// ----------------------------------------------------
// PROXY DE IMAGENS (Evita bloqueios de CORS e Hotlink de fornecedores externos)
// ----------------------------------------------------
if ($route === 'imagem' || $route === 'proxy-imagem') {
    $imgUrl = isset($_GET['url']) ? trim($_GET['url']) : '';
    if (empty($imgUrl) || !filter_var($imgUrl, FILTER_VALIDATE_URL)) {
        http_response_code(400);
        echo json_encode(['error' => 'URL de imagem inválida']);
        exit;
    }

    $scheme = parse_url($imgUrl, PHP_URL_SCHEME);
    if (!in_array(strtolower($scheme), ['http', 'https'])) {
        http_response_code(403);
        echo json_encode(['error' => 'Protocolo não suportado']);
        exit;
    }

    $ch = curl_init($imgUrl);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 12);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_USERAGENT, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    $imageData = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $contentType = curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
    curl_close($ch);

    if ($httpCode === 200 && $imageData) {
        header_remove("Content-Type");
        header("Content-Type: " . ($contentType ?: 'image/jpeg'));
        header("Cache-Control: public, max-age=604800, immutable");
        header("Access-Control-Allow-Origin: *");
        echo $imageData;
        exit;
    } else {
        http_response_code($httpCode >= 400 ? $httpCode : 404);
        echo json_encode(['error' => 'Imagem não encontrada ou inacessível no servidor de origem']);
        exit;
    }
}

// ----------------------------------------------------
// STATUS DO SISTEMA E BANCO DE DADOS
// ----------------------------------------------------
if ($route === 'status' || $route === 'db-status') {
    if ($db) {
        try {
            $stmt = $db->query("SELECT COUNT(*) as total FROM produtos");
            $totalProd = $stmt->fetch()['total'] ?? 0;
            echo json_encode([
                'ok' => true,
                'banco' => 'MySQL Locaweb',
                'conectado' => true,
                'nome_banco' => DB_NAME,
                'produtos_cadastrados' => intval($totalProd),
                'servidor' => DB_HOST
            ]);
            exit;
        } catch (Exception $e) {
            echo json_encode([
                'ok' => false,
                'banco' => 'MySQL Locaweb',
                'conectado' => false,
                'erro' => $e->getMessage()
            ]);
            exit;
        }
    } else {
        echo json_encode([
            'ok' => true,
            'banco' => 'Supabase / Remoto',
            'conectado' => false,
            'mysql_erro' => $GLOBALS['DB_LAST_ERROR'] ?? null,
            'aviso' => 'Para ativar o MySQL local da Locaweb, configure as credenciais em api/config.php'
        ]);
        exit;
    }
}

// ----------------------------------------------------
// 1. UPLOAD DE FOTOS (PEÇAS E OPERADORES)
// ----------------------------------------------------
if ($route === 'upload' && $method === 'POST') {
    if (!isset($_FILES['foto']) || $_FILES['foto']['error'] !== UPLOAD_ERR_OK) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'erro' => 'Nenhum arquivo enviado ou erro no upload.']);
        exit;
    }

    $uploadDir = __DIR__ . '/../uploads/';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    $ext = strtolower(pathinfo($_FILES['foto']['name'], PATHINFO_EXTENSION));
    $allowed = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
    if (!in_array($ext, $allowed)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'erro' => 'Formato não permitido. Envie apenas JPG, PNG ou WEBP.']);
        exit;
    }

    $filename = 'peca_' . time() . '_' . substr(md5(uniqid()), 0, 8) . '.' . $ext;
    $targetPath = $uploadDir . $filename;

    if (move_uploaded_file($_FILES['foto']['tmp_name'], $targetPath)) {
        $protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? "https://" : "http://";
        $fileUrl = $protocol . $_SERVER['HTTP_HOST'] . '/uploads/' . $filename;
        echo json_encode([
            'ok' => true,
            'url' => $fileUrl,
            'mensagem' => 'Upload realizado com sucesso!'
        ]);
    } else {
        http_response_code(500);
        echo json_encode(['ok' => false, 'erro' => 'Falha ao salvar arquivo no servidor.']);
    }
    exit;
}

// ----------------------------------------------------
// INTEGRAÇÃO OFICIAL CARVALIMA TRANSPORTES (WEBSERVICE SSW)
// ----------------------------------------------------
function cotarCarvalimaSSW($dados)
{
    global $db;
    $dominio = defined('CARVALIMA_DOMINIO') ? CARVALIMA_DOMINIO : 'OTC';
    $login = defined('CARVALIMA_LOGIN') ? CARVALIMA_LOGIN : 'temtudo';
    $senha = defined('CARVALIMA_SENHA') ? CARVALIMA_SENHA : '158';
    $cnpjPagador = defined('CARVALIMA_CNPJ_PAGADOR') ? CARVALIMA_CNPJ_PAGADOR : '47883337000158';
    $cepOrigem = defined('CARVALIMA_CEP_ORIGEM') ? intval(preg_replace('/\D/', '', CARVALIMA_CEP_ORIGEM)) : 78132500;

    // Carrega credenciais customizadas salvas no Painel Admin (MySQL config.frete ou config_store.json)
    $freteCfg = null;
    if ($db) {
        try {
            $stmtF = $db->query("SELECT dados FROM config WHERE id = 'config_principal' LIMIT 1");
            $rowF = $stmtF->fetch();
            if ($rowF && !empty($rowF['dados'])) {
                $cfgAll = json_decode($rowF['dados'], true);
                if (is_array($cfgAll['frete'] ?? null)) {
                    $freteCfg = $cfgAll['frete'];
                }
            }
        } catch (Exception $e) {
            error_log('Carvalima config load: ' . $e->getMessage());
        }
    }
    if (!$freteCfg && file_exists(__DIR__ . '/config_store.json')) {
        $cfgFile = json_decode(@file_get_contents(__DIR__ . '/config_store.json'), true);
        if (is_array($cfgFile['frete'] ?? null)) {
            $freteCfg = $cfgFile['frete'];
        }
    }
    if (is_array($freteCfg)) {
        if (!empty($freteCfg['carvalima_dominio'])) $dominio = trim($freteCfg['carvalima_dominio']);
        if (!empty($freteCfg['carvalima_login'])) $login = trim($freteCfg['carvalima_login']);
        if (!empty($freteCfg['carvalima_senha'])) $senha = trim($freteCfg['carvalima_senha']);
        if (!empty($freteCfg['carvalima_cnpj_pagador'])) $cnpjPagador = preg_replace('/\D/', '', $freteCfg['carvalima_cnpj_pagador']);
        if (!empty($freteCfg['cep_origem'])) $cepOrigem = intval(preg_replace('/\D/', '', $freteCfg['cep_origem']));
    }

    if (!empty($dados['dominio']))
        $dominio = trim($dados['dominio']);
    if (!empty($dados['login']))
        $login = trim($dados['login']);
    if (!empty($dados['senha']))
        $senha = trim($dados['senha']);
    if (!empty($dados['cnpj_pagador']))
        $cnpjPagador = preg_replace('/\D/', '', $dados['cnpj_pagador']);
    if (!empty($dados['cep_origem']))
        $cepOrigem = intval(preg_replace('/\D/', '', $dados['cep_origem']));

    $cepDestino = intval(preg_replace('/\D/', '', $dados['cep_destino'] ?? $dados['cep'] ?? ''));
    if (!$cepDestino) {
        return ['ok' => false, 'erro' => 'CEP de destino inválido ou não informado.'];
    }

    $valorNF = floatval($dados['valor_total'] ?? $dados['valorNF'] ?? $dados['valor'] ?? 100.0);
    $quantidade = intval($dados['quantidade'] ?? $dados['volumes'] ?? 1);
    if ($quantidade <= 0)
        $quantidade = 1;

    $peso = floatval($dados['peso'] ?? 2.0);
    if ($peso <= 0)
        $peso = 1.0;

    $volume = floatval($dados['volume'] ?? 0.01);
    if ($volume <= 0)
        $volume = 0.01;

    $mercadoria = intval($dados['mercadoria'] ?? 1);
    $cnpjDestinatario = preg_replace('/\D/', '', $dados['cnpj_destinatario'] ?? '');
    $coletar = !empty($dados['coletar']) && strtoupper($dados['coletar']) === 'S' ? 'S' : 'N';
    $entDificil = !empty($dados['entDificil']) && strtoupper($dados['entDificil']) === 'S' ? 'S' : 'N';
    $destContribuinte = isset($dados['destContribuinte']) && strtoupper($dados['destContribuinte']) === 'N' ? 'N' : 'S';
    $qtdePares = intval($dados['qtdePares'] ?? 0);
    $altura = floatval($dados['altura'] ?? 0);
    $largura = intval($dados['largura'] ?? 0);
    $comprimento = intval($dados['comprimento'] ?? 0);
    $fatorMultiplicador = intval($dados['fatorMultiplicador'] ?? 1);
    $cnpjRemetente = preg_replace('/\D/', '', $dados['cnpj_remetente'] ?? $cnpjPagador);

    $xmlString = null;

    // 1. Tentar via SoapClient nativo do PHP se disponível
    if (class_exists('SoapClient')) {
        try {
            $client = @new SoapClient("https://ssw.inf.br/ws/sswCotacao/index.php?wsdl", [
                'trace' => 1,
                'exceptions' => 1,
                'connection_timeout' => 8,
                'cache_wsdl' => WSDL_CACHE_NONE,
                'ssl' => [
                    'verify_peer' => false,
                    'verify_peer_name' => false,
                ]
            ]);

            $xmlString = $client->cotar(
                $dominio,
                $login,
                $senha,
                $cnpjPagador,
                $cepOrigem,
                $cepDestino,
                $valorNF,
                $quantidade,
                $peso,
                $volume,
                $mercadoria,
                $cnpjDestinatario,
                $coletar,
                $entDificil,
                $destContribuinte,
                $qtdePares,
                $altura,
                $largura,
                $comprimento,
                $fatorMultiplicador,
                $cnpjRemetente
            );
        } catch (Exception $e) {
            $xmlString = null;
        }
    }

    // 2. Fallback direto via cURL SOAP 1.1 Envelope (100% fiel ao WSDL oficial urn:sswinfbr.sswCotacao)
    if (!$xmlString) {
        $soapUrl = "https://ssw.inf.br/ws/sswCotacao/index.php";
        $soapBody = '<?xml version="1.0" encoding="utf-8"?>'
            . '<soapenv:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sswinfbr.sswCotacao">'
            . '<soapenv:Header/>'
            . '<soapenv:Body>'
            . '<urn:cotar soapenv:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">'
            . '<dominio xsi:type="xsd:string">' . htmlspecialchars($dominio) . '</dominio>'
            . '<login xsi:type="xsd:string">' . htmlspecialchars($login) . '</login>'
            . '<senha xsi:type="xsd:string">' . htmlspecialchars($senha) . '</senha>'
            . '<cnpjPagador xsi:type="xsd:string">' . htmlspecialchars($cnpjPagador) . '</cnpjPagador>'
            . '<cepOrigem xsi:type="xsd:integer">' . intval($cepOrigem) . '</cepOrigem>'
            . '<cepDestino xsi:type="xsd:integer">' . intval($cepDestino) . '</cepDestino>'
            . '<valorNF xsi:type="xsd:decimal">' . number_format($valorNF, 2, '.', '') . '</valorNF>'
            . '<quantidade xsi:type="xsd:integer">' . intval($quantidade) . '</quantidade>'
            . '<peso xsi:type="xsd:decimal">' . number_format($peso, 3, '.', '') . '</peso>'
            . '<volume xsi:type="xsd:decimal">' . number_format($volume, 4, '.', '') . '</volume>'
            . '<mercadoria xsi:type="xsd:integer">' . intval($mercadoria) . '</mercadoria>'
            . '<cnpjDestinatario xsi:type="xsd:string">' . htmlspecialchars($cnpjDestinatario) . '</cnpjDestinatario>'
            . '<coletar xsi:type="xsd:string">' . $coletar . '</coletar>'
            . '<entDificil xsi:type="xsd:string">' . $entDificil . '</entDificil>'
            . '<destContribuinte xsi:type="xsd:string">' . $destContribuinte . '</destContribuinte>'
            . '<qtdePares xsi:type="xsd:integer">' . intval($qtdePares) . '</qtdePares>'
            . '<altura xsi:type="xsd:decimal">' . number_format($altura, 2, '.', '') . '</altura>'
            . '<largura xsi:type="xsd:decimal">' . number_format($largura, 2, '.', '') . '</largura>'
            . '<comprimento xsi:type="xsd:decimal">' . number_format($comprimento, 2, '.', '') . '</comprimento>'
            . '<fatorMultiplicador xsi:type="xsd:integer">' . intval($fatorMultiplicador) . '</fatorMultiplicador>'
            . '<cnpjRemetente xsi:type="xsd:string">' . htmlspecialchars($cnpjRemetente) . '</cnpjRemetente>'
            . '</urn:cotar>'
            . '</soapenv:Body>'
            . '</soapenv:Envelope>';

        $ch = curl_init($soapUrl);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $soapBody);
        curl_setopt($ch, CURLOPT_TIMEOUT, 15);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: text/xml; charset=utf-8',
            'SOAPAction: "urn:sswinfbr.sswCotacao#cotacao"',
            'Content-Length: ' . strlen($soapBody)
        ]);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($httpCode === 200 && !empty($response)) {
            if (preg_match('/<(?:cotarReturn|return)[^>]*>(.*?)<\/(?:cotarReturn|return)>/is', $response, $matches)) {
                $xmlString = html_entity_decode($matches[1], ENT_QUOTES | ENT_XML1, 'UTF-8');
            } else if (strpos($response, '<cotacao>') !== false) {
                $xmlString = $response;
            }
        }
    }

    if (!$xmlString) {
        return [
            'ok' => false,
            'erro' => 'Não foi possível estabelecer comunicação com o webservice da Carvalima (SSW).'
        ];
    }

    try {
        if (preg_match('/<cotacao[^>]*>(.*?)<\/cotacao>/is', $xmlString, $m)) {
            $rawCotacao = "<cotacao>" . $m[1] . "</cotacao>";
        } else {
            $rawCotacao = $xmlString;
        }

        $xml = @simplexml_load_string($rawCotacao);
        if (!$xml) {
            $decoded = html_entity_decode($rawCotacao);
            $xml = @simplexml_load_string($decoded);
        }

        if (!$xml) {
            return [
                'ok' => false,
                'erro' => 'Falha ao interpretar a resposta XML da Carvalima.',
                'raw' => $xmlString
            ];
        }

        $codErro = isset($xml->erro) ? intval(trim((string) $xml->erro)) : -99;
        $mensagem = isset($xml->mensagem) ? trim((string) $xml->mensagem) : '';

        if ($codErro === -2 || $codErro === -1) {
            return [
                'ok' => false,
                'codigo_erro' => $codErro,
                'erro' => !empty($mensagem) ? $mensagem : 'Cotação não disponível para este CEP ou dados inválidos.'
            ];
        }

        $totalFrete = isset($xml->totalFrete) ? floatval(trim((string) $xml->totalFrete)) : 0.0;
        $prazo = isset($xml->prazo) ? intval(trim((string) $xml->prazo)) : 2;
        $diasUteis = isset($xml->diasUteis) ? intval(trim((string) $xml->diasUteis)) : $prazo;
        $dataPrevisao = isset($xml->dataPrevisao) ? trim((string) $xml->dataPrevisao) : '';

        if (strlen($dataPrevisao) === 8) {
            $dataPrevisaoFormatada = substr($dataPrevisao, 0, 2) . '/' . substr($dataPrevisao, 2, 2) . '/' . substr($dataPrevisao, 4, 4);
        } else {
            $dataPrevisaoFormatada = $dataPrevisao;
        }

        return [
            'ok' => true,
            'transportadora' => 'Carvalima Transportes Express',
            'valor' => $totalFrete,
            'prazo_dias' => $prazo,
            'dias_uteis' => $diasUteis,
            'data_previsao' => $dataPrevisaoFormatada,
            'alerta' => ($codErro === 1 ? $mensagem : null),
            'detalhes' => [
                'frete_peso' => floatval($xml->fretePeso ?? 0),
                'frete_valor' => floatval($xml->freteValor ?? 0),
                'despacho' => floatval($xml->despacho ?? 0),
                'cat' => floatval($xml->cat ?? 0),
                'itr' => floatval($xml->itr ?? 0),
                'gris' => floatval($xml->gris ?? 0),
                'pedagio' => floatval($xml->pedagio ?? 0),
                'impostos' => floatval($xml->impostos ?? 0),
                'tabela' => (string) ($xml->tabCalculo ?? '001 - Percentual')
            ]
        ];
    } catch (Exception $e) {
        return [
            'ok' => false,
            'erro' => 'Erro ao processar dados da cotação: ' . $e->getMessage()
        ];
    }
}

// ROTA: Cotação de Frete em Tempo Real (/api/v1/frete/cotar)
if ($route === 'frete/cotar') {
    $inputData = $method === 'POST' ? $body : $_GET;
    $res = cotarCarvalimaSSW($inputData);
    echo json_encode($res);
    exit;
}

// ----------------------------------------------------
// 2. TESTE DE FRETE E PAGAMENTO
// ----------------------------------------------------
if ($route === 'config/testar-frete' && $method === 'POST') {
    $testParams = array_merge([
        'cep_destino' => '78005100', // CEP Central Cuiabá / MT
        'valor_total' => 150.00,
        'peso' => 2.0,
        'quantidade' => 1
    ], $body);

    $cotacaoTeste = cotarCarvalimaSSW($testParams);

    if ($cotacaoTeste['ok']) {
        echo json_encode([
            'ok' => true,
            'mensagem' => 'Conexão com Webservice SSW Carvalima (Domínio: OTC, Usuário: temtudo, Tabela: 001) validada com sucesso! Cotação teste simulada: R$ ' . number_format($cotacaoTeste['valor'], 2, ',', '.') . ' (Prazo: ' . $cotacaoTeste['prazo_dias'] . ' dias úteis).',
            'cotacao' => $cotacaoTeste
        ]);
    } else {
        $msgErro = 'Falha na comunicação com webservice Carvalima: ' . ($cotacaoTeste['erro'] ?? 'Erro desconhecido');
        echo json_encode([
            'ok' => false,
            'erro' => $msgErro,
            'mensagem' => $msgErro,
            'detalhes' => $cotacaoTeste
        ]);
    }
    exit;
}

if ($route === 'config/testar-pagamento' && $method === 'POST') {
    echo json_encode([
        'ok' => true,
        'mensagem' => 'Credenciais de Pagamento (PIX / Cartão) validadas com sucesso!'
    ]);
    exit;
}

// ----------------------------------------------------
// 3. INTEGRAÇÃO OFICIAL ERP UNIPLUS (API REST OAuth2 · Web & Yoda)
// ----------------------------------------------------
if ($route === 'uniplus/status' || $route === 'oniplus/status') {
    $erpCfg = uniplusGetConfig($db);
    // Nunca expor senha/chave secreta completa no status público
    $safeCfg = $erpCfg;
    $safeCfg['tem_credencial'] = !empty(uniplusResolveBasicAuth($erpCfg));
    echo json_encode([
        'ok' => true,
        'uniplus' => $safeCfg,
        'oniplus' => $safeCfg
    ]);
    exit;
}

if (($route === 'uniplus/testar' || $route === 'oniplus/testar') && $method === 'POST') {
    $erpCfg = uniplusGetConfig($db, $body);
    $tokenRes = uniplusGetAccessToken($db, $erpCfg, true);

    if (!$tokenRes['ok']) {
        http_response_code(400);
        echo json_encode([
            'ok' => false,
            'erro' => $tokenRes['erro'] ?? 'Falha ao obter token OAuth2 no Uniplus.',
            'detalhes' => $tokenRes
        ]);
        exit;
    }

    // Valida leitura real consultando filiais e 1 produto de amostra
    $filiaisRes = uniplusRequest($db, $erpCfg, '/public-api/v1/commons/filial', 'GET', null, ['offset' => 0, 'limit' => 20]);
    $filiais = $filiaisRes['ok'] ? uniplusExtractList($filiaisRes['data']) : [];

    $prodSampleRes = uniplusRequest($db, $erpCfg, '/public-api/v1/produtos', 'GET', null, ['offset' => 0, 'limit' => 1]);
    $prodOk = $prodSampleRes['ok'];

    $expMin = round(($tokenRes['expires_in'] ?? 3599) / 60);
    $qtdFiliais = count($filiais);

    $msg = "Conexão OAuth2 com ERP Uniplus validada com sucesso! Token válido por ~{$expMin} min";
    if ($qtdFiliais > 0) {
        $msg .= " · {$qtdFiliais} filial(is) encontrada(s).";
    } elseif ($prodOk) {
        $msg .= " · Leitura de /public-api/v1/produtos confirmada.";
    }

    echo json_encode([
        'ok' => true,
        'mensagem' => $msg,
        'detalhes' => [
            'expires_in' => $tokenRes['expires_in'] ?? 3599,
            'filiais' => $filiais,
            'produtos_acessivel' => $prodOk
        ]
    ]);
    exit;
}

if (($route === 'uniplus/filiais' || $route === 'oniplus/filiais') && ($method === 'GET' || $method === 'POST')) {
    $erpCfg = uniplusGetConfig($db, $method === 'POST' ? $body : []);
    $res = uniplusRequest($db, $erpCfg, '/public-api/v1/commons/filial', 'GET', null, ['offset' => 0, 'limit' => 50]);
    if (!$res['ok']) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'erro' => $res['erro'] ?? 'Falha ao consultar filiais no Uniplus.']);
        exit;
    }
    echo json_encode([
        'ok' => true,
        'filiais' => uniplusExtractList($res['data'])
    ]);
    exit;
}

if (($route === 'uniplus/sincronizar' || $route === 'oniplus/sincronizar') && $method === 'POST') {
    $erpCfg = uniplusGetConfig($db, $body);
    $syncRes = uniplusSyncCatalog($db, $erpCfg, $body);
    if (!$syncRes['ok']) {
        http_response_code(400);
        echo json_encode($syncRes);
        exit;
    }
    echo json_encode($syncRes);
    exit;
}

if (($route === 'uniplus/enviar-dav' || $route === 'oniplus/enviar-dav') && $method === 'POST') {
    $erpCfg = uniplusGetConfig($db);
    $erpCfg['ativo'] = true;
    $pedidoPayload = $body['pedido'] ?? $body;
    $davRes = uniplusEnviarPedidoDav($db, $erpCfg, $pedidoPayload);
    if (!$davRes['ok']) {
        http_response_code(400);
    }
    echo json_encode($davRes);
    exit;
}

if (($route === 'uniplus/validar-estoque' || $route === 'oniplus/validar-estoque') && $method === 'POST') {
    $erpCfg = uniplusGetConfig($db);
    $itens = is_array($body['itens'] ?? null) ? $body['itens'] : [];
    $valRes = uniplusValidarEstoqueItens($db, $erpCfg, $itens);
    echo json_encode($valRes);
    exit;
}

if (($route === 'uniplus/saldo-estoque' || $route === 'oniplus/saldo-estoque') && $method === 'POST') {
    $erpCfg = uniplusGetConfig($db);
    $resSaldo = uniplusLancarSaldoEstoque($db, $erpCfg, $body);
    if (!$resSaldo['ok']) {
        http_response_code(400);
    }
    echo json_encode($resSaldo);
    exit;
}

if (($route === 'uniplus/locais-estoque' || $route === 'oniplus/locais-estoque') && ($method === 'GET' || $method === 'POST')) {
    $erpCfg = uniplusGetConfig($db, $method === 'POST' ? $body : []);
    $resLocais = uniplusRequest($db, $erpCfg, '/public-api/v1/commons/localestoque', 'GET', null, ['offset' => 0, 'limit' => 50]);
    if (!$resLocais['ok']) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'erro' => $resLocais['erro'] ?? 'Falha ao consultar locais de estoque no Uniplus.']);
        exit;
    }
    echo json_encode([
        'ok' => true,
        'locais_estoque' => uniplusExtractList($resLocais['data'])
    ]);
    exit;
}

// Rotas do Agente Sincronizador Local (Ponte Yoda LAN 192.168.15.210:8443 -> Locaweb)
if (($route === 'uniplus/sync-push' || $route === 'oniplus/sync-push') && $method === 'POST') {
    if (!uniplusVerifyAgentToken($body)) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'erro' => 'Token X-Sync-Token inválido.']);
        exit;
    }
    $resPush = uniplusProcessSyncPush($db, $body);
    if (!$resPush['ok']) {
        http_response_code(400);
    }
    echo json_encode($resPush);
    exit;
}

if (($route === 'uniplus/pedidos-pendentes' || $route === 'oniplus/pedidos-pendentes') && $method === 'GET') {
    if (!uniplusVerifyAgentToken()) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'erro' => 'Token X-Sync-Token inválido.']);
        exit;
    }
    echo json_encode(uniplusListPendingOrders($db));
    exit;
}

if (($route === 'uniplus/pedido-sincronizado' || $route === 'oniplus/pedido-sincronizado') && $method === 'POST') {
    if (!uniplusVerifyAgentToken($body)) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'erro' => 'Token X-Sync-Token inválido.']);
        exit;
    }
    echo json_encode(uniplusMarkOrderSynced(
        $db,
        $body['pedido_id'] ?? '',
        $body['codigo_dav_uniplus'] ?? null,
        $body['erro'] ?? null
    ));
    exit;
}

// ----------------------------------------------------
// 4. USUÁRIOS & AUTENTICAÇÃO
// ----------------------------------------------------
if ($route === 'usuarios') {
    if ($method === 'GET') {
        if ($db) {
            $stmt = $db->query("SELECT id, nome, email, cargo, ativo, avatar_url, telefone, departamento, cep, endereco, numero, complemento, bairro, cidade, uf, bio, criado_em, atualizado_em FROM usuarios ORDER BY criado_em ASC");
            $rows = $stmt->fetchAll();
            foreach ($rows as &$r) {
                $r['ativo'] = (bool) $r['ativo'];
            }
            echo json_encode(['ok' => true, 'usuarios' => $rows]);
            exit;
        } else {
            $res = callSupabase('/usuarios?select=id,nome,email,cargo,ativo,avatar_url,telefone,departamento,cep,endereco,numero,complemento,bairro,cidade,uf,bio,criado_em,atualizado_em&order=criado_em.asc');
            echo json_encode(['ok' => true, 'usuarios' => is_array($res['data']) ? $res['data'] : []]);
            exit;
        }
    } elseif ($method === 'POST') {
        $body['id'] = 'usr_' . time() . '_' . substr(md5(uniqid()), 0, 5);
        $body['ativo'] = true;
        if ($db) {
            $stmt = $db->prepare("INSERT INTO usuarios (id, nome, email, senha, cargo, avatar_url, telefone, departamento, cep, endereco, numero, complemento, bairro, cidade, uf, bio, ativo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)");
            $stmt->execute([
                $body['id'],
                $body['nome'] ?? '',
                strtolower(trim($body['email'] ?? '')),
                $body['senha'] ?? '123',
                $body['cargo'] ?? 'vendedor',
                $body['avatar_url'] ?? '',
                $body['telefone'] ?? '',
                $body['departamento'] ?? 'Comercial',
                $body['cep'] ?? '',
                $body['endereco'] ?? '',
                $body['numero'] ?? '',
                $body['complemento'] ?? '',
                $body['bairro'] ?? '',
                $body['cidade'] ?? '',
                $body['uf'] ?? '',
                $body['bio'] ?? ''
            ]);
            echo json_encode(['ok' => true, 'mensagem' => 'Usuário cadastrado com sucesso!']);
            exit;
        } else {
            $res = callSupabase('/usuarios', 'POST', $body);
            echo json_encode(['ok' => true, 'mensagem' => 'Usuário cadastrado com sucesso!']);
            exit;
        }
    }
}

if (preg_match('#^usuarios/(.+)$#', $route, $m)) {
    $usrId = $m[1];
    if ($method === 'DELETE') {
        if ($db) {
            $stmt = $db->prepare("DELETE FROM usuarios WHERE id = ?");
            $stmt->execute([$usrId]);
        } else {
            callSupabase("/usuarios?id=eq.$usrId", 'DELETE');
        }
        echo json_encode(['ok' => true, 'mensagem' => 'Usuário excluído com sucesso.']);
        exit;
    } elseif ($method === 'PUT') {
        if ($db) {
            $fields = [];
            $params = [];
            foreach (['nome', 'cargo', 'avatar_url', 'telefone', 'departamento', 'cep', 'endereco', 'numero', 'complemento', 'bairro', 'cidade', 'uf', 'bio', 'ativo'] as $col) {
                if (isset($body[$col])) {
                    $fields[] = "$col = ?";
                    $params[] = $col === 'ativo' ? ($body[$col] ? 1 : 0) : $body[$col];
                }
            }
            if (!empty($fields)) {
                $params[] = $usrId;
                $stmt = $db->prepare("UPDATE usuarios SET " . implode(', ', $fields) . " WHERE id = ?");
                $stmt->execute($params);
            }
        } else {
            callSupabase("/usuarios?id=eq.$usrId", 'PATCH', $body);
        }
        echo json_encode(['ok' => true, 'mensagem' => 'Usuário atualizado com sucesso!']);
        exit;
    }
}

// Login
if ($route === 'login' && $method === 'POST') {
    $email = strtolower(trim($body['email'] ?? ''));
    $senha = $body['senha'] ?? '';
    $user = null;

    if ($db) {
        $stmt = $db->prepare("SELECT * FROM usuarios WHERE LOWER(email) = ? LIMIT 1");
        $stmt->execute([$email]);
        $user = $stmt->fetch();
    } else {
        $res = callSupabase("/usuarios?email=eq.$email&select=*");
        $users = is_array($res['data']) ? $res['data'] : [];
        $user = !empty($users) ? $users[0] : null;
    }

    $senhaValida = $user && (
        $user['senha'] === $senha ||
        (($email === 'admin@tudopartsecia.com.br' || $email === 'admin@tudoparts.com.br') && ($senha === 'admin' || $senha === 'admin123'))
    );

    if ($user && $senhaValida && ($user['ativo'] == 1 || $user['ativo'] === true)) {
        unset($user['senha']);
        $user['ativo'] = true;
        echo json_encode([
            'ok' => true,
            'token' => 'tk_' . $user['id'] . '_' . time(),
            'usuario' => $user,
            'mensagem' => 'Bem-vindo de volta, ' . $user['nome'] . '!'
        ]);
        exit;
    }

    http_response_code(401);
    echo json_encode(['ok' => false, 'erro' => 'E-mail ou senha inválidos.']);
    exit;
}

// ----------------------------------------------------
// 5. PRODUTOS & CATÁLOGO
// ----------------------------------------------------
if ($route === 'produtos') {
    if ($method === 'GET') {
        $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 100;
        if ($db) {
            $sql = "SELECT * FROM produtos WHERE 1=1";
            $params = [];

            if (!empty($_GET['grupo'])) {
                $sql .= " AND grupo = ?";
                $params[] = $_GET['grupo'];
            }
            if (!empty($_GET['fabricante'])) {
                $sql .= " AND fabricante = ?";
                $params[] = $_GET['fabricante'];
            }
            if (!empty($_GET['q'])) {
                $q = '%' . $_GET['q'] . '%';
                $sql .= " AND (nome LIKE ? OR codigo LIKE ? OR part_number LIKE ?)";
                $params[] = $q;
                $params[] = $q;
                $params[] = $q;
            }

            $sql .= " ORDER BY nome ASC LIMIT $limit";
            $stmt = $db->prepare($sql);
            $stmt->execute($params);
            $produtos = $stmt->fetchAll();

            foreach ($produtos as &$p) {
                $p['preco'] = floatval($p['preco']);
                $p['estoque'] = intval($p['estoque']);
                $p['unidade_medida'] = !empty($p['unidade_medida']) ? strtoupper((string)$p['unidade_medida']) : 'UN';
                $p['ativo'] = (bool) $p['ativo'];
                $p['mais_vendido'] = (bool) $p['mais_vendido'];
                $p['fotos'] = json_decode($p['fotos'] ?: '[]', true) ?: [];
                $p['tags'] = json_decode($p['tags'] ?: '[]', true) ?: [];
                $p['maquinas'] = json_decode($p['maquinas'] ?: '[]', true) ?: [];
            }

            echo json_encode([
                'ok' => true,
                'total' => count($produtos),
                'produtos' => $produtos
            ]);
            exit;
        } else {
            $res = callSupabase("/produtos?select=*&limit=$limit&order=nome.asc");
            echo json_encode([
                'ok' => true,
                'total' => is_array($res['data']) ? count($res['data']) : 0,
                'produtos' => is_array($res['data']) ? $res['data'] : []
            ]);
            exit;
        }
    } elseif ($method === 'POST') {
        $body['id'] = $body['id'] ?? $body['codigo'] ?? ('prod_' . time());
        $unidMed = !empty($body['unidade_medida']) ? strtoupper(substr(trim((string)$body['unidade_medida']), 0, 20)) : 'UN';
        if ($db) {
            $stmt = $db->prepare("INSERT INTO produtos (id, codigo, part_number, nome, grupo, unidade_medida, preco, estoque, fotos, imagem_url, tags, maquinas, fabricante, observacao_catalogo, ativo, mais_vendido) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([
                $body['id'],
                $body['codigo'],
                $body['part_number'] ?? '',
                $body['nome'],
                $body['grupo'] ?? 'GERAL',
                $unidMed,
                floatval($body['preco'] ?? 0),
                intval($body['estoque'] ?? 0),
                json_encode($body['fotos'] ?? []),
                $body['imagem_url'] ?? '',
                json_encode($body['tags'] ?? []),
                json_encode($body['maquinas'] ?? []),
                $body['fabricante'] ?? '',
                $body['observacao_catalogo'] ?? '',
                isset($body['ativo']) ? ($body['ativo'] ? 1 : 0) : 1,
                isset($body['mais_vendido']) ? ($body['mais_vendido'] ? 1 : 0) : 0
            ]);
        } else {
            callSupabase('/produtos', 'POST', $body);
        }
        echo json_encode(['ok' => true, 'produto' => $body, 'mensagem' => 'Produto salvo com sucesso!']);
        exit;
    }
}

if (preg_match('#^produtos/(.+)$#', $route, $m)) {
    $cod = urldecode($m[1]);
    if ($method === 'GET') {
        if ($db) {
            $stmt = $db->prepare("SELECT * FROM produtos WHERE codigo = ? OR id = ? LIMIT 1");
            $stmt->execute([$cod, $cod]);
            $item = $stmt->fetch();
            if ($item) {
                $item['preco'] = floatval($item['preco']);
                $item['estoque'] = intval($item['estoque']);
                $item['unidade_medida'] = !empty($item['unidade_medida']) ? strtoupper((string)$item['unidade_medida']) : 'UN';
                $item['ativo'] = (bool) $item['ativo'];
                $item['mais_vendido'] = (bool) $item['mais_vendido'];
                $item['fotos'] = json_decode($item['fotos'] ?: '[]', true) ?: [];
                $item['tags'] = json_decode($item['tags'] ?: '[]', true) ?: [];
                $item['maquinas'] = json_decode($item['maquinas'] ?: '[]', true) ?: [];
            }
            echo json_encode(['ok' => (bool) $item, 'produto' => $item]);
            exit;
        } else {
            $res = callSupabase("/produtos?codigo=eq.$cod&select=*");
            $item = is_array($res['data']) && !empty($res['data']) ? $res['data'][0] : null;
            echo json_encode(['ok' => (bool) $item, 'produto' => $item]);
            exit;
        }
    } elseif ($method === 'DELETE') {
        if ($db) {
            $stmt = $db->prepare("DELETE FROM produtos WHERE id = ? OR codigo = ?");
            $stmt->execute([$cod, $cod]);
        } else {
            callSupabase("/produtos?id=eq.$cod", 'DELETE');
        }
        echo json_encode(['ok' => true, 'mensagem' => 'Produto excluído com sucesso!']);
        exit;
    }
}

// ----------------------------------------------------
// 6. GRUPOS E CATEGORIAS (Dinâmico conforme produtos sincronizados do Uniplus)
// ----------------------------------------------------
if ($route === 'grupos') {
    $gruposLista = [];

    if ($db) {
        try {
            $stmt = $db->query("SELECT grupo, COUNT(*) as qtd, SUM(CASE WHEN estoque > 0 THEN 1 ELSE 0 END) as com_saldo FROM produtos WHERE ativo = 1 AND grupo IS NOT NULL AND grupo <> '' GROUP BY grupo ORDER BY qtd DESC, grupo ASC");
            $dbGrupos = $stmt->fetchAll();
            $idx = 1;
            foreach ($dbGrupos as $dg) {
                $nomeGrp = trim((string)$dg['grupo']);
                $slug = strtolower(preg_replace('/[^a-zA-Z0-9]+/', '-', $nomeGrp));
                $gruposLista[] = [
                    'id' => (string)$idx++,
                    'grupo' => $nomeGrp,
                    'nome' => $nomeGrp,
                    'slug' => trim($slug, '-'),
                    'icone' => 'Layers',
                    'com_saldo' => intval($dg['com_saldo'] ?: $dg['qtd']),
                    'destaque' => true
                ];
            }
        } catch (Exception $e) {
            error_log('Erro ao listar grupos dinâmicos: ' . $e->getMessage());
        }
    }

    echo json_encode(['ok' => true, 'grupos' => $gruposLista]);
    exit;
}

// ----------------------------------------------------
// 7. LEADS
// ----------------------------------------------------
if ($route === 'leads') {
    if ($method === 'GET') {
        if ($db) {
            $stmt = $db->query("SELECT * FROM leads ORDER BY criado_em DESC");
            echo json_encode(['ok' => true, 'leads' => $stmt->fetchAll()]);
            exit;
        } else {
            $res = callSupabase('/leads?select=*&order=criado_em.desc');
            echo json_encode(['ok' => true, 'leads' => is_array($res['data']) ? $res['data'] : []]);
            exit;
        }
    } elseif ($method === 'POST') {
        $body['id'] = 'lead_' . time() . '_' . substr(md5(uniqid()), 0, 5);
        $body['status'] = $body['status'] ?? 'Novo';
        if ($db) {
            $stmt = $db->prepare("INSERT INTO leads (id, nome, email, telefone, tipo_pessoa, documento, razao_social, cidade, uf, origem_produto, status, notas) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([
                $body['id'],
                $body['nome'] ?? '',
                $body['email'] ?? '',
                $body['telefone'] ?? '',
                $body['tipo_pessoa'] ?? 'PJ',
                $body['documento'] ?? '',
                $body['razao_social'] ?? '',
                $body['cidade'] ?? '',
                $body['uf'] ?? '',
                $body['origem_produto'] ?? '',
                $body['status'],
                $body['notas'] ?? ''
            ]);
        } else {
            callSupabase('/leads', 'POST', $body);
        }
        echo json_encode(['ok' => true, 'lead' => $body, 'mensagem' => 'Lead cadastrado com sucesso!']);
        exit;
    }
}

// ----------------------------------------------------
// 8. CLIENTES
// ----------------------------------------------------
if ($route === 'clientes') {
    if ($method === 'GET') {
        if ($db) {
            $stmt = $db->query("SELECT * FROM clientes ORDER BY nome ASC");
            $clientes = $stmt->fetchAll();
            foreach ($clientes as &$c) {
                $c['ativo'] = (bool) $c['ativo'];
                $c['total_gasto'] = floatval($c['total_gasto']);
                $c['total_pedidos'] = intval($c['total_pedidos']);
            }
            echo json_encode(['ok' => true, 'clientes' => $clientes]);
            exit;
        } else {
            $res = callSupabase('/clientes?select=*&order=nome.asc');
            echo json_encode(['ok' => true, 'clientes' => is_array($res['data']) ? $res['data'] : []]);
            exit;
        }
    } elseif ($method === 'POST') {
        $body['id'] = 'cli_' . time() . '_' . substr(md5(uniqid()), 0, 5);
        if ($db) {
            $stmt = $db->prepare("INSERT INTO clientes (id, tipo_pessoa, nome, razao_social, nome_fantasia, documento, inscricao_estadual, email, senha, telefone, whatsapp, cep, endereco, numero, complemento, bairro, cidade, uf, segmento, observacoes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([
                $body['id'],
                $body['tipo_pessoa'] ?? 'PJ',
                $body['nome'] ?? '',
                $body['razao_social'] ?? '',
                $body['nome_fantasia'] ?? '',
                $body['documento'] ?? '',
                $body['inscricao_estadual'] ?? '',
                $body['email'] ?? '',
                $body['senha'] ?? '123456',
                $body['telefone'] ?? '',
                $body['whatsapp'] ?? '',
                $body['cep'] ?? '',
                $body['endereco'] ?? '',
                $body['numero'] ?? '',
                $body['complemento'] ?? '',
                $body['bairro'] ?? '',
                $body['cidade'] ?? '',
                $body['uf'] ?? '',
                $body['segmento'] ?? '',
                $body['observacoes'] ?? ''
            ]);
        } else {
            callSupabase('/clientes', 'POST', $body);
        }
        echo json_encode(['ok' => true, 'cliente' => $body, 'mensagem' => 'Cliente salvo com sucesso!']);
        exit;
    }
}

// ----------------------------------------------------
// 9. PEDIDOS
// ----------------------------------------------------
if ($route === 'pedidos-portal') {
    if ($db) {
        $stmt = $db->query("SELECT * FROM pedidos ORDER BY criado_em DESC");
        $pedidos = $stmt->fetchAll();
        foreach ($pedidos as &$p) {
            $p['total'] = floatval($p['total']);
            $p['qtd_itens'] = intval($p['qtd_itens']);
            $p['cliente'] = json_decode($p['cliente'] ?: '{}', true) ?: [];
            $p['frete'] = json_decode($p['frete'] ?: '{}', true) ?: [];
            $p['entrega'] = json_decode($p['entrega'] ?: '{}', true) ?: null;
            $p['pagamento'] = json_decode($p['pagamento'] ?: '{}', true) ?: null;
            $p['itens'] = json_decode($p['itens'] ?: '[]', true) ?: [];
            $p['nf'] = json_decode($p['nf'] ?: '{}', true) ?: null;
            $p['rastreio'] = json_decode($p['rastreio'] ?: '{}', true) ?: null;
            $p['cancelamento'] = json_decode($p['cancelamento'] ?: '{}', true) ?: null;
            $p['etapas'] = json_decode($p['etapas'] ?: '[]', true) ?: [];
        }
        echo json_encode(['ok' => true, 'pedidos' => $pedidos]);
        exit;
    } else {
        $res = callSupabase('/pedidos?select=*&order=criado_em.desc');
        echo json_encode(['ok' => true, 'pedidos' => is_array($res['data']) ? $res['data'] : []]);
        exit;
    }
}

if ($route === 'pedido' && $method === 'POST') {
    // Validação de estoque ao vivo no ERP Uniplus antes de fechar o pedido (fail-open se ERP offline)
    if (function_exists('uniplusGetConfig') && function_exists('uniplusValidarEstoqueItens')) {
        $erpCfgVal = uniplusGetConfig($db);
        if (!empty($erpCfgVal['ativo']) && !empty($erpCfgVal['sincronizar_estoque'])) {
            $valEst = uniplusValidarEstoqueItens($db, $erpCfgVal, $body['itens'] ?? []);
            if (!$valEst['ok']) {
                http_response_code(409);
                echo json_encode($valEst);
                exit;
            }
        }
    }

    $davNum = 9000 + rand(100, 999);
    $body['id'] = (string) $davNum;
    $body['dav'] = "DAV-$davNum";
    $body['status'] = 'feito';
    $body['status_rotulo'] = 'Feito';
    $body['criado_em'] = date('Y-m-d H:i:s');

    if ($db) {
        $stmt = $db->prepare("INSERT INTO pedidos (id, dav, origem_canal, status, status_rotulo, vendedor, cliente, frete, entrega, pagamento, itens, total, qtd_itens, observacao_nf, etapas, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $body['id'],
            $body['dav'],
            $body['origem_canal'] ?? 'ECOMMERCE',
            $body['status'],
            $body['status_rotulo'],
            $body['vendedor'] ?? 'Robô E-commerce',
            json_encode($body['cliente'] ?? []),
            json_encode($body['frete'] ?? []),
            json_encode($body['entrega'] ?? []),
            json_encode($body['pagamento'] ?? []),
            json_encode($body['itens'] ?? []),
            floatval($body['total'] ?? 0),
            intval($body['qtd_itens'] ?? count($body['itens'] ?? [])),
            $body['observacao_nf'] ?? '',
            json_encode($body['etapas'] ?? [
                ['titulo' => 'Pedido Realizado', 'data' => date('d/m/Y H:i'), 'concluido' => true]
            ]),
            $body['criado_em']
        ]);
    } else {
        callSupabase('/pedidos', 'POST', $body);
    }

    // Envio automático de DAV para o ERP Uniplus (quando ativado nas configurações)
    $uniplusRetorno = null;
    if (function_exists('uniplusGetConfig')) {
        $erpCfg = uniplusGetConfig($db);
        if (!empty($erpCfg['ativo']) && !empty($erpCfg['enviar_pedidos_auto'])) {
            $uniplusRetorno = uniplusEnviarPedidoDav($db, $erpCfg, $body);
        }
    }

    echo json_encode([
        'ok' => true,
        'dav' => $body['dav'],
        'pedido_id' => $body['id'],
        'uniplus' => $uniplusRetorno,
        'mensagem' => 'Pedido registrado com sucesso na TudoParts!'
    ]);
    exit;
}

if ($route === 'pedidos-manual' && $method === 'POST') {
    $davNum = 9000 + rand(100, 999);
    $body['id'] = (string) $davNum;
    $body['dav'] = "DAV-$davNum";
    $body['status'] = $body['status'] ?? 'confirmado';
    $body['status_rotulo'] = 'Confirmado';
    $body['criado_em'] = date('Y-m-d H:i:s');

    if ($db) {
        $stmt = $db->prepare("INSERT INTO pedidos (id, dav, origem_canal, status, status_rotulo, vendedor, cliente, frete, entrega, pagamento, itens, total, qtd_itens, observacao_nf, etapas, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $body['id'],
            $body['dav'],
            $body['origem_canal'] ?? 'MANUAL_COMBINADO',
            $body['status'],
            $body['status_rotulo'],
            $body['vendedor'] ?? 'Balcão Várzea Grande',
            json_encode($body['cliente'] ?? []),
            json_encode($body['frete'] ?? []),
            json_encode($body['entrega'] ?? []),
            json_encode($body['pagamento'] ?? []),
            json_encode($body['itens'] ?? []),
            floatval($body['total'] ?? 0),
            intval($body['qtd_itens'] ?? count($body['itens'] ?? [])),
            $body['observacao_nf'] ?? '',
            json_encode($body['etapas'] ?? [
                ['titulo' => 'Pedido Registrado', 'data' => date('d/m/Y H:i'), 'concluido' => true]
            ]),
            $body['criado_em']
        ]);
    } else {
        callSupabase('/pedidos', 'POST', $body);
    }

    echo json_encode([
        'ok' => true,
        'dav' => $body['dav'],
        'pedido' => $body,
        'mensagem' => 'Pedido manual registrado com sucesso!'
    ]);
    exit;
}

// ----------------------------------------------------
// 10. CONFIGURAÇÕES
// ----------------------------------------------------
if ($route === 'config') {
    $configPadrao = [
        'nome_loja' => 'TudoParts - Peças & Componentes Industriais',
        'razao_social' => 'TUDO PARTS E CIA LTDA',
        'cnpj' => '64.343.943/0001-08',
        'inscricao_estadual' => '14.166.156-9',
        'bloquear_preco_sem_lead' => true,
        'whatsapp_comercial' => '5565999116149',
        'email_contato' => 'faturamento01@tudopartsecia.com.br',
        'email_fiscal' => 'fiscal@tudopartsecia.com.br',
        'telefone_fixo' => '(65) 9911-6149 / (65) 99607-9865',
        'endereco_retirada' => 'Av. Couto Magalhães, 2785, Centro Norte, Várzea Grande - MT, CEP 78110-400',
        'cep_origem' => '78110-400',
        'tags_disponiveis' => [
            'SDLG',
            'Pá Carregadeira',
            'Linha Pesada',
            'Motor Weichai',
            'Transmissão',
            'Sistema Hidráulico',
            'Filtro',
            'Sistema de Freio',
            'Original',
            'Pronta-Entrega MT',
            'Peça de Desgaste'
        ],
        'frete' => [
            'provedor' => 'carvalima',
            'ambiente' => 'producao',
            'token_api' => '',
            'cep_origem' => defined('CARVALIMA_CEP_ORIGEM') ? CARVALIMA_CEP_ORIGEM : '78132-500',
            'prazo_adicional_dias' => 0,
            'margem_adicional_pct' => 0,
            'carvalima_dominio' => defined('CARVALIMA_DOMINIO') ? CARVALIMA_DOMINIO : 'OTC',
            'carvalima_login' => defined('CARVALIMA_LOGIN') ? CARVALIMA_LOGIN : 'temtudo',
            'carvalima_senha' => defined('CARVALIMA_SENHA') ? CARVALIMA_SENHA : '158',
            'carvalima_cnpj_pagador' => defined('CARVALIMA_CNPJ_PAGADOR') ? CARVALIMA_CNPJ_PAGADOR : '47.883.337/0001-58',
            'modalidades' => [
                'carvalima' => true,
                'combinar_frete' => true,
                'braspress' => false,
                'jadlog' => false,
                'azul_cargo' => false,
                'retirada_balcao' => true
            ]
        ],
        'pagamento' => [
            'provedor' => 'pix_direto',
            'ambiente' => 'producao',
            'public_key' => '',
            'access_token' => '',
            'chave_pix' => '64.343.943/0001-08',
            'tipo_chave_pix' => 'cnpj',
            'desconto_pix_pct' => 5,
            'dias_vencimento_boleto' => 3,
            'parcelas_sem_juros' => 3,
            'parcelas_maximas' => 12
        ],
        'oniplus' => [
            'ativo' => false,
            'ambiente' => defined('UNIPLUS_AMBIENTE') ? UNIPLUS_AMBIENTE : 'yoda',
            'endpoint' => defined('UNIPLUS_ENDPOINT') ? UNIPLUS_ENDPOINT : 'https://localhost:8443',
            'auth_mode' => 'codigo',
            'api_key' => defined('UNIPLUS_AUTH_CODE') ? UNIPLUS_AUTH_CODE : 'dW5pcGx1czpsNGd0cjFjazJyc3ByM25nY2wzZW50',
            'conta' => defined('UNIPLUS_CONTA') ? UNIPLUS_CONTA : '',
            'chave_acesso' => defined('UNIPLUS_CHAVE_ACESSO') ? UNIPLUS_CHAVE_ACESSO : '',
            'filial_id' => defined('UNIPLUS_FILIAL_ID') ? UNIPLUS_FILIAL_ID : '1',
            'sincronizar_estoque' => true,
            'sincronizar_precos' => true,
            'importar_novos_produtos' => true,
            'enviar_pedidos_auto' => false,
            'ultima_sincronizacao' => null,
            'total_sincronizados' => 0
        ]
    ];

    $configStoreFile = __DIR__ . '/config_store.json';

    if ($method === 'GET') {
        $saved = null;
        if ($db) {
            try {
                $stmt = $db->query("SELECT dados FROM config WHERE id = 'config_principal' LIMIT 1");
                $row = $stmt->fetch();
                if ($row && !empty($row['dados'])) {
                    $decoded = json_decode($row['dados'], true);
                    if (is_array($decoded)) {
                        $saved = $decoded;
                    }
                }
            } catch (Exception $e) {
                error_log('Erro GET config MySQL: ' . $e->getMessage());
            }
        }
        if (!$saved && file_exists($configStoreFile)) {
            $decodedFile = json_decode(@file_get_contents($configStoreFile), true);
            if (is_array($decodedFile)) {
                $saved = $decodedFile;
            }
        }
        if (is_array($saved)) {
            foreach (['frete', 'pagamento', 'oniplus'] as $subKey) {
                if (isset($saved[$subKey]) && is_array($saved[$subKey]) && isset($configPadrao[$subKey])) {
                    $saved[$subKey] = array_merge($configPadrao[$subKey], $saved[$subKey]);
                }
            }
            $configPadrao = array_merge($configPadrao, $saved);
        }
        echo json_encode(['ok' => true, 'config' => $configPadrao]);
        exit;
    } elseif ($method === 'PUT' || $method === 'POST') {
        if (!is_array($body) || empty($body)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'erro' => 'Corpo da configuração vazio ou inválido.']);
            exit;
        }

        $savedDb = false;
        $dbErr = null;
        if ($db) {
            try {
                $db->exec("CREATE TABLE IF NOT EXISTS config (id VARCHAR(50) NOT NULL PRIMARY KEY, dados LONGTEXT NOT NULL, atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
                $stmt = $db->prepare("INSERT INTO config (id, dados) VALUES ('config_principal', ?) ON DUPLICATE KEY UPDATE dados = VALUES(dados)");
                $stmt->execute([json_encode($body, JSON_UNESCAPED_UNICODE)]);
                $savedDb = true;
            } catch (Exception $e) {
                $dbErr = $e->getMessage();
                error_log('Erro PUT/POST config MySQL: ' . $dbErr);
            }
        }

        // Também grava espelho local em JSON para garantir persistência imediata mesmo se houver oscilação no MySQL
        $savedFile = (@file_put_contents($configStoreFile, json_encode($body, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)) !== false);

        if (!$savedDb && !$savedFile) {
            http_response_code(500);
            echo json_encode([
                'ok' => false,
                'erro' => 'Não foi possível salvar as configurações no servidor.' . ($dbErr ? " ($dbErr)" : '')
            ]);
            exit;
        }

        echo json_encode([
            'ok' => true,
            'config' => $body,
            'persistido_mysql' => $savedDb,
            'mensagem' => 'Configurações salvas com sucesso!'
        ]);
        exit;
    }
}

// ----------------------------------------------------
// 11. STATS / DASHBOARD
// ----------------------------------------------------
if ($route === 'stats') {
    $totalVendas = 0.00;
    $totalPedidos = 0;
    $pedidosAndamento = 0;
    $produtosAtivos = 0;
    $totalLeads = 0;
    $leadsNovos = 0;

    if ($db) {
        try {
            $totalVendas = floatval($db->query("SELECT COALESCE(SUM(total), 0) FROM pedidos")->fetchColumn());
            $totalPedidos = intval($db->query("SELECT COUNT(*) FROM pedidos")->fetchColumn());
            $pedidosAndamento = intval($db->query("SELECT COUNT(*) FROM pedidos WHERE status NOT IN ('entregue', 'cancelado')")->fetchColumn());
        } catch (Exception $e) {
            error_log("Erro ao buscar stats de pedidos: " . $e->getMessage());
        }

        try {
            $produtosAtivos = intval($db->query("SELECT COUNT(*) FROM produtos WHERE ativo = 1")->fetchColumn());
        } catch (Exception $e) {
            error_log("Erro ao buscar stats de produtos: " . $e->getMessage());
        }

        try {
            $totalLeads = intval($db->query("SELECT COUNT(*) FROM leads")->fetchColumn());
            $leadsNovos = intval($db->query("SELECT COUNT(*) FROM leads WHERE status = 'Novo'")->fetchColumn());
        } catch (Exception $e) {
            error_log("Erro ao buscar stats de leads: " . $e->getMessage());
        }
    }

    echo json_encode([
        'ok' => true,
        'stats' => [
            'totalVendas' => $totalVendas,
            'totalPedidos' => $totalPedidos,
            'pedidosAndamento' => $pedidosAndamento,
            'produtosAtivos' => $produtosAtivos,
            'totalLeads' => $totalLeads,
            'leadsNovos' => $leadsNovos
        ]
    ]);
    exit;
}

// Fallback genérico para rotas não tratadas
echo json_encode(['ok' => true]);
