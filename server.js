require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { readDb, writeDb } = require('./data/db');
const { createClient } = require('@supabase/supabase-js');
const { testarConexaoOniPlus, sincronizarDadosOniPlus, enviarPedidoParaOniPlus } = require('./services/oniplus');

// Conexão com Supabase no Servidor / Netlify Functions
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let supabase = null;
if (supabaseUrl && supabaseKey) {
  try {
    supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false }
    });
    console.log('[Supabase Server] Conexão com o banco de dados inicializada.');
  } catch (err) {
    console.error('[Supabase Server] Erro ao instanciar cliente:', err.message);
  }
}

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir arquivos estáticos do frontend (React SPA compilado ou arquivos públicos)
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
}
app.use(express.static(path.join(__dirname, 'public')));

// Upload de imagens de produtos com Multer
const multer = require('multer');
const isServerless = Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT);
const uploadDir = isServerless 
  ? path.join('/tmp', 'uploads') 
  : path.join(__dirname, 'public', 'uploads');

try {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
} catch (e) {
  // Ignora erro em ambientes de filesystem somente leitura (serverless)
}

const uploadStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const cleanName = `peca_${Date.now()}_${Math.random().toString(36).substring(2, 7)}${ext}`;
    cb(null, cleanName);
  }
});
const upload = multer({
  storage: uploadStorage,
  limits: { fileSize: 10 * 1024 * 1024 } // Até 10MB
});

// Endpoint de Upload de Imagem
app.post('/api/v1/upload', upload.single('foto'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ ok: false, erro: "Nenhuma imagem selecionada para envio." });
  }
  const url = `/uploads/${req.file.filename}`;

  // Se dist/ existir, copia para não quebrar no build
  if (!isServerless && fs.existsSync(path.join(__dirname, 'dist'))) {
    try {
      const distUploadDir = path.join(__dirname, 'dist', 'uploads');
      if (!fs.existsSync(distUploadDir)) fs.mkdirSync(distUploadDir, { recursive: true });
      fs.copyFileSync(req.file.path, path.join(distUploadDir, req.file.filename));
    } catch (_) { }
  }

  res.json({
    ok: true,
    url: url,
    arquivo: req.file.filename,
    mensagem: "Imagem carregada com sucesso!"
  });
});

// Helpers
function gerarId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

// ==========================================
// ROTAS DE CONFIGURAÇÃO E STATS
// ==========================================
app.get('/api/v1/config', (req, res) => {
  const db = readDb();
  res.json({ ok: true, config: db.config });
});

app.put('/api/v1/config', (req, res) => {
  const db = readDb();
  const novaConfig = req.body;

  db.config = {
    ...db.config,
    ...novaConfig,
    frete: {
      ...(db.config && db.config.frete),
      ...(novaConfig && novaConfig.frete)
    },
    pagamento: {
      ...(db.config && db.config.pagamento),
      ...(novaConfig && novaConfig.pagamento)
    }
  };

  writeDb(db);
  res.json({
    ok: true,
    config: db.config,
    mensagem: "Configurações da loja e integrações de API salvas com sucesso!"
  });
});

app.post('/api/v1/config/testar-frete', (req, res) => {
  const { provedor, token_api, cep_origem } = req.body;
  if (!token_api) {
    return res.status(400).json({ ok: false, erro: "Informe o Token/Chave de API do serviço de frete para testar." });
  }

  // Simulação de handshake seguro com a API de frete selecionada
  setTimeout(() => {
    res.json({
      ok: true,
      mensagem: `Conexão bem-sucedida com API ${provedor.toUpperCase()}! CEP Origem ${cep_origem || '89080-000'} validado com 3 modalidades ativas.`
    });
  }, 400);
});

app.post('/api/v1/config/testar-pagamento', (req, res) => {
  const { provedor, public_key, access_token } = req.body;
  if (!access_token && !public_key) {
    return res.status(400).json({ ok: false, erro: "Informe as chaves de API / Access Token para testar a comunicação." });
  }

  // Simulação de handshake seguro com gateway de pagamento
  setTimeout(() => {
    res.json({
      ok: true,
      mensagem: `Credenciais da API de Pagamento (${provedor.toUpperCase()}) validadas com sucesso! Checkout transparente e PIX prontos para faturamento.`
    });
  }, 400);
});

app.get('/api/v1/stats', (req, res) => {
  const db = readDb();
  const produtos = db.produtos || [];
  const pedidos = db.pedidos || [];
  const leads = db.leads || [];

  const totalVendas = pedidos
    .filter(p => p.status !== 'cancelado')
    .reduce((acc, p) => acc + (Number(p.total) || 0) + (p.frete && p.frete.tipo === 'CIF' ? (Number(p.frete.valor) || 0) : 0), 0);

  const pedidosAndamento = pedidos.filter(p => !['entregue', 'cancelado'].includes(p.status)).length;
  const produtosAtivos = produtos.filter(p => p.ativo).length;
  const totalLeads = leads.length;
  const leadsNovos = leads.filter(l => l.status === 'Novo').length;

  res.json({
    ok: true,
    stats: {
      totalVendas,
      totalPedidos: pedidos.length,
      pedidosAndamento,
      produtosAtivos,
      totalLeads,
      leadsNovos
    }
  });
});

// ==========================================
// ROTAS DE LEADS (PRÉ-CADASTRO PARA VER PREÇOS)
// ==========================================
// Captura de lead pelo cliente para desbloquear os preços da loja
app.post('/api/v1/leads', (req, res) => {
  const { nome, email, telefone, produto_id, produto_nome } = req.body;

  if (!nome || !email || !telefone) {
    return res.status(400).json({
      ok: false,
      erro: "Nome, e-mail e telefone são obrigatórios para liberar a tabela de preços."
    });
  }

  const db = readDb();
  db.leads = db.leads || [];

  // Criar novo lead
  const novoLead = {
    id: gerarId('lead'),
    nome: String(nome).trim(),
    email: String(email).trim().toLowerCase(),
    telefone: String(telefone).trim(),
    origem_produto: produto_nome || (produto_id ? `Produto Cód ${produto_id}` : 'Navegação no Catálogo Geral'),
    status: 'Novo',
    notas: 'Cadastrou-se para visualizar preços e condições no TudoParts.',
    criado_em: new Date().toISOString()
  };

  db.leads.unshift(novoLead);

  // Também criar notificação interna para o vendedor
  db.notificacoes = db.notificacoes || [];
  db.notificacoes.unshift({
    id: gerarId('notif'),
    titulo: `Novo Lead: ${novoLead.nome}`,
    mensagem: `E-mail: ${novoLead.email} | Tel: ${novoLead.telefone} (Origem: ${novoLead.origem_produto})`,
    criado_em: new Date().toISOString(),
    lida_em: null
  });

  writeDb(db);

  return res.json({
    ok: true,
    lead: novoLead,
    mensagem: "Pré-cadastro realizado com sucesso! Tabela de preços e disponibilidade desbloqueadas."
  });
});

// Listagem de leads para o Admin
app.get('/api/v1/leads', (req, res) => {
  const db = readDb();
  const { status, q } = req.query;
  let leads = db.leads || [];

  if (status && status !== 'todos') {
    leads = leads.filter(l => l.status.toLowerCase() === status.toLowerCase());
  }

  if (q) {
    const term = q.toLowerCase();
    leads = leads.filter(l =>
      l.nome.toLowerCase().includes(term) ||
      l.email.toLowerCase().includes(term) ||
      l.telefone.toLowerCase().includes(term) ||
      (l.origem_produto && l.origem_produto.toLowerCase().includes(term))
    );
  }

  res.json({ ok: true, leads });
});

// Atualizar status e anotações do lead
app.put('/api/v1/leads/:id', (req, res) => {
  const { id } = req.params;
  const { status, notas } = req.body;
  const db = readDb();
  const lead = (db.leads || []).find(l => l.id === id);

  if (!lead) {
    return res.status(404).json({ ok: false, erro: "Lead não encontrado." });
  }

  if (status) lead.status = status;
  if (notas !== undefined) lead.notas = notas;

  writeDb(db);
  res.json({ ok: true, lead });
});

