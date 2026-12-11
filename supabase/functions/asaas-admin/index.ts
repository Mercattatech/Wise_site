// Wise Madness · gerência da chave do Asaas pelo painel administrativo (#adm-doacoes).
//
// A chave NUNCA volta para o navegador. Esta função:
//  1. confirma que quem chamou está logado E cadastrado em public.admins;
//  2. testa a chave no Asaas antes de aceitar;
//  3. guarda no Supabase Vault (criptografada) por meio de funções que só o service_role executa.
//
// Ações (POST JSON { acao, ... }):
//   status   → { configurada, ambiente, ultimos4, atualizado_em, atualizado_por }
//   salvar   → { acao:'salvar', chave }  testa e guarda
//   testar   → testa a chave já guardada
//   remover  → apaga a chave
//
// Secrets: nenhum obrigatório (SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY
// já existem nas Edge Functions). Opcional: ALLOWED_ORIGIN (ex.: https://wisemadness.org.br).

import { createClient } from 'npm:@supabase/supabase-js@2';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ORIGIN = Deno.env.get('ALLOWED_ORIGIN') || '*';

const cors = {
  'Access-Control-Allow-Origin': ORIGIN,
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

const admin = createClient(URL_, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });

const baseDe = (ambiente: string) =>
  ambiente === 'sandbox' ? 'https://api-sandbox.asaas.com/v3' : 'https://api.asaas.com/v3';

// Chaves do Asaas: $aact_prod_... (produção) e $aact_hmlg_... (sandbox)
const FORMATO = /^\$aact_[A-Za-z0-9_.:=+\/-]{20,300}$/;

async function testarNoAsaas(chave: string, ambiente: string) {
  try {
    const r = await fetch(`${baseDe(ambiente)}/finance/balance`, {
      headers: { access_token: chave, 'User-Agent': 'wisemadness-site' },
    });
    return r.ok;
  } catch {
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405);

  // 1) Quem chamou?
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'Faça login para continuar.' }, 401);
  const { data: u, error: eu } = await createClient(URL_, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).auth.getUser(token);
  if (eu || !u?.user) return json({ error: 'Sessão inválida. Entre novamente.' }, 401);

  // 2) É administrador?
  const { data: adm } = await admin.from('admins').select('user_id').eq('user_id', u.user.id).maybeSingle();
  if (!adm) return json({ error: 'Sem permissão.' }, 403);
  const email = u.user.email || '';

  let corpo: { acao?: string; chave?: unknown };
  try { corpo = await req.json(); } catch { return json({ error: 'Requisição inválida.' }, 400); }

  if (corpo.acao === 'status') {
    const { data } = await admin.from('integracoes').select('*').eq('nome', 'asaas').maybeSingle();
    return json({
      configurada: !!data,
      ambiente: data?.ambiente ?? null,
      ultimos4: data?.ultimos4 ?? null,
      atualizado_em: data?.atualizado_em ?? null,
      atualizado_por: data?.atualizado_por ?? null,
    });
  }

  if (corpo.acao === 'salvar') {
    const chave = typeof corpo.chave === 'string' ? corpo.chave.trim() : '';
    if (!FORMATO.test(chave)) {
      return json({ error: 'Esta não parece uma chave de API do Asaas (ela começa com $aact_).' }, 400);
    }
    const ambiente = chave.startsWith('$aact_hmlg_') ? 'sandbox' : 'production';
    if (!(await testarNoAsaas(chave, ambiente))) {
      return json({ error: 'O Asaas recusou esta chave. Confira se copiou inteira e se não foi desativada.' }, 400);
    }
    const { error } = await admin.rpc('asaas_guardar_chave', { p_chave: chave, p_ambiente: ambiente, p_email: email });
    if (error) {
      console.error('asaas_guardar_chave falhou:', error.message); // nunca registrar a chave
      return json({ error: 'Não foi possível guardar a chave agora.' }, 500);
    }
    return json({ ok: true, ambiente, ultimos4: chave.slice(-4) });
  }

  if (corpo.acao === 'testar') {
    const { data, error } = await admin.rpc('asaas_ler_chave');
    const linha = Array.isArray(data) ? data[0] : data;
    if (error || !linha?.chave) return json({ error: 'Nenhuma chave configurada.' }, 404);
    const ok = await testarNoAsaas(linha.chave, linha.ambiente);
    return json({ ok, ambiente: linha.ambiente });
  }

  if (corpo.acao === 'remover') {
    const { error } = await admin.rpc('asaas_remover_chave');
    if (error) return json({ error: 'Não foi possível remover agora.' }, 500);
    return json({ ok: true });
  }

  return json({ error: 'Ação desconhecida.' }, 400);
});
