import pg from 'pg';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const DB_DIR = path.resolve(here, '..', 'db');

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Defina DATABASE_URL (ex.: postgres://usuario:senha@host:5432/banco).');
  process.exit(1);
}

// DATABASE_SSL=true liga TLS (use se o Postgres não estiver na mesma rede privada do app).
const ssl = /^(1|true|require)$/i.test(process.env.DATABASE_SSL || '') ? { rejectUnauthorized: false } : undefined;

export const pool = new pg.Pool({ connectionString: url, ssl, max: 10, idleTimeoutMillis: 30000 });
pool.on('error', (e) => console.error('Erro no pool do Postgres:', e.message));

export const query = (text, params) => pool.query(text, params);

// Executa db/*.sql em ordem, uma única vez cada (controle em schema_migrations).
export async function migrate() {
  const client = await pool.connect();
  try {
    await client.query('select pg_advisory_lock(727001)');
    await client.query(`create table if not exists schema_migrations (nome text primary key, aplicada_em timestamptz not null default now())`);
    const files = (await fs.readdir(DB_DIR)).filter((f) => f.endsWith('.sql')).sort();
    for (const f of files) {
      const { rowCount } = await client.query('select 1 from schema_migrations where nome = $1', [f]);
      if (rowCount) continue;
      const sql = await fs.readFile(path.join(DB_DIR, f), 'utf8');
      try {
        await client.query('begin');
        await client.query(sql);
        await client.query('insert into schema_migrations (nome) values ($1)', [f]);
        await client.query('commit');
        console.log(`Migração aplicada: ${f}`);
      } catch (e) {
        await client.query('rollback');
        throw new Error(`Falha na migração ${f}: ${e.message}`);
      }
    }
  } finally {
    await client.query('select pg_advisory_unlock(727001)').catch(() => {});
    client.release();
  }
}
