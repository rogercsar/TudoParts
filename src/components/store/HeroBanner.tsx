import React from 'react';
import { ArrowRight, ShieldCheck, Truck, Zap } from 'lucide-react';
import { useLead } from '../../context/LeadContext';

interface HeroBannerProps {
  onNavigateCatalog: () => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ onNavigateCatalog }) => {
  const { isUnlocked, openLeadModal } = useLead();

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#191c22] to-[#0e1014] border border-[#d4af37]/30 p-8 sm:p-12 mb-10 shadow-2xl shadow-black">
      {/* Glow Dourado de Fundo */}
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#d4af37]/15 blur-3xl pointer-events-none"></div>

      <div className="relative z-10 max-w-2xl">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/40 text-[#f3d079] text-xs font-bold uppercase tracking-wider mb-4">
          <Zap className="w-3.5 h-3.5 text-[#d4af37]" />
          Distribuição Direta TudoParts
        </div>

        <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-white tracking-tight leading-tight">
          Peças e Componentes para <span className="text-[#f3d079]">Linha Pesada & Carregadeiras</span>
        </h2>

        <p className="text-sm text-slate-300 mt-3.5 leading-relaxed">
          Estoque centralizado com envio seguro CIF para todo o Brasil ou retirada imediata no Centro de Distribuição em Indaial/SC. Peças de alto rendimento para pás carregadeiras e escavadeiras.
        </p>

        <div className="flex flex-wrap items-center gap-4 mt-7">
          {isUnlocked ? (
            <button
              onClick={onNavigateCatalog}
              className="px-6 py-3 rounded-full gold-gradient text-black font-extrabold text-sm inline-flex items-center gap-2 hover:brightness-110 shadow-lg shadow-[#d4af37]/25 transition-all cursor-pointer"
            >
              <span>Explorar Catálogo Completo</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => openLeadModal()}
              className="px-6 py-3 rounded-full gold-gradient text-black font-extrabold text-sm inline-flex items-center gap-2 hover:brightness-110 shadow-lg shadow-[#d4af37]/25 transition-all cursor-pointer"
            >
              <span>Desbloquear Tabela de Preços</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          <div className="flex items-center gap-5 text-xs text-slate-400 font-semibold">
            <span className="flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-[#d4af37]" />
              Despacho Imediato
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Garantia de Procedência
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

