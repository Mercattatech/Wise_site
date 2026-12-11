import crypto from 'node:crypto';
import { query } from './db.js';

// ---------- senhas (scrypt, sem dependências nativas) ----------
const N = 16384, R = 8, P = 1, KEYLEN = 64;

const scrypt = (pw, salt, n = N, r = R, p = P) =>
  new Promise((res, rej) => crypto.scrypt(pw, salt, KEYLEN, { N: n, r, p, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? rej(e) : res(k))));

export async function hashSenha(senha) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(senha.normalize('NFKC'), salt);
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export async function confereSenha(senha, armazenado) {
  try {
    const [alg, n, r, p, salt, hash] = String(armazenado).split('$');
    if (alg !== 'scrypt') return false;
    const esperado = Buffer.from(hash, 'base64');
    const obtido = await scrypt(senha.normalize('NFKC'), Buffer.from(salt, 'base64'), +n, +r, +p);
    return esperado.length === obtido.length && crypto.timingSafeEqual(esperado, obtido);
  } catch {
    return false;
  }
}
// Hash descartável para gastar o mesmo tempo quando o e-mail não existe (evita revelar quem é admin).
export const HASH_FALSO = `scrypt$${N}$${R}$${P}$${Buffer.alloc(16).toString('base64')}$${Buffer.alloc(KEYLEN).toString('base64')}`;

export function senhaForte(s) {
  return typeof s === 'string' && s.length >= 10 && s.length <= 200;
}

// ---------- sessões ----------
const COOKIE = 'wm_sid';
const DURACAO_MS = 12 * 60 * 60 * 1000; // 12 horas
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const emProducao = () => process.env.NODE_ENV === 'production';

function lerCookie(req, nome) {
  const h = req.headers.cookie || '';
  for (const parte of h.split(';')) {
    const i = parte.indexOf('=');
    if (i > 0 && parte.slice(0, i).trim() === nome) return decodeURIComponent(parte.slice(i + 1).trim());
  }
  return null;
}

export async function criarSessao(req, res, adminId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expira = new Date(Date.now() + DURACAO_MS);
  await query(
    'insert into sessoes (token_hash, admin_id, expira_em, ip, user_agent) values ($1,$2,$3,$4,$5)',
    [sha(token), adminId, expira, req.ip, String(req.headers['user-agent'] || '').slice(0, 300)],
  );
  await query('update admins set ultimo_login = now() where id = $1', [adminId]);
  res.cookie(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: emProducao(), path: '/', maxAge: DURACAO_MS,
  });
}

export async function encerrarSessao(req, res) {
  const t = lerCookie(req, COOKIE);
  if (t) await query('delete from sessoes where token_hash = $1', [sha(t)]);
  res.clearCookie(COOKIE, { path: '/' });
}

// Preenche req.admin ({ id, email }) quando há sessão válida.
export async function carregarSessao(req, _res, next) {
  req.admin = null;
  try {
    const t = lerCookie(req, COOKIE);
    if (t) {
      const { rows } = await query(
        `select a.id, a.email from sessoes s join admins a on a.id = s.admin_id
         where s.token_hash = $1 and s.expira_em > now()`,
        [sha(t)],
      );
      if (rows[0]) req.admin = rows[0];
    }
    next();
  } catch (e) {
    next(e);
  }
}

export function exigirAdmin(req, res, next) {
  if (!req.admin) return res.status(401).json({ error: 'Faça login para continuar.' });
  next();
}

export async function encerrarOutrasSessoes(adminId, manterToken) {
  await query('delete from sessoes where admin_id = $1 and token_hash <> $2', [adminId, manterToken ? sha(manterToken) : '']);
}
export const tokenDaRequisicao = (req) => lerCookie(req, COOKIE);

export const limparSessoesExpiradas = () => query('delete from sessoes where expira_em < now()');

// ---------- proteção contra CSRF ----------
// Cookies são SameSite=Lax; além disso, toda escrita precisa vir do próprio site (Origin/Referer).
export function mesmaOrigem(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const permitidos = new Set([req.headers.host]);
  if (process.env.PUBLIC_URL) {
    try { permitidos.add(new URL(process.env.PUBLIC_URL).host); } catch { /* ignora */ }
  }
  const origem = req.headers.origin || req.headers.referer;
  try {
    if (origem && permitidos.has(new URL(origem).host)) return next();
  } catch { /* cai no erro abaixo */ }
  res.status(403).json({ error: 'Origem não permitida.' });
}

// ---------- criptografia de segredos (chave do Asaas) ----------
function chaveMestra() {
  const k = process.env.ENCRYPTION_KEY || '';
  if (k.length < 32) return null;
  return crypto.createHash('sha256').update(k).digest();
}
export const criptografiaAtiva = () => !!chaveMestra();

export function cifrar(texto) {
  const key = chaveMestra();
  if (!key) throw new Error('ENCRYPTION_KEY ausente ou curta demais (mínimo 32 caracteres).');
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const dados = Buffer.concat([c.update(texto, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), dados].map((b) => b.toString('base64')).join('.');
}

export function decifrar(blob) {
  const key = chaveMestra();
  if (!key) throw new Error('ENCRYPTION_KEY ausente.');
  const [iv, tag, dados] = String(blob).split('.').map((b) => Buffer.from(b, 'base64'));
  const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(dados), d.final()]).toString('utf8');
}
