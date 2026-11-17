# 🚀 Guia de Implantação: Netlify + Netlify Functions + Supabase
**TudoParts E-commerce & Peças Linha Pesada SDLG**

Este projeto está 100% preparado para rodar na arquitetura moderna Serverless:
- **Frontend SPA**: Netlify CDN (Vite + React 19 + Tailwind CSS)
- **API Backend**: Netlify Serverless Functions (`serverless-http` + Express)
- **Banco de Dados**: Supabase (PostgreSQL 15+, Auth, Storage de Fotos e Backups)

---

## 📋 Passo 1: Criar o Banco de Dados no Supabase

1. Acesse [https://supabase.com](https://supabase.com) e crie uma conta gratuita (ou faça login).
2. Clique em **"New Project"**:
   - **Name**: `tudoparts`
   - **Database Password**: Escolha uma senha segura e guarde-a.
   - **Region**: `South America (São Paulo)` (recomendado para menor latência no Brasil).
3. Após o projeto ser provisionado (1-2 minutos), vá no menu lateral esquerdo em **SQL Editor**.
4. Clique em **"New Query"**, copie todo o conteúdo do arquivo [server/db/schema.sql](file:///c:/Users/Home/Documents/Eng%20Software/tudoparts/server/db/schema.sql) e clique no botão **Run** (Executar).
   - Isso criará as tabelas `produtos`, `leads`, `pedidos`, `usuarios`, `config` e as políticas de segurança RLS.
5. Obtenha as chaves de API:
   - Vá em **Project Settings** (ícone de engrenagem) > **API**.
   - Copie o **Project URL** (ex: `https://xyzabcdefg.supabase.co`).
   - Copie a chave **anon public** (chave pública do cliente).
   - Copie a chave **service_role secret** (chave mestra do servidor).

---

## 📦 Passo 2: Migrar os Dados Iniciais para o Supabase (Opcional, porém recomendado)

Para transferir o catálogo inicial de peças SDLG, frotas e configurações de `data/db.json` direto para o Supabase:

No terminal do seu computador, execute:
```bash
# No Windows PowerShell:
$env:SUPABASE_URL="https://SEU_PROJETO.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="SUA_CHAVE_SERVICE_ROLE_AQUI"
node scripts/seed-supabase.js
```

---

## 🌐 Passo 3: Conectar e Publicar no Netlify

1. Acesse [https://www.netlify.com](https://www.netlify.com) e faça login.
2. Clique em **"Add new site"** > **"Import an existing project"**.
3. Conecte com seu provedor Git (GitHub, GitLab ou Bitbucket) onde está o repositório da TudoParts.
4. As configurações de build já serão detectadas automaticamente pelo arquivo [netlify.toml](file:///c:/Users/Home/Documents/Eng%20Software/tudoparts/netlify.toml):
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **Functions directory**: `netlify/functions`
5. Antes de clicar em "Deploy", clique em **"Add environment variables"** (ou configure logo após em *Site configuration* > *Environment variables*):

### Variáveis de Ambiente Necessárias no Netlify:

| Nome da Variável | Valor / Descrição | Onde Obter |
| :--- | :--- | :--- |
| `SUPABASE_URL` | `https://xyzabcdefg.supabase.co` | Supabase > Project Settings > API |
| `SUPABASE_ANON_KEY` | Chave `anon public` | Supabase > Project Settings > API |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave `service_role secret` | Supabase > Project Settings > API |
| `VITE_SUPABASE_URL` | `https://xyzabcdefg.supabase.co` | Idem (usado pelo frontend Vite) |
| `VITE_SUPABASE_ANON_KEY` | Chave `anon public` | Idem (usado pelo frontend Vite) |
| `ONIPLUS_ENDPOINT` | URL da API do ERP OniPlus | Seu contrato/painel do OniPlus |
| `ONIPLUS_API_KEY` | Token de autenticação da API OniPlus | Painel OniPlus |
| `ONIPLUS_FILIAL_ID` | Código da filial TudoParts (ex: `01`) | Cadastro filial OniPlus |
| `CARVALIMA_TOKEN` | Token de cotação de frete Carvalima MT | Comercial Carvalima Transportes |

6. Clique em **Deploy tudoparts**! Em menos de 2 minutos seu e-commerce estará online no endereço provisório `https://seu-site.netlify.app`.

---

## 🏷️ Passo 4: Configurar Domínio Próprio (ex: `tudoparts.com.br`)

1. No painel do site na Netlify, vá em **Domain management** > **Add a domain**.
2. Digite seu domínio (ex: `tudopartsecia.com.br` ou `tudoparts.com.br`).
3. No seu registrador de domínio (Registro.br ou similar), aponte o DNS:
   - Tipo `A`: `@` apontando para o IP da Netlify `75.2.60.5`
   - Tipo `CNAME`: `www` apontando para `seu-site.netlify.app`
4. A Netlify gerará o certificado SSL (HTTPS com cadeado verde) gratuitamente de forma automática!

---

## 🔄 Como Funciona a Arquitetura em Produção:

```
[ Visitante / Cliente ]
         │
         ▼
[ Netlify CDN Global ]
   ├── Rota SPA (/, /catalogo, /produto/...) ───────► /dist/index.html (React 19)
   └── Chamadas /api/v1/* ──────────────────────────► Netlify Function (api.js)
                                                               │
                                       ┌───────────────────────┴───────────────────────┐
                                       ▼                                               ▼
                         [ Supabase PostgreSQL 15 ]                       [ APIs Externas ]
                         • Tabela produtos (SDLG)                         • Cotação Carvalima MT
                         • Tabela pedidos & leads                         • ERP OniPlus (Sincronização)
                         • Tabela config & usuários                       • Mercado Pago / PIX
```

