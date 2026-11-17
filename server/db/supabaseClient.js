const { createClient } = require('@supabase/supabase-js');
const { readDb, writeDb } = require('../../data/db');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

let supabase = null;
if (supabaseUrl && supabaseKey) {
  supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    }
  });
  console.log('[Supabase] Conectado com sucesso ao banco PostgreSQL na nuvem.');
} else {
  console.log('[Supabase] Credenciais não informadas no ambiente. Utilizando armazenamento local (data/db.json).');
}

function isSupabaseEnabled() {
  return Boolean(supabase);
}

// ==========================================
// MÉTODOS DE ACESSO A DADOS (HÍBRIDO SUPABASE / DB.JSON)
// ==========================================

// --- CONFIGURAÇÃO ---
async function getConfig() {
  if (isSupabaseEnabled()) {
    try {
      const { data, error } = await supabase
        .from('config')
        .select('dados')
        .eq('id', 'config_principal')
        .maybeSingle();

      if (!error && data && data.dados) {
        return data.dados;
      }
    } catch (e) {
      console.error('[Supabase] Erro ao carregar config:', e.message);
    }
  }
  return readDb().config;
}

async function saveConfig(novaConfig) {
  if (isSupabaseEnabled()) {
    try {
      const { error } = await supabase
        .from('config')
        .upsert({
          id: 'config_principal',
          dados: novaConfig,
          atualizado_em: new Date().toISOString()
        });
      if (error) throw error;
    } catch (e) {
      console.error('[Supabase] Erro ao salvar config:', e.message);
    }
  }
  // Mantém cópia local sincronizada se possível
  try {
    const db = readDb();
    db.config = novaConfig;
    writeDb(db);
  } catch (_) {}
  return novaConfig;
}

// --- PRODUTOS ---
async function getProdutos() {
  if (isSupabaseEnabled()) {
    try {
      const { data, error } = await supabase
        .from('produtos')
        .select('*')
        .order('criado_em', { ascending: false });

      if (!error && data) {
        // Converte tipos numéricos e arrays caso necessário
        return data.map(p => ({
          ...p,
          preco: Number(p.preco) || 0,
          estoque: Number(p.estoque) || 0,
          altura_cm: Number(p.altura_cm) || 0,
          largura_cm: Number(p.largura_cm) || 0,
          comprimento_cm: Number(p.comprimento_cm) || 0,
          peso_kg: Number(p.peso_kg) || 0,
          fotos: p.fotos || [],
          maquinas: p.maquinas || []
        }));
      }
    } catch (e) {
      console.error('[Supabase] Erro ao buscar produtos:', e.message);
    }
  }
  return readDb().produtos || [];
}

async function getProdutoPorId(id) {
  if (isSupabaseEnabled()) {
    try {
      const { data, error } = await supabase
        .from('produtos')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (!error && data) return data;
    } catch (e) {
      console.error('[Supabase] Erro ao buscar produto por ID:', e.message);
    }
  }
  const produtos = readDb().produtos || [];
  return produtos.find(p => p.id === id);
}

async function upsertProduto(produto) {
  if (isSupabaseEnabled()) {
    try {
      const { data, error } = await supabase
        .from('produtos')
        .upsert(produto)
        .select()
        .single();

      if (!error && data) return data;
      if (error) console.error('[Supabase] Erro ao upsert produto:', error.message);
    } catch (e) {
      console.error('[Supabase] Erro no upsert de produto:', e.message);
    }
  }

  // Fallback local
  try {
    const db = readDb();
    const index = (db.produtos || []).findIndex(p => p.id === produto.id);
    if (index >= 0) {
      db.produtos[index] = produto;
    } else {
      db.produtos.unshift(produto);
    }
    writeDb(db);
  } catch (_) {}
  return produto;
}

async function deleteProduto(id) {
  if (isSupabaseEnabled()) {
    try {
      await supabase.from('produtos').delete().eq('id', id);
    } catch (e) {
      console.error('[Supabase] Erro ao deletar produto:', e.message);
    }
  }

  try {
    const db = readDb();
    db.produtos = (db.produtos || []).filter(p => p.id !== id);
    writeDb(db);
  } catch (_) {}
  return true;
}

// --- LEADS ---
async function getLeads() {
  if (isSupabaseEnabled()) {
    try {
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .order('criado_em', { ascending: false });

      if (!error && data) return data;
    } catch (e) {
      console.error('[Supabase] Erro ao listar leads:', e.message);
    }
  }
  return readDb().leads || [];
}

async function insertLead(lead) {
  if (isSupabaseEnabled()) {
    try {
      const { data, error } = await supabase
        .from('leads')
        .insert(lead)
        .select()
        .single();

      if (!error && data) return data;
    } catch (e) {
      console.error('[Supabase] Erro ao inserir lead:', e.message);
    }
  }

  try {
    const db = readDb();
    db.leads = db.leads || [];
    db.leads.unshift(lead);
    writeDb(db);
  } catch (_) {}
  return lead;
}

// --- PEDIDOS ---
async function getPedidos() {
  if (isSupabaseEnabled()) {
    try {
      const { data, error } = await supabase
        .from('pedidos')
        .select('*')
        .order('criado_em', { ascending: false });

      if (!error && data) return data;
    } catch (e) {
      console.error('[Supabase] Erro ao listar pedidos:', e.message);
    }
  }
  return readDb().pedidos || [];
}

async function insertPedido(pedido) {
  if (isSupabaseEnabled()) {
    try {
      const { data, error } = await supabase
        .from('pedidos')
        .insert(pedido)
        .select()
        .single();

      if (!error && data) return data;
    } catch (e) {
      console.error('[Supabase] Erro ao inserir pedido:', e.message);
    }
  }

  try {
    const db = readDb();
    db.pedidos = db.pedidos || [];
    db.pedidos.unshift(pedido);
    writeDb(db);
  } catch (_) {}
  return pedido;
}

async function updatePedido(id, alteracoes) {
  if (isSupabaseEnabled()) {
    try {
      const { data, error } = await supabase
        .from('pedidos')
        .update(alteracoes)
        .eq('id', id)
        .select()
        .single();

      if (!error && data) return data;
    } catch (e) {
      console.error('[Supabase] Erro ao atualizar pedido:', e.message);
    }
  }

  try {
    const db = readDb();
    const index = (db.pedidos || []).findIndex(p => p.id === id);
    if (index >= 0) {
      db.pedidos[index] = { ...db.pedidos[index], ...alteracoes };
      writeDb(db);
      return db.pedidos[index];
    }
  } catch (_) {}
  return null;
}

// --- USUÁRIOS ---
async function getUsuarios() {
  if (isSupabaseEnabled()) {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('*');

      if (!error && data) return data;
    } catch (e) {
      console.error('[Supabase] Erro ao listar usuarios:', e.message);
    }
  }
  return readDb().usuarios || [];
}

module.exports = {
  supabase,
  isSupabaseEnabled,
  getConfig,
  saveConfig,
  getProdutos,
  getProdutoPorId,
  upsertProduto,
  deleteProduto,
  getLeads,
  insertLead,
  getPedidos,
  insertPedido,
  updatePedido,
  getUsuarios
};

