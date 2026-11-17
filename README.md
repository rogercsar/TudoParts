# TudoParts · E-commerce & Distribuidora de Peças Pesadas

Sistema completo de e-commerce e painel administrativo para distribuidora de peças de linha pesada (carregadeiras, tratores, escavadeiras, motoniveladoras e motores a diesel).

Construído com **React 19**, **TypeScript**, **Tailwind CSS**, **Node.js/Express** e suporte a banco de dados **PostgreSQL** (com fallback automático para JSON local).

---

## 🎨 Identidade Visual (Preto, Dourado e Branco)

O TudoParts adota uma estética industrial premium inspirada no *Portal do Parceiro*:
- **Fundo Escuro (#090a0c, #121417, #171a1f)**: Proporciona contraste marcante para peças técnicas e catálogo industrial.
- **Dourado Nobre (#d4af37, #f3d079, #997508)**: Gradientes dourados metálicos para botões de conversão, selos de garantia, destaques de preço e indicadores ativos.
- **Branco & Slate (#ffffff, #f8fafc, #94a3b8)**: Tipografia clara (*Manrope* e *Bricolage Grotesque*) com códigos técnicos em fonte monoespaçada (*JetBrains Mono*).

---

## 🚀 Funcionalidades Principais

### 1. Loja Virtual (E-commerce)
- **TopNotice Full-Width**: Barra superior 100% estendida com indicador em tempo real e atalho direto para o Painel Administrativo.
- **Regra de Ouro (Lead Gating)**:
  - Visitantes podem pesquisar peças, verificar fotos em alta definição, especificações e compatibilidade de máquinas.
  - Os preços e botão de compra ficam bloqueados com badge **"Bloqueado"**.
  - Ao clicar em *"Desbloquear Preços"* ou *"Ver Preço"*, abre-se um modal de pré-cadastro (Nome, E-mail, WhatsApp).
  - O lead é registrado instantaneamente no banco de dados/CRM do Painel Admin e o acesso à tabela de preços é liberado imediatamente no navegador.
- **Busca por Máquina**: Filtro por montadora (**SDLG, XCMG, Weichai, Lonking, Liugong, Hyundai**) e modelos (**LG918, LG936L, LG958L, LW300KV, etc.**).
- **Importação Rápida de Lista de Códigos**: Cole dezenas de códigos e quantidades de um orçamento ou planilha e adicione todos ao carrinho de uma só vez.
- **Página de Detalhes do Produto**:
  - Galeria de imagens com zoom e miniaturas.
  - Tabela de especificações técnicas (peso, dimensões, rosca, código original OEM, código de fábrica).
  - Lista de máquinas compatíveis.
- **Carrinho & Checkout**:
  - Cálculo de frete CIF com transportadora ou opção de **Retirada no CD Indaial/SC** (sem custo de frete).
  - Preenchimento rápido de dados fiscais (CNPJ, Inscrição Estadual, Razão Social) com preenchimento automático por CEP.
  - Geração de número do pedido / DAV (Documento Auxiliar de Venda).
- **Rastreamento de Pedidos (Timeline de 7 Etapas)**:
  - *Recebido ➔ Em Análise ➔ Aprovado ➔ Em Separação ➔ Faturado (NF) ➔ Despachado ➔ Entregue*.
  - Informações de transportadora, código de rastreamento e chave de acesso da NF-e.
- **Rodapé Institucional Completo**:
  - Dados cadastrais do Centro de Distribuição em Indaial/SC, CNPJ, canais de atendimento, formas de pagamento aceitas e navegação rápida.

---

### 2. Painel Administrativo (`/admin` ou no topo da loja)
- **Dashboard Executivo**:
  - Métricas KPI em tempo real: Faturamento total, pedidos ativos, taxa de conversão, leads capturados, ticket médio e alertas de estoque baixo.
  - Gráfico de desempenho semanal e lista de últimos pedidos.
- **CRM de Leads**:
  - Visualização de todos os contatos que desbloquearam preços na loja com data/hora e produto de interesse.
  - **Ação 1-Clique WhatsApp**: Inicia conversa direta no WhatsApp Web com mensagem personalizada (`https://wa.me/...`).
  - Pipeline de status: *Novo ➔ Contatado ➔ Qualificado ➔ Convertido ➔ Descartado*.
  - Exportação de leads em **CSV**.
- **Gestão de Produtos (CRUD)**:
  - Cadastro, edição e exclusão de peças industriais.
  - Controle de estoque mínimo e estoque atual.
  - Configuração de compatibilidade com máquinas e especificações técnicas.
- **Gestão de Pedidos & Expedição**:
  - Alteração de status com 1 clique (ex: mover de *Em Separação* para *Faturado* ou *Despachado*).
  - Inserção de chave de NF-e e código de rastreio de transportadora.
- **Configurações & Integração de APIs**:
  - **APIs de Frete**: Melhor Envio, Frenet, Braspress ou Correios.
    - Botão **"Testar Conexão"** ao vivo que valida o Token e CEP de origem.
  - **APIs de Pagamento**: Mercado Pago, Asaas, Pagar.me ou PIX Direto.
    - Botão **"Testar Conexão"** ao vivo que valida as credenciais de API.
  - Dados cadastrais da empresa (CNPJ, Razão Social, WhatsApp comercial, Endereço do CD).
  - Interruptor liga/desliga da regra de bloqueio de preços (Lead Gate).
- **Controle de Acessos & Usuários**:
  - Cadastro de usuários da equipe com papéis (**Administrador**, **Vendedor**, **Estoque**).

---

## 🗄️ Estrutura do Banco de Dados (PostgreSQL)

O esquema DDL está localizado em `server/db/schema.sql`:
- `produtos`: Peças, códigos OEM, estoque, preços, dimensões, marcas e especificações.
- `leads`: Contatos capturados pela regra de bloqueio de preço com status no funil de vendas.
- `pedidos`: Pedidos realizados com itens em JSONB, frete, endereço de entrega e timeline.
- `usuarios`: Operadores do painel com níveis de permissão.
- `config`: Registro central com credenciais e chaves de API (frete, pagamento e empresa).

> **Resiliência Integrada**: O sistema conta com fallback automático. Caso o PostgreSQL não esteja rodando localmente, a aplicação armazena e lê os dados automaticamente em `data/db.json`, garantindo funcionamento imediato em qualquer ambiente.

---

## 💻 Como Executar o Projeto

### Pré-requisitos
- Node.js 18+ instalado.
- (Opcional) PostgreSQL rodando localmente na porta 5432.

### 1. Instalação das Dependências
```bash
npm install
```

### 2. Configuração do Banco de Dados (Opcional)
Se desejar conectar ao seu PostgreSQL, crie um arquivo `.env` na raiz do projeto:
```env
PORT=3001
DATABASE_URL=postgres://postgres:senha@localhost:5432/tudoparts
```
Para criar as tabelas no PostgreSQL:
```bash
psql -U postgres -d tudoparts -f server/db/schema.sql
```

### 3. Modo de Produção (Full-Stack Integrado)
Compile o frontend React e inicie o servidor:
```bash
npm run build
npm start
```
Acesse no seu navegador:
- Loja TudoParts: [http://localhost:3001](http://localhost:3001)
- Painel Administrativo: [http://localhost:3001](http://localhost:3001) (clique no link **Painel Administrativo** no topo ou no menu)

### 4. Modo de Desenvolvimento (Hot-Reload)
Inicie o servidor backend de APIs:
```bash
npm run server
```
Em outro terminal, inicie o Vite com hot-reload:
```bash
npm run dev
```
O Vite iniciará em [http://localhost:3000](http://localhost:3000) e fará proxy automático de todas as chamadas `/api` para o backend na porta `3001`.

---

## 📁 Estrutura de Pastas

```
tudoparts/
├── data/
│   ├── db.js                 # Camada de persistência local / fallback
│   └── db.json               # Seed inicial de produtos, leads e configurações
├── dist/                     # Build de produção do React + Tailwind CSS
├── public/                   # Arquivos públicos e logos
├── server/
│   └── db/
│       ├── schema.sql        # Esquema SQL relacional para PostgreSQL
│       └── postgres.js       # Pool de conexões do pg com fallback automático
├── src/
│   ├── components/
│   │   ├── common/           # LeadModal, ProductCard, Toast
│   │   ├── layout/           # Header, TopNotice, Footer, CategoryDrawer
│   │   └── store/            # HeroBanner, QuickShortcuts, MachineSearchModal
│   ├── context/
│   │   ├── CartContext.tsx   # Estado global do carrinho e totais
│   │   └── LeadContext.tsx   # Estado do Lead Gate e desbloqueio de preços
│   ├── pages/
│   │   ├── AdminPage.tsx     # Painel Admin (Dashboard, Leads, Produtos, Pedidos, APIs, Usuários)
│   │   ├── CartPage.tsx      # Carrinho e Checkout CIF/Retirada
│   │   ├── ImportListPage.tsx# Importador de lista de códigos em lote
│   │   ├── OrdersPage.tsx    # Rastreio e histórico de pedidos com timeline
│   │   ├── ProductDetailPage.tsx # Ficha técnica e especificações do produto
│   │   └── StorePage.tsx     # Vitrine e catálogo com filtros avançados
│   ├── services/
│   │   └── api.ts            # Cliente HTTP tipado com todos os endpoints
│   ├── types/
│   │   └── index.ts          # Interfaces TypeScript completas
│   ├── App.tsx               # Roteamento e orquestrador principal da aplicação
│   ├── index.css             # Diretivas do Tailwind e utilitários dourados/vidro
│   └── main.tsx              # Ponto de entrada do React 19
├── package.json              # Dependências e scripts de execução
├── server.js                 # Servidor REST Express 5 + rotas de API e SPA
├── tsconfig.json             # Configurações do compilador TypeScript
└── vite.config.mts           # Configuração do Vite com proxy de API
```