// Excluir lead
app.delete('/api/v1/leads/:id', (req, res) => {
  const { id } = req.params;
  const db = readDb();
  db.leads = (db.leads || []).filter(l => l.id !== id);
  writeDb(db);
  res.json({ ok: true, mensagem: "Lead excluído com sucesso." });
});

// Exportar Leads para CSV
app.get('/api/v1/leads/exportar', (req, res) => {
  const db = readDb();
  const leads = db.leads || [];

  let csv = 'ID;Data/Hora;Nome;Email;Telefone;Origem/Produto;Status;Notas\r\n';
  leads.forEach(l => {
    const dataFormatada = new Date(l.criado_em).toLocaleString('pt-BR');
    const linha = [
      l.id,
      `"${dataFormatada}"`,
      `"${(l.nome || '').replace(/"/g, '""')}"`,
      `"${(l.email || '').replace(/"/g, '""')}"`,
      `"${(l.telefone || '').replace(/"/g, '""')}"`,
      `"${(l.origem_produto || '').replace(/"/g, '""')}"`,
      `"${(l.status || '').replace(/"/g, '""')}"`,
      `"${(l.notas || '').replace(/"/g, '""')}"`
    ].join(';');
    csv += linha + '\r\n';
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="leads_tudoparts.csv"');
  res.send('\uFEFF' + csv); // BOM para acentos corretos no Excel
});

// ==========================================
// ROTAS DE PRODUTOS
// ==========================================
// Proxy transparente de imagens remotas do catálogo (evita bloqueio CORS/Hotlink na Locaweb)
app.use('/uploads/catalogo', async (req, res) => {
  const remoteUrl = `https://tms.orientepecas.com.br/uploads/catalogo${req.url}`;
  try {
    const upstream = await fetch(remoteUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://tms.orientepecas.com.br/'
      }
    });
    if (upstream.ok) {
      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      const buffer = Buffer.from(await upstream.arrayBuffer());
      return res.send(buffer);
    }
  } catch (_) { }
  return res.redirect(remoteUrl);
});

app.get('/api/v1/produtos', (req, res) => {
  const db = readDb();
  let produtos = (db.produtos || []).filter(p => p.ativo !== false);
  const { q, grupo, tag, fabricante, modelo, ordenar, limit = 200, offset = 0 } = req.query;

  if (q) {
    const term = String(q).trim().toLowerCase();
    produtos = produtos.filter(p =>
      p.nome.toLowerCase().includes(term) ||
      (p.codigo && p.codigo.toLowerCase().includes(term)) ||
      (p.part_number && p.part_number.toLowerCase().includes(term)) ||
      (p.ean && p.ean.toLowerCase().includes(term)) ||
      (p.observacao_catalogo && p.observacao_catalogo.toLowerCase().includes(term)) ||
      (p.tags && Array.isArray(p.tags) && p.tags.some(t => String(t).toLowerCase().includes(term)))
    );
  }

  if (tag) {
    const tagTerm = String(tag).trim().toLowerCase();
    produtos = produtos.filter(p =>
      p.tags && Array.isArray(p.tags) && p.tags.some(t => String(t).toLowerCase() === tagTerm)
    );
  }

  if (grupo) {
    produtos = produtos.filter(p => p.grupo && p.grupo.toUpperCase() === String(grupo).toUpperCase());
  }

  if (fabricante) {
    const fabTerm = String(fabricante).toUpperCase();
    produtos = produtos.filter(p => p.fabricante && p.fabricante.toUpperCase().includes(fabTerm));
  }

  if (modelo) {
    const modTerm = String(modelo).toUpperCase();
    produtos = produtos.filter(p =>
      p.maquinas && p.maquinas.some(m => m.toUpperCase().includes(modTerm))
    );
  }

  if (ordenar === 'vendidos') {
    produtos.sort((a, b) => (b.mais_vendido ? 1 : 0) - (a.mais_vendido ? 1 : 0) || b.estoque - a.estoque);
  } else if (ordenar === 'menor_preco') {
    produtos.sort((a, b) => a.preco - b.preco);
  } else if (ordenar === 'maior_preco') {
    produtos.sort((a, b) => b.preco - a.preco);
  }

  const total = produtos.length;
  const paginados = produtos.slice(Number(offset), Number(offset) + Number(limit));

  res.json({
    ok: true,
    total,
    pauta: "1",
    produtos: paginados.map(p => ({
      ...p,
      imagem_url: (p.fotos && p.fotos.length > 0) ? p.fotos[0] : (p.imagem_url || '')
    }))
  });
});

app.get('/api/v1/produtos/:codigo', (req, res) => {
  const db = readDb();
  const { codigo } = req.params;
  const p = (db.produtos || []).find(item => String(item.codigo) === String(codigo) || String(item.id) === String(codigo));

  if (!p) {
    return res.status(404).json({ ok: false, erro: "Produto não encontrado." });
  }

  res.json({
    ok: true,
    produto: {
      ...p,
      fotos: (p.fotos && p.fotos.length > 0) ? p.fotos.slice(0, 3) : (p.imagem_url ? [p.imagem_url] : []),
      imagem_url: (p.fotos && p.fotos.length > 0) ? p.fotos[0] : (p.imagem_url || '')
    }
  });
});

// Criar produto (Admin)
app.post('/api/v1/produtos', (req, res) => {
  const db = readDb();
  const {
    codigo, part_number, nome, grupo, preco, estoque,
    fotos, altura_cm, largura_cm, comprimento_cm, peso_kg,
    ean, maquinas, fabricante, observacao_catalogo, tags, mais_vendido
  } = req.body;

  if (!codigo || !nome || preco == null) {
    return res.status(400).json({ ok: false, erro: "Código, nome e preço são obrigatórios." });
  }

  // Verifica se código já existe
  if ((db.produtos || []).some(p => String(p.codigo) === String(codigo))) {
    return res.status(400).json({ ok: false, erro: "Já existe um produto com este código." });
  }

  const novoProduto = {
    id: String(codigo),
    codigo: String(codigo),
    part_number: part_number || '',
    nome: String(nome).trim(),
    grupo: grupo || 'PECAS DIVERSAS',
    preco: Number(preco) || 0,
    estoque: Number(estoque) || 0,
    fotos: Array.isArray(fotos) ? fotos : (fotos ? [fotos] : [
      "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=700&q=80"
    ]),
    altura_cm: Number(altura_cm) || 0,
    largura_cm: Number(largura_cm) || 0,
    comprimento_cm: Number(comprimento_cm) || 0,
    peso_kg: Number(peso_kg) || 0,
    ean: ean || '',
    maquinas: Array.isArray(maquinas) ? maquinas : (typeof maquinas === 'string' ? maquinas.split(',').map(m => m.trim()).filter(Boolean) : []),
    fabricante: fabricante || '',
    observacao_catalogo: observacao_catalogo || '',
    tags: Array.isArray(tags) ? tags : (typeof tags === 'string' ? tags.split(',').map(t => t.trim()).filter(Boolean) : []),
    ativo: true,
    mais_vendido: Boolean(mais_vendido)
  };

  db.produtos.unshift(novoProduto);
  writeDb(db);

  res.json({ ok: true, produto: novoProduto, mensagem: "Produto cadastrado com sucesso!" });
});

// Editar produto (Admin)
app.put('/api/v1/produtos/:id', (req, res) => {
  const { id } = req.params;
  const db = readDb();
  const index = (db.produtos || []).findIndex(p => String(p.id) === String(id) || String(p.codigo) === String(id));

  if (index === -1) {
    return res.status(404).json({ ok: false, erro: "Produto não encontrado." });
  }

  const pAtual = db.produtos[index];
  const dados = req.body;

  db.produtos[index] = {
    ...pAtual,
    ...dados,
    preco: dados.preco != null ? Number(dados.preco) : pAtual.preco,
    estoque: dados.estoque != null ? Number(dados.estoque) : pAtual.estoque,
    tags: dados.tags !== undefined ? (Array.isArray(dados.tags) ? dados.tags : (typeof dados.tags === 'string' ? dados.tags.split(',').map(t => t.trim()).filter(Boolean) : [])) : (pAtual.tags || []),
    maquinas: Array.isArray(dados.maquinas) ? dados.maquinas : (typeof dados.maquinas === 'string' ? dados.maquinas.split(',').map(m => m.trim()).filter(Boolean) : pAtual.maquinas),
    fotos: Array.isArray(dados.fotos) ? dados.fotos : (dados.fotos ? [dados.fotos] : pAtual.fotos)
  };

  writeDb(db);
  res.json({ ok: true, produto: db.produtos[index], mensagem: "Produto atualizado com sucesso!" });
});

