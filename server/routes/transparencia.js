import { Router } from 'express';
import { query } from '../db.js';
import { exigirAdmin } from '../security.js';
import { kpis, lerPublicacao, serie } from '../doacoes.js';
import { limparCacheSeo } from '../seo.js';

const r = Router();
// Coleções da Transparência e do conteúdo editável do site (mesma tabela, mesmas regras: leitura pública, escrita só admin).
const COLECOES = new Set(['parcerias', 'documentos', 'contas', 'dirigentes', 'unidades', 'transp',
  'site', 'stats', 'timeline', 'servicos', 'projetos', 'acontece', 'parceiros', 'faq']);
const SO_EDITAR = new Set(['transp', 'site']); // documentos únicos: não podem ser apagados
const ID_OK = /^[A-Za-z0-9._-]{1,80}$/;

// Leitura pública de toda a Transparência
r.get('/', async (_req, res, next) => {
  try {
    const { rows } = await query('select colecao, id, data from transparencia');
    res.set('Cache-Control', 'no-cache');
    res.json(rows);
  } catch (e) { next(e); }
});

// Resumo público das doações: só aparece se o administrador ativou. Nunca expõe doador, só totais.
r.get('/doacoes', async (_req, res, next) => {
  try {
    res.set('Cache-Control', 'no-cache');
    const cfg = await lerPublicacao();
    if (!cfg.ativo) return res.json({ ativo: false });
    const k = await kpis();
    res.json({
      ativo: true, mostrarDia: cfg.mostrarDia, atualizadoEm: new Date().toISOString(),
      total: k.total, pagas: k.pagas, anos: await serie('ano'), meses: await serie('mes', 24),
      dias: cfg.mostrarDia ? await serie('dia', 60) : null,
    });
  } catch (e) { next(e); }
});

// Criar/alterar (somente admin)
r.put('/:colecao/:id', exigirAdmin, async (req, res, next) => {
  try {
    const { colecao, id } = req.params;
    const data = req.body?.data;
    if (!COLECOES.has(colecao) || !ID_OK.test(id)) return res.status(400).json({ error: 'Item inválido.' });
    if (!data || typeof data !== 'object' || Array.isArray(data)) return res.status(400).json({ error: 'Dados inválidos.' });
    delete data.id;
    await query(
      `insert into transparencia (colecao, id, data, updated_by) values ($1,$2,$3,$4)
       on conflict (colecao, id) do update set data = excluded.data, updated_at = now(), updated_by = excluded.updated_by`,
      [colecao, id, JSON.stringify(data), req.admin.id],
    );
    limparCacheSeo();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

r.delete('/:colecao/:id', exigirAdmin, async (req, res, next) => {
  try {
    const { colecao, id } = req.params;
    if (!COLECOES.has(colecao) || SO_EDITAR.has(colecao) || !ID_OK.test(id)) return res.status(400).json({ error: 'Item inválido.' });
    await query('delete from transparencia where colecao = $1 and id = $2', [colecao, id]);
    limparCacheSeo();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default r;
