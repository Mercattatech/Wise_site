// Testes de integração. Precisam de um Postgres vazio:
//   TEST_DATABASE_URL=postgres://localhost/wise_test npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgres://localhost/wise_test';
process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'wise-up-'));
process.env.ENCRYPTION_KEY = 'x'.repeat(40);

const { migrate, pool, query } = await import('../db.js');
const { criarApp } = await import('../index.js');
const { hashSenha, cifrar, decifrar } = await import('../security.js');

let server, base;
const EMAIL = 'teste@wisemadness.com.br', SENHA = 'senha-de-teste-123';
let cookie = '';

const call = async (method, url, body, headers = {}) => {
  const r = await fetch(base + url, {
    method, headers: { Origin: base, ...(cookie ? { Cookie: cookie } : {}), ...(body && !(body instanceof Buffer) ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: body === undefined ? undefined : body instanceof Buffer ? body : JSON.stringify(body),
  });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  let j = null; try { j = await r.json(); } catch { /* sem corpo */ }
  return { status: r.status, json: j, headers: r.headers };
};

before(async () => {
  await migrate();
  await query('delete from admins');
  await query('delete from doacoes'); await query("delete from integracoes where nome like 'asaas%'");
  await query('insert into admins (email, senha_hash) values ($1,$2)', [EMAIL, await hashSenha(SENHA)]);
  server = criarApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { server.close(); await pool.end(); });

test('saúde e dados públicos', async () => {
  assert.equal((await call('GET', '/healthz')).status, 200);
  const t = await call('GET', '/api/transparencia');
  assert.equal(t.status, 200);
  assert.ok(t.json.length > 10, 'seed da transparência carregado');
});

test('cabeçalhos de segurança', async () => {
  const r = await call('GET', '/api/auth/me');
  assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(r.headers.get('x-powered-by'), null);
});

test('escrita sem login é recusada', async () => {
  cookie = '';
  assert.equal((await call('PUT', '/api/transparencia/contas/x', { data: { a: 1 } })).status, 401);
  assert.equal((await call('GET', '/api/ouvidoria')).status, 401);
  assert.equal((await call('GET', '/api/arquivos')).status, 401);
  assert.equal((await call('GET', '/api/admin/asaas')).status, 401);
});

test('login errado e certo', async () => {
  assert.equal((await call('POST', '/api/auth/login', { email: EMAIL, password: 'errada-errada' })).status, 401);
  assert.equal((await call('POST', '/api/auth/login', { email: 'nao@existe.com', password: 'qualquer-coisa' })).status, 401);
  const ok = await call('POST', '/api/auth/login', { email: EMAIL, password: SENHA });
  assert.equal(ok.status, 200);
  assert.match(cookie, /^wm_sid=/);
  const me = await call('GET', '/api/auth/me');
  assert.equal(me.json.admin, true);
});

test('CSRF: origem estranha é bloqueada mesmo logado', async () => {
  const r = await call('PUT', '/api/transparencia/contas/zz', { data: { a: 1 } }, { Origin: 'https://evil.example' });
  assert.equal(r.status, 403);
  const semOrigem = await fetch(base + '/api/transparencia/contas/zz', { method: 'PUT', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: '{"data":{"a":1}}' });
  assert.equal(semOrigem.status, 403);
});

test('admin grava e apaga item da transparência', async () => {
  assert.equal((await call('PUT', '/api/transparencia/contas/teste-1', { data: { nome: 'x' } })).status, 200);
  assert.equal((await call('PUT', '/api/transparencia/invalida/teste-1', { data: {} })).status, 400);
  assert.equal((await call('PUT', '/api/transparencia/contas/..%2Fx', { data: {} })).status, 400);
  const t = await call('GET', '/api/transparencia');
  assert.ok(t.json.find((r) => r.colecao === 'contas' && r.id === 'teste-1'));
  assert.equal((await call('DELETE', '/api/transparencia/contas/teste-1')).status, 200);
});

test('upload: aceita PDF real, recusa disfarçado, serve e apaga', async () => {
  const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(100, 1)]);
  const up = await call('POST', '/api/arquivos', pdf, { 'X-Filename': encodeURIComponent('Relatório 2025.pdf'), 'Content-Type': 'application/octet-stream' });
  assert.equal(up.status, 200, JSON.stringify(up.json));
  assert.match(up.json.url, /^\/arquivos\/\d{4}-\d{2}-\d{2}-[0-9a-f]{8}-relatorio-2025\.pdf$/);
  const got = await fetch(base + up.json.url);
  assert.equal(got.status, 200);
  assert.equal(got.headers.get('x-content-type-options'), 'nosniff');
  const falso = await call('POST', '/api/arquivos', Buffer.from('<script>alert(1)</script>'), { 'X-Filename': 'x.pdf', 'Content-Type': 'application/octet-stream' });
  assert.equal(falso.status, 400);
  const exe = await call('POST', '/api/arquivos', pdf, { 'X-Filename': 'x.html', 'Content-Type': 'application/octet-stream' });
  assert.equal(exe.status, 400);
  const list = await call('GET', '/api/arquivos');
  assert.equal(list.json.assets.length, 1);
  assert.equal((await call('DELETE', '/api/arquivos/' + up.json.assetId)).status, 200);
  assert.equal((await fetch(base + up.json.url)).status, 404);
  assert.equal((await call('DELETE', '/api/arquivos/..%2F..%2Fetc%2Fpasswd')).status, 400);
});

test('ouvidoria: envio público, leitura só admin', async () => {
  const anon = cookie; cookie = '';
  const env = await call('POST', '/api/ouvidoria', { tipo: 'Elogio', anonimo: true, msg: 'Parabéns pelo trabalho' });
  assert.equal(env.status, 200);
  assert.match(env.json.protocolo, /^WM-\d{8}-[0-9A-F]{6}$/);
  assert.equal((await call('POST', '/api/ouvidoria', { tipo: 'Inventado', msg: 'x' })).status, 400);
  assert.equal((await call('GET', '/api/ouvidoria')).status, 401);
  cookie = anon;
  const lista = await call('GET', '/api/ouvidoria');
  assert.equal(lista.status, 200);
  const m = lista.json.find((x) => x.protocolo === env.json.protocolo);
  assert.equal(m.nome, '');
  assert.equal((await call('PATCH', '/api/ouvidoria/' + m.id, { status: 'Respondida', resposta: 'Obrigado!' })).status, 200);
});

test('Asaas: chave nunca volta; validações', async () => {
  const st = await call('GET', '/api/admin/asaas');
  assert.equal(st.json.configurada, false);
  assert.equal((await call('PUT', '/api/admin/asaas', { chave: 'qualquer coisa' })).status, 400);
  // Doação sem chave configurada
  const d = await call('POST', '/api/doacoes/checkout', { valor: 50, frequencia: 'mensal' });
  assert.equal(d.status, 503);
  assert.equal((await call('POST', '/api/doacoes/checkout', { valor: 9, frequencia: 'unica' })).status, 400); // mínimo R$ 10
  assert.equal((await call('POST', '/api/doacoes/checkout', { valor: 'abc' })).status, 400);
});

test('webhook do Asaas: exige token, registra doação, painel lista', async () => {
  const TK = 'token-do-webhook-com-mais-de-trinta-e-dois-caracteres';
  const hook = (token, corpo) => fetch(base + '/api/asaas/webhook', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { 'asaas-access-token': token } : {}) }, body: JSON.stringify(corpo),
  });
  const pagamento = { event: 'PAYMENT_RECEIVED', payment: { id: 'pay_teste123', status: 'RECEIVED', value: 50, netValue: 49.01, billingType: 'PIX', subscription: 'sub_1', dateCreated: '2026-12-13', confirmedDate: '2026-12-13', invoiceUrl: 'https://www.asaas.com/i/abc' } };
  // sem token configurado, nada entra
  assert.equal((await hook(TK, pagamento)).status, 401);
  assert.equal((await call('PUT', '/api/admin/asaas/webhook', { token: 'curto' })).status, 400);
  assert.equal((await call('PUT', '/api/admin/asaas/webhook', { token: TK })).status, 200);
  assert.equal((await hook(null, pagamento)).status, 401);
  assert.equal((await hook('token-errado-token-errado-token-errado-xx', pagamento)).status, 401);
  assert.equal((await hook(TK, pagamento)).status, 200);
  assert.equal((await hook(TK, { event: 'SUBSCRIPTION_CREATED', subscription: { id: 'sub_1' } })).status, 200); // ignorado
  // atualização do mesmo pagamento não duplica
  assert.equal((await hook(TK, { event: 'PAYMENT_REFUNDED', payment: { ...pagamento.payment, status: 'REFUNDED' } })).status, 200);
  const lista = await call('GET', '/api/admin/asaas/doacoes');
  assert.equal(lista.json.doacoes.length, 1);
  assert.equal(lista.json.doacoes[0].status, 'REFUNDED');
  assert.equal(lista.json.doacoes[0].recorrente, true);
  assert.equal(lista.json.resumo.pagas, 0);
  await hook(TK, pagamento);
  assert.equal((await call('GET', '/api/admin/asaas/doacoes')).json.resumo.total, 50);
  const st = await call('GET', '/api/admin/asaas');
  assert.equal(st.json.webhookConfigurado, true);
  assert.ok(!JSON.stringify(st.json).includes(TK));
  // sem login o painel não lista
  const guarda = cookie; cookie = '';
  assert.equal((await call('GET', '/api/admin/asaas/doacoes')).status, 401);
  cookie = guarda;
});

