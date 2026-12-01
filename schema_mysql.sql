-- ========================================================
-- Schema do Banco de Dados MySQL / MariaDB · TudoParts & Cia
-- Versão Nativa para Hospedagem Compartilhada Locaweb
-- Compatível com phpMyAdmin e MySQL 5.7 / 8.0+
-- ========================================================

SET FOREIGN_KEY_CHECKS = 0;
SET NAMES utf8mb4;

-- ========================================================
-- 1. TABELA DE PRODUTOS / PEÇAS
-- ========================================================
CREATE TABLE IF NOT EXISTS produtos (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  codigo VARCHAR(50) NOT NULL UNIQUE,
  part_number VARCHAR(100) NULL,
  nome VARCHAR(255) NOT NULL,
  grupo VARCHAR(100) NOT NULL,
  unidade_medida VARCHAR(20) NOT NULL DEFAULT 'UN',
  preco DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  estoque INT NOT NULL DEFAULT 0,
  fotos LONGTEXT NULL,
  imagem_url TEXT NULL,
  tags LONGTEXT NULL,
  altura_cm DECIMAL(8, 2) DEFAULT 0,
  largura_cm DECIMAL(8, 2) DEFAULT 0,
  comprimento_cm DECIMAL(8, 2) DEFAULT 0,
  peso_kg DECIMAL(8, 2) DEFAULT 0,
  ean VARCHAR(50) NULL,
  maquinas LONGTEXT NULL,
  fabricante VARCHAR(100) NULL,
  observacao_catalogo TEXT NULL,
  ativo TINYINT(1) DEFAULT 1,
  mais_vendido TINYINT(1) DEFAULT 0,
  criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_prod_codigo (codigo),
  INDEX idx_prod_part_number (part_number),
  INDEX idx_prod_grupo (grupo),
  INDEX idx_prod_fabricante (fabricante),
  INDEX idx_prod_ativo (ativo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================================
-- 2. TABELA DE LEADS
-- ========================================================
CREATE TABLE IF NOT EXISTS leads (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  telefone VARCHAR(50) NOT NULL,
  tipo_pessoa VARCHAR(10) DEFAULT 'PJ',
  documento VARCHAR(30) NULL,
  razao_social VARCHAR(255) NULL,
  cidade VARCHAR(100) NULL,
  uf VARCHAR(2) NULL,
  origem_produto VARCHAR(255) NULL,
  status VARCHAR(50) DEFAULT 'Novo',
  notas TEXT NULL,
  criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_leads_status (status),
  INDEX idx_leads_email (email),
  INDEX idx_leads_documento (documento),
  INDEX idx_leads_criado_em (criado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================================
-- 3. TABELA DE CLIENTES
-- ========================================================
CREATE TABLE IF NOT EXISTS clientes (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  tipo_pessoa VARCHAR(10) DEFAULT 'PJ',
  nome VARCHAR(255) NOT NULL,
  razao_social VARCHAR(255) NULL,
  nome_fantasia VARCHAR(255) NULL,
  documento VARCHAR(30) NOT NULL UNIQUE,
  inscricao_estadual VARCHAR(50) NULL,
  email VARCHAR(255) NOT NULL,
  senha VARCHAR(255) DEFAULT '123456',
  telefone VARCHAR(50) NOT NULL,
  whatsapp VARCHAR(50) NULL,
  cep VARCHAR(10) NULL,
  endereco VARCHAR(255) NULL,
  numero VARCHAR(50) NULL,
  complemento VARCHAR(100) NULL,
  bairro VARCHAR(100) NULL,
  cidade VARCHAR(100) NULL,
  uf VARCHAR(2) NULL,
  segmento VARCHAR(100) NULL,
  maquinas_frota LONGTEXT NULL,
  observacoes TEXT NULL,
  total_pedidos INT DEFAULT 0,
  total_gasto DECIMAL(12, 2) DEFAULT 0.00,
  ultimo_pedido_em DATETIME NULL,
  ativo TINYINT(1) DEFAULT 1,
  criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_cli_doc (documento),
  INDEX idx_cli_email (email),
  INDEX idx_cli_cidade (cidade),
  INDEX idx_cli_segmento (segmento)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================================
-- 4. TABELA DE PEDIDOS
-- ========================================================
CREATE TABLE IF NOT EXISTS pedidos (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  dav VARCHAR(50) NOT NULL UNIQUE,
  origem_canal VARCHAR(50) DEFAULT 'ECOMMERCE',
  status VARCHAR(50) DEFAULT 'feito',
  status_rotulo VARCHAR(50) DEFAULT 'Feito',
  vendedor VARCHAR(100) NULL,
  cliente LONGTEXT NOT NULL,
  frete LONGTEXT NOT NULL,
  entrega LONGTEXT NULL,
  pagamento LONGTEXT NULL,
  itens LONGTEXT NOT NULL,
  total DECIMAL(12, 2) NOT NULL,
  qtd_itens INT NOT NULL,
  observacao_nf TEXT NULL,
  nf LONGTEXT NULL,
  rastreio LONGTEXT NULL,
  cancelamento LONGTEXT NULL,
  etapas LONGTEXT NOT NULL,
  criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_ped_dav (dav),
  INDEX idx_ped_status (status),
  INDEX idx_ped_origem (origem_canal),
  INDEX idx_ped_criado_em (criado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================================
-- 5. TABELA DE USUÁRIOS (ADMIN & VENDEDORES)
-- ========================================================
CREATE TABLE IF NOT EXISTS usuarios (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  senha VARCHAR(255) NOT NULL,
  cargo VARCHAR(50) NOT NULL DEFAULT 'vendedor',
  avatar_url TEXT NULL,
  telefone VARCHAR(50) NULL,
  cpf VARCHAR(20) NULL,
  departamento VARCHAR(100) DEFAULT 'Diretoria & Operações',
  cep VARCHAR(10) NULL,
  endereco VARCHAR(255) NULL,
  numero VARCHAR(50) NULL,
  complemento VARCHAR(100) NULL,
  bairro VARCHAR(100) NULL,
  cidade VARCHAR(100) NULL,
  uf VARCHAR(2) NULL,
  bio TEXT NULL,
  notificacoes_email TINYINT(1) DEFAULT 1,
  notificacoes_pedidos TINYINT(1) DEFAULT 1,
  notificacoes_leads TINYINT(1) DEFAULT 1,
  ativo TINYINT(1) DEFAULT 1,
  criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_usr_email (email),
  INDEX idx_usr_cargo (cargo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================================
-- 6. TABELA DE NOTIFICAÇÕES
-- ========================================================
CREATE TABLE IF NOT EXISTS notificacoes (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  titulo VARCHAR(255) NOT NULL,
  mensagem TEXT NOT NULL,
  tipo VARCHAR(50) DEFAULT 'sistema',
  link VARCHAR(255) NULL,
  criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
  lida_em DATETIME NULL,
  INDEX idx_notif_criado_em (criado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================================
-- 7. TABELA DE CONFIGURAÇÕES
-- ========================================================
CREATE TABLE IF NOT EXISTS config (
  id VARCHAR(50) NOT NULL PRIMARY KEY DEFAULT 'config_principal',
  dados LONGTEXT NOT NULL,
  atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================================
-- DADOS INICIAIS (SEEDS)
-- ========================================================

-- Usuários Operadores
INSERT INTO usuarios (id, nome, email, senha, cargo, avatar_url, departamento)
VALUES 
  ('usr_admin', 'Administrador Geral', 'admin@tudopartsecia.com.br', 'admin', 'admin', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80', 'Diretoria & Operações'),
  ('usr_comercial', 'Roberto Consultor de Vendas', 'vendas@tudopartsecia.com.br', '123', 'vendedor', '', 'Comercial'),
  ('usr_estoque', 'Marcos Almoxarifado', 'estoque@tudopartsecia.com.br', '123', 'estoque', '', 'Almoxarifado')
ON DUPLICATE KEY UPDATE
  nome = VALUES(nome),
  email = VALUES(email),
  senha = VALUES(senha),
  cargo = VALUES(cargo);

-- Configuração Base
INSERT INTO config (id, dados) VALUES (
  'config_principal',
  '{\"nome_loja\": \"TudoParts - Peças & Componentes Industriais\", \"razao_social\": \"TUDO PARTS E CIA LTDA\", \"cnpj\": \"64.343.943/0001-08\", \"inscricao_estadual\": \"14.166.156-9\", \"bloquear_preco_sem_lead\": true, \"whatsapp_comercial\": \"5565999116149\", \"email_contato\": \"faturamento01@tudopartsecia.com.br\", \"email_fiscal\": \"fiscal@tudopartsecia.com.br\", \"telefone_fixo\": \"(65) 9911-6149 / (65) 99607-9865\", \"endereco_retirada\": \"Av. Couto Magalhães, 2785, Centro Norte, Várzea Grande - MT, CEP 78110-400\", \"cep_origem\": \"78110-400\", \"tags_disponiveis\": [\"SDLG\", \"Pá Carregadeira\", \"Linha Pesada\", \"Motor Weichai\", \"Transmissão\", \"Sistema Hidráulico\", \"Filtro\", \"Sistema de Freio\", \"Original\", \"Pronta-Entrega MT\", \"Peça de Desgaste\"]}'
) ON DUPLICATE KEY UPDATE dados = VALUES(dados);

-- Catálogo de Produtos: alimentado exclusivamente via sincronização oficial do ERP Uniplus
-- (Admin -> Configurações -> ERP Uniplus -> Sincronizar Produtos & Estoque, ou via api/cron_uniplus.php)

SET FOREIGN_KEY_CHECKS = 1;
