import React, { useState, useEffect } from 'react';
import {
  Trash2,
  ArrowLeft,
  CheckCircle2,
  Truck,
  Package,
  ShieldCheck,
  MapPin,
  QrCode,
  CreditCard,
  FileText,
  MessageCircle,
  Copy,
  ExternalLink,
  AlertCircle,
  User,
  RefreshCw
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useLead } from '../context/LeadContext';
import { useDialog } from '../context/DialogContext';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { api } from '../services/api';

interface CartPageProps {
  onBack: () => void;
  onNavigateOrders: () => void;
  onToast: (msg: string) => void;
}

type FreightType = 'CARVALIMA' | 'COMBINAR' | 'RETIRA';
type PaymentMethodType = 'pix' | 'cartao' | 'boleto';

export const CartPage: React.FC<CartPageProps> = ({ onBack, onNavigateOrders, onToast }) => {
  const { items, updateQuantity, removeFromCart, clearCart, subtotal, freight, setFreight } = useCart();
  const { leadName } = useLead();
  const { customer, isLoggedIn, openAuthModal } = useCustomerAuth();
  const { showAlert } = useDialog();

  const [freightType, setFreightType] = useState<FreightType>('CARVALIMA');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('pix');
  const [parcelas, setParcelas] = useState(1);

  const [destinatario, setDestinatario] = useState({
    nome: customer ? (customer.razao_social || customer.nome) : (leadName || ''),
    cnpj: customer ? customer.documento : '',
    ie: customer ? (customer.inscricao_estadual || '') : '',
    cep: customer?.cep || '78110-400',
    cidade: customer?.cidade || 'Várzea Grande',
    uf: customer?.uf || 'MT',
    endereco: customer?.endereco
      ? `${customer.endereco}${customer.numero ? ', ' + customer.numero : ''}${customer.bairro ? ', ' + customer.bairro : ''}`
      : 'Av. Couto Magalhães, 2785, Centro Norte',
    contato: customer?.nome || leadName || '',
    telefone: customer?.whatsapp || customer?.telefone || '',
  });

  useEffect(() => {
    if (customer) {
      setDestinatario(prev => ({
        ...prev,
        nome: customer.razao_social || customer.nome || prev.nome,
        cnpj: customer.documento || prev.cnpj,
        ie: customer.inscricao_estadual || prev.ie,
        telefone: customer.whatsapp || customer.telefone || prev.telefone,
        contato: customer.nome || prev.contato,
        cep: customer.cep || prev.cep,
        cidade: customer.cidade || prev.cidade,
        uf: customer.uf || prev.uf,
        endereco: customer.endereco
          ? `${customer.endereco}${customer.numero ? ', ' + customer.numero : ''}${customer.bairro ? ', ' + customer.bairro : ''}`
          : prev.endereco
      }));
    }
  }, [customer]);

  const [cardData, setCardData] = useState({
    numero: '',
    titular: '',
    validade: '',
    cvv: '',
  });

  const [observacaoNf, setObservacaoNf] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<any>(null);
  const [pixCopiado, setPixCopiado] = useState(false);

  // Validação de Destino: Envios no momento são exclusivos para Mato Grosso (MT)
  const cepLimpo = destinatario.cep.replace(/\D/g, '');
  const isForaDeMt = cepLimpo.length >= 2 && (!cepLimpo.startsWith('78') || (destinatario.uf && destinatario.uf.toUpperCase() !== 'MT'));

  // Cotação em Tempo Real com Webservice SSW Carvalima Transportes
  const [carvalimaQuote, setCarvalimaQuote] = useState<{
    loading: boolean;
    valor: number;
    prazo_dias: number;
    dias_uteis: number;
    data_previsao?: string;
    erro?: string;
  }>({
    loading: false,
    valor: 46.80,
    prazo_dias: 2,
    dias_uteis: 2,
  });

  const calcularFreteCarvalima = async (cepParaCotar?: string) => {
    const cepFinal = (cepParaCotar || destinatario.cep).replace(/\D/g, '');
    if (cepFinal.length !== 8 || isForaDeMt) return;

    setCarvalimaQuote((prev) => ({ ...prev, loading: true, erro: undefined }));
    try {
      let totalItens = 0;
      for (const it of items) {
        totalItens += it.qtd;
      }
      const res = await api.cotarFrete({
        cep_destino: cepFinal,
        valor_total: subtotal,
        quantidade: totalItens,
        peso: Math.max(1.5, totalItens * 1.2),
        cnpj_destinatario: destinatario.cnpj ? destinatario.cnpj.replace(/\D/g, '') : undefined,
      });

      if (res.ok && res.valor > 0) {
        setCarvalimaQuote({
          loading: false,
          valor: res.valor,
          prazo_dias: res.prazo_dias || 2,
          dias_uteis: res.dias_uteis || res.prazo_dias || 2,
          data_previsao: res.data_previsao,
        });
      } else {
        setCarvalimaQuote((prev) => ({
          ...prev,
          loading: false,
          erro: res.erro || 'Cotação automática indisponível para este CEP.',
        }));
      }
    } catch {
      setCarvalimaQuote((prev) => ({
        ...prev,
        loading: false,
      }));
    }
  };

  useEffect(() => {
    if (!isForaDeMt && cepLimpo.length === 8 && freightType === 'CARVALIMA') {
      calcularFreteCarvalima(cepLimpo);
    }
  }, [subtotal, items.length, freightType]);

  // Cálculos de Frete
  const valorFrete = freightType === 'CARVALIMA' ? carvalimaQuote.valor : 0;

  // Cálculos de Pagamento (PIX tem 5% de desconto no subtotal de peças)
  const descontoPix = paymentMethod === 'pix' ? subtotal * 0.05 : 0;
  const totalComFrete = subtotal + valorFrete - descontoPix;

  const handleCepBlur = async () => {
    const limpo = destinatario.cep.replace(/\D/g, '');
    if (limpo.length === 8) {
      try {
        const res = await fetch(`https://viacep.com.br/ws/${limpo}/json/`);
        const d = await res.json();
        if (!d.erro) {
          const ufDest = (d.uf || 'MT').toUpperCase();
          setDestinatario((prev) => ({
            ...prev,
            cidade: d.localidade || prev.cidade,
            uf: ufDest,
            endereco: `${d.logradouro || ''} ${d.bairro || ''}`.trim(),
          }));

          if (ufDest !== 'MT' || !limpo.startsWith('78')) {
            onToast('Aviso: Envios online são exclusivos para Mato Grosso (MT). Ajustado para "Combinar Frete".');
            if (freightType === 'CARVALIMA') {
              setFreightType('COMBINAR');
            }
          } else {
            onToast(`Endereço em Mato Grosso atualizado: ${d.localidade}/${ufDest}`);
            calcularFreteCarvalima(limpo);
          }
        }
      } catch { }
    }
  };

  const handleCopiarPix = () => {
    const chavePix = '64.343.943/0001-08';
    navigator.clipboard.writeText(chavePix);
    setPixCopiado(true);
    onToast('Chave CNPJ do PIX copiada com sucesso!');
    setTimeout(() => setPixCopiado(false), 3000);
  };

  const handleFinalizar = async () => {
    if (items.length === 0) return;

    if (freightType === 'CARVALIMA' && isForaDeMt) {
      await showAlert({
        title: 'Restrição de Frete Direto',
        message: 'No momento, os envios diretos via transportadora são realizados exclusivamente para o estado de Mato Grosso (MT).\n\nPara outros estados, por favor selecione a opção "Combinar Frete" para alinharmos o despacho via WhatsApp.',
        type: 'warning'
      });
      return;
    }

    setSubmitting(true);

    try {
      // Validação de estoque ao vivo no ERP Uniplus (quando ativo; fail-open se offline)
      try {
        const valEst = await api.validarEstoqueUniplus(
          items.map((i) => ({ codigo: i.codigo, nome: i.nome, quantidade: i.qtd }))
        );
        if (valEst && valEst.ok === false && valEst.erro) {
          await showAlert({
            title: 'Estoque Atualizado no ERP',
            message: valEst.erro,
            type: 'warning'
          });
          setSubmitting(false);
          return;
        }
      } catch {
        // Se a validação ao vivo falhar por rede, segue normalmente com o estoque local
      }

      let transportadoraNome = 'Carvalima Transportes Express (Linha Mato Grosso)';
      if (freightType === 'COMBINAR') {
        transportadoraNome = 'A Combinar com Cliente / Transportadora Própria (FOB)';
      } else if (freightType === 'RETIRA') {
        transportadoraNome = 'Retirada Balcão (Sede Várzea Grande - MT)';
      }

      const payload = {
        itens: items.map((i) => ({ codigo: i.codigo, quantidade: i.qtd })),
        frete: {
          tipo: freightType === 'CARVALIMA' ? 'CIF' : freightType === 'RETIRA' ? 'RETIRA' : 'COMBINAR',
          transportadora: transportadoraNome,
          valor: valorFrete,
          destino: freightType === 'RETIRA' ? null : destinatario,
        },
        pagamento: {
          metodo: paymentMethod,
          desconto: descontoPix,
          parcelas: paymentMethod === 'cartao' ? parcelas : 1,
          total_final: totalComFrete,
        },
        observacao_nf: observacaoNf,
        cliente: {
          nome: destinatario.nome || leadName || 'Cliente TudoParts',
          cnpj: destinatario.cnpj,
        },
      };

      const res = await api.createOrder(payload);
      clearCart();
      setOrderSuccess({ ...res, pagamento: payload.pagamento, frete: payload.frete });
      onToast(`Pedido ${res.dav} transmitido com sucesso!`);
    } catch (err: any) {
      await showAlert({
        title: 'Falha ao Transmitir Pedido',
        message: err.message || 'Ocorreu um erro ao registrar o pedido. Verifique seus dados e tente novamente.',
        type: 'error'
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (orderSuccess) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <div className="bg-white border border-[#d4af37] rounded-3xl p-6 sm:p-10 shadow-xl space-y-6">
          <div className="w-16 h-16 rounded-full gold-gradient text-black flex items-center justify-center mx-auto text-2xl font-bold shadow-md shadow-[#d4af37]/30">
            ✓
          </div>
          <div>
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block mb-1">
              Transmissão Concluída
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900">
              Pedido Registrado no Sistema!
            </h2>
            <p className="font-display font-bold text-2xl text-[#aa820a] mt-2">
              Número {orderSuccess.dav}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left text-xs space-y-2">
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Modalidade de Frete:</span>
              <span className="text-slate-900 font-semibold">{orderSuccess.frete.transportadora}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Condição de Pagamento:</span>
              <span className="text-slate-900 font-semibold uppercase">{orderSuccess.pagamento.metodo}</span>
            </div>
            <div className="flex justify-between pt-1 text-sm font-bold">
              <span className="text-slate-900">Valor Total do Pedido:</span>
              <span className="text-[#aa820a]">R$ {Number(orderSuccess.pagamento.total_final).toFixed(2)}</span>
            </div>
          </div>

          {orderSuccess.pagamento.metodo === 'pix' && (
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-left space-y-3">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-[#aa820a]" />
                <b className="text-slate-900 text-xs">Instruções de Pagamento via PIX (5% OFF)</b>
              </div>
              <p className="text-[11px] text-slate-600">
                Transfira o valor exato para o CNPJ oficial da Tudo Parts e Cia Ltda. A baixa e separação ocorrem em instantes:
              </p>
              <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-slate-200">
                <span className="font-mono text-xs text-[#aa820a] font-bold">64.343.943/0001-08</span>
                <button
                  onClick={handleCopiarPix}
                  className="px-3 py-1 rounded-lg bg-[#d4af37] text-black font-bold text-xs flex items-center gap-1.5 hover:brightness-105"
                >
                  <Copy className="w-3 h-3" />
                  <span>{pixCopiado ? 'Copiado!' : 'Copiar Chave'}</span>
                </button>
              </div>
            </div>
          )}

          {freightType === 'COMBINAR' && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-left space-y-2">
              <b className="text-emerald-900 text-xs block">Combinar Frete com a Logística:</b>
              <p className="text-[11px] text-emerald-700">
                Entre em contato com nossa central em Várzea Grande para definir a transportadora de sua preferência ou agendar coleta:
              </p>
              <a
                href={`https://wa.me/5565999116149?text=Olá,%20acabei%20de%20gerar%20o%20pedido%20${orderSuccess.dav}%20e%20gostaria%20de%20combinar%20o%20frete.`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-2 hover:bg-emerald-700"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Conversar no WhatsApp da Logística (65) 9911-6149</span>
              </a>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <button
              onClick={onNavigateOrders}
              className="px-6 py-3 rounded-full gold-gradient text-black font-extrabold text-xs hover:brightness-105 transition-all cursor-pointer shadow-md shadow-[#d4af37]/25"
            >
              Acompanhar Pedido na Linha do Tempo
            </button>
            <button
              onClick={onBack}
              className="px-5 py-3 rounded-full bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 hover:text-slate-900 transition-all cursor-pointer"
            >
              Voltar ao Catálogo de Peças
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-slate-400">
          <Package className="w-7 h-7" />
        </div>
        <h2 className="font-display font-bold text-xl text-slate-900">Seu carrinho está vazio</h2>
        <p className="text-xs text-slate-500">
          Explore nosso catálogo de peças para pás carregadeiras e tratores para selecionar itens.
        </p>
        <button
          onClick={onBack}
          className="px-6 py-2.5 rounded-full gold-gradient text-black font-extrabold text-xs cursor-pointer hover:brightness-105"
        >
          Ver Peças Disponíveis
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1360px] mx-auto px-3 sm:px-6 md:px-8 py-6 space-y-6">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Continuar comprando peças</span>
      </button>

      <h1 className="font-display font-extrabold text-2xl text-slate-900">
        Checkout & Finalização ({items.length} itens)
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-start">
        {/* Coluna da Esquerda: Lista de Itens + Frete + Pagamento */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Lista de Peças */}
          <div className="bg-white border border-slate-200/90 rounded-3xl overflow-hidden divide-y divide-slate-100 shadow-sm">
            <div className="px-5 py-3.5 bg-slate-50 text-xs font-bold text-slate-700 flex justify-between items-center">
              <span>Itens Selecionados</span>
              <span className="text-[#aa820a] font-mono">{items.length} produto(s)</span>
            </div>
            {items.map((it) => (
              <div key={it.codigo} className="p-4 sm:p-5 flex items-center gap-3 sm:gap-4">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-slate-50 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
                  {it.imagem ? (
                    <img src={it.imagem} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[9px] text-slate-400 font-bold uppercase">Sem foto</span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-xs sm:text-sm text-slate-900 truncate">{it.nome}</h3>
                  <span className="text-[11px] font-mono text-[#aa820a] block mt-0.5">
                    CÓD {it.codigo} · R$ {Number(it.preco).toFixed(2)} un
                  </span>
                </div>

                {/* Stepper */}
                <div className="flex items-center h-8 sm:h-9 bg-slate-100 border border-slate-200 rounded-full overflow-hidden flex-shrink-0">
                  <button
                    onClick={() => updateQuantity(it.codigo, it.qtd - 1)}
                    className="w-7 sm:w-8 h-full text-slate-700 font-bold hover:bg-slate-200 transition-colors"
                  >
                    −
                  </button>
                  <span className="w-6 sm:w-8 text-center text-xs font-bold text-slate-900">{it.qtd}</span>
                  <button
                    onClick={() => updateQuantity(it.codigo, it.qtd + 1)}
                    className="w-7 sm:w-8 h-full text-slate-700 font-bold hover:bg-slate-200 transition-colors"
                  >
                    +
                  </button>
                </div>

                <div className="font-display font-extrabold text-xs sm:text-sm text-slate-900 text-right min-w-[70px] sm:min-w-[80px]">
                  R$ {(it.qtd * it.preco).toFixed(2)}
                </div>

                <button
                  onClick={() => removeFromCart(it.codigo)}
                  className="p-1.5 sm:p-2 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                  title="Remover"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* 2. Modalidade de Frete: Carvalima Transportes, Combinar Frete, Retirada */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-2">
              <div>
                <h2 className="font-display font-bold text-base sm:text-lg text-slate-900 flex items-center gap-2">
                  <Truck className="w-5 h-5 text-[#aa820a]" />
                  <span>Opções de Frete & Expedição</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Origem: Várzea Grande - MT · Centro de Distribuição TudoParts
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/40 text-[#aa820a] text-[11px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37] animate-ping" />
                Envios somente para Mato Grosso (MT) no momento
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Opção 1: Carvalima Transportes (Exclusivo MT) */}
              <button
                type="button"
                onClick={() => setFreightType('CARVALIMA')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer relative ${freightType === 'CARVALIMA'
                  ? 'border-[#d4af37] bg-[#d4af37]/10'
                  : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                  }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <b className="text-xs sm:text-sm text-slate-900 block">Carvalima Express</b>
                  <span className="text-[10px] font-bold text-[#aa820a] bg-[#d4af37]/15 px-2 py-0.5 rounded-full border border-[#d4af37]/30">
                    Exclusivo MT
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 block leading-tight">
                  Entrega direta em qualquer cidade de Mato Grosso com seguro total SSW.
                </span>
                {carvalimaQuote.loading ? (
                  <span className="font-display font-bold text-xs text-amber-600 flex items-center gap-1.5 mt-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#aa820a]" />
                    <span>Calculando via Webservice Carvalima...</span>
                  </span>
                ) : carvalimaQuote.erro ? (
                  <div className="mt-2">
                    <span className="font-display font-extrabold text-xs text-amber-700 block">
                      R$ {carvalimaQuote.valor.toFixed(2)} (Taxa Estimada)
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      {carvalimaQuote.erro}
                    </span>
                  </div>
                ) : (
                  <div className="mt-2">
                    <span className="font-display font-extrabold text-sm text-[#aa820a] block">
                      R$ {carvalimaQuote.valor.toFixed(2)} · {carvalimaQuote.dias_uteis || carvalimaQuote.prazo_dias} {(carvalimaQuote.dias_uteis || carvalimaQuote.prazo_dias) === 1 ? 'dia útil' : 'dias úteis'}
                    </span>
                    {carvalimaQuote.data_previsao && (
                      <span className="text-[10px] text-slate-500 font-medium block">
                        Previsão de entrega: {carvalimaQuote.data_previsao}
                      </span>
                    )}
                  </div>
                )}
              </button>

              {/* Opção 2: Entrar em Contato para Combinar Frete */}
              <button
                type="button"
                onClick={() => setFreightType('COMBINAR')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${freightType === 'COMBINAR'
                  ? 'border-[#d4af37] bg-[#d4af37]/10'
                  : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                  }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <b className="text-xs sm:text-sm text-slate-900 block">Combinar Frete</b>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Outros Estados / FOB
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 block leading-tight">
                  Para clientes de fora de MT ou transportadora própria via WhatsApp.
                </span>
                <span className="font-display font-extrabold text-sm text-emerald-700 block mt-2">
                  A combinar (Sem taxa)
                </span>
              </button>

              {/* Opção 3: Retirada no Balcão */}
              <button
                type="button"
                onClick={() => setFreightType('RETIRA')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${freightType === 'RETIRA'
                  ? 'border-[#d4af37] bg-[#d4af37]/10'
                  : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                  }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <b className="text-xs sm:text-sm text-slate-900 block">Retirada Balcão</b>
                  <span className="text-[10px] font-bold text-slate-700 bg-slate-200 px-2 py-0.5 rounded-full border border-slate-300">
                    Várzea Grande
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 block leading-tight">
                  Retire com sua equipe na Av. Couto Magalhães em Várzea Grande/MT.
                </span>
                <span className="font-display font-extrabold text-sm text-slate-700 block mt-2">
                  Grátis (Imediato)
                </span>
              </button>
            </div>

            {/* Alerta de Restrição Territorial quando CEP/UF não for Mato Grosso */}
            {isForaDeMt && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <b className="font-bold text-amber-950 block mb-0.5">Destino fora do Estado de Mato Grosso</b>
                  <span>
                    No momento, o envio direto online pela transportadora Carvalima está ativo <strong>exclusivamente para cidades de Mato Grosso (MT)</strong>. Para pedidos em outros estados, selecione a modalidade <strong>"Combinar Frete"</strong> para alinharmos o despacho via WhatsApp com transportadora parceira.
                  </span>
                </div>
              </div>
            )}

            {/* Detalhes do Frete Selecionado */}
            {freightType === 'COMBINAR' && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div>
                  <b className="text-slate-900 block">Deseja despachar por outra transportadora?</b>
                  <span className="text-slate-500">
                    Nosso time de expedição combina o embarque imediatamente com a sua transportadora de confiança.
                  </span>
                </div>
                <a
                  href="https://wa.me/5565999116149?text=Olá,%20gostaria%20de%20combinar%20o%20frete%20de%20peças%20para%20minha%20empresa."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition-all inline-flex items-center gap-1.5 flex-shrink-0 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp (65) 9911-6149</span>
                </a>
              </div>
            )}

            {freightType !== 'RETIRA' && (
              <div className="space-y-3 pt-2">
                {/* Banner de Identificação / Login do Cliente */}
                {isLoggedIn && customer ? (
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span>Comprando como: <b>{customer.nome}</b> ({customer.documento})</span>
                    </div>
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full">
                      Cliente Autenticado
                    </span>
                  </div>
                ) : (
                  <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-[#aa820a] flex-shrink-0" />
                      <span>Já possui conta de cliente na TudoParts?</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openAuthModal('login')}
                      className="px-3 py-1 rounded-xl bg-white border border-amber-300 text-amber-900 font-bold text-xs hover:bg-amber-100 cursor-pointer shadow-sm transition-colors"
                    >
                      Fazer Login & Preencher Dados
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Razão Social / Nome *</label>
                    <input
                      type="text"
                      value={destinatario.nome}
                      onChange={(e) => setDestinatario({ ...destinatario, nome: e.target.value })}
                      className="w-full h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">CNPJ / CPF *</label>
                    <input
                      type="text"
                      value={destinatario.cnpj}
                      onChange={(e) => setDestinatario({ ...destinatario, cnpj: e.target.value })}
                      placeholder="00.000.000/0001-00"
                      className="w-full h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-[11px] font-bold text-slate-700">CEP de Entrega *</label>
                      <span className="text-[10px] text-[#aa820a] font-mono font-bold">Faixa MT: 78000 a 78899</span>
                    </div>
                    <input
                      type="text"
                      value={destinatario.cep}
                      onChange={(e) => setDestinatario({ ...destinatario, cep: e.target.value })}
                      onBlur={handleCepBlur}
                      placeholder="78110-400"
                      className="w-full h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Cidade / Estado (UF) *</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={destinatario.cidade}
                        onChange={(e) => setDestinatario({ ...destinatario, cidade: e.target.value })}
                        placeholder="Várzea Grande / Cuiabá / Sinop"
                        className="flex-1 h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37]"
                      />
                      <input
                        type="text"
                        value={destinatario.uf}
                        onChange={(e) => setDestinatario({ ...destinatario, uf: e.target.value })}
                        maxLength={2}
                        className="w-14 h-9 px-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 uppercase text-center font-bold outline-none focus:border-[#d4af37]"
                        title="Envios online para Mato Grosso (MT)"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Endereço de Entrega *</label>
                    <input
                      type="text"
                      value={destinatario.endereco}
                      onChange={(e) => setDestinatario({ ...destinatario, endereco: e.target.value })}
                      placeholder="Rua, Avenida, Número, Bairro, Galpão"
                      className="w-full h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37]"
                    />
                  </div>
                </div>
              </div>
            )}

            {freightType === 'RETIRA' && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#aa820a] flex-shrink-0 mt-0.5" />
                <div className="text-xs text-slate-700">
                  <b className="text-slate-900 block mb-0.5">Endereço para Coleta / Retirada:</b>
                  Av. Couto Magalhães, 2785 · Centro Norte · Várzea Grande - MT (CEP 78.110-400).
                  <span className="text-slate-500 block mt-1">Horário: Seg a Sex das 07h30 às 18h00.</span>
                </div>
              </div>
            )}
          </div>

          {/* 3. Pagamento Online */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display font-bold text-base sm:text-lg text-slate-900 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#aa820a]" />
                <span>Forma de Pagamento Online</span>
              </h2>
              <span className="text-[10px] text-emerald-700 font-mono font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                GATEWAY SEGURO SSL
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('pix')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${paymentMethod === 'pix'
                  ? 'border-[#d4af37] bg-[#d4af37]/10'
                  : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                  }`}
              >
                <div className="flex justify-between items-center mb-1">
                  <b className="text-xs sm:text-sm text-slate-900">PIX Imediato</b>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200">
                    5% OFF
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 block">
                  Aprovação instantânea e liberação imediata para separação.
                </span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cartao')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${paymentMethod === 'cartao'
                  ? 'border-[#d4af37] bg-[#d4af37]/10'
                  : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                  }`}
              >
                <div className="flex justify-between items-center mb-1">
                  <b className="text-xs sm:text-sm text-slate-900">Cartão de Crédito</b>
                  <span className="text-[10px] font-bold text-[#aa820a] bg-[#d4af37]/15 px-1.5 py-0.5 rounded-md border border-[#d4af37]/30">
                    Até 12x
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 block">
                  Visa, Mastercard, Elo, Hipercard com parcelamento flexível.
                </span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('boleto')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${paymentMethod === 'boleto'
                  ? 'border-[#d4af37] bg-[#d4af37]/10'
                  : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                  }`}
              >
                <div className="flex justify-between items-center mb-1">
                  <b className="text-xs sm:text-sm text-slate-900">Boleto Faturado</b>
                  <span className="text-[10px] font-bold text-slate-700 bg-slate-200 px-1.5 py-0.5 rounded-md">
                    PJ / Produtor
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 block">
                  Condições especiais para frotistas cadastrados no CNPJ.
                </span>
              </button>
            </div>

            {/* Painel do Método de Pagamento Selecionado */}
            {paymentMethod === 'pix' && (
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-700">Desconto exclusivo via PIX:</span>
                  <span className="text-emerald-700 font-bold font-mono">- R$ {descontoPix.toFixed(2)}</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  O QR Code e o código PIX Copia e Cola serão gerados ao clicar em finalizar. Chave CNPJ: <b className="text-slate-900 font-mono">64.343.943/0001-08</b>.
                </p>
              </div>
            )}

            {paymentMethod === 'cartao' && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Número do Cartão *</label>
                    <input
                      type="text"
                      placeholder="0000 0000 0000 0000"
                      value={cardData.numero}
                      onChange={(e) => setCardData({ ...cardData, numero: e.target.value })}
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Nome no Cartão *</label>
                    <input
                      type="text"
                      placeholder="NOME COMO NO CARTAO"
                      value={cardData.titular}
                      onChange={(e) => setCardData({ ...cardData, titular: e.target.value })}
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 uppercase outline-none focus:border-[#d4af37]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Validade *</label>
                      <input
                        type="text"
                        placeholder="MM/AA"
                        value={cardData.validade}
                        onChange={(e) => setCardData({ ...cardData, validade: e.target.value })}
                        className="w-full h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">CVV *</label>
                      <input
                        type="text"
                        placeholder="123"
                        maxLength={4}
                        value={cardData.cvv}
                        onChange={(e) => setCardData({ ...cardData, cvv: e.target.value })}
                        className="w-full h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37]"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Opção de Parcelamento</label>
                    <select
                      value={parcelas}
                      onChange={(e) => setParcelas(Number(e.target.value))}
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37]"
                    >
                      <option value={1}>1x de R$ {totalComFrete.toFixed(2)} (À vista sem juros)</option>
                      <option value={2}>2x de R$ {(totalComFrete / 2).toFixed(2)} sem juros</option>
                      <option value={3}>3x de R$ {(totalComFrete / 3).toFixed(2)} sem juros</option>
                      <option value={6}>6x de R$ {(totalComFrete / 6).toFixed(2)} sem juros</option>
                      <option value={10}>10x de R$ {(totalComFrete / 10).toFixed(2)} sem juros</option>
                      <option value={12}>12x de R$ {(totalComFrete / 12).toFixed(2)} sem juros</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'boleto' && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <b className="text-slate-900 block">Faturamento Empresarial com Emissão de Boleto:</b>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Disponível para pessoas jurídicas e produtores rurais com cadastro ativo. O boleto bancário é gerado junto com a DANFE e transmitido diretamente para o e-mail cadastrado ou WhatsApp do financeiro.
                </p>
              </div>
            )}

            <div className="pt-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Observações de Faturamento / Número da Ordem de Compra
              </label>
              <input
                type="text"
                value={observacaoNf}
                onChange={(e) => setObservacaoNf(e.target.value)}
                placeholder="Ex.: OC-4890, enviar XML para fiscal@suaempresa.com.br, faturar em 28 dias..."
                className="w-full h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37]"
              />
            </div>
          </div>
        </div>

        {/* Coluna da Direita: Resumo Financeiro Fixo */}
        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 sticky top-24 space-y-4 shadow-sm">
          <h2 className="font-display font-bold text-lg text-slate-900">Resumo do Pedido</h2>

          <div className="space-y-2 text-xs divide-y divide-slate-100">
            <div className="flex justify-between text-slate-600 pt-2">
              <span>Subtotal Peças ({items.length})</span>
              <span className="font-bold text-slate-900">R$ {subtotal.toFixed(2)}</span>
            </div>

            <div className="flex justify-between text-slate-600 pt-2">
              <span>Frete ({freightType})</span>
              <span className="font-bold text-slate-900">
                {valorFrete > 0 ? `R$ ${valorFrete.toFixed(2)}` : 'R$ 0,00'}
              </span>
            </div>

            {descontoPix > 0 && (
              <div className="flex justify-between text-emerald-700 pt-2">
                <span>Desconto PIX (5%)</span>
                <span className="font-bold font-mono">- R$ {descontoPix.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between text-slate-900 font-display text-xl font-extrabold pt-3">
              <span>Total Final</span>
              <span className="text-[#aa820a]">R$ {totalComFrete.toFixed(2)}</span>
            </div>
          </div>

          <button
            onClick={handleFinalizar}
            disabled={submitting}
            className="w-full h-12 rounded-full gold-gradient text-black font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-110 shadow-lg shadow-[#d4af37]/25 transition-all cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Gravando Pedido...' : 'Transmitir Pedido à TudoParts'}
          </button>

          <p className="text-[11px] text-slate-400 text-center flex items-center justify-center gap-1.5 leading-relaxed pt-1">
            <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>Faturamento seguro TUDO PARTS E CIA LTDA.</span>
          </p>
        </div>
      </div>
    </div>
  );
};
