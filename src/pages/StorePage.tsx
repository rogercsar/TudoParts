import React, { useState, useEffect, useRef } from 'react';
import { QuickShortcuts } from '../components/store/QuickShortcuts';
import { ProductCard } from '../components/common/ProductCard';
import { Product, CategoryGroup } from '../types';
import { api } from '../services/api';
import { useLead } from '../context/LeadContext';
import { ArrowLeft, Layers, ChevronLeft, ChevronRight } from 'lucide-react';

interface StorePageProps {
  viewMode: 'home' | 'catalog';
  categoryFilter?: string;
  manufacturerFilter?: string;
  modelFilter?: string;
  searchTerm?: string;
  orderFilter?: string;
  onOpenDetail: (code: string) => void;
  onOpenDrawer?: () => void;
  onNavigate: (view: string, param?: any) => void;
  onToast: (msg: string) => void;
}

// Lista oficial com as 13 categorias do portal e contagens
const DEFAULT_GROUPS: CategoryGroup[] = [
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
  { grupo: 'PNEUS', com_saldo: 5 },
];

// Ícones exatos por categoria em SVG conforme estrutura de referência
const renderCategoryIcon = (grupo?: string) => {
  if (!grupo || typeof grupo !== 'string') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
        <circle cx="12" cy="12" r="3"></circle>
      </svg>
    );
  }
  const g = grupo.toUpperCase();

  if (g === 'MOTOR') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
        <path d="M4 11h12l3-3v8"></path>
        <path d="M4 11v6h12"></path>
        <path d="M9 8V5h4v3"></path>
      </svg>
    );
  }
  if (g === 'PECAS DIVERSAS') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
        <rect x="3" y="3" width="7" height="7" rx="1"></rect>
        <rect x="14" y="3" width="7" height="7" rx="1"></rect>
        <rect x="3" y="14" width="7" height="7" rx="1"></rect>
        <rect x="14" y="14" width="7" height="7" rx="1"></rect>
      </svg>
    );
  }
  if (g.includes('TRANSMISSAO') || g.includes('CONVERSOR')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
        <circle cx="12" cy="12" r="3"></circle>
        <path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"></path>
      </svg>
    );
  }
  if (g === 'EIXO') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
        <circle cx="12" cy="12" r="3"></circle>
        <path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"></path>
      </svg>
    );
  }
  if (g.includes('HIDRAULIC')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
        <path d="M12 2s6 7 6 12a6 6 0 0 1-12 0c0-5 6-12 6-12z"></path>
      </svg>
    );
  }
  if (g.includes('ELETRIC')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
      </svg>
    );
  }
  if (g.includes('FILTRO')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
        <path d="M3 4h18l-7 8v7l-4 2v-9z"></path>
      </svg>
    );
  }
  if (g.includes('ARREFECIMENTO')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
        <path d="M12 2s6 7 6 12a6 6 0 0 1-12 0c0-5 6-12 6-12z"></path>
      </svg>
    );
  }
  if (g.includes('PNEU')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
        <circle cx="12" cy="12" r="9"></circle>
        <circle cx="12" cy="12" r="3"></circle>
      </svg>
    );
  }
  // Padrão / CHASSI / CABINE E LATARIA / FPS
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
      <rect x="3" y="3" width="7" height="7" rx="1"></rect>
      <rect x="14" y="3" width="7" height="7" rx="1"></rect>
      <rect x="3" y="14" width="7" height="7" rx="1"></rect>
      <rect x="14" y="14" width="7" height="7" rx="1"></rect>
    </svg>
  );
};

