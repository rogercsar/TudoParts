-- ========================================================
-- Schema do Banco de Dados PostgreSQL / Supabase · TudoParts & Cia
-- Versão Oficial Atualizada: Compatível com todos os módulos da plataforma
-- Módulos: Catálogo (40 Produtos), Leads, Clientes, Pedidos & Despacho,
--          Operadores & Perfis, Notificações e Configurações & APIs.
-- ========================================================

-- Extensões úteis do PostgreSQL
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";


-- ========================================================
-- 1. TABELA DE PRODUTOS / PEÇAS (Módulo Catálogo & Estoque)
-- ========================================================
CREATE TABLE IF NOT EXISTS produtos (
  id VARCHAR(50) PRIMARY KEY,
  codigo VARCHAR(50) UNIQUE NOT NULL,
  part_number VARCHAR(100),
  nome VARCHAR(255) NOT NULL,
  grupo VARCHAR(100) NOT NULL,
  preco NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  estoque INTEGER NOT NULL DEFAULT 0,
  fotos TEXT[] DEFAULT ARRAY[]::TEXT[],
  imagem_url TEXT,
  tags TEXT[] DEFAULT ARRAY[]::TEXT[],
  altura_cm NUMERIC(8, 2) DEFAULT 0,
  largura_cm NUMERIC(8, 2) DEFAULT 0,
  comprimento_cm NUMERIC(8, 2) DEFAULT 0,
  peso_kg NUMERIC(8, 2) DEFAULT 0,
  ean VARCHAR(50),
  maquinas TEXT[] DEFAULT ARRAY[]::TEXT[],
  fabricante VARCHAR(100),
  observacao_catalogo TEXT,
  ativo BOOLEAN DEFAULT TRUE,
  mais_vendido BOOLEAN DEFAULT FALSE,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Migrações seguras de colunas para produtos
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS part_number VARCHAR(100);
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS fotos TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS imagem_url TEXT;
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS altura_cm NUMERIC(8, 2) DEFAULT 0;
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS largura_cm NUMERIC(8, 2) DEFAULT 0;
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS comprimento_cm NUMERIC(8, 2) DEFAULT 0;
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS peso_kg NUMERIC(8, 2) DEFAULT 0;
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS ean VARCHAR(50);
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS maquinas TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS fabricante VARCHAR(100);
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS observacao_catalogo TEXT;
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS ativo BOOLEAN DEFAULT TRUE;
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS mais_vendido BOOLEAN DEFAULT FALSE;
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;


-- ========================================================
-- 2. TABELA DE LEADS (Módulo Pré-Cadastros de Clientes)
-- ========================================================
CREATE TABLE IF NOT EXISTS leads (
  id VARCHAR(50) PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  telefone VARCHAR(50) NOT NULL,
  tipo_pessoa VARCHAR(10) DEFAULT 'PJ', -- 'PF' ou 'PJ'
  documento VARCHAR(30), -- CPF ou CNPJ
  razao_social VARCHAR(255),
  cidade VARCHAR(100),
  uf VARCHAR(2),
  origem_produto VARCHAR(255),
  status VARCHAR(50) DEFAULT 'Novo', -- 'Novo', 'Em Contato', 'Proposta Enviada', 'Convertido', 'Perdido'
  notas TEXT,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Migrações seguras de colunas para leads
ALTER TABLE leads ADD COLUMN IF NOT EXISTS tipo_pessoa VARCHAR(10) DEFAULT 'PJ';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS documento VARCHAR(30);
ALTER TABLE leads ADD COLUMN IF NOT EXISTS razao_social VARCHAR(255);
ALTER TABLE leads ADD COLUMN IF NOT EXISTS cidade VARCHAR(100);
ALTER TABLE leads ADD COLUMN IF NOT EXISTS uf VARCHAR(2);
ALTER TABLE leads ADD COLUMN IF NOT EXISTS origem_produto VARCHAR(255);
ALTER TABLE leads ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Novo';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS notas TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;


-- ========================================================
-- 3. TABELA DE CLIENTES (Módulo Clientes do E-commerce & Login)
-- ========================================================
CREATE TABLE IF NOT EXISTS clientes (
  id VARCHAR(50) PRIMARY KEY,
  tipo_pessoa VARCHAR(10) DEFAULT 'PJ', -- 'PF' ou 'PJ'
  nome VARCHAR(255) NOT NULL,
  razao_social VARCHAR(255),
  nome_fantasia VARCHAR(255),
  documento VARCHAR(30) UNIQUE NOT NULL, -- CPF ou CNPJ
  inscricao_estadual VARCHAR(50),
  email VARCHAR(255) NOT NULL,
  senha VARCHAR(255) DEFAULT '123456',
  telefone VARCHAR(50) NOT NULL,
  whatsapp VARCHAR(50),
  cep VARCHAR(10),
  endereco VARCHAR(255),
  numero VARCHAR(50),
  complemento VARCHAR(100),
  bairro VARCHAR(100),
  cidade VARCHAR(100),
  uf VARCHAR(2),
  segmento VARCHAR(100), -- Agronegócio, Terraplanagem, Construção, Oficina, etc.
  maquinas_frota TEXT[] DEFAULT ARRAY[]::TEXT[],
  observacoes TEXT,
  total_pedidos INTEGER DEFAULT 0,
  total_gasto NUMERIC(12, 2) DEFAULT 0.00,
  ultimo_pedido_em TIMESTAMP WITH TIME ZONE,
  ativo BOOLEAN DEFAULT TRUE,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Migrações seguras de colunas para clientes
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS tipo_pessoa VARCHAR(10) DEFAULT 'PJ';
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS razao_social VARCHAR(255);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS nome_fantasia VARCHAR(255);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS inscricao_estadual VARCHAR(50);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS senha VARCHAR(255) DEFAULT '123456';
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS whatsapp VARCHAR(50);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS cep VARCHAR(10);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS endereco VARCHAR(255);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS numero VARCHAR(50);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS complemento VARCHAR(100);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS bairro VARCHAR(100);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS cidade VARCHAR(100);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS uf VARCHAR(2);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS segmento VARCHAR(100);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS maquinas_frota TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS observacoes TEXT;
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS total_pedidos INTEGER DEFAULT 0;
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS total_gasto NUMERIC(12, 2) DEFAULT 0.00;
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS ultimo_pedido_em TIMESTAMP WITH TIME ZONE;
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS ativo BOOLEAN DEFAULT TRUE;
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;


-- ========================================================
-- 4. TABELA DE PEDIDOS (Módulo Pedidos, Despacho & Vendas)
-- ========================================================
CREATE TABLE IF NOT EXISTS pedidos (
  id VARCHAR(50) PRIMARY KEY,
  dav VARCHAR(50) UNIQUE NOT NULL,
  origem_canal VARCHAR(50) DEFAULT 'ECOMMERCE', -- 'ECOMMERCE', 'MANUAL_COMBINADO', 'BALCAO', 'TELEVENDAS'
  status VARCHAR(50) DEFAULT 'feito', -- 'feito', 'confirmado', 'em_separacao', 'separado', 'faturado', 'em_transporte', 'entregue', 'cancelado'
  status_rotulo VARCHAR(50) DEFAULT 'Feito',
  vendedor VARCHAR(100),
  cliente JSONB NOT NULL,
  frete JSONB NOT NULL,
  entrega JSONB,
  pagamento JSONB,
  itens JSONB NOT NULL,
  total NUMERIC(12, 2) NOT NULL,
  qtd_itens INTEGER NOT NULL,
  observacao_nf TEXT,
  nf JSONB,
  rastreio JSONB,
  cancelamento JSONB,
  etapas JSONB NOT NULL,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Migrações seguras de colunas para pedidos
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS origem_canal VARCHAR(50) DEFAULT 'ECOMMERCE';
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS pagamento JSONB;
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS entrega JSONB;
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS nf JSONB;
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS rastreio JSONB;
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS cancelamento JSONB;
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS observacao_nf TEXT;
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;


-- ========================================================
-- 5. TABELA DE USUÁRIOS DO SISTEMA (Módulo Operadores & Admin)
-- ========================================================
CREATE TABLE IF NOT EXISTS usuarios (
  id VARCHAR(50) PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  senha VARCHAR(255) NOT NULL,
  cargo VARCHAR(50) NOT NULL DEFAULT 'vendedor', -- 'admin', 'vendedor', 'estoque'
  avatar_url TEXT,
  telefone VARCHAR(50),
  cpf VARCHAR(20),
  departamento VARCHAR(100) DEFAULT 'Diretoria & Operações',
  cep VARCHAR(10),
  endereco VARCHAR(255),
  numero VARCHAR(50),
  complemento VARCHAR(100),
  bairro VARCHAR(100),
  cidade VARCHAR(100),
  uf VARCHAR(2),
  bio TEXT,
  notificacoes_email BOOLEAN DEFAULT TRUE,
  notificacoes_pedidos BOOLEAN DEFAULT TRUE,
  notificacoes_leads BOOLEAN DEFAULT TRUE,
  ativo BOOLEAN DEFAULT TRUE,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Migrações seguras de colunas para usuarios
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS telefone VARCHAR(50);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS cpf VARCHAR(20);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS departamento VARCHAR(100) DEFAULT 'Diretoria & Operações';
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS cep VARCHAR(10);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS endereco VARCHAR(255);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS numero VARCHAR(50);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS complemento VARCHAR(100);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS bairro VARCHAR(100);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS cidade VARCHAR(100);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS uf VARCHAR(2);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS notificacoes_email BOOLEAN DEFAULT TRUE;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS notificacoes_pedidos BOOLEAN DEFAULT TRUE;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS notificacoes_leads BOOLEAN DEFAULT TRUE;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS ativo BOOLEAN DEFAULT TRUE;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;


-- ========================================================
-- 6. TABELA DE NOTIFICAÇÕES (Módulo Avisos & Alertas)
-- ========================================================
CREATE TABLE IF NOT EXISTS notificacoes (
  id VARCHAR(50) PRIMARY KEY,
  titulo VARCHAR(255) NOT NULL,
  mensagem TEXT NOT NULL,
  tipo VARCHAR(50) DEFAULT 'sistema', -- 'pedido', 'lead', 'estoque', 'sistema'
  link VARCHAR(255),
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  lida_em TIMESTAMP WITH TIME ZONE
);


-- ========================================================
-- 7. TABELA DE CONFIGURAÇÕES & APIS (Módulo Configurações & Tags)
-- ========================================================
CREATE TABLE IF NOT EXISTS config (
  id VARCHAR(50) PRIMARY KEY DEFAULT 'config_principal',
  dados JSONB NOT NULL,
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);


-- ========================================================
-- 8. ÍNDICES DE PERFORMANCE E BUSCA RÁPIDA
-- ========================================================
CREATE INDEX IF NOT EXISTS idx_produtos_codigo ON produtos(codigo);
CREATE INDEX IF NOT EXISTS idx_produtos_part_number ON produtos(part_number);
CREATE INDEX IF NOT EXISTS idx_produtos_grupo ON produtos(grupo);
CREATE INDEX IF NOT EXISTS idx_produtos_fabricante ON produtos(fabricante);
CREATE INDEX IF NOT EXISTS idx_produtos_ativo ON produtos(ativo);
CREATE INDEX IF NOT EXISTS idx_produtos_tags ON produtos USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_produtos_maquinas ON produtos USING GIN(maquinas);

CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email);
CREATE INDEX IF NOT EXISTS idx_leads_documento ON leads(documento);
CREATE INDEX IF NOT EXISTS idx_leads_criado_em ON leads(criado_em DESC);

CREATE INDEX IF NOT EXISTS idx_clientes_documento ON clientes(documento);
CREATE INDEX IF NOT EXISTS idx_clientes_email ON clientes(email);
CREATE INDEX IF NOT EXISTS idx_clientes_cidade ON clientes(cidade);
CREATE INDEX IF NOT EXISTS idx_clientes_segmento ON clientes(segmento);
CREATE INDEX IF NOT EXISTS idx_clientes_maquinas ON clientes USING GIN(maquinas_frota);
CREATE INDEX IF NOT EXISTS idx_clientes_criado_em ON clientes(criado_em DESC);

CREATE INDEX IF NOT EXISTS idx_pedidos_dav ON pedidos(dav);
CREATE INDEX IF NOT EXISTS idx_pedidos_status ON pedidos(status);
CREATE INDEX IF NOT EXISTS idx_pedidos_origem ON pedidos(origem_canal);
CREATE INDEX IF NOT EXISTS idx_pedidos_criado_em ON pedidos(criado_em DESC);

CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);
CREATE INDEX IF NOT EXISTS idx_usuarios_cargo ON usuarios(cargo);
CREATE INDEX IF NOT EXISTS idx_usuarios_ativo ON usuarios(ativo);

CREATE INDEX IF NOT EXISTS idx_notificacoes_lida ON notificacoes(lida_em);
CREATE INDEX IF NOT EXISTS idx_notificacoes_criado_em ON notificacoes(criado_em DESC);


-- ========================================================
-- 9. POLÍTICAS DE SEGURANÇA (Row Level Security - RLS) SUPABASE
-- ========================================================
ALTER TABLE produtos ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE notificacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE config ENABLE ROW LEVEL SECURITY;

-- Políticas de Produtos (Catálogo aberto)
DROP POLICY IF EXISTS "Produtos visíveis para todos" ON produtos;
CREATE POLICY "Produtos visíveis para todos" 
  ON produtos FOR SELECT 
  USING (true);

DROP POLICY IF EXISTS "Administradores podem gerenciar produtos" ON produtos;
CREATE POLICY "Administradores podem gerenciar produtos" 
  ON produtos FOR ALL 
  USING (true);

-- Políticas de Leads
DROP POLICY IF EXISTS "Permitir inserção de leads pelo e-commerce" ON leads;
CREATE POLICY "Permitir inserção de leads pelo e-commerce" 
  ON leads FOR INSERT 
  WITH CHECK (true);

DROP POLICY IF EXISTS "Acesso a leads para administração" ON leads;
CREATE POLICY "Acesso a leads para administração" 
  ON leads FOR ALL 
  USING (true);

-- Políticas de Clientes
DROP POLICY IF EXISTS "Clientes podem consultar e atualizar seus dados" ON clientes;
CREATE POLICY "Clientes podem consultar e atualizar seus dados" 
  ON clientes FOR ALL 
  USING (true);

-- Políticas de Pedidos
DROP POLICY IF EXISTS "Permitir criação de pedidos pelo checkout" ON pedidos;
CREATE POLICY "Permitir criação de pedidos pelo checkout" 
  ON pedidos FOR INSERT 
  WITH CHECK (true);

DROP POLICY IF EXISTS "Gestão de pedidos" ON pedidos;
CREATE POLICY "Gestão de pedidos" 
  ON pedidos FOR ALL 
  USING (true);

-- Políticas de Configuração
DROP POLICY IF EXISTS "Config visível publicamente" ON config;
CREATE POLICY "Config visível publicamente" 
  ON config FOR SELECT 
  USING (true);

DROP POLICY IF EXISTS "Config gerenciável por operadores" ON config;
CREATE POLICY "Config gerenciável por operadores" 
  ON config FOR ALL 
  USING (true);

-- Políticas de Usuários / Operadores
DROP POLICY IF EXISTS "Acesso a usuários para autenticação e gestão" ON usuarios;
CREATE POLICY "Acesso a usuários para autenticação e gestão" 
  ON usuarios FOR ALL 
  USING (true);

-- Políticas de Notificações
DROP POLICY IF EXISTS "Acesso a notificações" ON notificacoes;
CREATE POLICY "Acesso a notificações" 
  ON notificacoes FOR ALL 
  USING (true);


-- ========================================================
-- 10. DADOS INICIAIS PADRÃO (SEEDS)
-- ========================================================

-- Usuários Operadores do Painel Administrativo
INSERT INTO usuarios (
  id, nome, email, senha, cargo, avatar_url, telefone, departamento, cep, endereco, numero, complemento, bairro, cidade, uf, bio
) VALUES 
  ('usr_admin', 'Administrador Geral', 'admin@tudoparts.com.br', 'admin', 'admin', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80', '', '', '', '', '', '', '', '', '', ''),
  ('usr_comercial', 'Roberto Consultor de Vendas', 'vendas@tudoparts.com.br', '123', 'vendedor', '', '', '', '', '', '', '', '', '', '', ''),
  ('usr_estoque', 'Marcos Almoxarifado', 'estoque@tudoparts.com.br', '123', 'estoque', '', '', '', '', '', '', '', '', '', '', '')
ON CONFLICT (id) DO UPDATE SET
  nome = EXCLUDED.nome,
  senha = EXCLUDED.senha,
  cargo = EXCLUDED.cargo,
  avatar_url = EXCLUDED.avatar_url,
  departamento = EXCLUDED.departamento,
  telefone = EXCLUDED.telefone,
  cep = EXCLUDED.cep,
  cidade = EXCLUDED.cidade,
  uf = EXCLUDED.uf;

-- Clientes do E-commerce
INSERT INTO clientes (
  id, tipo_pessoa, nome, razao_social, nome_fantasia, documento, inscricao_estadual, email, senha, telefone, whatsapp, cep, endereco, numero, complemento, bairro, cidade, uf, segmento, maquinas_frota, total_pedidos, total_gasto
) VALUES 
  ('cli_101', 'PJ', 'Construtora Horizonte do Sul Ltda', 'CONSTRUTORA HORIZONTE DO SUL LTDA', 'Horizonte Obras & Pavimentação', '18.334.901/0001-44', '257.881.002', 'compras@horizontesul.com.br', '123456', '(47) 3451-9900', '(47) 99123-8899', '89219-600', 'Av. das Indústrias', '1400', 'Distrito Industrial', 'Zona Industrial Norte', 'Joinville', 'SC', 'Construção Civil & Terraplanagem', ARRAY['SDLG LG936L', 'SDLG LG958L', 'Motor Weichai WD10']::TEXT[], 3, 14280.5),
  ('cli_102', 'PJ', 'Mineração Vale do Aço S/A', 'MINERACAO VALE DO ACO S/A', 'Vale do Aço Britas e Areia', '29.882.110/0001-92', '13.441.902-1', 'suprimentos@mineracaovaledoaco.com.br', '123456', '(65) 3682-1020', '(65) 99611-3000', '78110-000', 'Rodovia BR-163 / BR-364', 'Km 18', 'Usina 2', 'Distrito Industrial', 'Várzea Grande', 'MT', 'Mineração & Agregados', ARRAY['XCMG ZL50GN', 'LiuGong CLG856', 'Shantui SD16']::TEXT[], 5, 38940),
  ('cli_103', 'PJ', 'Agropecuária Guimarães & Filhos', 'GUIMARAES & FILHOS AGROPECUARIA LTDA', 'Fazenda Rio das Pedras', '07.412.890/0001-33', '14.992.100-8', 'financeiro@fazendariodaspedras.com.br', '123456', '(65) 3045-8820', '(65) 99981-4455', '78125-000', 'Estrada da Guia', 'Km 12', 'Sede Fazenda', 'Zona Rural', 'Cuiabá', 'MT', 'Agronegócio / Grãos & Algodão', ARRAY['SDLG LG936L', 'LiuGong CLG835', 'Motor Cummins 6CTA']::TEXT[], 2, 9850)
ON CONFLICT (documento) DO UPDATE SET
  nome = EXCLUDED.nome,
  razao_social = EXCLUDED.razao_social,
  nome_fantasia = EXCLUDED.nome_fantasia,
  email = EXCLUDED.email,
  senha = EXCLUDED.senha,
  telefone = EXCLUDED.telefone,
  whatsapp = EXCLUDED.whatsapp,
  cep = EXCLUDED.cep,
  endereco = EXCLUDED.endereco,
  cidade = EXCLUDED.cidade,
  uf = EXCLUDED.uf,
  segmento = EXCLUDED.segmento,
  maquinas_frota = EXCLUDED.maquinas_frota;

-- Catálogo Oficial (40 Produtos TudoParts)
INSERT INTO produtos (
  id, codigo, part_number, nome, grupo, preco, estoque, fotos, imagem_url, maquinas, fabricante, observacao_catalogo, mais_vendido
) VALUES 
  ('1469', '1469', '4120001739016', 'PASTILHA DE FREIO CARREGADEIRAS', 'SISTEMA DE FREIOS', 29.45, 0, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1469/1469_1794628087_f66e9acd.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1469/1469_1794628087_f66e9acd.jpg', ARRAY['Pás Carregadeiras Chinesas Multimarcas']::TEXT[], 'Pás Carregadeiras Chinesas Multimarcas', 'PASTILHA DE FREIO CARREGADEIRAS. Código original / OEM: 4120001739016. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', FALSE),
  ('1487', '1487', '75700440', 'PISTAO PINCA DE FREIO CARREGADEIRA ZL25/XCMG', 'SISTEMA DE FREIOS', 27.85, 0, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1487/1487_1794628415_be66d500.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1487/1487_1794628415_be66d500.jpg', ARRAY['XCMG']::TEXT[], 'XCMG', 'PISTAO PINCA DE FREIO CARREGADEIRA ZL25/XCMG. Código original / OEM: 75700440. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', FALSE),
  ('1481', '1481', '4120001739051', 'PISTAO PINCA DE FREIO CARREGADEIRA SDLG936/938', 'SISTEMA DE FREIOS', 26.89, 528, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1481/1481.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1481/1481.jpg', ARRAY['SDLG']::TEXT[], 'SDLG', 'PISTAO PINCA DE FREIO CARREGADEIRA SDLG936/938. Código original / OEM: 4120001739051. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('1074', '1074', '92X103', 'PASTILHA DE FREIO - EIXO ZL20', 'SISTEMA DE FREIOS', 21.35, 868, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1074/1074_1794619700_f7d0e612.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1074/1074_1794619700_f7d0e612.jpg', ARRAY['Pás Carregadeiras Chinesas Multimarcas']::TEXT[], 'Pás Carregadeiras Chinesas Multimarcas', 'PASTILHA DE FREIO - EIXO ZL20. Código original / OEM: 92X103. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('1283', '1283', '01012006', 'ROLETE DO PINO ENGRENAGEM PLANETARIA CUBO BRT', 'EIXO & TRANSMISSAO', 2.27, 1019, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/1283_1794624186_e8d3e6f8.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/1283_1794624186_e8d3e6f8.jpg', ARRAY['BRT']::TEXT[], 'BRT', 'ROLETE DO PINO ENGRENAGEM PLANETARIA CUBO BRT. Código original / OEM: 01012006. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('2377', '2377', '4120001739003', 'KIT VEDACAO PARA PINCA FREIO SDLG 936/938 COM TRAVA', 'SISTEMA DE FREIOS', 39.9, 5, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2377/2377_1794711211_05a09a62.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2377/2377_1794711211_05a09a62.jpg', ARRAY['SDLG']::TEXT[], 'SDLG', 'KIT VEDACAO PARA PINCA FREIO SDLG 936/938 COM TRAVA. Código original / OEM: 4120001739003. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', FALSE),
  ('1057', '1057', 'UC-206C', 'FILTRO COMBUSTIVEL PRIMARIO MOTOR WEICHAI DEUTZ', 'FILTROS DE AR', 52.81, 810, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1057/1057_1794619120_d2e23a87.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1057/1057_1794619120_d2e23a87.jpg', ARRAY['WEICHAI DEUTZ']::TEXT[], 'WEICHAI DEUTZ', 'FILTRO COMBUSTIVEL PRIMARIO MOTOR WEICHAI DEUTZ. Código original / OEM: UC-206C. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('1474', '1474', '4110000375003', 'PASTILHA DE FREIO CARREGADEIRAS ATE 2T', 'SISTEMA DE FREIOS', 23.9, 499, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1474/1474.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1474/1474.jpg', ARRAY['Pás Carregadeiras Chinesas Multimarcas']::TEXT[], 'Pás Carregadeiras Chinesas Multimarcas', 'PASTILHA DE FREIO CARREGADEIRAS ATE 2T. Código original / OEM: 4110000375003. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('2097', '2097', '612600111743', 'FILTRO AR EXT/INT MOTOR WEICHAI DEUTZ', 'FILTROS DE AR', 159, 833, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2097/2097.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2097/2097.jpg', ARRAY['WEICHAI DEUTZ']::TEXT[], 'WEICHAI DEUTZ', 'FILTRO AR EXT/INT MOTOR WEICHAI DEUTZ. Código original / OEM: 612600111743. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('2024', '2024', '2024', 'PISTAO PINCA DE FREIO EIXO ZL20 CARREGADEIRA BRT15/20', 'SISTEMA DE FREIOS', 25, 922, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2024/2024.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2024/2024.jpg', ARRAY['BRT']::TEXT[], 'BRT', 'PISTAO PINCA DE FREIO EIXO ZL20 CARREGADEIRA BRT15/20. Código original / OEM: 2024. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('1053', '1053', 'JX0818', 'FILTRO LUBRIFICANTE MOTOR WEICHAI DEUTZ', 'SISTEMA DE LUBRIFICACAO', 46.33, 580, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1053/1053_1794619101_97589101.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1053/1053_1794619101_97589101.jpg', ARRAY['WEICHAI DEUTZ']::TEXT[], 'WEICHAI DEUTZ', 'FILTRO LUBRIFICANTE MOTOR WEICHAI DEUTZ. Código original / OEM: JX0818. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('2179B', '2179B', '2179B', 'CILINDRO MESTRE CARREGADEIRAS BRT30/XCMG/SDLG', 'SISTEMA DE FREIOS', 389, 785, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2179B/2179B_1794588167_9a863c6e.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2179B/2179B_1794588167_9a863c6e.jpg', ARRAY['SDLG', 'XCMG', 'BRT']::TEXT[], 'SDLG', 'CILINDRO MESTRE CARREGADEIRAS BRT30/XCMG/SDLG. Código original / OEM: 2179B. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('1769', '1769', 'JX1008YN', 'FILTRO LUBRIFICANTE MOTOR YUNNEI', 'SISTEMA DE LUBRIFICACAO', 48.25, 165, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1769/1769.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1769/1769.jpg', ARRAY['YUNNEI']::TEXT[], 'YUNNEI', 'FILTRO LUBRIFICANTE MOTOR YUNNEI. Código original / OEM: JX1008YN. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('1485', '1485', '7200000176', 'ANEL GUARDA PO PINCA FREIO SDLG918', 'SISTEMA DE FREIOS', 4.81, 9035, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1485/1485_1794628411_c06e68fd.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1485/1485_1794628411_c06e68fd.jpg', ARRAY['SDLG']::TEXT[], 'SDLG', 'ANEL GUARDA PO PINCA FREIO SDLG918. Código original / OEM: 7200000176. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('1002', '1002', '7200000184', 'ANEL DE VEDAÇÃO PISTAO PINCA FREIO SDLG918', 'SISTEMA DE FREIOS', 6.16, 241, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1002/1002.Imagens.132343.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1002/1002.Imagens.132343.jpg', ARRAY['SDLG']::TEXT[], 'SDLG', 'ANEL DE VEDAÇÃO PISTAO PINCA FREIO SDLG918. Código original / OEM: 7200000184. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('1489', '1489', '75700438', 'ANEL GUARDA PO PINCA FREIO CARREGADEIRA BRT25/30/XCMG', 'SISTEMA DE FREIOS', 5.67, 0, ARRAY[]::TEXT[], '', ARRAY['XCMG', 'BRT']::TEXT[], 'XCMG', 'ANEL GUARDA PO PINCA FREIO CARREGADEIRA BRT25/30/XCMG. Código original / OEM: 75700438. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', FALSE),
  ('1056A', '1056A', '1056A', 'FILTRO COMBUSTIVEL CARREGADEIRAS BRT15/20/23', 'FILTROS DE AR', 63.83, 3, ARRAY[]::TEXT[], '', ARRAY['BRT']::TEXT[], 'BRT', 'FILTRO COMBUSTIVEL CARREGADEIRAS BRT15/20/23. Código original / OEM: 1056A. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', FALSE),
  ('2720', '2720', '2720', 'KIT VEDACAO PARA PINCA FREIO PARA CARREGADEIRAS BRT15 BRT20', 'SISTEMA DE FREIOS', 26.95, 701, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2720/2720.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2720/2720.jpg', ARRAY['BRT']::TEXT[], 'BRT', 'KIT VEDACAO PARA PINCA FREIO PARA CARREGADEIRAS BRT15 BRT20. Código original / OEM: 2720. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('2221', '2221', '2221', 'CONDICIONADOR DE METAIS BRT 200ML', 'FLUIDOS & QUIMICOS', 99.5, 81, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2221/2221_1794708202_a6e2e7e1.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2221/2221_1794708202_a6e2e7e1.jpg', ARRAY['BRT']::TEXT[], 'BRT', 'CONDICIONADOR DE METAIS BRT 200ML. Código original / OEM: 2221. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', FALSE),
  ('2956', '2956', '2956', 'ADITIVO ESTABILIZADOR DIESEL', 'FLUIDOS & QUIMICOS', 79.92, 107, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2956/2956.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2956/2956.jpg', ARRAY['Pás Carregadeiras Chinesas Multimarcas']::TEXT[], 'Pás Carregadeiras Chinesas Multimarcas', 'ADITIVO ESTABILIZADOR DIESEL. Código original / OEM: 2956. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('2204', '2204', '612600081294', 'FILTRO SEPARADOR COM COPO COMBUSTIVEL WEICHAI WP6EL', 'FILTROS DE AR', 94.25, 250, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2204/2204_1794707619_fce42651.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2204/2204_1794707619_fce42651.jpg', ARRAY['WEICHAI DEUTZ']::TEXT[], 'WEICHAI DEUTZ', 'FILTRO SEPARADOR COM COPO COMBUSTIVEL WEICHAI WP6EL. Código original / OEM: 612600081294. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('1480', '1480', '4120001827008', 'PISTAO PINCA DE FREIO CARREGADEIRA SDLG/XCMG', 'SISTEMA DE FREIOS', 26.9, 304, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1480/1480_1794628387_e5717f65.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1480/1480_1794628387_e5717f65.jpg', ARRAY['SDLG', 'XCMG']::TEXT[], 'SDLG', 'PISTAO PINCA DE FREIO CARREGADEIRA SDLG/XCMG. Código original / OEM: 4120001827008. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('1420', '1420', 'KL315S-TBI-GBO023', 'FILTRO TELA DA TRANSMISSAO KINGLITER BRT', 'TRANSMISSAO & CONVERSOR', 91.72, 183, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1420/1420_1794626912_666b06e4.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1420/1420_1794626912_666b06e4.jpg', ARRAY['BRT']::TEXT[], 'BRT', 'FILTRO TELA DA TRANSMISSAO KINGLITER BRT. Código original / OEM: KL315S-TBI-GBO023. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('1059', '1059', '13067054', 'FILTRO SEPARADOR COMBUSTIVEL MOTOR TD226/WP6', 'FILTROS DE AR', 43.09, 292, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1059/1059_1794619129_c3d4d1d0.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1059/1059_1794619129_c3d4d1d0.jpg', ARRAY['WEICHAI DEUTZ']::TEXT[], 'WEICHAI DEUTZ', 'FILTRO SEPARADOR COMBUSTIVEL MOTOR TD226/WP6. Código original / OEM: 13067054. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('1863', '1863', '800060021', 'FILTRO RESPIRO DA TRANSMISSAO DA BRT15/20/23/25', 'TRANSMISSAO & CONVERSOR', 43.09, 187, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1863/1863_1794642512_83bb1191.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1863/1863_1794642512_83bb1191.jpg', ARRAY['BRT']::TEXT[], 'BRT', 'FILTRO RESPIRO DA TRANSMISSAO DA BRT15/20/23/25. Código original / OEM: 800060021. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('2719', '2719', '2719', 'KIT VEDACAO PARA PINCA FREIO PARA CARREGADEIRAS XGMA/LIUGONG', 'SISTEMA DE FREIOS', 18.9, 521, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2719/2719.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2719/2719.jpg', ARRAY['LIUGONG', 'XGMA']::TEXT[], 'LIUGONG', 'KIT VEDACAO PARA PINCA FREIO PARA CARREGADEIRAS XGMA/LIUGONG. Código original / OEM: 2719. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('1056', '1056', 'CX0708', 'FILTRO COMBUSTIVEL CARREGADEIRAS BRT15/20/23', 'FILTROS DE AR', 38.82, 993, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1056/1056.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1056/1056.jpg', ARRAY['BRT']::TEXT[], 'BRT', 'FILTRO COMBUSTIVEL CARREGADEIRAS BRT15/20/23. Código original / OEM: CX0708. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('1769A', '1769A', '1769A', 'FILTRO LUBRIFICANTE MOTOR YUNNEI', 'SISTEMA DE LUBRIFICACAO', 118.69, 2, ARRAY[]::TEXT[], '', ARRAY['YUNNEI']::TEXT[], 'YUNNEI', 'FILTRO LUBRIFICANTE MOTOR YUNNEI. Código original / OEM: 1769A. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', FALSE),
  ('2336', '2336', '12164698', 'TRAVA DE VALVULA MOTOR TD226/WP6', 'MOTOR & COMPONENTES', 6.42, 1528, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/2336_1788541311_555f1d51.png']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/2336_1788541311_555f1d51.png', ARRAY['WEICHAI DEUTZ']::TEXT[], 'WEICHAI DEUTZ', 'TRAVA DE VALVULA MOTOR TD226/WP6. Código original / OEM: 12164698. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('2095A', '2095A', '2095A', 'FILTRO AR EXTERNO MOTOR YUNNEI', 'FILTROS DE AR', 160, 3, ARRAY[]::TEXT[], '', ARRAY['YUNNEI']::TEXT[], 'YUNNEI', 'FILTRO AR EXTERNO MOTOR YUNNEI. Código original / OEM: 2095A. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', FALSE),
  ('1292', '1292', '01030033/01031008', 'PARAFUSO COM PORCA PRISIONEIRO DO CUBO DE RODA', 'EIXO & TRANSMISSAO', 37.69, 224, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/1292_1794624217_9589ab84.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/1292_1794624217_9589ab84.jpg', ARRAY['Pás Carregadeiras Chinesas Multimarcas']::TEXT[], 'Pás Carregadeiras Chinesas Multimarcas', 'PARAFUSO COM PORCA PRISIONEIRO DO CUBO DE RODA. Código original / OEM: 01030033/01031008. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('1854A', '1854A', '1854A', 'PARAFUSO DA LAMINA DAS CARREGADEIRAS BRT20/23/25', 'EIXO & TRANSMISSAO', 26.89, 433, ARRAY[]::TEXT[], '', ARRAY['BRT']::TEXT[], 'BRT', 'PARAFUSO DA LAMINA DAS CARREGADEIRAS BRT20/23/25. Código original / OEM: 1854A. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('2148', '2148', '2148', 'FILTRO DE TRANSMISSAO BLINDADO PARA CARREGADEIRAS', 'FILTROS DE AR', 318.6, 573, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2148/2148_1794706996_9fc9dcaf.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2148/2148_1794706996_9fc9dcaf.jpg', ARRAY['Pás Carregadeiras Chinesas Multimarcas']::TEXT[], 'Pás Carregadeiras Chinesas Multimarcas', 'FILTRO DE TRANSMISSAO BLINDADO PARA CARREGADEIRAS. Código original / OEM: 2148. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('2035', '2035', '4120000452', 'TAMPA DO TANQUE COM FILTRO TELA PARA CARREGADEIRA', 'FILTROS DE AR', 91.69, 95, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2035/2035_1794704912_10705a77.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2035/2035_1794704912_10705a77.jpg', ARRAY['Pás Carregadeiras Chinesas Multimarcas']::TEXT[], 'Pás Carregadeiras Chinesas Multimarcas', 'TAMPA DO TANQUE COM FILTRO TELA PARA CARREGADEIRA. Código original / OEM: 4120000452. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', FALSE),
  ('1764', '1764', 'FF5327', 'FILTRO DE COMBUSTIVEL PRIMARIO', 'FILTROS DE AR', 45.04, 0, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1764/1764_1794634087_cdc5f9eb.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1764/1764_1794634087_cdc5f9eb.jpg', ARRAY['Pás Carregadeiras Chinesas Multimarcas']::TEXT[], 'Pás Carregadeiras Chinesas Multimarcas', 'FILTRO DE COMBUSTIVEL PRIMARIO. Código original / OEM: FF5327. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', FALSE),
  ('1054', '1054', '1000447498', 'FILTRO COMBUSTIVEL WP6EL', 'SISTEMA DE COMBUSTIVEL', 84.25, 50, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1054/1054_1794619106_016f48f4.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1054/1054_1794619106_016f48f4.jpg', ARRAY['WEICHAI DEUTZ']::TEXT[], 'WEICHAI DEUTZ', 'FILTRO COMBUSTIVEL WP6EL. Código original / OEM: 1000447498. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', FALSE),
  ('1543', '1543', '12159194', 'VARETA DE VALVULA MOTOR WEICHAI DEUTZ WP6', 'MOTOR & COMPONENTES', 20.41, 150, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1543/1543_1794629611_f8342aaf.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1543/1543_1794629611_f8342aaf.jpg', ARRAY['WEICHAI DEUTZ']::TEXT[], 'WEICHAI DEUTZ', 'VARETA DE VALVULA MOTOR WEICHAI DEUTZ WP6. Código original / OEM: 12159194. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE),
  ('2592', '2592', '860162259', 'FILTRO AR CONDICIONADO EXTERNO CABINE XCMG/LIUGONG', 'FILTROS DE AR', 38.9, 0, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2592/2592.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/2592/2592.jpg', ARRAY['XCMG', 'LIUGONG', 'XGMA']::TEXT[], 'XCMG', 'FILTRO AR CONDICIONADO EXTERNO CABINE XCMG/LIUGONG. Código original / OEM: 860162259. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', FALSE),
  ('2187A', '2187A', '2187A', 'PORCA PARAFUSO DENTE CARREGADEIRAS BRT20/23/25/30 E LAMINA BRT30', 'EIXO & TRANSMISSAO', 4.99, 61, ARRAY[]::TEXT[], '', ARRAY['BRT']::TEXT[], 'BRT', 'PORCA PARAFUSO DENTE CARREGADEIRAS BRT20/23/25/30 E LAMINA BRT30. Código original / OEM: 2187A. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', FALSE),
  ('1980', '1980', '13023391', 'VEDADOR DE VALVULA MOTOR WEICHAI DEUTZ TD226/WP6', 'MOTOR & COMPONENTES', 7.75, 516, ARRAY['https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1980/1980_1794644327_24182310.jpg']::TEXT[], 'https://tms.orientepecas.com.br/uploads/catalogo/produtos/pecas/1980/1980_1794644327_24182310.jpg', ARRAY['WEICHAI DEUTZ']::TEXT[], 'WEICHAI DEUTZ', 'VEDADOR DE VALVULA MOTOR WEICHAI DEUTZ TD226/WP6. Código original / OEM: 13023391. Peça de alto desempenho e durabilidade para pás carregadeiras e motores pesados.', TRUE)
ON CONFLICT (codigo) DO UPDATE SET
  part_number = EXCLUDED.part_number,
  nome = EXCLUDED.nome,
  grupo = EXCLUDED.grupo,
  preco = EXCLUDED.preco,
  estoque = EXCLUDED.estoque,
  fotos = EXCLUDED.fotos,
  imagem_url = EXCLUDED.imagem_url,
  maquinas = EXCLUDED.maquinas,
  fabricante = EXCLUDED.fabricante,
  observacao_catalogo = EXCLUDED.observacao_catalogo,
  mais_vendido = EXCLUDED.mais_vendido;

-- Configuração Base da Loja (caso não exista)
INSERT INTO config (id, dados) VALUES (
  'config_principal',
  '{
    "nome_loja": "TudoParts - Peças & Componentes Industriais",
    "razao_social": "TUDO PARTS E CIA LTDA",
    "cnpj": "64.343.943/0001-08",
    "inscricao_estadual": "14.166.156-9",
    "bloquear_preco_sem_lead": true,
    "whatsapp_comercial": "5565999116149",
    "email_contato": "faturamento01@tudopartsecia.com.br",
    "email_fiscal": "fiscal@tudopartsecia.com.br",
    "telefone_fixo": "(65) 9911-6149 / (65) 99607-9865",
    "endereco_retirada": "Av. Couto Magalhães, 2785, Centro Norte, Várzea Grande - MT, CEP 78110-400",
    "cep_origem": "78110-400",
    "tags_disponiveis": [
      "SDLG", "Pá Carregadeira", "Linha Pesada", "Motor Weichai",
      "Transmissão", "Sistema Hidráulico", "Filtro", "Sistema de Freio",
      "Original", "Pronta-Entrega MT", "Peça de Desgaste"
    ]
  }'::jsonb
) ON CONFLICT (id) DO NOTHING;
