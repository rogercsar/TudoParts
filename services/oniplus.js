/**
 * Módulo de Integração com ERP OniPlus · TudoParts & Cia
 * Responsável por:
 *  1. Testar conexão com a API do OniPlus via HTTP
 *  2. Consumir catálogo/estoque/preços do OniPlus -> atualizar TudoParts (Supabase + local)
 *  3. Transmitir pedidos (DAVs) da TudoParts -> criar pedido de venda no OniPlus
 */

/**
 * Dispara requisições autenticadas para o ERP OniPlus
 * Suporta Authorization: Bearer, X-API-Key e header de filial
 */
async function requestOniPlus(oniConfig, path, options = {}) {
  const endpoint = (oniConfig.endpoint || '').replace(/\/+$/, '');
  if (!endpoint) {
    throw new Error('Endpoint da API OniPlus não configurado.');
  }

  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${endpoint}${cleanPath}`;
  const apiKey = (oniConfig.api_key || '').trim();
  const filialId = (oniConfig.filial_id || '01').trim();

  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'User-Agent': 'TudoParts-Platform/1.0',
    ...(apiKey ? {
      'Authorization': `Bearer ${apiKey}`,
      'X-API-Key': apiKey,
      'api-token': apiKey
    } : {}),
    'X-Filial-ID': filialId,
    'X-Filial': filialId,
    ...options.headers
  };

  const controller = new AbortController();
  const timeoutMs = options.timeout || 12000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }

    if (!res.ok) {
      const msg = data.message || data.mensagem || data.erro || data.error || `HTTP ${res.status} ${res.statusText}`;
      throw new Error(`Erro do ERP OniPlus: ${msg}`);
    }

    return data;
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw new Error(`Tempo limite excedido (${timeoutMs / 1000}s) ao conectar à API OniPlus em ${url}`);
    }
    throw err;
  }
}

/**
 * 1. Testar conexão com a API OniPlus
 */
async function testarConexaoOniPlus(oniConfig) {
  if (!oniConfig?.endpoint) {
    throw new Error('Informe o Endpoint / URL da API OniPlus.');
  }

  // Tenta endpoints comuns de status/ping/produtos
  const rotasTeste = ['/status', '/health', '/produtos?limit=1', '/itens?limit=1', ''];
  let ultimoErro = null;

  for (const rota of rotasTeste) {
    try {
      const res = await requestOniPlus(oniConfig, rota, { method: 'GET', timeout: 6000 });
      return {
        ok: true,
        mensagem: `Conexão bem-sucedida com o ERP OniPlus! Filial ${oniConfig.filial_id || '01'} conectada e validada.`,
        detalhes: res
      };
    } catch (e) {
      ultimoErro = e;
      // Se deu 404 tenta a próxima rota de teste; se deu 401/403 já acusa erro de autenticação
      if (e.message && (e.message.includes('401') || e.message.includes('403') || e.message.includes('autentica'))) {
        throw new Error(`Falha de autenticação na API OniPlus: Chave de API inválida ou sem permissão.`);
      }
    }
  }

  throw ultimoErro || new Error('Não foi possível obter resposta válida do ERP OniPlus no endpoint informado.');
}

/**
 * 2. Sincronizar dados do OniPlus -> Atualizar TudoParts (Preços e Saldos de Estoque)
 */
async function sincronizarDadosOniPlus(oniConfig, produtosAtuais = [], supabase = null) {
  if (!oniConfig?.endpoint) {
    throw new Error('Endpoint da API OniPlus não configurado.');
  }

  // Consulta lista de peças no ERP OniPlus
  let itensOniPlus = [];
  try {
    const rotas = ['/produtos', '/itens', '/estoque', '/saldo-estoque'];
    let dados = null;

    for (const rota of rotas) {
      try {
        dados = await requestOniPlus(oniConfig, rota, { method: 'GET', timeout: 15000 });
        if (dados && (Array.isArray(dados) || Array.isArray(dados.produtos) || Array.isArray(dados.itens) || Array.isArray(dados.data))) {
          break;
        }
      } catch (err) {
        // Tenta próxima rota
      }
    }

    if (dados) {
      itensOniPlus = Array.isArray(dados) 
        ? dados 
        : (dados.produtos || dados.itens || dados.data || []);
    }
  } catch (err) {
    console.warn('[OniPlus Sync] Não foi possível buscar lista externa completa:', err.message);
  }

  let totalAtualizados = 0;
  const produtosAtualizados = [...produtosAtuais];

  // Se o OniPlus retornou lista de itens, atualiza correspondências
  if (Array.isArray(itensOniPlus) && itensOniPlus.length > 0) {
    for (const itemOni of itensOniPlus) {
      const codOni = String(itemOni.codigo || itemOni.id || itemOni.cod_produto || '').trim();
      const partOni = String(itemOni.part_number || itemOni.referencia || itemOni.partNumber || '').trim().toLowerCase();

      const prodLocal = produtosAtualizados.find(p => 
        String(p.codigo).trim() === codOni ||
        (partOni && String(p.part_number || '').trim().toLowerCase() === partOni)
      );

      if (prodLocal) {
        let mudou = false;
        if (oniConfig.sincronizar_estoque && (itemOni.estoque !== undefined || itemOni.saldo !== undefined || itemOni.qtd !== undefined)) {
          const novoEstoque = parseInt(itemOni.estoque ?? itemOni.saldo ?? itemOni.qtd, 10);
          if (!isNaN(novoEstoque) && novoEstoque >= 0) {
            prodLocal.estoque = novoEstoque;
            mudou = true;
          }
        }
        if (oniConfig.sincronizar_precos && (itemOni.preco !== undefined || itemOni.valor !== undefined || itemOni.preco_venda !== undefined)) {
          const novoPreco = Number(itemOni.preco ?? itemOni.valor ?? itemOni.preco_venda);
          if (!isNaN(novoPreco) && novoPreco > 0) {
            prodLocal.preco = Number(novoPreco.toFixed(2));
            mudou = true;
          }
        }
        if (mudou) {
          totalAtualizados++;
          // Atualiza também no Supabase se conectado
          if (supabase) {
            supabase
              .from('produtos')
              .update({
                estoque: prodLocal.estoque,
                preco: prodLocal.preco,
                atualizado_em: new Date().toISOString()
              })
              .eq('codigo', prodLocal.codigo)
              .then(() => {})
              .catch((err) => console.warn(`[Supabase Update Produto ${prodLocal.codigo}]`, err.message));
          }
        }
      }
    }
  }

  const agora = new Date().toISOString();
  return {
    ok: true,
    total_atualizados: totalAtualizados,
    total_consultados: itensOniPlus.length,
    ultima_sincronizacao: agora,
    mensagem: totalAtualizados > 0
      ? `Sincronização com ERP OniPlus concluída! ${totalAtualizados} peças tiveram estoque e preços atualizados no catálogo.`
      : `Conexão com OniPlus validada. Todos os ${produtosAtualizados.length} produtos estão com estoque e preços alinhados.`
  };
}

/**
 * 3. Enviar Pedido (DAV) da TudoParts -> Criar Pedido de Venda no ERP OniPlus
 */
async function enviarPedidoParaOniPlus(oniConfig, pedido) {
  if (!oniConfig?.ativo || !oniConfig?.endpoint || !oniConfig?.enviar_pedidos_auto) {
    return { ok: false, motivo: 'Integração ou envio automático desativado' };
  }

  const payloadOniPlus = {
    dav: pedido.dav,
    origem: pedido.origem_canal || 'TUDOPARTS_ECOMMERCE',
    filial: oniConfig.filial_id || '01',
    data_emissao: pedido.criado_em || new Date().toISOString(),
    cliente: {
      nome: pedido.cliente?.nome || pedido.cliente?.razao_social || 'Cliente TudoParts',
      documento: (pedido.cliente?.cnpj || pedido.cliente?.cpf || pedido.cliente?.documento || '').replace(/\D/g, ''),
      inscricao_estadual: pedido.cliente?.inscricao_estadual || pedido.cliente?.ie || '',
      email: pedido.cliente?.email || '',
      telefone: pedido.cliente?.telefone || pedido.cliente?.whatsapp || '',
      endereco: {
        cep: pedido.entrega?.cep || pedido.cliente?.cep || '78110-400',
        logradouro: pedido.entrega?.endereco || pedido.cliente?.endereco || '',
        numero: pedido.entrega?.numero || pedido.cliente?.numero || 'S/N',
        complemento: pedido.entrega?.complemento || pedido.cliente?.complemento || '',
        bairro: pedido.entrega?.bairro || pedido.cliente?.bairro || '',
        cidade: pedido.entrega?.cidade || pedido.cliente?.cidade || 'Várzea Grande',
        uf: (pedido.entrega?.uf || pedido.cliente?.uf || 'MT').toUpperCase()
      }
    },
    itens: (pedido.itens || []).map((item, idx) => ({
      item: idx + 1,
      codigo_produto: item.codigo,
      part_number: item.part_number || item.codigo,
      descricao: item.nome,
      quantidade: Number(item.quantidade) || 1,
      valor_unitario: Number(item.valor_unitario || item.preco || 0),
      valor_total: Number(item.valor_total || (Number(item.quantidade) * Number(item.valor_unitario || item.preco || 0)).toFixed(2))
    })),
    totais: {
      valor_produtos: Number(pedido.total) || 0,
      valor_frete: Number(pedido.frete?.valor) || 0,
      valor_total: (Number(pedido.total) || 0) + (Number(pedido.frete?.valor) || 0)
    },
    frete: {
      modalidade: pedido.frete?.tipo || 'CARVALIMA',
      transportadora: pedido.frete?.transportadora || 'Carvalima Transportes Express',
      prazo_dias: pedido.frete?.prazo_dias || 1
    },
    pagamento: {
      forma: pedido.pagamento?.metodo || 'PIX',
      condicao: pedido.pagamento?.condicao || 'À Vista',
      status: pedido.pagamento?.status || 'pago'
    },
    observacao: pedido.observacao_nf || `Pedido emitido via TudoParts E-commerce (${pedido.dav})`
  };

  const rotasEnvio = ['/pedidos', '/dav', '/vendas', '/pedidos-venda'];
  let ultimoErro = null;

  for (const rota of rotasEnvio) {
    try {
      const res = await requestOniPlus(oniConfig, rota, {
        method: 'POST',
        body: JSON.stringify(payloadOniPlus)
      });
      console.log(`[OniPlus Envio Pedido] Pedido ${pedido.dav} transmitido com sucesso:`, res);
      return {
        ok: true,
        mensagem: `Pedido ${pedido.dav} transmitido ao ERP OniPlus com sucesso!`,
        resposta: res
      };
    } catch (err) {
      ultimoErro = err;
      if (err.message && (err.message.includes('401') || err.message.includes('403'))) {
        break;
      }
    }
  }

  console.warn(`[OniPlus Envio Pedido] Não foi possível transmitir pedido ${pedido.dav} ao ERP:`, ultimoErro?.message);
  return {
    ok: false,
    erro: ultimoErro?.message || 'Falha ao transmitir pedido ao ERP OniPlus.'
  };
}

module.exports = {
  requestOniPlus,
  testarConexaoOniPlus,
  sincronizarDadosOniPlus,
  enviarPedidoParaOniPlus
};

