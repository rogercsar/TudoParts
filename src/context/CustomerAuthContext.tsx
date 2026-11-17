import React, { createContext, useContext, useState, useEffect } from 'react';
import { Customer } from '../types';
import { api } from '../services/api';

interface CustomerAuthContextType {
  customer: Customer | null;
  isLoggedIn: boolean;
  token: string | null;
  authModalOpen: boolean;
  initialTab: 'login' | 'register';
  openAuthModal: (tab?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  login: (identificador: string, senha: string) => Promise<{ ok: boolean; cliente: Customer; mensagem?: string }>;
  register: (dados: any) => Promise<{ ok: boolean; cliente: Customer; mensagem: string }>;
  logout: () => void;
}

const CustomerAuthContext = createContext<CustomerAuthContextType | undefined>(undefined);

export const CustomerAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [customer, setCustomer] = useState<Customer | null>(() => {
    try {
      const saved = localStorage.getItem('tudoparts_customer_session');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('tudoparts_customer_token') || null;
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [initialTab, setInitialTab] = useState<'login' | 'register'>('login');

  useEffect(() => {
    if (customer) {
      localStorage.setItem('tudoparts_customer_session', JSON.stringify(customer));
      // Sincroniza desbloqueio de preços quando logado
      localStorage.setItem('tudoparts_lead_unlocked', 'true');
      localStorage.setItem('tudoparts_lead_name', customer.nome);
    } else {
      localStorage.removeItem('tudoparts_customer_session');
      localStorage.removeItem('tudoparts_customer_token');
    }
  }, [customer]);

  const openAuthModal = (tab: 'login' | 'register' = 'login') => {
    setInitialTab(tab);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setAuthModalOpen(false);
  };

  const login = async (identificador: string, senha: string) => {
    const res = await api.loginCustomer(identificador, senha);
    if (res.ok && res.cliente) {
      setCustomer(res.cliente);
      setToken(res.token);
      localStorage.setItem('tudoparts_customer_token', res.token);
      setAuthModalOpen(false);
    }
    return res;
  };

  const register = async (dados: any) => {
    const res = await api.registerCustomer(dados);
    if (res.ok && res.cliente) {
      setCustomer(res.cliente);
      setToken(res.token);
      localStorage.setItem('tudoparts_customer_token', res.token);
      setAuthModalOpen(false);
    }
    return res;
  };

  const logout = () => {
    setCustomer(null);
    setToken(null);
    localStorage.removeItem('tudoparts_customer_session');
    localStorage.removeItem('tudoparts_customer_token');
  };

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        isLoggedIn: !!customer,
        token,
        authModalOpen,
        initialTab,
        openAuthModal,
        closeAuthModal,
        login,
        register,
        logout
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
};

export const useCustomerAuth = () => {
  const context = useContext(CustomerAuthContext);
  if (!context) {
    throw new Error('useCustomerAuth deve ser utilizado dentro de um CustomerAuthProvider');
  }
  return context;
};

