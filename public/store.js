// Camada de dados da Transparência: lê do banco do artifact quando disponível,
// com o conteúdo do site atual (data.js) como reserva.
const PC_STATUS = ['Não publicada', 'A apresentar', 'Apresentada', 'Em análise', 'Aprovada', 'Aprovada com ressalvas', 'Rejeitada'];
const DOC_CATS = ['Estatuto e atas', 'Certidões', 'Balanços e auditoria', 'Relatórios de atividades', 'Outros'];
const ESFERAS = ['Municipal', 'Estadual', 'Federal'];
const TIPOS = ['Fomento', 'Colaboração', 'Acordo de cooperação'];

const fileUrl = f => !f ? '' : /^((https?:)?\/|img\/)/.test(f) ? f : S + f;

function normParceria(p, i) {
  return {
    id: p.id, ordem: i, nome: p.nome, num: p.num, tipo: p.tipo, esfera: p.esfera, orgao: p.orgao, area: p.area,
    ini: p.ini, fim: p.fim, assinatura: '', objeto: '', valor: p.valor,
    contaBanco: p.conta ? 'Banco do Brasil' : '', contaAgencia: p.conta ? '3015-5' : '', conta: p.conta || '',
    alerta: p.alerta || '',
    pcStatus: p.pc.length ? 'Apresentada' : 'Não publicada', pcPrevista: '', pcApresentada: '', pcResultado: '',
    docs: p.docs.map(([nome, f]) => ({ nome, url: fileUrl(f) })),
    repasses: p.repasses.map(([data, valor, ex, rel]) => ({ data, valor, extrato: fileUrl(ex), relatorio: fileUrl(rel) })),
    pc: p.pc.map(([ano, desc, f]) => ({ ano, desc, url: fileUrl(f) })),
  };
}
const slugify = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

function seedData() {
  return {
    parcerias: PARCERIAS.map(normParceria),
    documentos: DOCS.map((d, i) => ({ id: 'doc-' + String(i + 1).padStart(2, '0'), cat: d.cat, ano: d.ano, nome: d.nome, url: fileUrl(d.f), validade: '', obs: '' })),
    contas: Object.entries(CONTAS).flatMap(([grupo, rows], gi) => rows.map((r, i) => ({ id: 'conta-' + (gi + 1) + '-' + (i + 1), ordem: gi * 10 + i, grupo, uso: r[0], agencia: r[1].replace('Ag. ', ''), conta: r[2].replace('C/C ', ''), banco: r[3] }))),
    dirigentes: DIRIGENTES.map((nome, i) => ({ id: 'dir-' + (i + 1), ordem: i, nome, cargo: '', mandatoIni: '2026-05-04', mandatoFim: '' })),
    unidades: UNIDADES.map((u, i) => ({ id: 'un-' + slugify(u.id), ordem: i, codigo: u.id, nome: u.nome, tipo: u.tipo, end: u.end || '', protegido: !u.end, tel: u.tel, email: u.email, hor: u.hor })),
    config: {
      intro: 'Tudo o que a Wise recebe do poder público, como presta contas e quem responde pela organização, com os documentos originais.',
      financasNota: 'Os totais de receitas e despesas de 2025 estão na Demonstração do Resultado (DRE) e no balancete. No site atual, essas tabelas aparecem com R$ 0,00 e precisam ser preenchidas.',
      nota: 'Esta seção segue o art. 11 da Lei 13.019/2014 (Marco Regulatório das Organizações da Sociedade Civil).',
      atualizadoEm: '2026-10-20T17:59:00-03:00',
    },
  };
}