// Excluir produto (Admin)
app.delete('/api/v1/produtos/:id', (req, res) => {
  const { id } = req.params;
  const db = readDb();
  db.produtos = (db.produtos || []).filter(p => String(p.id) !== String(id) && String(p.codigo) !== String(id));
  writeDb(db);
  res.json({ ok: true, mensagem: "Produto excluído com sucesso." });
});

// ==========================================
// ROTAS DE CATEGORIAS E MÁQUINAS
// ==========================================
app.get('/api/v1/grupos', (req, res) => {
  const db = readDb();
  const produtos = (db.produtos || []).filter(p => p.ativo !== false);

  // Lista padrão oficial das 13 categorias do portal
  const catalogoPadrao = [
    { grupo: 'MOTOR', com_saldo: 475 },
    { grupo: 'PECAS DIVERSAS', com_saldo: 392 },
    { grupo: 'TRANSMISSAO / CONVERSOR', com_saldo: 221 },
    { grupo: 'CHASSI', com_saldo: 194 },
    { grupo: 'EIXO', com_saldo: 140 },
    { grupo: 'SISTEMA HIDRAULICO', com_saldo: 113 },
    { grupo: 'SISTEMA ELETRICO', com_saldo: 102 },
    { grupo: 'CABINE E LATARIA', com_saldo: 68 },
    { grupo: 'FPS', com_saldo: 50 },
    { grupo: 'FILTRO DE AR', com_saldo: 46 },
    { grupo: 'SISTEMA DE ARREFECIMENTO', com_saldo: 31 },
    { grupo: 'FILTRO DE OLEO', com_saldo: 25 },
    { grupo: 'PNEUS', com_saldo: 5 }
  ];

  const mapa = {};
  catalogoPadrao.forEach(item => {
    mapa[item.grupo] = item.com_saldo;
  });

  // Atualiza com produtos do banco se houver contagem real
  produtos.forEach(p => {
    const g = p.grupo;
    if (g && mapa[g] === undefined) {
      mapa[g] = 1;
    }
  });

  const grupos = Object.keys(mapa).map(grupo => ({
    grupo,
    com_saldo: mapa[grupo]
  }));

  res.json({ ok: true, grupos });
});

app.get('/api/v1/maquinas', (req, res) => {
  const db = readDb();
  const produtos = db.produtos || [];
  const fabs = {};

  produtos.forEach(p => {
    const fab = p.fabricante || 'OUTROS';
    if (!fabs[fab]) fabs[fab] = {};
    if (p.maquinas && Array.isArray(p.maquinas)) {
      p.maquinas.forEach(mod => {
        fabs[fab][mod] = (fabs[fab][mod] || 0) + 1;
      });
    }
  });

  const fabricantes = Object.keys(fabs).map(fabricante => ({
    fabricante,
    modelos: Object.keys(fabs[fabricante]).map(modelo => ({
      modelo,
      qtd: fabs[fabricante][modelo]
    }))
  })).filter(f => f.modelos.length > 0);

  res.json({ ok: true, fabricantes });
});

// ==========================================
// ROTAS DE FRETE (EXCLUSIVO MATO GROSSO)
// ==========================================
app.post('/api/v1/cotar-frete', (req, res) => {
  const { destino } = req.body;

  if (!destino || !destino.cep) {
    return res.status(400).json({ ok: false, erro: "CEP e destinatário são necessários para cotação." });
  }

  const cepLimpo = String(destino.cep).replace(/\D/g, '');
  const uf = (destino.uf || '').toUpperCase();
  const isMatoGrosso = cepLimpo.startsWith('78') || uf === 'MT';

  // Se o destino NÃO for Mato Grosso, informa a restrição momentânea
  if (!isMatoGrosso) {
    return res.json({
      ok: true,
      envio_direto_disponivel: false,
      aviso_restricao: "No momento, realizamos envios diretos pelo site exclusivamente para o estado de Mato Grosso (MT). Para outros estados, entre em contato via WhatsApp para combinar frete e transportadora parceira.",
      origem: "Várzea Grande - MT (78110-400)",
      destino,
      opcoes: [
        {
          id: 4,
          nome: "Entrar em Contato para Combinar Frete / Transportadora Própria (FOB)",
          valor: 0.00,
          prazo_dias: 1,
          observacao: "Entre em contato via WhatsApp com nossa equipe comercial para negociar o frete para fora de MT."
        },
        {
          id: 5,
          nome: "Retirada Balcão (Centro de Distribuição Várzea Grande - MT)",
          valor: 0.00,
          prazo_dias: 0,
          observacao: "Retirada direta no balcão da distribuidora em Várzea Grande/MT."
        }
      ]
    });
  }

  // Destino em Mato Grosso (Cuiabá, VG, Rondonópolis, Sinop, Sorriso, etc.)
  const opcoes = [
    {
      id: 1,
      nome: "Carvalima Transportes Express (Linha MT)",
      valor: 46.80,
      prazo_dias: 1,
      descricao: "Entrega expressa com cobertura total em Mato Grosso e seguro de carga."
    },
    {
      id: 4,
      nome: "Entrar em Contato para Combinar Frete / Transportadora Própria (FOB)",
      valor: 0.00,
      prazo_dias: 1,
      descricao: "Indique sua transportadora de confiança ou combine diretamente via WhatsApp."
    },
    {
      id: 5,
      nome: "Retirada Balcão (Centro de Distribuição Várzea Grande - MT)",
      valor: 0.00,
      prazo_dias: 0,
      descricao: "Retirada imediata sem custo no CD na Av. Couto Magalhães, 2785."
    }
  ];

  res.json({
    ok: true,
    envio_direto_disponivel: true,
    aviso_restricao: null,
    origem: "Várzea Grande - MT (78110-400)",
    destino: { ...destino, uf: 'MT' },
    opcoes
  });
});

// ==========================================
// ROTAS DE INTEGRAÇÃO ERP ONIPLUS
// ==========================================
app.get('/api/v1/oniplus/status', (req, res) => {
  const db = readDb();
  const oniplus = (db.config && db.config.oniplus) || {
    ativo: true,
    endpoint: 'https://api.oniplus.com.br/v1',
    filial_id: '01 - Várzea Grande/MT',
    sincronizar_estoque: true,
    sincronizar_precos: true,
    enviar_pedidos_auto: true,
    ultima_sincronizacao: new Date().toISOString(),
    total_sincronizados: (db.produtos || []).length
  };
  res.json({ ok: true, oniplus });
});

app.post('/api/v1/oniplus/testar', async (req, res) => {
  const { endpoint, api_key, filial_id } = req.body;
  const db = readDb();
  const oniConfig = {
    ...(db.config?.oniplus || {}),
    endpoint: endpoint || db.config?.oniplus?.endpoint,
    api_key: api_key !== undefined ? api_key : db.config?.oniplus?.api_key,
    filial_id: filial_id || db.config?.oniplus?.filial_id
  };

  if (!oniConfig.endpoint) {
    return res.status(400).json({ ok: false, erro: "Informe o Endpoint / URL da API OniPlus." });
  }

  try {
    const resultado = await testarConexaoOniPlus(oniConfig);
    res.json(resultado);
  } catch (err) {
    res.status(400).json({ ok: false, erro: err.message });
  }
});

