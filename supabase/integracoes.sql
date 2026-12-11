-- Wise Madness · integração com o Asaas (guarda a chave de API com segurança)
-- Rode este arquivo no SQL Editor do Supabase (uma vez), depois de schema.sql.
--
-- Segurança:
--  * A chave fica no Supabase Vault (criptografada em repouso), nunca em tabela comum.
--  * Ninguém no navegador (anon ou logado, admin ou não) consegue ler a chave:
--    as funções abaixo só podem ser executadas pelo service_role, que só existe
--    dentro das Edge Functions (asaas-admin e asaas-checkout).
--  * A tabela integracoes guarda só metadados (final da chave, ambiente, quem/quando).

create extension if not exists supabase_vault with schema vault;

create table if not exists public.integracoes (
  nome          text primary key,
  ambiente      text not null check (ambiente in ('production', 'sandbox')),
  ultimos4      text not null,
  atualizado_em timestamptz not null default now(),
  atualizado_por text not null default ''
);
alter table public.integracoes enable row level security;
revoke all on public.integracoes from anon, authenticated;
grant select on public.integracoes to authenticated;

drop policy if exists "admin vê integrações" on public.integracoes;
create policy "admin vê integrações" on public.integracoes
  for select to authenticated using (public.is_admin());
-- Sem policies de insert/update/delete: gravação só pelas funções abaixo.

-- Guarda (ou troca) a chave do Asaas
create or replace function public.asaas_guardar_chave(p_chave text, p_ambiente text, p_email text)
returns void
language plpgsql
security definer
set search_path = public, vault
as $$
declare
  v_id uuid;
begin
  if p_chave is null or length(p_chave) < 20 or length(p_chave) > 400 then
    raise exception 'Chave inválida';
  end if;
  if p_ambiente not in ('production', 'sandbox') then
    raise exception 'Ambiente inválido';
  end if;

  select id into v_id from vault.secrets where name = 'asaas_api_key';
  if v_id is null then
    perform vault.create_secret(p_chave, 'asaas_api_key', 'Chave de API do Asaas');
  else
    perform vault.update_secret(v_id, p_chave, 'asaas_api_key', 'Chave de API do Asaas');
  end if;

  insert into public.integracoes (nome, ambiente, ultimos4, atualizado_em, atualizado_por)
  values ('asaas', p_ambiente, right(p_chave, 4), now(), coalesce(p_email, ''))
  on conflict (nome) do update
    set ambiente = excluded.ambiente, ultimos4 = excluded.ultimos4,
        atualizado_em = excluded.atualizado_em, atualizado_por = excluded.atualizado_por;
end $$;

-- Remove a chave
create or replace function public.asaas_remover_chave()
returns void
language plpgsql
security definer
set search_path = public, vault
as $$
begin
  delete from vault.secrets where name = 'asaas_api_key';
  delete from public.integracoes where nome = 'asaas';
end $$;

-- Lê a chave (uso interno das Edge Functions)
create or replace function public.asaas_ler_chave()
returns table (chave text, ambiente text)
language sql
stable
security definer
set search_path = public, vault
as $$
  select s.decrypted_secret, i.ambiente
  from vault.decrypted_secrets s
  join public.integracoes i on i.nome = 'asaas'
  where s.name = 'asaas_api_key'
  limit 1;
$$;

-- Só o service_role (Edge Functions) executa
revoke all on function public.asaas_guardar_chave(text, text, text) from public, anon, authenticated;
revoke all on function public.asaas_remover_chave() from public, anon, authenticated;
revoke all on function public.asaas_ler_chave() from public, anon, authenticated;
grant execute on function public.asaas_guardar_chave(text, text, text) to service_role;
grant execute on function public.asaas_remover_chave() to service_role;
grant execute on function public.asaas_ler_chave() to service_role;
