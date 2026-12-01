-- ========================================================
-- Migration: Campo unidade_medida + Catálogo Exclusivo Uniplus
-- Execute no phpMyAdmin da Locaweb (banco tudopartsecia)
-- ========================================================

-- 1. Adiciona a coluna unidade_medida na tabela produtos
--    (Se der aviso "Duplicate column name", significa que a coluna já foi criada — basta rodar só o passo 2)
ALTER TABLE produtos
  ADD COLUMN unidade_medida VARCHAR(20) NOT NULL DEFAULT 'UN' AFTER grupo;

-- 2. Remove os produtos iniciais de demonstração para a loja refletir SOMENTE os produtos do Uniplus
--    (Mantém intactas as tabelas de usuarios, config, clientes, leads e pedidos)
DELETE FROM produtos;
