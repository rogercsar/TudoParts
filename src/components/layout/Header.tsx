import React, { useState, useEffect, useRef } from 'react';
import { Search, Menu, ShoppingCart, Bell, User as UserIcon, Lock, CheckCircle2, ChevronDown, Package, Truck, Layers, RotateCcw, ShieldCheck, Building2, LogIn, UserPlus, LogOut } from 'lucide-react';
import { useLead } from '../../context/LeadContext';
import { useCart } from '../../context/CartContext';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { api } from '../../services/api';

interface HeaderProps {
  onOpenDrawer: () => void;
  onSearch: (term: string) => void;
  onNavigate: (view: string, param?: any) => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenDrawer, onSearch, onNavigate }) => {
  const { isUnlocked, leadName, openLeadModal, resetAccess, userAvatar } = useLead();
  const { customer, isLoggedIn, openAuthModal, logout: logoutCustomer } = useCustomerAuth();
  const { totalItems } = useCart();
  const [searchTerm, setSearchTerm] = useState('');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [bellMenuOpen, setBellMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<any[]>([]);

  const accountRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadNotifications = async () => {
    try {
      const d = await api.getNotifications();
      setNotifications(d.notificacoes || []);
      setUnreadCount(d.nao_lidas || 0);
    } catch { }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchTerm);
  };

  const handleToggleBell = () => {
    setBellMenuOpen(!bellMenuOpen);
    if (!bellMenuOpen && unreadCount > 0) {
      api.markNotificationsAsRead().then(() => setUnreadCount(0)).catch(() => { });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#121417]/95 backdrop-blur-md border-b border-[#242932]">
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 md:px-8 py-2.5 sm:py-3 min-h-[60px] sm:min-h-[70px] flex items-center justify-between gap-2.5 sm:gap-4">
        {/* Esquerda: Logo Tudo Parts e Cia + Menu Categorias */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Logo Tudo Parts e Cia Oficial */}
          <div
            onClick={() => onNavigate('home')}
            className="flex items-center cursor-pointer select-none flex-shrink-0 group"
            title="Tudo Parts e Cia · O que não tem, a gente acha"
          >
            <img
              src="/logo.png"
              alt="Tudo Parts e Cia - O que não tem, a gente acha"
              width="160"
              height="48"
              fetchPriority="high"
              decoding="async"
              className="h-10 sm:h-12 md:h-13 w-auto object-contain hover:brightness-110 group-hover:scale-[1.02] transition-all"
            />
          </div>

          {/* Botão de Categorias */}
          <button
            onClick={onOpenDrawer}
            className="inline-flex items-center justify-center sm:gap-2 h-10 sm:h-11 w-10 sm:w-auto px-0 sm:px-4 rounded-full border border-[#242932] bg-[#171a1f] text-slate-200 font-semibold text-xs sm:text-sm hover:border-[#d4af37] hover:text-[#f3d079] hover:bg-[#d4af37]/10 transition-all cursor-pointer flex-shrink-0"
            title="Menu & Categorias de Peças"
          >
            <Menu className="w-4 h-4 text-[#d4af37]" />
            <span className="hidden sm:inline">Categorias</span>
          </button>
        </div>

        {/* Campo de Busca (Desktop: linha central) */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden md:flex flex-1 max-w-[620px] items-center bg-[#0d0f12] border border-[#242932] rounded-full px-4 h-11 focus-within:border-[#d4af37] focus-within:ring-2 focus-within:ring-[#d4af37]/20 transition-all"
        >
          <Search className="w-4 h-4 text-slate-500 mr-2 flex-shrink-0" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por código, part number ou descrição..."
            className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-500 outline-none"
          />
          <button
            type="submit"
            className="ml-2 px-4 py-1.5 rounded-full gold-gradient text-black text-xs font-bold hover:brightness-110 transition-all cursor-pointer flex-shrink-0"
          >
            Buscar
          </button>
        </form>

        {/* Ações da Direita */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          {/* Status do Lead / Ver Preços (Desktop) */}
          {/* <button
            onClick={() => {
              if (!isUnlocked) openLeadModal();
            }}
            className={`hidden lg:inline-flex items-center gap-2 h-10 px-4 rounded-full text-xs font-bold transition-all cursor-pointer ${isUnlocked
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
              : 'bg-[#d4af37]/15 border border-[#d4af37] text-[#f3d079] hover:brightness-110 shadow-lg shadow-[#d4af37]/10'
              }`}
          >
            {isUnlocked ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Preços Liberados</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>Ver Preços</span>
              </>
            )}
          </button>*/}

          {/* Sininho de Notificações */}
          <div className="relative" ref={bellRef}>
            <button
              onClick={handleToggleBell}
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-full border border-[#242932] bg-[#171a1f] flex items-center justify-center text-slate-300 hover:border-[#d4af37] hover:text-[#f3d079] transition-all cursor-pointer relative"
              title="Notificações"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold min-w-5 h-5 rounded-full flex items-center justify-center px-1 border-2 border-[#090a0c]">
                  {unreadCount}
                </span>
              )}
            </button>

            {bellMenuOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#16191f] border border-[#242932] rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-4 py-3 bg-[#111317] border-b border-[#242932] flex items-center justify-between">
                  <span className="font-bold text-sm text-white">Notificações do Sistema</span>
                  <button
                    onClick={() => {
                      onNavigate('orders');
                      setBellMenuOpen(false);
                    }}
                    className="text-xs text-[#d4af37] hover:underline font-semibold cursor-pointer"
                  >
                    Ver pedidos
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-[#242932]">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">Nenhum aviso no momento.</div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-3.5 hover:bg-[#1f232a] transition-colors cursor-pointer ${!n.lida_em ? 'bg-[#d4af37]/5 border-l-2 border-[#d4af37]' : ''
                          }`}
                        onClick={() => {
                          onNavigate('orders');
                          setBellMenuOpen(false);
                        }}
                      >
                        <p className="text-xs font-bold text-slate-200">{n.titulo}</p>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{n.mensagem}</p>
                        <span className="text-[10px] text-slate-500 mt-2 block">
                          {new Date(n.criado_em).toLocaleDateString('pt-BR')} às{' '}
                          {new Date(n.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Minha Conta / Login de Cliente */}
          <div className="relative" ref={accountRef}>
            {isLoggedIn && customer ? (
              <button
                onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                className="flex items-center gap-2.5 h-11 pl-1.5 pr-3.5 rounded-full border border-[#d4af37]/60 bg-[#171a1f] text-slate-200 hover:border-[#d4af37] transition-all cursor-pointer shadow-sm shadow-[#d4af37]/10"
              >
                <div className="w-8 h-8 rounded-full gold-gradient text-black flex items-center justify-center font-bold text-xs ring-1 ring-[#d4af37]">
                  {customer.nome ? customer.nome.charAt(0).toUpperCase() : 'C'}
                </div>
                <div className="text-left hidden lg:block max-w-[130px]">
                  <span className="text-xs font-bold text-white block truncate leading-tight">
                    {customer.nome_fantasia || customer.nome}
                  </span>
                  <span className="text-[10px] text-[#f3d079] block leading-tight">
                    Cliente {customer.tipo_pessoa}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
            ) : (
              <button
                onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                className="flex items-center gap-2 h-10 sm:h-11 px-3 sm:px-4 rounded-full border border-[#242932] hover:border-[#d4af37] bg-[#171a1f] text-slate-200 hover:text-white transition-all cursor-pointer"
              >
                <UserIcon className="w-4 h-4 text-[#d4af37]" />
                <div className="text-left hidden sm:block">
                  <span className="text-xs font-bold block leading-tight text-white">Entrar / Cadastrar</span>
                  <span className="text-[10px] text-slate-400 block leading-tight">Minha Conta</span>
                </div>
                <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5" />
              </button>
            )}

            {accountMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-[#16191f] border border-[#242932] rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                {isLoggedIn && customer ? (
                  <div className="px-3.5 py-3 border-b border-[#242932] mb-1.5 bg-[#121417] rounded-xl">
                    <b className="text-xs text-white block truncate">{customer.nome}</b>
                    <span className="text-[11px] text-slate-400 font-mono block mt-0.5">{customer.documento}</span>
                    <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#d4af37]/20 text-[#f3d079] border border-[#d4af37]/30">
                      Conta Ativa · {customer.segmento || 'Cliente E-commerce'}
                    </span>
                  </div>
                ) : (
                  <div className="p-2 border-b border-[#242932] mb-1.5 space-y-1.5">
                    <button
                      onClick={() => {
                        openAuthModal('login');
                        setAccountMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-center gap-2 py-2 rounded-xl gold-gradient text-black font-extrabold text-xs cursor-pointer hover:brightness-110 shadow-sm"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Entrar na Minha Conta</span>
                    </button>
                    <button
                      onClick={() => {
                        openAuthModal('register');
                        setAccountMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#20252e] hover:bg-[#282f3a] text-white font-bold text-xs cursor-pointer transition-colors"
                    >
                      <UserPlus className="w-3.5 h-3.5 text-[#d4af37]" />
                      <span>Criar Cadastro Grátis</span>
                    </button>
                  </div>
                )}

                <button
                  onClick={() => {
                    onNavigate('orders');
                    setAccountMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-[#f3d079] hover:bg-[#d4af37]/10 transition-colors cursor-pointer"
                >
                  <Package className="w-4 h-4 text-[#d4af37]" />
                  <span>Meus Pedidos & Compras</span>
                </button>
                <button
                  onClick={() => {
                    onNavigate('machine');
                    setAccountMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-[#f3d079] hover:bg-[#d4af37]/10 transition-colors cursor-pointer"
                >
                  <Truck className="w-4 h-4 text-[#d4af37]" />
                  <span>Buscar por Máquina</span>
                </button>
                <button
                  onClick={() => {
                    onNavigate('import');
                    setAccountMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-[#f3d079] hover:bg-[#d4af37]/10 transition-colors cursor-pointer"
                >
                  <Layers className="w-4 h-4 text-[#d4af37]" />
                  <span>Importar Lista de Cotação</span>
                </button>
                <button
                  onClick={() => {
                    onNavigate('about');
                    setAccountMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-[#f3d079] hover:bg-[#d4af37]/10 transition-colors cursor-pointer"
                >
                  <Building2 className="w-4 h-4 text-[#d4af37]" />
                  <span>Sobre a Empresa</span>
                </button>
                <div className="h-px bg-[#242932] my-1.5"></div>


                {isLoggedIn && customer ? (
                  <button
                    onClick={() => {
                      logoutCustomer();
                      setAccountMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sair da Conta (Logout)</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      resetAccess();
                      setAccountMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Redefinir Acesso</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Carrinho */}
          <button
            onClick={() => onNavigate('cart')}
            className="h-10 sm:h-11 px-3 sm:px-4 rounded-full border border-[#242932] bg-[#171a1f] flex items-center gap-2 text-slate-200 hover:border-[#d4af37] hover:text-[#f3d079] hover:bg-[#d4af37]/10 transition-all cursor-pointer relative"
            title="Carrinho de Compras"
          >
            <ShoppingCart className="w-4 h-4 text-[#d4af37]" />
            {totalItems > 0 && (
              <span className="bg-gradient-to-r from-[#f6d37d] to-[#d4af37] text-black font-extrabold text-[11px] min-w-5 h-5 rounded-full flex items-center justify-center px-1 border border-black shadow">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Barra de Busca Mobile Dedicada (< 768px) */}
      <div className="md:hidden px-3 pb-2.5 max-w-[1360px] mx-auto">
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center bg-[#0d0f12] border border-[#242932] rounded-full px-3.5 h-10 w-full focus-within:border-[#d4af37] focus-within:ring-2 focus-within:ring-[#d4af37]/20 transition-all shadow-inner"
        >
          <Search className="w-3.5 h-3.5 text-slate-500 mr-2 flex-shrink-0" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar peça, código OEM ou máquina..."
            className="w-full bg-transparent text-xs text-slate-100 placeholder-slate-500 outline-none"
          />
          <button
            type="submit"
            className="ml-2 px-3.5 py-1 rounded-full gold-gradient text-black text-[11px] font-bold hover:brightness-110 transition-all cursor-pointer flex-shrink-0 shadow-sm"
          >
            Buscar
          </button>
        </form>
      </div>
    </header>
  );
};

