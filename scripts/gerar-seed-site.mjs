// Gera db/004_site.sql com o conteúdo inicial editável do site (a partir de public/data.js).
// Uso: node scripts/gerar-seed-site.mjs   (só é preciso rodar de novo se mudar os padrões do data.js)
import fs from 'node:fs';
import vm from 'node:vm';

const codigo = fs.readFileSync('public/data.js', 'utf8') +
  ';({ ORG, TX, STATS, TIMELINE, SERVICOS, PROJETOS, ACONTECE, FAQ, PARCEIROS_PADRAO })';
const d = vm.runInNewContext(codigo);

const slug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const pad = (n) => String(n + 1).padStart(2, '0');
const linhas = [];
const add = (colecao, id, data) => linhas.push(`  ('${colecao}', '${id}', $wise$${JSON.stringify(data)}$wise$::jsonb)`);

d.STATS.forEach((x, i) => add('stats', 's' + pad(i), { ...x, ordem: i }));
d.TIMELINE.forEach(([ano, texto], i) => add('timeline', 'h' + pad(i), { ano, texto, ordem: i }));
d.SERVICOS.forEach((x, i) => add('servicos', x.slug, { ...x, ordem: i }));
d.PROJETOS.forEach((x, i) => add('projetos', x.slug, { ...x, ordem: i }));
d.ACONTECE.forEach((x, i) => add('acontece', x.slug, { ...x, ordem: i }));
d.PARCEIROS_PADRAO.forEach((x) => add('parceiros', slug(x.nome), x));
d.FAQ.forEach((x, i) => add('faq', 'q' + pad(i), { ...x, ordem: i }));
add('site', 'textos', d.TX);
add('site', 'org', d.ORG);

const sql = `-- Conteúdo editável do site (gerado por scripts/gerar-seed-site.mjs a partir de public/data.js).
-- Amplia as coleções aceitas na tabela "transparencia" e carrega os textos atuais do site.
-- Rodado uma única vez: depois disso, o que vale é o que for editado no painel (#adm).
alter table transparencia drop constraint if exists transparencia_colecao_check;
alter table transparencia add constraint transparencia_colecao_check check (colecao in
  ('parcerias', 'documentos', 'contas', 'dirigentes', 'unidades', 'transp',
   'site', 'stats', 'timeline', 'servicos', 'projetos', 'acontece', 'parceiros', 'faq'));

insert into transparencia (colecao, id, data) values
${linhas.join(',\n')}
on conflict (colecao, id) do nothing;
`;
fs.writeFileSync('db/004_site.sql', sql);
console.log(`db/004_site.sql: ${linhas.length} registros`);
