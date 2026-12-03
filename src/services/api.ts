import {
  Product,
  Lead,
  Order,
  AppConfig,
  CategoryGroup,
  MachineManufacturer,
  FreightOption,
  User,
  Customer
} from '../types';

const BASE_URL = '/api/v1';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    cache: 'no-store',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.erro || data.mensagem || `Erro de comunicação: HTTP ${res.status}`);
  }
  return data;
}

export const api = {
  // Configurações & Stats
  getConfig: () => request<{ ok: boolean; config: AppConfig }>('/config'),
  updateConfig: (config: Partial<AppConfig>) =>
    request<{ ok: boolean; config: AppConfig; mensagem: string }>('/config', {
      method: 'POST',
      body: JSON.stringify(config),
    }),
  getStats: () => request<{ ok: boolean; stats: any }>('/stats'),
  testFreightApi: (data?: {
    provedor?: string;
    token_api?: string;
    cep_origem?: string;
    dominio?: string;
    login?: string;
    senha?: string;
    cnpj_pagador?: string;
    cep_destino?: string;
  }) =>
    request<{ ok: boolean; mensagem: string; erro?: string; cotacao?: any; detalhes?: any }>('/config/testar-frete', {
      method: 'POST',
      body: JSON.stringify(data || {}),
    }),
  cotarFrete: (data: {
    cep_destino: string;
    valor_total: number;
    peso?: number;
    quantidade?: number;
    volume?: number;
    cnpj_destinatario?: string;
  }) =>
    request<{
      ok: boolean;
      transportadora: string;
      valor: number;
      prazo_dias: number;
      dias_uteis?: number;
      data_previsao?: string;
      alerta?: string | null;
      erro?: string;
      detalhes?: any;
    }>('/frete/cotar', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  testPaymentApi: (data: { provedor: string; public_key: string; access_token: string }) =>
    request<{ ok: boolean; mensagem: string }>('/config/testar-pagamento', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  testOniPlusApi: (data: {
    endpoint: string;
    ambiente?: 'web' | 'yoda';
    auth_mode?: 'codigo' | 'credenciais';
    api_key?: string;
    conta?: string;
    chave_acesso?: string;
    filial_id?: string;
  }) =>
    request<{ ok: boolean; mensagem: string; detalhes?: any; erro?: string }>('/uniplus/testar', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  syncOniPlus: (data?: {
    endpoint?: string;
    ambiente?: 'web' | 'yoda';
    auth_mode?: 'codigo' | 'credenciais';
    api_key?: string;
    conta?: string;
    chave_acesso?: string;
    filial_id?: string;
    sincronizar_estoque?: boolean;
    sincronizar_precos?: boolean;
    importar_novos_produtos?: boolean;
    offset?: number;
    max_pages?: number;
  }) =>
    request<{
      ok: boolean;
      mensagem: string;
      total_lidos?: number;
      total_atualizados: number;
      novos?: number;
      atualizados?: number;
      removidos?: number;
      saldos_lidos?: number;
      has_more?: boolean;
      next_offset?: number;
      ultima_sincronizacao: string;
      erro?: string;
    }>('/uniplus/sincronizar', {
      method: 'POST',
      body: JSON.stringify(data || {}),
    }),
  getOniPlusStatus: () =>
    request<{ ok: boolean; uniplus?: any; oniplus: any }>('/uniplus/status'),
  validarEstoqueUniplus: (itens: Array<{ codigo: string; nome?: string; quantidade: number }>) =>
    request<{
      ok: boolean;
      validado_ao_vivo: boolean;
      erro?: string;
      indisponiveis: Array<{ codigo: string; nome: string; solicitado: number; disponivel: number }>;
      saldos: Record<string, number>;
    }>('/uniplus/validar-estoque', {
      method: 'POST',
      body: JSON.stringify({ itens }),
    }),

  // Produtos
  getProducts: (params: {
    q?: string;
    grupo?: string;
    fabricante?: string;
    modelo?: string;
    ordenar?: string;
    limit?: number;
    offset?: number;
  } = {}) => {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.grupo) query.set('grupo', params.grupo);
    if (params.fabricante) query.set('fabricante', params.fabricante);
    if (params.modelo) query.set('modelo', params.modelo);
    if (params.ordenar) query.set('ordenar', params.ordenar);
    if (params.limit) query.set('limit', String(params.limit));
    if (params.offset) query.set('offset', String(params.offset));
    return request<{ ok: boolean; total: number; produtos: Product[]; pauta?: string }>(`/produtos?${query.toString()}`);
  },
  getProductByCode: (code: string) =>
    request<{ ok: boolean; produto: Product }>(`/produtos/${encodeURIComponent(code)}`),
  createProduct: (product: Partial<Product>) =>
    request<{ ok: boolean; produto: Product; mensagem: string }>('/produtos', {
      method: 'POST',
      body: JSON.stringify(product),
    }),
  updateProduct: (id: string, product: Partial<Product>) =>
    request<{ ok: boolean; produto: Product; mensagem: string }>(`/produtos/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(product),
    }),
  deleteProduct: (id: string) =>
    request<{ ok: boolean; mensagem: string }>(`/produtos/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Grupos e Máquinas
  getCategoryGroups: () => request<{ ok: boolean; grupos: CategoryGroup[] }>('/grupos'),
  getGroups: () => request<{ ok: boolean; grupos: CategoryGroup[] }>('/grupos'),
  getMachines: () => request<{ ok: boolean; fabricantes: MachineManufacturer[] }>('/maquinas'),

  // Leads
  createLead: (lead: { nome: string; email: string; telefone: string; produto_nome?: string; produto_id?: string }) =>
    request<{ ok: boolean; lead: Lead; mensagem: string }>('/leads', {
      method: 'POST',
      body: JSON.stringify(lead),
    }),
  getLeads: (params: { status?: string; q?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.status) query.set('status', params.status);
    if (params.q) query.set('q', params.q);
    return request<{ ok: boolean; leads: Lead[] }>(`/leads?${query.toString()}`);
  },
  updateLead: (id: string, data: { status?: string; notas?: string }) =>
    request<{ ok: boolean; lead: Lead }>(`/leads/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteLead: (id: string) =>
    request<{ ok: boolean; mensagem: string }>(`/leads/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Cotação de Frete e Pedidos
  quoteFreight: (destino: any, itens: { codigo: string; quantidade: number }[]) =>
    request<{ ok: boolean; destino: any; opcoes: FreightOption[] }>('/cotar-frete', {
      method: 'POST',
      body: JSON.stringify({ destino, itens }),
    }),
  createOrder: (payload: {
    itens: { codigo: string; quantidade: number }[];
    frete: any;
    observacao_nf?: string;
    cliente?: any;
  }) =>
    request<{ ok: boolean; dav: string; pedido_id: string; vendedor?: string; mensagem: string }>('/pedido', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getOrders: () => request<{ ok: boolean; pedidos: Order[] }>('/pedidos-portal'),
  getOrder: (idOrDav: string) => request<{ ok: boolean; pedido: Order }>(`/pedidos/${encodeURIComponent(idOrDav)}`),
  updateOrderStatus: (id: string, payload: { status: string; motivo_cancelamento?: string; nf_numero?: string; rastreio_codigo?: string }) =>
    request<{ ok: boolean; pedido: Order; mensagem: string }>(`/pedidos/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Clientes do E-commerce
  getCustomers: (params?: { q?: string }) => {
    const qs = params?.q ? `?q=${encodeURIComponent(params.q)}` : '';
    return request<{ ok: boolean; total: number; clientes: Customer[] }>(`/clientes${qs}`);
  },
  getCustomer: (id: string) =>
    request<{ ok: boolean; cliente: Customer; pedidos: Order[] }>(`/clientes/${encodeURIComponent(id)}`),
  createCustomer: (customer: Partial<Customer>) =>
    request<{ ok: boolean; cliente: Customer; mensagem: string }>('/clientes', {
      method: 'POST',
      body: JSON.stringify(customer),
    }),
  updateCustomer: (id: string, customer: Partial<Customer>) =>
    request<{ ok: boolean; cliente: Customer; mensagem: string }>(`/clientes/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(customer),
    }),
  deleteCustomer: (id: string) =>
    request<{ ok: boolean; mensagem: string }>(`/clientes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Usuários
  getUsers: () => request<{ ok: boolean; usuarios: User[] }>('/usuarios'),
  getUser: (id: string) => request<{ ok: boolean; usuario: User }>(`/usuarios/${encodeURIComponent(id)}`),
  createUser: (user: Partial<User> & { senha: string }) =>
    request<{ ok: boolean; usuario: User; mensagem: string }>('/usuarios', {
      method: 'POST',
      body: JSON.stringify(user),
    }),
  updateUser: (id: string, payload: Partial<User> & { senha?: string }) =>
    request<{ ok: boolean; usuario: User; mensagem: string }>(`/usuarios/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteUser: (id: string) =>
    request<{ ok: boolean; mensagem: string }>(`/usuarios/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Upload de Imagem de Peça
  uploadImage: async (file: File) => {
    const formData = new FormData();
    formData.append('foto', file);
    const res = await fetch(`${BASE_URL}/upload`, {
      method: 'POST',
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      throw new Error(data.erro || `Erro no envio da imagem: HTTP ${res.status}`);
    }
    return data as { ok: boolean; url: string; arquivo: string; mensagem: string };
  },

  // Pedido Manual / Combinado com Cliente
  createManualOrder: (payload: any) =>
    request<{ ok: boolean; dav: string; pedido: Order; mensagem: string }>('/pedidos-manual', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Notificações
  getNotifications: () => request<{ ok: boolean; notificacoes: any[]; nao_lidas: number }>('/notificacoes'),
  markNotificationsAsRead: () => request<{ ok: boolean }>('/notificacoes/lidas', { method: 'POST' }),

  // Autenticação Admin & Operadores
  loginAdmin: (email: string, senha: string) =>
    request<{ ok: boolean; token: string; usuario: User }>('/login', {
      method: 'POST',
      body: JSON.stringify({ email, senha }),
    }),

  // Autenticação de Clientes no E-commerce
  loginCustomer: (identificador: string, senha: string) =>
    request<{ ok: boolean; token: string; cliente: Customer; mensagem?: string }>('/cliente/login', {
      method: 'POST',
      body: JSON.stringify({ identificador, senha }),
    }),

  registerCustomer: (dados: any) =>
    request<{ ok: boolean; token: string; cliente: Customer; mensagem: string }>('/cliente/registro', {
      method: 'POST',
      body: JSON.stringify(dados),
    }),
};

