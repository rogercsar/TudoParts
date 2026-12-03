export interface Product {
  id: string;
  codigo: string;
  part_number?: string;
  nome: string;
  grupo: string;
  unidade_medida?: string;
  preco: number;
  estoque: number;
  fotos?: string[];
  imagem_url?: string;
  altura_cm?: number;
  largura_cm?: number;
  comprimento_cm?: number;
  peso_kg?: number;
  ean?: string;
  maquinas?: string[];
  fabricante?: string;
  observacao_catalogo?: string;
  tags?: string[];
  ativo?: boolean;
  mais_vendido?: boolean;
}

export interface Lead {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  origem_produto?: string;
  status: 'Novo' | 'Em Contato' | 'Proposta Enviada' | 'Convertido' | 'Perdido';
  notas?: string;
  criado_em: string;
}

export interface Customer {
  id: string;
  tipo_pessoa: 'PF' | 'PJ';
  nome: string;
  razao_social?: string;
  nome_fantasia?: string;
  documento: string; // CPF ou CNPJ
  inscricao_estadual?: string;
  email: string;
  telefone: string;
  whatsapp?: string;
  cep?: string;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
  segmento?: string;
  maquinas_frota?: string[];
  observacoes?: string;
  total_pedidos?: number;
  total_gasto?: number;
  ultimo_pedido_em?: string;
  ativo?: boolean;
  criado_em: string;
  atualizado_em?: string;
}

export interface OrderItem {
  codigo: string;
  nome: string;
  quantidade: number;
  valor_unitario: number;
  valor_total: number;
  imagem_url?: string;
}

export interface OrderStep {
  rotulo: string;
  atingida: boolean;
  em: string | null;
  status: string;
  detalhe?: string;
}

export interface FreightOption {
  id: number;
  nome: string;
  valor: number;
  prazo_dias: number;
}

export interface DeliveryAddress {
  nome: string;
  cnpj?: string;
  ie?: string;
  email?: string;
  cep: string;
  endereco: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade: string;
  uf: string;
  telefone: string;
  contato: string;
}

export interface Order {
  id: string;
  dav: string;
  origem_canal?: string;
  criado_em: string;
  status: 'feito' | 'confirmado' | 'em_separacao' | 'separado' | 'faturado' | 'em_transporte' | 'entregue' | 'cancelado';
  status_rotulo: string;
  vendedor?: string;
  cliente: {
    nome: string;
    cnpj?: string;
    email?: string;
    telefone?: string;
    endereco?: string;
    cidade?: string;
    uf?: string;
  };
  frete: {
    tipo: 'CARVALIMA' | 'CIF' | 'RETIRA' | 'COMBINAR' | 'FOB';
    transportadora?: string;
    valor: number;
    prazo_dias?: number;
    destino?: DeliveryAddress;
  };
  entrega?: DeliveryAddress;
  pagamento?: {
    metodo?: string;
    parcelas?: number;
    comprovante?: string;
    status?: string;
    detalhes?: string;
    [key: string]: any;
  };
  itens: OrderItem[];
  total: number;
  qtd_itens: number;
  observacao_nf?: string;
  nf?: {
    id: string;
    numero: string;
    serie: string;
    emissao: string;
    chave: string;
    tem_xml?: boolean;
  } | null;
  rastreio?: {
    transportadora: string;
    cte: string;
    public_token: string;
  } | null;
  cancelamento?: {
    em: string;
    motivo: string;
  } | null;
  etapas: OrderStep[];
}

export interface User {
  id: string;
  nome: string;
  email: string;
  cargo: 'admin' | 'vendedor' | 'estoque';
  ativo: boolean;
  criado_em: string;
  avatar_url?: string;
  telefone?: string;
  cpf?: string;
  departamento?: string;
  cep?: string;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
  bio?: string;
  notificacoes_email?: boolean;
  notificacoes_pedidos?: boolean;
  notificacoes_leads?: boolean;
}

export interface FreightApiConfig {
  provedor: 'melhorenvio' | 'frenet' | 'braspress' | 'correios' | 'carvalima' | 'combinar_frete';
  ambiente: 'sandbox' | 'producao';
  token_api: string;
  cep_origem: string;
  prazo_adicional_dias: number;
  margem_adicional_pct: number;
  carvalima_dominio?: string;
  carvalima_login?: string;
  carvalima_senha?: string;
  carvalima_cnpj_pagador?: string;
  modalidades: {
    carvalima: boolean;
    combinar_frete: boolean;
    braspress: boolean;
    jadlog: boolean;
    azul_cargo: boolean;
    retirada_balcao: boolean;
  };
}

export interface OniPlusConfig {
  ativo: boolean;
  ambiente?: 'web' | 'yoda';
  endpoint: string;
  auth_mode?: 'codigo' | 'credenciais';
  api_key: string;
  conta?: string;
  chave_acesso?: string;
  filial_id: string;
  sincronizar_estoque: boolean;
  sincronizar_precos: boolean;
  importar_novos_produtos?: boolean;
  enviar_pedidos_auto: boolean;
  ultima_sincronizacao?: string;
  total_sincronizados?: number;
  agente_origem?: string;
}

export interface PaymentApiConfig {
  provedor: 'mercadopago' | 'asaas' | 'pagarme' | 'pix_direto';
  ambiente: 'sandbox' | 'producao';
  public_key: string;
  access_token: string;
  chave_pix: string;
  tipo_chave_pix: 'email' | 'cnpj' | 'telefone' | 'aleatoria';
  desconto_pix_pct: number;
  dias_vencimento_boleto: number;
  parcelas_sem_juros: number;
  parcelas_maximas: number;
}

export interface AppConfig {
  nome_loja: string;
  razao_social: string;
  cnpj: string;
  inscricao_estadual?: string;
  bloquear_preco_sem_lead: boolean;
  whatsapp_comercial: string;
  email_contato: string;
  email_fiscal?: string;
  telefone_fixo: string;
  endereco_retirada: string;
  cep_origem: string;
  frete: FreightApiConfig;
  pagamento: PaymentApiConfig;
  oniplus?: OniPlusConfig;
  tags_disponiveis?: string[];
}

export interface CategoryGroup {
  grupo: string;
  com_saldo: number;
}

export interface MachineModel {
  modelo: string;
  qtd: number;
}

export interface MachineManufacturer {
  fabricante: string;
  modelos: MachineModel[];
}

export interface CartItem {
  codigo: string;
  nome: string;
  preco: number;
  imagem: string;
  estoque: number;
  qtd: number;
}

