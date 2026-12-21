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
| `Dockerfile`, `docker-compose.yml` | Imagem do app e stack do Coolify (app + PostgreSQL) |
| `docker-compose.dev.yml`, `.env.example` | Desenvolvimento local |
| `scripts/coolify-deploy.mjs` | `npm run coolify`: publica no Coolify com um comando |

## Rodar no seu computador

Precisa de Node 22.9+ e de um PostgreSQL.

```bash
npm install
cp .env.example .env        # preencha DATABASE_URL, ENCRYPTION_KEY, ADMIN_EMAIL e ADMIN_PASSWORD
npm run dev                 # lê o .env sozinho → http://localhost:3000
```

Ou, com Docker: `docker compose -f docker-compose.dev.yml up --build` (sobe app + Postgres; admin `admin@example.com` / senha no `docker-compose.dev.yml`).

Testes (precisam de um banco vazio): `TEST_DATABASE_URL=postgres://localhost/wise_test npm test`.

## Publicar na Hostinger com Coolify

> O Coolify precisa de uma **VPS** (Hostinger → VPS, Ubuntu 22.04/24.04, 2 GB de RAM ou mais). Hospedagem compartilhada não roda Docker nem Coolify.

### Passo 0 (uma vez): VPS + Coolify + DNS

1. Crie a VPS na Hostinger (há um template "Coolify" ao escolher o sistema; se preferir, use Ubuntu limpo).
2. Se não usou o template, instale o Coolify por SSH: `curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash`. Depois acesse `http://IP-DA-VPS:8000` e crie a conta.
3. No Coolify: **Settings → Advanced → ligue "API Access"**, e em **Keys & Tokens → API tokens** crie um token com permissão **write**.
4. No DNS do domínio, crie um registro **A** (`@` e `www`) apontando para o IP da VPS.
5. Se o repositório do GitHub for **privado**: no Coolify, **Keys & Tokens → Private Keys** crie/importe uma chave, cadastre a parte pública como *Deploy key* no repositório e guarde o UUID da chave (use em `COOLIFY_DEPLOY_KEY_UUID`).

### Publicar com um comando

No seu computador, dentro da pasta do projeto:

```bash
npm run coolify
```

Ele pergunta o endereço do Coolify, o token, o domínio e o e-mail do administrador, e então: cria o projeto, cria o app a partir do `docker-compose.yml` (**app Node.js + PostgreSQL + volumes**), liga o domínio com HTTPS, define as variáveis e dispara o deploy. No final mostra o login e uma senha inicial gerada. O Coolify gera sozinho a senha do banco e a `ENCRYPTION_KEY`.

Sem perguntas (para repetir ou automatizar):

```bash
COOLIFY_URL=https://coolify.seudominio.com COOLIFY_TOKEN=xxxx \
SITE_DOMAIN=https://www.wisemadness.org.br ADMIN_EMAIL=adm@wisemadness.com.br \
npm run coolify
```

É seguro rodar de novo: se o app já existe, só atualiza e publica outra vez. Depois de publicar, ative o **webhook** do GitHub no Coolify para publicar a cada push na `main`.

### Pelo painel do Coolify (sem o comando)

**New Resource → Docker Compose** (repositório Git `Mercattatech/Wise_site`, branch `main`, arquivo `/docker-compose.yml`). Defina o domínio do serviço `app` e clique em **Deploy**. Volumes e senhas já vêm no compose. `ADMIN_EMAIL`/`ADMIN_PASSWORD` são opcionais: sem senha, o servidor gera uma no primeiro start e mostra **uma vez** nos *Logs* do app (por padrão o e-mail é `adm@wisemadness.com.br`).

### Depois do deploy

- Abra `https://seu-dominio/adm`, entre e troque a senha em **Alterar senha**. Depois **apague `ADMIN_PASSWORD`** nas variáveis do Coolify.
- Ative os **backups** do banco (Coolify → o recurso → *Backups*) e faça cópia do volume `uploads` (PDFs enviados).
- Anote a `ENCRYPTION_KEY` (Coolify → Environment Variables) em um lugar seguro.
- Cadastre a chave do Asaas em `#adm` → **Doações (Asaas)** (veja abaixo).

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
    
## Endereços e Google (SEO)

- **Endereços limpos:** `/quem-somos`, `/o-que-fazemos`, `/projeto-wise-way`, `/transparencia-parcerias`... só letras minúsculas, números e hífen, sem `#`. Links antigos com `#` (ex.: `/#doe`) são convertidos sozinhos. Barra no final, maiúsculas e `/inicio` redirecionam (301) para o endereço único.
- **Cada página** sai do servidor com título, descrição, `canonical`, Open Graph (prévia no WhatsApp/Facebook) e, na página inicial, dados estruturados (Organization). Os textos vêm do painel: ao editar uma página, o Google passa a ver o novo título/descrição.
- **`/sitemap.xml`** é gerado do banco (páginas, serviços, projetos, eventos e parcerias) e **`/robots.txt`** libera o site e bloqueia `/adm` e `/api/`. A área administrativa também sai com `noindex`.
- **Endereço inexistente** responde 404 de verdade.
- **Domínio oficial:** com `SITE_URL` definida, `www` e o endereço temporário redirecionam (301) para ela, sem conteúdo duplicado.
- **Depois de publicar:** cadastre `https://wisemadness.org.br` no [Google Search Console](https://search.google.com/search-console), envie `https://wisemadness.org.br/sitemap.xml` e peça a indexação da página inicial.
