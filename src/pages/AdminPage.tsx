import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  Settings,
  ShieldCheck,
  ArrowLeft,
  Plus,
  Search,
  MessageCircle,
  Download,
  Trash2,
  Edit2,
  Check,
  RefreshCw,
  Zap,
  Truck,
  CreditCard,
  Building,
  Key,
  Database,
  ArrowUpDown,
  Tag,
  UploadCloud,
  X,
  FileText,
  ClipboardList,
  CheckCircle2,
  ChevronRight,
  UserCircle,
  Users2,
  Building2,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  Calendar,
  DollarSign,
  Eye,
  LogOut
} from 'lucide-react';
import { api } from '../services/api';
import { Lead, Product, Order, User, AppConfig, Customer } from '../types';
import { ProfilePage } from './ProfilePage';
import { OrderDetailPage } from './OrderDetailPage';
import { useDialog } from '../context/DialogContext';

interface AdminPageProps {
  onBackToStore: () => void;
  onToast: (msg: string) => void;
  onNavigate?: (view: string, param?: any) => void;
  onLogout?: () => void;
  initialTab?: 'dashboard' | 'leads' | 'customers' | 'products' | 'orders' | 'settings' | 'users' | 'profile';
  onTabChange?: (tab: string) => void;
}

const DEFAULT_ADMIN_AVATAR = 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80';

