// SEO: metadados por página (título, descrição, canonical, Open Graph, JSON-LD), sitemap.xml e robots.txt.
// O site é uma aplicação de uma página só; aqui o servidor entrega o index.html já com as informações
// certas de cada endereço, para o Google (e as prévias de WhatsApp/Facebook) enxergarem cada página.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { query } from './db.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(here, '..', 'public');

// Textos padrão (os mesmos de public/data.js): valem quando o painel ainda não alterou o campo.
const PADROES = vm.runInNewContext(fs.readFileSync(path.join(PUBLIC_DIR, 'data.js'), 'utf8') + ';({ TX, ORG })');

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const corta = (s, n = 158) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…'; };

// ---------- conteúdo (cache curto; apagado quando o painel salva algo) ----------
let cache = { ate: 0, dados: null };
export const limparCacheSeo = () => { cache = { ate: 0, dados: null }; };

async function conteudo() {
  if (cache.dados && cache.ate > Date.now()) return cache.dados;
  const { rows } = await query(`select colecao, id, data, updated_at from transparencia
    where colecao in ('site','servicos','projetos','acontece','parcerias','faq','transp')`);
  const por = (c) => rows.filter((r) => r.colecao === c);
  const textos = por('site').find((r) => r.id === 'textos');
  const org = por('site').find((r) => r.id === 'org');
  const doacoes = por('transp').find((r) => r.id === 'doacoes');
  const dados = {
    TX: { ...PADROES.TX, ...(textos ? textos.data : {}) },
    ORG: { ...PADROES.ORG, ...(org ? org.data : {}) },
    servicos: por('servicos').map((r) => ({ id: r.id, ...r.data, _em: r.updated_at })),
    projetos: por('projetos').map((r) => ({ id: r.id, ...r.data, _em: r.updated_at })),
    acontece: por('acontece').map((r) => ({ id: r.id, ...r.data, _em: r.updated_at })),
    parcerias: por('parcerias').map((r) => ({ id: r.id, ...r.data, _em: r.updated_at })),
    doacoesPublicas: !!(doacoes && doacoes.data && doacoes.data.ativo),
  };
  const nova = (a, b) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0);
  ['servicos', 'projetos', 'acontece'].forEach((k) => dados[k].sort(nova));
  cache = { ate: Date.now() + 30_000, dados };
  return dados;
}

// ---------- páginas fixas ----------
const SUB_TRANSP = {
  'transparencia-parcerias': ['Parcerias com o poder público', 'Termos de fomento e de colaboração com a Prefeitura de Bauru, o Estado de São Paulo e a União.'],
  'transparencia-financas': ['Balanços e auditoria', 'Demonstrações financeiras anuais da associação e o parecer dos auditores independentes.'],
  'transparencia-documentos': ['Documentos e certidões', 'Estatuto, atas, certidões de regularidade, balanços e relatórios anuais.'],
  'transparencia-contas': ['Contas bancárias', 'Cada parceria pública tem uma conta exclusiva. Doações e projetos incentivados têm contas próprias.'],
  'transparencia-dirigentes': ['Diretoria e unidades', 'Quem responde pela associação e onde a Wise atende.'],
  'ouvidoria': ['Ouvidoria', 'Canal para elogios, sugestões, solicitações, reclamações e denúncias. Você pode se identificar ou não.'],
};

