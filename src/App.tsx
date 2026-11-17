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
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { OrdersPage } from './pages/OrdersPage';
import { ImportListPage } from './pages/ImportListPage';
import { AdminPage } from './pages/AdminPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AboutPage } from './pages/AboutPage';
import { MachineSearch } from './components/store/MachineSearchModal';
import { CategoryGroup, User } from './types';
import { api } from './services/api';

type ViewMode = 'home' | 'catalog' | 'product' | 'cart' | 'orders' | 'import' | 'machine' | 'admin' | 'about';

function parseHashRoute(): { view: ViewMode; param?: string } {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();

  if (!hash) {
    try {
      const savedView = sessionStorage.getItem('tudoparts_current_view') as ViewMode | null;
      const savedParam = sessionStorage.getItem('tudoparts_view_param') || undefined;
      if (savedView && ['home', 'catalog', 'product', 'cart', 'orders', 'import', 'machine', 'admin', 'about'].includes(savedView)) {
        return { view: savedView, param: savedParam };
      }
    } catch { }
    return { view: 'home' };
  }

  const parts = hash.split('/').map(p => decodeURIComponent(p));
  const base = parts[0]?.toLowerCase();

  if (base === 'admin' || base === 'painel') return { view: 'admin' };
  if (base === 'cart' || base === 'carrinho') return { view: 'cart' };
  if (base === 'orders' || base === 'pedidos') return { view: 'orders' };
  if (base === 'product' || base === 'produto' || base === 'peca') return { view: 'product', param: parts[1] || '' };
  if (base === 'catalog' || base === 'catalogo') return { view: 'catalog', param: parts[1] || undefined };
  if (base === 'import' || base === 'importar') return { view: 'import' };
  if (base === 'machine' || base === 'maquina' || base === 'maquinas') return { view: 'machine' };
  if (base === 'about' || base === 'sobre') return { view: 'about' };

  return { view: 'home' };
}

function syncHashRoute(view: ViewMode, param?: string) {
  let targetHash = '#/';
  if (view === 'admin') targetHash = '#/admin';
  else if (view === 'cart') targetHash = '#/carrinho';
  else if (view === 'orders') targetHash = '#/pedidos';
  else if (view === 'product' && param) targetHash = `#/produto/${encodeURIComponent(param)}`;
  else if (view === 'catalog') targetHash = param ? `#/catalogo/${encodeURIComponent(param)}` : '#/catalogo';
  else if (view === 'import') targetHash = '#/importar';
  else if (view === 'machine') targetHash = '#/maquinas';
  else if (view === 'about') targetHash = '#/sobre';

  if (window.location.hash !== targetHash) {
    window.location.hash = targetHash;
  }
  try {
    sessionStorage.setItem('tudoparts_current_view', view);
    if (param) sessionStorage.setItem('tudoparts_view_param', param);
    else sessionStorage.removeItem('tudoparts_view_param');
  } catch { }
}

const AppContent: React.FC = () => {
  const { openLeadModal } = useLead();
  const initialRoute = parseHashRoute();
  const [currentView, setCurrentView] = useState<ViewMode>(initialRoute.view);
  const [selectedProductCode, setSelectedProductCode] = useState<string>(
    initialRoute.view === 'product' ? (initialRoute.param || '') : ''
  );
  const [categoryFilter, setCategoryFilter] = useState<string | undefined>(
    initialRoute.view === 'catalog' ? initialRoute.param : undefined
  );
  const [manufacturerFilter, setManufacturerFilter] = useState<string | undefined>(undefined);
  const [modelFilter, setModelFilter] = useState<string | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [orderFilter, setOrderFilter] = useState<string | undefined>(undefined);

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

  // Sincronização com Hash e eventos de histórico (F5, Avançar, Voltar)
  useEffect(() => {
    if (!window.location.hash && currentView !== 'home') {
      syncHashRoute(currentView, selectedProductCode || categoryFilter);
    }

    const handleHashChange = () => {
      const route = parseHashRoute();
      setCurrentView(route.view);
      if (route.view === 'product' && route.param) {
        setSelectedProductCode(route.param);
      }
      if (route.view === 'catalog') {
        setCategoryFilter(route.param);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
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
      syncHashRoute('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'catalog') {
      setCurrentView('catalog');
      const catParam = typeof param === 'string' ? param : undefined;
      setCategoryFilter(catParam);
      syncHashRoute('catalog', catParam);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'product') {
      const code = param || '';
      setSelectedProductCode(code);
      setCurrentView('product');
      syncHashRoute('product', code);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'cart') {
      setCurrentView('cart');
      syncHashRoute('cart');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'orders') {
      setCurrentView('orders');
      syncHashRoute('orders');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'import') {
      setCurrentView('import');
      syncHashRoute('import');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'machine') {
      setCurrentView('machine');
      syncHashRoute('machine');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'about') {
      setCurrentView('about');
      syncHashRoute('about');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'admin') {
      setCurrentView('admin');
      syncHashRoute('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'category' && typeof param === 'string') {
      setCurrentView('catalog');
      setCategoryFilter(param);
      syncHashRoute('catalog', param);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    if (term.trim()) {
      setCurrentView('catalog');
      setCategoryFilter(undefined);
      setManufacturerFilter(undefined);
      setModelFilter(undefined);
      syncHashRoute('catalog');
    }
  };

  const handleOpenProductDetail = (code: string) => {
    setSelectedProductCode(code);
    setCurrentView('product');
    syncHashRoute('product', code);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectMachine = (fabricante: string, modelo: string) => {
    setManufacturerFilter(fabricante);
    setModelFilter(modelo);
    setCurrentView('catalog');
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
          setCategoryFilter(group);
          setCurrentView('catalog');
        }}
        onNavigate={handleNavigate}
      />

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
                onBack={() => setCurrentView('catalog')}
                onToast={showToast}
              />
            )}

            {currentView === 'cart' && (
              <CartPage
                onBack={() => setCurrentView('catalog')}
                onNavigateOrders={() => setCurrentView('orders')}
                onToast={showToast}
              />
            )}

            {currentView === 'orders' && (
              <OrdersPage
                onBack={() => setCurrentView('catalog')}
              />
            )}

            {currentView === 'import' && (
              <ImportListPage
                onBack={() => setCurrentView('catalog')}
                onNavigateCart={() => setCurrentView('cart')}
                onToast={showToast}
              />
            )}

            {currentView === 'machine' && (
              <div className="max-w-4xl mx-auto px-4 py-8">
                <MachineSearch
                  onSearchMachine={handleSelectMachine}
                  onBack={() => setCurrentView('home')}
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
