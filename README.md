# Wise Madness · site (Node.js + PostgreSQL)

Site da Associação Wise Madness (wisemadness.org.br) com área administrativa da Transparência e doações pelo Asaas.

- **Frontend:** HTML/JS puro em `public/` (rotas por hash: `#transparencia`, `#doe`, `#adm`…).
- **Backend:** Node.js 22 (Express) em `server/`, que serve o site, a API (`/api/*`) e os arquivos enviados (`/arquivos/*`).
- **Banco:** PostgreSQL (`db/*.sql`, aplicados sozinhos ao iniciar).
- **Deploy:** Docker, pensado para **Coolify** em uma **VPS da Hostinger**.

## Estrutura

| Caminho | O que é |
| --- | --- |
| `public/index.html` | Layout, estilos e páginas públicas |
| `public/data.js` | Conteúdo do site (projetos, serviços, eventos, parceiros) e dados de reserva da Transparência |
| `public/store.js` | Camada de dados do navegador: conversa com a API (`/api/*`) |
| `public/admin.js` | Área administrativa (`#adm`) |
| `server/index.js` | Servidor Express: segurança, rotas, arquivos estáticos |
| `server/routes/` | `auth`, `transparencia`, `ouvidoria`, `arquivos`, `asaas` |
| `server/security.js` | Senhas (scrypt), sessões, proteção CSRF, criptografia AES-256-GCM |
| `server/cli.js` | Comandos: `migrate`, `admin-criar`, `admin-senha` |
| `db/001_schema.sql`, `db/002_seed.sql` | Tabelas e conteúdo inicial da Transparência |
| `Dockerfile`, `docker-compose.yml`, `.env.example` | Deploy e desenvolvimento |

## Rodar no seu computador

Precisa de Node 22.9+ e de um PostgreSQL.

```bash
npm install
cp .env.example .env        # preencha DATABASE_URL, ENCRYPTION_KEY, ADMIN_EMAIL e ADMIN_PASSWORD
npm run dev                 # lê o .env sozinho → http://localhost:3000
```

Ou, com Docker: `docker compose up --build` (sobe app + Postgres; admin `admin@example.com` / senha do `docker-compose.yml`).

Testes (precisam de um banco vazio): `TEST_DATABASE_URL=postgres://localhost/wise_test npm test`.

## Publicar na Hostinger com Coolify

> O Coolify precisa de uma **VPS** (Hostinger → VPS, Ubuntu 22.04/24.04, 2 GB de RAM ou mais). Hospedagem compartilhada não roda Docker nem Coolify.

1. **Instalar o Coolify na VPS:** conecte por SSH e rode o instalador oficial (`curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash`). Depois acesse `http://IP-DA-VPS:8000` e crie a conta de administrador. A Hostinger também oferece um template "Coolify" ao criar a VPS.
2. **DNS:** no domínio, crie um registro **A** `@` (e `www`) apontando para o IP da VPS.
3. **Banco:** no Coolify, **Project → New Resource → Database → PostgreSQL 16**. Inicie e copie a **Postgres URL (internal)**.
4. **Aplicação:** **New Resource → Public/Private Repository** → repositório `Mercattatech/Wise_site`, branch `main`, **Build Pack: Dockerfile**, porta **3000**.
5. **Domínio:** em *Domains* coloque `https://www.wisemadness.org.br` (o Coolify emite o HTTPS/Let's Encrypt sozinho).
6. **Variáveis de ambiente** (aba *Environment Variables*):

   | Variável | Valor |
   | --- | --- |
   | `DATABASE_URL` | a Postgres URL (internal) do passo 3 |
   | `PUBLIC_URL` | `https://www.wisemadness.org.br` |
   | `ENCRYPTION_KEY` | gere com `openssl rand -base64 48` e **guarde uma cópia segura** |
   | `ADMIN_EMAIL` | e-mail do primeiro administrador |
   | `ADMIN_PASSWORD` | senha (mínimo 10 caracteres). **Apague depois do primeiro deploy** |
   | `NODE_ENV` | `production` |

7. **Volume dos arquivos enviados:** aba *Persistent Storage* → adicione um volume montado em **`/data`**. Sem ele, os PDFs enviados pelo painel somem a cada novo deploy.
8. **Health check:** caminho `/healthz`. Clique em **Deploy**.
9. **Backups:** no recurso PostgreSQL, ative *Backups* (agendado, com destino S3 se possível). Faça também backup do volume `/data`.

Deploy automático: ative o *webhook* do GitHub no Coolify para publicar a cada push na `main`.

### Primeiro acesso

Abra `https://seu-dominio/#adm` e entre com `ADMIN_EMAIL`/`ADMIN_PASSWORD`. Depois **apague `ADMIN_PASSWORD`** das variáveis e use **Alterar senha** no painel.

Comandos pelo terminal do contêiner (Coolify → app → *Terminal*):

```bash
npm run admin:criar -- outra.pessoa@wisemadness.com.br   # novo administrador
npm run admin:senha -- adm@wisemadness.com.br            # redefinir senha (encerra as sessões)
```

## Receber doações com o Asaas

A página `#doe` leva o doador para a página de pagamento do Asaas (PIX, cartão ou boleto), e o dinheiro cai na conta Asaas da Associação. O site nunca guarda dados de cartão.

1. Garanta que `ENCRYPTION_KEY` está definida no servidor.
2. No Asaas: **Integrações → Chaves de API → Gerar nova chave**.
3. No site: `#adm` → **Doações (Asaas)** → cole a chave → **Testar e salvar chave**. O painel descobre sozinho se é de produção (`$aact_prod_`) ou testes (`$aact_hmlg_`). Comece pelo sandbox.

A chave é testada no Asaas, criptografada (AES-256-GCM) e guardada no banco. Ela **nunca volta para o navegador**: o painel só mostra o final (••••1234). Para trocar, cole outra; para desligar as doações, **Remover chave**. Valores aceitos: R$ 5 a R$ 50.000; "Uma vez" cria cobrança avulsa e "Todo mês" cria assinatura.

> Se perder a `ENCRYPTION_KEY`, a chave do Asaas salva fica ilegível: basta colar a chave de novo no painel.

## Segurança

- **Senhas** com scrypt; login limitado (10 tentativas / 15 min por IP); mesma resposta e mesmo tempo para e-mail inexistente.
- **Sessão** em cookie `httpOnly`, `SameSite=Lax`, `Secure` em produção, 12 h; guardada no banco só como hash.
- **CSRF:** toda escrita precisa vir do próprio site (checagem de `Origin`).
- **API:** leitura da Transparência é pública; qualquer escrita, a ouvidoria e as chaves exigem administrador logado. Envio da ouvidoria e doações têm limite por IP.
- **Arquivos:** só PDF/PNG/JPG/WebP até 20 MB, com conferência do conteúdo real; servidos com `nosniff`.
- **Cabeçalhos** (Helmet): CSP, `frame-ancestors 'none'`, HSTS etc.
- **Segredos** só em variáveis de ambiente; `.env` está no `.gitignore`.

## Migrando dados do Supabase (se já houver conteúdo lá)

O conteúdo inicial vem de `db/002_seed.sql`. Se já editou a Transparência no Supabase, exporte a tabela `transparencia` (colunas `colecao`, `id`, `data`) e importe na mesma tabela do novo banco; baixe também os arquivos do bucket `transparencia` para o volume `/data/uploads`, mantendo os nomes (os links nos itens passam a ser `/arquivos/<nome>`).
