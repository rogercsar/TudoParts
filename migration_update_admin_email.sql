-- ========================================================
-- TudoParts & Cia · Migration: Atualizar E-mail do Administrador
-- Compatível com phpMyAdmin / MySQL da Locaweb
-- ========================================================

-- 1. Atualiza o e-mail do operador admin existente
UPDATE usuarios 
SET 
  email = 'admin@tudopartsecia.com.br',
  atualizado_em = NOW()
WHERE 
  id = 'usr_admin' 
  OR email = 'admin@tudoparts.com.br';

-- 2. Garante que se o usuário não existisse, ele é inserido já com o e-mail correto
INSERT INTO usuarios (
  id, 
  nome, 
  email, 
  senha, 
  cargo, 
  avatar_url, 
  departamento, 
  ativo
) VALUES (
  'usr_admin', 
  'Administrador Geral', 
  'admin@tudopartsecia.com.br', 
  'admin', 
  'admin', 
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80', 
  'Diretoria & Operações',
  1
)
ON DUPLICATE KEY UPDATE 
  email = 'admin@tudopartsecia.com.br',
  atualizado_em = NOW();

