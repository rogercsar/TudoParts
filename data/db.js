const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'db.json');

// Estrutura padrão inicial com dados ricos de peças e maquinário
const INITIAL_DATA = {
  config: {
    nome_loja: "TudoParts - Peças & Componentes Industriais",
    razao_social: "TudoParts Distribuidora de Componentes Pesados Ltda",
    cnpj: "45.890.123/0001-90",
    bloquear_preco_sem_lead: true, // Exige nome, e-mail e telefone para desbloquear tabela de preços
    whatsapp_comercial: "5547992060000",
    email_contato: "contato@tudoparts.com.br",
    telefone_fixo: "(47) 3333-8000",
    endereco_retirada: "Rodovia BR-470, KM 68 - Galpão 04, Indaial - SC, CEP 89080-000",
    cep_origem: "89080-000",
    
    // Configurações de Integração de Frete (Melhor Envio, Frenet, Braspress, etc.)
    frete: {
      provedor: "melhorenvio", // 'melhorenvio', 'frenet', 'braspress', 'correios'
      ambiente: "sandbox", // 'producao' ou 'sandbox'
      token_api: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.tudoparts_token_exemplo",
      cep_origem: "89080-000",
      prazo_adicional_dias: 1,
      margem_adicional_pct: 0,
      modalidades: {
        braspress: true,
        jadlog: true,
        azul_cargo: true,
        retirada_balcao: true
      }
    },
    
    // Configurações de Gateway de Pagamento (Mercado Pago, Asaas, PIX Direto)
    pagamento: {
      provedor: "mercadopago", // 'mercadopago', 'asaas', 'pagarme', 'pix_direto'
      ambiente: "sandbox", // 'producao' ou 'sandbox'
      public_key: "APP_USR-789012-345678-tudoparts_pk_exemplo",
      access_token: "APP_USR-789012-345678-tudoparts_secret_exemplo",
      chave_pix: "financeiro@tudoparts.com.br",
      tipo_chave_pix: "email",
      desconto_pix_pct: 5,
      dias_vencimento_boleto: 3,
      parcelas_sem_juros: 6,
      parcelas_maximas: 12
    }
  },
  usuarios: [
    {
      id: "usr_admin",
      nome: "Administrador Geral",
      email: "admin@tudoparts.com.br",
      senha: "admin", // Simples para acesso inicial
      cargo: "admin",
      ativo: true,
      criado_em: "2026-11-01T10:00:00Z"
    },
    {
      id: "usr_comercial",
      nome: "Roberto Consultor de Vendas",
      email: "vendas@tudoparts.com.br",
      senha: "123",
      cargo: "vendedor",
      ativo: true,
      criado_em: "2026-11-05T14:30:00Z"
    },
    {
      id: "usr_estoque",
      nome: "Marcos Almoxarifado",
      email: "estoque@tudoparts.com.br",
      senha: "123",
      cargo: "estoque",
      ativo: true,
      criado_em: "2026-11-06T09:15:00Z"
    }
  ],
  leads: [
    {
      id: "lead_101",
      nome: "Carlos Eduardo Silveira",
      email: "carlos.silveira@terralog.com.br",
      telefone: "(47) 99822-4411",
      origem_produto: "PASTILHA DE FREIO CARREGADEIRA ZL20",
      status: "Novo", // 'Novo', 'Em Contato', 'Proposta Enviada', 'Convertido', 'Perdido'
      notas: "Interessado em cotação de 40 unidades para frota SDLG",
      criado_em: "2026-11-15T14:22:10Z"
    },
    {
      id: "lead_102",
      nome: "Marina Alcantara",
      email: "compras@mineracaovaledoaco.com.br",
      telefone: "(31) 98711-2099",
      origem_produto: "FILTRO COMBUSTIVEL PRIMARIO MOTOR WEICHAI",
      status: "Em Contato",
      notas: "Enviado catálogo completo via WhatsApp",
      criado_em: "2026-11-16T08:45:00Z"
    },
    {
      id: "lead_103",
      nome: "José Fernando Ramos",
      email: "jf.ramos@terraplenagemjf.com",
      telefone: "(19) 99344-8822",
      origem_produto: "KIT VEDACAO PINCA FREIO",
      status: "Convertido",
      notas: "Fechou pedido nº 45091",
      criado_em: "2026-11-14T11:05:30Z"
    }
  ],
  produtos: [
    {
      id: "1481",
      codigo: "1481",
      part_number: "4120001739051",
      nome: "PISTÃO PINÇA DE FREIO CARREGADEIRA SDLG 936/938",
      grupo: "SISTEMA HIDRAULICO",
      preco: 26.89,
      estoque: 528,
      fotos: [
        "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=700&q=80",
        "https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=700&q=80"
      ],
      altura_cm: 6.5,
      largura_cm: 6.5,
      comprimento_cm: 7.2,
      peso_kg: 0.85,
      ean: "7898512340012",
      maquinas: ["SDLG LG936L", "SDLG LG938L", "VOLVO L60F"],
      fabricante: "SDLG",
      observacao_catalogo: "Fabricado em liga de aço cromado de alta resistência à pressão hidráulica. Acompanha anel O-ring de vedação em fluorocarbono.",
      ativo: true,
      mais_vendido: true
    },
    {
      id: "1074",
      codigo: "1074",
      part_number: "92X103",
      nome: "PASTILHA DE FREIO - EIXO ZL20 CARREGADEIRAS",
      grupo: "CHASSI",
      preco: 21.35,
      estoque: 880,
      fotos: [
        "https://images.unsplash.com/photo-1600790142055-619df03207e6?auto=format&fit=crop&w=700&q=80"
      ],
      altura_cm: 4.0,
      largura_cm: 10.5,
      comprimento_cm: 14.0,
      peso_kg: 1.20,
      ean: "7898512340029",
      maquinas: ["ZL20", "BRT15", "XCMG LW300KN"],
      fabricante: "XCMG",
      observacao_catalogo: "Composição semimetálica premium com coeficiente de atrito GG para frenagens pesadas contínuas sem vitrificação.",
      ativo: true,
      mais_vendido: true
    },
    {
      id: "1057",
      codigo: "1057",
      part_number: "UC-206C",
      nome: "FILTRO COMBUSTÍVEL PRIMÁRIO MOTOR WEICHAI DEUTZ",
      grupo: "FILTRO DE OLEO",
      preco: 52.81,
      estoque: 810,
      fotos: [
        "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=700&q=80"
      ],
      altura_cm: 22.0,
      largura_cm: 11.0,
      comprimento_cm: 11.0,
      peso_kg: 0.92,
      ean: "7898512340036",
      maquinas: ["SDLG LG936L", "XCMG ZL50G", "LONKING CDM833"],
      fabricante: "WEICHAI",
      observacao_catalogo: "Elemento de celulose sintética de alta eficiência separadora de água com dreno inferior em latão.",
      ativo: true,
      mais_vendido: true
    },
    {
      id: "2097",
      codigo: "2097",
      part_number: "612600111743",
      nome: "FILTRO AR EXTERNO/INTERNO MOTOR WEICHAI WD10",
      grupo: "FILTRO DE AR",
      preco: 159.00,
      estoque: 834,
      fotos: [
        "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=700&q=80"
      ],
      altura_cm: 48.0,
      largura_cm: 28.0,
      comprimento_cm: 28.0,
      peso_kg: 4.10,
      ean: "7898512340043",
      maquinas: ["XCMG LW500FN", "SDLG LG958L", "SHANTUI SL50W"],
      fabricante: "WEICHAI",
      observacao_catalogo: "Conjunto duplo com elemento primário em papel microporoso tratado e elemento secundário de segurança em poliéster trançado.",
      ativo: true,
      mais_vendido: true
    },
    {
      id: "2377",
      codigo: "2377",
      part_number: "4120001739003",
      nome: "KIT VEDAÇÃO PARA PINÇA DE FREIO SDLG 936/938 COM TRAVA",
      grupo: "SISTEMA HIDRAULICO",
      preco: 39.90,
      estoque: 145,
      fotos: [
        "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=700&q=80"
      ],
      altura_cm: 3.0,
      largura_cm: 12.0,
      comprimento_cm: 12.0,
      peso_kg: 0.18,
      ean: "7898512340050",
      maquinas: ["SDLG LG936L", "SDLG LG938L"],
      fabricante: "SDLG",
      observacao_catalogo: "Kit completo contendo retentor antipoeira, anel retangular de pressão hidráulica e travas elásticas em aço mola.",
      ativo: true,
      mais_vendido: true
    },
    {
      id: "1283",
      codigo: "1283",
      part_number: "01012006",
      nome: "ROLETE DO PINO ENGRENAGEM PLANETÁRIA CUBO BRT",
      grupo: "TRANSMISSAO / CONVERSOR",
      preco: 2.27,
      estoque: 1019,
      fotos: [
        "https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=700&q=80"
      ],
      altura_cm: 1.2,
      largura_cm: 1.2,
      comprimento_cm: 3.5,
      peso_kg: 0.05,
      ean: "7898512340067",
      maquinas: ["ZL20", "BRT15", "BRT20"],
      fabricante: "BRT",
      observacao_catalogo: "Roletes temperados por indução e retificados com precisão micrométrica para redução máxima de atrito nos satélites.",
      ativo: true,
      mais_vendido: true
    },
    {
      id: "1474",
      codigo: "1474",
      part_number: "4110000375003",
      nome: "PASTILHA DE FREIO CARREGADEIRAS COMPACTAS ATÉ 2T",
      grupo: "CHASSI",
      preco: 23.90,
      estoque: 499,
      fotos: [
        "https://images.unsplash.com/photo-1600790142055-619df03207e6?auto=format&fit=crop&w=700&q=80"
      ],
      altura_cm: 3.5,
      largura_cm: 9.0,
      comprimento_cm: 12.0,
      peso_kg: 0.85,
      ean: "7898512340074",
      maquinas: ["ZL15", "ZL18", "CDM816"],
      fabricante: "LONKING",
      observacao_catalogo: "Conjunto para mini pás carregadeiras e equipamentos de terraplenagem leve.",
      ativo: true,
      mais_vendido: false
    },
    {
      id: "2024",
      codigo: "2024",
      part_number: "2024-BRT",
      nome: "PISTÃO PINÇA DE FREIO EIXO ZL20 CARREGADEIRA BRT15/20",
      grupo: "SISTEMA HIDRAULICO",
      preco: 25.00,
      estoque: 926,
      fotos: [
        "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=700&q=80"
      ],
      altura_cm: 5.5,
      largura_cm: 5.5,
      comprimento_cm: 6.8,
      peso_kg: 0.70,
      ean: "7898512340081",
      maquinas: ["BRT15", "BRT20", "ZL20"],
      fabricante: "BRT",
      observacao_catalogo: "Pistão calibrado para montagem direta nas pinças modelo padrão ZL20.",
      ativo: true,
      mais_vendido: true
    },
    {
      id: "3105",
      codigo: "3105",
      part_number: "24010003105",
      nome: "BOMBA HIDRÁULICA PRINCIPAL DE ENGRENAGEM CBGJ2063",
      grupo: "SISTEMA HIDRAULICO",
      preco: 1480.00,
      estoque: 42,
      fotos: [
        "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=700&q=80"
      ],
      altura_cm: 26.0,
      largura_cm: 22.0,
      comprimento_cm: 32.0,
      peso_kg: 18.5,
      ean: "7898512340098",
      maquinas: ["SDLG LG936L", "XCMG ZL50G", "LIUGONG CLG835"],
      fabricante: "HEFEI",
      observacao_catalogo: "Bomba hidráulica de alta vazão (63 mL/r) com corpo reforçado em ferro fundido nodular.",
      ativo: true,
      mais_vendido: true
    },
    {
      id: "4012",
      codigo: "4012",
      part_number: "612600061234",
      nome: "MOTOR DE PARTIDA 24V 7.5KW MOTOR WEICHAI DEUTZ",
      grupo: "SISTEMA ELETRICO",
      preco: 940.00,
      estoque: 68,
      fotos: [
        "https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=700&q=80"
      ],
      altura_cm: 20.0,
      largura_cm: 20.0,
      comprimento_cm: 38.0,
      peso_kg: 12.8,
      ean: "7898512340104",
      maquinas: ["SDLG LG936L", "SDLG LG958L", "XCMG LW300KN"],
      fabricante: "WEICHAI",
      observacao_catalogo: "Motor de arranque reforçado para regimes severos com 11 dentes no pinhão.",
      ativo: true,
      mais_vendido: false
    },
    {
      id: "5019",
      codigo: "5019",
      part_number: "13023364",
      nome: "BOMBA D'ÁGUA MOTOR DEUTZ WP6G125E22",
      grupo: "SISTEMA DE ARREFECIMENTO",
      preco: 389.00,
      estoque: 54,
      fotos: [
        "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=700&q=80"
      ],
      altura_cm: 18.0,
      largura_cm: 18.0,
      comprimento_cm: 24.0,
      peso_kg: 5.60,
      ean: "7898512340111",
      maquinas: ["SDLG LG936L", "LIUGONG CLG835", "LONKING CDM833"],
      fabricante: "DEUTZ",
      observacao_catalogo: "Rotor de alta turbulência com selo mecânico cerâmico de vida útil prolongada.",
      ativo: true,
      mais_vendido: false
    },
    {
      id: "6022",
      codigo: "6022",
      part_number: "4110000081",
      nome: "CONVERSOR DE TORQUE YJ315 COMPLETO",
      grupo: "TRANSMISSAO / CONVERSOR",
      preco: 3690.00,
      estoque: 12,
      fotos: [
        "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=700&q=80"
      ],
      altura_cm: 45.0,
      largura_cm: 45.0,
      comprimento_cm: 48.0,
      peso_kg: 62.0,
      ean: "7898512340128",
      maquinas: ["SDLG LG936L", "SDLG LG938L", "XCMG ZL30G"],
      fabricante: "SDLG",
      observacao_catalogo: "Conversor hidrodinâmico de torque de estágio único com triplo rotor balanceado dinamicamente.",
      ativo: true,
      mais_vendido: false
    }
  ],
  pedidos: [
    {
      id: "9041",
      dav: "DAV-9041",
      criado_em: "2026-11-16T09:12:00Z",
      status: "em_separacao", // feito, confirmado, em_separacao, separado, faturado, em_transporte, entregue, cancelado
      status_rotulo: "Em Separação",
      vendedor: "Roberto Consultor",
      cliente: {
        nome: "Construtora Horizonte do Sul Ltda",
        cnpj: "18.334.901/0001-44",
        email: "suprimentos@horizontesul.com.br"
      },
      frete: {
        tipo: "CIF",
        transportadora: "Braspress Express",
        valor: 142.50,
        prazo_dias: 3
      },
      entrega: {
        nome: "Construtora Horizonte do Sul",
        cnpj: "18.334.901/0001-44",
        endereco: "Av. das Indústrias, 1400",
        cidade: "Joinville",
        uf: "SC",
        cep: "89219-600",
        contato: "Eng. Paulo Viana",
        telefone: "(47) 99123-8899"
      },
      itens: [
        {
          codigo: "1481",
          nome: "PISTÃO PINÇA DE FREIO CARREGADEIRA SDLG 936/938",
          quantidade: 10,
          valor_unitario: 26.89,
          valor_total: 268.90,
          imagem_url: "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=200&q=80"
        },
        {
          codigo: "2377",
          nome: "KIT VEDAÇÃO PARA PINÇA DE FREIO SDLG 936/938 COM TRAVA",
          quantidade: 5,
          valor_unitario: 39.90,
          valor_total: 199.50,
          imagem_url: "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=200&q=80"
        }
      ],
      total: 468.40,
      qtd_itens: 15,
      observacao_nf: "Ordem de Compra OC-2026-9901. Entregar na portaria 2.",
      nf: null,
      rastreio: null,
      cancelamento: null,
      etapas: [
        { rotulo: "Feito", atingida: true, em: "2026-11-16T09:12:00Z", status: "feito" },
        { rotulo: "Confirmado", atingida: true, em: "2026-11-16T09:20:00Z", status: "confirmado" },
        { rotulo: "Em separação", atingida: true, em: "2026-11-16T09:35:00Z", status: "em_separacao" },
        { rotulo: "Separado", atingida: false, em: null, status: "separado" },
        { rotulo: "Faturado", atingida: false, em: null, status: "faturado" },
        { rotulo: "Em transporte", atingida: false, em: null, status: "em_transporte" },
        { rotulo: "Entregue", atingida: false, em: null, status: "entregue" }
      ]
    },
    {
      id: "9038",
      dav: "DAV-9038",
      criado_em: "2026-11-14T15:20:00Z",
      status: "faturado",
      status_rotulo: "Faturado",
      vendedor: "Roberto Consultor",
      cliente: {
        nome: "Terraplanagem Vale do Itajaí",
        cnpj: "09.112.445/0001-88",
        email: "compras@terravale.com.br"
      },
      frete: {
        tipo: "RETIRA",
        transportadora: "Retira pelo Próprio Cliente",
        valor: 0.00,
        prazo_dias: 0
      },
      entrega: {
        nome: "Terraplanagem Vale do Itajaí",
        cnpj: "09.112.445/0001-88",
        endereco: "Retirada Balcão TudoParts Indaial",
        cidade: "Indaial",
        uf: "SC",
        cep: "89080-000",
        contato: "Motorista Valdir",
        telefone: "(47) 98844-3322"
      },
      itens: [
        {
          codigo: "2097",
          nome: "FILTRO AR EXTERNO/INTERNO MOTOR WEICHAI WD10",
          quantidade: 4,
          valor_unitario: 159.00,
          valor_total: 636.00,
          imagem_url: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=200&q=80"
        }
      ],
      total: 636.00,
      qtd_itens: 4,
      observacao_nf: "Retirada autorizada para placa MKL-4490.",
      nf: {
        id: "nf_8849",
        numero: "8849",
        serie: "1",
        emissao: "2026-11-15",
        chave: "42261109112445000188550010000088491004598124",
        tem_xml: true
      },
      rastreio: null,
      cancelamento: null,
      etapas: [
        { rotulo: "Feito", atingida: true, em: "2026-11-14T15:20:00Z", status: "feito" },
        { rotulo: "Confirmado", atingida: true, em: "2026-11-14T15:35:00Z", status: "confirmado" },
        { rotulo: "Em separação", atingida: true, em: "2026-11-14T16:00:00Z", status: "em_separacao" },
        { rotulo: "Separado", atingida: true, em: "2026-11-14T17:10:00Z", status: "separado" },
        { rotulo: "Faturado", atingida: true, em: "2026-11-15T08:30:00Z", status: "faturado" },
        { rotulo: "Em transporte", atingida: false, em: null, status: "em_transporte" },
        { rotulo: "Entregue", atingida: false, em: null, status: "entregue" }
      ]
    }
  ],
  notificacoes: [
    {
      id: "notif_1",
      titulo: "Pedido DAV-9041 em separação",
      mensagem: "Os itens do seu pedido foram encaminhados para a bancada de separação no almoxarifado.",
      criado_em: "2026-11-16T09:35:00Z",
      lida_em: null
    },
    {
      id: "notif_2",
      titulo: "Nota Fiscal NF-8849 emitida",
      mensagem: "A nota fiscal do pedido DAV-9038 foi emitida com sucesso. DANFE e XML já disponíveis.",
      criado_em: "2026-11-15T08:31:00Z",
      lida_em: "2026-11-15T09:00:00Z"
    }
  ]
};

// Carrega os dados do db.json em memória para compatibilidade com empacotadores serverless (esbuild)
let embeddedDb = null;
try {
  embeddedDb = require('./db.json');
} catch (_) {
  embeddedDb = JSON.parse(JSON.stringify(INITIAL_DATA));
}

function readDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      return JSON.parse(raw);
    }
  } catch (err) {
    // Em ambientes serverless (Netlify/Lambda), o filesystem pode ser somente leitura ou DB_PATH inexistente
  }
  return JSON.parse(JSON.stringify(embeddedDb || INITIAL_DATA));
}

function writeDb(data) {
  embeddedDb = data;
  try {
    const tmpPath = DB_PATH + '.tmp';
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, DB_PATH);
  } catch (err) {
    // Ignora erro de escrita em ambientes de filesystem somente leitura (serverless)
  }
}

module.exports = {
  readDb,
  writeDb
};

