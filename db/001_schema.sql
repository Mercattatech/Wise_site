-- Wise Madness · esquema do banco (PostgreSQL puro, sem Supabase).
-- Executado automaticamente pelo servidor ao iniciar (server/db.js); é idempotente.
-- Quem decide o que cada pessoa pode fazer é a API (server/), não o navegador.

create extension if not exists pgcrypto;

-- ============================================================
-- Administradores e sessões
-- ============================================================
create table if not exists admins (
  id          uuid primary key default gen_random_uuid(),
  email       text not null unique check (email = lower(email)),
  senha_hash  text not null,                -- scrypt (formato: scrypt$N$r$p$salt$hash)
  criado_em   timestamptz not null default now(),
  ultimo_login timestamptz
);

-- O cookie guarda um token aleatório; aqui fica só o SHA-256 dele.
create table if not exists sessoes (
  token_hash  text primary key,
  admin_id    uuid not null references admins (id) on delete cascade,
  criada_em   timestamptz not null default now(),
  expira_em   timestamptz not null,
  ip          text,
  user_agent  text
);
create index if not exists sessoes_admin_idx on sessoes (admin_id);
create index if not exists sessoes_expira_idx on sessoes (expira_em);

-- ============================================================
-- Conteúdo da Transparência (leitura pública, escrita só admin)
-- ============================================================
create table if not exists transparencia (
  colecao    text not null check (colecao in ('parcerias', 'documentos', 'contas', 'dirigentes', 'unidades', 'transp')),
  id         text not null check (length(id) between 1 and 80),
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references admins (id) on delete set null,
  primary key (colecao, id)
);

-- ============================================================
-- Ouvidoria (qualquer visitante envia; só admin lê e responde)
-- ============================================================
create table if not exists ouvidoria (
  id            uuid primary key default gen_random_uuid(),
  protocolo     text not null unique,
  tipo          text not null check (tipo in ('Elogio', 'Sugestão', 'Solicitação', 'Reclamação', 'Denúncia')),
  anonimo       boolean not null default false,
  nome          text not null default '' check (length(nome) <= 200),
  contato       text not null default '' check (length(contato) <= 200),
  msg           text not null check (length(msg) between 1 and 5000),
  status        text not null default 'Nova' check (status in ('Nova', 'Em análise', 'Respondida', 'Encaminhada')),
  resposta      text not null default '' check (length(resposta) <= 10000),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz
);
create index if not exists ouvidoria_criado_idx on ouvidoria (criado_em desc);

-- ============================================================
-- Arquivos enviados (PDFs e imagens ficam em disco; aqui só o registro)
-- ============================================================
create table if not exists arquivos (
  nome         text primary key,
  tipo         text not null,
  tamanho      bigint not null,
  criado_em    timestamptz not null default now(),
  enviado_por  uuid references admins (id) on delete set null
);

-- ============================================================
-- Integrações (Asaas): a chave fica criptografada (AES-256-GCM) com a ENCRYPTION_KEY do servidor
-- ============================================================
create table if not exists integracoes (
  nome            text primary key,
  ambiente        text not null check (ambiente in ('production', 'sandbox')),
  segredo_cifrado text not null,           -- iv.tag.dados (base64)
  ultimos4        text not null,
  atualizado_em   timestamptz not null default now(),
  atualizado_por  text not null default ''
);