test('painel de doações: séries dia/mês/ano e publicação na Transparência', async () => {
  const hoje = new Date().toISOString().slice(0, 10);
  await query('delete from doacoes');
  await query(`insert into doacoes (id, evento, status, valor, recorrente, criada_em, paga_em) values
    ('p1','PAYMENT_RECEIVED','RECEIVED',100,false, now(), now()),
    ('p2','PAYMENT_CONFIRMED','CONFIRMED',50,true, now(), now()),
    ('p3','PAYMENT_RECEIVED','RECEIVED',30,false, now() - interval '40 days', now() - interval '40 days'),
    ('p4','PAYMENT_REFUNDED','REFUNDED',999,false, now(), now()),
    ('p5','PAYMENT_CREATED','PENDING',70,false, now(), null)`);
  const dia = await call('GET', '/api/admin/asaas/resumo?agrupar=dia&n=7');
  assert.equal(dia.status, 200);
  assert.equal(dia.json.serie.length, 7);
  assert.equal(dia.json.serie.at(-1).total, 150);        // estornada e pendente ficam de fora
  assert.equal(dia.json.serie.at(-1).qtd, 2);
  assert.equal(dia.json.serie.at(-1).mensal, 50);
  assert.equal(dia.json.serie[0].total, 0);               // dias sem doação aparecem com zero
  const mes = await call('GET', '/api/admin/asaas/resumo?agrupar=mes&n=3');
  assert.equal(mes.json.serie.length, 3);
  assert.equal(mes.json.serie.reduce((s, x) => s + x.total, 0), 180);
  const ano = await call('GET', '/api/admin/asaas/resumo?agrupar=ano');
  assert.ok(ano.json.serie.at(-1).total >= 150);
  assert.equal(ano.json.kpis.total, 180);
  assert.equal(ano.json.kpis.hoje, 150);
  assert.equal(ano.json.kpis.pendentes, 1);

  // por padrão NADA é público
  const guarda = cookie; cookie = '';
  assert.deepEqual((await call('GET', '/api/transparencia/doacoes')).json, { ativo: false });
  cookie = guarda;
  assert.equal((await call('PUT', '/api/admin/asaas/publicacao', { ativo: true, mostrarDia: false })).json.ativo, true);
  cookie = '';
  const pub = await call('GET', '/api/transparencia/doacoes');
  assert.equal(pub.json.ativo, true);
  assert.equal(pub.json.total, 180);
  assert.equal(pub.json.dias, null);                      // dia só se o admin liberar
  assert.ok(!JSON.stringify(pub.json).includes('pay_') && !JSON.stringify(pub.json).includes('cliente'));
  const todos = await call('GET', '/api/transparencia');
  assert.ok(!JSON.stringify(todos.json).includes(EMAIL));  // e-mail do admin não vaza
  cookie = guarda;
  await call('PUT', '/api/admin/asaas/publicacao', { ativo: true, mostrarDia: true });
  cookie = '';
  assert.equal((await call('GET', '/api/transparencia/doacoes')).json.dias.length, 60);
  assert.equal((await call('PUT', '/api/admin/asaas/publicacao', { ativo: false })).status, 401);
  cookie = guarda;
  await call('PUT', '/api/admin/asaas/publicacao', { ativo: false });
  cookie = '';
  assert.deepEqual((await call('GET', '/api/transparencia/doacoes')).json, { ativo: false });
  cookie = guarda;
});

