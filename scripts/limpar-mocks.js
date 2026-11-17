/**
 * Script de Limpeza de Dados Mockados / Teste · TudoParts
 * Remove clientes, pedidos, leads e notificações mockados,
 * deixando o banco 100% pronto para a operação real.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

async function limparMocks() {
  console.log('\n🧹 Iniciando limpeza de dados mockados...\n');

  // 1. Limpeza no arquivo local data/db.json
  const dbPath = path.join(__dirname, '..', 'data', 'db.json');
  if (fs.existsSync(dbPath)) {
    const raw = fs.readFileSync(dbPath, 'utf-8');
    const db = JSON.parse(raw);

    const totalPedidosAntigos = db.pedidos ? db.pedidos.length : 0;
    const totalClientesAntigos = db.clientes ? db.clientes.length : 0;
    const totalLeadsAntigos = db.leads ? db.leads.length : 0;
    const totalNotifsAntigas = db.notificacoes ? db.notificacoes.length : 0;

    db.pedidos = [];
    db.clientes = [];
    db.leads = [];
    db.notificacoes = [];

    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
    console.log('✅ Armazenamento local (data/db.json) limpo com sucesso:');
    console.log(`   - Pedidos mockados removidos: ${totalPedidosAntigos}`);
    console.log(`   - Clientes mockados removidos: ${totalClientesAntigos}`);
    console.log(`   - Leads mockados removidos: ${totalLeadsAntigos}`);
    console.log(`   - Notificações mockadas removidas: ${totalNotifsAntigas}`);
    console.log(`   - Produtos preservados: ${db.produtos?.length || 0}`);
  }

  // 2. Limpeza no Banco Supabase (se configurado)
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseKey) {
    try {
      console.log('\n🌐 Conectando ao Supabase para remover mocks na nuvem...');
      const supabase = createClient(supabaseUrl, supabaseKey);

      // Deletar pedidos mockados
      const { error: errPed } = await supabase.from('pedidos').delete().neq('id', '___nao_existe___');
      if (errPed) console.warn('   ⚠️ Aviso ao limpar pedidos no Supabase:', errPed.message);
      else console.log('   ✅ Tabela "pedidos" no Supabase limpa.');

      // Deletar clientes mockados
      const { error: errCli } = await supabase.from('clientes').delete().neq('id', '___nao_existe___');
      if (errCli) console.warn('   ⚠️ Aviso ao limpar clientes no Supabase:', errCli.message);
      else console.log('   ✅ Tabela "clientes" no Supabase limpa.');

      // Deletar leads mockados
      const { error: errLead } = await supabase.from('leads').delete().neq('id', '___nao_existe___');
      if (errLead) console.warn('   ⚠️ Aviso ao limpar leads no Supabase:', errLead.message);
      else console.log('   ✅ Tabela "leads" no Supabase limpa.');

      // Deletar notificacoes mockadas
      const { error: errNotif } = await supabase.from('notificacoes').delete().neq('id', '___nao_existe___');
      if (errNotif) console.warn('   ⚠️ Aviso ao limpar notificações no Supabase:', errNotif.message);
      else console.log('   ✅ Tabela "notificacoes" no Supabase limpa.');

    } catch (e) {
      console.error('❌ Erro ao limpar mocks no Supabase:', e.message);
    }
  }

  console.log('\n✨ Limpeza finalizada! O banco está limpo e pronto para receber pedidos e cadastros reais.\n');
}

limparMocks();