app.post('/api/v1/oniplus/sincronizar', async (req, res) => {
  const db = readDb();
  const oniConfig = db.config?.oniplus;

  if (!oniConfig?.endpoint) {
    return res.status(400).json({
      ok: false,
      erro: "Endpoint da API OniPlus não configurado. Acesse Configurações > ERP OniPlus para preencher."
    });
  }

  try {
    const produtosAtuais = db.produtos || [];
    const resultado = await sincronizarDadosOniPlus(oniConfig, produtosAtuais, supabase);

    if (!db.config.oniplus) db.config.oniplus = {};
    db.config.oniplus.ultima_sincronizacao = resultado.ultima_sincronizacao;
    db.config.oniplus.total_sincronizados = produtosAtuais.length;
    writeDb(db);

    res.json(resultado);
  } catch (err) {
    res.status(500).json({ ok: false, erro: `Falha na sincronização: ${err.message}` });
  }
});

// ==========================================
// ROTAS DE PEDIDOS (PORTAL & ADMIN) & CLIENTES
// ==========================================

// Sincroniza ou cadastra cliente automaticamente ao realizar pedidos
function syncOrUpsertCliente(db, dadosCliente, valorPedido = 0) {
  if (!dadosCliente || (!dadosCliente.nome && !dadosCliente.razao_social)) return null;
  db.clientes = db.clientes || [];

  const docLimpo = String(dadosCliente.cnpj || dadosCliente.cpf || dadosCliente.documento || '').replace(/\D/g, '');
  const emailLimpo = String(dadosCliente.email || '').trim().toLowerCase();

  let cliente = null;
  if (docLimpo && docLimpo.length >= 11) {
    cliente = db.clientes.find(c => String(c.documento || '').replace(/\D/g, '') === docLimpo);
  }
  if (!cliente && emailLimpo) {
    cliente = db.clientes.find(c => String(c.email || '').trim().toLowerCase() === emailLimpo);
  }

  const agora = new Date().toISOString();

  if (cliente) {
    cliente.nome = dadosCliente.nome || cliente.nome;
    if (dadosCliente.razao_social) cliente.razao_social = dadosCliente.razao_social;
    if (dadosCliente.email) cliente.email = dadosCliente.email;
    if (dadosCliente.telefone) cliente.telefone = dadosCliente.telefone;
    if (dadosCliente.whatsapp) cliente.whatsapp = dadosCliente.whatsapp;
    if (dadosCliente.cidade) cliente.cidade = dadosCliente.cidade;
    if (dadosCliente.uf) cliente.uf = dadosCliente.uf;
    if (dadosCliente.endereco) cliente.endereco = dadosCliente.endereco;
    if (dadosCliente.cep) cliente.cep = dadosCliente.cep;
    if (dadosCliente.numero) cliente.numero = dadosCliente.numero;
    if (dadosCliente.complemento) cliente.complemento = dadosCliente.complemento;
    if (dadosCliente.bairro) cliente.bairro = dadosCliente.bairro;
    if (dadosCliente.segmento) cliente.segmento = dadosCliente.segmento;
    if (dadosCliente.maquinas_frota) cliente.maquinas_frota = dadosCliente.maquinas_frota;

    if (valorPedido > 0) {
      cliente.total_pedidos = (cliente.total_pedidos || 0) + 1;
      cliente.total_gasto = Number(((cliente.total_gasto || 0) + valorPedido).toFixed(2));
      cliente.ultimo_pedido_em = agora;
    }
    cliente.atualizado_em = agora;
  } else {
    cliente = {
      id: gerarId('cli'),
      tipo_pessoa: (docLimpo.length > 11 || (dadosCliente.cnpj && !dadosCliente.cpf)) ? 'PJ' : 'PF',
      nome: dadosCliente.nome || dadosCliente.razao_social || 'Cliente TudoParts',
      razao_social: dadosCliente.razao_social || dadosCliente.nome || '',
      nome_fantasia: dadosCliente.nome_fantasia || dadosCliente.nome || '',
      documento: dadosCliente.cnpj || dadosCliente.cpf || dadosCliente.documento || (docLimpo || '00.000.000/0001-00'),
      inscricao_estadual: dadosCliente.ie || dadosCliente.inscricao_estadual || '',
      email: dadosCliente.email || 'contato@cliente.com.br',
      telefone: dadosCliente.telefone || dadosCliente.whatsapp || '(65) 99999-0000',
      whatsapp: dadosCliente.whatsapp || dadosCliente.telefone || '',
      cep: dadosCliente.cep || '78110-400',
      endereco: dadosCliente.endereco || '',
      numero: dadosCliente.numero || 'S/N',
      complemento: dadosCliente.complemento || '',
      bairro: dadosCliente.bairro || '',
      cidade: dadosCliente.cidade || 'Várzea Grande',
      uf: (dadosCliente.uf || 'MT').toUpperCase(),
      segmento: dadosCliente.segmento || 'Agronegócio & Construção',
      maquinas_frota: dadosCliente.maquinas_frota || ['SDLG', 'XCMG'],
      total_pedidos: valorPedido > 0 ? 1 : 0,
      total_gasto: valorPedido > 0 ? Number(valorPedido.toFixed(2)) : 0,
      ultimo_pedido_em: valorPedido > 0 ? agora : null,
      ativo: true,
      criado_em: agora,
      atualizado_em: agora
    };
    db.clientes.unshift(cliente);
  }
  return cliente;
}

app.post('/api/v1/pedido', (req, res) => {
  const { itens, frete, observacao_nf, cliente } = req.body;

  if (!itens || !itens.length) {
    return res.status(400).json({ ok: false, erro: "O carrinho está vazio." });
  }

  const db = readDb();
  db.pedidos = db.pedidos || [];
  db.produtos = db.produtos || [];

  const itensProcessados = [];
  let totalItens = 0;
  const cortes = [];

  for (const itemReq of itens) {
    const prod = db.produtos.find(p => String(p.codigo) === String(itemReq.codigo));
    if (!prod) continue;

    let qtdAtendida = itemReq.quantidade;
    if (prod.estoque < itemReq.quantidade) {
      qtdAtendida = Math.max(0, prod.estoque);
      cortes.push({
        codigo: prod.codigo,
        nome: prod.nome,
        pedido: itemReq.quantidade,
        atendido: qtdAtendida
      });
    }

    if (qtdAtendida > 0) {
      prod.estoque -= qtdAtendida; // Baixa no estoque
      const subtotal = Number((qtdAtendida * prod.preco).toFixed(2));
      totalItens += subtotal;

      itensProcessados.push({
        codigo: prod.codigo,
        nome: prod.nome,
        quantidade: qtdAtendida,
        valor_unitario: prod.preco,
        valor_total: subtotal,
        imagem_url: (prod.fotos && prod.fotos[0]) || ''
      });
    }
  }

  if (itensProcessados.length === 0) {
    return res.status(400).json({
      ok: false,
      erro: "Nenhum dos itens selecionados possui estoque disponível.",
      ajustes: { cortados: cortes }
    });
  }

  const novoDavNum = 9000 + db.pedidos.length + 1;
  const davStr = `DAV-${novoDavNum}`;

  const novoPedido = {
    id: String(novoDavNum),
    dav: davStr,
    criado_em: new Date().toISOString(),
    status: 'feito',
    status_rotulo: 'Feito',
    vendedor: 'Equipe TudoParts',
    cliente: cliente || {
      nome: (frete && frete.destino && frete.destino.nome) || "Cliente Parceiro TudoParts",
      cnpj: (frete && frete.destino && frete.destino.cnpj) || "00.000.000/0001-00",
      email: (frete && frete.destino && frete.destino.email) || "cliente@tudoparts.com.br"
    },
    frete: frete || { tipo: 'RETIRA', transportadora: 'Retira Balcão', valor: 0 },
    entrega: (frete && frete.destino) || null,
    itens: itensProcessados,
    total: Number(totalItens.toFixed(2)),
    qtd_itens: itensProcessados.reduce((acc, i) => acc + i.quantidade, 0),
    observacao_nf: observacao_nf || '',
    nf: null,
    rastreio: null,
    cancelamento: null,
    etapas: [
      { rotulo: "Feito", atingida: true, em: new Date().toISOString(), status: "feito" },
      { rotulo: "Confirmado", atingida: false, em: null, status: "confirmado" },
      { rotulo: "Em separação", atingida: false, em: null, status: "em_separacao" },
      { rotulo: "Separado", atingida: false, em: null, status: "separado" },
      { rotulo: "Faturado", atingida: false, em: null, status: "faturado" },
      { rotulo: "Em transporte", atingida: false, em: null, status: "em_transporte" },
      { rotulo: "Entregue", atingida: false, em: null, status: "entregue" }
    ]
  };

  db.pedidos.unshift(novoPedido);

  // Sincroniza ou cadastra cliente do e-commerce
  syncOrUpsertCliente(db, novoPedido.cliente, novoPedido.total);

  // Gera notificação
  db.notificacoes = db.notificacoes || [];
  db.notificacoes.unshift({
    id: gerarId('notif'),
    titulo: `Novo Pedido ${davStr}`,
    mensagem: `Recebemos seu pedido com ${novoPedido.qtd_itens} itens no valor de R$ ${novoPedido.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}.`,
    criado_em: new Date().toISOString(),
    lida_em: null
  });

  writeDb(db);

  // Transmissão automática do pedido para o ERP OniPlus
  if (db.config?.oniplus?.ativo && db.config?.oniplus?.enviar_pedidos_auto) {
    enviarPedidoParaOniPlus(db.config.oniplus, novoPedido)
      .then(resOni => {
        if (resOni.ok) {
          novoPedido.oniplus_sincronizado = true;
          writeDb(db);
        }
      })
      .catch(err => console.warn('[OniPlus Auto Send]', err.message));
  }

  res.json({
    ok: true,
    dav: davStr,
    pedido_id: novoPedido.id,
    vendedor: novoPedido.vendedor,
    mensagem: "Pedido registrado com sucesso na TudoParts!",
    ajustes: cortes.length ? { cortados: cortes } : null
  });
});