export const StorePage: React.FC<StorePageProps> = ({
  viewMode,
  categoryFilter,
  manufacturerFilter,
  modelFilter,
  searchTerm,
  orderFilter = 'vendidos',
  onOpenDetail,
  onOpenDrawer,
  onNavigate,
  onToast,
}) => {
  const { leadName } = useLead();
  const [products, setProducts] = useState<Product[]>([]);
  const [groups, setGroups] = useState<CategoryGroup[]>(DEFAULT_GROUPS);
  const [loading, setLoading] = useState(true);

  // Paginação (20 em 20 por página)
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const productsSectionRef = useRef<HTMLDivElement>(null);

  // Controle de scroll horizontal dos chips
  const chipsRef = useRef<HTMLDivElement>(null);

  // Drag com mouse
  const isDown = useRef(false);
  const startX = useRef(0);
  const scrollLeftVal = useRef(0);

  useEffect(() => {
    const el = chipsRef.current;
    if (!el) return;

    // Converte scroll vertical da roda do mouse em scroll horizontal
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY !== 0) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, [groups]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!chipsRef.current) return;
    isDown.current = true;
    startX.current = e.pageX - chipsRef.current.offsetLeft;
    scrollLeftVal.current = chipsRef.current.scrollLeft;
  };

  const handleMouseLeaveOrUp = () => {
    isDown.current = false;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDown.current || !chipsRef.current) return;
    e.preventDefault();
    const x = e.pageX - chipsRef.current.offsetLeft;
    const walk = (x - startX.current) * 1.5;
    chipsRef.current.scrollLeft = scrollLeftVal.current - walk;
  };

  useEffect(() => {
    setLoading(true);
    setCurrentPage(1);
    api.getProducts({
      q: searchTerm,
      grupo: categoryFilter,
      fabricante: manufacturerFilter,
      modelo: modelFilter,
      ordenar: orderFilter,
      limit: 200,
    })
      .then((d) => setProducts(d.produtos || []))
      .catch(() => { })
      .finally(() => setLoading(false));
  }, [categoryFilter, manufacturerFilter, modelFilter, searchTerm, orderFilter, viewMode]);

  useEffect(() => {
    api.getCategoryGroups()
      .then((d) => {
        if (d.grupos && d.grupos.length > 0) {
          const map = new Map<string, number>();
          DEFAULT_GROUPS.forEach(g => map.set(g.grupo, g.com_saldo));
          d.grupos.forEach((g: any) => {
            const nomeGrupo = String(g.grupo || g.nome || '').trim();
            if (nomeGrupo) {
              map.set(nomeGrupo, Number(g.com_saldo ?? g.qtd ?? 0));
            }
          });

          const merged: CategoryGroup[] = Array.from(map.entries())
            .filter(([grupo]) => Boolean(grupo))
            .map(([grupo, com_saldo]) => ({
              grupo,
              com_saldo
            }));
          setGroups(merged);
        }
      })
      .catch(() => { });
  }, []);

  const getPageTitle = () => {
    if (modelFilter) return `${manufacturerFilter} · ${modelFilter}`;
    if (manufacturerFilter) return `Equipamentos ${manufacturerFilter}`;
    if (categoryFilter) return categoryFilter;
    if (searchTerm) return `Resultados para "${searchTerm}"`;
    if (orderFilter === 'vendidos') return 'Mais vendidos';
    return 'Catálogo Completo';
  };

  // Cálculos de Paginação (20 em 20 por página)
  const totalPages = Math.max(1, Math.ceil(products.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, products.length);
  const currentProducts = products.slice(startIndex, endIndex);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);
    productsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main id="main" className="max-w-[1360px] mx-auto px-3 sm:px-6 md:px-8 py-3 sm:py-6">
      {/* 1. SEÇÃO OLÁ / SAUDAÇÃO COM PAUTA */}
      {viewMode === 'home' && !categoryFilter && !searchTerm && !manufacturerFilter && (
        <>
          <div className="ola flex flex-wrap items-center justify-between gap-4 py-3 sm:py-5 mb-5 sm:mb-6">
            <div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight flex items-center gap-2.5 flex-wrap">
                <span>Olá, {leadName || 'Tem tudo'}</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Busque por código, part number ou descrição — ou navegue pelas categorias.
              </p>
            </div>
          </div>

          {/* 2. ATALHOS RÁPIDOS */}
          <QuickShortcuts onNavigate={onNavigate} />

          {/* 3. SEÇÃO CATEGORIAS */}
          <div className="secao flex items-center justify-between mb-3" style={{ marginTop: 0 }}>
            <h2 className="font-display font-bold text-lg sm:text-xl text-slate-900">Categorias</h2>
            <a
              onClick={() => {
                if (onOpenDrawer) onOpenDrawer();
                else onNavigate('catalog');
              }}
              className="text-xs text-[#aa820a] font-bold hover:underline cursor-pointer"
            >
              Ver todas
            </a>
          </div>

          {/* CHIPS DE CATEGORIAS COM SCROLL SUAVE */}
          <div
            ref={chipsRef}
            onMouseDown={handleMouseDown}
            onMouseLeave={handleMouseLeaveOrUp}
            onMouseUp={handleMouseLeaveOrUp}
            onMouseMove={handleMouseMove}
            className="chips flex gap-2 overflow-x-auto pb-1 mb-7 scroll-smooth select-none cursor-grab active:cursor-grabbing no-scrollbar"
            id="homeCats"
            style={{ WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {groups.map((g) => (
              <button
                key={g.grupo}
                onClick={() => onNavigate('catalog', { grupo: g.grupo })}
                className="chip inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-slate-200/90 bg-white text-slate-800 text-xs font-semibold hover:border-[#d4af37] hover:bg-slate-50 hover:text-slate-950 active:scale-95 transition-all flex-shrink-0 cursor-pointer shadow-sm group whitespace-nowrap"
              >
                <span className="ci text-[#aa820a] group-hover:scale-110 transition-transform">
                  {renderCategoryIcon(g.grupo)}
                </span>
                <span className="leading-none font-semibold uppercase tracking-tight">{g.grupo}</span>
                <small className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200 leading-none">
                  {g.com_saldo}
                </small>
              </button>
            ))}
          </div>
        </>
      )}

      {/* 4. SEÇÃO PRODUTOS / MAIS VENDIDOS */}
      <div ref={productsSectionRef} className="secao flex items-center justify-between mb-4 scroll-mt-24">
        <div className="flex items-center gap-3">
          {(viewMode === 'catalog' || categoryFilter || searchTerm || manufacturerFilter) && (
            <button
              onClick={() => onNavigate('home')}
              className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:border-[#d4af37] shadow-sm transition-all cursor-pointer mr-1"
              title="Voltar ao início"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <h2 className="font-display font-extrabold text-xl sm:text-2xl text-slate-900 tracking-tight">
              {getPageTitle()}
            </h2>
            <span className="text-[11px] text-slate-500 block mt-0.5 font-medium">
              {loading ? (
                'Carregando peças...'
              ) : (
                <>
                  {products.length} peça(s) no catálogo
                  {totalPages > 1 && ` • Exibindo ${startIndex + 1} a ${endIndex} (Pág. ${currentPage} de ${totalPages})`}
                </>
              )}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {totalPages > 1 && (
            <div className="hidden sm:flex items-center gap-1 bg-white border border-slate-200/90 rounded-xl p-1 text-xs text-slate-500 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-slate-400 px-1.5">Itens/Pág:</span>
              <button
                type="button"
                onClick={() => { setItemsPerPage(20); setCurrentPage(1); }}
                className={`px-2 py-0.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  itemsPerPage === 20
                    ? 'gold-gradient text-black font-extrabold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                20
              </button>
              <button
                type="button"
                onClick={() => { setItemsPerPage(40); setCurrentPage(1); }}
                className={`px-2 py-0.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  itemsPerPage === 40
                    ? 'gold-gradient text-black font-extrabold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                40
              </button>
            </div>
          )}

          {viewMode === 'home' && !categoryFilter && !searchTerm && (
            <a
              onClick={() => onNavigate('catalog', { ordenar: 'vendidos' })}
              className="text-xs text-[#aa820a] font-bold hover:underline cursor-pointer"
            >
              Ver todos
            </a>
          )}
        </div>
      </div>

      {/* 5. GRID DE PRODUTOS */}
      {loading ? (
        <div className="py-20 text-center text-slate-500 text-sm">
          Carregando peças e componentes...
        </div>
      ) : products.length === 0 ? (
        <div className="py-20 text-center bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
          <Layers className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="font-bold text-lg text-slate-900 mb-1">Nenhum item localizado</h3>
          <p className="text-xs text-slate-500 mb-5">
            Tente buscar com outros termos ou selecione outra categoria de equipamentos.
          </p>
          <button
            onClick={() => onNavigate('catalog')}
            className="px-5 py-2.5 rounded-full gold-gradient text-black font-extrabold text-xs cursor-pointer shadow-md shadow-[#d4af37]/20 hover:brightness-105"
          >
            Ver Todas as Peças
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3.5" id="buscaGrid">
            {currentProducts.map((p) => (
              <ProductCard
                key={p.codigo}
                product={p}
                onOpenDetail={onOpenDetail}
                onToast={onToast}
              />
            ))}
          </div>

          {/* BARRA DE CONTROLE DE PAGINAÇÃO (20 em 20 por página) */}
          {totalPages > 1 && (
            <div className="mt-8 pt-6 border-t border-slate-200/90 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-slate-500 font-medium text-center sm:text-left">
                Exibindo <b className="text-slate-900">{startIndex + 1}</b> a <b className="text-slate-900">{endIndex}</b> de <b className="text-slate-900">{products.length}</b> peças
                <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-[#aa820a] border border-amber-200">
                  {itemsPerPage} por página
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:border-[#d4af37] hover:text-black transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 shadow-sm"
                  title="Página anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Anterior</span>
                </button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => handlePageChange(pageNum)}
                      className={`w-9 h-9 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        currentPage === pageNum
                          ? 'gold-gradient text-black font-extrabold shadow-md shadow-[#d4af37]/20 scale-105'
                          : 'bg-white border border-slate-200 text-slate-700 hover:border-[#d4af37] hover:text-black shadow-sm'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:border-[#d4af37] hover:text-black transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 shadow-sm"
                  title="Próxima página"
                >
                  <span className="hidden sm:inline">Próxima</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="text-[11px] text-slate-400 font-medium">
                Página <b className="text-slate-700">{currentPage}</b> de <b className="text-slate-700">{totalPages}</b>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
};
