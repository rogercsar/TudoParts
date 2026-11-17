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

-- Catálogo Oficial (40 Produtos TudoParts)
INSERT INTO produtos (id, codigo, part_number, nome, grupo, preco, estoque, fotos, imagem_url, maquinas, fabricante, observacao_catalogo, mais_vendido) VALUES   ('1469', '1469', '4120001739016', 'PASTILHA DE FREIO CARREGADEIRAS', 'SISTEMA DE FREIOS', 29.45, 0, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1469/1469_1794628087_f66e9acd.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1469/1469_1794628087_f66e9acd.jpg', '["P\u00e1s Carregadeiras Chinesas Multimarcas"]', 'Pás Carregadeiras Chinesas Multimarcas', 'PASTILHA DE FREIO CARREGADEIRAS. Código original / OEM: 4120001739016. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 0),
  ('1487', '1487', '75700440', 'PISTAO PINCA DE FREIO CARREGADEIRA ZL25/XCMG', 'SISTEMA DE FREIOS', 27.85, 0, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1487/1487_1794628415_be66d500.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1487/1487_1794628415_be66d500.jpg', '["XCMG"]', 'XCMG', 'PISTAO PINCA DE FREIO CARREGADEIRA ZL25/XCMG. Código original / OEM: 75700440. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 0),
  ('1481', '1481', '4120001739051', 'PISTAO PINCA DE FREIO CARREGADEIRA SDLG936/938', 'SISTEMA DE FREIOS', 26.89, 528, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1481/1481.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1481/1481.jpg', '["SDLG"]', 'SDLG', 'PISTAO PINCA DE FREIO CARREGADEIRA SDLG936/938. Código original / OEM: 4120001739051. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('1074', '1074', '92X103', 'PASTILHA DE FREIO - EIXO ZL20', 'SISTEMA DE FREIOS', 21.35, 868, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1074/1074_1794619700_f7d0e612.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1074/1074_1794619700_f7d0e612.jpg', '["P\u00e1s Carregadeiras Chinesas Multimarcas"]', 'Pás Carregadeiras Chinesas Multimarcas', 'PASTILHA DE FREIO - EIXO ZL20. Código original / OEM: 92X103. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('1283', '1283', '01012006', 'ROLETE DO PINO ENGRENAGEM PLANETARIA CUBO BRT', 'EIXO & TRANSMISSAO', 2.27, 1019, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/1283_1794624186_e8d3e6f8.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/1283_1794624186_e8d3e6f8.jpg', '["BRT"]', 'BRT', 'ROLETE DO PINO ENGRENAGEM PLANETARIA CUBO BRT. Código original / OEM: 01012006. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('2377', '2377', '4120001739003', 'KIT VEDACAO PARA PINCA FREIO SDLG 936/938 COM TRAVA', 'SISTEMA DE FREIOS', 39.9, 5, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2377/2377_1794711211_05a09a62.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2377/2377_1794711211_05a09a62.jpg', '["SDLG"]', 'SDLG', 'KIT VEDACAO PARA PINCA FREIO SDLG 936/938 COM TRAVA. Código original / OEM: 4120001739003. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 0),
  ('1057', '1057', 'UC-206C', 'FILTRO COMBUSTIVEL PRIMARIO MOTOR WEICHAI DEUTZ', 'FILTROS DE AR', 52.81, 810, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1057/1057_1794619120_d2e23a87.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1057/1057_1794619120_d2e23a87.jpg', '["WEICHAI DEUTZ"]', 'WEICHAI DEUTZ', 'FILTRO COMBUSTIVEL PRIMARIO MOTOR WEICHAI DEUTZ. Código original / OEM: UC-206C. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('1474', '1474', '4110000375003', 'PASTILHA DE FREIO CARREGADEIRAS ATE 2T', 'SISTEMA DE FREIOS', 23.9, 499, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1474/1474.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1474/1474.jpg', '["P\u00e1s Carregadeiras Chinesas Multimarcas"]', 'Pás Carregadeiras Chinesas Multimarcas', 'PASTILHA DE FREIO CARREGADEIRAS ATE 2T. Código original / OEM: 4110000375003. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('2097', '2097', '612600111743', 'FILTRO AR EXT/INT MOTOR WEICHAI DEUTZ', 'FILTROS DE AR', 159, 833, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2097/2097.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2097/2097.jpg', '["WEICHAI DEUTZ"]', 'WEICHAI DEUTZ', 'FILTRO AR EXT/INT MOTOR WEICHAI DEUTZ. Código original / OEM: 612600111743. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('2024', '2024', '2024', 'PISTAO PINCA DE FREIO EIXO ZL20 CARREGADEIRA BRT15/20', 'SISTEMA DE FREIOS', 25, 922, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2024/2024.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2024/2024.jpg', '["BRT"]', 'BRT', 'PISTAO PINCA DE FREIO EIXO ZL20 CARREGADEIRA BRT15/20. Código original / OEM: 2024. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('1053', '1053', 'JX0818', 'FILTRO LUBRIFICANTE MOTOR WEICHAI DEUTZ', 'SISTEMA DE LUBRIFICACAO', 46.33, 580, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1053/1053_1794619101_97589101.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1053/1053_1794619101_97589101.jpg', '["WEICHAI DEUTZ"]', 'WEICHAI DEUTZ', 'FILTRO LUBRIFICANTE MOTOR WEICHAI DEUTZ. Código original / OEM: JX0818. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('2179B', '2179B', '2179B', 'CILINDRO MESTRE CARREGADEIRAS BRT30/XCMG/SDLG', 'SISTEMA DE FREIOS', 389, 785, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2179B/2179B_1794588167_9a863c6e.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2179B/2179B_1794588167_9a863c6e.jpg', '["SDLG", "XCMG", "BRT"]', 'SDLG', 'CILINDRO MESTRE CARREGADEIRAS BRT30/XCMG/SDLG. Código original / OEM: 2179B. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('1769', '1769', 'JX1008YN', 'FILTRO LUBRIFICANTE MOTOR YUNNEI', 'SISTEMA DE LUBRIFICACAO', 48.25, 165, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1769/1769.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1769/1769.jpg', '["YUNNEI"]', 'YUNNEI', 'FILTRO LUBRIFICANTE MOTOR YUNNEI. Código original / OEM: JX1008YN. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('1485', '1485', '7200000176', 'ANEL GUARDA PO PINCA FREIO SDLG918', 'SISTEMA DE FREIOS', 4.81, 9035, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1485/1485_1794628411_c06e68fd.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1485/1485_1794628411_c06e68fd.jpg', '["SDLG"]', 'SDLG', 'ANEL GUARDA PO PINCA FREIO SDLG918. Código original / OEM: 7200000176. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('1002', '1002', '7200000184', 'ANEL DE VEDAÇÃO PISTAO PINCA FREIO SDLG918', 'SISTEMA DE FREIOS', 6.16, 241, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1002/1002.Imagens.132343.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1002/1002.Imagens.132343.jpg', '["SDLG"]', 'SDLG', 'ANEL DE VEDAÇÃO PISTAO PINCA FREIO SDLG918. Código original / OEM: 7200000184. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('1489', '1489', '75700438', 'ANEL GUARDA PO PINCA FREIO CARREGADEIRA BRT25/30/XCMG', 'SISTEMA DE FREIOS', 5.67, 0, '[]', '', '["XCMG", "BRT"]', 'XCMG', 'ANEL GUARDA PO PINCA FREIO CARREGADEIRA BRT25/30/XCMG. Código original / OEM: 75700438. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 0),
  ('1056A', '1056A', '1056A', 'FILTRO COMBUSTIVEL CARREGADEIRAS BRT15/20/23', 'FILTROS DE AR', 63.83, 3, '[]', '', '["BRT"]', 'BRT', 'FILTRO COMBUSTIVEL CARREGADEIRAS BRT15/20/23. Código original / OEM: 1056A. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 0),
  ('2720', '2720', '2720', 'KIT VEDACAO PARA PINCA FREIO PARA CARREGADEIRAS BRT15 BRT20', 'SISTEMA DE FREIOS', 26.95, 701, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2720/2720.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2720/2720.jpg', '["BRT"]', 'BRT', 'KIT VEDACAO PARA PINCA FREIO PARA CARREGADEIRAS BRT15 BRT20. Código original / OEM: 2720. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('2221', '2221', '2221', 'CONDICIONADOR DE METAIS BRT 200ML', 'FLUIDOS & QUIMICOS', 99.5, 81, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2221/2221_1794708202_a6e2e7e1.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2221/2221_1794708202_a6e2e7e1.jpg', '["BRT"]', 'BRT', 'CONDICIONADOR DE METAIS BRT 200ML. Código original / OEM: 2221. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 0),
  ('2956', '2956', '2956', 'ADITIVO ESTABILIZADOR DIESEL', 'FLUIDOS & QUIMICOS', 79.92, 107, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2956/2956.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2956/2956.jpg', '["P\u00e1s Carregadeiras Chinesas Multimarcas"]', 'Pás Carregadeiras Chinesas Multimarcas', 'ADITIVO ESTABILIZADOR DIESEL. Código original / OEM: 2956. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('2204', '2204', '612600081294', 'FILTRO SEPARADOR COM COPO COMBUSTIVEL WEICHAI WP6EL', 'FILTROS DE AR', 94.25, 250, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2204/2204_1794707619_fce42651.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2204/2204_1794707619_fce42651.jpg', '["WEICHAI DEUTZ"]', 'WEICHAI DEUTZ', 'FILTRO SEPARADOR COM COPO COMBUSTIVEL WEICHAI WP6EL. Código original / OEM: 612600081294. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('1480', '1480', '4120001827008', 'PISTAO PINCA DE FREIO CARREGADEIRA SDLG/XCMG', 'SISTEMA DE FREIOS', 26.9, 304, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1480/1480_1794628387_e5717f65.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1480/1480_1794628387_e5717f65.jpg', '["SDLG", "XCMG"]', 'SDLG', 'PISTAO PINCA DE FREIO CARREGADEIRA SDLG/XCMG. Código original / OEM: 4120001827008. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('1420', '1420', 'KL315S-TBI-GBO023', 'FILTRO TELA DA TRANSMISSAO KINGLITER BRT', 'TRANSMISSAO & CONVERSOR', 91.72, 183, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1420/1420_1794626912_666b06e4.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1420/1420_1794626912_666b06e4.jpg', '["BRT"]', 'BRT', 'FILTRO TELA DA TRANSMISSAO KINGLITER BRT. Código original / OEM: KL315S-TBI-GBO023. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('1059', '1059', '13067054', 'FILTRO SEPARADOR COMBUSTIVEL MOTOR TD226/WP6', 'FILTROS DE AR', 43.09, 292, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1059/1059_1794619129_c3d4d1d0.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1059/1059_1794619129_c3d4d1d0.jpg', '["WEICHAI DEUTZ"]', 'WEICHAI DEUTZ', 'FILTRO SEPARADOR COMBUSTIVEL MOTOR TD226/WP6. Código original / OEM: 13067054. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('1863', '1863', '800060021', 'FILTRO RESPIRO DA TRANSMISSAO DA BRT15/20/23/25', 'TRANSMISSAO & CONVERSOR', 43.09, 187, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1863/1863_1794642512_83bb1191.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1863/1863_1794642512_83bb1191.jpg', '["BRT"]', 'BRT', 'FILTRO RESPIRO DA TRANSMISSAO DA BRT15/20/23/25. Código original / OEM: 800060021. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('2719', '2719', '2719', 'KIT VEDACAO PARA PINCA FREIO PARA CARREGADEIRAS XGMA/LIUGONG', 'SISTEMA DE FREIOS', 18.9, 521, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2719/2719.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2719/2719.jpg', '["LIUGONG", "XGMA"]', 'LIUGONG', 'KIT VEDACAO PARA PINCA FREIO PARA CARREGADEIRAS XGMA/LIUGONG. Código original / OEM: 2719. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('1056', '1056', 'CX0708', 'FILTRO COMBUSTIVEL CARREGADEIRAS BRT15/20/23', 'FILTROS DE AR', 38.82, 993, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1056/1056.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1056/1056.jpg', '["BRT"]', 'BRT', 'FILTRO COMBUSTIVEL CARREGADEIRAS BRT15/20/23. Código original / OEM: CX0708. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('1769A', '1769A', '1769A', 'FILTRO LUBRIFICANTE MOTOR YUNNEI', 'SISTEMA DE LUBRIFICACAO', 118.69, 2, '[]', '', '["YUNNEI"]', 'YUNNEI', 'FILTRO LUBRIFICANTE MOTOR YUNNEI. Código original / OEM: 1769A. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 0),
  ('2336', '2336', '12164698', 'TRAVA DE VALVULA MOTOR TD226/WP6', 'MOTOR & COMPONENTES', 6.42, 1528, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/2336_1788541311_555f1d51.png"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/2336_1788541311_555f1d51.png', '["WEICHAI DEUTZ"]', 'WEICHAI DEUTZ', 'TRAVA DE VALVULA MOTOR TD226/WP6. Código original / OEM: 12164698. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('2095A', '2095A', '2095A', 'FILTRO AR EXTERNO MOTOR YUNNEI', 'FILTROS DE AR', 160, 3, '[]', '', '["YUNNEI"]', 'YUNNEI', 'FILTRO AR EXTERNO MOTOR YUNNEI. Código original / OEM: 2095A. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 0),
  ('1292', '1292', '01030033/01031008', 'PARAFUSO COM PORCA PRISIONEIRO DO CUBO DE RODA', 'EIXO & TRANSMISSAO', 37.69, 224, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/1292_1794624217_9589ab84.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/1292_1794624217_9589ab84.jpg', '["P\u00e1s Carregadeiras Chinesas Multimarcas"]', 'Pás Carregadeiras Chinesas Multimarcas', 'PARAFUSO COM PORCA PRISIONEIRO DO CUBO DE RODA. Código original / OEM: 01030033/01031008. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('1854A', '1854A', '1854A', 'PARAFUSO DA LAMINA DAS CARREGADEIRAS BRT20/23/25', 'EIXO & TRANSMISSAO', 26.89, 433, '[]', '', '["BRT"]', 'BRT', 'PARAFUSO DA LAMINA DAS CARREGADEIRAS BRT20/23/25. Código original / OEM: 1854A. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('2148', '2148', '2148', 'FILTRO DE TRANSMISSAO BLINDADO PARA CARREGADEIRAS', 'FILTROS DE AR', 318.6, 573, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2148/2148_1794706996_9fc9dcaf.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2148/2148_1794706996_9fc9dcaf.jpg', '["P\u00e1s Carregadeiras Chinesas Multimarcas"]', 'Pás Carregadeiras Chinesas Multimarcas', 'FILTRO DE TRANSMISSAO BLINDADO PARA CARREGADEIRAS. Código original / OEM: 2148. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('2035', '2035', '4120000452', 'TAMPA DO TANQUE COM FILTRO TELA PARA CARREGADEIRA', 'FILTROS DE AR', 91.69, 95, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2035/2035_1794704912_10705a77.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2035/2035_1794704912_10705a77.jpg', '["P\u00e1s Carregadeiras Chinesas Multimarcas"]', 'Pás Carregadeiras Chinesas Multimarcas', 'TAMPA DO TANQUE COM FILTRO TELA PARA CARREGADEIRA. Código original / OEM: 4120000452. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 0),
  ('1764', '1764', 'FF5327', 'FILTRO DE COMBUSTIVEL PRIMARIO', 'FILTROS DE AR', 45.04, 0, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1764/1764_1794634087_cdc5f9eb.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1764/1764_1794634087_cdc5f9eb.jpg', '["P\u00e1s Carregadeiras Chinesas Multimarcas"]', 'Pás Carregadeiras Chinesas Multimarcas', 'FILTRO DE COMBUSTIVEL PRIMARIO. Código original / OEM: FF5327. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 0),
  ('1054', '1054', '1000447498', 'FILTRO COMBUSTIVEL WP6EL', 'SISTEMA DE COMBUSTIVEL', 84.25, 50, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1054/1054_1794619106_016f48f4.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1054/1054_1794619106_016f48f4.jpg', '["WEICHAI DEUTZ"]', 'WEICHAI DEUTZ', 'FILTRO COMBUSTIVEL WP6EL. Código original / OEM: 1000447498. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 0),
  ('1543', '1543', '12159194', 'VARETA DE VALVULA MOTOR WEICHAI DEUTZ WP6', 'MOTOR & COMPONENTES', 20.41, 150, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1543/1543_1794629611_f8342aaf.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1543/1543_1794629611_f8342aaf.jpg', '["WEICHAI DEUTZ"]', 'WEICHAI DEUTZ', 'VARETA DE VALVULA MOTOR WEICHAI DEUTZ WP6. Código original / OEM: 12159194. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1),
  ('2592', '2592', '860162259', 'FILTRO AR CONDICIONADO EXTERNO CABINE XCMG/LIUGONG', 'FILTROS DE AR', 38.9, 0, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2592/2592.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2592/2592.jpg', '["XCMG", "LIUGONG", "XGMA"]', 'XCMG', 'FILTRO AR CONDICIONADO EXTERNO CABINE XCMG/LIUGONG. Código original / OEM: 860162259. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 0),
  ('2187A', '2187A', '2187A', 'PORCA PARAFUSO DENTE CARREGADEIRAS BRT20/23/25/30 E LAMINA BRT30', 'EIXO & TRANSMISSAO', 4.99, 61, '[]', '', '["BRT"]', 'BRT', 'PORCA PARAFUSO DENTE CARREGADEIRAS BRT20/23/25/30 E LAMINA BRT30. Código original / OEM: 2187A. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 0),
  ('1980', '1980', '13023391', 'VEDADOR DE VALVULA MOTOR WEICHAI DEUTZ TD226/WP6', 'MOTOR & COMPONENTES', 7.75, 516, '["https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1980/1980_1794644327_24182310.jpg"]', 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1980/1980_1794644327_24182310.jpg', '["WEICHAI DEUTZ"]', 'WEICHAI DEUTZ', 'VEDADOR DE VALVULA MOTOR WEICHAI DEUTZ TD226/WP6. Código original / OEM: 13023391. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', 1)
ON DUPLICATE KEY UPDATE
  part_number = VALUES(part_number),
  nome = VALUES(nome),
  grupo = VALUES(grupo),
  preco = VALUES(preco),
  estoque = VALUES(estoque),
  fotos = VALUES(fotos),
  imagem_url = VALUES(imagem_url),
  maquinas = VALUES(maquinas),
  fabricante = VALUES(fabricante),
  observacao_catalogo = VALUES(observacao_catalogo),
  mais_vendido = VALUES(mais_vendido);

SET FOREIGN_KEY_CHECKS = 1;