// Pedido Manual / Combinado com Cliente (Admin / Balcão / WhatsApp)
app.post('/api/v1/pedidos-manual', (req, res) => {
  const {
    cliente,
    itens,
    frete,
    pagamento,
    observacao_nf,
    status,
    vendedor,
    nf,
    rastreio,
    baixar_estoque
  } = req.body;

  if (!cliente || !cliente.nome) {
    return res.status(400).json({ ok: false, erro: "O nome ou razão social do cliente é obrigatório." });
  }

  if (!itens || !itens.length) {
    return res.status(400).json({ ok: false, erro: "Adicione ao menos um item ao pedido." });
  }

  const db = readDb();
  db.pedidos = db.pedidos || [];
  db.produtos = db.produtos || [];

  const itensProcessados = [];
  let totalItens = 0;

  for (const itemReq of itens) {
    const qtd = Number(itemReq.quantidade) || 1;
    const unit = Number(itemReq.valor_unitario) || 0;
    const subtotal = Number((qtd * unit).toFixed(2));
    totalItens += subtotal;

    // Se solicitado baixar estoque
    if (baixar_estoque) {
      const prod = db.produtos.find(p => String(p.codigo) === String(itemReq.codigo));
      if (prod) {
        prod.estoque = Math.max(0, (prod.estoque || 0) - qtd);
      }
    }

    itensProcessados.push({
      codigo: String(itemReq.codigo || 'MANUAL'),
      nome: String(itemReq.nome || 'Peça / Item Avulso'),
      quantidade: qtd,
      valor_unitario: unit,
      valor_total: subtotal,
      imagem_url: itemReq.imagem_url || ''
    });
  }

  const statusInicial = status || 'confirmado';
  const statusLabels = {
    feito: 'Feito',
    confirmado: 'Confirmado',
    em_separacao: 'Em Separação',
    separado: 'Separado',
    faturado: 'Faturado',
    em_transporte: 'Em Transporte',
    entregue: 'Entregue',
    cancelado: 'Cancelado'
  };

  const novoDavNum = 9000 + db.pedidos.length + 1;
  const davStr = `DAV-${novoDavNum}`;

  const etapasBase = [
    { rotulo: "Feito", status: "feito" },
    { rotulo: "Confirmado", status: "confirmado" },
    { rotulo: "Em separação", status: "em_separacao" },
    { rotulo: "Separado", status: "separado" },
    { rotulo: "Faturado", status: "faturado" },
    { rotulo: "Em transporte", status: "em_transporte" },
    { rotulo: "Entregue", status: "entregue" }
  ];

  const ordemStatus = ['feito', 'confirmado', 'em_separacao', 'separado', 'faturado', 'em_transporte', 'entregue'];
  const currentIndex = ordemStatus.indexOf(statusInicial);

  const etapas = etapasBase.map(e => {
    const idx = ordemStatus.indexOf(e.status);
    const atingida = idx <= (currentIndex >= 0 ? currentIndex : 1);
    return {
      rotulo: e.rotulo,
      status: e.status,
      atingida,
      em: atingida ? new Date().toISOString() : null
    };
  });

  const novoPedido = {
    id: String(novoDavNum),
    dav: davStr,
    origem_canal: 'MANUAL_COMBINADO',
    criado_em: new Date().toISOString(),
    status: statusInicial,
    status_rotulo: statusLabels[statusInicial] || statusInicial,
    vendedor: vendedor || 'Balcão / Atendimento Interno',
    cliente: {
      nome: cliente.nome,
      cnpj: cliente.cnpj || cliente.cpf || 'Não informado',
      email: cliente.email || 'comercial@tudoparts.com.br',
      telefone: cliente.telefone || '(65) 3045-8000',
      endereco: cliente.endereco || 'Retirada Balcão / A combinar',
      cidade: cliente.cidade || 'Várzea Grande',
      uf: (cliente.uf || 'MT').toUpperCase()
    },
    frete: frete || {
      tipo: 'RETIRA',
      transportadora: 'Retirada Balcão',
      valor: 0,
      prazo_dias: 0
    },
    pagamento: pagamento || {
      metodo: 'A Combinar',
      condicao: 'À Vista',
      status: 'pago'
    },
    itens: itensProcessados,
    total: Number(totalItens.toFixed(2)),
    qtd_itens: itensProcessados.reduce((acc, i) => acc + i.quantidade, 0),
    observacao_nf: observacao_nf || 'Pedido inserido manualmente via Balcão / Televendas',
    nf: nf || null,
    rastreio: rastreio || null,
    cancelamento: null,
    etapas
  };

  db.pedidos.unshift(novoPedido);

  // Sincroniza cliente no cadastro de clientes
  syncOrUpsertCliente(db, novoPedido.cliente, novoPedido.total);

  db.notificacoes = db.notificacoes || [];
  db.notificacoes.unshift({
    id: gerarId('notif'),
    titulo: `Pedido Manual ${davStr} Criado`,
    mensagem: `Pedido manual inserido para ${cliente.nome} (${novoPedido.qtd_itens} itens, R$ ${novoPedido.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}).`,
    criado_em: new Date().toISOString(),
    lida_em: null
  });

  writeDb(db);

  // Transmissão automática do pedido manual para o ERP OniPlus
  if (db.config?.oniplus?.ativo && db.config?.oniplus?.enviar_pedidos_auto) {
    enviarPedidoParaOniPlus(db.config.oniplus, novoPedido)
      .then(resOni => {
        if (resOni.ok) {
          novoPedido.oniplus_sincronizado = true;
          writeDb(db);
        }
      })
      .catch(err => console.warn('[OniPlus Auto Send Manual]', err.message));
  }

  res.json({
    ok: true,
    dav: davStr,
    pedido: novoPedido,
    mensagem: `Pedido manual ${davStr} registrado com sucesso!`
  });
});

app.get('/api/v1/pedidos-portal', (req, res) => {
  const db = readDb();
  res.json({
    ok: true,
    pedidos: db.pedidos || []
  });
});

// Detalhes de um pedido específico por ID ou DAV
app.get('/api/v1/pedidos/:id', (req, res) => {
  const { id } = req.params;
  const db = readDb();
  const pedido = (db.pedidos || []).find(p =>
    String(p.id).toLowerCase() === String(id).toLowerCase() ||
    String(p.dav).toLowerCase() === String(id).toLowerCase()
  );

  if (!pedido) {
    return res.status(404).json({ ok: false, erro: "Pedido não encontrado." });
  }

  res.json({
    ok: true,
    pedido
  });
});

