import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { Product } from '../../types';
import { useLead } from '../../context/LeadContext';
import { useCart } from '../../context/CartContext';

interface ProductCardProps {
  product: Product;
  onOpenDetail: (code: string) => void;
  onToast: (msg: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onOpenDetail, onToast }) => {
  const { isUnlocked, openLeadModal } = useLead();
  const { addToCart } = useCart();
  const [imgError, setImgError] = useState(false);

  const temEstoque = (product.estoque || 0) > 0;
  const imagem = product.imagem_url || (product.fotos && product.fotos[0]) || '';

  const handleAction = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isUnlocked) {
      openLeadModal(product.nome);
    } else if (temEstoque) {
      addToCart(product, 1);
      onToast(`1x ${product.nome} adicionado ao carrinho!`);
    }
  };

  return (
    <div
      onClick={() => onOpenDetail(product.codigo)}
      className="card bg-white border border-slate-200/90 rounded-2xl p-2.5 flex flex-col hover:border-[#d4af37] hover:shadow-xl hover:shadow-slate-200/70 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group"
    >
      {/* Foto (.ph) */}
      <div className="ph aspect-square bg-slate-50 rounded-xl overflow-hidden relative flex items-center justify-center border border-slate-100">
        {imagem && !imgError ? (
          <img
            src={imagem}
            alt={product.nome}
            width="240"
            height="240"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <span className="noimg text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            sem foto
          </span>
        )}
      </div>

      {/* Informações (.info) */}
      <div className="info p-1.5 flex-1 flex flex-col pt-2">
        <div className="pn text-[10px] font-mono text-slate-500 font-semibold tracking-wide uppercase truncate">
          {product.part_number ? `PN ${product.part_number}` : `CÓD ${product.codigo}`}
        </div>
        <div className="nome text-xs font-bold text-slate-900 leading-snug mt-1 cursor-pointer line-clamp-2 min-h-[32px] group-hover:text-[#aa820a] transition-colors">
          {product.nome}
        </div>

        <div className="foot flex items-center justify-between mt-auto pt-2.5 border-t border-slate-100">
          <span
            className={`est text-[10px] font-bold px-2 py-0.5 rounded-full ${
              temEstoque
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-rose-50 text-rose-600 border border-rose-200'
            }`}
          >
            {temEstoque ? `${product.estoque} ${(product.unidade_medida || 'UN').toLowerCase()}` : 'sem estoque'}
          </span>

          <span className="preco font-display font-extrabold text-sm sm:text-base text-slate-900">
            {isUnlocked ? (
              `R$ ${Number(product.preco).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            ) : (
              <span className="inline-flex items-center gap-1 text-xs text-[#aa820a] font-bold">
                <Lock className="w-3 h-3 text-[#aa820a]" />
                <span>Ver preço</span>
              </span>
            )}
          </span>
        </div>
      </div>

      {/* Botão de Adicionar (.add) */}
      <button
        onClick={handleAction}
        disabled={!temEstoque && isUnlocked}
        className={`add mt-2 w-full py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
          !temEstoque && isUnlocked
            ? 'add no bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            : isUnlocked
            ? 'gold-gradient text-black font-extrabold hover:brightness-105 shadow-sm shadow-[#d4af37]/30'
            : 'bg-[#d4af37]/15 border border-[#d4af37]/50 text-[#855d04] font-extrabold hover:bg-[#d4af37]/25'
        }`}
      >
        {!temEstoque && isUnlocked ? (
          <span>Indisponível</span>
        ) : isUnlocked ? (
          <>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-3.5 h-3.5">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            <span>Adicionar</span>
          </>
        ) : (
          <>
            <Lock className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>Liberar Preços</span>
          </>
        )}
      </button>
    </div>
  );
};
