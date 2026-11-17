/**
 * Script Oficial de Inserção / Sincronização de Produtos no Banco de Dados
 * TudoParts & Cia - Linha Pesada & Tratores
 * 
 * Uso:
 *   node scripts/inserir-produtos-banco.js
 *   npm run db:produtos
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Cores e formatação no terminal
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const RED = '\x1b[31m';

async function main() {
  console.log(`\n${BOLD}${CYAN}================================================================${RESET}`);
  console.log(`${BOLD}${CYAN}  📦 TudoParts · Inserção de Produtos no Banco de Dados (Supabase)${RESET}`);
  console.log(`${BOLD}${CYAN}================================================================${RESET}\n`);

  // 1. Carregar produtos de data/db.json
  const dbPath = path.join(__dirname, '..', 'data', 'db.json');
  if (!fs.existsSync(dbPath)) {
    console.error(`${RED}❌ Arquivo data/db.json não encontrado em: ${dbPath}${RESET}`);
    process.exit(1);
  }

  const rawData = fs.readFileSync(dbPath, 'utf-8');
  let db;
  try {
    db = JSON.parse(rawData);
  } catch (err) {
    console.error(`${RED}❌ Erro ao analisar data/db.json: ${err.message}${RESET}`);
    process.exit(1);
  }

  const produtos = db.produtos || [];
  if (produtos.length === 0) {
    console.warn(`${YELLOW}⚠️ Nenhum produto encontrado em data/db.json.${RESET}`);
    process.exit(0);
  }

  console.log(`🔍 Total de produtos identificados para inserção: ${BOLD}${produtos.length}${RESET}\n`);

  // 2. Conexão com o Supabase
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error(`${RED}❌ Credenciais do Supabase não encontradas no arquivo .env.${RESET}`);
    console.error('Certifique-se de configurar SUPABASE_URL e SUPABASE_ANON_KEY no arquivo .env.');
    process.exit(1);
  }

  console.log(`🔗 Conectando ao Supabase: ${CYAN}${supabaseUrl}${RESET}...`);
  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false }
  });

  // 3. Normalização e Validação dos registros
  const registrosFormatados = produtos.map((p, idx) => {
    const id = String(p.id || p.codigo || (idx + 1));
    const codigo = String(p.codigo || id);
    const precoNum = Number(p.preco) || 0;
    const estoqueNum = parseInt(p.estoque, 10) || 0;

    let fotosArray = [];
    if (Array.isArray(p.fotos) && p.fotos.length > 0) {
      fotosArray = p.fotos;
    } else if (p.imagem_url) {
      fotosArray = [p.imagem_url];
    }

    const imagemPrincipal = p.imagem_url || (fotosArray.length > 0 ? fotosArray[0] : '');

    let maquinasArray = [];
    if (Array.isArray(p.maquinas)) {
      maquinasArray = p.maquinas;
    } else if (p.maquinas) {
      maquinasArray = [String(p.maquinas)];
    }

    let tagsArray = [];
    if (Array.isArray(p.tags)) {
      tagsArray = p.tags;
    }

    return {
      id: id,
      codigo: codigo,
      part_number: p.part_number || p.codigo || '',
      nome: p.nome || 'Produto sem nome',
      grupo: p.grupo || 'GERAL',
      preco: precoNum,
      estoque: estoqueNum,
      fotos: fotosArray,
      imagem_url: imagemPrincipal,
      tags: tagsArray,
      altura_cm: Number(p.altura_cm) || 0,
      largura_cm: Number(p.largura_cm) || 0,
      comprimento_cm: Number(p.comprimento_cm) || 0,
      peso_kg: Number(p.peso_kg) || 0,
      ean: p.ean || '',
      maquinas: maquinasArray,
      fabricante: p.fabricante || 'TudoParts Peças',
      observacao_catalogo: p.observacao_catalogo || `${p.nome}. Código original / OEM: ${p.part_number || p.codigo}.`,
      ativo: p.ativo !== false,
      mais_vendido: Boolean(p.mais_vendido),
      atualizado_em: new Date().toISOString()
    };
  });

  // 4. Inserção em Lote (Upsert com chave 'codigo')
  console.log(`🚀 Executando inserção / atualização de ${registrosFormatados.length} produtos no PostgreSQL...\n`);

  let inseridosComSucesso = 0;
  let erros = 0;
  let emEstoque = 0;
  let semEstoque = 0;

  // Processamento em lotes de 10 para estabilidade e log em tempo real
  const batchSize = 10;
  for (let i = 0; i < registrosFormatados.length; i += batchSize) {
    const lote = registrosFormatados.slice(i, i + batchSize);

    const { error } = await supabase
      .from('produtos')
      .upsert(lote, { onConflict: 'codigo' });

    if (error) {
      console.error(`${RED}  ❌ Falha no lote ${Math.floor(i / batchSize) + 1}: ${error.message}${RESET}`);
      erros += lote.length;
    } else {
      lote.forEach(item => {
        inseridosComSucesso++;
        if (item.estoque > 0) emEstoque++;
        else semEstoque++;

        const precoFormatado = item.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        const estStr = item.estoque > 0 ? `${GREEN}${item.estoque} un${RESET}` : `${YELLOW}sem estoque${RESET}`;
        console.log(`  ${GREEN}✔${RESET} [${CYAN}${item.codigo.padEnd(6)}${RESET}] PN: ${(item.part_number || '-').padEnd(16)} | ${item.nome.padEnd(46).substring(0, 46)} | ${precoFormatado.padStart(10)} | ${estStr}`);
      });
    }
  }

  // 5. Relatório Final
  console.log(`\n${BOLD}${CYAN}================================================================${RESET}`);
  console.log(`${BOLD}📊 RESUMO DA INSERÇÃO NO BANCO DE DADOS:${RESET}`);
  console.log(`  - Total de produtos processados: ${BOLD}${registrosFormatados.length}${RESET}`);
  console.log(`  - ${GREEN}Inseridos / Atualizados com sucesso: ${BOLD}${inseridosComSucesso}${RESET}`);
  if (erros > 0) {
    console.log(`  - ${RED}Erros encontrados: ${BOLD}${erros}${RESET}`);
  }
  console.log(`  - Produtos com pronta-entrega (em estoque): ${BOLD}${emEstoque}${RESET}`);
  console.log(`  - Produtos sob encomenda / esgotados: ${BOLD}${semEstoque}${RESET}`);
  console.log(`${BOLD}${CYAN}================================================================${RESET}\n`);

  if (erros === 0) {
    console.log(`${GREEN}${BOLD}🎉 Todos os produtos foram gravados com sucesso no banco de dados!${RESET}\n`);
  }
}

main().catch(err => {
  console.error(`\n${RED}❌ Erro inesperado durante a execução:${RESET}`, err);
  process.exit(1);
});

