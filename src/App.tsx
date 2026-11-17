import React, { useState, useEffect } from 'react';
import { DialogProvider, useDialog } from './context/DialogContext';
import { LeadProvider, useLead } from './context/LeadContext';
import { CartProvider } from './context/CartContext';
import { CustomerAuthProvider } from './context/CustomerAuthContext';
import { TopNotice } from './components/layout/TopNotice';
import { Header } from './components/layout/Header';
import { CategoryDrawer } from './components/layout/CategoryDrawer';
import { Footer } from './components/layout/Footer';
import { LeadModal } from './components/common/LeadModal';
import { CustomerAuthModal } from './components/auth/CustomerAuthModal';
import { Toast } from './components/common/Toast';
import { StorePage } from './pages/StorePage';
import { MachineSearch } from './components/store/MachineSearchModal';
import { CategoryGroup, User } from './types';
import { api } from './services/api';

// Code Splitting / Lazy Loading de páginas para desempenho máximo no Lighthouse
const ProductDetailPage = React.lazy(() => import('./pages/ProductDetailPage').then(m => ({ default: m.ProductDetailPage })));
const CartPage = React.lazy(() => import('./pages/CartPage').then(m => ({ default: m.CartPage })));
const OrdersPage = React.lazy(() => import('./pages/OrdersPage').then(m => ({ default: m.OrdersPage })));
const ImportListPage = React.lazy(() => import('./pages/ImportListPage').then(m => ({ default: m.ImportListPage })));
const AdminPage = React.lazy(() => import('./pages/AdminPage').then(m => ({ default: m.AdminPage })));
const AdminLoginPage = React.lazy(() => import('./pages/AdminLoginPage').then(m => ({ default: m.AdminLoginPage })));
const AboutPage = React.lazy(() => import('./pages/AboutPage').then(m => ({ default: m.AboutPage })));

type ViewMode = 'home' | 'catalog' | 'product' | 'cart' | 'orders' | 'import' | 'machine' | 'admin' | 'about';
type AdminTab = 'dashboard' | 'leads' | 'customers' | 'products' | 'orders' | 'settings' | 'users' | 'profile';

interface RouteInfo {
  view: ViewMode;
  param?: string;
  adminTab?: AdminTab;
  searchTerm?: string;
  orderFilter?: string;
}

