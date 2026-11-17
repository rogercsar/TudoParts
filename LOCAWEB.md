# 🚀 Guia de Publicação na Hospedagem Locaweb (Zero Custo Adicional)

Este guia explica como publicar a plataforma **TudoParts & Cia** na **Hospedagem Tradicional da Locaweb** (Apache + PHP) usando o **FileZilla**, sem pagar nenhum centavo a mais e aproveitando os 48 meses já contratados.

---

## ⚡ Como Funciona a Solução Nativa na Locaweb

A aplicação foi preparada para rodar nativamente no Apache e PHP da Locaweb:
1. **Frontend Completo (React SPA):** Roda direto no Apache através dos arquivos compilados da pasta `dist/`.
2. **Backend e API (`/api/v1/*`):** Atendido pelo script PHP ultra-leve `api/index.php` nativo da Locaweb.
3. **Banco de Dados (Supabase PostgreSQL):** Opera na nuvem com dados seguros, sem precisar de banco local.
4. **SSL e URLs Amigáveis:** Gerenciados automaticamente pelo arquivo `.htaccess`.

---

## 📂 Passo a Passo pelo FileZilla

### 1. Conectar no FileZilla
- **Host:** `ftp.seudominio.com.br` (ou o IP do servidor Locaweb informado no e-mail de boas-vindas)
- **Usuário:** seu usuário de FTP da Locaweb
- **Senha:** sua senha de FTP
- **Porta:** `21`
- Clique em **Conexão Rápida**.

---

### 2. O que Enviar para o Servidor

1. No **Lado Esquerdo do FileZilla** (seu computador), entre na pasta:
   `c:\Users\Home\Documents\Eng Software\tudoparts\dist`
2. No **Lado Direito do FileZilla** (servidor Locaweb), abra a pasta:
   `public_html`
3. **Selecione TODOS os arquivos e pastas de dentro de `dist`:**
   - 📁 `assets/`
   - 📁 `api/` (contém o `index.php`)
   - 📁 `images/`
   - 📁 `uploads/`
   - 📄 `index.html`
   - 📄 `.htaccess`
   - 📄 `logo.png`
4. Arraste-os para o **Lado Direito** (dentro de `public_html`).
5. Aguarde todas as transferências terminarem na aba inferior do FileZilla.

---

### 3. Testar a Loja Online

Assim que o FileZilla terminar o upload:
1. Abra o navegador e digite o domínio do cliente: `https://seudominio.com.br`
2. A vitrine da **TudoParts** abrirá imediatamente com todas as peças, fotos e filtros!
3. Acesse o painel administrativo: `https://seudominio.com.br/#/admin`
4. Faça login com o operador **Roger César** (`admin@tudoparts.com.br`).

---

## 💡 Vantagens Desta Configuração

- ✅ **Custo Zero Adicional:** O cliente não precisa pagar os R$ 2.000 de upgrade para cPanel.
- ✅ **Aproveitamento Total:** Utiliza 100% dos 48 meses pagos na Locaweb.
- ✅ **Velocidade Máxima:** O Apache entrega arquivos estáticos em milissegundos com Gzip e cache.
- ✅ **Sem Limite de Processos:** Não depende de limites de memória de Node.js em planos compartilhados.
