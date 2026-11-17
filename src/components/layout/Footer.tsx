import React from 'react';
import { MapPin, Phone, Mail, Clock, ShieldCheck } from 'lucide-react';

interface FooterProps {
  onNavigate: (view: string, param?: any) => void;
  onOpenLeadModal: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenLeadModal }) => {
  return (
    <footer className="bg-[#0c0e12] border-t border-[#242932] relative mt-20">
      <div className="absolute -top-[1px] inset-x-0 h-[1px] gold-gradient opacity-60"></div>
      
      <div className="max-w-[1360px] mx-auto px-4 md:px-8 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Coluna 1: Marca & Sobre */}
        <div className="space-y-4">
          <div
            onClick={() => onNavigate('home')}
            className="cursor-pointer select-none group inline-block"
            title="Tudo Parts e Cia · O que não tem, a gente acha"
          >
            <img
              src="/logo.png"
              alt="Tudo Parts e Cia - O que não tem, a gente acha"
              width="180"
              height="54"
              loading="lazy"
              decoding="async"
              className="h-14 sm:h-16 w-auto object-contain hover:brightness-110 group-hover:scale-[1.02] transition-all"
            />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Distribuidora especializada no fornecimento ágil de peças de reposição, componentes hidráulicos, filtros e sistemas de frenagem para pás carregadeiras, escavadeiras e equipamentos de linha pesada.
          </p>
        </div>

        {/* Coluna 2: Navegação */}
        <div>
          <h4 className="font-display font-bold text-sm text-white mb-4 relative pb-2 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-6 after:h-[2px] after:bg-[#d4af37]">
            Navegação Rápida
          </h4>
          <ul className="space-y-2.5 text-xs text-slate-400">
            <li>
              <button onClick={() => onNavigate('home')} className="hover:text-[#f3d079] hover:translate-x-1 transition-all cursor-pointer">
                Página Inicial
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('about')} className="hover:text-[#f3d079] hover:translate-x-1 transition-all cursor-pointer font-bold text-slate-300">
                Sobre a TudoParts
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('catalog', { ordenar: 'vendidos' })} className="hover:text-[#f3d079] hover:translate-x-1 transition-all cursor-pointer">
                Mais Vendidos
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('machine')} className="hover:text-[#f3d079] hover:translate-x-1 transition-all cursor-pointer">
                Buscar por Máquina
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('import')} className="hover:text-[#f3d079] hover:translate-x-1 transition-all cursor-pointer">
                Importar Lista de Códigos
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('orders')} className="hover:text-[#f3d079] hover:translate-x-1 transition-all cursor-pointer">
                Acompanhar Meus Pedidos
              </button>
            </li>
            <li>
              <button onClick={onOpenLeadModal} className="hover:text-[#f3d079] hover:translate-x-1 transition-all cursor-pointer text-[#d4af37] font-bold">
                Desbloquear Tabela de Preços
              </button>
            </li>
          </ul>
        </div>

        {/* Coluna 3: Categorias */}
        <div>
          <h4 className="font-display font-bold text-sm text-white mb-4 relative pb-2 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-6 after:h-[2px] after:bg-[#d4af37]">
            Linhas de Peças
          </h4>
          <ul className="space-y-2.5 text-xs text-slate-400">
            <li>
              <button onClick={() => onNavigate('catalog', { grupo: 'SISTEMA HIDRAULICO' })} className="hover:text-[#f3d079] hover:translate-x-1 transition-all cursor-pointer">
                Sistema Hidráulico & Bombas
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('catalog', { grupo: 'MOTOR' })} className="hover:text-[#f3d079] hover:translate-x-1 transition-all cursor-pointer">
                Motores & Componentes Internos
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('catalog', { grupo: 'CHASSI' })} className="hover:text-[#f3d079] hover:translate-x-1 transition-all cursor-pointer">
                Freios, Pastilhas e Chassi
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('catalog', { grupo: 'FILTRO DE OLEO' })} className="hover:text-[#f3d079] hover:translate-x-1 transition-all cursor-pointer">
                Filtros de Óleo & Combustível
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('catalog', { grupo: 'FILTRO DE AR' })} className="hover:text-[#f3d079] hover:translate-x-1 transition-all cursor-pointer">
                Filtros de Ar Primário & Secundário
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('catalog', { grupo: 'TRANSMISSAO / CONVERSOR' })} className="hover:text-[#f3d079] hover:translate-x-1 transition-all cursor-pointer">
                Transmissão & Conversores de Torque
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('catalog', { grupo: 'SISTEMA ELETRICO' })} className="hover:text-[#f3d079] hover:translate-x-1 transition-all cursor-pointer">
                Motores de Partida & Alternadores
              </button>
            </li>
          </ul>
        </div>

        {/* Coluna 4: Atendimento & Sede */}
        <div className="space-y-3.5 text-xs text-slate-300">
          <h4 className="font-display font-bold text-sm text-white mb-4 relative pb-2 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-6 after:h-[2px] after:bg-[#d4af37]">
            Atendimento & Sede
          </h4>
          <div className="flex items-start gap-3">
            <MapPin className="w-4 h-4 text-[#d4af37] flex-shrink-0 mt-0.5" />
            <span>Av. Couto Magalhães, 2785 · Centro Norte<br />Várzea Grande - MT, CEP 78.110-400</span>
          </div>
          <div className="flex items-center gap-3">
            <Phone className="w-4 h-4 text-[#d4af37] flex-shrink-0" />
            <a href="https://wa.me/5565999116149" target="_blank" rel="noopener noreferrer" className="hover:text-[#f3d079] transition-colors">
              (65) 9911-6149 · WhatsApp Comercial
            </a>
          </div>
          <div className="flex items-center gap-3">
            <Phone className="w-4 h-4 text-[#d4af37] flex-shrink-0" />
            <span>(65) 99607-9865 · Televendas</span>
          </div>
          <div className="flex items-center gap-3">
            <Mail className="w-4 h-4 text-[#d4af37] flex-shrink-0" />
            <span>faturamento01@tudopartsecia.com.br</span>
          </div>
          <div className="flex items-center gap-3">
            <Clock className="w-4 h-4 text-[#d4af37] flex-shrink-0" />
            <span>Segunda a Sexta: 07:30 às 18:00</span>
          </div>
        </div>
      </div>

      {/* Sub-footer */}
      <div className="bg-[#07080a] border-t border-[#242932] px-4 md:px-8 py-5">
        <div className="max-w-[1360px] mx-auto text-center text-xs text-slate-500">
          <span>
            © 2026 TUDO PARTS E CIA LTDA · CNPJ 64.343.943/0001-08 · IE 14.166.156-9. Todos os direitos reservados.
          </span>
        </div>
      </div>
    </footer>
  );
};

