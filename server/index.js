import express from 'express';
import helmet from 'helmet';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { migrate, pool, query } from './db.js';
import { carregarSessao, hashSenha, limparSessoesExpiradas, mesmaOrigem, senhaForte } from './security.js';
import auth from './routes/auth.js';
import transparencia from './routes/transparencia.js';
import ouvidoria from './routes/ouvidoria.js';
import arquivos, { UPLOAD_DIR } from './routes/arquivos.js';
import usuarios from './routes/usuarios.js';
import { admin as asaasAdmin, checkout, pix, webhook as asaasWebhook } from './routes/asaas.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(here, '..', 'public');
const PORT = Number(process.env.PORT || 3000);

export function criarApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // atrás do proxy do Coolify (Traefik): IP e HTTPS reais

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        scriptSrcAttr: ["'unsafe-inline'"], // o index.html usa onclick= em alguns botões
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
        frameSrc: ["'self'", 'https://www.youtube.com', 'https://www.youtube-nocookie.com'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'same-site' },
  }));

  // Verificação de saúde (Coolify): responde 200 só se o banco responde.
  app.get('/healthz', async (_req, res) => {
    try { await query('select 1'); res.json({ ok: true }); } catch { res.status(503).json({ ok: false }); }
  });

  // Webhook do Asaas: vem de servidor (sem Origin), autenticado por token próprio; fica fora da checagem de origem.
  app.use('/api/asaas/webhook', asaasWebhook);

  // ----- API -----
  const api = express.Router();
  api.use(express.json({ limit: '1mb' }));
  api.use(mesmaOrigem);
  api.use(carregarSessao);
  api.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  api.use('/auth', auth);
  api.use('/transparencia', transparencia);
  api.use('/ouvidoria', ouvidoria);
  api.use('/arquivos', arquivos);
  api.use('/admin/asaas', asaasAdmin);
  api.use('/admin/usuarios', usuarios);
  api.use('/doacoes/checkout', checkout);
  api.use('/doacoes/pix', pix);
  api.use((_req, res) => res.status(404).json({ error: 'Não encontrado.' }));
  app.use('/api', api);

  // Arquivos enviados (públicos). nosniff impede o navegador de "adivinhar" outro tipo.
  app.use('/arquivos', express.static(UPLOAD_DIR, {
    index: false, dotfiles: 'deny', maxAge: '7d', immutable: true,
    setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff'),
  }));

  // Site estático
  // Página inicial: os scripts ganham ?v=<hash do conteúdo>. Quando um arquivo muda, a URL muda e o
  // navegador nunca fica preso a uma cópia antiga (foi o que causou "criarPix is not defined").
  const paginaInicial = () => {
    const lê = (f) => fs.readFileSync(path.join(PUBLIC_DIR, f));
    let html = lê('index.html').toString('utf8');
    for (const f of ['data.js', 'store.js', 'admin.js']) {
      const v = crypto.createHash('sha1').update(lê(f)).digest('hex').slice(0, 10);
      html = html.replace(`src="${f}"`, `src="${f}?v=${v}"`);
    }
    return html;
  };
  const htmlInicial = paginaInicial(); // arquivos não mudam enquanto o servidor está de pé
  app.get(['/', '/index.html'], (_req, res) => { res.set('Cache-Control', 'no-cache').type('html').send(htmlInicial); });

  // HTML/JS/CSS sempre revalidados (ETag): quem já visitou recebe a versão nova logo após cada deploy.
  // Imagens podem ficar em cache por mais tempo.
  app.use(express.static(PUBLIC_DIR, {
    index: 'index.html', dotfiles: 'deny', maxAge: '7d',
    setHeaders: (res, file) => { if (/\.(html|js|css|json)$/.test(file)) res.set('Cache-Control', 'no-cache'); },
  }));

  // Tratamento de erros: nunca expõe detalhes internos.
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Requisição inválida.' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Conteúdo grande demais.' });
    console.error('Erro:', err.message);
    res.status(500).json({ error: 'Erro interno. Tente novamente.' });
  });
  return app;
}

// Cria o primeiro administrador a partir de ADMIN_EMAIL / ADMIN_PASSWORD (só se ainda não houver nenhum).
async function garantirPrimeiroAdmin() {
  const { rows } = await query('select count(*)::int as n from admins');
  if (rows[0].n > 0) return;
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (!email.includes('@')) {
    console.warn('Nenhum administrador cadastrado. Defina ADMIN_EMAIL (ou rode "npm run admin:criar -- email").');
    return;
  }
  let senha = process.env.ADMIN_PASSWORD || '';
  let gerada = false;
  if (!senha) { senha = crypto.randomBytes(15).toString('base64url'); gerada = true; }
  else if (!senhaForte(senha)) { console.error('ADMIN_PASSWORD precisa ter pelo menos 10 caracteres.'); return; }
  await query('insert into admins (email, senha_hash) values ($1, $2)', [email, await hashSenha(senha)]);
  console.log(`Administrador inicial criado: ${email}`);
  if (gerada) {
    console.log('==================================================================');
    console.log(`  SENHA INICIAL (aparece só agora, anote): ${senha}`);
    console.log('  Entre em /#adm e troque em "Alterar senha".');
    console.log('==================================================================');
  } else {
    console.log('Remova ADMIN_PASSWORD das variáveis de ambiente.');
  }
}

async function iniciar() {
  await migrate();
  await garantirPrimeiroAdmin();
  if (process.env.NODE_ENV === 'production' && (process.env.ENCRYPTION_KEY || '').length < 32) {
    console.warn('ENCRYPTION_KEY ausente: o painel não conseguirá guardar a chave do Asaas.');
  }
  setInterval(() => limparSessoesExpiradas().catch(() => {}), 60 * 60 * 1000).unref();
  const server = criarApp().listen(PORT, () => console.log(`Wise Madness no ar na porta ${PORT}`));
  const parar = () => { server.close(() => pool.end().then(() => process.exit(0))); setTimeout(() => process.exit(0), 8000).unref(); };
  process.on('SIGTERM', parar);
  process.on('SIGINT', parar);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  iniciar().catch((e) => { console.error('Falha ao iniciar:', e.message); process.exit(1); });
}
