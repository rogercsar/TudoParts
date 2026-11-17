import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

export interface UserProfile {
  nome: string;
  email: string;
  telefone: string;
  avatar_url?: string;
  tipo_pessoa?: 'PF' | 'PJ';
  documento?: string;
  razao_social?: string;
  inscricao_estadual?: string;
  cep?: string;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
  segmento?: string;
  maquinas_frota?: string[];
  preferencia_pagamento?: string;
  transportadora_preferida?: string;
}

interface LeadContextType {
  isUnlocked: boolean;
  leadName: string;
  userAvatar?: string;
  userProfile: UserProfile;
  modalOpen: boolean;
  targetProduct: string | null;
  openLeadModal: (productOrigin?: string) => void;
  closeLeadModal: () => void;
  submitLead: (nome: string, email: string, telefone: string) => Promise<void>;
  updateProfile: (profile: Partial<UserProfile>) => void;
  resetAccess: () => void;
}

const DEFAULT_PROFILE: UserProfile = {
  nome: 'Visitante',
  email: '',
  telefone: '',
  tipo_pessoa: 'PJ',
  cidade: 'Várzea Grande',
  uf: 'MT',
  segmento: 'Agronegócio / Frotista',
  maquinas_frota: ['SDLG', 'XCMG'],
  preferencia_pagamento: 'PIX',
  transportadora_preferida: 'Carvalima Transportes Express'
};

const LeadContext = createContext<LeadContextType | undefined>(undefined);

export const LeadProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    return localStorage.getItem('tudoparts_lead_unlocked') === 'true';
  });

  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('tudoparts_user_profile');
      if (saved) {
        return { ...DEFAULT_PROFILE, ...JSON.parse(saved) };
      }
    } catch {}
    const oldName = localStorage.getItem('tudoparts_lead_name');
    return {
      ...DEFAULT_PROFILE,
      nome: oldName || 'Visitante'
    };
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [targetProduct, setTargetProduct] = useState<string | null>(null);

  const openLeadModal = (productOrigin?: string) => {
    setTargetProduct(productOrigin || 'Catálogo Geral');
    setModalOpen(true);
  };

  const closeLeadModal = () => {
    setModalOpen(false);
  };

  const submitLead = async (nome: string, email: string, telefone: string) => {
    await api.createLead({
      nome,
      email,
      telefone,
      produto_nome: targetProduct || 'Catálogo TudoParts',
    });

    const updated: UserProfile = {
      ...userProfile,
      nome,
      email,
      telefone,
    };

    setIsUnlocked(true);
    setUserProfile(updated);
    localStorage.setItem('tudoparts_lead_unlocked', 'true');
    localStorage.setItem('tudoparts_lead_name', nome);
    localStorage.setItem('tudoparts_user_profile', JSON.stringify(updated));
    setModalOpen(false);
  };

  const updateProfile = (data: Partial<UserProfile>) => {
    setUserProfile(prev => {
      const next = { ...prev, ...data };
      if (next.nome) {
        localStorage.setItem('tudoparts_lead_name', next.nome);
      }
      localStorage.setItem('tudoparts_user_profile', JSON.stringify(next));
      return next;
    });
  };

  const resetAccess = () => {
    setIsUnlocked(false);
    setUserProfile(DEFAULT_PROFILE);
    localStorage.removeItem('tudoparts_lead_unlocked');
    localStorage.removeItem('tudoparts_lead_name');
    localStorage.removeItem('tudoparts_user_profile');
  };

  return (
    <LeadContext.Provider
      value={{
        isUnlocked,
        leadName: userProfile.nome,
        userAvatar: userProfile.avatar_url,
        userProfile,
        modalOpen,
        targetProduct,
        openLeadModal,
        closeLeadModal,
        submitLead,
        updateProfile,
        resetAccess,
      }}
    >
      {children}
    </LeadContext.Provider>
  );
};

export const useLead = () => {
  const ctx = useContext(LeadContext);
  if (!ctx) {
    return {
      isUnlocked: false,
      leadName: 'Visitante',
      userAvatar: undefined,
      userProfile: DEFAULT_PROFILE,
      modalOpen: false,
      targetProduct: null,
      openLeadModal: () => {},
      closeLeadModal: () => {},
      submitLead: async () => {},
      updateProfile: () => {},
      resetAccess: () => {},
    };
  }
  return ctx;
};
