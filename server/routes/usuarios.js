import { Router } from 'express';
import crypto from 'node:crypto';
import { query } from '../db.js';
import { exigirAdmin, hashSenha, senhaForte } from '../security.js';

// Gestão dos administradores do painel. Tudo exige administrador logado.
// A senha só aparece uma vez, na resposta de criar/redefinir: o banco guarda apenas o hash.
const r = Router();
r.use(exigirAdmin);

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const gerarSenha = () => crypto.randomBytes(12).toString('base64url'); // 16 caracteres

r.get('/', async (_req, res, next) => {
  try {
    const { rows } = await query('select id, email, criado_em, ultimo_login from admins order by criado_em');
    res.json(rows);
  } catch (e) { next(e); }
});

r.post('/', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 200);
    if (!EMAIL_OK.test(email)) return res.status(400).json({ error: 'Informe um e-mail válido.' });
    let senha = req.body?.senha;
    const gerada = !senha;
    if (gerada) senha = gerarSenha();
    else if (!senhaForte(senha)) return res.status(400).json({ error: 'A senha precisa ter pelo menos 10 caracteres.' });
    try {
      await query('insert into admins (email, senha_hash) values ($1, $2)', [email, await hashSenha(senha)]);
    } catch (e) {
      if (e.code === '23505') return res.status(409).json({ error: 'Este e-mail já é administrador.' });
      throw e;
    }
    res.set('Cache-Control', 'no-store');
    res.json({ ok: true, email, senha: gerada ? senha : undefined });
  } catch (e) { next(e); }
});

// Redefine a senha de outro administrador (gera uma nova e encerra as sessões dele)
r.post('/:id/senha', async (req, res, next) => {
  try {
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) return res.status(400).json({ error: 'Usuário inválido.' });
    const senha = gerarSenha();
    const u = await query('update admins set senha_hash = $1 where id = $2 returning email', [await hashSenha(senha), req.params.id]);
    if (!u.rowCount) return res.status(404).json({ error: 'Usuário não encontrado.' });
    await query('delete from sessoes where admin_id = $1', [req.params.id]);
    res.set('Cache-Control', 'no-store');
    res.json({ ok: true, email: u.rows[0].email, senha });
  } catch (e) { next(e); }
});

r.delete('/:id', async (req, res, next) => {
  try {
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) return res.status(400).json({ error: 'Usuário inválido.' });
    if (req.params.id === req.admin.id) return res.status(400).json({ error: 'Você não pode remover o seu próprio acesso.' });
    const n = await query('select count(*)::int as n from admins');
    if (n.rows[0].n <= 1) return res.status(400).json({ error: 'É preciso manter pelo menos um administrador.' });
    await query('delete from admins where id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default r;
