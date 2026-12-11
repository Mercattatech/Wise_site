import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { query } from '../db.js';
import {
  HASH_FALSO, confereSenha, criarSessao, encerrarOutrasSessoes, encerrarSessao,
  exigirAdmin, hashSenha, senhaForte, tokenDaRequisicao,
} from '../security.js';

const r = Router();

const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { error: 'Muitas tentativas. Aguarde alguns minutos.' },
});

r.get('/me', (req, res) => {
  res.json({ admin: !!req.admin, email: req.admin ? req.admin.email : '' });
});

r.post('/login', limiteLogin, async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 200);
    const senha = String(req.body?.password || '').slice(0, 200);
    const { rows } = await query('select id, email, senha_hash from admins where email = $1', [email]);
    const adm = rows[0];
    // Sempre calcula o hash, exista o e-mail ou não (tempo de resposta igual).
    const ok = await confereSenha(senha, adm ? adm.senha_hash : HASH_FALSO);
    if (!adm || !ok) return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    await criarSessao(req, res, adm.id);
    res.json({ admin: true, email: adm.email });
  } catch (e) { next(e); }
});

r.post('/logout', async (req, res, next) => {
  try { await encerrarSessao(req, res); res.json({ ok: true }); } catch (e) { next(e); }
});

// Troca de senha de quem está logado. Encerra as demais sessões.
r.post('/senha', exigirAdmin, limiteLogin, async (req, res, next) => {
  try {
    const atual = String(req.body?.atual || '');
    const nova = req.body?.nova;
    if (!senhaForte(nova)) return res.status(400).json({ error: 'A nova senha precisa ter pelo menos 10 caracteres.' });
    const { rows } = await query('select senha_hash from admins where id = $1', [req.admin.id]);
    if (!rows[0] || !(await confereSenha(atual, rows[0].senha_hash))) {
      return res.status(400).json({ error: 'A senha atual está incorreta.' });
    }
    if (atual === nova) return res.status(400).json({ error: 'A nova senha precisa ser diferente da anterior.' });
    await query('update admins set senha_hash = $1 where id = $2', [await hashSenha(nova), req.admin.id]);
    await encerrarOutrasSessoes(req.admin.id, tokenDaRequisicao(req));
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default r;
