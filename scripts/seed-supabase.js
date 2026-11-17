/**
 * Script de Migração / Seed para o Supabase
 * Execução: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed-supabase.js
 */
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('\n❌ ERRO: SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY não foram definidos.');
  console.error('Defina as variáveis no arquivo .env ou execute:');
  console.error('SUPABASE_URL=https://xyz.supabase.co SUPABASE_SERVICE_ROLE_KEY=eyJ... node scripts/seed-supabase.js\n');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function migrar() {
  console.log('\n🚀 Iniciando migração dos dados do TudoParts para o Supabase...');

  const dbPath = path.join(__dirname, '..', 'data', 'db.json');
  if (!fs.existsSync(dbPath)) {
    console.error('Arquivo data/db.json não encontrado.');
    process.exit(1);
  }

  const rawData = fs.readFileSync(dbPath, 'utf-8');
  const db = JSON.parse(rawData);

  // 1. Configurações
  if (db.config) {
    console.log('📦 Migrando configurações da loja...');
    const { error } = await supabase.from('config').upsert({
      id: 'config_principal',
      dados: db.config,
      atualizado_em: new Date().toISOString()
    });
    if (error) console.error('  ⚠️ Erro ao migrar config:', error.message);
    else console.log('  ✅ Configurações migradas com sucesso.');
  }

  // 2. Usuários
  if (db.usuarios && db.usuarios.length > 0) {
    console.log(`👤 Migrando ${db.usuarios.length} usuários...`);
    for (const u of db.usuarios) {
      const { error } = await supabase.from('usuarios').upsert(u);
      if (error) console.error(`  ⚠️ Erro usuário ${u.email}:`, error.message);
    }
    console.log('  ✅ Usuários processados.');
  }

  // 3. Produtos
  if (db.produtos && db.produtos.length > 0) {
    console.log(`⚙️ Migrando ${db.produtos.length} peças e produtos...`);
    for (const p of db.produtos) {
      const { error } = await supabase.from('produtos').upsert({
        id: p.id,
        codigo: p.codigo,
        part_number: p.part_number || null,
        nome: p.nome,
        grupo: p.grupo,
        preco: Number(p.preco) || 0,
        estoque: Number(p.estoque) || 0,
        fotos: p.fotos || [],
        altura_cm: Number(p.altura_cm) || 0,
        largura_cm: Number(p.largura_cm) || 0,
        comprimento_cm: Number(p.comprimento_cm) || 0,
        peso_kg: Number(p.peso_kg) || 0,
        ean: p.ean || null,
        maquinas: p.maquinas || [],
        fabricante: p.fabricante || null,
        observacao_catalogo: p.observacao_catalogo || null,
        ativo: p.ativo !== false,
        mais_vendido: Boolean(p.mais_vendido)
      });
      if (error) console.error(`  ⚠️ Erro ao inserir produto ${p.codigo}:`, error.message);
    }
    console.log('  ✅ Produtos migrados com sucesso.');
  }

  // 4. Leads
  if (db.leads && db.leads.length > 0) {
    console.log(`📋 Migrando ${db.leads.length} leads...`);
    for (const l of db.leads) {
      const { error } = await supabase.from('leads').upsert(l);
      if (error) console.error(`  ⚠️ Erro lead ${l.id}:`, error.message);
    }
    console.log('  ✅ Leads migrados.');
  }

  // 5. Pedidos
  if (db.pedidos && db.pedidos.length > 0) {
    console.log(`📑 Migrando ${db.pedidos.length} pedidos...`);
    for (const ped of db.pedidos) {
      const { error } = await supabase.from('pedidos').upsert(ped);
      if (error) console.error(`  ⚠️ Erro pedido ${ped.dav}:`, error.message);
    }
    console.log('  ✅ Pedidos migrados.');
  }

  console.log('\n🎉 Migração para o Supabase concluída com êxito!\n');
}

migrar().catch(err => {
  console.error('Erro fatal durante a migração:', err);
  process.exit(1);
});

