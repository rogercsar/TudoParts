# 🚀 Guia de Publicação e Hospedagem na Locaweb · TudoParts

Este guia detalha o passo a passo para hospedar a plataforma **TudoParts & Cia** na **Locaweb** com alta performance, suporte a Node.js, banco Supabase e atualização de catálogo/pedidos.

---

## 📋 Arquitetura na Locaweb

A plataforma TudoParts é uma aplicação completa que une o frontend (React + Vite) e o backend (Node.js + Express) em um único servidor:
- **`app.js` / `server.js`**: Ponto de entrada Node.js que atende a API (`/api/v1/*`) e serve os arquivos compilados da loja (`dist/`).
- **`dist/`**: Pasta gerada pelo build com o frontend otimizado.
- **`.htaccess`**: Arquivo de configuração Apache da Locaweb com SSL forçado e fallback de rotas SPA.
- **Supabase**: Banco de dados PostgreSQL na nuvem (mantém clientes, produtos, pedidos e operadores sincronizados).

---

## Opção A: Hospedagem cPanel Locaweb (Node.js Selector)

Se você utiliza a **Hospedagem Compartilhada / cPanel da Locaweb**:

### 1. Criar o Aplicativo Node.js no cPanel
1. Acesse o painel **cPanel da Locaweb**.
2. Na seção **Software**, clique em **Setup Node.js App** (Configurar Aplicativo Node.js).
3. Clique no botão azul **Create Application**.
4. Preencha os campos da seguinte forma:
   - **Node.js version:** Selecione **20.x** (ou 18.x / 22.x).
   - **Application mode:** `Production`.
   - **Application root:** Pasta onde estão os arquivos (ex: `public_html` ou `tudoparts`).
   - **Application URL:** Selecione o domínio (ex: `tudopartsecia.com.br` ou `tudoparts.com.br`).
   - **Application startup file:** Digite `app.js` (ou `server.js`).
5. Clique em **Create** no canto superior direito.

### 2. Enviar os Arquivos para a Locaweb
Você pode enviar via **Git**, **Gerenciador de Arquivos do cPanel** ou **FTP (FileZilla)**:
- Envie todos os arquivos do repositório para a pasta configurada (ex: `public_html`).
- **Importante:** A pasta `dist/` (gerada pelo `npm run build`) e a pasta `data/` devem ser enviadas.
- Não é necessário enviar a pasta `node_modules` (ela será instalada na Locaweb).

### 3. Configurar as Variáveis de Ambiente
No painel do **Setup Node.js App**, role até **Environment variables** e adicione:
- `PORT` = `3001` (ou a porta atribuída)
- `NODE_ENV` = `production`
- `SUPABASE_URL` = `https://vmmcgfgmrnlwqujzuyim.supabase.co`
- `SUPABASE_ANON_KEY` = *(sua chave anon do Supabase contida no arquivo .env)*

*(Ou simplesmente crie/edite o arquivo `.env` na raiz da pasta na Locaweb com os mesmos valores).*

### 4. Instalar Dependências e Executar Build
1. No painel do Node.js no cPanel, copie o comando do ambiente virtual exibido no topo (ex: `source /home/usuario/nodevenv/public_html/20/bin/activate`).
2. Abra o **Terminal** do cPanel e cole o comando.
3. Execute a instalação e o build:
   ```bash
   npm install
   npm run build
   ```
4. Se preferir não usar o terminal, você pode clicar no botão **Run NPM Install** na tela do cPanel (certifique-se de que a pasta `dist/` foi enviada previamente pelo FTP).

### 5. Reiniciar o Aplicativo
No topo da página do aplicativo no cPanel, clique no botão **Restart**.
Acesse o seu domínio no navegador: a TudoParts já estará rodando online na Locaweb!

---

## Opção B: Cloud Server Pro / VPS Locaweb (Linux / Ubuntu)

Se você utiliza um servidor virtual ou dedicado **Cloud Server Locaweb**:

### 1. Conectar ao Servidor via SSH
```bash
ssh root@seu_ip_locaweb
```

### 2. Instalar Node.js e Git (caso ainda não tenha)
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs git
sudo npm install -g pm2
```

### 3. Clonar o Repositório e Instalar
```bash
cd /var/www
git clone https://github.com/rogercsar/TudoParts.git
cd TudoParts
npm install
npm run build
```

### 4. Configurar o `.env`
Copie o arquivo de exemplo e configure:
```bash
cp .env.example .env
nano .env
```

### 5. Iniciar com PM2 (Gerenciador de Processos 24/7)
```bash
pm2 start app.js --name "tudoparts"
pm2 save
pm2 startup
```

### 6. Configurar Nginx como Proxy Reverso (Recomendado)
Crie o arquivo de configuração `/etc/nginx/sites-available/tudoparts`:
```nginx
server {
    listen 80;
    server_name tudopartsecia.com.br www.tudopartsecia.com.br;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```
Ative e reinicie o Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/tudoparts /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## ✅ Checklist de Validação na Locaweb

- [ ] Acessar `https://seu-dominio.com.br` e verificar se a vitrine TudoParts carrega.
- [ ] Acessar `https://seu-dominio.com.br/#/admin` e efetuar login com Roger César.
- [ ] Testar a exclusão e adição de operadores na aba **Operadores** (persistência no Supabase).
- [ ] Testar atualização de página (`F5`) em qualquer rota (garantido pelo roteamento por hash).
- [ ] Testar sincronização com o ERP OniPlus em **Configurações > ERP OniPlus**.