// Estado vivo usado pelas páginas
const L = Object.assign(seedData(), { source: 'site atual', ouvidoria: [], doacoes: { ativo: false } });
const COLS = ['parcerias', 'documentos', 'contas', 'dirigentes', 'unidades'];
Object.assign(L, { servicos: SERVICOS, projetos: PROJETOS, acontece: ACONTECE, parceiros: [], faq: FAQ, stats: STATS, timeline: [] });
const SORTS = {
  parcerias: (a, b) => (b.ini || '').localeCompare(a.ini || ''),
  documentos: (a, b) => (b.ano - a.ano) || DOC_CATS.indexOf(a.cat) - DOC_CATS.indexOf(b.cat),
  contas: (a, b) => (a.ordem ?? 99) - (b.ordem ?? 99),
  dirigentes: (a, b) => (a.ordem ?? 99) - (b.ordem ?? 99),
  unidades: (a, b) => (a.ordem ?? 99) - (b.ordem ?? 99),
};
L.parcerias.sort(SORTS.parcerias);

// ---------- API do servidor (Node.js + PostgreSQL) ----------
// Leitura pública da Transparência; login, gravações, arquivos e ouvidoria só para admins.
// Quem é admin é decidido no servidor (sessão em cookie httpOnly), não aqui.
const CAP = { sb: false, session: null, email: '', canEdit: false, recovery: false, ready: false, listeners: [] };
const onData = fn => CAP.listeners.push(fn);
const emit = what => CAP.listeners.forEach(fn => { try { fn(what); } catch (e) { console.error(e); } });
const MAX_UPLOAD = 20 * 1048576;
const UPLOAD_TYPES = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };

async function api(method, url, body, extra = {}) {
  const opts = { method, credentials: 'same-origin', headers: Object.assign({ Accept: 'application/json' }, extra.headers || {}) };
  if (body !== undefined) {
    if (extra.raw) opts.body = body;
    else { opts.body = JSON.stringify(body); opts.headers['Content-Type'] = 'application/json'; }
  }
  let r;
  try { r = await fetch(url, opts); } catch (e) { const er = new Error('Sem conexão com o servidor.'); er.code = 'network'; throw er; }
  let data = null;
  try { data = await r.json(); } catch (e) { /* resposta sem corpo */ }
  if (!r.ok) {
    const er = new Error((data && data.error) || 'Erro ' + r.status);
    er.code = r.status === 413 ? 'too_large' : r.status === 401 ? 'unauthorized' : r.status === 403 ? 'forbidden' : r.status === 429 ? 'rate_limit' : 'erro';
    er.status = r.status;
    throw er;
  }
  return data;
}

// ---------- conteúdo editável do site (textos, serviços, projetos, eventos, parceiros...) ----------
// As estruturas de data.js são alteradas "no lugar" para os modelos de página continuarem iguais.
const porOrdem = (a, b) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0);
function applySite(rows) {
  const semear = rows.some(r => r.colecao === 'site' && r.id === 'textos'); // banco já tem o conteúdo do site
  if (!semear) return;
  const col = c => rows.filter(r => r.colecao === c).map(r => Object.assign({}, r.data, { id: r.id })).sort(porOrdem);
  const troca = (alvo, lista) => { alvo.length = 0; alvo.push(...lista); };
  troca(STATS, col('stats'));
  troca(TIMELINE, col('timeline').map(x => [x.ano, x.texto]));
  troca(SERVICOS, col('servicos'));
  troca(PROJETOS, col('projetos'));
  troca(ACONTECE, col('acontece'));
  troca(FAQ, col('faq'));
  const parc = col('parceiros');
  Object.assign(L, { servicos: SERVICOS, projetos: PROJETOS, acontece: ACONTECE, parceiros: parc, faq: FAQ, stats: STATS, timeline: col('timeline') });
  troca(LOGOS, parc.map(x => [x.nome, x.arquivo]));
  Object.keys(LOGO_GROUPS).forEach(k => delete LOGO_GROUPS[k]);
  GRUPOS_PARCEIROS.filter(g => g !== 'Apoiadores').forEach(g => { const n = parc.filter(x => x.grupo === g).map(x => x.nome); if (n.length) LOGO_GROUPS[g] = n; });
  troca(HOME_LOGOS, parc.filter(x => x.destaque).map(x => x.nome));
  const textos = rows.find(r => r.colecao === 'site' && r.id === 'textos'); if (textos) Object.assign(TX, textos.data);
  const org = rows.find(r => r.colecao === 'site' && r.id === 'org'); if (org) Object.assign(ORG, org.data);
}

