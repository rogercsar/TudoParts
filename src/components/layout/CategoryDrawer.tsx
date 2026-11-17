import React from 'react';
import { X, Home, Grid, Flame, Truck, FileSpreadsheet, Cog, ChevronRight, Building2 } from 'lucide-react';
import { CategoryGroup } from '../../types';

interface CategoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  groups: CategoryGroup[];
  onSelectCategory: (group: string) => void;
  onNavigate: (view: string, param?: any) => void;
}

export const CategoryDrawer: React.FC<CategoryDrawerProps> = ({
  isOpen,
  onClose,
  groups,
  onSelectCategory,
  onNavigate,
}) => {
  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 transition-opacity animate-in fade-in"
        onClick={onClose}
      />
      <aside className="fixed top-0 left-0 bottom-0 w-[min(380px,90vw)] bg-[#121418] border-r border-[#242932] z-50 flex flex-col shadow-2xl animate-in slide-in-from-left duration-200">
        <div className="p-4 border-b border-[#242932] flex items-center justify-between">
          <img
            src="/logo.png"
            alt="Tudo Parts e Cia"
            className="h-9 w-auto object-contain cursor-pointer"
            onClick={() => {
              onNavigate('home');
              onClose();
            }}
          />
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#171a1f] border border-[#242932] flex items-center justify-center text-slate-400 hover:text-white hover:border-[#d4af37] transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider px-3 pt-2 pb-1">
            Loja TudoParts
          </div>
          <button
            onClick={() => {
              onNavigate('home');
              onClose();
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-200 hover:bg-[#d4af37]/10 hover:text-[#f3d079] transition-all cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[#171a1f] border border-[#242932] flex items-center justify-center text-[#d4af37]">
              <Home className="w-4 h-4" />
            </div>
            <span>Página Inicial</span>
          </button>
          <button
            onClick={() => {
              onNavigate('catalog');
              onClose();
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-200 hover:bg-[#d4af37]/10 hover:text-[#f3d079] transition-all cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[#171a1f] border border-[#242932] flex items-center justify-center text-[#d4af37]">
              <Grid className="w-4 h-4" />
            </div>
            <span>Todos os Produtos</span>
          </button>
          <button
            onClick={() => {
              onNavigate('catalog', { ordenar: 'vendidos' });
              onClose();
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-200 hover:bg-[#d4af37]/10 hover:text-[#f3d079] transition-all cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[#171a1f] border border-[#242932] flex items-center justify-center text-[#d4af37]">
              <Flame className="w-4 h-4" />
            </div>
            <span>Mais Vendidos</span>
          </button>
          <button
            onClick={() => {
              onNavigate('machine');
              onClose();
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-200 hover:bg-[#d4af37]/10 hover:text-[#f3d079] transition-all cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[#171a1f] border border-[#242932] flex items-center justify-center text-[#d4af37]">
              <Truck className="w-4 h-4" />
            </div>
            <span>Buscar por Máquina</span>
          </button>
          <button
            onClick={() => {
              onNavigate('import');
              onClose();
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-200 hover:bg-[#d4af37]/10 hover:text-[#f3d079] transition-all cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[#171a1f] border border-[#242932] flex items-center justify-center text-[#d4af37]">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <span>Importar Lista de Peças</span>
          </button>
          <button
            onClick={() => {
              onNavigate('about');
              onClose();
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-200 hover:bg-[#d4af37]/10 hover:text-[#f3d079] transition-all cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[#171a1f] border border-[#242932] flex items-center justify-center text-[#d4af37]">
              <Building2 className="w-4 h-4" />
            </div>
            <span>Sobre a TudoParts</span>
          </button>

          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider px-3 pt-5 pb-1">
            Categorias em Estoque
          </div>
          {groups.map((g) => (
            <button
              key={g.grupo}
              onClick={() => {
                onSelectCategory(g.grupo);
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-300 hover:bg-[#d4af37]/10 hover:text-[#f3d079] transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#171a1f] border border-[#242932] flex items-center justify-center text-[#d4af37] group-hover:border-[#d4af37]">
                  <Cog className="w-4 h-4" />
                </div>
                <span className="truncate">{g.grupo}</span>
              </div>
              <span className="text-xs text-slate-500 font-mono flex-shrink-0 ml-2">
                {g.com_saldo} un
              </span>
            </button>
          ))}
        </div>
      </aside>
    </>
  );
};