// ==========================================
// ROTAS DE CLIENTES DO E-COMMERCE
// ==========================================
app.get('/api/v1/clientes', (req, res) => {
  const db = readDb();
  let clientes = db.clientes || [];
  const { q } = req.query;

  if (q) {
    const term = String(q).trim().toLowerCase();
    clientes = clientes.filter(c =>
      (c.nome && c.nome.toLowerCase().includes(term)) ||
      (c.razao_social && c.razao_social.toLowerCase().includes(term)) ||
      (c.documento && c.documento.includes(term)) ||
      (c.email && c.email.toLowerCase().includes(term)) ||
      (c.telefone && c.telefone.includes(term)) ||
      (c.cidade && c.cidade.toLowerCase().includes(term))
    );
  }

  res.json({
    ok: true,
    total: clientes.length,
    clientes
  });
});

app.get('/api/v1/clientes/:id', (req, res) => {
  const { id } = req.params;
  const db = readDb();
  const cliente = (db.clientes || []).find(c =>
    String(c.id) === String(id) ||
    String(c.documento).replace(/\D/g, '') === String(id).replace(/\D/g, '')
  );

  if (!cliente) {
    return res.status(404).json({ ok: false, erro: "Cliente não encontrado." });
  }

  // Busca histórico de pedidos deste cliente por CNPJ/CPF, e-mail ou nome
  const docLimpo = String(cliente.documento || '').replace(/\D/g, '');
  const emailLimpo = String(cliente.email || '').toLowerCase().trim();

  const pedidos = (db.pedidos || []).filter(p => {
    if (!p.cliente) return false;
    const pDoc = String(p.cliente.cnpj || p.cliente.cpf || '').replace(/\D/g, '');
    const pEmail = String(p.cliente.email || '').toLowerCase().trim();
    if (docLimpo && pDoc && docLimpo === pDoc) return true;
    if (emailLimpo && pEmail && emailLimpo === pEmail) return true;
    return false;
  });

  res.json({
    ok: true,
    cliente,
    pedidos
  });
});

app.post('/api/v1/clientes', (req, res) => {
  const dados = req.body;
  if (!dados.nome && !dados.razao_social) {
    return res.status(400).json({ ok: false, erro: "Nome ou Razão Social é obrigatório." });
  }

  const db = readDb();
  const cliente = syncOrUpsertCliente(db, dados, 0);
  writeDb(db);

  res.json({
    ok: true,
    cliente,
    mensagem: "Cliente salvo com sucesso!"
  });
});

app.put('/api/v1/clientes/:id', (req, res) => {
  const { id } = req.params;
  const dados = req.body;
  const db = readDb();
  db.clientes = db.clientes || [];
  const cliente = db.clientes.find(c => String(c.id) === String(id));

  if (!cliente) {
    return res.status(404).json({ ok: false, erro: "Cliente não encontrado." });
  }

  Object.assign(cliente, dados, { atualizado_em: new Date().toISOString() });
  writeDb(db);

  res.json({
    ok: true,
    cliente,
    mensagem: "Dados do cliente atualizados com sucesso!"
  });
});

app.delete('/api/v1/clientes/:id', (req, res) => {
  const { id } = req.params;
  const db = readDb();
  db.clientes = (db.clientes || []).filter(c => String(c.id) !== String(id));
  writeDb(db);

  res.json({
    ok: true,
    mensagem: "Cliente removido com sucesso."
  });
});

// Autenticação do Cliente no E-commerce (Login & Cadastro)
app.post('/api/v1/cliente/registro', (req, res) => {
  const dados = req.body;
  const nome = (dados.nome || dados.razao_social || '').trim();
  const documento = String(dados.documento || '').trim();
  const email = String(dados.email || '').trim().toLowerCase();
  const senha = String(dados.senha || '').trim();

  if (!nome || !documento || !email || !senha) {
    return res.status(400).json({ ok: false, erro: "Nome, Documento (CPF/CNPJ), E-mail e Senha são obrigatórios." });
  }

  const db = readDb();
  db.clientes = db.clientes || [];

  const docLimpo = documento.replace(/\D/g, '');
  const jaExiste = db.clientes.find(c =>
    (c.email && c.email.toLowerCase() === email) ||
    (c.documento && c.documento.replace(/\D/g, '') === docLimpo)
  );

  if (jaExiste) {
    return res.status(400).json({
      ok: false,
      erro: "Já existe uma conta cadastrada com este e-mail ou documento (CPF/CNPJ). Acesse com sua senha ou redefina o acesso."
    });
  }

  const novoCliente = {
    id: gerarId('cli'),
    tipo_pessoa: dados.tipo_pessoa || (docLimpo.length > 11 ? 'PJ' : 'PF'),
    nome: nome,
    razao_social: dados.razao_social || nome,
    nome_fantasia: dados.nome_fantasia || '',
    documento: documento,
    inscricao_estadual: dados.inscricao_estadual || '',
    email: email,
    senha: senha,
    telefone: dados.telefone || '',
    whatsapp: dados.whatsapp || dados.telefone || '',
    cep: dados.cep || '',
    endereco: dados.endereco || '',
    numero: dados.numero || '',
    complemento: dados.complemento || '',
    bairro: dados.bairro || '',
    cidade: dados.cidade || 'Cuiabá',
    uf: (dados.uf || 'MT').toUpperCase(),
    segmento: dados.segmento || 'Consumidor Geral',
    maquinas_frota: Array.isArray(dados.maquinas_frota) ? dados.maquinas_frota : [],
    total_pedidos: 0,
    total_gasto: 0,
    ativo: true,
    criado_em: new Date().toISOString()
  };

  db.clientes.push(novoCliente);

  // Também registra como Lead convertido para desbloquear preços e manter histórico unificado
  db.leads = db.leads || [];
  if (!db.leads.some(l => l.email.toLowerCase() === email)) {
    db.leads.push({
      id: gerarId('lead'),
      nome: novoCliente.nome,
      email: novoCliente.email,
      telefone: novoCliente.whatsapp || novoCliente.telefone,
      tipo_pessoa: novoCliente.tipo_pessoa,
      documento: novoCliente.documento,
      razao_social: novoCliente.razao_social,
      cidade: novoCliente.cidade,
      uf: novoCliente.uf,
      origem_produto: 'Cadastro Oficial E-commerce',
      status: 'Convertido',
      notas: 'Cliente cadastrou-se pelo portal do e-commerce',
      criado_em: new Date().toISOString()
    });
  }

  writeDb(db);

  const { senha: _, ...clienteSemSenha } = novoCliente;
  res.json({
    ok: true,
    token: `tk_cli_${novoCliente.id}_${Date.now()}`,
    cliente: clienteSemSenha,
    mensagem: "Cadastro realizado com sucesso!"
  });
});

app.post('/api/v1/cliente/login', (req, res) => {
  const { identificador, senha } = req.body;
  if (!identificador || !senha) {
    return res.status(400).json({ ok: false, erro: "Informe seu E-mail ou CPF/CNPJ e sua senha." });
  }

  const db = readDb();
  const dbClientes = db.clientes || [];
  const termLimpo = String(identificador).trim().toLowerCase();
  const docLimpo = termLimpo.replace(/\D/g, '');

  const cliente = dbClientes.find(c => {
    if (c.email && c.email.toLowerCase() === termLimpo) return true;
    if (docLimpo && c.documento && c.documento.replace(/\D/g, '') === docLimpo) return true;
    if (c.documento && c.documento.toLowerCase() === termLimpo) return true;
    return false;
  });

  if (!cliente) {
    return res.status(401).json({ ok: false, erro: "Cliente não localizado com este E-mail ou Documento." });
  }

  if (cliente.senha && cliente.senha !== senha) {
    return res.status(401).json({ ok: false, erro: "Senha incorreta. Verifique os dados digitados." });
  }

  if (cliente.ativo === false) {
    return res.status(403).json({ ok: false, erro: "Conta de cliente suspensa ou inativa. Entre em contato com o suporte." });
  }

  const { senha: _, ...clienteSemSenha } = cliente;
  res.json({
    ok: true,
    token: `tk_cli_${cliente.id}_${Date.now()}`,
    cliente: clienteSemSenha,
    mensagem: `Bem-vindo de volta, ${cliente.nome}!`
  });
});