export const AdminPage: React.FC<AdminPageProps> = ({ onBackToStore, onToast, onNavigate, onLogout, initialTab, onTabChange }) => {
  const { showAlert, showConfirm } = useDialog();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'leads' | 'customers' | 'products' | 'orders' | 'settings' | 'users' | 'profile'>(() => {
    if (initialTab && ['dashboard', 'leads', 'customers', 'products', 'orders', 'settings', 'users', 'profile'].includes(initialTab)) {
      return initialTab;
    }
    try {
      const savedTab = sessionStorage.getItem('tudoparts_admin_active_tab') as any;
      if (['dashboard', 'leads', 'customers', 'products', 'orders', 'settings', 'users', 'profile'].includes(savedTab)) {
        return savedTab;
      }
    } catch {}
    return 'dashboard';
  });

  const handleTabClick = (tab: 'dashboard' | 'leads' | 'customers' | 'products' | 'orders' | 'settings' | 'users' | 'profile') => {
    setActiveTab(tab);
    onTabChange?.(tab);
  };

  useEffect(() => {
    if (initialTab && initialTab !== activeTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    try {
      sessionStorage.setItem('tudoparts_admin_active_tab', activeTab);
    } catch {}
  }, [activeTab]);

  // Operador do Sistema Logado no Painel
  const [adminUser, setAdminUser] = useState<User>(() => {
    try {
      const saved = localStorage.getItem('tudoparts_admin_profile');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.nome === 'Administrador Geral') parsed.nome = 'Roger César';
        return parsed;
      }
    } catch { }
    const savedName = localStorage.getItem('tudoparts_admin_user_name');
    const savedAvatar = localStorage.getItem('tudoparts_admin_user_avatar');
    return {
      id: 'usr_admin',
      nome: (savedName && savedName !== 'Administrador Geral') ? savedName : 'Roger César',
      email: 'admin@tudopartsecia.com.br',
      cargo: 'admin',
      ativo: true,
      criado_em: '2026-11-01T10:00:00Z',
      avatar_url: savedAvatar || DEFAULT_ADMIN_AVATAR,
      departamento: 'Diretoria & Operações'
    };
  });
  const [adminAvatarError, setAdminAvatarError] = useState(false);

  useEffect(() => {
    setAdminAvatarError(false);
  }, [adminUser.avatar_url]);

  // Clientes do E-commerce & Histórico
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerTypeFilter, setCustomerTypeFilter] = useState<'todos' | 'PF' | 'PJ'>('todos');
  const [selectedCustomerForView, setSelectedCustomerForView] = useState<Customer | null>(null);
  const [selectedCustomerOrders, setSelectedCustomerOrders] = useState<Order[]>([]);
  const [loadingCustomerOrders, setLoadingCustomerOrders] = useState(false);
  const [modalCustomerOpen, setModalCustomerOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Partial<Customer> | null>(null);
  const [buscandoCepCliente, setBuscandoCepCliente] = useState(false);
  const [newCustomerMachineInput, setNewCustomerMachineInput] = useState('');
  const [viewingOrderDetailFromAdmin, setViewingOrderDetailFromAdmin] = useState<string | null>(null);

  // Stats
  const [stats, setStats] = useState<any>(null);

  // Leads
  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadStatusFilter, setLeadStatusFilter] = useState('todos');
  const [leadSearch, setLeadSearch] = useState('');

  // Produtos
  const [products, setProducts] = useState<Product[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [modalProductOpen, setModalProductOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Pedidos
  const [orders, setOrders] = useState<Order[]>([]);
  const [modalManualOrderOpen, setModalManualOrderOpen] = useState(false);
  const [manualOrder, setManualOrder] = useState({
    cliente: {
      nome: '',
      cnpj: '',
      telefone: '',
      email: '',
      endereco: '',
      cidade: 'Várzea Grande',
      uf: 'MT'
    },
    itens: [] as Array<{
      codigo: string;
      nome: string;
      quantidade: number;
      valor_unitario: number;
      valor_total: number;
      imagem_url?: string;
    }>,
    frete: {
      tipo: 'CARVALIMA',
      transportadora: 'Carvalima Transportes Express (Linha MT)',
      valor: 46.80,
      prazo_dias: 1
    },
    pagamento: {
      metodo: 'PIX',
      condicao: 'À Vista',
      status: 'pago'
    },
    status: 'confirmado',
    vendedor: 'Balcão / Atendimento Interno',
    nf: '',
    rastreio: '',
    observacao_nf: 'Pedido combinado diretamente com cliente via WhatsApp / Balcão',
    baixar_estoque: true
  });
  const [tempManualItem, setTempManualItem] = useState({
    codigo: '',
    nome: '',
    quantidade: 1,
    valor_unitario: 0
  });

  // Configurações
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [settingsTab, setSettingsTab] = useState<'empresa' | 'tags' | 'frete' | 'pagamento' | 'oniplus'>('empresa');
  const [newTagInput, setNewTagInput] = useState('');
  const [newProductTagInput, setNewProductTagInput] = useState('');
  const [testFreightResult, setTestFreightResult] = useState<string | null>(null);
  const [testPaymentResult, setTestPaymentResult] = useState<string | null>(null);
  const [testOniPlusResult, setTestOniPlusResult] = useState<string | null>(null);
  const [syncOniPlusResult, setSyncOniPlusResult] = useState<string | null>(null);
  const [testingFreight, setTestingFreight] = useState(false);
  const [testingPayment, setTestingPayment] = useState(false);
  const [testingOniPlus, setTestingOniPlus] = useState(false);
  const [syncingOniPlus, setSyncingOniPlus] = useState(false);

  // Usuários
  const [users, setUsers] = useState<User[]>([]);
  const [modalUserOpen, setModalUserOpen] = useState(false);
  const [newUser, setNewUser] = useState({ nome: '', email: '', senha: '', cargo: 'vendedor' as 'vendedor' | 'admin' | 'estoque' });

  // Carregamento de dados conforme a aba ativa
  useEffect(() => {
    if (activeTab === 'dashboard') {
      api.getStats().then((d) => setStats(d.stats)).catch(() => { });
      api.getLeads().then((d) => setLeads(d.leads || [])).catch(() => { });
      loadCustomers();
    } else if (activeTab === 'leads') {
      loadLeads();
    } else if (activeTab === 'customers') {
      loadCustomers();
    } else if (activeTab === 'products') {
      loadProducts();
    } else if (activeTab === 'orders') {
      loadOrders();
    } else if (activeTab === 'settings') {
      loadConfig();
    } else if (activeTab === 'users') {
      loadUsers();
    }
  }, [activeTab]);

  const loadCustomers = () => {
    api.getCustomers({ q: customerSearch })
      .then((d) => setCustomers(d.clientes || []))
      .catch(() => { });
  };

  const handleViewCustomerDetails = async (cli: Customer) => {
    setSelectedCustomerForView(cli);
    setLoadingCustomerOrders(true);
    try {
      const res = await api.getCustomer(cli.id);
      setSelectedCustomerOrders(res.pedidos || []);
    } catch {
      setSelectedCustomerOrders([]);
    } finally {
      setLoadingCustomerOrders(false);
    }
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer || !editingCustomer.nome) return;
    try {
      if (editingCustomer.id) {
        await api.updateCustomer(editingCustomer.id, editingCustomer);
        onToast('Dados do cliente atualizados com sucesso!');
      } else {
        await api.createCustomer(editingCustomer);
        onToast('Novo cliente cadastrado com sucesso!');
      }
      setModalCustomerOpen(false);
      setEditingCustomer(null);
      loadCustomers();
    } catch (err: any) {
      await showAlert({
        title: 'Erro ao Salvar Cliente',
        message: err.message || 'Não foi possível salvar os dados do cliente.',
        type: 'error'
      });
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    const ok = await showConfirm({
      title: 'Remover Cliente',
      message: 'Deseja realmente remover este cliente do cadastro?',
      confirmText: 'Remover',
      isDanger: true
    });
    if (!ok) return;
    try {
      await api.deleteCustomer(id);
      onToast('Cliente removido.');
      loadCustomers();
      if (selectedCustomerForView?.id === id) {
        setSelectedCustomerForView(null);
      }
    } catch (err: any) {
      await showAlert({
        title: 'Erro ao Excluir Cliente',
        message: err.message || 'Não foi possível remover o cliente.',
        type: 'error'
      });
    }
  };

  const handleBuscarCepCliente = async () => {
    if (!editingCustomer?.cep) return;
    const limpo = editingCustomer.cep.replace(/\D/g, '');
    if (limpo.length !== 8) {
      await showAlert({
        title: 'CEP Inválido',
        message: 'Informe um CEP válido com 8 dígitos.',
        type: 'warning'
      });
      return;
    }
    setBuscandoCepCliente(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${limpo}/json/`);
      const d = await res.json();
      if (!d.erro) {
        setEditingCustomer(prev => ({
          ...prev,
          endereco: d.logradouro || prev?.endereco,
          bairro: d.bairro || prev?.bairro,
          cidade: d.localidade || prev?.cidade,
          uf: (d.uf || prev?.uf || 'MT').toUpperCase()
        }));
        onToast(`Endereço localizado: ${d.localidade} - ${d.uf}`);
      } else {
        await showAlert({
          title: 'CEP Não Localizado',
          message: 'CEP não localizado na base dos Correios.',
          type: 'warning'
        });
      }
    } catch {
      await showAlert({
        title: 'Erro de Consulta',
        message: 'Erro ao buscar o CEP nos Correios. Verifique a conexão.',
        type: 'error'
      });
    } finally {
      setBuscandoCepCliente(false);
    }
  };

  const handleAddCustomerMachine = () => {
    const limpa = newCustomerMachineInput.trim();
    if (!limpa || !editingCustomer) return;
    const atuais = editingCustomer.maquinas_frota || [];
    if (!atuais.includes(limpa)) {
      setEditingCustomer({
        ...editingCustomer,
        maquinas_frota: [...atuais, limpa]
      });
    }
    setNewCustomerMachineInput('');
  };

  const handleRemoveCustomerMachine = (m: string) => {
    if (!editingCustomer) return;
    setEditingCustomer({
      ...editingCustomer,
      maquinas_frota: (editingCustomer.maquinas_frota || []).filter(item => item !== m)
    });
  };

  const loadLeads = () => {
    api.getLeads({ status: leadStatusFilter !== 'todos' ? leadStatusFilter : undefined, q: leadSearch })
      .then((d) => setLeads(d.leads || []))
      .catch(() => { });
  };

  const loadProducts = () => {
    api.getProducts({ q: productSearch, limit: 100 })
      .then((d) => setProducts(d.produtos || []))
      .catch(() => { });
  };

  const loadOrders = () => {
    api.getOrders().then((d) => setOrders(d.pedidos || [])).catch(() => { });
  };

  const YODA_FIXED_AUTH = 'dW5pcGx1czpsNGd0cjFjazJyc3ByM25nY2wzZW50';

  const defaultUniplusConfig = {
    ativo: false,
    ambiente: 'yoda' as 'web' | 'yoda',
    endpoint: 'https://192.168.15.210:8443',
    auth_mode: 'codigo' as 'codigo' | 'credenciais',
    api_key: YODA_FIXED_AUTH,
    conta: '',
    chave_acesso: '',
    filial_id: '10',
    sincronizar_estoque: true,
    sincronizar_precos: true,
    importar_novos_produtos: true,
    enviar_pedidos_auto: false,
  };

  const loadConfig = () => {
    api.getConfig().then((d) => {
      if (d?.config) {
        setConfig({
          ...d.config,
          oniplus: {
            ...defaultUniplusConfig,
            ...(d.config.oniplus || {}),
          },
        });
      }
    }).catch(() => { });
  };

  const loadUsers = () => {
    api.getUsers().then((d) => setUsers(d.usuarios || [])).catch(() => { });
  };

  // Ações de Leads
  const handleLeadStatusChange = async (id: string, status: any) => {
    try {
      await api.updateLead(id, { status });
      onToast('Status do lead atualizado!');
      loadLeads();
    } catch { }
  };

  const handleDeleteLead = async (id: string) => {
    const ok = await showConfirm({
      title: 'Excluir Lead',
      message: 'Deseja realmente excluir este lead de orçamento?',
      confirmText: 'Excluir Lead',
      isDanger: true
    });
    if (!ok) return;
    try {
      await api.deleteLead(id);
      onToast('Lead excluído.');
      loadLeads();
    } catch { }
  };

  // Ações de Produtos
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct?.codigo || !editingProduct?.nome) return;

    try {
      if (products.some((p) => p.codigo === editingProduct.codigo && editingProduct.id)) {
        await api.updateProduct(editingProduct.codigo, editingProduct);
        onToast('Peça atualizada com sucesso!');
      } else {
        await api.createProduct(editingProduct);
        onToast('Nova peça cadastrada!');
      }
      setModalProductOpen(false);
      setEditingProduct(null);
      loadProducts();
    } catch (err: any) {
      await showAlert({
        title: 'Erro ao Salvar Peça',
        message: err.message || 'Não foi possível salvar o cadastro da peça.',
        type: 'error'
      });
    }
  };

  const handleDeleteProduct = async (code: string) => {
    const ok = await showConfirm({
      title: 'Excluir Peça',
      message: `Deseja realmente excluir a peça CÓD ${code}?`,
      confirmText: 'Excluir Peça',
      isDanger: true
    });
    if (!ok) return;
    try {
      await api.deleteProduct(code);
      onToast('Peça excluída.');
      loadProducts();
    } catch { }
  };

  // Ações de Pedidos
  const handleOrderStatusChange = async (id: string, status: string) => {
    try {
      await api.updateOrderStatus(id, { status });
      onToast(`Status do pedido atualizado para ${status}!`);
      loadOrders();
    } catch { }
  };

  // Ações de Configurações
  const handleSaveConfig = async () => {
    if (!config) return;
    try {
      const res = await api.updateConfig(config);
      if (res?.config) {
        setConfig({
          ...res.config,
          oniplus: {
            ...defaultUniplusConfig,
            ...(res.config.oniplus || {}),
          },
        });
      }
      onToast('Configurações e integrações de API salvas!');
    } catch (err: any) {
      await showAlert({
        title: 'Erro ao Salvar Configurações',
        message: err.message || 'Falha ao salvar as configurações.',
        type: 'error'
      });
    }
  };

  const handleTestFreight = async () => {
    setTestingFreight(true);
    setTestFreightResult(null);
    try {
      const res = await api.testFreightApi({
        provedor: config?.frete?.provedor || 'carvalima',
        token_api: config?.frete?.token_api || '',
        cep_origem: config?.frete?.cep_origem || '78132500',
        dominio: config?.frete?.carvalima_dominio || 'OTC',
        login: config?.frete?.carvalima_login || 'temtudo',
        senha: config?.frete?.carvalima_senha || '158',
        cnpj_pagador: config?.frete?.carvalima_cnpj_pagador || '47.883.337/0001-58',
      });
      if (res.ok) {
        setTestFreightResult(`✓ ${res.mensagem}`);
      } else {
        setTestFreightResult(`✕ ${res.erro || res.mensagem}`);
      }
    } catch (err: any) {
      setTestFreightResult(`✕ Erro: ${err.message}`);
    } finally {
      setTestingFreight(false);
    }
  };

  const handleTestPayment = async () => {
    if (!config?.pagamento?.access_token && !config?.pagamento?.public_key) {
      await showAlert({
        title: 'Credenciais Ausentes',
        message: 'Informe as credenciais da API de pagamento para testar.',
        type: 'warning'
      });
      return;
    }
    setTestingPayment(true);
    setTestPaymentResult(null);
    try {
      const res = await api.testPaymentApi({
        provedor: config.pagamento.provedor,
        public_key: config.pagamento.public_key,
        access_token: config.pagamento.access_token,
      });
      setTestPaymentResult(`✓ ${res.mensagem}`);
    } catch (err: any) {
      setTestPaymentResult(`✕ Erro: ${err.message}`);
    } finally {
      setTestingPayment(false);
    }
  };

  const handleTestOniPlus = async () => {
    const erp = { ...defaultUniplusConfig, ...(config?.oniplus || {}) };
    if (!erp.endpoint) {
      await showAlert({
        title: 'Servidor Ausente',
        message: 'Informe a URL do servidor Uniplus (ex: https://sophos-04.webuniplus.com ou https://localhost:8443).',
        type: 'warning'
      });
      return;
    }
    if (erp.ambiente !== 'yoda' && !erp.api_key && (!erp.conta || !erp.chave_acesso)) {
      await showAlert({
        title: 'Credenciais Ausentes',
        message: 'Informe o Código de Autorização (Base64) ou a Conta e Chave de Acesso gerados no Uniplus Web (Ferramentas → Configuração da API).',
        type: 'warning'
      });
      return;
    }
    setTestingOniPlus(true);
    setTestOniPlusResult(null);
    try {
      const res = await api.testOniPlusApi(erp);
      if (res.ok) {
        setTestOniPlusResult(`✓ ${res.mensagem}`);
        onToast('Conexão OAuth2 com ERP Uniplus validada com sucesso!');
      } else {
        setTestOniPlusResult(`✕ Erro: ${res.erro || res.mensagem || 'Falha na autenticação'}`);
      }
    } catch (err: any) {
      setTestOniPlusResult(`✕ Erro: ${err.message}`);
    } finally {
      setTestingOniPlus(false);
    }
  };

  const handleSyncOniPlus = async () => {
    const erp = { ...defaultUniplusConfig, ...(config?.oniplus || {}) };
    setSyncingOniPlus(true);
    setSyncOniPlusResult(null);
    try {
      const res = await api.syncOniPlus(erp);
      if (res.ok) {
        const resumo = `${res.mensagem} (${res.total_lidos ?? res.total_atualizados} lidos · ${res.novos ?? 0} novos · ${res.atualizados ?? res.total_atualizados} atualizados)`;
        setSyncOniPlusResult(`✓ ${resumo}`);
        if (config) {
          setConfig({
            ...config,
            oniplus: {
              ...erp,
              ultima_sincronizacao: res.ultima_sincronizacao,
              total_sincronizados: res.total_atualizados,
            }
          });
        }
        onToast('Sincronização com ERP Uniplus concluída!');
        loadProducts();
      } else {
        setSyncOniPlusResult(`✕ Erro: ${res.erro || res.mensagem}`);
      }
    } catch (err: any) {
      setSyncOniPlusResult(`✕ Erro: ${err.message}`);
    } finally {
      setSyncingOniPlus(false);
    }
  };

  // Upload de Imagem de Peça (Múltiplas ou Slot específico até 3)
  const handleMultipleImagesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const filesArray = Array.from(files).filter(f => f.type.startsWith('image/')).slice(0, 3);
    if (filesArray.length === 0) {
      await showAlert({
        title: 'Formato Não Suportado',
        message: 'Selecione arquivos de imagem válidos (JPG, PNG, WebP).',
        type: 'warning'
      });
      return;
    }

    try {
      setUploadingImage(true);
      const novasFotos: string[] = [...(editingProduct?.fotos || [])];

      for (const file of filesArray) {
        if (novasFotos.length >= 3) break;
        const res = await api.uploadImage(file);
        if (res.ok && res.url) {
          novasFotos.push(res.url);
        }
      }

      setEditingProduct((prev) => ({
        ...prev,
        fotos: novasFotos.slice(0, 3),
        imagem_url: novasFotos[0] || ''
      }));
      onToast(`${filesArray.length} imagem(ns) carregada(s) com sucesso!`);
    } catch (err: any) {
      await showAlert({
        title: 'Falha no Envio de Imagens',
        message: err.message || 'Erro ao carregar as imagens da peça.',
        type: 'error'
      });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSlotImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, slotIdx: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      await showAlert({
        title: 'Formato Não Suportado',
        message: 'Selecione um arquivo de imagem válido (JPG, PNG, WebP).',
        type: 'warning'
      });
      return;
    }

    try {
      setUploadingImage(true);
      const res = await api.uploadImage(file);
      if (res.ok && res.url) {
        setEditingProduct((prev) => {
          const fotos = [...(prev?.fotos || [])];
          fotos[slotIdx] = res.url;
          return {
            ...prev,
            fotos: fotos.slice(0, 3),
            imagem_url: fotos[0] || res.url
          };
        });
        onToast(`Foto ${slotIdx + 1} enviada com sucesso!`);
      }
    } catch (err: any) {
      await showAlert({
        title: 'Falha no Envio da Imagem',
        message: err.message || 'Erro ao carregar a imagem da peça.',
        type: 'error'
      });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleRemovePhotoSlot = (slotIdx: number) => {
    if (!editingProduct) return;
    const fotos = [...(editingProduct.fotos || [])];
    fotos.splice(slotIdx, 1);
    setEditingProduct({
      ...editingProduct,
      fotos,
      imagem_url: fotos[0] || ''
    });
  };

  // Gerenciamento de Tags
  const handleAddTag = async () => {
    const tagLimpa = newTagInput.trim();
    if (!tagLimpa || !config) return;

    const tagsAtuais = config.tags_disponiveis || [];
    if (tagsAtuais.some(t => t.toLowerCase() === tagLimpa.toLowerCase())) {
      await showAlert({
        title: 'Tag Já Cadastrada',
        message: 'Esta tag já está cadastrada no catálogo.',
        type: 'warning'
      });
      return;
    }

    const novasTags = [...tagsAtuais, tagLimpa];
    const novaConfig = { ...config, tags_disponiveis: novasTags };
    setConfig(novaConfig);
    setNewTagInput('');

    try {
      await api.updateConfig({ tags_disponiveis: novasTags });
      onToast(`Tag "${tagLimpa}" cadastrada com sucesso!`);
    } catch (err: any) {
      await showAlert({
        title: 'Erro ao Salvar Tag',
        message: err.message || 'Falha ao salvar a tag.',
        type: 'error'
      });
    }
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    if (!config) return;
    const novasTags = (config.tags_disponiveis || []).filter(t => t !== tagToRemove);
    const novaConfig = { ...config, tags_disponiveis: novasTags };
    setConfig(novaConfig);

    try {
      await api.updateConfig({ tags_disponiveis: novasTags });
      onToast(`Tag "${tagToRemove}" removida.`);
    } catch (err: any) {
      await showAlert({
        title: 'Erro ao Remover Tag',
        message: err.message || 'Falha ao remover a tag.',
        type: 'error'
      });
    }
  };

  const handleToggleProductTag = (tag: string) => {
    if (!editingProduct) return;
    const tagsAtuais = editingProduct.tags || [];
    let novasTags: string[];
    if (tagsAtuais.includes(tag)) {
      novasTags = tagsAtuais.filter(t => t !== tag);
    } else {
      novasTags = [...tagsAtuais, tag];
    }
    setEditingProduct({ ...editingProduct, tags: novasTags });
  };

  const handleAddNewTagDirectly = async () => {
    const tagLimpa = newProductTagInput.trim();
    if (!tagLimpa) return;

    const tagsGlobais = config?.tags_disponiveis || [];
    let novasTagsGlobais = tagsGlobais;
    if (!tagsGlobais.some(t => t.toLowerCase() === tagLimpa.toLowerCase())) {
      novasTagsGlobais = [...tagsGlobais, tagLimpa];
      if (config) {
        const novaConfig = { ...config, tags_disponiveis: novasTagsGlobais };
        setConfig(novaConfig);
        try {
          await api.updateConfig({ tags_disponiveis: novasTagsGlobais });
        } catch (_) { }
      }
    }

    // Seleciona a tag imediatamente no produto sendo editado
    if (editingProduct) {
      const tagsAtuaisProd = editingProduct.tags || [];
      if (!tagsAtuaisProd.includes(tagLimpa)) {
        setEditingProduct({
          ...editingProduct,
          tags: [...tagsAtuaisProd, tagLimpa]
        });
      }
    }

    setNewProductTagInput('');
    onToast(`Tag "${tagLimpa}" cadastrada e vinculada à peça!`);
  };

  // Ações de Pedido Manual / Combinado
  const handleAddManualItem = async () => {
    if (!tempManualItem.codigo || !tempManualItem.nome) {
      await showAlert({
        title: 'Campos Incompletos',
        message: 'Informe o código e o nome da peça para adicionar ao pedido.',
        type: 'warning'
      });
      return;
    }
    const qtd = Number(tempManualItem.quantidade) || 1;
    const unit = Number(tempManualItem.valor_unitario) || 0;
    const total = Number((qtd * unit).toFixed(2));

    const itemNovo = {
      codigo: tempManualItem.codigo,
      nome: tempManualItem.nome,
      quantidade: qtd,
      valor_unitario: unit,
      valor_total: total
    };

    setManualOrder(prev => ({
      ...prev,
      itens: [...prev.itens, itemNovo]
    }));

    setTempManualItem({
      codigo: '',
      nome: '',
      quantidade: 1,
      valor_unitario: 0
    });
  };

  const handleRemoveManualItem = (index: number) => {
    setManualOrder(prev => ({
      ...prev,
      itens: prev.itens.filter((_, i) => i !== index)
    }));
  };

  const handleSelectProductForManual = (codigo: string) => {
    const prod = products.find(p => p.codigo === codigo);
    if (prod) {
      setTempManualItem({
        codigo: prod.codigo,
        nome: prod.nome,
        quantidade: 1,
        valor_unitario: Number(prod.preco) || 0
      });
    }
  };

  const handleCreateManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualOrder.cliente.nome) {
      await showAlert({
        title: 'Dados Incompletos',
        message: 'Informe o nome ou razão social do cliente.',
        type: 'warning'
      });
      return;
    }
    if (manualOrder.itens.length === 0) {
      await showAlert({
        title: 'Carrinho Vazio',
        message: 'Adicione pelo menos uma peça ou item ao pedido manual.',
        type: 'warning'
      });
      return;
    }

    try {
      const res = await api.createManualOrder(manualOrder);
      onToast(`✓ ${res.mensagem || `Pedido ${res.dav} gerado com sucesso!`}`);
      setModalManualOrderOpen(false);
      // Reseta estado
      setManualOrder({
        cliente: {
          nome: '',
          cnpj: '',
          telefone: '',
          email: '',
          endereco: '',
          cidade: 'Várzea Grande',
          uf: 'MT'
        },
        itens: [],
        frete: {
          tipo: 'CARVALIMA',
          transportadora: 'Carvalima Transportes Express (Linha MT)',
          valor: 46.80,
          prazo_dias: 1
        },
        pagamento: {
          metodo: 'PIX',
          condicao: 'À Vista',
          status: 'pago'
        },
        status: 'confirmado',
        vendedor: 'Balcão / Atendimento Interno',
        nf: '',
        rastreio: '',
        observacao_nf: 'Pedido combinado diretamente com cliente via WhatsApp / Balcão',
        baixar_estoque: true
      });
      loadOrders();
      loadProducts();
    } catch (err: any) {
      await showAlert({
        title: 'Erro no Pedido Manual',
        message: err.message || 'Não foi possível cadastrar o pedido manual.',
        type: 'error'
      });
    }
  };

  // Ações de Usuários
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createUser(newUser);
      onToast('Novo operador cadastrado!');
      setModalUserOpen(false);
      setNewUser({ nome: '', email: '', senha: '', cargo: 'vendedor' });
      loadUsers();
    } catch (err: any) {
      await showAlert({
        title: 'Erro ao Cadastrar Operador',
        message: err.message || 'Falha ao cadastrar o novo operador.',
        type: 'error'
      });
    }
  };

  const handleDeleteUser = async (id: string) => {
    const ok = await showConfirm({
      title: 'Excluir Operador',
      message: 'Deseja realmente excluir este usuário do painel?',
      confirmText: 'Excluir Operador',
      isDanger: true
    });
    if (!ok) return;
    try {
      await api.deleteUser(id);
      onToast('Usuário excluído.');
      loadUsers();
    } catch (err: any) {
      await showAlert({
        title: 'Erro ao Excluir Operador',
        message: err.message || 'Falha ao excluir usuário.',
        type: 'error'
      });
    }
  };

  return (
    <div className="h-screen w-full bg-[#f8fafc] text-slate-900 flex flex-col md:flex-row font-sans overflow-hidden">
      {/* Sidebar Administrativa Fixa (Escura) */}
      <aside className="w-full md:w-64 md:h-screen bg-[#111317] border-r border-[#242932] flex-shrink-0 flex flex-col z-30 md:sticky md:top-0">
        <div className="p-4 border-b border-[#242932] flex flex-col items-center justify-center flex-shrink-0">
          <img
            src="/logo.png"
            alt="Tudo Parts e Cia"
            className="h-11 w-auto object-contain"
          />
        </div>

        <nav className="p-4 space-y-1 flex-1 overflow-y-auto">
          <button
            onClick={() => handleTabClick('dashboard')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${activeTab === 'dashboard'
              ? 'gold-gradient text-black font-extrabold shadow-md shadow-[#d4af37]/20'
              : 'text-slate-400 hover:bg-[#16191f] hover:text-white'
              }`}
          >
            <LayoutDashboard className={`w-4 h-4 ${activeTab === 'dashboard' ? 'text-black' : 'text-[#d4af37]'}`} />
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => handleTabClick('leads')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${activeTab === 'leads'
              ? 'gold-gradient text-black font-extrabold shadow-md shadow-[#d4af37]/20'
              : 'text-slate-400 hover:bg-[#16191f] hover:text-white'
              }`}
          >
            <div className="flex items-center gap-3">
              <Users className={`w-4 h-4 ${activeTab === 'leads' ? 'text-black' : 'text-[#d4af37]'}`} />
              <span>Leads (Pré-Cadastros)</span>
            </div>
            {leads.length > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${activeTab === 'leads' ? 'bg-black text-[#d4af37]' : 'bg-[#d4af37] text-black'
                }`}>
                {leads.length}
              </span>
            )}
          </button>

          <button
            onClick={() => handleTabClick('customers')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${activeTab === 'customers'
              ? 'gold-gradient text-black font-extrabold shadow-md shadow-[#d4af37]/20'
              : 'text-slate-400 hover:bg-[#16191f] hover:text-white'
              }`}
          >
            <div className="flex items-center gap-3">
              <Users2 className={`w-4 h-4 ${activeTab === 'customers' ? 'text-black' : 'text-[#d4af37]'}`} />
              <span>Clientes & Histórico</span>
            </div>
            {customers.length > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${activeTab === 'customers' ? 'bg-black text-[#d4af37]' : 'bg-[#d4af37] text-black'
                }`}>
                {customers.length}
              </span>
            )}
          </button>

          <button
            onClick={() => handleTabClick('products')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${activeTab === 'products'
              ? 'gold-gradient text-black font-extrabold shadow-md shadow-[#d4af37]/20'
              : 'text-slate-400 hover:bg-[#16191f] hover:text-white'
              }`}
          >
            <Package className={`w-4 h-4 ${activeTab === 'products' ? 'text-black' : 'text-[#d4af37]'}`} />
            <span>Catálogo de Peças</span>
          </button>

          <button
            onClick={() => handleTabClick('orders')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${activeTab === 'orders'
              ? 'gold-gradient text-black font-extrabold shadow-md shadow-[#d4af37]/20'
              : 'text-slate-400 hover:bg-[#16191f] hover:text-white'
              }`}
          >
            <ShoppingCart className={`w-4 h-4 ${activeTab === 'orders' ? 'text-black' : 'text-[#d4af37]'}`} />
            <span>Pedidos & Despacho</span>
          </button>

          <div className="pt-4 pb-1 text-[10px] uppercase font-bold text-slate-500 px-3 tracking-wider">
            Sistema & Ajustes
          </div>

          <button
            onClick={() => handleTabClick('settings')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${activeTab === 'settings'
              ? 'gold-gradient text-black font-extrabold shadow-md shadow-[#d4af37]/20'
              : 'text-slate-400 hover:bg-[#16191f] hover:text-white'
              }`}
          >
            <Settings className={`w-4 h-4 ${activeTab === 'settings' ? 'text-black' : 'text-[#d4af37]'}`} />
            <span>Configurações & APIs</span>
          </button>

          <button
            onClick={() => handleTabClick('users')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${activeTab === 'users'
              ? 'gold-gradient text-black font-extrabold shadow-md shadow-[#d4af37]/20'
              : 'text-slate-400 hover:bg-[#16191f] hover:text-white'
              }`}
          >
            <ShieldCheck className={`w-4 h-4 ${activeTab === 'users' ? 'text-black' : 'text-[#d4af37]'}`} />
            <span>Usuários & Permissões</span>
          </button>

          <button
            onClick={() => handleTabClick('profile')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${activeTab === 'profile'
              ? 'gold-gradient text-black font-extrabold shadow-md shadow-[#d4af37]/20'
              : 'text-slate-400 hover:bg-[#16191f] hover:text-white'
              }`}
          >
            <UserCircle className={`w-4 h-4 ${activeTab === 'profile' ? 'text-black' : 'text-[#d4af37]'}`} />
            <span>Meu Perfil</span>
          </button>
        </nav>

        <div className="p-4 border-t border-[#242932] flex-shrink-0">
          <button
            onClick={onBackToStore}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#16191f] border border-[#242932] text-xs font-bold text-slate-300 hover:text-white hover:border-[#d4af37] transition-all cursor-pointer shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>Voltar à Loja Virtual</span>
          </button>
        </div>
      </aside>

      {/* Wrapper do Conteúdo com Header Escuro no Topo */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header Superior Escuro */}
        <header className="h-16 bg-[#121417]/95 backdrop-blur-md border-b border-[#242932] px-6 sm:px-8 flex items-center justify-between flex-shrink-0 z-20">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Painel Administrativo</span>
            <span className="text-slate-600 text-xs">/</span>
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              {activeTab === 'dashboard' && 'Dashboard Geral'}
              {activeTab === 'leads' && 'Leads & Pré-Cadastros'}
              {activeTab === 'customers' && 'Cadastro de Clientes & Compras'}
              {activeTab === 'products' && 'Catálogo de Peças'}
              {activeTab === 'orders' && 'Pedidos & Despacho'}
              {activeTab === 'settings' && 'Configurações & APIs'}
              {activeTab === 'users' && 'Usuários & Permissões'}
              {activeTab === 'profile' && 'Meu Perfil & Cadastro'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Status OniPlus */}
            <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#171a1f] border border-[#242932] text-[11px] font-semibold text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>ERP OniPlus Conectado</span>
            </div>

            {/* Botão Ver Loja */}
            <button
              onClick={onBackToStore}
              className="px-3.5 py-1.5 rounded-full gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 cursor-pointer shadow-sm transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ver Loja Virtual</span>
            </button>

            {/* Perfil Operador do Sistema - Clicável */}
            <button
              type="button"
              onClick={() => handleTabClick('profile')}
              title="Acessar Meu Perfil de Operador"
              className="flex items-center gap-2.5 pl-2.5 pr-2 py-1 rounded-xl border border-transparent hover:border-[#d4af37]/40 hover:bg-[#16191f] transition-all cursor-pointer text-left group"
            >
              {/* Imagem do Usuário / Operador */}
              <div className="w-8 h-8 rounded-full overflow-hidden border border-[#d4af37]/60 ring-2 ring-[#d4af37]/20 flex-shrink-0 bg-[#16191f] flex items-center justify-center">
                {adminUser.avatar_url && !adminAvatarError ? (
                  <img
                    src={adminUser.avatar_url}
                    alt={adminUser.nome && adminUser.nome !== 'Administrador Geral' ? adminUser.nome : 'Roger César'}
                    onError={() => setAdminAvatarError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-[#d4af37]/20 border border-[#d4af37]/40 text-[#f3d079] flex items-center justify-center font-bold text-xs group-hover:bg-[#d4af37] group-hover:text-black transition-colors">
                    {((adminUser.nome && adminUser.nome !== 'Administrador Geral' ? adminUser.nome : 'Roger César') || 'R').charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="hidden md:block text-left">
                <b className="text-xs text-white block leading-tight group-hover:text-[#f3d079] transition-colors">
                  {adminUser.nome && adminUser.nome !== 'Administrador Geral' ? adminUser.nome : 'Roger César'}
                </b>
                <span className="text-[10px] text-slate-400 block leading-tight">
                  {adminUser.cargo === 'admin'
                    ? 'Administrador do Sistema'
                    : adminUser.cargo === 'vendedor'
                      ? 'Consultor Comercial'
                      : adminUser.cargo === 'estoque'
                        ? 'Almoxarifado & Estoque'
                        : (adminUser.cargo || 'Operador')}
                </span>
              </div>
            </button>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                title="Desconectar / Sair do Painel Admin"
                className="w-8 h-8 rounded-xl border border-[#242932] hover:border-rose-500/50 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 flex items-center justify-center transition-all cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {/* Conteúdo da Aba com Rolagem Independente */}
        <main className="flex-1 overflow-y-auto p-6 md:p-10 w-full bg-[#f8fafc]">
          {viewingOrderDetailFromAdmin ? (
            <OrderDetailPage
              orderIdOrDav={viewingOrderDetailFromAdmin}
              onBack={() => setViewingOrderDetailFromAdmin(null)}
              onToast={onToast}
            />
          ) : (
            <div className="w-full space-y-8">
              {/* TAB DASHBOARD */}
              {activeTab === 'dashboard' && stats && (
                <div className="space-y-8">
                  <h1 className="font-display font-extrabold text-2xl text-slate-900">Dashboard Geral</h1>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 inset-x-0 h-1 gold-gradient"></div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Faturamento Total</span>
                      <b className="font-display text-2xl text-slate-900 block mt-2">
                        R$ {Number(stats.totalVendas).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </b>
                      <span className="text-xs text-slate-500 mt-1 block">Pedidos confirmados</span>
                    </div>

                    <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 inset-x-0 h-1 gold-gradient"></div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Pedidos em Aberto</span>
                      <b className="font-display text-2xl text-slate-900 block mt-2">{stats.pedidosAndamento}</b>
                      <span className="text-xs text-amber-600 font-semibold mt-1 block">Aguardando separação / envio</span>
                    </div>

                    <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 inset-x-0 h-1 gold-gradient"></div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Leads Capturados</span>
                      <b className="font-display text-2xl text-slate-900 block mt-2">{stats.totalLeads}</b>
                      <span className="text-xs text-emerald-600 font-semibold mt-1 block">{stats.leadsNovos} contatos novos</span>
                    </div>

                    <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 inset-x-0 h-1 gold-gradient"></div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Peças no Catálogo</span>
                      <b className="font-display text-2xl text-slate-900 block mt-2">{stats.produtosAtivos}</b>
                      <span className="text-xs text-slate-500 mt-1 block">Pronta-entrega Várzea Grande/MT</span>
                    </div>
                  </div>

                  {/* Últimos Leads */}
                  <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="font-display font-bold text-lg text-slate-900">Últimos Pré-Cadastros de Preços</h2>
                      <button
                        onClick={() => handleTabClick('leads')}
                        className="text-xs text-[#aa820a] font-bold hover:underline cursor-pointer"
                      >
                        Ver todos os leads →
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs text-slate-700">
                        <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                          <tr>
                            <th className="p-3">Nome / E-mail</th>
                            <th className="p-3">Telefone & WhatsApp</th>
                            <th className="p-3">Origem</th>
                            <th className="p-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {leads.slice(0, 5).map((l) => (
                            <tr key={l.id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="p-3">
                                <b className="text-slate-900 block">{l.nome}</b>
                                <span className="text-slate-500">{l.email}</span>
                              </td>
                              <td className="p-3">
                                <span className="font-mono text-slate-700">{l.telefone}</span>
                              </td>
                              <td className="p-3 text-slate-800 font-medium">{l.origem_produto}</td>
                              <td className="p-3">
                                <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold uppercase">
                                  {l.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB LEADS (CRM) */}
              {activeTab === 'leads' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display font-extrabold text-2xl text-slate-900">Leads & Pré-Cadastros</h1>
                      <p className="text-xs text-slate-500 mt-1">Visitantes que preencheram dados para visualizar preços.</p>
                    </div>
                    <a
                      href="/api/v1/leads/exportar"
                      className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:border-[#d4af37] hover:text-slate-950 inline-flex items-center gap-2 transition-all shadow-sm"
                    >
                      <Download className="w-3.5 h-3.5 text-[#aa820a]" />
                      <span>Exportar CSV / Excel</span>
                    </a>
                  </div>

                  <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-sm overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                      <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 h-10 w-full sm:w-72 focus-within:border-[#d4af37] focus-within:bg-white transition-all">
                        <Search className="w-3.5 h-3.5 text-slate-400 mr-2" />
                        <input
                          type="search"
                          placeholder="Filtrar por nome, email ou tel..."
                          value={leadSearch}
                          onChange={(e) => setLeadSearch(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && loadLeads()}
                          className="w-full bg-transparent text-xs text-slate-900 placeholder-slate-400 outline-none"
                        />
                      </div>

                      <select
                        value={leadStatusFilter}
                        onChange={(e) => {
                          setLeadStatusFilter(e.target.value);
                          setTimeout(loadLeads, 50);
                        }}
                        className="h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:border-[#d4af37] focus:bg-white"
                      >
                        <option value="todos">Todos os Status</option>
                        <option value="Novo">Novo</option>
                        <option value="Em Contato">Em Contato</option>
                        <option value="Proposta Enviada">Proposta Enviada</option>
                        <option value="Convertido">Convertido</option>
                        <option value="Perdido">Perdido</option>
                      </select>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs text-slate-700">
                        <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                          <tr>
                            <th className="p-3">Nome / E-mail</th>
                            <th className="p-3">WhatsApp & Ação</th>
                            <th className="p-3">Origem</th>
                            <th className="p-3">Status do Funil</th>
                            <th className="p-3">Data</th>
                            <th className="p-3 text-right">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {leads.map((l) => {
                            const telLimpo = l.telefone.replace(/\D/g, '');
                            const wppLink = `https://wa.me/55${telLimpo}?text=${encodeURIComponent(
                              `Olá ${l.nome}, sou consultor da TudoParts! Vi seu interesse em ${l.origem_produto || 'peças industriais'}. Como posso ajudar com sua cotação?`
                            )}`;

                            return (
                              <tr key={l.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="p-3">
                                  <b className="text-slate-900 block">{l.nome}</b>
                                  <span className="text-slate-500">{l.email}</span>
                                </td>
                                <td className="p-3">
                                  <div className="font-mono text-slate-800">{l.telefone}</div>
                                  <a
                                    href={wppLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500 text-black font-bold text-[10px] hover:brightness-110 shadow-sm"
                                  >
                                    <MessageCircle className="w-3 h-3" />
                                    <span>WhatsApp</span>
                                  </a>
                                </td>
                                <td className="p-3 text-slate-800 font-medium max-w-[180px] truncate">{l.origem_produto}</td>
                                <td className="p-3">
                                  <select
                                    value={l.status}
                                    onChange={(e) => handleLeadStatusChange(l.id, e.target.value)}
                                    className="h-8 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 outline-none focus:border-[#d4af37] focus:bg-white"
                                  >
                                    <option value="Novo">Novo</option>
                                    <option value="Em Contato">Em Contato</option>
                                    <option value="Proposta Enviada">Proposta Enviada</option>
                                    <option value="Convertido">Convertido</option>
                                    <option value="Perdido">Perdido</option>
                                  </select>
                                </td>
                                <td className="p-3 text-slate-500 text-[11px]">
                                  {new Date(l.criado_em).toLocaleDateString('pt-BR')}
                                </td>
                                <td className="p-3 text-right">
                                  <button
                                    onClick={() => handleDeleteLead(l.id)}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                    title="Excluir"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB CLIENTES DO E-COMMERCE */}
              {activeTab === 'customers' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display font-extrabold text-2xl text-slate-900">
                        Cadastro de Clientes do E-commerce
                      </h1>
                      <p className="text-xs text-slate-500 mt-1">
                        Histórico de compras, dados cadastrais, CNPJ/CPF, máquinas da frota e relatórios de faturamento por cliente.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCustomer({
                          tipo_pessoa: 'PJ',
                          cidade: 'Várzea Grande',
                          uf: 'MT',
                          maquinas_frota: ['SDLG']
                        });
                        setModalCustomerOpen(true);
                      }}
                      className="px-4 py-2.5 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 cursor-pointer shadow-lg shadow-[#d4af37]/20"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Novo Cliente Manual</span>
                    </button>
                  </div>

                  {/* Métricas de Clientes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 inset-x-0 h-1 gold-gradient"></div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Total de Clientes</span>
                      <b className="font-display text-2xl text-slate-900 block mt-2">{customers.length}</b>
                      <span className="text-xs text-slate-500 mt-1 block">Cadastrados no e-commerce</span>
                    </div>

                    <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 inset-x-0 h-1 gold-gradient"></div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Clientes PJ / Empresas</span>
                      <b className="font-display text-2xl text-slate-900 block mt-2">
                        {customers.filter(c => c.tipo_pessoa === 'PJ').length}
                      </b>
                      <span className="text-xs text-emerald-700 font-semibold mt-1 block">
                        {customers.filter(c => c.tipo_pessoa === 'PF').length} clientes Pessoa Física (PF)
                      </span>
                    </div>

                    <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 inset-x-0 h-1 gold-gradient"></div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Volume de Compras</span>
                      <b className="font-display text-2xl text-slate-900 block mt-2">
                        R$ {customers.reduce((acc, c) => acc + (Number(c.total_gasto) || 0), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </b>
                      <span className="text-xs text-slate-500 mt-1 block">Acumulado em pedidos</span>
                    </div>

                    <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 inset-x-0 h-1 gold-gradient"></div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Média de Pedidos</span>
                      <b className="font-display text-2xl text-slate-900 block mt-2">
                        {customers.length > 0
                          ? (customers.reduce((acc, c) => acc + (Number(c.total_pedidos) || 0), 0) / customers.length).toFixed(1)
                          : '0.0'} un
                      </b>
                      <span className="text-xs text-[#aa820a] font-semibold mt-1 block">Frequência média de recompra</span>
                    </div>
                  </div>

                  {/* Tabela e Filtros de Clientes */}
                  <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-sm overflow-hidden space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="relative flex-1 min-w-[260px] max-w-md">
                        <input
                          type="search"
                          placeholder="Buscar por Razão Social, CNPJ/CPF, E-mail ou Cidade..."
                          value={customerSearch}
                          onChange={(e) => setCustomerSearch(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && loadCustomers()}
                          className="w-full h-10 px-3 pl-9 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-[#d4af37] focus:bg-white"
                        />
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                      </div>

                      <div className="flex items-center gap-1.5">
                        {(['todos', 'PJ', 'PF'] as const).map((tp) => (
                          <button
                            key={tp}
                            type="button"
                            onClick={() => setCustomerTypeFilter(tp)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${customerTypeFilter === tp
                              ? 'gold-gradient text-black shadow-sm'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                          >
                            {tp === 'todos' ? 'Todos os Clientes' : `Somente ${tp}`}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={loadCustomers}
                          className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                          title="Recarregar Clientes"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs text-slate-700">
                        <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                          <tr>
                            <th className="p-3">Cliente / Razão Social</th>
                            <th className="p-3">Contato & WhatsApp</th>
                            <th className="p-3">Cidade / UF</th>
                            <th className="p-3">Máquinas da Frota</th>
                            <th className="p-3">Histórico de Compras</th>
                            <th className="p-3 text-right">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {customers
                            .filter(c => customerTypeFilter === 'todos' || c.tipo_pessoa === customerTypeFilter)
                            .filter(c => {
                              if (!customerSearch.trim()) return true;
                              const t = customerSearch.toLowerCase();
                              return (
                                (c.nome && c.nome.toLowerCase().includes(t)) ||
                                (c.razao_social && c.razao_social.toLowerCase().includes(t)) ||
                                (c.documento && c.documento.includes(t)) ||
                                (c.cidade && c.cidade.toLowerCase().includes(t)) ||
                                (c.email && c.email.toLowerCase().includes(t))
                              );
                            })
                            .map((c) => {
                              const telLimpo = (c.whatsapp || c.telefone || '').replace(/\D/g, '');
                              const wppUrl = `https://wa.me/55${telLimpo}?text=${encodeURIComponent(
                                `Olá ${c.nome}, sou consultor da TudoParts! Como posso auxiliar com seu pedido ou cotação de peças?`
                              )}`;

                              return (
                                <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                                  <td className="p-3">
                                    <div className="flex items-center gap-2">
                                      <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase ${c.tipo_pessoa === 'PJ'
                                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        }`}>
                                        {c.tipo_pessoa || 'PJ'}
                                      </span>
                                      <b className="text-slate-900 block font-bold text-xs truncate max-w-[220px]">
                                        {c.razao_social || c.nome}
                                      </b>
                                    </div>
                                    <span className="font-mono text-slate-500 text-[11px] block mt-0.5">
                                      {c.documento || 'Sem Documento'}
                                    </span>
                                  </td>

                                  <td className="p-3">
                                    <div className="space-y-1">
                                      <a
                                        href={wppUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px] hover:bg-emerald-100"
                                      >
                                        <MessageCircle className="w-3 h-3 text-emerald-600" />
                                        <span>{c.whatsapp || c.telefone || 'WhatsApp'}</span>
                                      </a>
                                      <span className="text-[11px] text-slate-500 block truncate max-w-[170px]">
                                        {c.email}
                                      </span>
                                    </div>
                                  </td>

                                  <td className="p-3">
                                    <span className="text-slate-800 font-medium block">
                                      {c.cidade || 'Várzea Grande'}
                                    </span>
                                    <span className="text-[10px] font-bold text-[#aa820a] block">
                                      {c.uf || 'MT'}
                                    </span>
                                  </td>

                                  <td className="p-3">
                                    <div className="flex flex-wrap gap-1 max-w-[190px]">
                                      {(c.maquinas_frota && c.maquinas_frota.length > 0) ? (
                                        c.maquinas_frota.slice(0, 3).map((m, idx) => (
                                          <span key={idx} className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                            {m}
                                          </span>
                                        ))
                                      ) : (
                                        <span className="text-[11px] text-slate-400 italic">Geral</span>
                                      )}
                                      {c.maquinas_frota && c.maquinas_frota.length > 3 && (
                                        <span className="text-[10px] text-slate-500 font-bold">
                                          +{c.maquinas_frota.length - 3}
                                        </span>
                                      )}
                                    </div>
                                  </td>

                                  <td className="p-3">
                                    <b className="text-slate-900 block text-xs">
                                      {c.total_pedidos || 0} pedido(s)
                                    </b>
                                    <span className="font-display font-bold text-[#aa820a] text-xs block">
                                      R$ {Number(c.total_gasto || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                    </span>
                                  </td>

                                  <td className="p-3 text-right">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => handleViewCustomerDetails(c)}
                                        className="p-1.5 px-2.5 rounded-lg bg-slate-100 hover:bg-[#aa820a] hover:text-white text-slate-700 font-bold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                                        title="Ver Histórico de Compras e Dados Cadastrais"
                                      >
                                        <FileText className="w-3.5 h-3.5" />
                                        <span>Histórico</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingCustomer(c);
                                          setModalCustomerOpen(true);
                                        }}
                                        className="p-1.5 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
                                        title="Editar Cliente"
                                      >
                                        <Edit2 className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteCustomer(c.id)}
                                        className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                        title="Excluir Cliente"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB PRODUTOS */}
              {activeTab === 'products' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display font-extrabold text-2xl text-slate-900">Catálogo de Peças</h1>
                      <p className="text-xs text-slate-500 mt-1">Gerencie preços, estoque, part numbers e fotos.</p>
                    </div>
                    <button
                      onClick={() => {
                        setEditingProduct({ grupo: 'SISTEMA HIDRAULICO', preco: 0, estoque: 0, maquinas: [] });
                        setModalProductOpen(true);
                      }}
                      className="px-4 py-2 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 cursor-pointer shadow-lg shadow-[#d4af37]/20"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Nova Peça</span>
                    </button>
                  </div>

                  <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-sm overflow-hidden">
                    <div className="mb-4">
                      <input
                        type="search"
                        placeholder="Buscar peça por código, part number ou descrição..."
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && loadProducts()}
                        className="w-full sm:w-80 h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-[#d4af37] focus:bg-white"
                      />
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs text-slate-700">
                        <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                          <tr>
                            <th className="p-3">Foto</th>
                            <th className="p-3">Código / PN</th>
                            <th className="p-3">Descrição da Peça</th>
                            <th className="p-3">Preço</th>
                            <th className="p-3">Estoque</th>
                            <th className="p-3 text-right">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {products.map((p) => (
                            <tr key={p.codigo} className="hover:bg-slate-50/70 transition-colors">
                              <td className="p-3">
                                <img
                                  src={p.imagem_url || (p.fotos && p.fotos[0]) || ''}
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  className="w-10 h-10 rounded-lg object-cover bg-slate-50 border border-slate-200"
                                />
                              </td>
                              <td className="p-3">
                                <b className="font-mono text-[#aa820a] block">{p.codigo}</b>
                                {p.part_number && <span className="font-mono text-slate-500 text-[11px]">{p.part_number}</span>}
                              </td>
                              <td className="p-3">
                                <b className="text-slate-900 block truncate max-w-xs">{p.nome}</b>
                                <span className="text-slate-500 text-[11px]">{p.grupo}</span>
                              </td>
                              <td className="p-3 font-bold text-slate-900">R$ {Number(p.preco).toFixed(2)}</td>
                              <td className="p-3">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.estoque > 0 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                                    }`}
                                >
                                  {p.estoque} un
                                </span>
                              </td>
                              <td className="p-3 text-right space-x-1">
                                <button
                                  onClick={() => {
                                    setEditingProduct(p);
                                    setModalProductOpen(true);
                                  }}
                                  className="p-1.5 text-slate-500 hover:text-[#aa820a] transition-colors cursor-pointer"
                                  title="Editar"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteProduct(p.codigo)}
                                  className="p-1.5 text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                                  title="Excluir"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB PEDIDOS */}
              {activeTab === 'orders' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display font-extrabold text-2xl text-slate-900">Pedidos & Despacho</h1>
                      <p className="text-xs text-slate-500 mt-1">
                        Acompanhe vendas do portal e insira pedidos combinados por telefone, balcão ou WhatsApp.
                      </p>
                    </div>
                    <button
                      onClick={() => setModalManualOrderOpen(true)}
                      className="px-4 py-2.5 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 cursor-pointer shadow-lg shadow-[#d4af37]/20"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Novo Pedido Manual / Combinado</span>
                    </button>
                  </div>

                  <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs text-slate-700">
                        <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                          <tr>
                            <th className="p-3">DAV / Pedido</th>
                            <th className="p-3">Cliente</th>
                            <th className="p-3">Despacho / Frete</th>
                            <th className="p-3">Qtd / Total</th>
                            <th className="p-3">Status da Linha do Tempo</th>
                            <th className="p-3">NF-e & Rastreio</th>
                            <th className="p-3 text-right">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {orders.map((o) => (
                            <tr key={o.id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="p-3">
                                <div className="flex items-center gap-2">
                                  <b className="font-mono text-[#aa820a] block">{o.dav}</b>
                                  {o.origem_canal === 'MANUAL_COMBINADO' && (
                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-50 text-amber-700 border border-amber-200">
                                      Manual
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] text-slate-500">{new Date(o.criado_em).toLocaleDateString('pt-BR')}</span>
                              </td>
                              <td className="p-3">
                                <b className="text-slate-900 block">{o.cliente.nome}</b>
                                <span className="text-slate-500 text-[11px]">{o.cliente.cidade || ''} {o.cliente.uf ? ` - ${o.cliente.uf}` : ''}</span>
                              </td>
                              <td className="p-3">
                                <b className="text-slate-800 block truncate max-w-[180px]">{o.frete.transportadora || o.frete.tipo}</b>
                                <span className="text-[10px] text-slate-500">
                                  {o.frete.valor > 0 ? `R$ ${o.frete.valor.toFixed(2)}` : 'Frete Grátis / Retira'}
                                </span>
                              </td>
                              <td className="p-3">
                                <span className="block text-slate-600">{o.qtd_itens} peça(s)</span>
                                <b className="text-slate-900">R$ {(o.total + (o.frete.valor || 0)).toFixed(2)}</b>
                              </td>
                              <td className="p-3">
                                <select
                                  value={o.status}
                                  onChange={(e) => handleOrderStatusChange(o.id, e.target.value)}
                                  className="h-8 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 outline-none focus:border-[#d4af37] focus:bg-white"
                                >
                                  <option value="feito">Feito</option>
                                  <option value="confirmado">Confirmado</option>
                                  <option value="em_separacao">Em Separação</option>
                                  <option value="separado">Separado</option>
                                  <option value="faturado">Faturado (NF Gerada)</option>
                                  <option value="em_transporte">Em Transporte</option>
                                  <option value="entregue">Entregue</option>
                                  <option value="cancelado">Cancelado</option>
                                </select>
                              </td>
                              <td className="p-3">
                                {o.nf ? (
                                  <span className="text-[#aa820a] font-mono text-[11px] font-bold block">
                                    NF {typeof o.nf === 'object' ? (o.nf as any).numero : o.nf}
                                  </span>
                                ) : (
                                  <span className="text-slate-400 text-[11px] block">Sem NF</span>
                                )}
                                {o.rastreio && (
                                  <span className="text-slate-500 font-mono text-[10px] block mt-0.5">
                                    Rastreio: {typeof o.rastreio === 'string' ? o.rastreio : ((o.rastreio as any)?.codigo || '')}
                                  </span>
                                )}
                              </td>
                              <td className="p-3 text-right">
                                <button
                                  onClick={() => setViewingOrderDetailFromAdmin(o.dav || o.id)}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-[#aa820a] border border-amber-200/80 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors shadow-sm"
                                  title="Ver Detalhes Completos da Compra"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Detalhes</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB CONFIGURAÇÕES & APIS */}
              {activeTab === 'settings' && config && (
                <div className="space-y-6 w-full">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display font-extrabold text-2xl text-slate-900">Configurações & APIs</h1>
                      <p className="text-xs text-slate-500 mt-1">
                        Navegue pelos módulos para gerenciar credenciais, frete, gateways, tags de produtos e regras da loja.
                      </p>
                    </div>
                    <button
                      onClick={handleSaveConfig}
                      className="px-5 py-2.5 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 shadow-lg shadow-[#d4af37]/20 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>Salvar Alterações</span>
                    </button>
                  </div>

                  {/* BARRA DE NAVEGAÇÃO DOS MÓDULOS DE CONFIGURAÇÃO */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200">
                    <button
                      type="button"
                      onClick={() => setSettingsTab('empresa')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${settingsTab === 'empresa'
                        ? 'gold-gradient text-black shadow-md shadow-[#d4af37]/20'
                        : 'bg-white text-slate-700 hover:text-slate-900 border border-slate-200 shadow-sm'
                        }`}
                    >
                      <Building className="w-4 h-4 text-[#d4af37]" />
                      <span>Empresa & Loja</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSettingsTab('tags')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${settingsTab === 'tags'
                        ? 'gold-gradient text-black shadow-md shadow-[#d4af37]/20'
                        : 'bg-white text-slate-700 hover:text-slate-900 border border-slate-200 shadow-sm'
                        }`}
                    >
                      <Tag className="w-4 h-4 text-[#d4af37]" />
                      <span>Tags de Produtos</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${settingsTab === 'tags' ? 'bg-black text-[#d4af37]' : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}>
                        {(config.tags_disponiveis || []).length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSettingsTab('frete')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${settingsTab === 'frete'
                        ? 'gold-gradient text-black shadow-md shadow-[#d4af37]/20'
                        : 'bg-white text-slate-700 hover:text-slate-900 border border-slate-200 shadow-sm'
                        }`}
                    >
                      <Truck className="w-4 h-4 text-[#d4af37]" />
                      <span>Frete & Logística MT</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSettingsTab('pagamento')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${settingsTab === 'pagamento'
                        ? 'gold-gradient text-black shadow-md shadow-[#d4af37]/20'
                        : 'bg-white text-slate-700 hover:text-slate-900 border border-slate-200 shadow-sm'
                        }`}
                    >
                      <CreditCard className="w-4 h-4 text-[#d4af37]" />
                      <span>Pagamentos & PIX</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSettingsTab('oniplus')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${settingsTab === 'oniplus'
                        ? 'gold-gradient text-black shadow-md shadow-[#d4af37]/20'
                        : 'bg-white text-slate-700 hover:text-slate-900 border border-slate-200 shadow-sm'
                        }`}
                    >
                      <Database className="w-4 h-4 text-[#d4af37]" />
                      <span>ERP Uniplus</span>
                    </button>
                  </div>

                  {/* CONTEÚDO 1: EMPRESA & DADOS GERAIS */}
                  {settingsTab === 'empresa' && (
                    <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-[#b38600] flex items-center justify-center">
                          <Building className="w-5 h-5 text-[#b38600]" />
                        </div>
                        <div>
                          <h2 className="font-display font-bold text-lg text-slate-900">Dados da Empresa & Regras de Acesso</h2>
                          <p className="text-xs text-slate-500">Ficha cadastral oficial TudoParts, canais de contato e funil de vendas</p>
                        </div>
                      </div>

                      {/* Switch de Pré-Cadastro de Lead */}
                      <label className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.bloquear_preco_sem_lead}
                          onChange={(e) => setConfig({ ...config, bloquear_preco_sem_lead: e.target.checked })}
                          className="w-5 h-5 mt-0.5 accent-[#d4af37] rounded"
                        />
                        <div>
                          <b className="text-sm text-slate-900 block">
                            Exigir Pré-Cadastro de Lead (Nome, E-mail, WhatsApp) para Ver Preços
                          </b>
                          <span className="text-xs text-slate-600 block mt-0.5">
                            Quando ativo, os visitantes da loja só conseguem visualizar a tabela de preços e fazer pedidos após preencher o modal de contato, abastecendo seu funil de vendas.
                          </span>
                        </div>
                      </label>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Razão Social / Nome Fantasia</label>
                          <input
                            type="text"
                            value={config.nome_loja}
                            onChange={(e) => setConfig({ ...config, nome_loja: e.target.value })}
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">CNPJ</label>
                          <input
                            type="text"
                            value={config.cnpj}
                            onChange={(e) => setConfig({ ...config, cnpj: e.target.value })}
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Inscrição Estadual (IE)</label>
                          <input
                            type="text"
                            value={config.inscricao_estadual || '14.166.156-9'}
                            onChange={(e) => setConfig({ ...config, inscricao_estadual: e.target.value })}
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Comercial</label>
                          <input
                            type="text"
                            value={config.whatsapp_comercial}
                            onChange={(e) => setConfig({ ...config, whatsapp_comercial: e.target.value })}
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">E-mail Principal / Faturamento</label>
                          <input
                            type="email"
                            value={config.email_contato}
                            onChange={(e) => setConfig({ ...config, email_contato: e.target.value })}
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">E-mail para Envio de XML de NF-e</label>
                          <input
                            type="email"
                            value={config.email_fiscal || 'fiscal@tudopartsecia.com.br'}
                            onChange={(e) => setConfig({ ...config, email_fiscal: e.target.value })}
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white transition-all"
                          />
                        </div>
                        <div className="sm:col-span-2 lg:col-span-3">
                          <label className="block text-xs font-bold text-slate-700 mb-1">Endereço Completo do Centro de Distribuição</label>
                          <input
                            type="text"
                            value={config.endereco_retirada}
                            onChange={(e) => setConfig({ ...config, endereco_retirada: e.target.value })}
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white transition-all"
                          />
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-200 flex justify-end">
                        <button
                          type="button"
                          onClick={handleSaveConfig}
                          className="px-5 py-2.5 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 shadow-lg shadow-[#d4af37]/20 cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>Salvar Dados da Empresa</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* CONTEÚDO 2: TAGS DE PRODUTOS */}
                  {settingsTab === 'tags' && (
                    <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-[#b38600] flex items-center justify-center">
                            <Tag className="w-5 h-5 text-[#b38600]" />
                          </div>
                          <div>
                            <h2 className="font-display font-bold text-lg text-slate-900">Gerenciador de Tags de Peças & Produtos</h2>
                            <p className="text-xs text-slate-500">
                              Cadastre palavras-chave e selos para facilitar a busca do cliente e organizar o catálogo.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Input para adicionar nova tag */}
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                        <label className="block text-xs font-bold text-slate-800">Cadastrar Nova Tag</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Ex: Escavadeira, Motor Cummins, Linha Amarela, Cilindro Mestre..."
                            value={newTagInput}
                            onChange={(e) => setNewTagInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddTag();
                              }
                            }}
                            className="flex-1 h-10 px-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37]"
                          />
                          <button
                            type="button"
                            onClick={handleAddTag}
                            className="px-4 py-2 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 cursor-pointer shadow-md shadow-[#d4af37]/20"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Adicionar Tag</span>
                          </button>
                        </div>
                        <span className="text-[11px] text-slate-500 block">
                          Dica: As tags cadastradas aqui ficam disponíveis para seleção rápida ao cadastrar ou editar peças, e são pesquisáveis na barra de busca da loja pelos clientes.
                        </span>
                      </div>

                      {/* Lista de Tags Ativas */}
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-xs font-bold text-slate-700">
                            Tags Disponíveis ({(config.tags_disponiveis || []).length}):
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {(config.tags_disponiveis || []).map((t) => {
                            // Contar quantas peças usam esta tag
                            const count = products.filter(p => p.tags && p.tags.includes(t)).length;
                            return (
                              <div
                                key={t}
                                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 group hover:border-[#d4af37]"
                              >
                                <span className="text-slate-900 font-semibold">{t}</span>
                                {count > 0 && (
                                  <span className="px-1.5 py-0.2 rounded-md bg-white border border-slate-200 text-slate-500 text-[10px] font-mono">
                                    {count} {count === 1 ? 'peça' : 'peças'}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleRemoveTag(t)}
                                  className="text-slate-400 hover:text-rose-500 transition-colors p-0.5 cursor-pointer"
                                  title={`Remover tag "${t}"`}
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            );
                          })}

                          {(!config.tags_disponiveis || config.tags_disponiveis.length === 0) && (
                            <div className="text-xs text-slate-500 italic py-4">
                              Nenhuma tag cadastrada ainda. Adicione acima as tags de máquinas e modelos para a loja.
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-200 flex justify-end">
                        <button
                          type="button"
                          onClick={handleSaveConfig}
                          className="px-5 py-2.5 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 shadow-lg shadow-[#d4af37]/20"
                        >
                          <Check className="w-4 h-4" />
                          <span>Salvar Lista de Tags</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* CONTEÚDO 3: FRETE & LOGÍSTICA MT */}
                  {settingsTab === 'frete' && (
                    <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-[#b38600] flex items-center justify-center">
                            <Truck className="w-5 h-5 text-[#b38600]" />
                          </div>
                          <div>
                            <h2 className="font-display font-bold text-lg text-slate-900">APIs de Frete & Logística (Mato Grosso)</h2>
                            <p className="text-xs text-slate-500">Integração Carvalima Express, despacho rápido e cálculo de prazos</p>
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-amber-50 text-amber-700 border border-amber-200">
                          {config.frete.ambiente}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Provedor Principal</label>
                          <select
                            value={config.frete.provedor}
                            onChange={(e: any) =>
                              setConfig({ ...config, frete: { ...config.frete, provedor: e.target.value } })
                            }
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                          >
                            <option value="carvalima">Carvalima Transportes (Líder MT / Centro-Oeste / Norte)</option>
                            <option value="melhorenvio">Melhor Envio (Braspress, Jadlog, Correios)</option>
                            <option value="frenet">Frenet Gateway Logístico</option>
                            <option value="braspress">Braspress Direto</option>
                            <option value="correios">Correios CWS</option>
                            <option value="combinar_frete">Combinar Frete / FOB WhatsApp / Balcão</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Ambiente da API</label>
                          <select
                            value={config.frete.ambiente}
                            onChange={(e: any) =>
                              setConfig({ ...config, frete: { ...config.frete, ambiente: e.target.value } })
                            }
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                          >
                            <option value="sandbox">Sandbox (Ambiente de Testes)</option>
                            <option value="producao">Produção (Ao Vivo com Carvalima)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">CEP de Origem (Várzea Grande / MT)</label>
                          <input
                            type="text"
                            value={config.frete.cep_origem}
                            onChange={(e) =>
                              setConfig({ ...config, frete: { ...config.frete, cep_origem: e.target.value } })
                            }
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Prazo Adicional de Separação (dias úteis)</label>
                          <input
                            type="number"
                            value={config.frete.prazo_adicional_dias}
                            onChange={(e) =>
                              setConfig({ ...config, frete: { ...config.frete, prazo_adicional_dias: parseInt(e.target.value) || 0 } })
                            }
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                          />
                        </div>

                        <div className="sm:col-span-2 lg:col-span-2">
                          <label className="block text-xs font-bold text-slate-700 mb-1">Token de Acesso / Chave da API (Opcional se Provedor Carvalima)</label>
                          <input
                            type="password"
                            placeholder="Deixe em branco para usar as credenciais oficiais Carvalima (SSW)"
                            value={config.frete.token_api}
                            onChange={(e) =>
                              setConfig({ ...config, frete: { ...config.frete, token_api: e.target.value } })
                            }
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                          />
                        </div>
                      </div>

                      {/* Card de Credenciais Carvalima SSW (Editável) */}
                      {config.frete.provedor === 'carvalima' && (
                        <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#855d04] flex items-center gap-1.5">
                              <Truck className="w-4 h-4 text-[#d4af37]" />
                              <span>Webservice SSW Cotação · Carvalima Transportes (Tabela 001 - Percentual)</span>
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              WSDL ATIVO
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                            <div>
                              <label className="text-[11px] font-bold text-slate-600 block mb-1">Domínio SSW</label>
                              <input
                                type="text"
                                value={config.frete.carvalima_dominio ?? 'OTC'}
                                onChange={(e) =>
                                  setConfig({ ...config, frete: { ...config.frete, carvalima_dominio: e.target.value } })
                                }
                                placeholder="OTC"
                                className="w-full h-9 px-2.5 bg-white border border-amber-200 rounded-xl text-xs font-mono text-slate-900 outline-none focus:border-[#d4af37]"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-slate-600 block mb-1">Usuário SSW</label>
                              <input
                                type="text"
                                value={config.frete.carvalima_login ?? 'temtudo'}
                                onChange={(e) =>
                                  setConfig({ ...config, frete: { ...config.frete, carvalima_login: e.target.value } })
                                }
                                placeholder="temtudo"
                                className="w-full h-9 px-2.5 bg-white border border-amber-200 rounded-xl text-xs font-mono text-slate-900 outline-none focus:border-[#d4af37]"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-slate-600 block mb-1">Senha SSW</label>
                              <input
                                type="password"
                                value={config.frete.carvalima_senha ?? '158'}
                                onChange={(e) =>
                                  setConfig({ ...config, frete: { ...config.frete, carvalima_senha: e.target.value } })
                                }
                                placeholder="158"
                                className="w-full h-9 px-2.5 bg-white border border-amber-200 rounded-xl text-xs font-mono text-slate-900 outline-none focus:border-[#d4af37]"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-slate-600 block mb-1">CNPJ Pagador da Tabela (OPC 426)</label>
                              <input
                                type="text"
                                value={config.frete.carvalima_cnpj_pagador ?? '47.883.337/0001-58'}
                                onChange={(e) =>
                                  setConfig({ ...config, frete: { ...config.frete, carvalima_cnpj_pagador: e.target.value } })
                                }
                                placeholder="CNPJ autorizado na Carvalima"
                                className="w-full h-9 px-2.5 bg-white border border-amber-200 rounded-xl text-xs font-mono text-slate-900 outline-none focus:border-[#d4af37]"
                              />
                            </div>
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono pt-1 border-t border-amber-200/60 truncate">
                            WSDL: https://ssw.inf.br/ws/sswCotacao/index.php?wsdl · Informe o CNPJ vinculado ao usuário na Carvalima (OPC 426)
                          </div>
                        </div>
                      )}

                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={handleTestFreight}
                          disabled={testingFreight}
                          className="px-4 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 hover:border-[#d4af37] hover:text-slate-900 inline-flex items-center gap-2 cursor-pointer transition-all"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${testingFreight ? 'animate-spin' : ''}`} />
                          <span>Testar Conexão com API de Frete</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleSaveConfig}
                          className="px-5 py-2.5 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 shadow-lg shadow-[#d4af37]/20"
                        >
                          <Check className="w-4 h-4" />
                          <span>Salvar Configuração de Frete</span>
                        </button>
                      </div>

                      {testFreightResult && (
                        <div className="text-xs font-semibold p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
                          {testFreightResult}
                        </div>
                      )}
                    </div>
                  )}

                  {/* CONTEÚDO 4: PAGAMENTOS & PIX */}
                  {settingsTab === 'pagamento' && (
                    <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-[#b38600] flex items-center justify-center">
                            <CreditCard className="w-5 h-5 text-[#b38600]" />
                          </div>
                          <div>
                            <h2 className="font-display font-bold text-lg text-slate-900">APIs de Pagamento & PIX Transparente</h2>
                            <p className="text-xs text-slate-500">Checkout integrado, boletos faturados B2B e desconto no PIX</p>
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-amber-50 text-amber-700 border border-amber-200">
                          {config.pagamento.ambiente}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Gateway Principal</label>
                          <select
                            value={config.pagamento.provedor}
                            onChange={(e: any) =>
                              setConfig({ ...config, pagamento: { ...config.pagamento, provedor: e.target.value } })
                            }
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                          >
                            <option value="mercadopago">Mercado Pago (PIX, Cartão até 12x, Boleto)</option>
                            <option value="asaas">Asaas Gestão de Cobranças PJ</option>
                            <option value="pagarme">Pagar.me Stone Co.</option>
                            <option value="pix_direto">PIX Direto em Conta</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Ambiente</label>
                          <select
                            value={config.pagamento.ambiente}
                            onChange={(e: any) =>
                              setConfig({ ...config, pagamento: { ...config.pagamento, ambiente: e.target.value } })
                            }
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                          >
                            <option value="sandbox">Sandbox / Testes</option>
                            <option value="producao">Produção (Real)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Desconto no PIX à Vista (%)</label>
                          <input
                            type="number"
                            value={config.pagamento.desconto_pix_pct}
                            onChange={(e) =>
                              setConfig({ ...config, pagamento: { ...config.pagamento, desconto_pix_pct: parseFloat(e.target.value) || 0 } })
                            }
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Chave PIX da Empresa</label>
                          <input
                            type="text"
                            value={config.pagamento.chave_pix}
                            onChange={(e) =>
                              setConfig({ ...config, pagamento: { ...config.pagamento, chave_pix: e.target.value } })
                            }
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Public Key / Client ID</label>
                          <input
                            type="text"
                            value={config.pagamento.public_key}
                            onChange={(e) =>
                              setConfig({ ...config, pagamento: { ...config.pagamento, public_key: e.target.value } })
                            }
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Access Token / Chave Secreta</label>
                          <input
                            type="password"
                            value={config.pagamento.access_token}
                            onChange={(e) =>
                              setConfig({ ...config, pagamento: { ...config.pagamento, access_token: e.target.value } })
                            }
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                          />
                        </div>
                      </div>

                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={handleTestPayment}
                          disabled={testingPayment}
                          className="px-4 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 hover:border-[#d4af37] hover:text-slate-900 inline-flex items-center gap-2 cursor-pointer transition-all"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${testingPayment ? 'animate-spin' : ''}`} />
                          <span>Testar Conexão com Gateway de Pagamento</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleSaveConfig}
                          className="px-5 py-2.5 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 shadow-lg shadow-[#d4af37]/20"
                        >
                          <Check className="w-4 h-4" />
                          <span>Salvar Configuração de Pagamento</span>
                        </button>
                      </div>

                      {testPaymentResult && (
                        <div className="text-xs font-semibold p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
                          {testPaymentResult}
                        </div>
                      )}
                    </div>
                  )}

                  {/* CONTEÚDO 5: ERP UNIPLUS (API REST OAuth2 · Web & Yoda) */}
                  {settingsTab === 'oniplus' && (
                    <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
                      <div className="flex items-center justify-between flex-wrap gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-[#b38600] flex items-center justify-center">
                            <Database className="w-5 h-5 text-[#b38600]" />
                          </div>
                          <div>
                            <h2 className="font-display font-bold text-lg text-slate-900">Integração ERP Uniplus (API REST OAuth2)</h2>
                            <p className="text-xs text-slate-500">Compatível com Uniplus Web (Nuvem) e Servidor Yoda (Desktop porta 8443)</p>
                          </div>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase border ${config.oniplus?.ativo
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}>
                          {config.oniplus?.ativo ? 'Conexão Ativa' : 'Desativado'}
                        </span>
                      </div>

                      {/* Toggle Habilitar Uniplus */}
                      <label className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.oniplus?.ativo ?? false}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              oniplus: {
                                ...defaultUniplusConfig,
                                ...(config.oniplus || {}),
                                ativo: e.target.checked
                              }
                            })
                          }
                          className="w-5 h-5 mt-0.5 accent-[#d4af37] rounded"
                        />
                        <div>
                          <b className="text-sm text-slate-900 block">
                            Ativar Sincronização Oficial com ERP Uniplus
                          </b>
                          <span className="text-xs text-slate-600 block mt-0.5">
                            Autenticação automática via OAuth2 (<code>/oauth/token</code> · <code>scope=public-api</code>) com renovação inteligente do token em cache e integração de produtos, saldos de estoque e envio de DAVs.
                          </span>
                        </div>
                      </label>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {/* Ambiente: Uniplus Desktop (Yoda) vs Uniplus Web */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Ambiente do Servidor Uniplus</label>
                          <select
                            value={config.oniplus?.ambiente || 'yoda'}
                            onChange={(e) => {
                              const amb = e.target.value as 'web' | 'yoda';
                              const current = { ...defaultUniplusConfig, ...(config.oniplus || {}) };
                              setConfig({
                                ...config,
                                oniplus: {
                                  ...current,
                                  ambiente: amb,
                                  endpoint: amb === 'yoda'
                                    ? (current.endpoint && current.endpoint.includes(':8443') ? current.endpoint : 'https://localhost:8443')
                                    : (current.endpoint && !current.endpoint.includes(':8443') ? current.endpoint : 'https://sophos-04.webuniplus.com'),
                                  auth_mode: amb === 'yoda' ? 'codigo' : (current.auth_mode || 'codigo'),
                                  api_key: amb === 'yoda'
                                    ? YODA_FIXED_AUTH
                                    : (current.api_key === YODA_FIXED_AUTH ? '' : current.api_key)
                                }
                              });
                            }}
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                          >
                            <option value="yoda">Uniplus Desktop (Servidor Yoda · Porta 8443)</option>
                            <option value="web">Uniplus Web (Nuvem / Cloud)</option>
                          </select>
                        </div>

                        {/* Endereço do Servidor */}
                        <div className="sm:col-span-2 lg:col-span-2">
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            {(config.oniplus?.ambiente || 'yoda') === 'yoda'
                              ? 'Endereço do Servidor Yoda (IP ou DDNS + porta fixa :8443)'
                              : 'Endereço do Servidor Uniplus Web (URL)'}
                          </label>
                          <input
                            type="text"
                            value={config.oniplus?.endpoint || ''}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                oniplus: { ...defaultUniplusConfig, ...(config.oniplus || {}), endpoint: e.target.value }
                              })
                            }
                            placeholder={(config.oniplus?.ambiente || 'yoda') === 'yoda' ? 'https://SEU_IP_OU_DDNS:8443' : 'https://sophos-04.webuniplus.com'}
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono outline-none focus:border-[#d4af37] focus:bg-white"
                          />
                        </div>

                        {/* Código da Filial */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Código da Filial no Uniplus</label>
                          <input
                            type="text"
                            value={config.oniplus?.filial_id || '10'}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                oniplus: { ...defaultUniplusConfig, ...(config.oniplus || {}), filial_id: e.target.value }
                              })
                            }
                            placeholder="10"
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono outline-none focus:border-[#d4af37] focus:bg-white"
                          />
                        </div>

                        {(config.oniplus?.ambiente || 'yoda') === 'web' && (
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Método de Credencial OAuth2</label>
                            <select
                              value={config.oniplus?.auth_mode || 'codigo'}
                              onChange={(e) =>
                                setConfig({
                                  ...config,
                                  oniplus: { ...defaultUniplusConfig, ...(config.oniplus || {}), auth_mode: e.target.value as 'codigo' | 'credenciais' }
                                })
                              }
                              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                            >
                              <option value="codigo">Código de Autorização (Base64)</option>
                              <option value="credenciais">Conta (client_id) + Chave de Acesso</option>
                            </select>
                          </div>
                        )}

                        <div className={`flex items-end ${(config.oniplus?.ambiente || 'yoda') === 'yoda' ? 'sm:col-span-1 lg:col-span-2' : ''}`}>
                          <div className="w-full h-10 px-3 rounded-xl bg-slate-100 border border-slate-200 text-[11px] text-slate-600 flex items-center justify-between font-mono">
                            <span>OAuth2 · grant_type=client_credentials · scope=public-api</span>
                            <span className="text-emerald-700 font-bold">
                              {(config.oniplus?.ambiente || 'yoda') === 'yoda' ? 'SSL -k (60 min)' : 'Web (24h)'}
                            </span>
                          </div>
                        </div>

                        {(config.oniplus?.ambiente || 'yoda') === 'yoda' ? (
                          <div className="sm:col-span-2 lg:col-span-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="block text-xs font-bold text-slate-700">
                                Código de Autorização Fixo — Uniplus Desktop (Servidor Yoda)
                              </label>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                CHAVE FIXA OFICIAL · SEM CONTA
                              </span>
                            </div>
                            <input
                              type="text"
                              readOnly
                              value={YODA_FIXED_AUTH}
                              className="w-full h-10 px-3 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-700 font-mono outline-none select-all"
                            />
                            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-[11px] text-emerald-900 leading-relaxed space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <b>Modo Agente Sincronizador Local Ativo (Ponte Rede Interna → Locaweb)</b>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  SEM ABRIR PORTA NO ROTEADOR
                                </span>
                              </div>
                              <p>
                                O servidor Yoda roda na rede interna em <code>https://192.168.15.210:8443</code> com chave fixa (<code>dW5pcGx1czpsNGd0cjFjazJyc3ByM25nY2wzZW50</code>). Execute a pasta <code>uniplus-agent</code> no servidor Windows da empresa para sincronizar automaticamente a cada 10 minutos com <code>POST /api/v1/uniplus/sync-push</code>.
                              </p>
                              {config.oniplus?.agente_origem && (
                                <div className="text-[11px] font-mono text-emerald-800 pt-1 border-t border-emerald-200/70">
                                  Último envio recebido de: <b>{config.oniplus.agente_origem}</b>
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (config.oniplus?.auth_mode || 'codigo') === 'codigo' ? (
                          <div className="sm:col-span-2 lg:col-span-3">
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Código de Autorização (Uniplus Web → Ferramentas → Configuração da API)
                            </label>
                            <input
                              type="password"
                              value={config.oniplus?.api_key || ''}
                              onChange={(e) =>
                                setConfig({
                                  ...config,
                                  oniplus: { ...defaultUniplusConfig, ...(config.oniplus || {}), api_key: e.target.value }
                                })
                              }
                              placeholder="Cole aqui o código de autorização Base64"
                              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono outline-none focus:border-[#d4af37] focus:bg-white"
                            />
                          </div>
                        ) : (
                          <>
                            <div className="sm:col-span-1 lg:col-span-1">
                              <label className="block text-xs font-bold text-slate-700 mb-1">Conta (client_id)</label>
                              <input
                                type="text"
                                value={config.oniplus?.conta || ''}
                                onChange={(e) =>
                                  setConfig({
                                    ...config,
                                    oniplus: { ...defaultUniplusConfig, ...(config.oniplus || {}), conta: e.target.value }
                                  })
                                }
                                placeholder="Código da Conta Uniplus"
                                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono outline-none focus:border-[#d4af37] focus:bg-white"
                              />
                            </div>
                            <div className="sm:col-span-1 lg:col-span-2">
                              <label className="block text-xs font-bold text-slate-700 mb-1">Chave de Acesso (client_secret)</label>
                              <input
                                type="password"
                                value={config.oniplus?.chave_acesso || ''}
                                onChange={(e) =>
                                  setConfig({
                                    ...config,
                                    oniplus: { ...defaultUniplusConfig, ...(config.oniplus || {}), chave_acesso: e.target.value }
                                  })
                                }
                                placeholder="Chave gerada em Ferramentas → Configuração da API"
                                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono outline-none focus:border-[#d4af37] focus:bg-white"
                              />
                            </div>
                          </>
                        )}
                      </div>

                      {/* Resumo Técnico dos Endpoints Uniplus */}
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800">Endpoints Oficiais Integrados:</span>
                          <span className="text-[10px] font-mono text-slate-500">Paginação offset/limit (máx. 100)</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px] font-mono text-slate-600">
                          <div className="p-2 rounded-lg bg-white border border-slate-200">
                            <span className="text-emerald-700 font-bold">POST</span> /oauth/token
                          </div>
                          <div className="p-2 rounded-lg bg-white border border-slate-200">
                            <span className="text-sky-700 font-bold">GET</span> /public-api/v1/produtos
                          </div>
                          <div className="p-2 rounded-lg bg-white border border-slate-200">
                            <span className="text-sky-700 font-bold">GET</span> /public-api/v2/saldo-estoque
                          </div>
                          <div className="p-2 rounded-lg bg-white border border-slate-200">
                            <span className="text-amber-700 font-bold">POST</span> /public-api/v1/davs
                          </div>
                        </div>
                      </div>

                      {/* Agendamento Automático (Cron Locaweb) + Arquitetura Híbrida */}
                      <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-emerald-900">
                            Arquitetura Híbrida Ativa: Espelho MySQL + Validação ao Vivo no Checkout
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            CRON LOCAWEB PRONTO
                          </span>
                        </div>
                        <p className="text-[11px] text-emerald-800 leading-relaxed">
                          O Uniplus é a fonte oficial de cadastro, preços e estoque. O MySQL mantém o espelho rápido da vitrine (preservando fotos, tags e máquinas), e o checkout consulta <code>/v2/saldo-estoque</code> ao vivo antes de fechar o pedido. Para atualizar automaticamente a cada 15 ou 30 minutos no Painel da Locaweb (Tarefas Agendadas / Cron), use a URL:
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <code className="flex-1 min-w-[240px] px-3 py-2 rounded-xl bg-white border border-emerald-200 text-[11px] font-mono text-slate-800 break-all">
                            https://tudopartsecia.com.br/api/cron_uniplus.php?token=tp_uniplus_sync_2026
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText('https://tudopartsecia.com.br/api/cron_uniplus.php?token=tp_uniplus_sync_2026');
                              onToast('URL do Cron Uniplus copiada!');
                            }}
                            className="px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 cursor-pointer transition-colors"
                          >
                            Copiar URL Cron
                          </button>
                        </div>
                      </div>

                      {/* Opções de Sincronização */}
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                        <span className="text-xs font-bold text-slate-800 block mb-2">Módulos Sincronizados com o ERP Uniplus:</span>
                        <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.oniplus?.sincronizar_estoque ?? true}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                oniplus: { ...defaultUniplusConfig, ...(config.oniplus || {}), sincronizar_estoque: e.target.checked }
                              })
                            }
                            className="accent-[#d4af37] rounded"
                          />
                          <span>Atualizar saldo de estoque físico via <code>/public-api/v2/saldo-estoque</code></span>
                        </label>
                        <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.oniplus?.sincronizar_precos ?? true}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                oniplus: { ...defaultUniplusConfig, ...(config.oniplus || {}), sincronizar_precos: e.target.checked }
                              })
                            }
                            className="accent-[#d4af37] rounded"
                          />
                          <span>Atualizar preços de venda a partir do cadastro de produtos (<code>/public-api/v1/produtos</code>)</span>
                        </label>
                        <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.oniplus?.importar_novos_produtos ?? true}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                oniplus: { ...defaultUniplusConfig, ...(config.oniplus || {}), importar_novos_produtos: e.target.checked }
                              })
                            }
                            className="accent-[#d4af37] rounded"
                          />
                          <span>Cadastrar automaticamente produtos novos vindos do Uniplus que ainda não existem na loja</span>
                        </label>
                        <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.oniplus?.enviar_pedidos_auto ?? false}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                oniplus: { ...defaultUniplusConfig, ...(config.oniplus || {}), enviar_pedidos_auto: e.target.checked }
                              })
                            }
                            className="accent-[#d4af37] rounded"
                          />
                          <span>Transmitir pedidos finalizados na loja como DAV via <code>POST /public-api/v1/davs</code></span>
                        </label>
                      </div>

                      {config.oniplus?.ultima_sincronizacao && (
                        <div className="text-[11px] text-slate-500 font-mono">
                          Última sincronização com Uniplus: {new Date(config.oniplus.ultima_sincronizacao).toLocaleString('pt-BR')}
                          {typeof config.oniplus.total_sincronizados === 'number' ? ` · ${config.oniplus.total_sincronizados} item(ns)` : ''}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={handleTestOniPlus}
                            disabled={testingOniPlus}
                            className="px-4 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 hover:border-[#d4af37] hover:text-slate-900 inline-flex items-center gap-2 cursor-pointer transition-all"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${testingOniPlus ? 'animate-spin' : ''}`} />
                            <span>Testar Conexão Uniplus</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleSyncOniPlus}
                            disabled={syncingOniPlus}
                            className="px-4 py-2 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-2 hover:brightness-110 cursor-pointer shadow-md shadow-[#d4af37]/20 transition-all"
                          >
                            <ArrowUpDown className={`w-3.5 h-3.5 ${syncingOniPlus ? 'animate-spin' : ''}`} />
                            <span>Sincronizar Produtos & Estoque</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={handleSaveConfig}
                          className="px-5 py-2.5 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 shadow-lg shadow-[#d4af37]/20"
                        >
                          <Check className="w-4 h-4" />
                          <span>Salvar Configuração Uniplus</span>
                        </button>
                      </div>

                      {testOniPlusResult && (
                        <div className={`text-xs font-semibold p-3 rounded-xl border ${testOniPlusResult.startsWith('✓')
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-rose-50 border-rose-200 text-rose-800'
                          }`}>
                          {testOniPlusResult}
                        </div>
                      )}
                      {syncOniPlusResult && (
                        <div className={`text-xs font-semibold p-3 rounded-xl border ${syncOniPlusResult.startsWith('✓')
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-rose-50 border-rose-200 text-rose-800'
                          }`}>
                          {syncOniPlusResult}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB USUÁRIOS */}
              {activeTab === 'users' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display font-extrabold text-2xl text-slate-900">Usuários & Permissões</h1>
                      <p className="text-xs text-slate-500 mt-1">Gerencie a equipe comercial e operadores de estoque.</p>
                    </div>
                    <button
                      onClick={() => setModalUserOpen(true)}
                      className="px-4 py-2 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 cursor-pointer shadow-lg shadow-[#d4af37]/20"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Novo Operador</span>
                    </button>
                  </div>

                  <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-sm overflow-hidden">
                    <table className="w-full text-left text-xs text-slate-700">
                      <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                        <tr>
                          <th className="p-3">Nome</th>
                          <th className="p-3">E-mail</th>
                          <th className="p-3">Nível de Permissão</th>
                          <th className="p-3 text-right">Ação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {users.map((u) => (
                          <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="p-3 font-bold text-slate-900">{u.nome}</td>
                            <td className="p-3 text-slate-500">{u.email}</td>
                            <td className="p-3">
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-amber-50 text-amber-800 border border-amber-200">
                                {u.cargo === 'admin' ? 'Administrador Geral' : u.cargo === 'vendedor' ? 'Vendedor / Comercial' : 'Almoxarifado'}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              {u.id !== 'usr_admin' && (
                                <button
                                  onClick={() => handleDeleteUser(u.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                  title="Excluir operador"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB MEU PERFIL DO USUÁRIO DO SISTEMA (ADMIN) */}
              {activeTab === 'profile' && (
                <ProfilePage
                  onBack={() => handleTabClick('dashboard')}
                  onToast={onToast}
                  onNavigate={onNavigate}
                  backLabel="Voltar ao Dashboard"
                  onProfileUpdated={(updated) => setAdminUser(updated)}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* MODAL PRODUTO */}
      {modalProductOpen && editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl text-slate-900 overflow-y-auto max-h-[90vh]">
            <h2 className="font-display font-extrabold text-xl text-slate-900 mb-4">
              {editingProduct.id ? `Editar Peça ${editingProduct.codigo}` : 'Cadastrar Nova Peça'}
            </h2>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Código da Peça *</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.codigo || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, codigo: e.target.value })}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Part Number</label>
                  <input
                    type="text"
                    value={editingProduct.part_number || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, part_number: e.target.value })}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">Descrição da Peça *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.nome || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, nome: e.target.value })}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Grupo / Categoria</label>
                  <select
                    value={editingProduct.grupo || 'SISTEMA HIDRAULICO'}
                    onChange={(e) => setEditingProduct({ ...editingProduct, grupo: e.target.value })}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  >
                    <option value="SISTEMA HIDRAULICO">SISTEMA HIDRAULICO</option>
                    <option value="MOTOR">MOTOR</option>
                    <option value="CHASSI">CHASSI</option>
                    <option value="FILTRO DE OLEO">FILTRO DE OLEO</option>
                    <option value="FILTRO DE AR">FILTRO DE AR</option>
                    <option value="TRANSMISSAO / CONVERSOR">TRANSMISSAO / CONVERSOR</option>
                    <option value="SISTEMA ELETRICO">SISTEMA ELETRICO</option>
                    <option value="PECAS DIVERSAS">PECAS DIVERSAS</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Fabricante</label>
                  <input
                    type="text"
                    value={editingProduct.fabricante || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, fabricante: e.target.value })}
                    placeholder="SDLG, XCMG, WEICHAI"
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Unidade de Medida</label>
                  <input
                    type="text"
                    value={editingProduct.unidade_medida || 'UN'}
                    onChange={(e) => setEditingProduct({ ...editingProduct, unidade_medida: e.target.value.toUpperCase() })}
                    placeholder="UN, PC, CX, L, KG"
                    maxLength={20}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono uppercase outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Preço de Venda (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editingProduct.preco || 0}
                    onChange={(e) => setEditingProduct({ ...editingProduct, preco: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Saldo em Estoque (un) *</label>
                  <input
                    type="number"
                    required
                    value={editingProduct.estoque || 0}
                    onChange={(e) => setEditingProduct({ ...editingProduct, estoque: parseInt(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                </div>
              </div>

              {/* UPLOAD DE ATÉ 3 IMAGENS DA PEÇA */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-slate-700 font-bold">
                    Fotos da Peça (Até 3 imagens para a galeria)
                  </label>
                  <label className="text-xs font-bold text-[#aa820a] hover:underline cursor-pointer inline-flex items-center gap-1">
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>Upload em Lote</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      disabled={uploadingImage}
                      onChange={handleMultipleImagesUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  {/* Grid de 3 Slots */}
                  <div className="grid grid-cols-3 gap-3">
                    {[0, 1, 2].map((slotIdx) => {
                      const fotoUrl = editingProduct.fotos && editingProduct.fotos[slotIdx];
                      const slotNome = slotIdx === 0 ? 'Foto 1 (Principal)' : `Foto ${slotIdx + 1}`;

                      return (
                        <div
                          key={slotIdx}
                          className="flex flex-col items-center bg-white border border-slate-200 rounded-xl p-2.5 relative group shadow-sm"
                        >
                          <span className="text-[10px] font-bold text-slate-500 mb-1.5 truncate max-w-full">
                            {slotNome}
                          </span>

                          <div className="w-full aspect-square rounded-lg bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center relative">
                            {fotoUrl ? (
                              <>
                                <img
                                  src={fotoUrl}
                                  alt={`Slot ${slotIdx + 1}`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRemovePhotoSlot(slotIdx)}
                                  className="absolute top-1 right-1 p-1 rounded-md bg-black/75 text-rose-300 hover:text-white hover:bg-black transition-colors cursor-pointer"
                                  title="Remover foto"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : (
                              <Package className="w-6 h-6 text-slate-400" />
                            )}
                          </div>

                          {/* Botão de Envio / Troca do Slot */}
                          <label className="mt-2 w-full py-1 px-2 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#d4af37] text-center text-[10px] font-bold text-slate-700 hover:text-[#aa820a] cursor-pointer transition-all inline-block truncate">
                            {uploadingImage ? 'Enviando...' : (fotoUrl ? 'Trocar Foto' : '+ Adicionar')}
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingImage}
                              onChange={(e) => handleSlotImageUpload(e, slotIdx)}
                              className="hidden"
                            />
                          </label>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-[11px] text-slate-500">
                    A primeira foto será a capa no catálogo. Na tela de detalhes do produto, o cliente poderá alternar entre as 3 fotos em alta resolução.
                  </p>
                </div>
              </div>

              {/* SELETOR DE TAGS DA PEÇA COM CRIAÇÃO DIRETA */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-slate-700 font-bold">Tags / Palavras-Chave da Peça</label>
                  <span className="text-[11px] text-slate-500">
                    {(editingProduct.tags || []).length} selecionada(s)
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  {/* Campo para criar nova tag diretamente no cadastro */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Cadastrar nova tag (ex: Escavadeira, Cilindro)..."
                      value={newProductTagInput}
                      onChange={(e) => setNewProductTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddNewTagDirectly();
                        }
                      }}
                      className="flex-1 h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37]"
                    />
                    <button
                      type="button"
                      onClick={handleAddNewTagDirectly}
                      className="px-3.5 py-1.5 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 cursor-pointer shadow-sm transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Inserir Tag</span>
                    </button>
                  </div>

                  {/* Lista de tags para selecionar */}
                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                    {(config?.tags_disponiveis || [
                      "SDLG", "Pá Carregadeira", "Linha Pesada", "Motor Weichai",
                      "Transmissão", "Sistema Hidráulico", "Filtro", "Sistema de Freio",
                      "Original", "Pronta-Entrega MT", "Peça de Desgaste"
                    ]).map((t) => {
                      const isSelected = (editingProduct.tags || []).includes(t);
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => handleToggleProductTag(t)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${isSelected
                            ? 'bg-[#d4af37] text-black shadow-sm font-bold'
                            : 'bg-white text-slate-700 hover:text-slate-950 border border-slate-200'
                            }`}
                        >
                          {isSelected ? `✓ ${t}` : `+ ${t}`}
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-[10px] text-slate-500 block">
                    Clique nas tags para ativar/desativar nesta peça. Digite acima para criar e vincular novas tags instantaneamente.
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalProductOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl gold-gradient text-black font-extrabold cursor-pointer hover:brightness-110 shadow-lg shadow-[#d4af37]/20"
                >
                  Salvar Peça
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL NOVO PEDIDO MANUAL / COMBINADO */}
      {modalManualOrderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-3xl w-full shadow-2xl text-slate-900 overflow-y-auto max-h-[92vh]">
            <div className="flex items-center justify-between mb-4 border-b border-slate-200 pb-3">
              <div>
                <h2 className="font-display font-extrabold text-xl text-slate-900">
                  Novo Pedido Manual / Despacho Combinado
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Gere um pedido com DAV oficial para vendas fechadas no balcão, telefone ou WhatsApp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalManualOrderOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateManualOrder} className="space-y-6 text-xs">
              {/* SEÇÃO 1: CLIENTE */}
              <div className="space-y-3">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#aa820a]" />
                  <span>1. Dados do Cliente / Faturamento</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 mb-1 font-bold">Nome / Razão Social *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Fazenda Boa Esperança Ltda / João da Silva"
                      value={manualOrder.cliente.nome}
                      onChange={(e) =>
                        setManualOrder({
                          ...manualOrder,
                          cliente: { ...manualOrder.cliente, nome: e.target.value }
                        })
                      }
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">CNPJ ou CPF</label>
                    <input
                      type="text"
                      placeholder="00.000.000/0001-00"
                      value={manualOrder.cliente.cnpj}
                      onChange={(e) =>
                        setManualOrder({
                          ...manualOrder,
                          cliente: { ...manualOrder.cliente, cnpj: e.target.value }
                        })
                      }
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">WhatsApp / Telefone *</label>
                    <input
                      type="text"
                      required
                      placeholder="(65) 99999-0000"
                      value={manualOrder.cliente.telefone}
                      onChange={(e) =>
                        setManualOrder({
                          ...manualOrder,
                          cliente: { ...manualOrder.cliente, telefone: e.target.value }
                        })
                      }
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">E-mail</label>
                    <input
                      type="email"
                      placeholder="contato@cliente.com.br"
                      value={manualOrder.cliente.email}
                      onChange={(e) =>
                        setManualOrder({
                          ...manualOrder,
                          cliente: { ...manualOrder.cliente, email: e.target.value }
                        })
                      }
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="block text-slate-700 mb-1 font-bold">Cidade</label>
                      <input
                        type="text"
                        placeholder="Várzea Grande / Cuiabá"
                        value={manualOrder.cliente.cidade}
                        onChange={(e) =>
                          setManualOrder({
                            ...manualOrder,
                            cliente: { ...manualOrder.cliente, cidade: e.target.value }
                          })
                        }
                        className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 outline-none focus:border-[#d4af37]"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 mb-1 font-bold">UF</label>
                      <input
                        type="text"
                        maxLength={2}
                        value={manualOrder.cliente.uf}
                        onChange={(e) =>
                          setManualOrder({
                            ...manualOrder,
                            cliente: { ...manualOrder.cliente, uf: e.target.value.toUpperCase() }
                          })
                        }
                        className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] text-center font-bold"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 mb-1 font-bold">Endereço de Entrega / Despacho</label>
                    <input
                      type="text"
                      placeholder="Av. / Rua, Número, Bairro, CEP ou indicação de entrega na filial"
                      value={manualOrder.cliente.endereco}
                      onChange={(e) =>
                        setManualOrder({
                          ...manualOrder,
                          cliente: { ...manualOrder.cliente, endereco: e.target.value }
                        })
                      }
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 outline-none focus:border-[#d4af37]"
                    />
                  </div>
                </div>
              </div>

              {/* SEÇÃO 2: PEÇAS E ITENS */}
              <div className="space-y-3">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-[#aa820a]" />
                  <span>2. Peças do Pedido</span>
                </h3>

                {/* Seletor rápido de produto cadastrado */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2">
                    <div className="flex-1">
                      <label className="block text-slate-700 mb-1 font-bold">Selecionar Peça do Catálogo (Opcional)</label>
                      <select
                        onChange={(e) => handleSelectProductForManual(e.target.value)}
                        defaultValue=""
                        className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37]"
                      >
                        <option value="">-- Escolha uma peça rápida ou digite abaixo --</option>
                        {products.map((p) => (
                          <option key={p.codigo} value={p.codigo}>
                            {p.codigo} - {p.nome} (R$ {Number(p.preco).toFixed(2)}) [Estoque: {p.estoque}]
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                    <div className="sm:col-span-3">
                      <label className="block text-slate-700 mb-1 font-bold">Código / PN</label>
                      <input
                        type="text"
                        placeholder="Ex: 29070001091"
                        value={tempManualItem.codigo}
                        onChange={(e) => setTempManualItem({ ...tempManualItem, codigo: e.target.value })}
                        className="w-full h-9 px-2.5 bg-white border border-slate-200 rounded-lg text-slate-900 outline-none focus:border-[#d4af37]"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-slate-700 mb-1 font-bold">Descrição do Item</label>
                      <input
                        type="text"
                        placeholder="Ex: Bomba Hidráulica SDLG"
                        value={tempManualItem.nome}
                        onChange={(e) => setTempManualItem({ ...tempManualItem, nome: e.target.value })}
                        className="w-full h-9 px-2.5 bg-white border border-slate-200 rounded-lg text-slate-900 outline-none focus:border-[#d4af37]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-slate-700 mb-1 font-bold">Qtd</label>
                      <input
                        type="number"
                        min="1"
                        value={tempManualItem.quantidade}
                        onChange={(e) =>
                          setTempManualItem({ ...tempManualItem, quantidade: parseInt(e.target.value) || 1 })
                        }
                        className="w-full h-9 px-2.5 bg-white border border-slate-200 rounded-lg text-slate-900 outline-none focus:border-[#d4af37] text-center"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-slate-700 mb-1 font-bold">Unitário (R$)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={tempManualItem.valor_unitario}
                        onChange={(e) =>
                          setTempManualItem({ ...tempManualItem, valor_unitario: parseFloat(e.target.value) || 0 })
                        }
                        className="w-full h-9 px-2.5 bg-white border border-slate-200 rounded-lg text-slate-900 outline-none focus:border-[#d4af37]"
                      />
                    </div>
                    <div className="sm:col-span-1 flex items-end">
                      <button
                        type="button"
                        onClick={handleAddManualItem}
                        className="w-full h-9 rounded-lg gold-gradient text-black font-extrabold flex items-center justify-center hover:brightness-110 cursor-pointer shadow-sm"
                        title="Adicionar Item"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Lista de Itens Inseridos */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden mt-3 bg-white">
                    <table className="w-full text-left text-xs text-slate-700">
                      <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] border-b border-slate-200">
                        <tr>
                          <th className="p-2.5">Cód</th>
                          <th className="p-2.5">Descrição</th>
                          <th className="p-2.5 text-center">Qtd</th>
                          <th className="p-2.5">Unitário</th>
                          <th className="p-2.5">Subtotal</th>
                          <th className="p-2.5 text-right">Ação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {manualOrder.itens.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                            <td className="p-2.5 font-mono text-[#aa820a] font-bold">{item.codigo}</td>
                            <td className="p-2.5 text-slate-900">{item.nome}</td>
                            <td className="p-2.5 text-center">{item.quantidade}</td>
                            <td className="p-2.5 font-mono">R$ {item.valor_unitario.toFixed(2)}</td>
                            <td className="p-2.5 font-bold font-mono text-emerald-700">R$ {item.valor_total.toFixed(2)}</td>
                            <td className="p-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => handleRemoveManualItem(idx)}
                                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {manualOrder.itens.length === 0 && (
                          <tr>
                            <td colSpan={6} className="p-4 text-center text-slate-400 italic">
                              Nenhum item adicionado ainda. Preencha os campos acima e clique no botão "+".
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {manualOrder.itens.length > 0 && (
                    <div className="flex justify-end pt-1">
                      <div className="text-right">
                        <span className="text-xs text-slate-500 mr-2">Total dos Itens:</span>
                        <b className="font-mono text-base text-slate-900">
                          R$ {manualOrder.itens.reduce((acc, i) => acc + i.valor_total, 0).toFixed(2)}
                        </b>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* SEÇÃO 3: DESPACHO & FRETE */}
              <div className="space-y-3">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#aa820a]" />
                  <span>3. Frete & Logística de Despacho</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Modalidade de Envio</label>
                    <select
                      value={manualOrder.frete.tipo}
                      onChange={(e) => {
                        const tipo = e.target.value;
                        let transp = 'Carvalima Transportes Express (Linha MT)';
                        let val = 46.80;
                        if (tipo === 'RETIRA') {
                          transp = 'Retirada Balcão (Várzea Grande - MT)';
                          val = 0;
                        } else if (tipo === 'LOCAL') {
                          transp = 'Entrega Expressa Cuiabá / Várzea Grande';
                          val = 30.00;
                        } else if (tipo === 'FOB') {
                          transp = 'Transportadora do Cliente (FOB)';
                          val = 0;
                        }
                        setManualOrder({
                          ...manualOrder,
                          frete: {
                            ...manualOrder.frete,
                            tipo,
                            transportadora: transp,
                            valor: val
                          }
                        });
                      }}
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37]"
                    >
                      <option value="CARVALIMA">Carvalima Transportes Express (MT)</option>
                      <option value="RETIRA">Retirada no Balcão (Várzea Grande/MT)</option>
                      <option value="LOCAL">Entrega Expressa Grande Cuiabá</option>
                      <option value="FOB">Transportadora Própria / FOB do Cliente</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Nome da Transportadora</label>
                    <input
                      type="text"
                      value={manualOrder.frete.transportadora}
                      onChange={(e) =>
                        setManualOrder({
                          ...manualOrder,
                          frete: { ...manualOrder.frete, transportadora: e.target.value }
                        })
                      }
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Valor do Frete (R$)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={manualOrder.frete.valor}
                      onChange={(e) =>
                        setManualOrder({
                          ...manualOrder,
                          frete: { ...manualOrder.frete, valor: parseFloat(e.target.value) || 0 }
                        })
                      }
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37]"
                    />
                  </div>
                </div>
              </div>

              {/* SEÇÃO 4: PAGAMENTO & STATUS */}
              <div className="space-y-3">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-[#aa820a]" />
                  <span>4. Condição Comercial & Faturamento</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Forma de Pagamento</label>
                    <select
                      value={manualOrder.pagamento.metodo}
                      onChange={(e) =>
                        setManualOrder({
                          ...manualOrder,
                          pagamento: { ...manualOrder.pagamento, metodo: e.target.value }
                        })
                      }
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37]"
                    >
                      <option value="PIX">PIX à Vista</option>
                      <option value="Boleto Faturado 28dd">Boleto Faturado (28dd)</option>
                      <option value="Boleto 14/28/42dd">Boleto Parcelado (14/28/42dd)</option>
                      <option value="Cartão de Crédito">Cartão de Crédito</option>
                      <option value="Dinheiro / Balcão">Dinheiro / Balcão</option>
                      <option value="A Combinar">A Combinar com Financeiro</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Status Inicial do Pedido</label>
                    <select
                      value={manualOrder.status}
                      onChange={(e) => setManualOrder({ ...manualOrder, status: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37]"
                    >
                      <option value="confirmado">Confirmado (Pronto para Separação)</option>
                      <option value="em_separacao">Em Separação no Estoque</option>
                      <option value="separado">Separado no Almoxarifado</option>
                      <option value="faturado">Faturado (Nota Fiscal Gerada)</option>
                      <option value="em_transporte">Em Transporte / Despachado</option>
                      <option value="entregue">Entregue / Concluído</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Vendedor / Responsável</label>
                    <input
                      type="text"
                      value={manualOrder.vendedor}
                      onChange={(e) => setManualOrder({ ...manualOrder, vendedor: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Número da Nota Fiscal (NF-e)</label>
                    <input
                      type="text"
                      placeholder="Ex: 014820 (opcional)"
                      value={manualOrder.nf}
                      onChange={(e) => setManualOrder({ ...manualOrder, nf: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Código de Rastreio do Frete</label>
                    <input
                      type="text"
                      placeholder="Ex: CRV-MT-884920 (opcional)"
                      value={manualOrder.rastreio}
                      onChange={(e) => setManualOrder({ ...manualOrder, rastreio: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <div className="flex items-center pt-5">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={manualOrder.baixar_estoque}
                        onChange={(e) => setManualOrder({ ...manualOrder, baixar_estoque: e.target.checked })}
                        className="w-4 h-4 accent-[#d4af37] rounded"
                      />
                      <span className="text-xs text-slate-800 font-bold">
                        Dar baixa automática no saldo do estoque
                      </span>
                    </label>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-slate-700 mb-1 font-bold">Observações Internas / Despacho</label>
                    <input
                      type="text"
                      value={manualOrder.observacao_nf}
                      onChange={(e) => setManualOrder({ ...manualOrder, observacao_nf: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37]"
                    />
                  </div>
                </div>
              </div>

              {/* RESUMO TOTAL E BOTÃO */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
                <div>
                  <span className="text-xs text-slate-500 block">Total Geral do Pedido:</span>
                  <div className="text-2xl font-display font-extrabold text-slate-900">
                    R$ {(
                      manualOrder.itens.reduce((acc, i) => acc + i.valor_total, 0) +
                      (Number(manualOrder.frete.valor) || 0)
                    ).toFixed(2)}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setModalManualOrderOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 shadow-lg shadow-[#d4af37]/20 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Registrar Pedido & Gerar DAV</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL NOVO USUÁRIO */}
      {modalUserOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl text-slate-900">
            <h2 className="font-display font-extrabold text-xl text-slate-900 mb-4">Novo Operador do Painel</h2>

            <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 mb-1 font-bold">Nome Completo *</label>
                <input
                  type="text"
                  required
                  value={newUser.nome}
                  onChange={(e) => setNewUser({ ...newUser, nome: e.target.value })}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-slate-700 mb-1 font-bold">E-mail *</label>
                <input
                  type="email"
                  required
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-slate-700 mb-1 font-bold">Senha *</label>
                <input
                  type="password"
                  required
                  value={newUser.senha}
                  onChange={(e) => setNewUser({ ...newUser, senha: e.target.value })}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-slate-700 mb-1 font-bold">Cargo</label>
                <select
                  value={newUser.cargo}
                  onChange={(e: any) => setNewUser({ ...newUser, cargo: e.target.value })}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                >
                  <option value="vendedor">Vendedor / Comercial (Leads e Pedidos)</option>
                  <option value="estoque">Estoque / Almoxarifado (Separação)</option>
                  <option value="admin">Administrador Geral</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalUserOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl gold-gradient text-black font-extrabold cursor-pointer hover:brightness-110 shadow-lg shadow-[#d4af37]/20"
                >
                  Criar Operador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DETALHES DO CLIENTE & HISTÓRICO DE COMPRAS */}
      {selectedCustomerForView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl text-slate-900 space-y-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-[#aa820a] flex items-center justify-center font-bold text-lg">
                  {selectedCustomerForView.tipo_pessoa === 'PJ' ? <Building2 className="w-6 h-6" /> : <UserCircle className="w-6 h-6" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display font-extrabold text-xl text-slate-900">
                      {selectedCustomerForView.razao_social || selectedCustomerForView.nome}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-[#aa820a] border border-amber-200">
                      {selectedCustomerForView.tipo_pessoa}
                    </span>
                    {selectedCustomerForView.segmento && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                        {selectedCustomerForView.segmento}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Doc: <span className="font-mono font-bold text-slate-700">{selectedCustomerForView.documento || 'Não informado'}</span>
                    {selectedCustomerForView.inscricao_estadual && ` • IE: ${selectedCustomerForView.inscricao_estadual}`}
                    {selectedCustomerForView.nome_fantasia && ` • Fantasia: ${selectedCustomerForView.nome_fantasia}`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCustomerForView(null)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* CARDS DE RESUMO FINANCEIRO DO CLIENTE */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5">
                <span className="text-[11px] font-semibold text-slate-500 block">Total de Pedidos</span>
                <b className="text-lg font-bold text-slate-900 mt-1 block">
                  {selectedCustomerOrders.length || selectedCustomerForView.total_pedidos || 0}
                </b>
              </div>
              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5">
                <span className="text-[11px] font-semibold text-slate-500 block">Total Comprado</span>
                <b className="text-lg font-bold text-[#aa820a] mt-1 block">
                  R$ {(selectedCustomerForView.total_gasto || 0).toFixed(2)}
                </b>
              </div>
              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5">
                <span className="text-[11px] font-semibold text-slate-500 block">Ticket Médio</span>
                <b className="text-lg font-bold text-slate-900 mt-1 block">
                  R$ {selectedCustomerForView.total_pedidos && selectedCustomerForView.total_pedidos > 0
                    ? ((selectedCustomerForView.total_gasto || 0) / selectedCustomerForView.total_pedidos).toFixed(2)
                    : '0.00'}
                </b>
              </div>
              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5">
                <span className="text-[11px] font-semibold text-slate-500 block">Cliente Desde</span>
                <b className="text-xs font-bold text-slate-700 mt-1.5 block">
                  {selectedCustomerForView.criado_em ? new Date(selectedCustomerForView.criado_em).toLocaleDateString('pt-BR') : 'Recente'}
                </b>
              </div>
            </div>

            {/* DADOS DE CONTATO E ENDEREÇO */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 space-y-2">
                <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#aa820a]" /> Canais de Contato
                </h4>
                <div className="space-y-1.5 text-slate-600">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-500 w-16">E-mail:</span>
                    <a href={`mailto:${selectedCustomerForView.email}`} className="text-[#aa820a] font-semibold hover:underline">
                      {selectedCustomerForView.email || 'Não informado'}
                    </a>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-500 w-16">Telefone:</span>
                    <span className="text-slate-800">{selectedCustomerForView.telefone || 'Não informado'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-500 w-16">WhatsApp:</span>
                    {selectedCustomerForView.whatsapp ? (
                      <a
                        href={`https://wa.me/55${selectedCustomerForView.whatsapp.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-600 font-bold hover:underline"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        {selectedCustomerForView.whatsapp}
                      </a>
                    ) : (
                      <span className="text-slate-400">Não informado</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 space-y-2">
                <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#aa820a]" /> Endereço de Entrega & Despacho
                </h4>
                <p className="text-slate-700 leading-relaxed">
                  {selectedCustomerForView.endereco || 'Endereço não cadastrado'}
                  {selectedCustomerForView.numero ? `, nº ${selectedCustomerForView.numero}` : ''}
                  {selectedCustomerForView.complemento ? ` (${selectedCustomerForView.complemento})` : ''}
                  <br />
                  {selectedCustomerForView.bairro ? `${selectedCustomerForView.bairro} - ` : ''}
                  {selectedCustomerForView.cidade || 'Cuiabá'}/{selectedCustomerForView.uf || 'MT'}
                  <br />
                  <span className="text-slate-500 font-mono">CEP: {selectedCustomerForView.cep || '78000-000'}</span>
                </p>
              </div>
            </div>

            {/* MÁQUINAS E FROTA ATENDIDA */}
            {selectedCustomerForView.maquinas_frota && selectedCustomerForView.maquinas_frota.length > 0 && (
              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 space-y-2 text-xs">
                <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-[#aa820a]" /> Máquinas & Equipamentos da Frota
                </h4>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedCustomerForView.maquinas_frota.map((m, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold text-[11px] shadow-sm">
                      🚜 {m}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* TABELA DE HISTÓRICO DE PEDIDOS */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-extrabold text-base text-slate-900 flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-[#aa820a]" />
                  Histórico de Pedidos & Compras
                  <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-slate-100 text-slate-600">
                    {selectedCustomerOrders.length}
                  </span>
                </h3>
              </div>

              {loadingCustomerOrders ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#aa820a]" />
                  Carregando compras do cliente...
                </div>
              ) : selectedCustomerOrders.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-500">
                  Nenhum pedido ou DAV registrado ainda para este cliente.
                </div>
              ) : (
                <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-700">
                      <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                        <tr>
                          <th className="p-3">DAV / Pedido</th>
                          <th className="p-3">Data</th>
                          <th className="p-3">Itens</th>
                          <th className="p-3">Valor Total</th>
                          <th className="p-3">Pagamento</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right">Ação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedCustomerOrders.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="p-3 font-mono font-bold text-[#aa820a]">{p.dav}</td>
                            <td className="p-3 text-slate-500">{new Date(p.criado_em).toLocaleDateString('pt-BR')}</td>
                            <td className="p-3 text-slate-600">{p.qtd_itens} item(ns)</td>
                            <td className="p-3 font-bold text-slate-900">R$ {(p.total + (p.frete?.valor || 0)).toFixed(2)}</td>
                            <td className="p-3 capitalize text-slate-600">
                              {p.pagamento?.metodo === 'pix' ? '⚡ PIX' : p.pagamento?.metodo === 'boleto' ? '📄 Boleto' : '💳 Cartão'}
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${p.status === 'entregue'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : p.status === 'em_transporte'
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : p.status === 'cancelado'
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}>
                                {p.status.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              <button
                                onClick={() => {
                                  setSelectedCustomerForView(null);
                                  setViewingOrderDetailFromAdmin(p.dav || p.id);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-[#aa820a] border border-amber-200 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors shadow-sm"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Ver Compra</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-200">
              <button
                onClick={() => {
                  const toEdit = { ...selectedCustomerForView };
                  setSelectedCustomerForView(null);
                  setEditingCustomer(toEdit);
                  setModalCustomerOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Editar Ficha Cadastral</span>
              </button>

              <button
                onClick={() => setSelectedCustomerForView(null)}
                className="px-5 py-2 rounded-xl gold-gradient text-black font-extrabold text-xs cursor-pointer hover:brightness-110 shadow-lg shadow-[#d4af37]/20"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CRIAR / EDITAR CLIENTE */}
      {modalCustomerOpen && editingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl text-slate-900 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <h2 className="font-display font-extrabold text-xl text-slate-900">
                  {editingCustomer.id ? 'Editar Dados do Cliente' : 'Cadastrar Novo Cliente'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ficha do cliente para emissão de DAV, histórico de pedidos e faturamento TudoParts.
                </p>
              </div>
              <button
                onClick={() => {
                  setModalCustomerOpen(false);
                  setEditingCustomer(null);
                }}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="space-y-4 text-xs">
              {/* SELETOR TIPO DE PESSOA */}
              <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                <span className="font-bold text-slate-700">Tipo de Inscrição:</span>
                <label className="flex items-center gap-1.5 cursor-pointer font-bold text-slate-800">
                  <input
                    type="radio"
                    name="tipo_pessoa"
                    value="PJ"
                    checked={editingCustomer.tipo_pessoa === 'PJ'}
                    onChange={() => setEditingCustomer({ ...editingCustomer, tipo_pessoa: 'PJ' })}
                    className="accent-[#d4af37]"
                  />
                  <span>Pessoa Jurídica (CNPJ - Empresa)</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer font-bold text-slate-800 ml-3">
                  <input
                    type="radio"
                    name="tipo_pessoa"
                    value="PF"
                    checked={editingCustomer.tipo_pessoa === 'PF'}
                    onChange={() => setEditingCustomer({ ...editingCustomer, tipo_pessoa: 'PF' })}
                    className="accent-[#d4af37]"
                  />
                  <span>Pessoa Física (CPF - Produtor / Operador)</span>
                </label>
              </div>

              {/* CAMPOS PRINCIPAIS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">
                    {editingCustomer.tipo_pessoa === 'PJ' ? 'Razão Social / Nome Oficial *' : 'Nome Completo *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={editingCustomer.nome}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, nome: e.target.value, razao_social: e.target.value })}
                    placeholder={editingCustomer.tipo_pessoa === 'PJ' ? 'Ex: Agropecuária Santa Helena Ltda' : 'Ex: João Carlos da Silva'}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">
                    {editingCustomer.tipo_pessoa === 'PJ' ? 'Nome Fantasia' : 'Apelido / Fazenda'}
                  </label>
                  <input
                    type="text"
                    value={editingCustomer.nome_fantasia || ''}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, nome_fantasia: e.target.value })}
                    placeholder="Ex: Fazenda Santa Helena / Oficina Central"
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">
                    {editingCustomer.tipo_pessoa === 'PJ' ? 'CNPJ *' : 'CPF *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={editingCustomer.documento}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, documento: e.target.value })}
                    placeholder={editingCustomer.tipo_pessoa === 'PJ' ? '00.000.000/0001-00' : '000.000.000-00'}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Inscrição Estadual (IE)</label>
                  <input
                    type="text"
                    value={editingCustomer.inscricao_estadual || ''}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, inscricao_estadual: e.target.value })}
                    placeholder="Ex: 13.456.789-0 ou ISENTO"
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">E-mail Principal *</label>
                  <input
                    type="email"
                    required
                    value={editingCustomer.email}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, email: e.target.value })}
                    placeholder="compras@empresa.com.br"
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Segmento de Atuação</label>
                  <select
                    value={editingCustomer.segmento || ''}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, segmento: e.target.value })}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  >
                    <option value="">Selecione o segmento...</option>
                    <option value="Agronegócio / Fazenda">Agronegócio / Fazenda</option>
                    <option value="Terraplanagem & Obras">Terraplanagem & Obras</option>
                    <option value="Construção Civil">Construção Civil</option>
                    <option value="Locação de Máquinas">Locação de Máquinas</option>
                    <option value="Mineração & Pedreira">Mineração & Pedreira</option>
                    <option value="Oficina Mecânica / Auto Peças">Oficina Mecânica / Auto Peças</option>
                    <option value="Transporte & Logística">Transporte & Logística</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Telefone Fixo / Comercial</label>
                  <input
                    type="text"
                    value={editingCustomer.telefone || ''}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, telefone: e.target.value })}
                    placeholder="(65) 3000-0000"
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">WhatsApp Comercial *</label>
                  <input
                    type="text"
                    required
                    value={editingCustomer.whatsapp || ''}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, whatsapp: e.target.value })}
                    placeholder="(65) 99999-0000"
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                </div>
              </div>

              {/* ENDEREÇO & CEP COM BUSCA AUTOMÁTICA */}
              <div className="pt-2 border-t border-slate-100 space-y-3">
                <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#aa820a]" /> Endereço de Despacho & Entrega
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">CEP</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editingCustomer.cep || ''}
                        onChange={(e) => setEditingCustomer({ ...editingCustomer, cep: e.target.value })}
                        placeholder="78000-000"
                        className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleBuscarCepCliente}
                        disabled={buscandoCepCliente}
                        className="px-3 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs whitespace-nowrap cursor-pointer transition-colors"
                      >
                        {buscandoCepCliente ? '...' : 'Buscar'}
                      </button>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 mb-1 font-bold">Logradouro / Rua / Rodovia</label>
                    <input
                      type="text"
                      value={editingCustomer.endereco || ''}
                      onChange={(e) => setEditingCustomer({ ...editingCustomer, endereco: e.target.value })}
                      placeholder="Av. Fernando Corrêa da Costa"
                      className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Número</label>
                    <input
                      type="text"
                      value={editingCustomer.numero || ''}
                      onChange={(e) => setEditingCustomer({ ...editingCustomer, numero: e.target.value })}
                      placeholder="1200 ou Km 14"
                      className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Complemento / Galpão</label>
                    <input
                      type="text"
                      value={editingCustomer.complemento || ''}
                      onChange={(e) => setEditingCustomer({ ...editingCustomer, complemento: e.target.value })}
                      placeholder="Galpão B / Sala 02"
                      className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Bairro</label>
                    <input
                      type="text"
                      value={editingCustomer.bairro || ''}
                      onChange={(e) => setEditingCustomer({ ...editingCustomer, bairro: e.target.value })}
                      placeholder="Distrito Industrial"
                      className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 mb-1 font-bold">Cidade</label>
                    <input
                      type="text"
                      value={editingCustomer.cidade || ''}
                      onChange={(e) => setEditingCustomer({ ...editingCustomer, cidade: e.target.value })}
                      placeholder="Cuiabá"
                      className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Estado (UF)</label>
                    <input
                      type="text"
                      maxLength={2}
                      value={editingCustomer.uf || ''}
                      onChange={(e) => setEditingCustomer({ ...editingCustomer, uf: e.target.value.toUpperCase() })}
                      placeholder="MT"
                      className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white font-mono uppercase"
                    />
                  </div>
                </div>
              </div>

              {/* MÁQUINAS E FROTA */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <label className="block text-slate-700 font-bold">Máquinas da Frota do Cliente</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCustomerMachineInput}
                    onChange={(e) => setNewCustomerMachineInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomerMachine();
                      }
                    }}
                    placeholder="Ex: Case 580M, Cat 320D, Komatsu D61EX..."
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomerMachine}
                    className="px-4 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold whitespace-nowrap cursor-pointer transition-colors"
                  >
                    + Adicionar
                  </button>
                </div>
                {editingCustomer.maquinas_frota && editingCustomer.maquinas_frota.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {editingCustomer.maquinas_frota.map((machine, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-[#aa820a] font-bold text-xs"
                      >
                        🚜 {machine}
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomerMachine(machine)}
                          className="hover:text-rose-600 cursor-pointer ml-1"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* OBSERVAÇÕES */}
              <div>
                <label className="block text-slate-700 mb-1 font-bold">Observações / Preferências de Despacho</label>
                <textarea
                  rows={2}
                  value={editingCustomer.observacoes || ''}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, observacoes: e.target.value })}
                  placeholder="Informações adicionais, transportadoras de preferência pelo cliente ou horários para recebimento..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white resize-none"
                />
              </div>

              {/* BOTÕES DE AÇÃO */}
              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setModalCustomerOpen(false);
                    setEditingCustomer(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl gold-gradient text-black font-extrabold cursor-pointer hover:brightness-110 shadow-lg shadow-[#d4af37]/20"
                >
                  {editingCustomer.id ? 'Salvar Alterações' : 'Cadastrar Cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

