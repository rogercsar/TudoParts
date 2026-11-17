import React from 'react';

interface QuickShortcutsProps {
  onNavigate: (view: string, param?: any) => void;
}

export const QuickShortcuts: React.FC<QuickShortcutsProps> = ({ onNavigate }) => {
  return (
    <div className="atalhos grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 mb-6 sm:mb-8">
      {/* 1. Mais vendidos */}
      <button
        onClick={() => onNavigate('catalog', { ordenar: 'vendidos' })}
        className="atalho p-3 sm:p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-[#d4af37] hover:bg-slate-50/80 hover:-translate-y-0.5 active:scale-98 transition-all text-left cursor-pointer group shadow-sm flex items-center gap-3"
      >
        <span className="ai w-10 h-10 rounded-xl bg-[#d4af37]/15 text-[#aa820a] border border-[#d4af37]/30 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
            <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
            <polyline points="17 6 23 6 23 12"></polyline>
          </svg>
        </span>
        <span className="min-w-0">
          <b className="block text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#aa820a] transition-colors truncate">
            Mais vendidos
          </b>
          <span className="block text-[10px] sm:text-xs text-slate-500 mt-0.5 truncate">
            O que mais sai na TudoParts
          </span>
        </span>
      </button>

      {/* 2. Por máquina */}
      <button
        onClick={() => onNavigate('machine')}
        className="atalho p-3 sm:p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-[#d4af37] hover:bg-slate-50/80 hover:-translate-y-0.5 active:scale-98 transition-all text-left cursor-pointer group shadow-sm flex items-center gap-3"
      >
        <span className="ai w-10 h-10 rounded-xl bg-[#d4af37]/15 text-[#aa820a] border border-[#d4af37]/30 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
            <path d="M3 17h2l2-6h7l3 6h4"></path>
            <circle cx="7" cy="19" r="2"></circle>
            <circle cx="17" cy="19" r="2"></circle>
            <path d="M12 11V5h4l3 6"></path>
          </svg>
        </span>
        <span className="min-w-0">
          <b className="block text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#aa820a] transition-colors truncate">
            Por máquina
          </b>
          <span className="block text-[10px] sm:text-xs text-slate-500 mt-0.5 truncate">
            Peças compatíveis com seu equipamento
          </span>
        </span>
      </button>

      {/* 3. Importar lista */}
      <button
        onClick={() => onNavigate('import')}
        className="atalho p-3 sm:p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-[#d4af37] hover:bg-slate-50/80 hover:-translate-y-0.5 active:scale-98 transition-all text-left cursor-pointer group shadow-sm flex items-center gap-3"
      >
        <span className="ai w-10 h-10 rounded-xl bg-[#d4af37]/15 text-[#aa820a] border border-[#d4af37]/30 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="17 8 12 3 7 8"></polyline>
            <line x1="12" y1="3" x2="12" y2="15"></line>
          </svg>
        </span>
        <span className="min-w-0">
          <b className="block text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#aa820a] transition-colors truncate">
            Importar lista
          </b>
          <span className="block text-[10px] sm:text-xs text-slate-500 mt-0.5 truncate">
            Cole ou envie a planilha de códigos
          </span>
        </span>
      </button>

      {/* 4. Meus pedidos */}
      <button
        onClick={() => onNavigate('orders')}
        className="atalho p-3 sm:p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-[#d4af37] hover:bg-slate-50/80 hover:-translate-y-0.5 active:scale-98 transition-all text-left cursor-pointer group shadow-sm flex items-center gap-3"
      >
        <span className="ai w-10 h-10 rounded-xl bg-[#d4af37]/15 text-[#aa820a] border border-[#d4af37]/30 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <path d="M16 10a4 4 0 0 1-8 0"></path>
          </svg>
        </span>
        <span className="min-w-0">
          <b className="block text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#aa820a] transition-colors truncate">
            Meus pedidos
          </b>
          <span className="block text-[10px] sm:text-xs text-slate-500 mt-0.5 truncate">
            Acompanhe cada etapa até a entrega
          </span>
        </span>
      </button>
    </div>
  );
};