function fixas(c) {
  const { TX } = c;
  return {
    inicio: { titulo: 'Wise Madness · Arte, cultura, esporte e acolhimento em Bauru', h1: TX.hero_titulo, desc: TX.hero_texto + ' Associação sem fins lucrativos em Bauru desde 2006.', home: true },
    'quem-somos': { titulo: TX.qs_titulo, desc: TX.qs_lead },
    'o-que-fazemos': { titulo: TX.of_titulo, desc: TX.of_lead },
    acontece: { titulo: TX.ac_titulo, desc: TX.ac_lead },
    parceiros: { titulo: TX.pc_titulo, desc: String(TX.pc_lead).replace('{n}', 'Dezenas de') },
    participe: { titulo: TX.pt_titulo, desc: TX.pt_lead },
    contato: { titulo: TX.ct_titulo, desc: TX.ct_lead },
    perguntas: { titulo: TX.fq_titulo, desc: 'Respostas para as dúvidas mais comuns sobre a Wise Madness, as doações e como participar.' },
    termos: { titulo: TX.termos_titulo, desc: corta(String(TX.termos_texto).split(/\n\s*\n/)[0]) },
    privacidade: { titulo: TX.priv_titulo, desc: corta(String(TX.priv_texto).split(/\n\s*\n/)[0]) },
    doe: { titulo: TX.dc_titulo, desc: TX.dc_lead },
    transparencia: { titulo: 'Transparência', desc: 'Tudo o que a Wise recebe do poder público, como presta contas e quem responde pela organização, com os documentos originais.' },
    ...Object.fromEntries(Object.entries(SUB_TRANSP).map(([k, [t, d]]) => [k, { titulo: t, desc: d }])),
    ...(c.doacoesPublicas ? { 'transparencia-doacoes': { titulo: 'Doações recebidas', desc: 'Valor recebido de doadores por ano e por mês. Mostramos só os totais, sem identificar quem doou.' } } : {}),
  };
}

// Descobre o que é um endereço: { status, meta } (404 quando não existe)
export async function resolver(id) {
  const c = await conteudo();
  if (id === 'adm' || id.startsWith('adm-')) return { status: 200, c, meta: { titulo: 'Área administrativa', desc: '', noindex: true } };
  const f = fixas(c)[id];
  if (f) return { status: 200, c, meta: f };
  const proj = c.projetos.find((x) => x.slug === id);
  if (proj) return { status: 200, c, meta: { titulo: proj.nome, desc: proj.resumo, img: proj.img, h1: proj.nome } };
  const svc = c.servicos.find((x) => x.slug === id);
  if (svc) return { status: 200, c, meta: { titulo: svc.titulo, desc: svc.resumo, img: svc.img, h1: svc.titulo } };
  const ev = c.acontece.find((x) => x.slug === id);
  if (ev) return { status: 200, c, meta: { titulo: ev.titulo, desc: ev.texto, img: ev.img, h1: ev.titulo } };
  if (id.startsWith('parceria-')) {
    const p = c.parcerias.find((x) => x.id === id.slice(9));
    if (p) return { status: 200, c, meta: { titulo: p.nome, desc: `${p.num}. Parceria com ${p.orgao}: termo, conta bancária, repasses e prestação de contas.`, h1: p.nome } };
  }
  return { status: 404, c, meta: { titulo: 'Página não encontrada', desc: 'O endereço que você abriu não existe ou foi trocado.', noindex: true } };
}

// ---------- endereço público do site ----------
export function baseUrl(req) {
  const fixa = (process.env.SITE_URL || '').replace(/\/+$/, '');
  if (fixa) return fixa;
  return `${req.protocol}://${req.get('host')}`;
}

