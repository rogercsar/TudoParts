<?php
/**
 * TudoParts & Cia · Cliente Oficial da API REST Uniplus (Web / Cloud & Yoda Desktop)
 *
 * Implementa autenticação OAuth2 (client_credentials, scope=public-api),
 * cache automático de access_token com renovação em caso de expiração ou HTTP 401,
 * consultas paginadas (offset/limit), sincronização de produtos/saldos e envio de DAVs.
 */

define('UNIPLUS_YODA_DEFAULT_AUTH', 'dW5pcGx1czpsNGd0cjFjazJyc3ByM25nY2wzZW50');

/**
 * Carrega configuração do Uniplus salva na tabela `config` do MySQL, mesclando overrides recebidos.
 */
function uniplusGetConfig($db, $override = []) {
    $defaults = [
        'ativo' => false,
        'ambiente' => defined('UNIPLUS_AMBIENTE') ? UNIPLUS_AMBIENTE : 'yoda', // 'yoda' (Desktop 8443) ou 'web' (Cloud)
        'endpoint' => defined('UNIPLUS_ENDPOINT') ? UNIPLUS_ENDPOINT : 'https://localhost:8443',
        'auth_mode' => 'codigo', // 'codigo' (Base64 pronto / Yoda fixo) ou 'credenciais' (conta + chave_acesso Web)
        'api_key' => defined('UNIPLUS_AUTH_CODE') ? UNIPLUS_AUTH_CODE : UNIPLUS_YODA_DEFAULT_AUTH,
        'conta' => defined('UNIPLUS_CONTA') ? UNIPLUS_CONTA : '',
        'chave_acesso' => defined('UNIPLUS_CHAVE_ACESSO') ? UNIPLUS_CHAVE_ACESSO : '',
        'filial_id' => defined('UNIPLUS_FILIAL_ID') ? UNIPLUS_FILIAL_ID : '1',
        'sincronizar_estoque' => true,
        'sincronizar_precos' => true,
        'importar_novos_produtos' => true,
        'enviar_pedidos_auto' => false,
        'ultima_sincronizacao' => null,
        'total_sincronizados' => 0,
    ];

    if ($db) {
        try {
            $stmt = $db->query("SELECT dados FROM config WHERE id = 'config_principal' LIMIT 1");
            $row = $stmt->fetch();
            if ($row && !empty($row['dados'])) {
                $saved = json_decode($row['dados'], true);
                if (is_array($saved)) {
                    $erpCfg = $saved['uniplus'] ?? ($saved['oniplus'] ?? null);
                    if (is_array($erpCfg)) {
                        $defaults = array_merge($defaults, $erpCfg);
                    }
                }
            }
        } catch (Exception $e) {
            error_log('Uniplus config load error: ' . $e->getMessage());
        }
    }

    if (is_array($override) && !empty($override)) {
        foreach ($override as $k => $v) {
            if ($v !== null && $v !== '') {
                $defaults[$k] = $v;
            } elseif (is_bool($v)) {
                $defaults[$k] = $v;
            }
        }
    }

    // Normaliza endereço do servidor (no Yoda Desktop garante https:// e porta :8443 quando omitidos)
    $ep = rtrim(trim((string)($defaults['endpoint'] ?? '')), '/');
    if ($ep !== '' && strtolower((string)($defaults['ambiente'] ?? 'yoda')) === 'yoda') {
        if (!preg_match('#^https?://#i', $ep)) {
            $ep = 'https://' . $ep;
        }
        $parts = parse_url($ep);
        if (is_array($parts) && !empty($parts['host']) && empty($parts['port'])) {
            $scheme = $parts['scheme'] ?? 'https';
            $path = $parts['path'] ?? '';
            $ep = "{$scheme}://{$parts['host']}:8443" . rtrim($path, '/');
        }
    }
    $defaults['endpoint'] = $ep;

    // No Uniplus Desktop (Yoda), a chave de autorização é sempre fixa (não existe conceito de contas)
    if (strtolower((string)($defaults['ambiente'] ?? 'yoda')) === 'yoda') {
        $defaults['auth_mode'] = 'codigo';
        $defaults['api_key'] = UNIPLUS_YODA_DEFAULT_AUTH;
    }

    return $defaults;
}

/**
 * Monta o Código de Autorização Base64 para o header `Authorization: Basic ...`
 */
function uniplusResolveBasicAuth($cfg) {
    $ambiente = strtolower(trim((string)($cfg['ambiente'] ?? 'yoda')));
    $authMode = strtolower(trim((string)($cfg['auth_mode'] ?? 'codigo')));
    $apiKey = trim((string)($cfg['api_key'] ?? ''));
    $conta = trim((string)($cfg['conta'] ?? ''));
    $chave = trim((string)($cfg['chave_acesso'] ?? ''));

    // No Uniplus Desktop (Servidor Yoda) não existe conceito de contas — a chave é sempre fixa!
    if ($ambiente === 'yoda') {
        return UNIPLUS_YODA_DEFAULT_AUTH;
    }

    // Se o usuário escolheu Conta + Chave de Acesso (client_id + client_secret) no Uniplus Web
    if ($authMode === 'credenciais' || (!empty($conta) && !empty($chave) && empty($apiKey))) {
        if (!empty($conta) && !empty($chave)) {
            return base64_encode($conta . ':' . $chave);
        }
    }

    // Se o usuário colou "conta:chave" em texto puro no campo api_key
    if (!empty($apiKey) && strpos($apiKey, ':') !== false) {
        return base64_encode($apiKey);
    }

    // Remove prefixo "Basic " caso o usuário tenha colado o header inteiro
    if (stripos($apiKey, 'Basic ') === 0) {
        $apiKey = trim(substr($apiKey, 6));
    }

    return $apiKey;
}

/**
 * Carrega token OAuth2 em cache (MySQL ou /tmp) para evitar gerar token a cada requisição.
 */
function uniplusLoadTokenCache($db, $cacheKey) {
    if ($db) {
        try {
            $stmt = $db->prepare("SELECT dados FROM config WHERE id = ? LIMIT 1");
            $stmt->execute([$cacheKey]);
            $row = $stmt->fetch();
            if ($row && !empty($row['dados'])) {
                $data = json_decode($row['dados'], true);
                if (is_array($data)) return $data;
            }
        } catch (Exception $e) {
            // fallback para arquivo temporário
        }
    }

    $tmpFile = rtrim(sys_get_temp_dir(), '/\\') . DIRECTORY_SEPARATOR . $cacheKey . '.json';
    if (file_exists($tmpFile)) {
        $data = json_decode(@file_get_contents($tmpFile), true);
        if (is_array($data)) return $data;
    }
    return null;
}

/**
 * Salva token OAuth2 em cache.
 */
function uniplusSaveTokenCache($db, $cacheKey, $tokenData) {
    $payload = json_encode($tokenData);
    if ($db) {
        try {
            $stmt = $db->prepare("INSERT INTO config (id, dados) VALUES (?, ?) ON DUPLICATE KEY UPDATE dados = VALUES(dados)");
            $stmt->execute([$cacheKey, $payload]);
            return;
        } catch (Exception $e) {
            // fallback para arquivo temporário
        }
    }

    $tmpFile = rtrim(sys_get_temp_dir(), '/\\') . DIRECTORY_SEPARATOR . $cacheKey . '.json';
    @file_put_contents($tmpFile, $payload);
}

/**
 * Obtém um access_token OAuth2 válido do Uniplus (`POST /oauth/token`).
 */
