import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Package,
  Check,
  Truck,
  CreditCard,
  QrCode,
  FileText,
  Copy,
  Printer,
  MessageCircle,
  ExternalLink,
  ShieldCheck,
  MapPin,
  Calendar,
  Clock,
  Building,
  AlertCircle
} from 'lucide-react';
import { Order } from '../types';
import { api } from '../services/api';

interface OrderDetailPageProps {
  orderIdOrDav: string;
  onBack: () => void;
  onToast: (msg: string) => void;
  onNavigateProduct?: (code: string) => void;
}

export const OrderDetailPage: React.FC<OrderDetailPageProps> = ({
  orderIdOrDav,
  onBack,
  onToast,
  onNavigateProduct
}) => {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.getOrder(orderIdOrDav)
      .then((res) => {
        if (res && res.pedido) {
          setOrder(res.pedido);
        }
      })
      .catch(async () => {
        // Fallback: busca na lista de pedidos
        try {
          const list = await api.getOrders();
          const found = (list.pedidos || []).find(p =>
            String(p.id) === String(orderIdOrDav) ||
            String(p.dav).toLowerCase() === String(orderIdOrDav).toLowerCase()
          );
          if (found) setOrder(found);
        } catch (_) { }
      })
      .finally(() => setLoading(false));
  }, [orderIdOrDav]);

  const handleCopyChave = (chave: string) => {
    navigator.clipboard.writeText(chave);
    setCopiedKey(true);
    onToast('Chave de acesso copiada para a área de transferência!');
    setTimeout(() => setCopiedKey(false), 3000);
  };

  const handlePrint = () => {
    window.print();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmado':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'em_separacao':
      case 'separado':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'faturado':
        return 'bg-[#d4af37]/15 text-[#aa820a] border-[#d4af37]/40';
      case 'em_transporte':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'entregue':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'cancelado':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center">
        <div className="w-10 h-10 border-4 border-[#d4af37] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-sm font-semibold text-slate-500">Carregando detalhes da compra...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="font-display font-extrabold text-xl text-slate-900">Pedido não encontrado</h2>
        <p className="text-xs text-slate-500">
          Não localizamos os dados do pedido #{orderIdOrDav}.
        </p>
        <button
          onClick={onBack}
          className="px-6 py-2.5 rounded-xl gold-gradient text-black font-extrabold text-xs cursor-pointer hover:brightness-105"
        >
          Voltar à Lista de Pedidos
        </button>
      </div>
    );
  }

  const valorFrete = Number((order.frete && order.frete.valor) || 0);
  const totalGeral = Number((order.total + (order.frete?.tipo === 'CIF' ? valorFrete : 0)).toFixed(2));

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      {/* Barra Superior / Navegação e Ações */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para Meus Pedidos</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir DAV</span>
          </button>
          <a
            href={`https://wa.me/5565999116149?text=${encodeURIComponent(`Olá, gostaria de informações sobre o meu pedido ${order.dav} na TudoParts.`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-xl bg-[#25D366] text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:brightness-105 shadow-sm cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Falar no WhatsApp</span>
          </a>
        </div>
      </div>

      {/* HEADER DO PEDIDO */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-display font-black text-2xl sm:text-3xl text-slate-900">
                {order.dav}
              </h1>
              <span className={`px-3 py-1 rounded-full text-xs font-extrabold border uppercase tracking-wider ${getStatusBadge(order.status)}`}>
                {order.status_rotulo || order.status}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-2">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#aa820a]" />
                {new Date(order.criado_em).toLocaleDateString('pt-BR')}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {new Date(order.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </span>
              <span className="inline-flex items-center gap-1">
                <Package className="w-3.5 h-3.5 text-[#aa820a]" />
                {order.qtd_itens} peça(s)
              </span>
              {order.origem_canal && (
                <span className="px-2 py-0.5 rounded-md bg-slate-100 font-mono text-[10px] font-bold text-slate-600">
                  {order.origem_canal}
                </span>
              )}
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs text-slate-500 block">Total do Pedido</span>
            <b className="font-display font-black text-2xl sm:text-3xl text-slate-900 block text-[#aa820a]">
              R$ {totalGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </b>
            <span className="text-[11px] text-emerald-700 font-semibold block">
              {(order.pagamento && (order.pagamento as any).status === 'pago') || order.status !== 'feito'
                ? '✓ Pagamento Confirmado'
                : 'Aguardando Compensação'}
            </span>
          </div>
        </div>

        {/* LINHA DO TEMPO / STATUS DE ENTREGA (7 ETAPAS) */}
        <div className="mt-8 pt-6 border-t border-slate-100">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-4">
            Status do Pedido & Linha do Tempo de Despacho
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {(order.etapas || []).map((et, idx) => (
              <div key={idx} className="text-center p-2 rounded-xl bg-slate-50 border border-slate-100">
                <div
                  className={`w-7 h-7 mx-auto rounded-full flex items-center justify-center text-xs font-bold mb-1.5 transition-all ${et.atingida
                      ? 'bg-[#d4af37] text-black shadow-sm font-extrabold'
                      : 'bg-slate-200 text-slate-500'
                    } ${et.status === order.status ? 'ring-4 ring-[#d4af37]/25' : ''}`}
                >
                  {et.atingida ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : idx + 1}
                </div>
                <b className={`text-xs block ${et.atingida ? 'text-slate-900 font-bold' : 'text-slate-500 font-medium'}`}>
                  {et.rotulo}
                </b>
                {et.atingida && et.em && (
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    {new Date(et.em).toLocaleDateString('pt-BR')}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* NOTA FISCAL E RASTREIO ATIVO */}
        {(order.nf || order.rastreio) && (
          <div className="mt-6 p-4 rounded-2xl bg-[#0f1115] text-white border border-[#242932] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {order.nf && (
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[#f3d079] font-bold">
                  <FileText className="w-4 h-4" />
                  <span>Nota Fiscal Eletrônica Emitida</span>
                </div>
                <p className="text-slate-300">
                  NF-e nº <b>{order.nf.numero}</b> (Série {order.nf.serie}) emitida em {order.nf.emissao}.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <span className="font-mono text-[11px] text-slate-400 truncate max-w-[280px]">
                    {order.nf.chave}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyChave(order.nf!.chave)}
                    className="p-1 rounded bg-[#1e232b] hover:bg-[#d4af37]/20 text-[#f3d079] cursor-pointer"
                    title="Copiar Chave da NF-e"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {order.rastreio && (
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                  <Truck className="w-4 h-4" />
                  <span>Em Transporte pela {order.rastreio.transportadora || 'Carvalima'}</span>
                </div>
                <p className="text-slate-300">
                  Conhecimento de Transporte (CT-e): <b>{order.rastreio.cte}</b>
                </p>
                <div className="pt-1">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 font-mono text-[11px] font-bold">
                    Linha Direta Mato Grosso - Em Rota
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* GRADE COM INFORMAÇÕES DE PRODUTOS, PAGAMENTO E FRETE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLUNA ESQUERDA: PRODUTOS DO PEDIDO (7 COLS) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
            <h3 className="font-display font-extrabold text-base text-slate-900 flex items-center gap-2">
              <Package className="w-5 h-5 text-[#aa820a]" />
              <span>Itens da Compra ({order.itens?.length || 0})</span>
            </h3>

            <div className="divide-y divide-slate-100">
              {(order.itens || []).map((it) => (
                <div key={it.codigo} className="py-4 first:pt-0 last:pb-0 flex items-center gap-4">
                  {/* Foto do item */}
                  <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
                    {it.imagem_url ? (
                      <img
                        src={it.imagem_url}
                        alt={it.nome}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package className="w-6 h-6 text-slate-400" />
                    )}
                  </div>

                  {/* Informações da peça */}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900 leading-snug truncate">
                      {it.nome}
                    </h4>
                    <span className="text-[11px] text-[#aa820a] font-mono block mt-0.5">
                      Código: {it.codigo}
                    </span>
                    <span className="text-xs text-slate-500 mt-1 block">
                      {it.quantidade} un × R$ {Number(it.valor_unitario).toFixed(2)}
                    </span>
                  </div>

                  {/* Subtotal da peça */}
                  <div className="text-right flex-shrink-0">
                    <span className="font-display font-extrabold text-sm sm:text-base text-slate-900">
                      R$ {Number(it.valor_total).toFixed(2)}
                    </span>
                    {onNavigateProduct && (
                      <button
                        onClick={() => onNavigateProduct(it.codigo)}
                        className="text-[11px] text-[#aa820a] font-bold block mt-1 hover:underline cursor-pointer"
                      >
                        Ver na Loja →
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Dados do Cliente / Faturamento */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
            <h3 className="font-display font-extrabold text-base text-slate-900 flex items-center gap-2">
              <Building className="w-5 h-5 text-[#aa820a]" />
              <span>Dados do Cliente & Faturamento</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block">Razão Social / Nome:</span>
                <b className="text-slate-900">{order.cliente?.nome || 'Cliente TudoParts'}</b>
              </div>
              <div>
                <span className="text-slate-500 block">CNPJ / CPF:</span>
                <b className="font-mono text-slate-900">{order.cliente?.cnpj || 'Não informado'}</b>
              </div>
              <div>
                <span className="text-slate-500 block">E-mail:</span>
                <span className="text-slate-700">{order.cliente?.email || 'contato@cliente.com.br'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">WhatsApp / Telefone:</span>
                <span className="text-slate-700">{order.cliente?.telefone || '(65) 99911-6149'}</span>
              </div>
              {order.observacao_nf && (
                <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                  <span className="text-slate-500 block">Observação na Nota Fiscal:</span>
                  <p className="text-slate-700 italic mt-0.5">{order.observacao_nf}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* COLUNA DIREITA: PAGAMENTO E FRETE (5 COLS) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Card Resumo do Pagamento */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="font-display font-extrabold text-base text-slate-900 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#aa820a]" />
              <span>Resumo do Pagamento</span>
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Subtotal de Peças:</span>
                <span className="font-semibold text-slate-800">
                  R$ {Number(order.total).toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Frete & Despacho:</span>
                <span className="font-semibold text-slate-800">
                  {order.frete?.tipo === 'RETIRA'
                    ? 'Grátis (Retirada)'
                    : `R$ ${valorFrete.toFixed(2)}`}
                </span>
              </div>

              {Boolean((order.pagamento as any)?.desconto) && (
                <div className="flex justify-between py-1.5 border-b border-slate-100 text-emerald-600">
                  <span>Desconto Aplicado:</span>
                  <span>- R$ {Number((order.pagamento as any).desconto).toFixed(2)}</span>
                </div>
              )}

              <div className="flex justify-between py-2 pt-3 border-t-2 border-slate-200">
                <span className="font-bold text-sm text-slate-900">Total Pago / A Pagar:</span>
                <span className="font-display font-black text-lg text-[#aa820a]">
                  R$ {totalGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Forma de Pagamento
              </span>
              <b className="text-slate-900 block font-bold text-sm">
                {(order.pagamento as any)?.metodo === 'pix'
                  ? 'PIX Instantâneo'
                  : (order.pagamento as any)?.metodo === 'boleto'
                    ? 'Boleto Faturado'
                    : (order.pagamento as any)?.metodo === 'cartao'
                      ? 'Cartão de Crédito'
                      : 'Faturamento / Combinado'}
              </b>
              <span className="text-[11px] text-slate-500 block">
                {(order.pagamento as any)?.status === 'pago' || order.status !== 'feito'
                  ? 'Transação validada e confirmada.'
                  : 'Aguardando processamento bancário.'}
              </span>
            </div>
          </div>

          {/* Card Detalhes do Frete & Entrega */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="font-display font-extrabold text-base text-slate-900 flex items-center gap-2">
              <Truck className="w-5 h-5 text-[#aa820a]" />
              <span>Informações de Entrega</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/60 text-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                  Transportadora / Modalidade
                </span>
                <b className="text-xs text-slate-900 block mt-0.5">
                  {order.frete?.transportadora || 'Carvalima Transportes Express (Linha MT)'}
                </b>
                <span className="text-[11px] text-slate-600 block mt-0.5">
                  {order.frete?.tipo === 'RETIRA'
                    ? 'Retirada presencial na sede da TudoParts em Várzea Grande - MT.'
                    : 'Despacho rodoviário com entrega no endereço cadastrado.'}
                </span>
              </div>

              <div>
                <span className="text-slate-500 block font-semibold mb-1">Endereço de Entrega:</span>
                <div className="flex items-start gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <MapPin className="w-4 h-4 text-[#aa820a] flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-slate-700 leading-relaxed">
                    <b>{order.entrega?.nome || order.cliente?.nome}</b>
                    <br />
                    {order.entrega?.endereco || order.cliente?.endereco || 'Av. Couto Magalhães, 2785'}
                    {order.entrega?.numero ? `, ${order.entrega.numero}` : ''}
                    {order.entrega?.complemento ? ` (${order.entrega.complemento})` : ''}
                    <br />
                    {order.entrega?.bairro ? `${order.entrega.bairro} - ` : ''}
                    {order.entrega?.cidade || order.cliente?.cidade || 'Várzea Grande'} / {order.entrega?.uf || order.cliente?.uf || 'MT'}
                    <br />
                    CEP: {order.entrega?.cep || '78110-400'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

