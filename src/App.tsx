import React, { useState, useEffect } from 'react';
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

const AppContent: React.FC = () => {
  const { openLeadModal } = useLead();
  const [currentView, setCurrentView] = useState<ViewMode>('home');
  const [selectedProductCode, setSelectedProductCode] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string | undefined>(undefined);
  const [manufacturerFilter, setManufacturerFilter] = useState<string | undefined>(undefined);
  const [modelFilter, setModelFilter] = useState<string | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [orderFilter, setOrderFilter] = useState<string | undefined>(undefined);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [groups, setGroups] = useState<CategoryGroup[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sessão do Operador do Painel Administrativo
  const [adminSession, setAdminSession] = useState<{ user: User; token: string } | null>(() => {
    try {
      const token = localStorage.getItem('tudoparts_admin_token');
      const userStr = localStorage.getItem('tudoparts_admin_user');
      if (token && userStr) {
        return { token, user: JSON.parse(userStr) };
      }
    } catch {}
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
      .then((data) => setGroups(data.grupos || []))
      .catch((err) => console.error('Erro ao carregar grupos:', err));
  }, []);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleNavigate = (view: string, param?: any) => {
    if (view === 'home') {
      setCurrentView('home');
      setCategoryFilter(undefined);
      setManufacturerFilter(undefined);
      setModelFilter(undefined);
      setSearchTerm('');
      setOrderFilter(undefined);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'catalog') {
      setCurrentView('catalog');
      if (typeof param === 'string') {
        setCategoryFilter(param);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'product') {
      setSelectedProductCode(param || '');
      setCurrentView('product');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'cart') {
      setCurrentView('cart');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'orders') {
      setCurrentView('orders');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'import') {
      setCurrentView('import');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'machine') {
      setCurrentView('machine');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'about') {
      setCurrentView('about');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'admin') {
      setCurrentView('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'category' && typeof param === 'string') {
      setCurrentView('catalog');
      setCategoryFilter(param);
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
    }
  };

  const handleOpenProductDetail = (code: string) => {
    setSelectedProductCode(code);
    setCurrentView('product');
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
      {toastMessage && <Toast message={toastMessage} />}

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
            onBackToStore={() => setCurrentView('home')}
          />
        ) : (
          <AdminPage
            onBackToStore={() => setCurrentView('home')}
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
    <LeadProvider>
      <CustomerAuthProvider>
        <CartProvider>
          <AppContent />
        </CartProvider>
      </CustomerAuthProvider>
    </LeadProvider>
  );
}
