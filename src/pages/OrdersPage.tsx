import React, { useState, useEffect } from 'react';
import { ArrowLeft, Package, Check, ChevronDown, FileText, Truck, AlertCircle, ExternalLink, Calendar, Clock, CreditCard } from 'lucide-react';
import { Order } from '../types';
import { api } from '../services/api';
import { OrderDetailPage } from './OrderDetailPage';

interface OrdersPageProps {
  onBack: () => void;
  onToast?: (msg: string) => void;
  initialDav?: string;
}

export const OrdersPage: React.FC<OrdersPageProps> = ({ onBack, onToast = () => {}, initialDav }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);
  const [viewingOrderDetailDav, setViewingOrderDetailDav] = useState<string | null>(initialDav || null);

  useEffect(() => {
    api.getOrders()
      .then((d) => {
        setOrders(d.pedidos || []);
        if (d.pedidos && d.pedidos.length > 0 && !openOrderId) {
          setOpenOrderId(d.pedidos[0].id);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Se o usuário selecionou ver os detalhes completos de uma compra
  if (viewingOrderDetailDav) {
    return (
      <OrderDetailPage
        orderIdOrDav={viewingOrderDetailDav}
        onBack={() => setViewingOrderDetailDav(null)}
        onToast={onToast}
      />
    );
  }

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

  return (
    <div className="max-w-[1360px] mx-auto px-4 md:px-8 py-8">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar à loja</span>
      </button>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-slate-900">Meus Pedidos & Histórico de Compras</h1>
          <p className="text-xs text-slate-500 mt-1">
            Acompanhe o status e a linha do tempo de faturamento, transporte e detalhes de cada compra realizada.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-500 text-sm">Carregando histórico de pedidos...</div>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center shadow-sm">
          <Package className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="font-bold text-lg text-slate-900 mb-1">Nenhum pedido realizado</h3>
          <p className="text-xs text-slate-500 mb-6">Seus pedidos aparecerão aqui com o acompanhamento da expedição.</p>
          <button
            onClick={onBack}
            className="px-6 py-2.5 rounded-full gold-gradient text-black font-extrabold text-xs cursor-pointer hover:brightness-105"
          >
            Explorar Loja
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((pd) => {
            const isOpen = openOrderId === pd.id;
            return (
              <div
                key={pd.id}
                className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm transition-all"
              >
                {/* Header do Pedido */}
                <div
                  onClick={() => setOpenOrderId(isOpen ? null : pd.id)}
                  className="p-4 sm:p-5 flex flex-wrap items-center gap-4 cursor-pointer hover:bg-slate-50 transition-colors"
                >
                  <div className="flex-1 min-w-[200px]">
                    <span className="text-xs font-mono font-bold text-[#aa820a] block">
                      {pd.dav}
                    </span>
                    <b className="font-display text-sm text-slate-900 block mt-0.5">
                      {pd.qtd_itens} peça(s) no pedido
                    </b>
                    <small className="text-[11px] text-slate-500 block mt-0.5">
                      {new Date(pd.criado_em).toLocaleDateString('pt-BR')} às{' '}
                      {new Date(pd.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </small>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-bold border uppercase tracking-wider ${getStatusBadge(pd.status)}`}>
                    {pd.status_rotulo || pd.status}
                  </span>

                  <div className="font-display font-extrabold text-base sm:text-lg text-slate-900 text-right">
                    R$ {(pd.total + (pd.frete && pd.frete.tipo === 'CIF' ? pd.frete.valor : 0)).toFixed(2)}
                  </div>

                  {/* Botão de Ver Detalhes da Compra */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setViewingOrderDetailDav(pd.dav || pd.id);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-[#aa820a] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Página de Detalhes</span>
                  </button>

                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </div>

                {/* Corpo do Pedido / Linha do Tempo Resumida */}
                {isOpen && (
                  <div className="border-t border-slate-200 p-5 sm:p-7 bg-slate-50">
                    {/* Stepper Timeline 7 etapas */}
                    <div className="mb-6">
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                        {pd.etapas.map((et, idx) => (
                          <div key={idx} className="text-center relative p-2 bg-white/70 rounded-xl border border-slate-200/60">
                            <div
                              className={`w-7 h-7 mx-auto rounded-full flex items-center justify-center text-xs font-bold mb-1.5 transition-all ${
                                et.atingida
                                  ? 'bg-[#d4af37] text-black shadow-sm font-extrabold'
                                  : 'bg-slate-200 text-slate-500'
                              } ${et.status === pd.status ? 'ring-4 ring-[#d4af37]/25' : ''}`}
                            >
                              {et.atingida ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : idx + 1}
                            </div>
                            <b className={`text-xs block ${et.atingida ? 'text-slate-900' : 'text-slate-500'}`}>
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

                    {/* Detalhes dos Itens e Faturamento */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                            Peças Inclusas ({pd.itens?.length || 0})
                          </h4>
                          <button
                            type="button"
                            onClick={() => setViewingOrderDetailDav(pd.dav || pd.id)}
                            className="text-xs text-[#aa820a] font-bold hover:underline cursor-pointer"
                          >
                            Ver Fotos & Ficha Completa →
                          </button>
                        </div>
                        <div className="divide-y divide-slate-100 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                          {pd.itens.map((it) => (
                            <div key={it.codigo} className="p-3 flex items-center gap-3 text-xs">
                              <div className="flex-1 min-w-0">
                                <b className="text-slate-900 block truncate">{it.nome}</b>
                                <span className="text-[11px] text-[#aa820a] font-mono">CÓD {it.codigo}</span>
                              </div>
                              <span className="text-slate-500">{it.quantidade}x</span>
                              <span className="font-bold text-slate-900">R$ {it.valor_total.toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3 bg-white border border-slate-200 rounded-xl p-4 text-xs shadow-sm">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-bold text-slate-500 uppercase tracking-wider">
                            Dados de Faturamento & Envio
                          </h4>
                          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            Confirmado
                          </span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-slate-100">
                          <span className="text-slate-500">Modalidade:</span>
                          <b className="text-slate-900">
                            {pd.frete.tipo === 'CIF' 
                              ? `CIF (${pd.frete.transportadora || 'Carvalima Transportes Express'})` 
                              : 'Retirada Balcão'}
                          </b>
                        </div>
                        {pd.nf && (
                          <div className="flex justify-between py-1.5 border-b border-slate-100">
                            <span className="text-slate-500">Nota Fiscal:</span>
                            <b className="text-[#aa820a]">NF-e {pd.nf.numero} (Chave: {pd.nf.chave.substring(0, 18)}...)</b>
                          </div>
                        )}
                        {pd.rastreio && (
                          <div className="flex justify-between py-1.5 border-b border-slate-100">
                            <span className="text-slate-500">Conhecimento / Rastreio:</span>
                            <b className="text-emerald-700">{pd.rastreio.cte}</b>
                          </div>
                        )}
                        <div className="pt-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => setViewingOrderDetailDav(pd.dav || pd.id)}
                            className="px-4 py-2 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-105 cursor-pointer shadow-sm"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Abrir Página de Detalhes da Compra</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