test('PIX com QR Code: chave Pix do Asaas → QR estático (Asaas simulado)', async () => {
  // grava uma chave "do Asaas" direto no banco (a validação real da chave é coberta em outro teste)
  await query("insert into integracoes (nome, ambiente, segredo_cifrado, ultimos4, atualizado_por) values ('asaas','sandbox',$1,'abcd','teste') on conflict (nome) do update set segredo_cifrado = excluded.segredo_cifrado", [cifrar('$aact_hmlg_chave_falsa_para_teste_1234567890')]);
  const real = globalThis.fetch; const vistos = []; let modoSoId = false;
  globalThis.fetch = async (url, opts) => {
    const u = String(url);
    if (!u.startsWith('https://api-sandbox.asaas.com')) return real(url, opts);
    vistos.push([opts?.method || 'GET', u, opts?.body && JSON.parse(opts.body), opts?.headers?.access_token]);
    if (u.includes('/pix/addressKeys')) return new Response(JSON.stringify({ data: [{ id: 'k-cnpj', key: '13890668000101', type: 'CNPJ' }, { id: 'k-evp', key: 'ed41a71a-valor-evp', type: 'EVP' }] }), { status: 200 });
    if (u.endsWith('/pix/qrCodes/static') && opts.body.includes('SO_ID') ) return new Response('{}', { status: 500 });
    if (u.endsWith('/pix/qrCodes/static') && modoSoId && !opts.body.includes('"k-evp"')) return new Response(JSON.stringify({ errors: [{ code: 'invalid_action', description: 'Chave Pix não encontrada.' }] }), { status: 400 });
    if (u.endsWith('/pix/qrCodes/static')) return new Response(JSON.stringify({ id: 'qr1', encodedImage: 'iVBORw0KGgo=', payload: '00020126...6304ABCD', expirationDate: 'x' }), { status: 200 });
    return new Response('{}', { status: 404 });
  };
  try {
    const r = await call('POST', '/api/doacoes/pix', { valor: 25 });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.qr, 'data:image/png;base64,iVBORw0KGgo=');
    assert.equal(r.json.payload, '00020126...6304ABCD');
    const criar = vistos.find((v) => v[1].endsWith('/pix/qrCodes/static'));
    assert.equal(criar[2].addressKey, 'ed41a71a-valor-evp');    // prefere a chave aleatória, pelo VALOR da chave
    assert.equal(criar[2].value, 25);
    assert.equal(criar[2].allowsMultiplePayments, false);       // uso único
    assert.equal(criar[3], '$aact_hmlg_chave_falsa_para_teste_1234567890');
    // se o Asaas só reconhecer o id da chave, o servidor tenta o id
    modoSoId = true; vistos.length = 0;
    const r2 = await call('POST', '/api/doacoes/pix', { valor: 25 });
    assert.equal(r2.status, 200, JSON.stringify(r2.json));
    assert.equal(vistos.filter((v) => v[1].endsWith('/qrCodes/static')).at(-1)[2].addressKey, 'k-evp');
    assert.equal((await call('POST', '/api/doacoes/pix', { valor: 9 })).status, 400);
    assert.equal((await call('POST', '/api/doacoes/pix', { valor: 'x' })).status, 400);
  } finally { globalThis.fetch = real; await query("delete from integracoes where nome = 'asaas'"); }
});