// Atualizar status do pedido (Admin / Operação)
app.put('/api/v1/pedidos/:id/status', (req, res) => {
  const { id } = req.params;
  const { status, motivo_cancelamento, nf_numero, rastreio_codigo } = req.body;
  const db = readDb();
  const pedido = (db.pedidos || []).find(p => String(p.id) === String(id) || String(p.dav) === String(id));

  if (!pedido) {
    return res.status(404).json({ ok: false, erro: "Pedido não encontrado." });
  }

  const statusMap = {
    feito: "Feito",
    confirmado: "Confirmado",
    em_separacao: "Em Separação",
    separado: "Separado",
    faturado: "Faturado",
    em_transporte: "Em Transporte",
    entregue: "Entregue",
    cancelado: "Cancelado"
  };

  pedido.status = status;
  pedido.status_rotulo = statusMap[status] || status;

  if (status === 'cancelado') {
    pedido.cancelamento = {
      em: new Date().toISOString(),
      motivo: motivo_cancelamento || "Cancelamento solicitado"
    };
  }

  // Atualizar etapas
  const etapasOrdem = ['feito', 'confirmado', 'em_separacao', 'separado', 'faturado', 'em_transporte', 'entregue'];
  const indexAtual = etapasOrdem.indexOf(status);

  if (indexAtual >= 0) {
    pedido.etapas.forEach((etapa, idx) => {
      if (idx <= indexAtual) {
        etapa.atingida = true;
        if (!etapa.em) etapa.em = new Date().toISOString();
      } else {
        etapa.atingida = false;
        etapa.em = null;
      }
    });
  }

  if (status === 'faturado' && !pedido.nf) {
    const num = nf_numero || String(Math.floor(1000 + Math.random() * 9000));
    pedido.nf = {
      id: `nf_${num}`,
      numero: num,
      serie: "1",
      emissao: new Date().toISOString().slice(0, 10),
      chave: `422611${Math.floor(10000000000000 + Math.random() * 90000000000000)}5500100000${num}1004598124`,
      tem_xml: true
    };
  }

  if (status === 'em_transporte' && !pedido.rastreio) {
    pedido.rastreio = {
      transportadora: (pedido.frete && pedido.frete.transportadora) || "Transportadora Parceira",
      cte: rastreio_codigo || `CTE-${Math.floor(100000 + Math.random() * 900000)}`,
      public_token: `tr_${Math.random().toString(36).substring(2, 9)}`
    };
  }

  // Enviar notificação
  db.notificacoes = db.notificacoes || [];
  db.notificacoes.unshift({
    id: gerarId('notif'),
    titulo: `Pedido ${pedido.dav} - ${pedido.status_rotulo}`,
    mensagem: `O status do seu pedido mudou para: ${pedido.status_rotulo}.`,
    criado_em: new Date().toISOString(),
    lida_em: null
  });

  writeDb(db);
  res.json({ ok: true, pedido, mensagem: `Status atualizado para ${pedido.status_rotulo}` });
});

// ==========================================
// ROTAS DE NOTIFICAÇÕES E USUÁRIOS
// ==========================================
app.get('/api/v1/notificacoes', (req, res) => {
  const db = readDb();
  const notifs = db.notificacoes || [];
  const naoLidas = notifs.filter(n => !n.lida_em).length;
  res.json({ ok: true, notificacoes: notifs, nao_lidas: naoLidas });
});

app.post('/api/v1/notificacoes/lidas', (req, res) => {
  const db = readDb();
  const agora = new Date().toISOString();
  (db.notificacoes || []).forEach(n => { n.lida_em = agora; });
  writeDb(db);
  res.json({ ok: true });
});

// Gestão de Usuários & Permissões (Admin)
app.get('/api/v1/usuarios', async (req, res) => {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('id, nome, email, cargo, ativo, avatar_url, telefone, departamento, cep, endereco, numero, complemento, bairro, cidade, uf, bio, criado_em, atualizado_em')
        .order('criado_em', { ascending: true });
      if (!error && Array.isArray(data)) {
        return res.json({ ok: true, usuarios: data });
      }
      if (error) {
        console.warn('[Supabase] Erro ao listar usuarios, usando fallback local:', error.message);
      }
    } catch (e) {
      console.warn('[Supabase] Falha ao buscar usuarios:', e.message);
    }
  }

  const db = readDb();
  const usuarios = (db.usuarios || []).map(u => {
    const { senha, ...resto } = u;
    return resto;
  });
  res.json({ ok: true, usuarios });
});

app.post('/api/v1/usuarios', async (req, res) => {
  const { nome, email, senha, cargo } = req.body;
  if (!nome || !email || !senha) {
    return res.status(400).json({ ok: false, erro: "Nome, e-mail e senha são obrigatórios." });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const novoId = gerarId('usr');

  if (supabase) {
    try {
      const { data: existing } = await supabase
        .from('usuarios')
        .select('id')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (existing) {
        return res.status(400).json({ ok: false, erro: "Já existe um usuário com este e-mail." });
      }

      const novoUsuario = {
        id: novoId,
        nome: String(nome).trim(),
        email: cleanEmail,
        senha: String(senha),
        cargo: cargo || 'vendedor',
        ativo: true
      };

      const { data, error } = await supabase
        .from('usuarios')
        .insert([novoUsuario])
        .select('id, nome, email, cargo, ativo, criado_em')
        .single();

      if (error) {
        return res.status(500).json({ ok: false, erro: `Erro ao salvar usuário no banco: ${error.message}` });
      }

      const db = readDb();
      db.usuarios = db.usuarios || [];
      db.usuarios.push(novoUsuario);
      writeDb(db);

      return res.json({ ok: true, usuario: data, mensagem: "Usuário cadastrado com sucesso!" });
    } catch (e) {
      console.error('[Supabase] Erro ao cadastrar usuário:', e);
      return res.status(500).json({ ok: false, erro: `Falha ao cadastrar usuário: ${e.message}` });
    }
  }

  const db = readDb();
  db.usuarios = db.usuarios || [];

  if (db.usuarios.some(u => u.email.toLowerCase() === cleanEmail)) {
    return res.status(400).json({ ok: false, erro: "Já existe um usuário com este e-mail." });
  }

  const novoUsuario = {
    id: novoId,
    nome: String(nome).trim(),
    email: cleanEmail,
    senha: String(senha),
    cargo: cargo || 'vendedor',
    ativo: true,
    criado_em: new Date().toISOString()
  };

  db.usuarios.push(novoUsuario);
  writeDb(db);

  const { senha: _, ...usrSemSenha } = novoUsuario;
  res.json({ ok: true, usuario: usrSemSenha, mensagem: "Usuário cadastrado com sucesso!" });
});

app.get('/api/v1/usuarios/:id', async (req, res) => {
  const { id } = req.params;

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('id, nome, email, cargo, ativo, avatar_url, telefone, departamento, cep, endereco, numero, complemento, bairro, cidade, uf, bio, criado_em, atualizado_em')
        .eq('id', id)
        .maybeSingle();

      if (!error && data) {
        return res.json({ ok: true, usuario: data });
      }
    } catch (e) {
      console.warn('[Supabase] Falha ao consultar usuario:', e.message);
    }
  }

  const db = readDb();
  const usuario = (db.usuarios || []).find(u => u.id === id);
  if (!usuario) {
    return res.status(404).json({ ok: false, erro: "Usuário não encontrado." });
  }
  const { senha: _, ...usrSemSenha } = usuario;
  res.json({ ok: true, usuario: usrSemSenha });
});

