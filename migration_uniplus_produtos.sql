-- ========================================================
-- Migration: Campo unidade_medida + Catálogo Exclusivo Uniplus
-- Execute no phpMyAdmin da Locaweb (banco tudopartsecia)
-- ========================================================

SET NAMES utf8mb4;

-- 1. Adiciona a coluna unidade_medida na tabela produtos (caso ainda não exista)
SET @col_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'produtos'
    AND COLUMN_NAME = 'unidade_medida'
);

SET @sql_add_col := IF(
  @col_exists = 0,
  'ALTER TABLE produtos ADD COLUMN unidade_medida VARCHAR(20) NOT NULL DEFAULT ''UN'' AFTER grupo',
  'SELECT ''Coluna unidade_medida já existe na tabela produtos'' AS aviso'
);

PREPARE stmt_add_col FROM @sql_add_col;
EXECUTE stmt_add_col;
DEALLOCATE PREPARE stmt_add_col;

-- 2. Remove os produtos iniciais de demonstração para a loja refletir SOMENTE os produtos do Uniplus
--    (Mantém intactas as tabelas de usuarios, config, clientes, leads e pedidos)
DELETE FROM produtos;

-- 3. Conferência final da estrutura
SELECT 'Migration aplicada! Agora clique em Sincronizar Produtos & Estoque no Painel Admin (ERP Uniplus).' AS status;