async function loadTransparencia() {
  let data;
  try { data = await api('GET', '/api/transparencia'); } catch (e) { console.warn('transparencia', e.message); return; }
  if (!data || !data.length) return; // banco vazio: segue com o conteúdo de reserva (data.js)
  applySite(data);
  COLS.forEach(c => {
    const rows = data.filter(r => r.colecao === c);
    L[c] = rows.map(r => Object.assign({}, r.data, { id: r.id })).sort(SORTS[c]);
  });
  const cfg = data.find(r => r.colecao === 'transp' && r.id === 'config');
  if (cfg) L.config = Object.assign({}, L.config, cfg.data);
  L.source = 'banco';
}

// Resumo público das doações (só vem preenchido se o administrador ativou na área administrativa)
async function loadDoacoesPublicas() {
  try { L.doacoes = await api('GET', '/api/transparencia/doacoes'); } catch (e) { L.doacoes = { ativo: false }; }
}

async function loadOuvidoria() {
  if (!CAP.canEdit) { L.ouvidoria = []; return; }
  try {
    const data = await api('GET', '/api/ouvidoria');
    L.ouvidoria = data.map(m => ({ id: m.id, protocolo: m.protocolo, tipo: m.tipo, anonimo: m.anonimo, nome: m.nome, contato: m.contato, msg: m.msg, criadoEm: m.criado_em, status: m.status, resposta: m.resposta }));
  } catch (e) { console.warn('ouvidoria', e.message); }
}

async function refreshAuth() {
  let me = { admin: false, email: '' };
  try { me = await api('GET', '/api/auth/me'); } catch (e) { /* sem sessão */ }
  CAP.session = me.admin ? { email: me.email } : null;
  CAP.email = me.email || '';
  CAP.canEdit = !!me.admin;
  await loadOuvidoria();
}

(async () => {
  try {
    await api('GET', '/healthz');
    CAP.sb = true;
    await Promise.all([loadTransparencia(), loadDoacoesPublicas(), refreshAuth()]);
  } catch (e) { console.warn('servidor', e.message); }
  CAP.ready = true;
  emit('ready');
})();

// ---------- login ----------
async function signIn(email, password) {
  await api('POST', '/api/auth/login', { email, password });
  await refreshAuth(); emit('auth');
}
async function signOut() {
  await api('POST', '/api/auth/logout', {});
  await refreshAuth(); emit('auth');
}
async function setNewPassword(atual, nova) {
  await api('POST', '/api/auth/senha', { atual, nova });
  CAP.recovery = false;
}

// ---------- gravações (o servidor recusa se não for admin) ----------
async function touchConfig() {
  const next = Object.assign({}, L.config, { atualizadoEm: new Date().toISOString() });
  await api('PUT', '/api/transparencia/transp/config', { data: next });
}
async function afterWrite(col) { await loadTransparencia(); emit(col); }
const COLS_TRANSP = ['parcerias', 'documentos', 'contas', 'dirigentes', 'unidades']; // só estas mudam "última atualização" da Transparência
async function saveItem(col, id, data) {
  const clean = JSON.parse(JSON.stringify(data)); delete clean.id;
  await api('PUT', `/api/transparencia/${col}/${encodeURIComponent(id)}`, { data: clean });
  if (COLS_TRANSP.includes(col)) await touchConfig();
  await afterWrite(col);
}
async function deleteItem(col, id) {
  await api('DELETE', `/api/transparencia/${col}/${encodeURIComponent(id)}`);
  if (COLS_TRANSP.includes(col)) await touchConfig();
  await afterWrite(col);
}
async function saveConfig(data) {
  const next = Object.assign({}, L.config, data, { atualizadoEm: new Date().toISOString() });
  await api('PUT', '/api/transparencia/transp/config', { data: next });
  await afterWrite('config');
}

