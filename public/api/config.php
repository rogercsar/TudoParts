<?php
/**
 * TudoParts & Cia · Configuração de Conexão com o Banco de Dados MySQL na Locaweb
 *
 * Como configurar:
 * 1. Acesse o Painel da Locaweb -> Hospedagem de Sites -> Banco de Dados (MySQL)
 * 2. Crie um novo banco de dados (ex: tudoparts)
 * 3. Copie o Servidor/Host (ex: mysql.tudopartsecia.com.br ou tudoparts.mysql.dbaas.com.br),
 *    o Nome do Banco, o Usuário e a Senha que você definiu.
 * 4. Preencha as constantes abaixo:
 */

// Host do servidor MySQL fornecido pela Locaweb (geralmente mysql.seudominio.com.br ou *.mysql.dbaas.com.br)
define('DB_HOST', 'tudopartsecia.mysql.dbaas.com.br');

// Porta padrão do MySQL
define('DB_PORT', '3306');

// Nome do banco de dados criado na Locaweb
define('DB_NAME', 'tudopartsecia');

// Usuário do banco de dados
define('DB_USER', 'tudopartsecia');

// Senha do banco de dados
define('DB_PASS', 'Imigrantes20@2');

// Charset recomendado
define('DB_CHARSET', 'utf8mb4');

// ----------------------------------------------------
// Integração Oficial Carvalima Transportes (Webservice SSW)
// ----------------------------------------------------
define('CARVALIMA_DOMINIO', 'OTC');
define('CARVALIMA_LOGIN', 'temtudo');
define('CARVALIMA_SENHA', '158');
define('CARVALIMA_COD_TABELA', '001');
define('CARVALIMA_TIPO_TABELA', 'Percentual');
define('CARVALIMA_CNPJ_PAGADOR', '64343943000108'); // CNPJ Oficial TudoParts
define('CARVALIMA_CEP_ORIGEM', '78132500');         // Sede Várzea Grande - MT

// ----------------------------------------------------
// Integração Oficial ERP Uniplus (API REST OAuth2 · Web / Yoda)
// (Também pode ser configurado diretamente no Painel Admin -> Configurações -> ERP Uniplus)
// ----------------------------------------------------
define('UNIPLUS_ENDPOINT', 'https://sophos-04.webuniplus.com'); // Ex: https://sophos-04.webuniplus.com ou https://localhost:8443
define('UNIPLUS_AUTH_CODE', '');   // Código de Autorização Base64 (Uniplus Web -> Ferramentas -> Configuração da API)
define('UNIPLUS_CONTA', '');       // Opcional: client_id (Conta) caso não informe o código Base64 pronto
define('UNIPLUS_CHAVE_ACESSO', '');// Opcional: client_secret (Chave de acesso)
define('UNIPLUS_FILIAL_ID', '1');  // Código numérico da Filial no Uniplus
define('UNIPLUS_CRON_TOKEN', 'tp_uniplus_sync_2026'); // Token de segurança para rodar api/cron_uniplus.php via URL agendada




