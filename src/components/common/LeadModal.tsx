import React, { useState } from 'react';
import { X, Lock, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useLead } from '../../context/LeadContext';

interface LeadModalProps {
  onSuccessToast: (msg: string) => void;
}

export const LeadModal: React.FC<LeadModalProps> = ({ onSuccessToast }) => {
  const { modalOpen, closeLeadModal, submitLead, targetProduct } = useLead();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  if (!modalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');
    if (!nome.trim() || !email.trim() || !telefone.trim()) {
      setErro('Por favor preencha todos os campos.');
      return;
    }

    setLoading(true);
    try {
      await submitLead(nome, email, telefone);
      onSuccessToast('Acesso liberado! Tabela de preços e condições TudoParts desbloqueadas.');
    } catch (err: any) {
      setErro(err.message || 'Erro ao registrar pré-cadastro.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-white border border-[#d4af37] rounded-3xl w-full max-w-md p-6 sm:p-8 shadow-2xl relative animate-in zoom-in-95 duration-200 gold-border-glow">
        <button
          onClick={closeLeadModal}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 hover:border-[#d4af37] transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl gold-gradient text-black flex items-center justify-center mx-auto mb-3 shadow-lg shadow-[#d4af37]/20">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="font-display font-extrabold text-2xl text-slate-900 tracking-tight">
            Desbloqueie os <span className="text-[#aa820a]">Preços & Descontos</span>
          </h2>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            Informe seus dados de contato para ter acesso imediato à nossa tabela de preços com pronta-entrega e faturamento corporativo.
          </p>
          {targetProduct && (
            <div className="mt-3 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-[#aa820a] font-mono font-bold truncate">
              Interesse: {targetProduct}
            </div>
          )}
        </div>

        {erro && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
            {erro}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Nome Completo / Empresa *
            </label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Terraplanagem Vale do Aço ou Carlos Silva"
              required
              className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:border-[#d4af37] focus:bg-white focus:ring-2 focus:ring-[#d4af37]/20 outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              E-mail Corporativo *
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="compras@suaempresa.com.br"
              required
              className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:border-[#d4af37] focus:bg-white focus:ring-2 focus:ring-[#d4af37]/20 outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              WhatsApp / Telefone com DDD *
            </label>
            <input
              type="tel"
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              placeholder="(00) 90000-0000"
              required
              className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:border-[#d4af37] focus:bg-white focus:ring-2 focus:ring-[#d4af37]/20 outline-none transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-xl gold-gradient text-black font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer shadow-lg shadow-[#d4af37]/25 mt-2 disabled:opacity-50"
          >
            {loading ? (
              <span>Desbloqueando...</span>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Liberar Tabela de Preços Imediatamente</span>
              </>
            )}
          </button>

          <p className="text-[11px] text-slate-500 text-center flex items-center justify-center gap-1.5 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Seus dados estão protegidos. Atendimento comercial humanizado.</span>
          </p>
        </form>
      </div>
    </div>
  );
};

