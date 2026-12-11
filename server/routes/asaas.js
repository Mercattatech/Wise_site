import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { query } from '../db.js';
import { cifrar, criptografiaAtiva, decifrar, exigirAdmin } from '../security.js';

// Integração com o Asaas. A chave nunca é devolvida ao navegador: fica criptografada no banco
// (AES-256-GCM, chave mestra = variável ENCRYPTION_KEY do servidor).

const FORMATO = /^\$aact_[A-Za-z0-9_.:=+/-]{20,300}$/;
const baseDe = (amb) => (amb === 'sandbox' ? 'https://api-sandbox.asaas.com/v3' : 'https://api.asaas.com/v3');

async function testarNoAsaas(chave, ambiente) {
  try {
    const r = await fetch(`${baseDe(ambiente)}/finance/balance`, {
      headers: { access_token: chave, 'User-Agent': 'wisemadness-site' }, signal: AbortSignal.timeout(10000),
    });
    return r.ok;
  } catch { return false; }
}

async function credenciais() {
  if (criptografiaAtiva()) {
    const { rows } = await query("select segredo_cifrado, ambiente from integracoes where nome = 'asaas'");
    if (rows[0]) return { chave: decifrar(rows[0].segredo_cifrado), ambiente: rows[0].ambiente };
  }
  // Reserva opcional por variável de ambiente
  if (process.env.ASAAS_API_KEY) return { chave: process.env.ASAAS_API_KEY, ambiente: process.env.ASAAS_ENV === 'sandbox' ? 'sandbox' : 'production' };
  return null;
}

// ---------- administração (painel #adm-doacoes) ----------
export const admin = Router();
admin.use(exigirAdmin);

admin.get('/', async (_req, res, next) => {
  try {
    const { rows } = await query("select ambiente, ultimos4, atualizado_em, atualizado_por from integracoes where nome = 'asaas'");
    const d = rows[0];
    res.set('Cache-Control', 'no-store');
    res.json({
      configurada: !!d, ambiente: d?.ambiente ?? null, ultimos4: d?.ultimos4 ?? null,
      atualizado_em: d?.atualizado_em ?? null, atualizado_por: d?.atualizado_por ?? null,
      criptografiaAtiva: criptografiaAtiva(),
    });
  } catch (e) { next(e); }
});

admin.put('/', async (req, res, next) => {
  try {
    if (!criptografiaAtiva()) {
      return res.status(503).json({ error: 'O servidor ainda não tem a variável ENCRYPTION_KEY (mínimo 32 caracteres). Defina no Coolify e reinicie.' });
    }
    const chave = typeof req.body?.chave === 'string' ? req.body.chave.trim() : '';
    if (!FORMATO.test(chave)) return res.status(400).json({ error: 'Esta não parece uma chave de API do Asaas (ela começa com $aact_).' });
    const ambiente = chave.startsWith('$aact_hmlg_') ? 'sandbox' : 'production';
    if (!(await testarNoAsaas(chave, ambiente))) {
      return res.status(400).json({ error: 'O Asaas recusou esta chave. Confira se copiou inteira e se não foi desativada.' });
    }
    await query(
      `insert into integracoes (nome, ambiente, segredo_cifrado, ultimos4, atualizado_em, atualizado_por)
       values ('asaas', $1, $2, $3, now(), $4)
       on conflict (nome) do update set ambiente = excluded.ambiente, segredo_cifrado = excluded.segredo_cifrado,
         ultimos4 = excluded.ultimos4, atualizado_em = now(), atualizado_por = excluded.atualizado_por`,
      [ambiente, cifrar(chave), chave.slice(-4), req.admin.email],
    );
    res.json({ ok: true, ambiente, ultimos4: chave.slice(-4) });
  } catch (e) { next(e); }
});

admin.post('/testar', async (_req, res, next) => {
  try {
    const c = await credenciais();
    if (!c) return res.status(404).json({ error: 'Nenhuma chave configurada.' });
    res.json({ ok: await testarNoAsaas(c.chave, c.ambiente), ambiente: c.ambiente });
  } catch (e) { next(e); }
});

admin.delete('/', async (_req, res, next) => {
  try { await query("delete from integracoes where nome = 'asaas'"); res.json({ ok: true }); } catch (e) { next(e); }
});

// ---------- público: cria o link de pagamento de uma doação ----------
export const checkout = Router();
const limite = rateLimit({
  windowMs: 10 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Muitas tentativas. Aguarde alguns minutos.' },
});
const MIN = 5, MAX = 50000;

checkout.post('/', limite, async (req, res, next) => {
  try {
    const valor = Math.round(Number(req.body?.valor) * 100) / 100;
    if (!Number.isFinite(valor) || valor < MIN || valor > MAX) {
      return res.status(400).json({ error: `Informe um valor entre R$ ${MIN} e R$ ${MAX.toLocaleString('pt-BR')}.` });
    }
    const mensal = req.body?.frequencia === 'mensal';
    const c = await credenciais();
    if (!c) return res.status(503).json({ error: 'Pagamento ainda não configurado.' });

    const corpo = {
      name: mensal ? 'Doação mensal · Associação Wise Madness' : 'Doação · Associação Wise Madness',
      description: 'Sua doação mantém as oficinas, a alimentação e o acolhimento de crianças e adolescentes em Bauru.',
      value: valor, billingType: 'UNDEFINED', chargeType: mensal ? 'RECURRENT' : 'DETACHED',
      dueDateLimitDays: 3, notificationEnabled: true,
    };
    if (mensal) corpo.subscriptionCycle = 'MONTHLY';

    const resp = await fetch(`${baseDe(c.ambiente)}/paymentLinks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', access_token: c.chave, 'User-Agent': 'wisemadness-site' },
      body: JSON.stringify(corpo), signal: AbortSignal.timeout(15000),
    });
    const d = await resp.json().catch(() => ({}));
    if (!resp.ok || !d.url) {
      console.error('Asaas respondeu', resp.status, JSON.stringify(d).slice(0, 500)); // sem a chave
      return res.status(502).json({ error: 'Não foi possível iniciar o pagamento agora. Tente novamente em instantes.' });
    }
    res.json({ url: d.url });
  } catch (e) {
    console.error('Falha ao falar com o Asaas:', e.message);
    res.status(502).json({ error: 'Não foi possível iniciar o pagamento agora. Tente novamente em instantes.' });
  }
});
