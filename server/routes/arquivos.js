import { Router } from 'express';
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { query } from '../db.js';
import { exigirAdmin } from '../security.js';

export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || './data/uploads');
const MAX = 20 * 1024 * 1024;
const TIPOS = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };

const slug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

// Confere os primeiros bytes: a extensão sozinha não prova o tipo do arquivo.
function assinaturaOk(ext, b) {
  if (ext === 'pdf') return b.subarray(0, 5).toString('latin1') === '%PDF-';
  if (ext === 'png') return b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (ext === 'jpg' || ext === 'jpeg') return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (ext === 'webp') return b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP';
  return false;
}

const r = Router();
const NOME_OK = /^[a-z0-9][a-z0-9._-]{0,150}$/;

r.get('/', exigirAdmin, async (_req, res, next) => {
  try {
    const { rows } = await query('select nome, tipo, tamanho, criado_em from arquivos order by criado_em asc');
    const assets = rows.map((o) => ({ id: o.nome, url: `/arquivos/${o.nome}`, contentType: o.tipo, sizeBytes: Number(o.tamanho), createdAt: o.criado_em }));
    res.json({ assets, usage: { files: assets.length, bytes: assets.reduce((s, a) => s + a.sizeBytes, 0), maxBytes: 1024 * 1048576 } });
  } catch (e) { next(e); }
});

// Envio: corpo bruto do arquivo + cabeçalho X-Filename (URL-encoded)
r.post('/', exigirAdmin, express.raw({ type: () => true, limit: MAX }), async (req, res, next) => {
  try {
    const original = decodeURIComponent(String(req.headers['x-filename'] || 'arquivo'));
    const ext = (original.split('.').pop() || '').toLowerCase();
    const buf = req.body;
    if (!TIPOS[ext]) return res.status(400).json({ error: 'Tipo de arquivo não permitido. Use PDF, PNG, JPG ou WebP.' });
    if (!Buffer.isBuffer(buf) || !buf.length) return res.status(400).json({ error: 'Arquivo vazio.' });
    if (!assinaturaOk(ext, buf)) return res.status(400).json({ error: 'O conteúdo do arquivo não corresponde ao tipo informado.' });
    const nome = `${new Date().toISOString().slice(0, 10)}-${crypto.randomBytes(4).toString('hex')}-${slug(original.replace(/\.[^.]+$/, '')) || 'arquivo'}.${ext}`;
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, nome), buf, { flag: 'wx', mode: 0o644 });
    await query('insert into arquivos (nome, tipo, tamanho, enviado_por) values ($1,$2,$3,$4)', [nome, TIPOS[ext], buf.length, req.admin.id]);
    res.json({ url: `/arquivos/${nome}`, assetId: nome, sizeBytes: buf.length });
  } catch (e) {
    if (e.type === 'entity.too.large') return res.status(413).json({ error: 'Arquivo grande demais (máximo 20 MB).' });
    next(e);
  }
});

r.delete('/:nome', exigirAdmin, async (req, res, next) => {
  try {
    const nome = req.params.nome;
    if (!NOME_OK.test(nome)) return res.status(400).json({ error: 'Arquivo inválido.' });
    await query('delete from arquivos where nome = $1', [nome]);
    await fs.rm(path.join(UPLOAD_DIR, nome), { force: true });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default r;