test('usuários: criar com senha gerada, entrar, redefinir, remover', async () => {
  const guarda = cookie;
  cookie = '';
  assert.equal((await call('GET', '/api/admin/usuarios')).status, 401);
  assert.equal((await call('POST', '/api/admin/usuarios', { email: 'x@y.com' })).status, 401);
  cookie = guarda;
  assert.equal((await call('POST', '/api/admin/usuarios', { email: 'invalido' })).status, 400);
  const novo = await call('POST', '/api/admin/usuarios', { email: 'Novo.Usuario@WiseMadness.com.br' });
  assert.equal(novo.status, 200);
  assert.equal(novo.json.email, 'novo.usuario@wisemadness.com.br');
  assert.ok(novo.json.senha && novo.json.senha.length >= 16);
  assert.equal((await call('POST', '/api/admin/usuarios', { email: 'novo.usuario@wisemadness.com.br' })).status, 409);
  const lista = await call('GET', '/api/admin/usuarios');
  assert.ok(!JSON.stringify(lista.json).includes('scrypt'));             // nunca expõe hash
  const alvo = lista.json.find((u) => u.email === 'novo.usuario@wisemadness.com.br');
  // o novo usuário consegue entrar
  const meuCookie = cookie; cookie = '';
  assert.equal((await call('POST', '/api/auth/login', { email: alvo.email, password: novo.json.senha })).status, 200);
  cookie = meuCookie;
  // redefinir: senha antiga para de funcionar
  const nova = await call('POST', `/api/admin/usuarios/${alvo.id}/senha`, {});
  assert.equal(nova.status, 200);
  cookie = '';
  assert.equal((await call('POST', '/api/auth/login', { email: alvo.email, password: novo.json.senha })).status, 401);
  assert.equal((await call('POST', '/api/auth/login', { email: alvo.email, password: nova.json.senha })).status, 200);
  cookie = meuCookie;
  // não pode remover a si mesmo; pode remover outro
  const eu = lista.json.find((u) => u.email === EMAIL);
  assert.equal((await call('DELETE', `/api/admin/usuarios/${eu.id}`)).status, 400);
  assert.equal((await call('DELETE', `/api/admin/usuarios/${alvo.id}`)).status, 200);
  assert.equal((await call('GET', '/api/admin/usuarios')).json.length, 1);
});

