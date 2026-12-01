import React, { useState, useEffect } from 'react';
import { Product } from '../types';
import { api } from '../services/api';
import { useLead } from '../context/LeadContext';
import { useCart } from '../context/CartContext';

interface ProductDetailPageProps {
  productCode: string;
  onBack: () => void;
  onToast: (msg: string) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ productCode, onBack, onToast }) => {
  const { isUnlocked, openLeadModal } = useLead();
  const { addToCart } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activePhoto, setActivePhoto] = useState('');
  const [imgError, setImgError] = useState(false);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setLoading(true);
    setImgError(false);
    api.getProductByCode(productCode)
      .then((d) => {
        setProduct(d.produto);
        const fotosList = (d.produto.fotos && d.produto.fotos.length > 0)
          ? d.produto.fotos
          : (d.produto.imagem_url ? [d.produto.imagem_url] : []);
        setActivePhoto(fotosList[0] || '');
        setImgError(false);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [productCode]);

  if (loading) {
    return (
      <div className="max-w-[1360px] mx-auto px-4 py-20 text-center text-slate-400 font-medium">
        Carregando detalhes técnicos da peça...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-white mb-2">Peça não localizada</h2>
        <button onClick={onBack} className="text-[#d4af37] font-bold text-sm hover:underline cursor-pointer">
          Voltar ao catálogo
        </button>
      </div>
    );
  }

  const temEstoque = (product.estoque || 0) > 0;
  const fotosRaw = (product.fotos && product.fotos.length > 0)
    ? product.fotos
    : (product.imagem_url ? [product.imagem_url] : []);
  const fotos = fotosRaw.filter(Boolean).slice(0, 3);

  const handleAddToCart = () => {
    if (!isUnlocked) {
      openLeadModal(product.nome);
      return;
    }
    addToCart(product, quantity);
    onToast(`${quantity}x ${product.nome} adicionado ao carrinho!`);
  };

  return (
    <main id="main" className="max-w-[1360px] mx-auto px-4 md:px-8 py-8">
      {/* Botão Voltar */}
      <button className="voltar" onClick={onBack}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        <span>Voltar</span>
      </button>

      {/* Card Principal da Peça */}
      <div className="prod">
        {/* Galeria de Fotos (Até 3 Imagens) */}
        <div className="prod-gal">
          <div className="big">
            {activePhoto && !imgError ? (
              <img
                id="prodBig"
                src={activePhoto}
                alt={product.nome}
                width="400"
                height="400"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="text-xs font-bold text-slate-500 uppercase">Sem foto disponível</div>
            )}
          </div>

          {/* Miniaturas das 3 fotos */}
          {fotos.length > 0 && (
            <div className="thumbs">
              {fotos.map((f, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={activePhoto === f ? 'on' : ''}
                  onClick={() => {
                    setActivePhoto(f);
                    setImgError(false);
                  }}
                  title={`Foto ${idx + 1}`}
                >
                  <img
                    src={f}
                    alt={`Ângulo ${idx + 1}`}
                    width="80"
                    height="80"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                    }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Detalhes da Peça */}
        <div className="prod-det">
          <div className="pn">
            {product.part_number ? `PART NUMBER ${product.part_number}` : `CÓD. ${product.codigo}`}
          </div>

          <h1>{product.nome}</h1>

          {/* Disponibilidade */}
          <div className="prod-secao">
            <div className="sl">Disponibilidade</div>
            <div className={`disp-box ${temEstoque ? '' : 'no'}`}>
              <small>Saldo em estoque</small>
              <b>{temEstoque ? `${product.estoque} ${(product.unidade_medida || 'UN').toUpperCase()}` : 'ESGOTADO'}</b>
            </div>
          </div>

          {/* Preço de Parceiro */}
          {isUnlocked ? (
            <div className="prod-preco">
              R$ {Number(product.preco).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              <small>por {(product.unidade_medida || 'UN').toUpperCase()} · preço de parceiro</small>
            </div>
          ) : (
            <div className="my-5 p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80">
              <b className="text-[#b45309] text-sm block">🔒 Preço de Parceiro Sob Consulta</b>
              <p className="text-xs text-slate-600 mt-1 mb-3">
                Informe seus dados para visualizar a tabela de preços de atacado e faturamento.
              </p>
              <button
                type="button"
                onClick={() => openLeadModal(product.nome)}
                className="px-4 py-2 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer hover:brightness-110 shadow-md shadow-[#d4af37]/20"
              >
                Desbloquear Preço e Comprar
              </button>
            </div>
          )}

          {/* Observação / Aplicação */}
          {product.observacao_catalogo && (
            <div className="prod-secao">
              <div className="sl">Observação / Aplicação</div>
              <div className="obs">{product.observacao_catalogo}</div>
            </div>
          )}

          {/* Medidas e Peso */}
          <div className="prod-secao">
            <div className="sl">Medidas e Peso</div>
            <div className="medidas">
              <div className="medida">
                <div className="ml">Altura</div>
                <div className="mv">{product.altura_cm ? `${product.altura_cm} cm` : '—'}</div>
              </div>
              <div className="medida">
                <div className="ml">Largura</div>
                <div className="mv">{product.largura_cm ? `${product.largura_cm} cm` : '—'}</div>
              </div>
              <div className="medida">
                <div className="ml">Comprim.</div>
                <div className="mv">{product.comprimento_cm ? `${product.comprimento_cm} cm` : '—'}</div>
              </div>
              <div className="medida">
                <div className="ml">Peso</div>
                <div className="mv">{product.peso_kg ? `${product.peso_kg} kg` : '—'}</div>
              </div>
            </div>
          </div>

          {/* EAN */}
          {product.ean && (
            <div className="prod-secao">
              <div className="sl">EAN</div>
              <div className="obs mono" style={{ fontSize: '13px' }}>
                {product.ean}
              </div>
            </div>
          )}

          {/* Máquinas e Equipamentos Compatíveis */}
          {product.maquinas && product.maquinas.length > 0 && (
            <div className="prod-secao">
              <div className="sl">Máquinas e Equipamentos Compatíveis</div>
              <div className="flex flex-wrap gap-2 mt-2">
                {product.maquinas.map((m) => (
                  <span
                    key={m}
                    className="px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-[#aa820a]"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Tags */}
          {product.tags && product.tags.length > 0 && (
            <div className="prod-secao">
              <div className="sl">Tags de Aplicação</div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {product.tags.map((t) => (
                  <span
                    key={t}
                    className="px-2.5 py-0.5 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-700"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Seção de Compra / Stepper + Botão Adicionar */}
          <div className="compra">
            <div className="stepper">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Diminuir quantidade"
              >
                −
              </button>
              <input
                id="prodQtd"
                type="number"
                value={quantity}
                min={1}
                max={product.estoque || 9999}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
              />
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.estoque || 9999, q + 1))}
                aria-label="Aumentar quantidade"
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="btn-add"
              disabled={!temEstoque}
              onClick={handleAddToCart}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              <span>{temEstoque ? 'Adicionar ao carrinho' : 'Item Indisponível no Momento'}</span>
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
