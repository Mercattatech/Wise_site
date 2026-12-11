import { Router } from 'express';
import crypto from 'node:crypto';
import rateLimit from 'express-rate-limit';
import { query } from '../db.js';
import { exigirAdmin } from '../security.js';

const r = Router();
const TIPOS = ['Elogio', 'Sugestão', 'Solicitação', 'Reclamação', 'Denúncia'];
const STATUS = ['Nova', 'Em análise', 'Respondida', 'Encaminhada'];

const limiteEnvio = rateLimit({
  windowMs: 60 * 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Muitos envios seguidos. Tente de novo mais tarde ou ligue para (14) 3208-7400.' },
});

const dataSP = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })
  .format(new Date()).replaceAll('-', '');

// Envio público
r.post('/', limiteEnvio, async (req, res, next) => {
  try {
    const b = req.body || {};
    const msg = String(b.msg || '').trim();
    const anonimo = b.anonimo === true;
    if (!TIPOS.includes(b.tipo)) return res.status(400).json({ error: 'Tipo inválido.' });
    if (!msg || msg.length > 5000) return res.status(400).json({ error: 'Mensagem inválida.' });
    const nome = anonimo ? '' : String(b.nome || '').trim().slice(0, 200);
    const contato = anonimo ? '' : String(b.contato || '').trim().slice(0, 200);
    for (let i = 0; i < 5; i++) {
      const protocolo = `WM-${dataSP()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      try {
        await query(
          'insert into ouvidoria (protocolo, tipo, anonimo, nome, contato, msg) values ($1,$2,$3,$4,$5,$6)',
          [protocolo, b.tipo, anonimo, nome, contato, msg],
        );
        return res.json({ protocolo });
      } catch (e) {
        if (e.code !== '23505') throw e; // só repete se o protocolo colidiu
      }
    }
    res.status(500).json({ error: 'Não foi possível registrar agora.' });
  } catch (e) { next(e); }
});

// Somente admin: ler e responder
r.get('/', exigirAdmin, async (_req, res, next) => {
  try {
    const { rows } = await query('select * from ouvidoria order by criado_em desc');
    res.set('Cache-Control', 'no-store');
    res.json(rows);
  } catch (e) { next(e); }
});

r.patch('/:id', exigirAdmin, async (req, res, next) => {
  try {
    const { status, resposta } = req.body || {};
    if (!STATUS.includes(status) || typeof resposta !== 'string' || resposta.length > 10000) {
      return res.status(400).json({ error: 'Dados inválidos.' });
    }
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) return res.status(400).json({ error: 'Item inválido.' });
    await query('update ouvidoria set status = $1, resposta = $2, atualizado_em = now() where id = $3', [status, resposta, req.params.id]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default r;
