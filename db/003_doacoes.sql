-- Doações confirmadas pelo Asaas (alimentada pelo webhook /api/asaas/webhook).
create table if not exists doacoes (
  id              text primary key,                 -- id da cobrança no Asaas (pay_...)
  evento          text not null,                    -- último evento recebido (PAYMENT_RECEIVED...)
  status          text not null,                    -- status atual da cobrança no Asaas
  valor           numeric(12,2) not null,
  valor_liquido   numeric(12,2),
  forma           text,                             -- PIX, CREDIT_CARD, BOLETO
  recorrente      boolean not null default false,   -- true quando faz parte de uma assinatura mensal
  assinatura_id   text,
  cliente_id      text,
  link_fatura     text,
  criada_em       timestamptz,
  paga_em         timestamptz,
  atualizado_em   timestamptz not null default now()
);
create index if not exists doacoes_paga_idx on doacoes (paga_em desc nulls last);
create index if not exists doacoes_status_idx on doacoes (status);
