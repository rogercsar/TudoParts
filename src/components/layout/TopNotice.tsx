import React from 'react';
import { LayoutDashboard, Truck, MapPin } from 'lucide-react';

interface TopNoticeProps {
  onNavigateAdmin: () => void;
}

export const TopNotice: React.FC<TopNoticeProps> = ({ onNavigateAdmin }) => {
  return (
    <div className="w-full bg-[#0b0d10] border-b border-[#d4af37]/20 px-3 sm:px-6 md:px-10 py-2 text-xs text-slate-400 flex flex-wrap justify-between items-center gap-2">
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
          <Truck className="w-3.5 h-3.5 text-[#d4af37]" />
          <span>
            Envios online no momento <strong className="text-[#f3d079]">exclusivos para Mato Grosso (MT)</strong> via Carvalima e Retirada Balcão
          </span>
        </div>
      </div>

      <button
        onClick={onNavigateAdmin}
        className="text-[#d4af37] hover:text-[#f3d079] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer group text-xs ml-auto"
        title="Acessar Painel da Equipe TudoParts"
      >
        <LayoutDashboard className="w-3.5 h-3.5 transition-transform group-hover:scale-110" />
        Painel Administrativo
      </button>
    </div>
  );
};