const absoluta = (base, u) => (!u ? '' : /^https?:\/\//.test(u) ? u : base + (u.startsWith('/') ? u : '/' + u));
const urlDe = (id) => (id === 'inicio' ? '/' : '/' + id);

// ---------- HTML ----------
const LINKS_PRINCIPAIS = [['/', 'Início'], ['/quem-somos', 'Quem somos'], ['/o-que-fazemos', 'O que fazemos'], ['/acontece', 'Acontece'], ['/parceiros', 'Parceiros'], ['/participe', 'Participe'], ['/doe', 'Doe'], ['/transparencia', 'Transparência'], ['/contato', 'Contato'], ['/perguntas', 'Perguntas frequentes']];

export function montarHtml(htmlBase, id, r, req) {
  const base = baseUrl(req);
  const { meta, c } = r;
  const titulo = meta.home ? meta.titulo : `${meta.titulo} · Wise Madness`;
  const desc = corta(meta.desc);
  const canon = base + urlDe(id);
  const imagem = absoluta(base, meta.img || c.TX.hero_img || 'img/hero.jpg');
  const org = c.ORG;
  const jsonld = {
    '@context': 'https://schema.org', '@type': 'NGO', name: org.nome || 'Associação Wise Madness', url: base + '/',
    logo: base + '/img/logo.png', image: imagem, description: 'Associação sociocultural de Bauru que atende crianças e adolescentes com arte, cultura, esporte e acolhimento desde 2006.',
    telephone: org.tel, email: org.email, foundingDate: '2011-05-23', taxID: org.cnpj,
    address: { '@type': 'PostalAddress', streetAddress: 'Rua Treze de Maio, 15-26, sala A', addressLocality: 'Bauru', addressRegion: 'SP', postalCode: '17014-450', addressCountry: 'BR' },
    sameAs: (org.redes || []).map((x) => x[1]).filter(Boolean),
  };
  const cabeca = [
    `<title>${esc(titulo)}</title>`,
    desc ? `<meta name="description" content="${esc(desc)}">` : '',
    `<link rel="canonical" href="${esc(canon)}">`,
    `<meta name="robots" content="${meta.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'}">`,
    `<meta property="og:type" content="${meta.home ? 'website' : 'article'}">`,
    '<meta property="og:locale" content="pt_BR">', '<meta property="og:site_name" content="Wise Madness">',
    `<meta property="og:title" content="${esc(titulo)}">`, desc ? `<meta property="og:description" content="${esc(desc)}">` : '',
    `<meta property="og:url" content="${esc(canon)}">`, imagem ? `<meta property="og:image" content="${esc(imagem)}">` : '',
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${esc(titulo)}">`, desc ? `<meta name="twitter:description" content="${esc(desc)}">` : '',
    meta.home ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : '',
  ].filter(Boolean).join('\n');

  let html = htmlBase
    .replace(/<title>[\s\S]*?<\/title>\s*<meta name="description"[^>]*>/, '<!--SEO-->')
    .replace('<!--SEO-->', cabeca);
  // conteúdo mínimo para quem não executa JavaScript (o site o substitui assim que carrega)
  const fallback = `<div id="seoFallback"><h1>${esc(meta.h1 || meta.titulo)}</h1>${desc ? `<p>${esc(desc)}</p>` : ''}<nav aria-label="Páginas do site"><ul>${LINKS_PRINCIPAIS.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul></nav></div>`;
  html = html.replace(/<main id="conteudo" tabindex="-1">\s*<\/main>/, `<main id="conteudo" tabindex="-1">${fallback}</main>`);
  return html;
}

// ---------- sitemap.xml e robots.txt ----------
export async function sitemap(req) {
  const c = await conteudo();
  const base = baseUrl(req);
  const itens = [];
  const add = (id, em, prio) => itens.push(`  <url><loc>${esc(base + urlDe(id))}</loc>${em ? `<lastmod>${new Date(em).toISOString().slice(0, 10)}</lastmod>` : ''}<priority>${prio}</priority></url>`);
  const fixasIds = Object.keys(fixas(c));
  fixasIds.forEach((id) => add(id, null, id === 'inicio' ? '1.0' : id.startsWith('transparencia') ? '0.6' : '0.8'));
  c.servicos.forEach((x) => add(x.slug, x._em, '0.8'));
  c.projetos.forEach((x) => add(x.slug, x._em, '0.7'));
  c.acontece.forEach((x) => add(x.slug, x._em, '0.6'));
  c.parcerias.forEach((x) => add('parceria-' + x.id, x._em, '0.5'));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${itens.join('\n')}\n</urlset>\n`;
}

export function robots(req) {
  return `User-agent: *\nAllow: /\nDisallow: /adm\nDisallow: /api/\n\nSitemap: ${baseUrl(req)}/sitemap.xml\n`;
}

export const etag = (s) => '"' + crypto.createHash('sha1').update(s).digest('hex').slice(0, 16) + '"';