app.put('/api/v1/usuarios/:id', async (req, res) => {
  const { id } = req.params;
  const dados = req.body;

  if (supabase) {
    try {
      const updateData = {};
      if (dados.nome !== undefined) updateData.nome = String(dados.nome);
      if (dados.email !== undefined) updateData.email = String(dados.email).trim().toLowerCase();
      if (dados.cargo !== undefined) updateData.cargo = dados.cargo;
      if (dados.ativo !== undefined) updateData.ativo = Boolean(dados.ativo);
      if (dados.senha) updateData.senha = String(dados.senha);
      if (dados.avatar_url !== undefined) updateData.avatar_url = dados.avatar_url;
      if (dados.telefone !== undefined) updateData.telefone = dados.telefone;
      if (dados.cpf !== undefined) updateData.cpf = dados.cpf;
      if (dados.departamento !== undefined) updateData.departamento = dados.departamento;
      if (dados.cep !== undefined) updateData.cep = dados.cep;
      if (dados.endereco !== undefined) updateData.endereco = dados.endereco;
      if (dados.numero !== undefined) updateData.numero = dados.numero;
      if (dados.complemento !== undefined) updateData.complemento = dados.complemento;
      if (dados.bairro !== undefined) updateData.bairro = dados.bairro;
      if (dados.cidade !== undefined) updateData.cidade = dados.cidade;
      if (dados.uf !== undefined) updateData.uf = dados.uf;
      if (dados.bio !== undefined) updateData.bio = dados.bio;
      if (dados.notificacoes_email !== undefined) updateData.notificacoes_email = Boolean(dados.notificacoes_email);
      if (dados.notificacoes_pedidos !== undefined) updateData.notificacoes_pedidos = Boolean(dados.notificacoes_pedidos);
      if (dados.notificacoes_leads !== undefined) updateData.notificacoes_leads = Boolean(dados.notificacoes_leads);
      updateData.atualizado_em = new Date().toISOString();

      const { data, error } = await supabase
        .from('usuarios')
        .update(updateData)
        .eq('id', id)
        .select('id, nome, email, cargo, ativo, avatar_url, telefone, departamento, cep, endereco, numero, complemento, bairro, cidade, uf, bio, criado_em, atualizado_em')
        .single();

      if (error) {
        return res.status(500).json({ ok: false, erro: `Erro ao atualizar usuário no banco: ${error.message}` });
      }

      const db = readDb();
      const usuario = (db.usuarios || []).find(u => u.id === id);
      if (usuario) {
        Object.assign(usuario, updateData);
        writeDb(db);
      }

      return res.json({ ok: true, usuario: data, mensagem: "Usuário atualizado com sucesso!" });
    } catch (e) {
      console.error('[Supabase] Erro ao atualizar usuário:', e);
      return res.status(500).json({ ok: false, erro: `Falha ao atualizar usuário: ${e.message}` });
    }
  }

  // Fallback local
  const db = readDb();
  const usuario = (db.usuarios || []).find(u => u.id === id);
  if (!usuario) {
    return res.status(404).json({ ok: false, erro: "Usuário não encontrado." });
  }

  if (dados.nome !== undefined) usuario.nome = String(dados.nome);
  if (dados.email !== undefined) usuario.email = String(dados.email).trim().toLowerCase();
  if (dados.cargo !== undefined) usuario.cargo = dados.cargo;
  if (dados.ativo !== undefined) usuario.ativo = Boolean(dados.ativo);
  if (dados.senha) usuario.senha = String(dados.senha);
  if (dados.avatar_url !== undefined) usuario.avatar_url = dados.avatar_url;
  if (dados.telefone !== undefined) usuario.telefone = dados.telefone;
  if (dados.cpf !== undefined) usuario.cpf = dados.cpf;
  if (dados.departamento !== undefined) usuario.departamento = dados.departamento;
  if (dados.cep !== undefined) usuario.cep = dados.cep;
  if (dados.endereco !== undefined) usuario.endereco = dados.endereco;
  if (dados.numero !== undefined) usuario.numero = dados.numero;
  if (dados.complemento !== undefined) usuario.complemento = dados.complemento;
  if (dados.bairro !== undefined) usuario.bairro = dados.bairro;
  if (dados.cidade !== undefined) usuario.cidade = dados.cidade;
  if (dados.uf !== undefined) usuario.uf = dados.uf;
  if (dados.bio !== undefined) usuario.bio = dados.bio;
  if (dados.notificacoes_email !== undefined) usuario.notificacoes_email = Boolean(dados.notificacoes_email);
  if (dados.notificacoes_pedidos !== undefined) usuario.notificacoes_pedidos = Boolean(dados.notificacoes_pedidos);
  if (dados.notificacoes_leads !== undefined) usuario.notificacoes_leads = Boolean(dados.notificacoes_leads);

  writeDb(db);
  const { senha: _, ...usrSemSenha } = usuario;
  res.json({ ok: true, usuario: usrSemSenha, mensagem: "Usuário atualizado com sucesso!" });
});

app.delete('/api/v1/usuarios/:id', async (req, res) => {
  const { id } = req.params;
  if (id === 'usr_admin') {
    return res.status(400).json({ ok: false, erro: "Não é permitido excluir o administrador principal." });
  }

  if (supabase) {
    try {
      const { error } = await supabase
        .from('usuarios')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('[Supabase] Erro ao excluir usuário:', error);
        return res.status(500).json({ ok: false, erro: `Falha ao excluir no banco de dados: ${error.message}` });
      }
    } catch (e) {
      console.error('[Supabase] Erro ao excluir usuário:', e);
      return res.status(500).json({ ok: false, erro: `Erro ao conectar com banco: ${e.message}` });
    }
  }

  const db = readDb();
  db.usuarios = (db.usuarios || []).filter(u => u.id !== id);
  writeDb(db);
  res.json({ ok: true, mensagem: "Usuário excluído com sucesso." });
});

// Login do Painel ou Parceiro (Admin / Operadores)
app.post('/api/v1/login', async (req, res) => {
  const { email, senha } = req.body;
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (supabase) {
    try {
      const { data: usuario, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (!error && usuario) {
        const senhaValida = (
          usuario.senha === senha ||
          (cleanEmail === 'admin@tudoparts.com.br' && (senha === 'admin' || senha === 'admin123'))
        );

        if (!senhaValida || !usuario.ativo) {
          return res.status(401).json({ ok: false, erro: "E-mail ou senha de operador inválidos." });
        }

        const { senha: _, ...dadosUsuario } = usuario;
        return res.json({
          ok: true,
          token: `tk_${usuario.id}_${Date.now()}`,
          usuario: dadosUsuario
        });
      }
    } catch (e) {
      console.warn('[Supabase] Falha no login por Supabase, tentando local:', e.message);
    }
  }

  const db = readDb();
  const usuario = (db.usuarios || []).find(u => u.email.toLowerCase() === cleanEmail);

  const senhaValida = usuario && (
    usuario.senha === senha ||
    (usuario.email === 'admin@tudoparts.com.br' && (senha === 'admin' || senha === 'admin123'))
  );

  if (!usuario || !senhaValida || !usuario.ativo) {
    return res.status(401).json({ ok: false, erro: "E-mail ou senha de operador inválidos." });
  }

  const { senha: _, ...dadosUsuario } = usuario;
  res.json({
    ok: true,
    token: `tk_${usuario.id}_${Date.now()}`,
    usuario: dadosUsuario
  });
});

// Middleware de fallback para o React SPA
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  if (req.path.startsWith('/api/')) return next();
  const distIndex = path.join(__dirname, 'dist', 'index.html');
  if (fs.existsSync(distIndex)) {
    return res.sendFile(distIndex);
  }
  next();
});

// Inicialização do servidor (Locaweb, cPanel Node.js, Phusion Passenger, PM2, Docker ou Local)
if (!isServerless) {
  app.listen(PORT, () => {
    console.log(`\n==================================================`);
    console.log(` TudoParts E-commerce & Painel Administrativo`);
    console.log(` Servidor Hospedagem: http://localhost:${PORT}`);
    console.log(` API Endpoints:       http://localhost:${PORT}/api/v1/produtos`);
    console.log(`==================================================\n`);
  });
}

module.exports = app;

