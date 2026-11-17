import React from 'react';
import {
  Building2,
  ShieldCheck,
  Truck,
  Zap,
  Wrench,
  CheckCircle2,
  Award,
  Users,
  MapPin,
  Phone,
  Mail,
  Clock,
  ArrowRight,
  Package,
  Layers,
  FileText,
  FileCheck
} from 'lucide-react';
import { useLead } from '../context/LeadContext';

interface AboutPageProps {
  onNavigate: (view: string, param?: any) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const { isUnlocked, openLeadModal } = useLead();

  const metrics = [
    { label: 'Itens em Catálogo', val: '+15.000', desc: 'Peças e componentes com pronta-entrega e encomenda ágil' },
    { label: 'Equipamentos Atendidos', val: '+8.500', desc: 'Carregadeiras, escavadeiras e motores em operação' },
    { label: 'Agilidade Logística', val: '99,4%', desc: 'Envio rápido via Carvalima Express e retirada balcão' },
    { label: 'Polo Estratégico', val: 'MT', desc: 'Sede em Várzea Grande/MT com foco no território mato-grossense' },
  ];

  const pillars = [
    {
      icon: <Truck className="w-6 h-6 text-[#d4af37]" />,
      title: 'Localização Estratégica em Mato Grosso',
      desc: 'Sediada em Várzea Grande - Mato Grosso, entroncamento logístico do agronegócio e terraplenagem. Envios online dedicados prioritariamente para todo o estado de Mato Grosso (MT) via Carvalima Express ou retirada imediata no balcão.',
    },
    {
      icon: <ShieldCheck className="w-6 h-6 text-emerald-400" />,
      title: 'Procedência e Padrão Rigoroso OEM',
      desc: 'Componentes e peças de reposição que atendem estritamente às especificações técnicas das montadoras. Alta durabilidade para suportar o trabalho severo em lavouras, pedreiras e obras rodoviárias.',
    },
    {
      icon: <Wrench className="w-6 h-6 text-[#d4af37]" />,
      title: 'Consultoria Técnica de Aplicação',
      desc: 'Nossa equipe técnica auxilia na conferência de código original, part number e modelo de máquina para assegurar 100% de compatibilidade e evitar tempo de máquina parada.',
    },
    {
      icon: <FileCheck className="w-6 h-6 text-[#f3d079]" />,
      title: 'Faturamento Ágil & Conformidade Fiscal',
      desc: 'Emissão imediata de Nota Fiscal Eletrônica (NF-e) com canal dedicado para envio automático de XML. Faturamento a prazo para pessoas jurídicas, cooperativas e produtores rurais.',
    },
  ];

  const equipments = [
    { name: 'Pás Carregadeiras', models: 'SDLG (LG918, LG936, LG958), XCMG (LW300, LW500), Lonking, Liugong, CAT' },
    { name: 'Escavadeiras Hidráulicas', models: 'SANY, Hyundai, Volvo, LiuGong, XCMG (14t a 36t)' },
    { name: 'Motores Diesel Pesados', models: 'Weichai (WD615, WP6, WP10), Cummins, Deutz, Perkins, Yuchai' },
    { name: 'Transmissões & Freios', models: 'Transmissões Advance ZL50, ZF 4WG200, pastilhas, hidrovácuos e pinças' },
    { name: 'Sistemas Hidráulicos', models: 'Bombas principais de engrenagem, bombas CBG, comandos hidráulicos e cilindros' },
    { name: 'Filtração Completa', models: 'Filtros lubrificantes, separadores de combustível e elementos de ar' },
  ];

