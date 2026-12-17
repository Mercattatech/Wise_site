import crypto from 'node:crypto';
import express, { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { query } from '../db.js';
import { cifrar, criptografiaAtiva, decifrar, exigirAdmin } from '../security.js';
import { kpis, lerPublicacao, serie } from '../doacoes.js';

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
    const { rows } = await query("select nome, ambiente, ultimos4, atualizado_em, atualizado_por from integracoes where nome in ('asaas','asaas_webhook')");
    const d = rows.find((r) => r.nome === 'asaas');
    const w = rows.find((r) => r.nome === 'asaas_webhook');
    res.set('Cache-Control', 'no-store');
    res.json({
      configurada: !!d, ambiente: d?.ambiente ?? null, ultimos4: d?.ultimos4 ?? null,
      atualizado_em: d?.atualizado_em ?? null, atualizado_por: d?.atualizado_por ?? null,
      criptografiaAtiva: criptografiaAtiva(),
      webhookConfigurado: !!w, webhookUltimos4: w?.ultimos4 ?? null, webhookAtualizadoEm: w?.atualizado_em ?? null,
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

// Token do webhook (o mesmo "Token de autenticação" cadastrado no Asaas, 32 a 255 caracteres)
admin.put('/webhook', async (req, res, next) => {
  try {
    if (!criptografiaAtiva()) return res.status(503).json({ error: 'O servidor ainda não tem a variável ENCRYPTION_KEY.' });
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    if (token.length < 32 || token.length > 255 || /\s/.test(token)) {
      return res.status(400).json({ error: 'O token do webhook precisa ter de 32 a 255 caracteres, sem espaços (é o mesmo que você cadastrou no Asaas).' });
    }
    await query(
      `insert into integracoes (nome, ambiente, segredo_cifrado, ultimos4, atualizado_em, atualizado_por)
       values ('asaas_webhook', 'production', $1, $2, now(), $3)
       on conflict (nome) do update set segredo_cifrado = excluded.segredo_cifrado, ultimos4 = excluded.ultimos4,
         atualizado_em = now(), atualizado_por = excluded.atualizado_por`,
      [cifrar(token), token.slice(-4), req.admin.email],
    );
    res.json({ ok: true, ultimos4: token.slice(-4) });
  } catch (e) { next(e); }
});

admin.delete('/webhook', async (_req, res, next) => {
  try { await query("delete from integracoes where nome = 'asaas_webhook'"); res.json({ ok: true }); } catch (e) { next(e); }
});

// Painel: totais e série por dia / mês / ano
admin.get('/resumo', async (req, res, next) => {
  try {
    const agrupar = ['dia', 'mes', 'ano'].includes(req.query.agrupar) ? req.query.agrupar : 'mes';
    res.set('Cache-Control', 'no-store');
    res.json({ agrupar, serie: await serie(agrupar, req.query.n), kpis: await kpis() });
  } catch (e) { next(e); }
});

// O administrador decide se o resumo aparece na Transparência
admin.get('/publicacao', async (_req, res, next) => {
  try { res.set('Cache-Control', 'no-store'); res.json(await lerPublicacao()); } catch (e) { next(e); }
});
admin.put('/publicacao', async (req, res, next) => {
  try {
    const ativo = req.body?.ativo === true;
    const mostrarDia = req.body?.mostrarDia === true;
    await query(
      `insert into transparencia (colecao, id, data, updated_by) values ('transp', 'doacoes', $1, $2)
       on conflict (colecao, id) do update set data = excluded.data, updated_at = now(), updated_by = excluded.updated_by`,
      [JSON.stringify({ ativo, mostrarDia }), req.admin.id],
    );
    res.json(await lerPublicacao());
  } catch (e) { next(e); }
});

// Doações recebidas (alimentadas pelo webhook)
admin.get('/doacoes', async (_req, res, next) => {
  try {
    const { rows } = await query(
      `select id, status, valor, valor_liquido, forma, recorrente, link_fatura, criada_em, paga_em, atualizado_em
       from doacoes order by coalesce(paga_em, criada_em, atualizado_em) desc limit 100`);
    const t = await query(
      `select coalesce(sum(valor) filter (where status in ('RECEIVED','CONFIRMED','RECEIVED_IN_CASH')),0)::float as total,
              count(*) filter (where status in ('RECEIVED','CONFIRMED','RECEIVED_IN_CASH'))::int as pagas,
              count(*) filter (where status = 'PENDING')::int as pendentes from doacoes`);
    res.set('Cache-Control', 'no-store');
    res.json({ doacoes: rows.map((r) => ({ ...r, valor: Number(r.valor), valor_liquido: r.valor_liquido == null ? null : Number(r.valor_liquido) })), resumo: t.rows[0] });
  } catch (e) { next(e); }
});

// ---------- público: cria o link de pagamento de uma doação ----------
export const checkout = Router();
const limite = rateLimit({
  windowMs: 10 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Muitas tentativas. Aguarde alguns minutos.' },
});
const MIN = 10, MAX = 50000; // R$ 10 é o mínimo do Asaas para PIX e boleto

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
      const motivo = resp.status === 400 && Array.isArray(d.errors) && typeof d.errors[0]?.description === 'string' ? d.errors[0].description : '';
      if (motivo) return res.status(400).json({ error: motivo.slice(0, 200) });
      return res.status(502).json({ error: 'Não foi possível iniciar o pagamento agora. Tente novamente em instantes.' });
    }
    res.json({ url: d.url });
  } catch (e) {
    console.error('Falha ao falar com o Asaas:', e.message);
    res.status(502).json({ error: 'Não foi possível iniciar o pagamento agora. Tente novamente em instantes.' });
  }
});

