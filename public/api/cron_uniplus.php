<?php
/**
 * TudoParts & Cia · Rotina Automática (Cron Job Locaweb) de Sincronização ERP Uniplus → MySQL
 *
 * Como agendar no Painel da Locaweb (Hospedagem → Tarefas Agendadas / Cron):
 *   Opção 1 (CLI PHP — recomendada):
 *     php /home/SEU_USUARIO/public_html/api/cron_uniplus.php
 *
 *   Opção 2 (Via URL / cURL a cada 15 ou 30 minutos):
 *     https://tudopartsecia.com.br/api/cron_uniplus.php?token=tp_uniplus_sync_2026
 */

@set_time_limit(240);
$isCli = (php_sapi_name() === 'cli' || defined('STDIN'));

if (!$isCli) {
    header('Content-Type: application/json; charset=UTF-8');
}

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/uniplus.php';

// Segurança quando executado via HTTP
if (!$isCli) {
    $expectedToken = defined('UNIPLUS_CRON_TOKEN') ? UNIPLUS_CRON_TOKEN : 'tp_uniplus_sync_2026';
    $receivedToken = $_GET['token'] ?? $_SERVER['HTTP_X_CRON_TOKEN'] ?? '';
    if (empty($expectedToken) || !hash_equals($expectedToken, (string)$receivedToken)) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'erro' => 'Token de autorização do Cron inválido.']);
        exit;
    }
}

// Conexão direta com o MySQL da Locaweb
try {
    $host = defined('DB_HOST') && !empty(DB_HOST) ? DB_HOST : 'localhost';
    $port = defined('DB_PORT') && !empty(DB_PORT) ? DB_PORT : '3306';
    $charset = defined('DB_CHARSET') ? DB_CHARSET : 'utf8mb4';
    $dsn = "mysql:host={$host};port={$port};dbname=" . DB_NAME . ";charset={$charset}";
    $db = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (Exception $e) {
    $err = ['ok' => false, 'erro' => 'Erro ao conectar ao MySQL: ' . $e->getMessage()];
    if (!$isCli) http_response_code(500);
    echo json_encode($err, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . ($isCli ? PHP_EOL : '');
    exit($isCli ? 1 : 0);
}

$cfg = uniplusGetConfig($db);
$force = ($isCli && in_array('--force', $argv ?? [])) || (!empty($_GET['force']));

if (empty($cfg['ativo']) && !$force) {
    $msg = [
        'ok' => true,
        'skipped' => true,
        'mensagem' => 'Integração ERP Uniplus está desativada nas configurações. Ative no Painel Admin ou execute com ?force=1 / --force.'
    ];
    echo json_encode($msg, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . ($isCli ? PHP_EOL : '');
    exit(0);
}

$startedAt = microtime(true);
$offset = 0;
$maxLoops = 20; // até 20 x 15 páginas x 100 itens = 30.000 produtos por execução
$totalLidos = 0;
$totalNovos = 0;
$totalAtualizados = 0;
$totalSaldos = 0;
$codigosAcumulados = [];
$sincronizacaoCompleta = false;

for ($loop = 0; $loop < $maxLoops; $loop++) {
    $res = uniplusSyncCatalog($db, $cfg, [
        'offset' => $offset,
        'max_pages' => 15,
        'skip_prune' => true,
        'return_codes' => true
    ]);

    if (!$res['ok']) {
        if (!$isCli) http_response_code(500);
        echo json_encode($res, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . ($isCli ? PHP_EOL : '');
        exit($isCli ? 1 : 0);
    }

    $totalLidos += intval($res['total_lidos'] ?? 0);
    $totalNovos += intval($res['novos'] ?? 0);
    $totalAtualizados += intval($res['atualizados'] ?? 0);
    $totalSaldos = max($totalSaldos, intval($res['saldos_lidos'] ?? 0));

    if (!empty($res['codigos_sincronizados']) && is_array($res['codigos_sincronizados'])) {
        foreach ($res['codigos_sincronizados'] as $c) {
            $codigosAcumulados[(string)$c] = true;
        }
    }

    if (empty($res['has_more'])) {
        $sincronizacaoCompleta = true;
        break;
    }
    $offset = intval($res['next_offset'] ?? ($offset + 15));
}

// Espelho exclusivo Uniplus: remove do MySQL produtos que não existem mais no Uniplus
$totalRemovidos = 0;
if ($sincronizacaoCompleta && !empty($codigosAcumulados)) {
    $stmtTodos = $db->query("SELECT codigo FROM produtos");
    foreach ($stmtTodos->fetchAll() as $row) {
        $codLocal = trim((string)$row['codigo']);
        if (!isset($codigosAcumulados[$codLocal])) {
            $stmtDel = $db->prepare("DELETE FROM produtos WHERE codigo = ?");
            $stmtDel->execute([$codLocal]);
            $totalRemovidos++;
        }
    }
}

$elapsed = round(microtime(true) - $startedAt, 2);
$output = [
    'ok' => true,
    'mensagem' => "Cron Uniplus concluído em {$elapsed}s: {$totalNovos} novos, {$totalAtualizados} atualizados, {$totalRemovidos} removidos.",
    'total_lidos' => $totalLidos,
    'novos' => $totalNovos,
    'atualizados' => $totalAtualizados,
    'removidos' => $totalRemovidos,
    'saldos_lidos' => $totalSaldos,
    'duracao_segundos' => $elapsed,
    'executado_em' => date('c')
];

echo json_encode($output, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . ($isCli ? PHP_EOL : '');
