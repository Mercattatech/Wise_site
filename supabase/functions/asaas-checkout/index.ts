// Wise Madness · cria o link de pagamento de uma doação no Asaas.
//
// Por que existe: a chave da API do Asaas é secreta e NUNCA pode ficar no navegador.
// O site chama esta função; ela fala com o Asaas usando a chave guardada nos secrets
// do Supabase e devolve só a URL da página de pagamento (PIX, cartão ou boleto).
//
// A chave vem do painel administrativo (#adm-doacoes), guardada no Supabase Vault.
// Reserva opcional: secret ASAAS_API_KEY (+ ASAAS_ENV = "production" | "sandbox").
// Opcional: ALLOWED_ORIGIN, endereço do site (ex.: https://wisemadness.org.br).

import { createClient } from 'npm:@supabase/supabase-js@2';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function credenciais(): Promise<{ chave: string; base: string } | null> {
  const { data } = await admin.rpc('asaas_ler_chave');
  const linha = Array.isArray(data) ? data[0] : data;
  let chave: string | undefined = linha?.chave;
  let ambiente: string | undefined = linha?.ambiente;
  if (!chave) {
    chave = Deno.env.get('ASAAS_API_KEY') || undefined;
    ambiente = Deno.env.get('ASAAS_ENV') || 'production';
  }
  if (!chave) return null;
  return { chave, base: ambiente === 'sandbox' ? 'https://api-sandbox.asaas.com/v3' : 'https://api.asaas.com/v3' };
}

const ORIGIN = Deno.env.get('ALLOWED_ORIGIN') || '*';
const cors = {
  'Access-Control-Allow-Origin': ORIGIN,
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const MIN = 5;
const MAX = 50000;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405);

  const cred = await credenciais();
  if (!cred) return json({ error: 'Pagamento ainda não configurado.' }, 503);

  let payload: { valor?: unknown; frequencia?: unknown };
  try {
    payload = await req.json();
  } catch {
    return json({ error: 'Requisição inválida.' }, 400);
  }

  const valor = Math.round(Number(payload.valor) * 100) / 100;
  if (!Number.isFinite(valor) || valor < MIN || valor > MAX) {
    return json({ error: `Informe um valor entre R$ ${MIN} e R$ ${MAX.toLocaleString('pt-BR')}.` }, 400);
  }
  const mensal = payload.frequencia === 'mensal';

  const body: Record<string, unknown> = {
    name: mensal ? 'Doação mensal · Associação Wise Madness' : 'Doação · Associação Wise Madness',
    description: 'Sua doação mantém as oficinas, a alimentação e o acolhimento de crianças e adolescentes em Bauru.',
    value: valor,
    billingType: 'UNDEFINED', // quem doa escolhe PIX, cartão ou boleto
    chargeType: mensal ? 'RECURRENT' : 'DETACHED',
    dueDateLimitDays: 3,
    notificationEnabled: true,
  };
  if (mensal) body.subscriptionCycle = 'MONTHLY';

  try {
    const r = await fetch(`${cred.base}/paymentLinks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'access_token': cred.chave,
        'User-Agent': 'wisemadness-site',
      },
      body: JSON.stringify(body),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data.url) {
      console.error('Asaas respondeu', r.status, JSON.stringify(data));
      return json({ error: 'Não foi possível iniciar o pagamento agora. Tente novamente em instantes.' }, 502);
    }
    return json({ url: data.url });
  } catch (e) {
    console.error('Falha ao falar com o Asaas', e);
    return json({ error: 'Não foi possível iniciar o pagamento agora. Tente novamente em instantes.' }, 502);
  }
});