// ---------- público: doação por PIX com QR Code gerado no Asaas (sem cadastro do doador) ----------
// Usa o QR Code estático do Asaas: valor fixo, uso único, validade curta. Quando alguém paga, o Asaas
// registra a cobrança e avisa o webhook, então a doação entra no painel como as demais.
export const pix = Router();
const limitePix = rateLimit({
  windowMs: 10 * 60 * 1000, limit: 12, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Muitas tentativas. Aguarde alguns minutos.' },
});
let chavePixCache = { chave: '', itens: null, ate: 0 };

// Chaves Pix ativas da conta Asaas, na ordem de preferência (aleatória/EVP, CNPJ, e-mail, telefone, CPF)
async function chavesPix(c) {
  if (chavePixCache.chave === c.chave && chavePixCache.itens && chavePixCache.ate > Date.now()) return chavePixCache.itens;
  const r = await fetch(`${baseDe(c.ambiente)}/pix/addressKeys?status=ACTIVE&limit=20`, {
    headers: { access_token: c.chave, 'User-Agent': 'wisemadness-site' }, signal: AbortSignal.timeout(10000),
  });
  const d = await r.json().catch(() => ({}));
  const itens = Array.isArray(d.data) ? d.data : [];
  if (!r.ok || !itens.length) {
    console.error('Asaas chaves Pix:', r.status, JSON.stringify(d).slice(0, 300)); // sem a chave de API
    return [];
  }
  const ordem = ['EVP', 'CNPJ', 'EMAIL', 'PHONE', 'CPF'];
  itens.sort((x, y) => ordem.indexOf(x.type) - ordem.indexOf(y.type));
  console.log('Asaas chaves Pix ativas:', itens.map((k) => `${k.type}/${String(k.id).slice(0, 8)}`).join(', '));
  chavePixCache = { chave: c.chave, itens, ate: Date.now() + 10 * 60 * 1000 };
  return itens;
}

async function criarQrEstatico(c, addressKey, valor, expira) {
  const resp = await fetch(`${baseDe(c.ambiente)}/pix/qrCodes/static`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', access_token: c.chave, 'User-Agent': 'wisemadness-site' },
    body: JSON.stringify({
      addressKey, value: valor, format: 'ALL', allowsMultiplePayments: false,
      description: 'Doação · Associação Wise Madness',
      expirationDate: expira.toISOString().slice(0, 19).replace('T', ' '),
    }),
    signal: AbortSignal.timeout(15000),
  });
  return { resp, d: await resp.json().catch(() => ({})) };
}

