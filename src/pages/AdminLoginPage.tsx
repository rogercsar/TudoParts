import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Mail,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  KeyRound,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import { api } from '../services/api';
import { User } from '../types';

interface AdminLoginPageProps {
  onLoginSuccess: (user: User, token: string) => void;
  onBackToStore: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({ onLoginSuccess, onBackToStore }) => {
  const [email, setEmail] = useState('admin@tudoparts.com.br');
  const [senha, setSenha] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const res = await api.loginAdmin(email, senha);
      if (res.ok && res.usuario) {
        onLoginSuccess(res.usuario, res.token);
      } else {
        setErrorMessage('Credenciais inválidas. Verifique seu e-mail e senha.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha na autenticação do operador.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setSenha(demoPass);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen bg-[#090a0c] text-slate-100 flex flex-col justify-center items-center p-4 selection:bg-[#d4af37]/30 selection:text-[#f3d079] relative overflow-hidden">
      {/* Background Glows decorativos */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-[#d4af37]/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-[#aa820a]/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md relative z-10 space-y-6">
        {/* Botão Superior Voltar à Loja */}
        <div className="flex justify-between items-center">
          <button
            onClick={onBackToStore}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer py-1 px-3 rounded-full hover:bg-[#16191f]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar para a Loja Virtual</span>
          </button>
        </div>

        {/* Card Principal de Login */}
        <div className="bg-[#121417] border border-[#242932] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 backdrop-blur-md">
          {/* Logo & Título */}
          <div className="text-center space-y-3">
            <div className="inline-block cursor-pointer hover:brightness-110 transition-all" onClick={onBackToStore}>
              <img
                src="/logo.png"
                alt="TudoParts"
                className="h-12 w-auto mx-auto object-contain"
              />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-xl text-white tracking-tight flex items-center justify-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#d4af37]" />
                Painel Administrativo
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Acesso exclusivo para operadores, vendedores e gestão TudoParts
              </p>
            </div>
          </div>

          {/* Mensagem de Erro */}
          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 mt-0.5 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Formulário */}
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-bold mb-1.5">
                E-mail Corporativo do Operador
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@tudoparts.com.br"
                  className="w-full h-11 pl-10 pr-3.5 bg-[#0b0d10] border border-[#242932] rounded-xl text-white placeholder-slate-500 outline-none focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37]/30 transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-slate-300 font-bold">Senha de Segurança</label>
                <span className="text-[10px] text-slate-500">Recuperação via Suporte TI</span>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite sua senha de acesso"
                  className="w-full h-11 pl-10 pr-10 bg-[#0b0d10] border border-[#242932] rounded-xl text-white placeholder-slate-500 outline-none focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37]/30 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-500 hover:text-slate-300 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center justify-center gap-2 hover:brightness-110 shadow-lg shadow-[#d4af37]/20 cursor-pointer transition-all disabled:opacity-50 mt-2"
            >
              {loading ? 'Autenticando Operador...' : 'Acessar Painel Seguro'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Perfis Rápidos de Demonstração */}
          <div className="pt-4 border-t border-[#242932] space-y-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#d4af37]" /> Acesso Rápido de Teste:
            </span>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin@tudoparts.com.br', 'admin123')}
                className="p-2 rounded-xl bg-[#171a1f] hover:bg-[#20252e] border border-[#242932] text-left text-slate-300 hover:text-white transition-all cursor-pointer group"
              >
                <b className="block text-[11px] text-white group-hover:text-[#f3d079]">Admin</b>
                <span className="text-[9px] text-slate-500 block">Total</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('vendas@tudoparts.com.br', '123')}
                className="p-2 rounded-xl bg-[#171a1f] hover:bg-[#20252e] border border-[#242932] text-left text-slate-300 hover:text-white transition-all cursor-pointer group"
              >
                <b className="block text-[11px] text-white group-hover:text-[#f3d079]">Vendas</b>
                <span className="text-[9px] text-slate-500 block">Comercial</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('estoque@tudoparts.com.br', '123')}
                className="p-2 rounded-xl bg-[#171a1f] hover:bg-[#20252e] border border-[#242932] text-left text-slate-300 hover:text-white transition-all cursor-pointer group"
              >
                <b className="block text-[11px] text-white group-hover:text-[#f3d079]">Estoque</b>
                <span className="text-[9px] text-slate-500 block">Separação</span>
              </button>
            </div>
          </div>
        </div>

        {/* Rodapé institucional */}
        <p className="text-center text-[11px] text-slate-500">
          TudoParts · Sistema Integrado OniPlus ERP & Gestão MT
        </p>
      </div>
    </div>
  );
};