function uniplusGetAccessToken($db, $cfg, $forceRefresh = false) {
    $endpoint = rtrim(trim((string)($cfg['endpoint'] ?? '')), '/');
    if (empty($endpoint)) {
        return ['ok' => false, 'erro' => 'URL do servidor Uniplus não informada (ex: https://sophos-04.webuniplus.com ou https://localhost:8443).'];
    }

    $basicAuth = uniplusResolveBasicAuth($cfg);
    if (empty($basicAuth)) {
        return ['ok' => false, 'erro' => 'Informe o Código de Autorização (Base64) ou Conta + Chave de Acesso do Uniplus.'];
    }

    $cacheKey = 'uniplus_tok_' . substr(md5($endpoint . '|' . $basicAuth), 0, 16);

    if (!$forceRefresh) {
        $cached = uniplusLoadTokenCache($db, $cacheKey);
        if ($cached && !empty($cached['access_token']) && !empty($cached['expires_at'])) {
            // Margem de segurança de 120 segundos antes do vencimento
            if (time() < (intval($cached['expires_at']) - 120)) {
                return [
                    'ok' => true,
                    'access_token' => $cached['access_token'],
                    'expires_in' => max(0, intval($cached['expires_at']) - time()),
                    'expires_at' => intval($cached['expires_at']),
                    'from_cache' => true
                ];
            }
        }
    }

    $url = $endpoint . '/oauth/token';
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, 'grant_type=client_credentials&scope=public-api');
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Authorization: Basic ' . $basicAuth,
        'Content-Type: application/x-www-form-urlencoded',
        'Accept: application/json'
    ]);
    curl_setopt($ch, CURLOPT_TIMEOUT, 15);
    curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 8);
    // Aceita certificados auto-assinados do Servidor Yoda Desktop (equivalente a curl -k)
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, 0);
    if (defined('CURLOPT_SSL_VERIFYSTATUS')) {
        curl_setopt($ch, CURLOPT_SSL_VERIFYSTATUS, false);
    }
    if (defined('CURLOPT_SSL_VERIFYSTATUS')) {
        curl_setopt($ch, CURLOPT_SSL_VERIFYSTATUS, false);
    }

    $raw = curl_exec($ch);
    $curlErr = curl_error($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($raw === false || !empty($curlErr)) {
        $dicaLocalhost = (stripos($endpoint, 'localhost') !== false || strpos($endpoint, '127.0.0.1') !== false)
            ? ' (Atenção: se o site está hospedado na Locaweb, "localhost:8443" aponta para o servidor da Locaweb e não para o PC da empresa — informe o IP público ou DDNS da empresa com a porta 8443 liberada no roteador.)'
            : '';
        return [
            'ok' => false,
            'http_code' => $httpCode,
            'erro' => 'Falha de conexão com o servidor Uniplus (' . $url . '): ' . $curlErr . $dicaLocalhost
        ];
    }

    $json = json_decode($raw, true);

    if ($httpCode >= 200 && $httpCode < 300 && is_array($json) && !empty($json['access_token'])) {
        $expiresIn = isset($json['expires_in']) ? intval($json['expires_in']) : 3599;
        $expiresAt = time() + $expiresIn;

        uniplusSaveTokenCache($db, $cacheKey, [
            'access_token' => $json['access_token'],
            'token_type' => $json['token_type'] ?? 'bearer',
            'scope' => $json['scope'] ?? 'public-api',
            'expires_in' => $expiresIn,
            'expires_at' => $expiresAt,
            'created_at' => time()
        ]);

        return [
            'ok' => true,
            'access_token' => $json['access_token'],
            'expires_in' => $expiresIn,
            'expires_at' => $expiresAt,
            'from_cache' => false
        ];
    }

    $msgErro = 'Credenciais inválidas ou acesso negado pelo Uniplus (HTTP ' . $httpCode . ').';
    if (is_array($json)) {
        if (!empty($json['error_description'])) $msgErro = $json['error_description'];
        elseif (!empty($json['message'])) $msgErro = $json['message'];
        elseif (!empty($json['error'])) $msgErro = $json['error'];
    }

    return [
        'ok' => false,
        'http_code' => $httpCode,
        'erro' => $msgErro,
        'raw' => is_array($json) ? $json : substr((string)$raw, 0, 300)
    ];
}

/**
 * Executa uma chamada REST autenticada ao Uniplus com renovação automática em caso de HTTP 401.
 */
function uniplusRequest($db, $cfg, $path, $method = 'GET', $bodyData = null, $queryParams = [], $retryOn401 = true) {
    $tokenRes = uniplusGetAccessToken($db, $cfg, false);
    if (!$tokenRes['ok']) {
        return $tokenRes;
    }

    $endpoint = rtrim(trim((string)($cfg['endpoint'] ?? '')), '/');
    $cleanPath = '/' . ltrim($path, '/');
    $url = $endpoint . $cleanPath;

    if (!empty($queryParams)) {
        $qs = http_build_query($queryParams);
        $url .= (strpos($url, '?') === false ? '?' : '&') . $qs;
    }

    $ch = curl_init($url);
    $headers = [
        'Authorization: Bearer ' . $tokenRes['access_token'],
        'Content-Type: application/json',
        'Accept: application/json'
    ];

    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, strtoupper($method));
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    curl_setopt($ch, CURLOPT_TIMEOUT, 20);
    curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 8);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, 0);
    if (defined('CURLOPT_SSL_VERIFYSTATUS')) {
        curl_setopt($ch, CURLOPT_SSL_VERIFYSTATUS, false);
    }

    if ($bodyData !== null && in_array(strtoupper($method), ['POST', 'PUT', 'PATCH'])) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($bodyData));
    }

    $raw = curl_exec($ch);
    $curlErr = curl_error($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($raw === false || !empty($curlErr)) {
        return [
            'ok' => false,
            'http_code' => $httpCode,
            'erro' => 'Erro de rede ao consultar Uniplus (' . $cleanPath . '): ' . $curlErr
        ];
    }

    // Estratégia recomendada na documentação: ao receber 401, gera um novo token e repete 1 vez
    if ($httpCode === 401 && $retryOn401) {
        $newToken = uniplusGetAccessToken($db, $cfg, true);
        if ($newToken['ok']) {
            return uniplusRequest($db, $cfg, $path, $method, $bodyData, $queryParams, false);
        }
        return $newToken;
    }

    $decoded = json_decode($raw, true);

    if ($httpCode >= 200 && $httpCode < 300) {
        return [
            'ok' => true,
            'http_code' => $httpCode,
            'data' => $decoded !== null ? $decoded : $raw
        ];
    }

    $erroMsg = 'Erro HTTP ' . $httpCode . ' na API Uniplus (' . $cleanPath . ')';
    if (is_array($decoded)) {
        if (!empty($decoded['mensagem'])) $erroMsg = $decoded['mensagem'];
        elseif (!empty($decoded['message'])) $erroMsg = $decoded['message'];
        elseif (!empty($decoded['erros']) && is_array($decoded['erros'])) $erroMsg = implode('; ', array_map('strval', $decoded['erros']));
        elseif (!empty($decoded['error_description'])) $erroMsg = $decoded['error_description'];
        elseif (!empty($decoded['error'])) $erroMsg = is_string($decoded['error']) ? $decoded['error'] : json_encode($decoded['error']);
    }

    return [
        'ok' => false,
        'http_code' => $httpCode,
        'erro' => $erroMsg,
        'data' => $decoded
    ];
}

/**
 * Extrai a lista de itens de uma resposta paginada do Uniplus (suporta array direto ou objeto `{value/content/items}`).
 */
function uniplusExtractList($data) {
    if (!is_array($data)) return [];
    if (array_keys($data) === range(0, count($data) - 1)) {
        return $data;
    }
    foreach (['value', 'content', 'items', 'data', 'registros', 'produtos'] as $key) {
        if (isset($data[$key]) && is_array($data[$key])) {
            return $data[$key];
        }
    }
    return [];
}

/**
 * Busca todas as páginas de um endpoint GET paginado do Uniplus (offset = página 0..N, limit máx 100).
 */
function uniplusFetchAllPaginated($db, $cfg, $path, $extraParams = [], $limit = 100, $maxPages = 20, $startOffset = 0) {
    $limit = max(1, min(100, intval($limit)));
    $all = [];
    $pagesFetched = 0;
    $hasMore = false;

    for ($page = $startOffset; $page < ($startOffset + $maxPages); $page++) {
        $params = array_merge($extraParams, [
            'offset' => $page,
            'limit' => $limit
        ]);

        $res = uniplusRequest($db, $cfg, $path, 'GET', null, $params);
        if (!$res['ok']) {
            return [
                'ok' => false,
                'erro' => $res['erro'] ?? 'Falha ao paginar ' . $path,
                'http_code' => $res['http_code'] ?? 0,
                'items' => $all,
                'pages_fetched' => $pagesFetched
            ];
        }

        $items = uniplusExtractList($res['data']);
        $pagesFetched++;
        if (empty($items)) {
            $hasMore = false;
            break;
        }

        foreach ($items as $item) {
            $all[] = $item;
        }

        if (count($items) < $limit) {
            $hasMore = false;
            break;
        }

        $hasMore = true;
    }

    return [
        'ok' => true,
        'items' => $all,
        'pages_fetched' => $pagesFetched,
        'next_offset' => $startOffset + $pagesFetched,
        'has_more' => $hasMore
    ];
}