test('conteúdo do site: coleções novas, seed carregado, só admin edita', async () => {
  const guarda = cookie; cookie = '';
  const todos = await call('GET', '/api/transparencia');
  const cols = new Set(todos.json.map((r) => r.colecao));
  for (const c of ['site', 'stats', 'timeline', 'servicos', 'projetos', 'acontece', 'parceiros', 'faq']) assert.ok(cols.has(c), 'seed de ' + c);
  const textos = todos.json.find((r) => r.colecao === 'site' && r.id === 'textos');
  assert.equal(textos.data.faixa, '');                        // faixa de protótipo removida do topo
  assert.equal((await call('PUT', '/api/transparencia/projetos/hack', { data: { nome: 'x' } })).status, 401);
  cookie = guarda;
  assert.equal((await call('PUT', '/api/transparencia/projetos/teste-projeto', { data: { nome: 'Teste', area: 'Esporte', resumo: 'r', img: '', texto: ['a'], contatos: [] } })).status, 200);
  const l = await call('GET', '/api/transparencia');
  assert.ok(l.json.find((r) => r.colecao === 'projetos' && r.id === 'teste-projeto'));
  assert.equal((await call('DELETE', '/api/transparencia/projetos/teste-projeto')).status, 200);
  // documentos únicos (textos do site) podem ser editados, nunca apagados
  assert.equal((await call('DELETE', '/api/transparencia/site/textos')).status, 400);
  assert.equal((await call('PUT', '/api/transparencia/colecao-inventada/x', { data: {} })).status, 400);
});

test('criptografia AES-GCM: ida e volta; adulteração falha', () => {
  const segredo = '$aact_prod_abcdefghijklmnopqrstuvwxyz';
  const c = cifrar(segredo);
  assert.ok(!c.includes('aact'));
  assert.equal(decifrar(c), segredo);
  const partes = c.split('.'); partes[2] = Buffer.from('adulterado').toString('base64');
  assert.throws(() => decifrar(partes.join('.')));
});

test('troca de senha exige a atual e encerra logout', async () => {
  assert.equal((await call('POST', '/api/auth/senha', { atual: 'errada-errada', nova: 'nova-senha-123456' })).status, 400);
  assert.equal((await call('POST', '/api/auth/senha', { atual: SENHA, nova: 'curta' })).status, 400);
  assert.equal((await call('POST', '/api/auth/senha', { atual: SENHA, nova: 'nova-senha-123456' })).status, 200);
  await call('POST', '/api/auth/logout', {});
  assert.equal((await call('GET', '/api/auth/me')).json.admin, false);
  assert.equal((await call('POST', '/api/auth/login', { email: EMAIL, password: SENHA })).status, 401);
  assert.equal((await call('POST', '/api/auth/login', { email: EMAIL, password: 'nova-senha-123456' })).status, 200);
});

