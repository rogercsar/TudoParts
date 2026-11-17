import React, { useState } from 'react';
import { ArrowLeft, FileSpreadsheet, Plus, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { useCart } from '../context/CartContext';

interface ImportListPageProps {
  onBack: () => void;
  onNavigateCart: () => void;
  onToast: (msg: string) => void;
}

export const ImportListPage: React.FC<ImportListPageProps> = ({ onBack, onNavigateCart, onToast }) => {
  const { addToCart } = useCart();
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);

  const handleProcess = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setResultMessage(null);

    const lines = text.split('\n');
    let count = 0;

    for (const l of lines) {
      const parts = l.trim().split(/\s+/);
      const cod = parts[0];
      const qtd = parseInt(parts[1], 10) || 1;
      if (!cod) continue;

      try {
        const d = await api.getProductByCode(cod);
        if (d.produto) {
          addToCart(d.produto, qtd);
          count++;
        }
      } catch {}
    }

    setLoading(false);
    if (count > 0) {
      setResultMessage(`${count} item(ns) localizados e adicionados ao carrinho com sucesso!`);
      onToast(`${count} peças adicionadas ao carrinho!`);
    } else {
      setResultMessage('Nenhum código correspondente encontrado no catálogo.');
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 md:px-8 py-8">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar</span>
      </button>

      <div className="max-w-2xl bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-[#d4af37]/15 border border-[#d4af37]/30 text-[#aa820a] flex items-center justify-center">
            <FileSpreadsheet className="w-5 h-5 text-[#aa820a]" />
          </div>
          <div>
            <h2 className="font-display font-bold text-xl text-slate-900">Importar Lista de Cotação Rápida</h2>
            <p className="text-xs text-slate-500">Cole múltiplos códigos de peças com suas quantidades</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 mt-4 mb-2 leading-relaxed">
          Formato: Digite um item por linha no formato <code className="text-[#aa820a] font-mono bg-slate-100 px-1 rounded">código quantidade</code> (exemplo: <code className="text-[#aa820a] font-mono bg-slate-100 px-1 rounded">1481 10</code>):
        </p>

        <textarea
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="1481 10&#10;1074 5&#10;2097 2&#10;1283 50"
          className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-mono text-slate-900 outline-none focus:border-[#d4af37] resize-vertical"
        ></textarea>

        {resultMessage && (
          <div className="mt-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center justify-between">
            <span>{resultMessage}</span>
            <button
              onClick={onNavigateCart}
              className="text-[#f3d079] hover:underline font-bold"
            >
              Ir ao Carrinho →
            </button>
          </div>
        )}

        <button
          onClick={handleProcess}
          disabled={loading || !text.trim()}
          className="w-full mt-4 h-12 rounded-xl gold-gradient text-black font-extrabold text-xs flex items-center justify-center gap-2 hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
        >
          {loading ? 'Consultando Catálogo...' : 'Processar Códigos e Adicionar ao Carrinho'}
        </button>
      </div>
    </div>
  );
};

