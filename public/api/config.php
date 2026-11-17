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
define('DB_HOST', 'localhost');

// Porta padrão do MySQL
define('DB_PORT', '3306');

// Nome do banco de dados criado na Locaweb
define('DB_NAME', '');

// Usuário do banco de dados
define('DB_USER', '');

// Senha do banco de dados
define('DB_PASS', '');

// Charset recomendado
define('DB_CHARSET', 'utf8mb4');