test('endereços limpos e SEO: título/canonical por página, 404 real, sitemap e robots', async () => {
  const pega = (u, o = {}) => fetch(base + u, { redirect: 'manual', ...o });
  // páginas fixas
  const qs = await pega('/quem-somos'); const html = await qs.text();
  assert.equal(qs.status, 200);
  assert.match(html, /<title>Uma associação que nasceu na rua, no palco e na quadra · Wise Madness<\/title>/);
  assert.match(html, /<link rel="canonical" href="http:\/\/127\.0\.0\.1:\d+\/quem-somos">/);
  assert.match(html, /<meta name="robots" content="index, follow/);
  assert.match(html, /<meta property="og:title"/);
  assert.match(html, /<h1>Uma associação que nasceu/);                          // conteúdo mínimo sem JavaScript
  // início tem dados estruturados (Organization)
  const home = await (await pega('/')).text();
  assert.match(home, /application\/ld\+json/); assert.match(home, /"@type":"NGO"/);
  // páginas dinâmicas vindas do banco
  const proj = await pega('/projeto-wise-way'); const ph = await proj.text();
  assert.equal(proj.status, 200); assert.match(ph, /<title>Wise Way · Wise Madness<\/title>/);
  // inexistente = 404 de verdade (e fora do Google)
  const nf = await pega('/pagina-que-nao-existe'); assert.equal(nf.status, 404);
  assert.match(await nf.text(), /noindex/);
  assert.equal((await pega('/.env')).status, 404);
  assert.equal((await pega('/server/db.js')).status, 404);
  // um endereço por página: barra final, maiúsculas e /inicio redirecionam (301)
  for (const [de, para] of [['/quem-somos/', '/quem-somos'], ['/Quem-Somos', '/quem-somos'], ['/inicio', '/']]) {
    const r = await pega(de); assert.equal(r.status, 301, de); assert.equal(r.headers.get('location'), para);
  }
  // área administrativa não entra no Google
  const adm = await pega('/adm'); assert.equal(adm.status, 200);
  assert.match(adm.headers.get('x-robots-tag') || '', /noindex/); assert.match(await adm.text(), /noindex, nofollow/);
  // robots e sitemap
  const rb = await (await pega('/robots.txt')).text();
  assert.match(rb, /Disallow: \/adm/); assert.match(rb, /Sitemap: http:\/\/127\.0\.0\.1:\d+\/sitemap\.xml/); assert.doesNotMatch(rb, /Disallow: \/\s*$/m);
  const sm = await (await pega('/sitemap.xml')).text();
  assert.match(sm, /<loc>[^<]+\/quem-somos<\/loc>/); assert.match(sm, /<loc>[^<]+\/projeto-wise-way<\/loc>/);
  assert.doesNotMatch(sm, /#|\/adm/);                                           // sem # e sem área administrativa
  for (const m of sm.matchAll(/<loc>([^<]+)<\/loc>/g)) assert.match(new URL(m[1]).pathname, /^\/[a-z0-9-]*$/, 'URL limpa: ' + m[1]);
  // nenhum link do site usa mais "#" para navegar
  const indexHtml = await (await pega('/quem-somos')).text();
  assert.deepEqual([...new Set(indexHtml.match(/href="#[^"]*"/g) || [])].sort(), ['href="#"', 'href="#conteudo"']);
});

test('site estático é servido', async () => {
  const r = await fetch(base + '/');
  assert.equal(r.status, 200);
  assert.match(await r.text(), /Wise Madness/);
  const home = await (await fetch(base + '/')).text();
  assert.match(home, /src="store\.js\?v=[0-9a-f]{10}"/); // URL muda quando o arquivo muda
  const js = await fetch(base + '/store.js');
  assert.equal(js.headers.get('cache-control'), 'no-cache'); // JS nunca fica preso no cache do navegador
  assert.equal((await fetch(base + '/.env')).status, 404);
  assert.equal((await fetch(base + '/server/db.js')).status, 404);
});