/**
 * Sincroniza produtos, preços e saldos de estoque do Uniplus para o banco MySQL da loja.
 */
function uniplusSyncCatalog($db, $cfg, $options = []) {
    if (!$db) {
        return ['ok' => false, 'erro' => 'Banco de dados MySQL não conectado. Configure public/api/config.php para sincronizar o catálogo.'];
    }

    $syncPrecos = isset($cfg['sincronizar_precos']) ? (bool)$cfg['sincronizar_precos'] : true;
    $syncEstoque = isset($cfg['sincronizar_estoque']) ? (bool)$cfg['sincronizar_estoque'] : true;
    $importarNovos = isset($cfg['importar_novos_produtos']) ? (bool)$cfg['importar_novos_produtos'] : true;
    $maxPages = isset($options['max_pages']) ? max(1, min(50, intval($options['max_pages']))) : 15;
    $startOffset = isset($options['offset']) ? max(0, intval($options['offset'])) : 0;

    // 1. Carregar mapa de grupos/hierarquias (opcional, não bloqueia se falhar)
    $gruposMap = [];
    $hierRes = uniplusFetchAllPaginated($db, $cfg, '/public-api/v1/commons/hierarquia', [], 100, 5, 0);
    if ($hierRes['ok']) {
        foreach ($hierRes['items'] as $h) {
            $hId = $h['id'] ?? $h['codigo'] ?? null;
            $hNome = $h['descricao'] ?? $h['nome'] ?? null;
            if ($hId !== null && !empty($hNome)) {
                $gruposMap[(string)$hId] = trim((string)$hNome);
            }
        }
    }

    // 2. Carregar mapa de saldos de estoque (/public-api/v2/saldo-estoque)
    // Schema oficial SaldoEstoqueResponse: [{ "produto": "string", "saldo": 0, "saldoPrevisto": 0 }]
    $saldosMap = [];
    $saldosLidos = 0;
    if ($syncEstoque) {
        $filialFiltro = preg_replace('/\D/', '', (string)($cfg['filial_id'] ?? ''));
        $estoqueParams = [];
        if (!empty($filialFiltro)) {
            $estoqueParams['filial.eq'] = $filialFiltro;
        }

        $saldoRes = uniplusFetchAllPaginated($db, $cfg, '/public-api/v2/saldo-estoque', $estoqueParams, 100, $maxPages, 0);
        // Se o filtro por filial retornar 422 (SaldoEstoqueResponse expõe produto/saldo/saldoPrevisto), consulta sem filtro de filial
        if (!$saldoRes['ok'] && ($saldoRes['http_code'] ?? 0) === 422 && !empty($estoqueParams)) {
            $saldoRes = uniplusFetchAllPaginated($db, $cfg, '/public-api/v2/saldo-estoque', [], 100, $maxPages, 0);
        }

        if ($saldoRes['ok']) {
            foreach ($saldoRes['items'] as $s) {
                $codProd = trim((string)($s['produto'] ?? $s['codigoProduto'] ?? $s['codigo'] ?? ''));
                if ($codProd === '') continue;
                $qtd = floatval($s['saldo'] ?? $s['saldoPrevisto'] ?? $s['saldoDisponivel'] ?? $s['estoque'] ?? $s['quantidade'] ?? 0);
                if (!isset($saldosMap[$codProd])) {
                    $saldosMap[$codProd] = 0;
                }
                $saldosMap[$codProd] += $qtd;
                $saldosLidos++;
            }
        }
    }

    // 3. Buscar produtos do Uniplus (/public-api/v1/produtos)
    $prodRes = uniplusFetchAllPaginated($db, $cfg, '/public-api/v1/produtos', [], 100, $maxPages, $startOffset);
    if (!$prodRes['ok']) {
        return [
            'ok' => false,
            'erro' => 'Erro ao consultar produtos no Uniplus: ' . ($prodRes['erro'] ?? 'Falha desconhecida')
        ];
    }

    $produtosUniplus = $prodRes['items'];
    $novos = 0;
    $atualizados = 0;
    $ignorados = 0;

    // Garante que a coluna unidade_medida exista na tabela produtos mesmo antes de rodar a migration manual
    try {
        $colCheck = $db->query("SHOW COLUMNS FROM produtos LIKE 'unidade_medida'");
        if (!$colCheck->fetch()) {
            $db->exec("ALTER TABLE produtos ADD COLUMN unidade_medida VARCHAR(20) NOT NULL DEFAULT 'UN' AFTER grupo");
        }
    } catch (Exception $e) {
        error_log('Uniplus ensure unidade_medida column: ' . $e->getMessage());
    }

    // Carregar códigos já existentes na loja para saber o que atualizar/inserir
    $existentes = [];
    $stmtEx = $db->query("SELECT codigo, preco, estoque, imagem_url, fotos FROM produtos");
    foreach ($stmtEx->fetchAll() as $row) {
        $existentes[trim((string)$row['codigo'])] = $row;
    }

    $filialConfigLimpa = preg_replace('/\D/', '', (string)($cfg['filial_id'] ?? ''));

    $stmtInsert = $db->prepare("
        INSERT INTO produtos
            (id, codigo, part_number, nome, grupo, unidade_medida, preco, estoque, fotos, imagem_url, tags, ean, altura_cm, largura_cm, comprimento_cm, peso_kg, fabricante, observacao_catalogo, ativo)
        VALUES
            (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");

    $codigosUniplus = [];

    foreach ($produtosUniplus as $p) {
        $codigo = trim((string)($p['codigo'] ?? ''));
        $nome = trim((string)($p['nome'] ?? ''));
        if ($codigo === '' || $nome === '') {
            $ignorados++;
            continue;
        }
        $codigosUniplus[$codigo] = true;

        // Preço: prioriza preço específico da filial em `precos[]` (ProdutoApi oficial), depois `preco` raiz
        $preco = isset($p['preco']) ? floatval($p['preco']) : 0.0;
        if (!empty($p['precos']) && is_array($p['precos']) && $filialConfigLimpa !== '') {
            foreach ($p['precos'] as $pf) {
                $pfFilial = preg_replace('/\D/', '', (string)($pf['filial'] ?? ''));
                if ($pfFilial === $filialConfigLimpa && isset($pf['preco']) && floatval($pf['preco']) > 0) {
                    $preco = floatval($pf['preco']);
                    break;
                }
            }
        }

        $ean = trim((string)($p['ean'] ?? $p['codigoBarras'] ?? ''));
        $partNumber = trim((string)($p['referencia'] ?? $p['codigoFabricante'] ?? $p['partNumber'] ?? $codigo));
        $unidadeMedida = strtoupper(substr(trim((string)($p['unidadeMedida'] ?? 'UN')), 0, 20));
        if ($unidadeMedida === '') $unidadeMedida = 'UN';
        $pesoKg = floatval($p['pesoShop'] ?? $p['peso'] ?? $p['pesoBruto'] ?? $p['pesoLiquido'] ?? 0);
        $alturaCm = floatval($p['alturaShop'] ?? $p['altura'] ?? 0);
        $larguraCm = floatval($p['larguraShop'] ?? $p['largura'] ?? 0);
        $comprimentoCm = floatval($p['comprimentoShop'] ?? $p['comprimento'] ?? 0);
        $fabricante = trim((string)($p['nomeFornecedor'] ?? $p['marca'] ?? $p['nomeMarca'] ?? $p['fabricante'] ?? ''));
        $observacao = trim((string)($p['descricaoShop'] ?? $p['infoShop'] ?? $p['observacao'] ?? $p['informacaoAdicional'] ?? ''));

        // Grupo / Categoria (campos oficiais ProdutoApi: nomeGrupoProduto, codigoGrupoProduto, idGrupoProduto, categoriaEcommerce)
        $grupoCodigo = (string)($p['codigoGrupoProduto'] ?? $p['idGrupoProduto'] ?? $p['codigoGrupo'] ?? $p['idGrupo'] ?? '');
        $grupoNome = trim((string)($p['categoriaEcommerce']['nome'] ?? $p['nomeGrupoProduto'] ?? ($gruposMap[$grupoCodigo] ?? '') ?? $p['nomeGrupo'] ?? ''));
        if ($grupoNome === '') $grupoNome = 'GERAL';

        // Imagens (campos oficiais ProdutoApi: caminhoImagem e imagens[].caminhoImagem)
        $fotosUniplus = [];
        if (!empty($p['caminhoImagem']) && filter_var($p['caminhoImagem'], FILTER_VALIDATE_URL)) {
            $fotosUniplus[] = $p['caminhoImagem'];
        }
        if (!empty($p['imagens']) && is_array($p['imagens'])) {
            foreach ($p['imagens'] as $imgObj) {
                $imgUrl = trim((string)($imgObj['caminhoImagem'] ?? ''));
                if ($imgUrl !== '' && filter_var($imgUrl, FILTER_VALIDATE_URL) && !in_array($imgUrl, $fotosUniplus)) {
                    $fotosUniplus[] = $imgUrl;
                }
            }
        }
        $fotosUniplus = array_slice($fotosUniplus, 0, 3);
        $imagemPrincipal = $fotosUniplus[0] ?? '';

        // Tags oficiais do ProdutoApi (`tags: [{ codigo, name }]`)
        $tagsUniplus = [];
        if (!empty($p['tags']) && is_array($p['tags'])) {
            foreach ($p['tags'] as $tg) {
                $tgName = trim((string)($tg['name'] ?? $tg['nome'] ?? ''));
                if ($tgName !== '') $tagsUniplus[] = $tgName;
            }
        }

        // Verifica status ativo/inativo (`inativo`: 0 = ativo, 1 = inativo)
        $ativo = 1;
        if (isset($p['inativo']) && ($p['inativo'] === true || intval($p['inativo']) === 1 || $p['inativo'] === 'S')) {
            $ativo = 0;
        } elseif (isset($p['status']) && in_array(strtoupper((string)$p['status']), ['I', 'INATIVO', '0'])) {
            $ativo = 0;
        }

        // Estoque: prioriza o mapa de /v2/saldo-estoque, com fallback para campo do próprio produto
        $estoque = null;
        if (isset($saldosMap[$codigo])) {
            $estoque = max(0, intval(round($saldosMap[$codigo])));
        } elseif (isset($p['estoque']) || isset($p['saldo'])) {
            $estoque = max(0, intval(round(floatval($p['estoque'] ?? $p['saldo']))));
        }

        if (isset($existentes[$codigo])) {
            $sets = ['nome = ?', 'grupo = ?', 'unidade_medida = ?', 'ean = ?', 'ativo = ?'];
            $vals = [$nome, $grupoNome, $unidadeMedida, $ean, $ativo];

            if ($partNumber !== '') {
                $sets[] = 'part_number = COALESCE(NULLIF(part_number, ""), ?)';
                $vals[] = $partNumber;
            }
            if ($pesoKg > 0) {
                $sets[] = 'peso_kg = ?';
                $vals[] = $pesoKg;
            }
            if ($alturaCm > 0) {
                $sets[] = 'altura_cm = ?';
                $vals[] = $alturaCm;
            }
            if ($larguraCm > 0) {
                $sets[] = 'largura_cm = ?';
                $vals[] = $larguraCm;
            }
            if ($comprimentoCm > 0) {
                $sets[] = 'comprimento_cm = ?';
                $vals[] = $comprimentoCm;
            }
            if ($syncPrecos && $preco > 0) {
                $sets[] = 'preco = ?';
                $vals[] = $preco;
            }
            if ($syncEstoque && $estoque !== null) {
                $sets[] = 'estoque = ?';
                $vals[] = $estoque;
            }
            // Só preenche foto vinda do Uniplus se o produto ainda estiver sem foto na loja
            if ($imagemPrincipal !== '' && empty($existentes[$codigo]['imagem_url'])) {
                $sets[] = 'imagem_url = ?';
                $vals[] = $imagemPrincipal;
                $sets[] = 'fotos = ?';
                $vals[] = json_encode($fotosUniplus);
            }

            $vals[] = $codigo;
            $sqlUpd = 'UPDATE produtos SET ' . implode(', ', $sets) . ' WHERE codigo = ?';
            $stmtUpd = $db->prepare($sqlUpd);
            $stmtUpd->execute($vals);
            $atualizados++;
        } elseif ($importarNovos) {
            $stmtInsert->execute([
                $codigo,
                $codigo,
                $partNumber,
                $nome,
                $grupoNome,
                $unidadeMedida,
                $preco,
                $estoque !== null ? $estoque : 0,
                json_encode($fotosUniplus),
                $imagemPrincipal,
                json_encode($tagsUniplus),
                $ean,
                $alturaCm,
                $larguraCm,
                $comprimentoCm,
                $pesoKg,
                $fabricante,
                $observacao,
                $ativo
            ]);
            $existentes[$codigo] = ['codigo' => $codigo, 'preco' => $preco, 'estoque' => $estoque ?? 0, 'imagem_url' => $imagemPrincipal];
            $novos++;
        } else {
            $ignorados++;
        }
    }

    // 3.5. Espelho Exclusivo Uniplus: remove do MySQL produtos que não existem mais no Uniplus (somente em sincronização completa)
    $removidos = 0;
    $skipPrune = !empty($options['skip_prune']);
    if (!$skipPrune && $startOffset === 0 && !$prodRes['has_more'] && !empty($codigosUniplus)) {
        foreach (array_keys($existentes) as $codLocal) {
            if (!isset($codigosUniplus[$codLocal])) {
                $stmtDel = $db->prepare("DELETE FROM produtos WHERE codigo = ?");
                $stmtDel->execute([$codLocal]);
                $removidos++;
            }
        }
    }

    // 4. Atualizar metadados da última sincronização no registro de configuração
    $ultimaSync = date('c');
    $totalSincronizados = $novos + $atualizados;
    try {
        $stmtCfg = $db->query("SELECT dados FROM config WHERE id = 'config_principal' LIMIT 1");
        $rowCfg = $stmtCfg->fetch();
        if ($rowCfg && !empty($rowCfg['dados'])) {
            $savedCfg = json_decode($rowCfg['dados'], true);
            if (is_array($savedCfg)) {
                if (!isset($savedCfg['oniplus']) || !is_array($savedCfg['oniplus'])) {
                    $savedCfg['oniplus'] = $cfg;
                }
                $savedCfg['oniplus']['ultima_sincronizacao'] = $ultimaSync;
                $savedCfg['oniplus']['total_sincronizados'] = $totalSincronizados;
                $stmtSave = $db->prepare("UPDATE config SET dados = ? WHERE id = 'config_principal'");
                $stmtSave->execute([json_encode($savedCfg)]);
            }
        }
    } catch (Exception $e) {
        error_log('Uniplus update sync metadata error: ' . $e->getMessage());
    }

    $msgResumo = "Sincronização com ERP Uniplus concluída! {$novos} novos, {$atualizados} atualizados";
    if ($removidos > 0) {
        $msgResumo .= ", {$removidos} removidos (espelho exclusivo Uniplus)";
    }
    $msgResumo .= ".";

    $out = [
        'ok' => true,
        'mensagem' => $msgResumo,
        'total_lidos' => count($produtosUniplus),
        'total_atualizados' => $totalSincronizados,
        'novos' => $novos,
        'atualizados' => $atualizados,
        'removidos' => $removidos,
        'ignorados' => $ignorados,
        'saldos_lidos' => $saldosLidos,
        'has_more' => $prodRes['has_more'],
        'next_offset' => $prodRes['next_offset'],
        'ultima_sincronizacao' => $ultimaSync
    ];

    if (!empty($options['return_codes'])) {
        $out['codigos_sincronizados'] = array_keys($codigosUniplus);
    }

    return $out;
}

/**
 * Envia um pedido da TudoParts como DAV (Pré-venda / Pedido) para o ERP Uniplus (`POST /public-api/v1/davs`).
 */
function uniplusEnviarPedidoDav($db, $cfg, $pedido) {
    if (empty($cfg['ativo']) || empty($cfg['endpoint'])) {
        return ['ok' => false, 'skipped' => true, 'mensagem' => 'Integração Uniplus desativada.'];
    }
    if (uniplusIsPrivateEndpoint($cfg['endpoint'])) {
        return ['ok' => false, 'skipped' => true, 'mensagem' => 'Endpoint em rede local — o Agente Local Yoda fará o envio do DAV automaticamente.'];
    }

    $cliente = is_array($pedido['cliente'] ?? null) ? $pedido['cliente'] : [];
    $docLimpo = preg_replace('/\D/', '', (string)($cliente['cnpj'] ?? $cliente['documento'] ?? ''));
    $codigoClienteUniplus = null;

    // 1. Tenta localizar cliente existente no Uniplus pelo CPF/CNPJ
    if (!empty($docLimpo)) {
        $docFormatado = $cliente['cnpj'] ?? $cliente['documento'] ?? $docLimpo;
        $entRes = uniplusRequest($db, $cfg, '/public-api/v1/entidades', 'GET', null, [
            'cnpjCpf.eq' => $docFormatado,
            'offset' => 0,
            'limit' => 5
        ]);
        if ($entRes['ok']) {
            $listaEnt = uniplusExtractList($entRes['data']);
            if (!empty($listaEnt)) {
                $codigoClienteUniplus = $listaEnt[0]['codigo'] ?? $listaEnt[0]['id'] ?? null;
            }
        }
        // Tenta também sem máscara se não encontrou
        if ($codigoClienteUniplus === null && $docFormatado !== $docLimpo) {
            $entRes2 = uniplusRequest($db, $cfg, '/public-api/v1/entidades', 'GET', null, [
                'cnpjCpf.eq' => $docLimpo,
                'offset' => 0,
                'limit' => 5
            ]);
            if ($entRes2['ok']) {
                $listaEnt2 = uniplusExtractList($entRes2['data']);
                if (!empty($listaEnt2)) {
                    $codigoClienteUniplus = $listaEnt2[0]['codigo'] ?? $listaEnt2[0]['id'] ?? null;
                }
            }
        }
    }

    // 2. Monta itens do DAV conforme schema oficial DavItemApi (nrItem, produto, quantidade, precoUnitario, precoTotal)
    $itensPedido = is_array($pedido['itens'] ?? null) ? $pedido['itens'] : [];
    $itensDav = [];
    $nrItem = 1;
    $somaItens = 0.0;
    foreach ($itensPedido as $it) {
        $qtd = floatval($it['quantidade'] ?? $it['qtd'] ?? 1);
        $vlrUnit = floatval($it['valor_unitario'] ?? $it['preco'] ?? 0);
        $vlrTotalItem = round($qtd * $vlrUnit, 2);
        $somaItens += $vlrTotalItem;
        $itemObj = [
            'nrItem' => $nrItem++,
            'produto' => (string)($it['codigo'] ?? ''),
            'quantidade' => $qtd,
            'precoUnitario' => $vlrUnit,
            'precoTotal' => $vlrTotalItem
        ];
        if (!empty($it['nome'])) {
            $itemObj['informacaoAdicional'] = substr((string)$it['nome'], 0, 120);
        }
        $itensDav[] = $itemObj;
    }

    $filialStr = preg_replace('/\D/', '', (string)($cfg['filial_id'] ?? '1'));
    if ($filialStr === '') $filialStr = '1';

    $obs = 'Pedido E-commerce TudoParts ' . ($pedido['dav'] ?? $pedido['id'] ?? '');
    if (!empty($pedido['observacao_nf'])) {
        $obs .= ' | ' . $pedido['observacao_nf'];
    }

    $valorFrete = floatval($pedido['frete']['valor'] ?? 0);
    $valorDesconto = floatval($pedido['pagamento']['desconto'] ?? 0);
    $valorTotalDav = floatval($pedido['total'] ?? ($somaItens + $valorFrete - $valorDesconto));

    // Campos oficiais do schema DavApi (OpenAPI Uniplus v7.0.27)
    $payloadDav = [
        'filial' => $filialStr,
        'data' => date('Y-m-d'),
        'codigoECommerce' => (string)($pedido['dav'] ?? $pedido['id'] ?? ''),
        'origemVendaEcommerce' => 'TudoParts',
        'observacao' => $obs,
        'valor' => round($valorTotalDav, 2),
        'valorFrete' => round($valorFrete, 2),
        'desconto' => round($valorDesconto, 2),
        'itens' => $itensDav
    ];

    if ($codigoClienteUniplus !== null) {
        $payloadDav['cliente'] = (string)$codigoClienteUniplus;
    }
    if (!empty($cliente['nome'])) {
        $payloadDav['nomeCliente'] = (string)$cliente['nome'];
    }
    if (!empty($docLimpo)) {
        $payloadDav['cnpjCpfCliente'] = $docLimpo;
    }

    // Endereço de entrega do DAV (quando disponível)
    $destino = $pedido['frete']['destino'] ?? $pedido['entrega'] ?? null;
    if (is_array($destino)) {
        if (!empty($destino['cep'])) $payloadDav['cepEntrega'] = preg_replace('/\D/', '', (string)$destino['cep']);
        if (!empty($destino['endereco'])) $payloadDav['enderecoEntrega'] = (string)$destino['endereco'];
        if (!empty($destino['numero'])) $payloadDav['numeroEntrega'] = (string)$destino['numero'];
        if (!empty($destino['complemento'])) $payloadDav['complementoEntrega'] = (string)$destino['complemento'];
        if (!empty($destino['bairro'])) $payloadDav['bairroEntrega'] = (string)$destino['bairro'];
        if (!empty($destino['cidade'])) $payloadDav['cidadeEntrega'] = (string)$destino['cidade'];
        if (!empty($destino['uf'])) $payloadDav['estadoEntrega'] = strtoupper((string)$destino['uf']);
    }

    // Conforme OpenAPI v7.0.27 oficial do Uniplus, o POST /public-api/v1/davs exige o envelope "dav"
    $res = uniplusRequest($db, $cfg, '/public-api/v1/davs', 'POST', ['dav' => $payloadDav]);
    if ($res['ok']) {
        $retData = is_array($res['data']) ? $res['data'] : [];
        $errosApi = $retData['erros'] ?? [];
        if (!empty($errosApi) && is_array($errosApi)) {
            return [
                'ok' => false,
                'erro' => implode('; ', array_map('strval', $errosApi)),
                'retorno' => $retData
            ];
        }
        return [
            'ok' => true,
            'codigo_gerado' => $retData['codigoGerado'] ?? null,
            'avisos' => $retData['avisos'] ?? [],
            'mensagem' => 'DAV transmitido para o ERP Uniplus com sucesso.',
            'retorno' => $retData
        ];
    }

    return [
        'ok' => false,
        'erro' => $res['erro'] ?? 'Falha ao enviar DAV para o Uniplus.',
        'http_code' => $res['http_code'] ?? 0,
        'retorno' => $res['data'] ?? null
    ];
}

/**
 * Altera campos específicos de um produto existente no ERP Uniplus (`PUT /public-api/v1/produtos`).
 * Envia dentro do envelope obrigatório `"produto"`. Somente os campos informados são alterados.
 */
function uniplusAlterarProduto($db, $cfg, $produtoData) {
    if (empty($produtoData['codigo'])) {
        return ['ok' => false, 'erro' => 'O campo codigo é obrigatório para alterar produto no Uniplus.'];
    }
    $res = uniplusRequest($db, $cfg, '/public-api/v1/produtos', 'PUT', ['produto' => $produtoData]);
    if ($res['ok']) {
        $retData = is_array($res['data']) ? $res['data'] : [];
        $errosApi = $retData['erros'] ?? [];
        if (!empty($errosApi) && is_array($errosApi)) {
            return ['ok' => false, 'erro' => implode('; ', array_map('strval', $errosApi)), 'retorno' => $retData];
        }
        return [
            'ok' => true,
            'codigo_gerado' => $retData['codigoGerado'] ?? $produtoData['codigo'],
            'avisos' => $retData['avisos'] ?? [],
            'retorno' => $retData
        ];
    }
    return [
        'ok' => false,
        'erro' => $res['erro'] ?? 'Falha ao atualizar produto no Uniplus.',
        'http_code' => $res['http_code'] ?? 0
    ];
}

/**
 * Lança ajuste/saldo de estoque diretamente no ERP Uniplus (`POST /public-api/v2/saldo-estoque`).
 * Schema oficial TabelaSaldoEstoque dentro do envelope obrigatório `"saldoEstoque"`:
 *   { filial, localEstoque, produto, quantidade, variacao, custo, custoMedio }
 */
function uniplusLancarSaldoEstoque($db, $cfg, $saldoData) {
    $produto = trim((string)($saldoData['produto'] ?? $saldoData['codigo'] ?? ''));
    if ($produto === '') {
        return ['ok' => false, 'erro' => 'Informe o código do produto para atualizar o saldo de estoque no Uniplus.'];
    }

    $filialStr = trim((string)($saldoData['filial'] ?? preg_replace('/\D/', '', (string)($cfg['filial_id'] ?? '1'))));
    if ($filialStr === '') $filialStr = '1';

    $localEstoque = trim((string)($saldoData['localEstoque'] ?? $saldoData['local_estoque'] ?? '1'));
    if ($localEstoque === '') $localEstoque = '1';

    $payload = [
        'filial' => $filialStr,
        'localEstoque' => $localEstoque,
        'produto' => $produto,
        'quantidade' => floatval($saldoData['quantidade'] ?? 0),
        'variacao' => intval($saldoData['variacao'] ?? 0)
    ];

    if (isset($saldoData['custo']) && is_numeric($saldoData['custo'])) {
        $payload['custo'] = floatval($saldoData['custo']);
    }
    if (isset($saldoData['custoMedio']) && is_numeric($saldoData['custoMedio'])) {
        $payload['custoMedio'] = floatval($saldoData['custoMedio']);
    }

    $res = uniplusRequest($db, $cfg, '/public-api/v2/saldo-estoque', 'POST', ['saldoEstoque' => $payload]);
    if ($res['ok']) {
        $retData = is_array($res['data']) ? $res['data'] : [];
        $errosApi = $retData['erros'] ?? [];
        if (!empty($errosApi) && is_array($errosApi)) {
            return ['ok' => false, 'erro' => implode('; ', array_map('strval', $errosApi)), 'retorno' => $retData];
        }
        return [
            'ok' => true,
            'codigo_gerado' => $retData['codigoGerado'] ?? null,
            'avisos' => $retData['avisos'] ?? [],
            'retorno' => $retData
        ];
    }
    return [
        'ok' => false,
        'erro' => $res['erro'] ?? 'Falha ao lançar saldo de estoque no Uniplus.',
        'http_code' => $res['http_code'] ?? 0
    ];
}

/**
 * Valida em tempo real o saldo de estoque dos itens do carrinho no ERP Uniplus (`GET /public-api/v2/saldo-estoque`)
 * usando o filtro oficial `produto.eq={codigo}` e atualiza o espelho local no MySQL imediatamente.
 *
 * Em caso de indisponibilidade momentânea do ERP (timeout/rede), faz fail-open para não travar a venda.
 */
function uniplusValidarEstoqueItens($db, $cfg, $itens) {
    if (empty($cfg['ativo']) || empty($cfg['sincronizar_estoque']) || empty($cfg['endpoint']) || uniplusIsPrivateEndpoint($cfg['endpoint']) || !is_array($itens) || empty($itens)) {
        return [
            'ok' => true,
            'validado_ao_vivo' => false,
            'indisponiveis' => [],
            'saldos' => []
        ];
    }

    $indisponiveis = [];
    $saldos = [];
    $consultados = 0;

    foreach ($itens as $it) {
        $codigo = trim((string)($it['codigo'] ?? ''));
        $qtdSolicitada = intval($it['quantidade'] ?? $it['qtd'] ?? 1);
        $nomeItem = trim((string)($it['nome'] ?? $codigo));
        if ($codigo === '' || $qtdSolicitada <= 0) continue;

        // Schema oficial SaldoEstoqueResponse: campos escalares { produto, saldo, saldoPrevisto }
        $params = [
            'produto.eq' => $codigo,
            'offset' => 0,
            'limit' => 25
        ];

        $res = uniplusRequest($db, $cfg, '/public-api/v2/saldo-estoque', 'GET', null, $params);
        if (!$res['ok']) {
            // Fail-open: ERP momentaneamente fora do ar ou timeout não bloqueia a compra
            continue;
        }

        $consultados++;
        $lista = uniplusExtractList($res['data']);
        $disponivel = 0.0;
        foreach ($lista as $s) {
            $disponivel += floatval($s['saldo'] ?? $s['saldoPrevisto'] ?? $s['saldoDisponivel'] ?? $s['estoque'] ?? $s['quantidade'] ?? 0);
        }
        $disponivelInt = max(0, intval(floor($disponivel)));
        $saldos[$codigo] = $disponivelInt;

        // Atualiza imediatamente o espelho local no MySQL
        if ($db) {
            try {
                $stmtUpd = $db->prepare("UPDATE produtos SET estoque = ? WHERE codigo = ?");
                $stmtUpd->execute([$disponivelInt, $codigo]);
            } catch (Exception $e) {
                error_log('Uniplus live stock mirror update error: ' . $e->getMessage());
            }
        }

        if ($disponivelInt < $qtdSolicitada) {
            $indisponiveis[] = [
                'codigo' => $codigo,
                'nome' => $nomeItem,
                'solicitado' => $qtdSolicitada,
                'disponivel' => $disponivelInt
            ];
        }
    }

    if (!empty($indisponiveis)) {
        $detalhesTxt = [];
        foreach ($indisponiveis as $ind) {
            $detalhesTxt[] = $ind['disponivel'] <= 0
                ? "{$ind['nome']} (cód. {$ind['codigo']}): esgotado no estoque"
                : "{$ind['nome']} (cód. {$ind['codigo']}): apenas {$ind['disponivel']} un. disponível(is)";
        }
        return [
            'ok' => false,
            'validado_ao_vivo' => true,
            'erro' => 'Estoque atualizado em tempo real no ERP Uniplus — ajuste os itens antes de finalizar: ' . implode('; ', $detalhesTxt) . '.',
            'indisponiveis' => $indisponiveis,
            'saldos' => $saldos
        ];
    }

    return [
        'ok' => true,
        'validado_ao_vivo' => ($consultados > 0),
        'indisponiveis' => [],
        'saldos' => $saldos
    ];
}

/**
 * Verifica se o endpoint configurado é um IP de rede local/privada (ex: 192.168.x.x, localhost).
 * Nesse caso, o servidor da Locaweb não tenta conectar diretamente (evita timeout de 8s no checkout),
 * delegando a sincronização ao Agente Local rodando na rede da empresa.
 */
function uniplusIsPrivateEndpoint($endpoint) {
    $host = parse_url((string)$endpoint, PHP_URL_HOST);
    if (!$host) return false;
    $hostLower = strtolower($host);
    if ($hostLower === 'localhost' || $hostLower === '127.0.0.1' || $hostLower === '::1') {
        return true;
    }
    if (filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
        return !filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE);
    }
    return false;
}

/**
 * Valida o token secreto enviado pelo Agente Local (header X-Sync-Token, query ?token= ou body.token).
 */
function uniplusVerifyAgentToken($body = []) {
    $expected = defined('UNIPLUS_CRON_TOKEN') ? UNIPLUS_CRON_TOKEN : 'tp_uniplus_sync_2026';
    $received = $_SERVER['HTTP_X_SYNC_TOKEN'] ?? $_GET['token'] ?? ($body['token'] ?? '');
    return (!empty($expected) && is_string($received) && hash_equals($expected, trim($received)));
}

/**
 * Corrige strings UTF-8 que chegaram duplamente codificadas via ISO-8859-1 (ex: "SEGURAN\u00c3\u0087A" -> "SEGURANÇA", "Â´PARAFUSO" -> "´PARAFUSO")
 */
function uniplusFixMojibake($str) {
    $str = (string)$str;
    if ($str === '' || !function_exists('mb_convert_encoding') || !function_exists('mb_check_encoding')) {
        return $str;
    }
    if (!preg_match('/[\x{00C2}\x{00C3}][\x{0080}-\x{00BF}]/u', $str)) {
        return $str;
    }
    $fixed = preg_replace_callback('/([\x{00C2}\x{00C3}][\x{0080}-\x{00BF}])/u', function ($m) {
        $bytes = mb_convert_encoding($m[1], 'ISO-8859-1', 'UTF-8');
        return ($bytes !== false && mb_check_encoding($bytes, 'UTF-8')) ? $bytes : $m[1];
    }, $str);
    return is_string($fixed) ? $fixed : $str;
}

/**
 * Recebe lotes de produtos/saldos enviados pelo Agente Local (`192.168.15.210` -> Locaweb)
 * e espelha no banco MySQL da loja mantendo apenas produtos oficiais do Uniplus.
 */
function uniplusProcessSyncPush($db, $payload) {
    if (!$db) {
        return ['ok' => false, 'erro' => 'Banco de dados MySQL não conectado na Locaweb.'];
    }

    $cfg = uniplusGetConfig($db);
    $syncPrecos = isset($cfg['sincronizar_precos']) ? (bool)$cfg['sincronizar_precos'] : true;
    $syncEstoque = isset($cfg['sincronizar_estoque']) ? (bool)$cfg['sincronizar_estoque'] : true;
    $importarNovos = isset($cfg['importar_novos_produtos']) ? (bool)$cfg['importar_novos_produtos'] : true;

    $produtos = is_array($payload['produtos'] ?? null) ? $payload['produtos'] : [];
    $saldosMap = is_array($payload['saldos'] ?? null) ? $payload['saldos'] : [];
    $gruposMap = is_array($payload['grupos'] ?? null) ? $payload['grupos'] : [];
    $filialConfigLimpa = preg_replace('/\D/', '', (string)($payload['filial_id'] ?? $cfg['filial_id'] ?? '1'));
    $inicio = !empty($payload['inicio']);
    $finalizar = !empty($payload['finalizar']);
    $completo = !empty($payload['completo']);
    $todosCodigos = is_array($payload['todos_codigos'] ?? null) ? $payload['todos_codigos'] : [];
    $syncMarker = trim((string)($payload['sync_marker'] ?? ''));
    if ($inicio && $syncMarker === '') {
        $syncMarker = date('Y-m-d H:i:s');
    }
    $agenteOrigem = trim((string)($payload['agente_origem'] ?? 'Agente Local Yoda'));

    // Garante coluna unidade_medida
    try {
        $colCheck = $db->query("SHOW COLUMNS FROM produtos LIKE 'unidade_medida'");
        if (!$colCheck->fetch()) {
            $db->exec("ALTER TABLE produtos ADD COLUMN unidade_medida VARCHAR(20) NOT NULL DEFAULT 'UN' AFTER grupo");
        }
    } catch (Exception $e) {
        error_log('Uniplus push ensure unidade_medida: ' . $e->getMessage());
    }

    $existentes = [];
    $stmtEx = $db->query("SELECT codigo, preco, estoque, imagem_url, fotos FROM produtos");
    foreach ($stmtEx->fetchAll() as $row) {
        $existentes[trim((string)$row['codigo'])] = $row;
    }

    $stmtInsert = $db->prepare("
        INSERT INTO produtos
            (id, codigo, part_number, nome, grupo, unidade_medida, preco, estoque, fotos, imagem_url, tags, ean, altura_cm, largura_cm, comprimento_cm, peso_kg, fabricante, observacao_catalogo, ativo, atualizado_em)
        VALUES
            (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");

    $novos = 0;
    $atualizados = 0;
    $ignorados = 0;

    foreach ($produtos as $p) {
        if (!is_array($p)) continue;
        $codigo = trim((string)($p['codigo'] ?? ''));
        $nome = uniplusFixMojibake(trim((string)($p['nome'] ?? '')));
        if ($codigo === '' || $nome === '') {
            $ignorados++;
            continue;
        }

        // Preço por filial (`precos[]`) ou `preco` raiz
        $preco = isset($p['preco']) ? floatval($p['preco']) : 0.0;
        if (!empty($p['precos']) && is_array($p['precos']) && $filialConfigLimpa !== '') {
            foreach ($p['precos'] as $pf) {
                $pfFilial = preg_replace('/\D/', '', (string)($pf['filial'] ?? ''));
                if ($pfFilial === $filialConfigLimpa && isset($pf['preco']) && floatval($pf['preco']) > 0) {
                    $preco = floatval($pf['preco']);
                    break;
                }
            }
        }

        $ean = trim((string)($p['ean'] ?? $p['codigoBarras'] ?? ''));
        $partNumber = uniplusFixMojibake(trim((string)($p['referencia'] ?? $p['codigoFabricante'] ?? $p['partNumber'] ?? $codigo)));
        $unidadeMedida = strtoupper(substr(trim((string)($p['unidadeMedida'] ?? 'UN')), 0, 20));
        if ($unidadeMedida === '') $unidadeMedida = 'UN';
        $pesoKg = floatval($p['pesoShop'] ?? $p['peso'] ?? $p['pesoBruto'] ?? $p['pesoLiquido'] ?? 0);
        $alturaCm = floatval($p['alturaShop'] ?? $p['altura'] ?? 0);
        $larguraCm = floatval($p['larguraShop'] ?? $p['largura'] ?? 0);
        $comprimentoCm = floatval($p['comprimentoShop'] ?? $p['comprimento'] ?? 0);
        $fabricante = uniplusFixMojibake(trim((string)($p['nomeFornecedor'] ?? $p['marca'] ?? $p['nomeMarca'] ?? $p['fabricante'] ?? '')));
        $observacao = uniplusFixMojibake(trim((string)($p['descricaoShop'] ?? $p['infoShop'] ?? $p['observacao'] ?? $p['informacaoAdicional'] ?? '')));

        $grupoCodigo = (string)($p['codigoGrupoProduto'] ?? $p['idGrupoProduto'] ?? $p['codigoGrupo'] ?? $p['idGrupo'] ?? '');
        $grupoNome = uniplusFixMojibake(trim((string)($p['categoriaEcommerce']['nome'] ?? $p['nomeGrupoProduto'] ?? ($gruposMap[$grupoCodigo] ?? '') ?? $p['nomeGrupo'] ?? '')));
        if ($grupoNome === '') $grupoNome = 'GERAL';

        $fotosUniplus = [];
        if (!empty($p['caminhoImagem']) && filter_var($p['caminhoImagem'], FILTER_VALIDATE_URL)) {
            $fotosUniplus[] = $p['caminhoImagem'];
        }
        if (!empty($p['imagens']) && is_array($p['imagens'])) {
            foreach ($p['imagens'] as $imgObj) {
                $imgUrl = trim((string)($imgObj['caminhoImagem'] ?? ''));
                if ($imgUrl !== '' && filter_var($imgUrl, FILTER_VALIDATE_URL) && !in_array($imgUrl, $fotosUniplus)) {
                    $fotosUniplus[] = $imgUrl;
                }
            }
        }
        $fotosUniplus = array_slice($fotosUniplus, 0, 3);
        $imagemPrincipal = $fotosUniplus[0] ?? '';

        $tagsUniplus = [];
        if (!empty($p['tags']) && is_array($p['tags'])) {
            foreach ($p['tags'] as $tg) {
                $tgName = trim((string)($tg['name'] ?? $tg['nome'] ?? ''));
                if ($tgName !== '') $tagsUniplus[] = $tgName;
            }
        }

        $ativo = 1;
        if (isset($p['inativo']) && ($p['inativo'] === true || intval($p['inativo']) === 1 || $p['inativo'] === 'S')) {
            $ativo = 0;
        } elseif (isset($p['status']) && in_array(strtoupper((string)$p['status']), ['I', 'INATIVO', '0'])) {
            $ativo = 0;
        }

        $estoque = null;
        if (array_key_exists($codigo, $saldosMap)) {
            $estoque = max(0, intval(round(floatval($saldosMap[$codigo]))));
        } elseif (isset($p['saldo']) || isset($p['estoque'])) {
            $estoque = max(0, intval(round(floatval($p['saldo'] ?? $p['estoque']))));
        }

        if (isset($existentes[$codigo])) {
            $sets = ['nome = ?', 'grupo = ?', 'unidade_medida = ?', 'ean = ?', 'ativo = ?'];
            $vals = [$nome, $grupoNome, $unidadeMedida, $ean, $ativo];

            if ($partNumber !== '') {
                $sets[] = 'part_number = COALESCE(NULLIF(part_number, ""), ?)';
                $vals[] = $partNumber;
            }
            if ($pesoKg > 0) {
                $sets[] = 'peso_kg = ?';
                $vals[] = $pesoKg;
            }
            if ($alturaCm > 0) {
                $sets[] = 'altura_cm = ?';
                $vals[] = $alturaCm;
            }
            if ($larguraCm > 0) {
                $sets[] = 'largura_cm = ?';
                $vals[] = $larguraCm;
            }
            if ($comprimentoCm > 0) {
                $sets[] = 'comprimento_cm = ?';
                $vals[] = $comprimentoCm;
            }
            if ($syncPrecos && $preco > 0) {
                $sets[] = 'preco = ?';
                $vals[] = $preco;
            }
            if ($syncEstoque && $estoque !== null) {
                $sets[] = 'estoque = ?';
                $vals[] = $estoque;
            }
            if ($imagemPrincipal !== '' && empty($existentes[$codigo]['imagem_url'])) {
                $sets[] = 'imagem_url = ?';
                $vals[] = $imagemPrincipal;
                $sets[] = 'fotos = ?';
                $vals[] = json_encode($fotosUniplus);
            }
            if ($syncMarker !== '') {
                $sets[] = 'atualizado_em = ?';
                $vals[] = $syncMarker;
            }

            $vals[] = $codigo;
            $stmtUpd = $db->prepare('UPDATE produtos SET ' . implode(', ', $sets) . ' WHERE codigo = ?');
            $stmtUpd->execute($vals);
            $atualizados++;
        } elseif ($importarNovos) {
            $stmtInsert->execute([
                $codigo,
                $codigo,
                $partNumber,
                $nome,
                $grupoNome,
                $unidadeMedida,
                $preco,
                $estoque !== null ? $estoque : 0,
                json_encode($fotosUniplus),
                $imagemPrincipal,
                json_encode($tagsUniplus),
                $ean,
                $alturaCm,
                $larguraCm,
                $comprimentoCm,
                $pesoKg,
                $fabricante,
                $observacao,
                $ativo,
                $syncMarker !== '' ? $syncMarker : date('Y-m-d H:i:s')
            ]);
            $existentes[$codigo] = ['codigo' => $codigo, 'preco' => $preco, 'estoque' => $estoque ?? 0, 'imagem_url' => $imagemPrincipal];
            $novos++;
        } else {
            $ignorados++;
        }
    }

    // No último lote (finalizar = true), remove do MySQL itens que não existem mais no Uniplus (espelho exclusivo)
    $removidos = 0;
    if ($finalizar && $completo && $syncMarker !== '') {
        try {
            $stmtDelOld = $db->prepare("DELETE FROM produtos WHERE atualizado_em IS NULL OR atualizado_em <> ?");
            $stmtDelOld->execute([$syncMarker]);
            $removidos = $stmtDelOld->rowCount();
        } catch (Exception $e) {
            error_log('Uniplus prune by sync_marker: ' . $e->getMessage());
        }
    } elseif ($finalizar && !empty($todosCodigos)) {
        $validSet = [];
        foreach ($todosCodigos as $c) {
            $cClean = trim((string)$c);
            if ($cClean !== '') $validSet[$cClean] = true;
        }
        if (!empty($validSet)) {
            $stmtAll = $db->query("SELECT codigo FROM produtos");
            foreach ($stmtAll->fetchAll() as $r) {
                $codLocal = trim((string)$r['codigo']);
                if (!isset($validSet[$codLocal])) {
                    $stmtDel = $db->prepare("DELETE FROM produtos WHERE codigo = ?");
                    $stmtDel->execute([$codLocal]);
                    $removidos++;
                }
            }
        }
    }

    // Atualiza metadados/heartbeat do Agente Local na tabela config
    if ($finalizar || count($produtos) > 0) {
        try {
            $totalBanco = intval($db->query("SELECT COUNT(*) FROM produtos")->fetchColumn());
            $stmtCfg = $db->query("SELECT dados FROM config WHERE id = 'config_principal' LIMIT 1");
            $rowCfg = $stmtCfg->fetch();
            $savedCfg = ($rowCfg && !empty($rowCfg['dados'])) ? (json_decode($rowCfg['dados'], true) ?: []) : [];
            if (!isset($savedCfg['oniplus']) || !is_array($savedCfg['oniplus'])) {
                $savedCfg['oniplus'] = $cfg;
            }
            $savedCfg['oniplus']['ativo'] = true;
            $savedCfg['oniplus']['ambiente'] = 'yoda';
            $savedCfg['oniplus']['ultima_sincronizacao'] = date('c');
            $savedCfg['oniplus']['total_sincronizados'] = $totalBanco;
            $savedCfg['oniplus']['agente_origem'] = $agenteOrigem;
            $stmtSave = $db->prepare("INSERT INTO config (id, dados) VALUES ('config_principal', ?) ON DUPLICATE KEY UPDATE dados = VALUES(dados)");
            $stmtSave->execute([json_encode($savedCfg)]);
        } catch (Exception $e) {
            error_log('Uniplus push metadata update: ' . $e->getMessage());
        }
    }

    return [
        'ok' => true,
        'novos' => $novos,
        'atualizados' => $atualizados,
        'removidos' => $removidos,
        'ignorados' => $ignorados,
        'sync_marker' => $syncMarker,
        'finalizado' => $finalizar,
        'recebido_em' => date('c')
    ];
}

/**
 * Lista pedidos recentes da loja ainda não transmitidos como DAV para o Uniplus (usado pelo Agente Local).
 */
function uniplusListPendingOrders($db) {
    if (!$db) {
        return ['ok' => false, 'erro' => 'MySQL não conectado.', 'pedidos' => []];
    }

    $syncMap = [];
    try {
        $stmtM = $db->query("SELECT dados FROM config WHERE id = 'uniplus_pedidos_sync' LIMIT 1");
        $rowM = $stmtM->fetch();
        if ($rowM && !empty($rowM['dados'])) {
            $syncMap = json_decode($rowM['dados'], true) ?: [];
        }
    } catch (Exception $e) {
    }

    $stmt = $db->query("SELECT * FROM pedidos WHERE status NOT IN ('cancelado') ORDER BY criado_em DESC LIMIT 50");
    $pendentes = [];
    foreach ($stmt->fetchAll() as $p) {
        $pid = (string)$p['id'];
        if (!empty($syncMap[$pid]['enviado'])) continue;

        $p['total'] = floatval($p['total']);
        $p['qtd_itens'] = intval($p['qtd_itens']);
        $p['cliente'] = json_decode($p['cliente'] ?: '{}', true) ?: [];
        $p['frete'] = json_decode($p['frete'] ?: '{}', true) ?: [];
        $p['entrega'] = json_decode($p['entrega'] ?: '{}', true) ?: null;
        $p['pagamento'] = json_decode($p['pagamento'] ?: '{}', true) ?: null;
        $p['itens'] = json_decode($p['itens'] ?: '[]', true) ?: [];
        $pendentes[] = $p;
    }

    return ['ok' => true, 'pedidos' => $pendentes];
}

/**
 * Marca um pedido da loja como transmitido ao Uniplus pelo Agente Local (registra código do DAV gerado).
 */
function uniplusMarkOrderSynced($db, $pedidoId, $codigoDavUniplus = null, $erro = null) {
    if (!$db || empty($pedidoId)) {
        return ['ok' => false, 'erro' => 'ID do pedido ausente ou MySQL desconectado.'];
    }

    $syncMap = [];
    try {
        $stmtM = $db->query("SELECT dados FROM config WHERE id = 'uniplus_pedidos_sync' LIMIT 1");
        $rowM = $stmtM->fetch();
        if ($rowM && !empty($rowM['dados'])) {
            $syncMap = json_decode($rowM['dados'], true) ?: [];
        }
    } catch (Exception $e) {
    }

    $pid = (string)$pedidoId;
    $syncMap[$pid] = [
        'enviado' => empty($erro),
        'codigo_dav_uniplus' => $codigoDavUniplus,
        'erro' => $erro,
        'atualizado_em' => date('c')
    ];

    $stmtSave = $db->prepare("INSERT INTO config (id, dados) VALUES ('uniplus_pedidos_sync', ?) ON DUPLICATE KEY UPDATE dados = VALUES(dados)");
    $stmtSave->execute([json_encode($syncMap)]);

    // Se sucesso, registra também na linha do tempo (`etapas`) do pedido
    if (empty($erro)) {
        try {
            $stmtP = $db->prepare("SELECT etapas FROM pedidos WHERE id = ? LIMIT 1");
            $stmtP->execute([$pid]);
            $rowP = $stmtP->fetch();
            if ($rowP) {
                $etapas = json_decode($rowP['etapas'] ?: '[]', true) ?: [];
                $rotuloDav = $codigoDavUniplus ? "DAV #{$codigoDavUniplus} integrado ao ERP Uniplus" : "Pedido integrado ao ERP Uniplus";
                $etapas[] = [
                    'titulo' => $rotuloDav,
                    'data' => date('d/m/Y H:i'),
                    'concluido' => true
                ];
                $stmtUpd = $db->prepare("UPDATE pedidos SET etapas = ? WHERE id = ?");
                $stmtUpd->execute([json_encode($etapas), $pid]);
            }
        } catch (Exception $e) {
        }
    }

    return ['ok' => true, 'pedido_id' => $pid, 'codigo_dav_uniplus' => $codigoDavUniplus];
}