// ---------- arquivos ----------
// Fotos muito grandes deixam o site lento: antes de enviar, reduzimos no próprio navegador (mantém o formato).
async function prepararImagem(file, maxW) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!/^(jpe?g|png|webp)$/.test(ext) || typeof createImageBitmap !== 'function') return { file };
  try {
    const bmp = await createImageBitmap(file);
    const w0 = bmp.width, h0 = bmp.height;
    const grande = maxW && w0 > maxW;
    if (!grande && file.size <= 2.5 * 1048576) { if (bmp.close) bmp.close(); return { file, width: w0, height: h0 }; }
    const k = grande ? maxW / w0 : 1;
    const w = Math.round(w0 * k), h = Math.round(h0 * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(bmp, 0, 0, w, h);
    if (bmp.close) bmp.close();
    const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    const blob = await new Promise(res => c.toBlob(res, mime, 0.86));
    if (!blob || (k === 1 && blob.size >= file.size)) return { file, width: w0, height: h0 };
    return { file: new File([blob], file.name, { type: mime }), width: w, height: h, reduzida: true, antes: file.size };
  } catch (e) { return { file }; }
}
async function uploadFile(file, opts = {}) {
  if (!CAP.canEdit) throw { code: 'not_granted', message: 'Envio de arquivos indisponível' };
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!UPLOAD_TYPES[ext]) throw { code: 'unsupported_type' };
  if (file.size > 80 * 1048576) throw { code: 'too_large' };
  const prep = ext === 'pdf' ? { file } : await prepararImagem(file, opts.maxW);
  if (prep.file.size > MAX_UPLOAD) throw { code: 'too_large' };
  const r = await api('POST', '/api/arquivos', prep.file, { raw: true, headers: { 'X-Filename': encodeURIComponent(file.name), 'Content-Type': 'application/octet-stream' } });
  return Object.assign(r, { width: prep.width, height: prep.height, reduzida: !!prep.reduzida, antes: prep.antes });
}
const ASSETS = {
  async list() { return api('GET', '/api/arquivos'); },
  async delete(name) { await api('DELETE', '/api/arquivos/' + encodeURIComponent(name)); },
};

// ---------- ouvidoria ----------
async function registrarManifestacao(m) {
  const d = await api('POST', '/api/ouvidoria', { tipo: m.tipo, anonimo: m.anonimo, nome: m.nome, contato: m.contato, msg: m.msg });
  return d.protocolo;
}
async function updateManifestacao(id, status, resposta) {
  await api('PATCH', '/api/ouvidoria/' + id, { status, resposta });
  await loadOuvidoria(); emit('ouvidoria');
}

// ---------- doações (Asaas) ----------
async function criarDoacao(valor, frequencia) {
  const d = await api('POST', '/api/doacoes/checkout', { valor, frequencia });
  return d.url;
}
const usuariosApi = {
  listar: () => api('GET', '/api/admin/usuarios'),
  criar: email => api('POST', '/api/admin/usuarios', { email }),
  redefinir: id => api('POST', `/api/admin/usuarios/${id}/senha`, {}),
  remover: id => api('DELETE', `/api/admin/usuarios/${id}`),
};
async function criarPix(valor) { return api('POST', '/api/doacoes/pix', { valor }); }
const asaasApi = {
  status: () => api('GET', '/api/admin/asaas'),
  salvar: chave => api('PUT', '/api/admin/asaas', { chave }),
  testar: () => api('POST', '/api/admin/asaas/testar', {}),
  remover: () => api('DELETE', '/api/admin/asaas'),
  salvarWebhook: token => api('PUT', '/api/admin/asaas/webhook', { token }),
  removerWebhook: () => api('DELETE', '/api/admin/asaas/webhook'),
  doacoes: () => api('GET', '/api/admin/asaas/doacoes'),
  resumo: (agrupar, n) => api('GET', `/api/admin/asaas/resumo?agrupar=${agrupar}${n ? '&n=' + n : ''}`),
  publicacao: () => api('GET', '/api/admin/asaas/publicacao'),
  salvarPublicacao: (ativo, mostrarDia) => api('PUT', '/api/admin/asaas/publicacao', { ativo, mostrarDia }),
};