  return (
    <div className="max-w-[1360px] mx-auto px-4 md:px-8 py-8 space-y-16">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#191c22] via-[#121418] to-[#090a0c] border border-[#d4af37]/30 p-8 md:p-14 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#d4af37]/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/40 text-[#f3d079] text-xs font-bold uppercase tracking-wider">
            <Building2 className="w-4 h-4 text-[#d4af37]" />
            Tudo Parts e Cia Ltda · Várzea Grande - MT
          </div>

          <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-white tracking-tight leading-tight">
            Distribuição de Peças para <span className="gold-gradient-text">Linha Pesada & Tratores</span>
          </h1>

          <p className="text-base text-slate-300 leading-relaxed">
            A <b>TUDO PARTS E CIA LTDA</b> é especialista no fornecimento ágil e seguro de peças para carregadeiras, tratores, escavadeiras e motores diesel. Atendemos com excelência frotistas, mineradoras, construtoras e produtores rurais em Mato Grosso e em todo o Brasil.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-3">
            <button
              onClick={() => onNavigate('catalog')}
              className="px-6 py-3.5 rounded-full gold-gradient text-black font-extrabold text-sm inline-flex items-center gap-2 hover:brightness-110 shadow-lg shadow-[#d4af37]/25 transition-all cursor-pointer"
            >
              <span>Ver Catálogo de Peças</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {!isUnlocked && (
              <button
                onClick={() => openLeadModal()}
                className="px-6 py-3.5 rounded-full bg-[#16191f] border border-[#d4af37] text-[#f3d079] font-bold text-sm hover:bg-[#d4af37]/10 transition-all cursor-pointer"
              >
                Cadastre-se para Ver Preços
              </button>
            )}

            <a
              href="https://wa.me/5565999116149?text=Olá,%20gostaria%20de%20solicitar%20uma%20cotação%20de%20peças%20na%20Tudo%20Parts"
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 font-bold text-sm transition-all inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Falar no WhatsApp (65) 9911-6149</span>
            </a>
          </div>
        </div>
      </section>

      {/* MÉTRICAS DE IMPACTO */}
      <section>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map((m, idx) => (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-[#14171d] border border-[#242932] relative overflow-hidden group hover:border-[#d4af37]/50 transition-all shadow-lg"
            >
              <div className="absolute top-0 inset-x-0 h-1 gold-gradient opacity-80"></div>
              <b className="font-display font-extrabold text-3xl sm:text-4xl gold-gradient-text block mb-1">
                {m.val}
              </b>
              <h4 className="text-sm font-bold text-white mb-1.5">{m.label}</h4>
              <p className="text-xs text-slate-400">{m.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PILARES & DIFERENCIAIS */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold text-[#d4af37] uppercase tracking-widest block">
            Nossos Diferenciais
          </span>
          <h2 className="font-display font-extrabold text-3xl text-white">
            Por que escolher a Tudo Parts e Cia
          </h2>
          <p className="text-sm text-slate-400">
            Compromisso com a produtividade no campo, nas minerações e nas rodovias, reduzindo ao máximo o tempo de parada das suas máquinas.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pillars.map((p, idx) => (
            <div
              key={idx}
              className="p-7 rounded-2xl bg-[#14171d] border border-[#242932] hover:border-[#d4af37]/60 hover:bg-[#181c23] transition-all space-y-3 group"
            >
              <div className="w-12 h-12 rounded-xl bg-[#090a0c] border border-[#242932] flex items-center justify-center group-hover:scale-105 transition-transform">
                {p.icon}
              </div>
              <h3 className="font-display font-bold text-lg text-white group-hover:text-[#f3d079] transition-colors">
                {p.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                {p.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* LINHAS E EQUIPAMENTOS ATENDIDOS */}
      <section className="p-8 sm:p-10 rounded-3xl bg-[#111317] border border-[#242932] space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#242932] pb-6">
          <div>
            <h3 className="font-display font-extrabold text-2xl text-white">
              Especialização por Equipamento
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Peças de alta durabilidade e pronta reposição para as principais montadoras do setor.
            </p>
          </div>
          <button
            onClick={() => onNavigate('machine')}
            className="px-5 py-2.5 rounded-full border border-[#d4af37] text-[#f3d079] hover:bg-[#d4af37]/15 font-bold text-xs inline-flex items-center gap-2 transition-all cursor-pointer flex-shrink-0"
          >
            <Truck className="w-4 h-4 text-[#d4af37]" />
            <span>Consultar Peças por Máquina</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {equipments.map((eq, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-[#16191f] border border-[#242932] hover:border-[#d4af37]/40 transition-all space-y-2"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <h4 className="font-bold text-sm text-white">{eq.name}</h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed pl-6">
                {eq.models}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* MISSÃO, VISÃO E VALORES */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-[#14171d] border border-[#242932] space-y-3">
          <div className="w-10 h-10 rounded-xl gold-gradient text-black flex items-center justify-center font-bold">
            <Zap className="w-5 h-5" />
          </div>
          <h3 className="font-display font-bold text-lg text-white">Nossa Missão</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Distribuir peças pesadas com máxima agilidade, precisão técnica e transparência, mantendo o maquinário em pleno funcionamento para gerar riqueza e desenvolvimento aos nossos clientes.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-[#14171d] border border-[#242932] space-y-3">
          <div className="w-10 h-10 rounded-xl gold-gradient text-black flex items-center justify-center font-bold">
            <Award className="w-5 h-5" />
          </div>
          <h3 className="font-display font-bold text-lg text-white">Nossa Visão</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Consolidar a Tudo Parts e Cia como o principal parceiro de reposição técnica de pás carregadeiras e motores diesel no Mato Grosso e nas principais regiões produtivas do país.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-[#14171d] border border-[#242932] space-y-3">
          <div className="w-10 h-10 rounded-xl gold-gradient text-black flex items-center justify-center font-bold">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="font-display font-bold text-lg text-white">Nossos Valores</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Ética nas negociações, seriedade fiscal, garantia de procedência, respeito absoluto aos prazos acordados e foco incansável na satisfação do operador e frotista.
          </p>
        </div>
      </section>

      {/* FICHA CADASTRAL OFICIAL & LOCALIZAÇÃO */}
      <section className="p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-[#121417] to-[#171a1f] border border-[#d4af37]/30 shadow-xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4af37]/15 text-[#f3d079] text-xs font-bold uppercase tracking-wider">
            <MapPin className="w-3.5 h-3.5 text-[#d4af37]" />
            Sede & Atendimento Presencial
          </div>

          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
            Nossa Estrutura em Várzea Grande / MT
          </h2>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Localizada em ponto privilegiado na Avenida Couto Magalhães, nossa unidade conta com pronta-entrega para retirada balcão e setor de expedição ágil para todo o estado de Mato Grosso e demais estados da federação.
          </p>

          <div className="space-y-3 text-xs text-slate-300 pt-2">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#d4af37] flex-shrink-0 mt-0.5" />
              <span>
                <b>Endereço:</b> Av. Couto Magalhães, 2785 · Bairro Centro Norte<br />
                Várzea Grande - MT · CEP 78.110-400
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-[#d4af37] flex-shrink-0" />
              <span>
                <b>Celular 1 (WhatsApp):</b> (65) 9911-6149 / (65) 99911-6149<br />
                <b>Celular 2:</b> (65) 99607-9865
              </span>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#d4af37] flex-shrink-0 mt-0.5" />
              <div>
                <span><b>Email Principal:</b> faturamento01@tudopartsecia.com.br</span><br />
                <span className="text-slate-400"><b>Email p/ envio de XML de NFes:</b> fiscal@tudopartsecia.com.br</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-[#d4af37] flex-shrink-0" />
              <span><b>Horário:</b> Segunda a Sexta das 07h30 às 18h00 · Sábados das 08h00 às 12h00</span>
            </div>
          </div>
        </div>

        {/* CARTÃO DA FICHA CADASTRAL OFICIAL */}
        <div className="p-7 rounded-2xl bg-[#090a0c]/90 border border-[#d4af37]/40 shadow-2xl space-y-4">
          <div className="border-b border-[#242932] pb-3 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-[#f3d079] font-bold uppercase tracking-wider block">Ficha Cadastral Oficial</span>
              <h4 className="font-display font-extrabold text-white text-lg">
                TUDO PARTS E CIA LTDA
              </h4>
            </div>
            <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full flex-shrink-0">
              SITUAÇÃO ATIVA
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-2.5 rounded-lg bg-[#14171d] border border-[#242932]">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">CNPJ</span>
              <span className="text-white font-mono font-bold text-sm">64.343.943/0001-08</span>
            </div>

            <div className="p-2.5 rounded-lg bg-[#14171d] border border-[#242932]">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Inscrição Estadual</span>
              <span className="text-white font-mono font-bold text-sm">14.166.156-9</span>
            </div>

            <div className="p-2.5 rounded-lg bg-[#14171d] border border-[#242932] sm:col-span-2">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Endereço Completo</span>
              <span className="text-white font-semibold">
                Av. Couto Magalhães, 2785 · Centro Norte · Várzea Grande - MT
              </span>
              <span className="text-slate-400 block font-mono text-[11px] mt-0.5">CEP: 78.110-400</span>
            </div>

            <div className="p-2.5 rounded-lg bg-[#14171d] border border-[#242932]">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Telefones de Contato</span>
              <span className="text-white font-mono font-semibold block">(65) 9911-6149</span>
              <span className="text-white font-mono font-semibold block">(65) 99607-9865</span>
            </div>

            <div className="p-2.5 rounded-lg bg-[#14171d] border border-[#242932]">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Faturamento & Vendas</span>
              <span className="text-[#f3d079] font-mono text-[11px] block truncate">
                faturamento01@tudopartsecia.com.br
              </span>
              <span className="text-slate-400 block text-[10px] mt-0.5">Envio de XML: fiscal@tudopartsecia.com.br</span>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-2">
            <button
              onClick={() => onNavigate('catalog')}
              className="flex-1 py-3 rounded-xl gold-gradient text-black font-extrabold text-xs flex items-center justify-center gap-2 hover:brightness-110 transition-all cursor-pointer shadow-md"
            >
              <span>Acessar Catálogo de Peças</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="https://wa.me/5565999116149"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center justify-center gap-2 hover:bg-emerald-500/25 transition-all"
            >
              <span>Chamar no WhatsApp</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