function parseRoute(): RouteInfo {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  const pathname = window.location.pathname.replace(/^\//, '').trim();

  const routeStr = hash || pathname;
  const segments = routeStr.split('/').filter(Boolean).map(s => decodeURIComponent(s));
  const base = (segments[0] || '').toLowerCase();
  const sub = segments[1] || '';

  const searchParams = new URLSearchParams(window.location.search);
  const q = searchParams.get('busca') || searchParams.get('q') || '';
  const ordenar = searchParams.get('ordenar') || undefined;
  const grupoQuery = searchParams.get('grupo') || undefined;

  // Painel Administrativo
  if (base === 'admin' || base === 'painel') {
    let adminTab: AdminTab = 'dashboard';
    const subLower = sub.toLowerCase();
    if (subLower === 'leads') adminTab = 'leads';
    else if (subLower === 'clientes' || subLower === 'customers') adminTab = 'customers';
    else if (subLower === 'produtos' || subLower === 'products' || subLower === 'pecas') adminTab = 'products';
    else if (subLower === 'pedidos' || subLower === 'orders') adminTab = 'orders';
    else if (subLower === 'config' || subLower === 'settings' || subLower === 'configuracoes') adminTab = 'settings';
    else if (subLower === 'usuarios' || subLower === 'users' || subLower === 'operadores') adminTab = 'users';
    else if (subLower === 'perfil' || subLower === 'profile') adminTab = 'profile';
    return { view: 'admin', adminTab };
  }

  if (base === 'carrinho' || base === 'cart') return { view: 'cart' };
  if (base === 'pedidos' || base === 'orders') return { view: 'orders' };

  if (base === 'produto' || base === 'product' || base === 'peca') {
    return { view: 'product', param: sub };
  }

  if (base === 'catalogo' || base === 'catalog' || base === 'produtos') {
    return {
      view: 'catalog',
      param: sub || grupoQuery,
      searchTerm: q,
      orderFilter: ordenar
    };
  }

  if (base === 'categoria' || base === 'category') {
    return { view: 'catalog', param: sub || grupoQuery };
  }

  if (base === 'maquinas' || base === 'maquina' || base === 'machine') return { view: 'machine' };
  if (base === 'importar' || base === 'import') return { view: 'import' };
  if (base === 'sobre' || base === 'about') return { view: 'about' };

  if (q) {
    return { view: 'catalog', searchTerm: q, orderFilter: ordenar };
  }

  return { view: 'home' };
}

function syncRoute(
  view: ViewMode,
  options?: {
    param?: string;
    adminTab?: AdminTab;
    searchTerm?: string;
    orderFilter?: string;
    replace?: boolean;
  }
) {
  let path = '/';
  const query = new URLSearchParams();

  if (view === 'home') {
    path = '/';
  } else if (view === 'admin') {
    const tabAliases: Record<string, string> = {
      dashboard: '',
      leads: 'leads',
      customers: 'clientes',
      products: 'produtos',
      orders: 'pedidos',
      settings: 'config',
      users: 'usuarios',
      profile: 'perfil'
    };
    const tabSlug = options?.adminTab ? tabAliases[options.adminTab] : '';
    path = tabSlug ? `/admin/${tabSlug}` : '/admin';
  } else if (view === 'cart') {
    path = '/carrinho';
  } else if (view === 'orders') {
    path = '/pedidos';
  } else if (view === 'product') {
    path = `/produto/${encodeURIComponent(options?.param || '')}`;
  } else if (view === 'catalog') {
    if (options?.param) {
      path = `/catalogo/${encodeURIComponent(options.param)}`;
    } else {
      path = '/catalogo';
    }
    if (options?.searchTerm) {
      query.set('busca', options.searchTerm);
    }
    if (options?.orderFilter && options.orderFilter !== 'vendidos') {
      query.set('ordenar', options.orderFilter);
    }
  } else if (view === 'machine') {
    path = '/maquinas';
  } else if (view === 'import') {
    path = '/importar';
  } else if (view === 'about') {
    path = '/sobre';
  }

  const queryString = query.toString() ? `?${query.toString()}` : '';
  const targetUrl = `${path}${queryString}`;
  const currentUrl = `${window.location.pathname}${window.location.search}`;

  if (currentUrl !== targetUrl || window.location.hash) {
    if (options?.replace) {
      window.history.replaceState({ view, ...options }, '', targetUrl);
    } else {
      window.history.pushState({ view, ...options }, '', targetUrl);
    }
  }

  // Título da aba do navegador
  const titles: Record<ViewMode, string> = {
    home: 'TudoParts · Peças para Pás Carregadeiras e Máquinas Pesadas MT',
    catalog: options?.param ? `TudoParts · Catálogo ${options.param}` : 'TudoParts · Catálogo de Peças',
    product: options?.param ? `TudoParts · Peça ${options.param}` : 'TudoParts · Detalhe da Peça',
    cart: 'TudoParts · Carrinho de Compras',
    orders: 'TudoParts · Meus Pedidos & Acompanhamento',
    machine: 'TudoParts · Busca por Máquina',
    import: 'TudoParts · Importar Lista de Cotação',
    about: 'TudoParts · Sobre a TudoParts',
    admin: options?.adminTab && options.adminTab !== 'dashboard'
      ? `TudoParts Admin · ${options.adminTab.toUpperCase()}`
      : 'TudoParts · Painel Administrativo'
  };
  document.title = titles[view] || 'TudoParts';

  try {
    sessionStorage.setItem('tudoparts_current_view', view);
    if (options?.param) sessionStorage.setItem('tudoparts_view_param', options.param);
    else sessionStorage.removeItem('tudoparts_view_param');
  } catch {}
}

const AppContent: React.FC = () => {
  const { openLeadModal } = useLead();
  const initialRoute = parseRoute();
  const [currentView, setCurrentView] = useState<ViewMode>(initialRoute.view);
  const [adminTab, setAdminTab] = useState<AdminTab>(initialRoute.adminTab || 'dashboard');
  const [selectedProductCode, setSelectedProductCode] = useState<string>(
    initialRoute.view === 'product' ? (initialRoute.param || '') : ''
  );
  const [categoryFilter, setCategoryFilter] = useState<string | undefined>(
    initialRoute.view === 'catalog' ? initialRoute.param : undefined
  );
  const [manufacturerFilter, setManufacturerFilter] = useState<string | undefined>(undefined);
  const [modelFilter, setModelFilter] = useState<string | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState<string>(initialRoute.searchTerm || '');
  const [orderFilter, setOrderFilter] = useState<string | undefined>(initialRoute.orderFilter);

  const { showToast } = useDialog();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [groups, setGroups] = useState<CategoryGroup[]>([]);

  // Sessão do Operador do Painel Administrativo
  const [adminSession, setAdminSession] = useState<{ user: User; token: string } | null>(() => {
    try {
      const token = localStorage.getItem('tudoparts_admin_token');
      const userStr = localStorage.getItem('tudoparts_admin_user');
      if (token && userStr) {
        return { token, user: JSON.parse(userStr) };
      }
    } catch { }
    return null;
  });

  const handleAdminLoginSuccess = (user: User, token: string) => {
    localStorage.setItem('tudoparts_admin_token', token);
    localStorage.setItem('tudoparts_admin_user', JSON.stringify(user));
    setAdminSession({ user, token });
    showToast(`Acesso liberado como ${user.nome}!`);
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('tudoparts_admin_token');
    localStorage.removeItem('tudoparts_admin_user');
    setAdminSession(null);
    showToast('Desconectado do painel administrativo.');
  };

  useEffect(() => {
    api.getGroups()
      .then((data) => {
        const raw = data.grupos || [];
        const normalizados: CategoryGroup[] = raw
          .filter((g: any) => Boolean(g && (g.grupo || g.nome)))
          .map((g: any) => ({
            grupo: String(g.grupo || g.nome || '').trim(),
            com_saldo: Number(g.com_saldo ?? g.qtd ?? 0)
          }));
        setGroups(normalizados);
      })
      .catch((err) => console.error('Erro ao carregar grupos:', err));
  }, []);

  // Sincronização completa com URL, History API e botões Voltar/Avançar
  useEffect(() => {
    // Normaliza a URL inicial na barra do navegador (sem recarregar)
    syncRoute(currentView, {
      param: selectedProductCode || categoryFilter,
      adminTab,
      searchTerm,
      orderFilter,
      replace: true
    });

    const handleLocationChange = () => {
      const route = parseRoute();
      setCurrentView(route.view);
      if (route.param) {
        if (route.view === 'product') setSelectedProductCode(route.param);
        if (route.view === 'catalog') setCategoryFilter(route.param);
      } else if (route.view === 'catalog') {
        setCategoryFilter(undefined);
      }
      if (route.adminTab) {
        setAdminTab(route.adminTab);
      }
      if (route.searchTerm !== undefined) {
        setSearchTerm(route.searchTerm);
      }
      if (route.orderFilter !== undefined) {
        setOrderFilter(route.orderFilter);
      }
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const handleNavigate = (view: string, param?: any) => {
    if (view === 'home') {
      setCurrentView('home');
      setCategoryFilter(undefined);
      setManufacturerFilter(undefined);
      setModelFilter(undefined);
      setSearchTerm('');
      setOrderFilter(undefined);
      syncRoute('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'catalog') {
      setCurrentView('catalog');
      let cat: string | undefined = undefined;
      let ord: string | undefined = undefined;
      if (typeof param === 'string') {
        cat = param;
      } else if (param && typeof param === 'object') {
        if (param.grupo) cat = param.grupo;
        if (param.ordenar) ord = param.ordenar;
      }
      setCategoryFilter(cat);
      if (ord) setOrderFilter(ord);
      syncRoute('catalog', { param: cat, orderFilter: ord, searchTerm });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'category') {
      const cat = typeof param === 'string' ? param : (param?.grupo || '');
      setCurrentView('catalog');
      setCategoryFilter(cat);
      syncRoute('catalog', { param: cat });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'product') {
      const code = typeof param === 'string' ? param : (param?.codigo || '');
      setSelectedProductCode(code);
      setCurrentView('product');
      syncRoute('product', { param: code });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'cart') {
      setCurrentView('cart');
      syncRoute('cart');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'orders') {
      setCurrentView('orders');
      syncRoute('orders');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'import') {
      setCurrentView('import');
      syncRoute('import');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'machine') {
      setCurrentView('machine');
      syncRoute('machine');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'about') {
      setCurrentView('about');
      syncRoute('about');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'admin') {
      const tab = typeof param === 'string' ? (param as AdminTab) : 'dashboard';
      setCurrentView('admin');
      setAdminTab(tab);
      syncRoute('admin', { adminTab: tab });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAdminTabChange = (tab: string) => {
    const t = tab as AdminTab;
    setAdminTab(t);
    syncRoute('admin', { adminTab: t });
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    if (term.trim()) {
      setCurrentView('catalog');
      setCategoryFilter(undefined);
      setManufacturerFilter(undefined);
      setModelFilter(undefined);
      syncRoute('catalog', { searchTerm: term });
    }
  };

  const handleOpenProductDetail = (code: string) => {
    setSelectedProductCode(code);
    setCurrentView('product');
    syncRoute('product', { param: code });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectMachine = (fabricante: string, modelo: string) => {
    setManufacturerFilter(fabricante);
    setModelFilter(modelo);
    setCurrentView('catalog');
    syncRoute('catalog', { param: `${fabricante} ${modelo}` });
    showToast(`Filtrado por: ${fabricante} ${modelo}`);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col font-sans selection:bg-[#d4af37]/30 selection:text-[#aa820a]">
      <LeadModal onSuccessToast={showToast} />
      <CustomerAuthModal onSuccessToast={showToast} />

      <CategoryDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        groups={groups}
        onSelectCategory={(group) => {
          handleNavigate('category', group);
        }}
        onNavigate={handleNavigate}
      />

      {/* Renderização com Suspense para carregamento sob demanda ultrarrápido */}
      <React.Suspense fallback={
        <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-400">
          <div className="w-8 h-8 border-2 border-[#d4af37] border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-semibold">Carregando TudoParts...</span>
        </div>
      }>
        {/* Se estiver no Painel Admin, valida autenticação ou exibe Login de Operador */}
        {currentView === 'admin' ? (
          !adminSession ? (
            <AdminLoginPage
              onLoginSuccess={handleAdminLoginSuccess}
              onBackToStore={() => handleNavigate('home')}
            />
          ) : (
            <AdminPage
              onBackToStore={() => handleNavigate('home')}
              onToast={showToast}
              onNavigate={handleNavigate}
              onLogout={handleAdminLogout}
              initialTab={adminTab}
              onTabChange={handleAdminTabChange}
            />
          )
        ) : (
          <>
            <TopNotice onNavigateAdmin={() => handleNavigate('admin')} />
            <Header
              onOpenDrawer={() => setDrawerOpen(true)}
              onSearch={handleSearch}
              onNavigate={handleNavigate}
            />

            <main className="flex-1">
              {(currentView === 'home' || currentView === 'catalog') && (
                <StorePage
                  viewMode={currentView}
                  categoryFilter={categoryFilter}
                  manufacturerFilter={manufacturerFilter}
                  modelFilter={modelFilter}
                  searchTerm={searchTerm}
                  orderFilter={orderFilter}
                  onOpenDetail={handleOpenProductDetail}
                  onOpenDrawer={() => setDrawerOpen(true)}
                  onNavigate={handleNavigate}
                  onToast={showToast}
                />
              )}

              {currentView === 'product' && (
                <ProductDetailPage
                  productCode={selectedProductCode}
                  onBack={() => handleNavigate('catalog')}
                  onToast={showToast}
                />
              )}

              {currentView === 'cart' && (
                <CartPage
                  onBack={() => handleNavigate('catalog')}
                  onNavigateOrders={() => handleNavigate('orders')}
                  onToast={showToast}
                />
              )}

              {currentView === 'orders' && (
                <OrdersPage
                  onBack={() => handleNavigate('catalog')}
                />
              )}

              {currentView === 'import' && (
                <ImportListPage
                  onBack={() => handleNavigate('catalog')}
                  onNavigateCart={() => handleNavigate('cart')}
                  onToast={showToast}
                />
              )}

              {currentView === 'machine' && (
                <div className="max-w-4xl mx-auto px-4 py-8">
                  <MachineSearch
                    onSearchMachine={handleSelectMachine}
                    onBack={() => handleNavigate('home')}
                  />
                </div>
              )}

              {currentView === 'about' && (
                <AboutPage onNavigate={handleNavigate} />
              )}
            </main>

            <Footer
              onNavigate={handleNavigate}
              onOpenLeadModal={() => openLeadModal()}
            />
          </>
        )}
      </React.Suspense>
    </div>
  );
};

export default function App() {
  return (
    <DialogProvider>
      <LeadProvider>
        <CustomerAuthProvider>
          <CartProvider>
            <AppContent />
          </CartProvider>
        </CustomerAuthProvider>
      </LeadProvider>
    </DialogProvider>
  );
}