pix.post('/', limitePix, async (req, res, next) => {
  try {
    const valor = Math.round(Number(req.body?.valor) * 100) / 100;
    if (!Number.isFinite(valor) || valor < MIN || valor > MAX) {
      return res.status(400).json({ error: `Informe um valor entre R$ ${MIN} e R$ ${MAX.toLocaleString('pt-BR')}.` });
    }
    const c = await credenciais();
    if (!c) return res.status(503).json({ error: 'Pagamento ainda não configurado.' });
    const chaves = await chavesPix(c);
    if (!chaves.length) return res.status(503).json({ error: 'A conta do Asaas ainda não tem uma chave Pix ativa. Cadastre uma no Asaas (Pix → Minhas chaves).' });

    const expira = new Date(Date.now() + 60 * 60 * 1000);
    // O Asaas aceita o valor da chave; se ele não reconhecer, tentamos com o id (e depois a próxima chave).
    const candidatos = [];
    for (const k of chaves) { if (k.key) candidatos.push(k.key); if (k.id) candidatos.push(k.id); }
    let ultimo = null;
    for (const addressKey of [...new Set(candidatos)].slice(0, 6)) {
      const { resp, d } = await criarQrEstatico(c, addressKey, valor, expira);
      if (resp.ok && d.payload && d.encodedImage) {
        return res.json({ qr: `data:image/png;base64,${d.encodedImage}`, payload: d.payload, valor, expira: expira.toISOString() });
      }
      ultimo = { status: resp.status, d };
      console.error('Asaas PIX respondeu', resp.status, JSON.stringify(d).slice(0, 300), '| tentou', String(addressKey).slice(0, 8) + '…');
      const naoAchou = resp.status === 400 && /chave pix n[aã]o encontrada/i.test(d?.errors?.[0]?.description || '');
      if (!naoAchou) break; // outro tipo de erro: tentar outra chave não adianta
    }
    const motivo = ultimo && ultimo.status === 400 && Array.isArray(ultimo.d.errors) && typeof ultimo.d.errors[0]?.description === 'string' ? ultimo.d.errors[0].description : '';
    res.status(motivo ? 400 : 502).json({ error: motivo ? motivo.slice(0, 200) : 'Não foi possível gerar o PIX agora. Tente novamente em instantes.' });
  } catch (e) {
    console.error('Falha ao gerar PIX:', e.message);
    res.status(502).json({ error: 'Não foi possível gerar o PIX agora. Tente novamente em instantes.' });
  }
});

// ---------- público: o Asaas avisa aqui quando um pagamento muda de situação ----------
// Autenticado pelo cabeçalho "asaas-access-token", que precisa ser igual ao token cadastrado no painel.
export const webhook = Router();
const hash = (t) => crypto.createHash('sha256').update(String(t)).digest();
const pagos = new Set(['RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH']);

webhook.post('/', express.json({ limit: '1mb' }), async (req, res, next) => {
  try {
    if (!criptografiaAtiva()) return res.status(401).json({ error: 'Não autorizado.' });
    const { rows } = await query("select segredo_cifrado from integracoes where nome = 'asaas_webhook'");
    const recebido = req.headers['asaas-access-token'];
    // Compara hashes de mesmo tamanho (tempo constante); sem token configurado, nada é aceito.
    if (!rows[0] || typeof recebido !== 'string' || !crypto.timingSafeEqual(hash(recebido), hash(decifrar(rows[0].segredo_cifrado)))) {
      return res.status(401).json({ error: 'Não autorizado.' });
    }
    const p = req.body?.payment;
    const evento = String(req.body?.event || '').slice(0, 60);
    // Eventos que não são de cobrança (assinatura, conta...) são aceitos e ignorados.
    if (!p || !p.id || !/^[A-Za-z0-9_-]{3,80}$/.test(String(p.id))) return res.json({ ok: true, ignorado: true });
    const data = (v) => (v && !Number.isNaN(Date.parse(v)) ? new Date(v) : null);
    await query(
      `insert into doacoes (id, evento, status, valor, valor_liquido, forma, recorrente, assinatura_id, cliente_id, link_fatura, criada_em, paga_em, atualizado_em)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12, now())
       on conflict (id) do update set evento = excluded.evento, status = excluded.status, valor = excluded.valor,
         valor_liquido = excluded.valor_liquido, forma = excluded.forma, recorrente = excluded.recorrente,
         assinatura_id = excluded.assinatura_id, cliente_id = excluded.cliente_id, link_fatura = excluded.link_fatura,
         criada_em = coalesce(doacoes.criada_em, excluded.criada_em),
         paga_em = coalesce(excluded.paga_em, doacoes.paga_em), atualizado_em = now()`,
      [
        p.id, evento, String(p.status || '').slice(0, 40), Number(p.value) || 0, p.netValue == null ? null : Number(p.netValue),
        String(p.billingType || '').slice(0, 20) || null, !!p.subscription, p.subscription ? String(p.subscription).slice(0, 80) : null,
        p.customer ? String(p.customer).slice(0, 80) : null, p.invoiceUrl ? String(p.invoiceUrl).slice(0, 500) : null,
        data(p.dateCreated), pagos.has(p.status) ? data(p.confirmedDate || p.paymentDate || p.clientPaymentDate) || new Date() : null,
      ],
    );
    res.json({ ok: true });
  } catch (e) { next(e); }
});
