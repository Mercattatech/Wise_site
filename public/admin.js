// Área administrativa da Transparência (#adm)
(() => {
const css = `
body.is-adm footer.site,body.is-adm .proto{display:none}
.adm-top{background:var(--ink);color:#fff;padding:28px 0}
.adm-top .wrap{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
.adm-top h1{font-size:1.8rem}
.adm-top p{margin:4px 0 0;color:#C9CED4;font-size:.92rem}
.adm{display:grid;grid-template-columns:230px 1fr;gap:40px;padding:36px 24px 120px}
.adm-nav a{display:flex;justify-content:space-between;align-items:center;text-decoration:none;padding:10px 14px;border-radius:10px;font-weight:600;color:var(--ink-2)}
.adm-nav a:hover{background:var(--soft)}
.adm-nav a[aria-current="page"]{background:var(--ink);color:#fff}
.adm-nav .n{font-size:.8rem;background:var(--red-soft);color:var(--red-d);border-radius:99px;padding:1px 8px}
.adm-nav hr{border:0;border-top:1px solid var(--line);margin:12px 0}
.adm-nav .navh{margin:18px 14px 6px;font-size:.74rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
@media (max-width:900px){.adm-nav .navh{display:none}}
@media (max-width:900px){.adm{grid-template-columns:1fr;gap:20px}.adm-nav{display:flex;overflow-x:auto;gap:6px;margin:0 -24px;padding:0 24px 6px}.adm-nav a{white-space:nowrap;border:1.5px solid var(--line);border-radius:999px}.adm-nav hr{display:none}}
.adm h2{font-size:1.7rem;margin:0 0 6px}
.adm .sub{color:var(--muted);margin:0 0 24px}
.adm-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:18px}
.adm-bar input,.adm-bar select{font:inherit;font-size:.95rem;padding:10px 14px;border:1.5px solid var(--line);border-radius:10px;min-width:220px}
table.at{width:100%;border-collapse:collapse;font-size:.95rem}
table.at th{text-align:left;font-size:.82rem;color:var(--muted);font-weight:600;padding:8px 10px;border-bottom:2px solid var(--ink)}
table.at td{padding:12px 10px;border-bottom:1px solid var(--line);vertical-align:middle}
table.at tr:hover td{background:#FAFAFB}
table.at .r{text-align:right;white-space:nowrap}
table.at small{color:var(--muted);display:block}
.ab{font:600 .9rem var(--body);border:1.5px solid var(--ink);background:#fff;color:var(--ink);border-radius:999px;padding:7px 14px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.ab:hover{background:var(--ink);color:#fff}
.ab.red{border-color:var(--red-d);color:var(--red-d)}
.ab.red:hover{background:var(--red-d);color:#fff}
.ab.solid{background:var(--ink);color:#fff}
.ab[disabled]{opacity:.5;cursor:wait}
.af{display:grid;gap:28px;max-width:920px}
.af fieldset{border:1px solid var(--line);border-radius:14px;padding:22px 22px 24px;margin:0}
.af legend{font-family:var(--display);font-size:1.25rem;padding:0 8px}
.af .grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.af .wide{grid-column:1/-1}
@media (max-width:700px){.af .grid{grid-template-columns:1fr}}
.af label.l{display:block;font-weight:600;font-size:.93rem;margin-bottom:5px}
.af .req{color:var(--red-d)}
.af input[type=text],.af input[type=date],.af input[type=number],.af select,.af textarea{width:100%;font:inherit;font-size:.97rem;padding:11px 12px;border:1.5px solid #C9CED4;border-radius:10px;background:#fff}
.af textarea{min-height:90px;resize:vertical}
.af .hint.dim{background:var(--soft);border-radius:8px;padding:9px 12px;line-height:1.5}
.af .hint{font-size:.84rem;color:var(--muted);margin-top:4px}
.af .bad{border-color:var(--red-d)!important;background:#FFF7F7}
.af .file{display:flex;gap:8px;align-items:center}
.af .file input[type=text]{flex:1}
.af .file .st{font-size:.84rem;color:var(--muted)}
.rep{display:grid;gap:12px}
.rep .row{display:grid;gap:12px;align-items:end;border:1px dashed #C9CED4;border-radius:12px;padding:14px;background:#FAFAFB}
.rep .row .x{justify-self:end}
.savebar{position:sticky;bottom:0;background:rgba(255,255,255,.97);border-top:1px solid var(--line);padding:14px 0;display:flex;gap:10px;align-items:center;z-index:5}
.savebar .msg{color:var(--muted);font-size:.9rem;margin-left:auto}
.pend{list-style:none;margin:0;padding:0}
.pend>li{border:1px solid var(--line);border-radius:12px;margin-bottom:10px}
.pend details summary{cursor:pointer;padding:14px 18px;display:flex;gap:12px;align-items:center;font-weight:600;list-style:none}
.pend details summary b{font-family:var(--display);font-weight:400;font-size:1.4rem;min-width:36px;color:var(--red-d)}
.pend details ul{margin:0;padding:0 18px 14px 66px}
.pend details li{margin:6px 0;font-size:.95rem}
.ak{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:32px}
.ak div{border:1px solid var(--line);border-radius:12px;padding:16px}
.ak b{font-family:var(--display);font-weight:400;font-size:2rem;display:block;line-height:1.1}
.ak span{font-size:.9rem;color:var(--ink-2)}
@media (max-width:700px){.ak{grid-template-columns:1fr 1fr}}
.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--ink);color:#fff;padding:12px 20px;border-radius:12px;z-index:90;font-weight:600;box-shadow:0 10px 30px -10px rgba(0,0,0,.5)}
.toast.err{background:var(--red-d)}
.gate{max-width:560px;border:1px solid var(--line);border-radius:16px;padding:32px}
.adm-solo{padding:48px 24px 120px;display:flex;justify-content:center}
.gate form{display:grid;gap:14px;margin-top:20px}
.gate label{font-weight:600;font-size:.92rem;display:block;margin-bottom:4px}
.gate input[type=email],.gate input[type=password]{width:100%;font:inherit;font-size:.97rem;padding:11px 12px;border:1.5px solid #C9CED4;border-radius:10px;background:#fff}
.gate .err{color:var(--red-d);font-size:.92rem;margin:0;min-height:1.2em}
.gate .lnk{background:none;border:0;padding:0;font:inherit;font-size:.92rem;color:var(--ink-2);text-decoration:underline;cursor:pointer;justify-self:start}
.adm-who{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:.88rem;color:#C9CED4}
.cfm{position:fixed;inset:0;background:rgba(31,35,40,.6);display:flex;align-items:center;justify-content:center;z-index:95;padding:20px}
.cfm .box{background:#fff;border-radius:16px;padding:28px;max-width:460px;width:100%}
.cfm .box div{display:flex;gap:10px;justify-content:flex-end;margin-top:20px}
.msgcard{border:1px solid var(--line);border-radius:14px;padding:18px 20px;margin-bottom:12px}
.msgcard header{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:8px}
.msgcard p{white-space:pre-wrap}
`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

const NAV = [['adm', 'Painel'], ['#', 'Site público'], ['adm-site', 'Textos do site'], ['adm-numeros', 'Números de impacto'], ['adm-historia', 'Nossa história'], ['adm-servicos', 'Serviços'], ['adm-projetos', 'Projetos'], ['adm-eventos', 'Acontece (eventos e notícias)'], ['adm-parceiros', 'Parceiros'], ['adm-faq', 'Perguntas frequentes'], ['adm-contatos', 'Contatos e redes'], ['#', 'Transparência'], ['adm-parcerias', 'Parcerias'], ['adm-documentos', 'Documentos'], ['adm-contas', 'Contas bancárias'], ['adm-diretoria', 'Diretoria'], ['adm-unidades', 'Unidades'], ['adm-textos', 'Textos da Transparência'], ['#', 'Outros'], ['adm-ouvidoria', 'Ouvidoria'], ['adm-recebidas', 'Painel de doações'], ['adm-doacoes', 'Integração Asaas'], ['adm-arquivos', 'Arquivos enviados'], ['adm-usuarios', 'Usuários']];
const COLLECTION_BY = { parceria: 'parcerias', documento: 'documentos', conta: 'contas', dirigente: 'dirigentes', unidade: 'unidades' };
const LIST_ROUTE = { parcerias: 'adm-parcerias', documentos: 'adm-documentos', contas: 'adm-contas', dirigentes: 'adm-diretoria', unidades: 'adm-unidades' };
Object.assign(COLLECTION_BY, { servico: 'servicos', projeto: 'projetos', evento: 'acontece', parceiro: 'parceiros', faqitem: 'faq', numero: 'stats', marco: 'timeline' });
Object.assign(LIST_ROUTE, { servicos: 'adm-servicos', projetos: 'adm-projetos', acontece: 'adm-eventos', parceiros: 'adm-parceiros', faq: 'adm-faq', stats: 'adm-numeros', timeline: 'adm-historia' });
const SITE_KINDS = 'servico|projeto|evento|parceiro|faqitem|numero|marco';

const money = v => brl(Number(v) || 0);
const parseMoney = s => { s = String(s ?? '').trim(); if (!s) return 0; if (/,\d{1,2}$/.test(s) || s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); return Number(s.replace(/[^\d.-]/g, '')) || 0; };
const fmtMoneyInput = v => (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ---------- esquemas de formulário ----------
const F = (k, label, type = 'text', o = {}) => Object.assign({ k, label, type }, o);
const SCHEMAS = {
  parceria: [
    ['Identificação', [
      F('nome', 'Nome curto', 'text', { req: 1, wide: 1, hint: 'Aparece na lista pública. Ex.: Acolhimento · Rede Especial · recurso municipal' }),
      F('num', 'Identificação completa', 'textarea', { req: 1, wide: 1, hint: 'Número do termo, processo, edital, chamamento ou emenda, separados por " · "' }),
      F('tipo', 'Tipo de instrumento', 'select', { opts: TIPOS }), F('esfera', 'Origem do recurso', 'select', { opts: ESFERAS }),
      F('orgao', 'Órgão responsável', 'text', { req: 1 }), F('area', 'Área', 'text', { list: 'areas', hint: 'Ex.: SCFV, Acolhimento, Esporte' }),
      F('objeto', 'Descrição do objeto', 'textarea', { wide: 1, hint: 'Exigida pelo art. 11 da Lei 13.019/2014' }),
    ]],
    ['Datas e valores', [
      F('assinatura', 'Data de assinatura', 'date', { hint: 'Exigida pelo art. 11 da Lei 13.019/2014' }), F('valor', 'Valor total (R$)', 'money', { req: 1 }),
      F('ini', 'Início da vigência', 'date', { req: 1 }), F('fim', 'Fim da vigência', 'date', { req: 1 }),
    ]],
    ['Conta bancária vinculada', [F('contaBanco', 'Banco'), F('contaAgencia', 'Agência'), F('conta', 'Conta corrente')]],
    ['Documentos da parceria', [F('docs', '', 'rep', { add: 'Adicionar documento', fields: [F('nome', 'Nome do documento', 'text', { req: 1, hint: 'Ex.: Termo de colaboração, Edital, Plano de trabalho, Termo aditivo' }), F('url', 'Arquivo', 'file', { req: 1 })] })]],
    ['Repasses recebidos', [F('repasses', '', 'rep', { add: 'Adicionar repasse', fields: [F('data', 'Data do crédito', 'date', { req: 1 }), F('valor', 'Valor (R$)', 'money', { req: 1 }), F('extrato', 'Extrato bancário', 'file'), F('relatorio', 'Relatório ou demonstrativo', 'file')] })]],
    ['Prestação de contas', [
      F('pcStatus', 'Situação', 'select', { opts: PC_STATUS }), F('pcResultado', 'Resultado da análise', 'text', { hint: 'Ex.: aprovada pelo gestor em 10/03/2026' }),
      F('pcPrevista', 'Data prevista de apresentação', 'date'), F('pcApresentada', 'Data em que foi apresentada', 'date'),
      F('pc', '', 'rep', { wide: 1, add: 'Adicionar documento de prestação de contas', fields: [F('ano', 'Ano', 'text', { req: 1 }), F('desc', 'Descrição', 'text', { req: 1 }), F('url', 'Arquivo', 'file', { req: 1 })] }),
    ]],
    ['Aviso público', [F('alerta', 'Aviso de dado em revisão', 'textarea', { wide: 1, hint: 'Aparece em destaque na página da parceria e marca o item como "Em revisão". Deixe vazio quando o dado estiver confirmado.' })]],
  ],
  documento: [['Documento', [
    F('nome', 'Nome do documento', 'text', { req: 1, wide: 1 }), F('cat', 'Categoria', 'select', { opts: DOC_CATS }), F('ano', 'Ano', 'number', { req: 1 }),
    F('validade', 'Válido até', 'date', { hint: 'Para certidões. O site avisa quando vencer.' }), F('obs', 'Observação interna', 'text'),
    F('url', 'Arquivo', 'file', { req: 1, wide: 1 }),
  ]]],
  conta: [['Conta bancária', [
    F('grupo', 'Grupo', 'text', { req: 1, list: 'grupos', hint: 'Ex.: Doações e recursos próprios' }), F('uso', 'Uso da conta', 'text', { req: 1 }),
    F('banco', 'Banco'), F('agencia', 'Agência'), F('conta', 'Conta', 'text', { req: 1 }), F('ordem', 'Ordem de exibição', 'number'),
  ]]],
  dirigente: [['Dirigente', [F('nome', 'Nome', 'text', { req: 1 }), F('cargo', 'Cargo', 'text', { hint: 'Ex.: Presidente, Tesoureiro(a)' }), F('mandatoIni', 'Início do mandato', 'date'), F('mandatoFim', 'Fim do mandato', 'date'), F('ordem', 'Ordem de exibição', 'number')]]],
  unidade: [['Unidade', [
    F('codigo', 'Código', 'text', { req: 1, hint: 'Ex.: I, II, Adm' }), F('nome', 'Nome', 'text', { req: 1 }), F('tipo', 'Atividade', 'text', { wide: 1 }),
    F('end', 'Endereço', 'text', { wide: 1 }), F('protegido', 'Ocultar o endereço no site (casas de acolhimento)', 'check', { wide: 1 }),
    F('tel', 'Telefone'), F('email', 'E-mail'), F('hor', 'Horário'), F('ordem', 'Ordem de exibição', 'number'),
  ]]],
  config: [['Textos da Transparência', [
    F('intro', 'Texto de abertura', 'textarea', { wide: 1 }),
    F('financasNota', 'Nota em "Balanços e auditoria"', 'textarea', { wide: 1, hint: 'Deixe vazio para esconder o bloco "Receitas e despesas".' }),
    F('nota', 'Nota legal no rodapé da visão geral', 'textarea', { wide: 1 }),
  ]]],
};
const BLANK = {
  parceria: () => ({ nome: '', num: '', tipo: 'Fomento', esfera: 'Municipal', orgao: 'Prefeitura Municipal de Bauru', area: '', objeto: '', assinatura: '', ini: '', fim: '', valor: 0, contaBanco: 'Banco do Brasil', contaAgencia: '3015-5', conta: '', docs: [], repasses: [], pc: [], pcStatus: 'A apresentar', pcPrevista: '', pcApresentada: '', pcResultado: '', alerta: '' }),
  documento: () => ({ nome: '', cat: 'Certidões', ano: Number(TODAY.slice(0, 4)), validade: '', obs: '', url: '' }),
  conta: () => ({ grupo: 'Doações e recursos próprios', uso: '', banco: 'Banco do Brasil', agencia: '', conta: '', ordem: 50 }),
  dirigente: () => ({ nome: '', cargo: '', mandatoIni: '', mandatoFim: '', ordem: 10 }),
  unidade: () => ({ codigo: '', nome: '', tipo: '', end: '', protegido: false, tel: '', email: '', hor: '', ordem: 10 }),
};


// ---------- conteúdo do site público (textos, serviços, projetos, eventos, parceiros...) ----------
const linhasTxt = a => (Array.isArray(a) ? a : []).join('\n');
const dasLinhas = v => String(v || '').split('\n').map(x => x.trim()).filter(Boolean);
const toParas = a => (a && a.length ? a : ['']).map(p => ({ p }));
const fromParas = a => (a || []).map(x => String(x.p || '').trim()).filter(Boolean);
const toContatos = a => (a || []).map(([nome, tel]) => ({ nome, tel }));
const fromContatos = a => (a || []).filter(c => (c.nome || '').trim() || (c.tel || '').trim()).map(c => [c.nome.trim(), c.tel.trim()]);
const toIds = a => (a || []).join(', ');
const fromIds = v => String(v || '').split(/[,\s]+/).filter(Boolean);
// Tamanhos recomendados das imagens (mostrados embaixo de cada campo de foto)
const DIM = {
  hero:   { w: 1920, h: 1080, min: 1600, max: 2200, forma: 'horizontal, proporção 16:9', onde: 'Fundo da abertura da página inicial, em tela cheia. O título fica na esquerda e escurece a foto: deixe o assunto principal (rostos, grupo) no centro e na direita.' },
  quem:   { w: 1200, h: 800, min: 900, max: 1600, forma: 'horizontal, proporção 3:2', onde: 'Ao lado da missão e da visão, na página Quem somos. Aparece inteira, sem cortes.' },
  doe:    { w: 1200, h: 800, min: 900, max: 1600, forma: 'horizontal, proporção 3:2', onde: 'Abaixo do título da página de doação. As bordas podem ser cortadas um pouco.' },
  servico:{ w: 1200, h: 900, min: 900, max: 1600, forma: 'horizontal, proporção 4:3', onde: 'Cartão grande do serviço (página inicial e "O que fazemos"), com texto por cima na parte de baixo: deixe a parte de baixo da foto "calma".' },
  projeto:{ w: 1200, h: 900, min: 800, max: 1600, forma: 'proporção 4:3 (horizontal)', onde: 'Cartão do projeto (4:3) e faixa larga no topo da página do projeto, que corta em cima e embaixo: mantenha o assunto no centro. Para cartaz vertical, marque "A imagem é um cartaz".' },
  evento: { w: 1200, h: 900, min: 800, max: 1600, forma: 'proporção 4:3 (horizontal)', onde: 'Capa do cartão em Acontece (4:3) e, na página do item, ao lado do texto.' },
  galeria:{ w: 900, h: 1200, min: 600, max: 1400, forma: 'vertical, proporção 3:4', onde: 'Galeria da página do item. As fotos aparecem em colunas 3:4; fotos horizontais são cortadas nas laterais.' },
  logo:   { w: 400, h: 160, min: 240, max: 800, forma: 'horizontal, PNG com fundo transparente', onde: 'Quadro branco de 150 × 96 px na lista de parceiros. A logo cabe inteira, sem cortes: prefira margem pequena.' },
};
const dimHTML = d => d ? `<p class="hint dim"><b>Tamanho ideal:</b> ${d.w} × ${d.h} px (${d.forma}). Mínimo: ${d.min} px de largura. JPG, PNG ou WebP, até 20 MB. Fotos maiores que ${d.max} px são reduzidas automaticamente.<br><b>Onde aparece:</b> ${d.onde}</p>` : '';
const FP = (extra = {}) => F('texto', '', 'rep', Object.assign({ wide: 1, add: 'Adicionar parágrafo', fields: [F('p', 'Parágrafo', 'textarea', { wide: 1 })] }, extra));
const FC = () => F('contatos', '', 'rep', { wide: 1, add: 'Adicionar contato', fields: [F('nome', 'Nome ou descrição'), F('tel', 'Telefone ou informação')] });

const detalhes = [F('publico', 'Para quem'), F('onde', 'Onde'), F('quando', 'Quando')];
SCHEMAS.servico = [
  ['Serviço', [F('titulo', 'Título', 'text', { req: 1, wide: 1 }), F('resumo', 'Resumo (abre a página do serviço)', 'textarea', { req: 1, wide: 1 }), F('img', 'Foto', 'file', { wide: 1, dim: DIM.servico, hint: 'Deixe vazio para um cartão sem foto (como o do acolhimento, para proteger as crianças).' })]],
  ['Cartão na página inicial', [F('tituloHome', 'Título curto'), F('tagHome', 'Etiqueta', 'text', { hint: 'Ex.: 565 por dia' }), F('resumoHome', 'Texto do cartão', 'textarea', { wide: 1 })]],
  ['Cartão em "O que fazemos"', [F('tagLista', 'Etiqueta', 'text', { hint: 'Ex.: 6 a 15 anos' })]],
  ['Informações da página', detalhes],
  ['Texto da página', [FP()]],
  ['Contatos', [FC()]],
  ['Parcerias que financiam', [F('parcerias', 'Códigos das parcerias', 'text', { wide: 1, hint: 'Separe por vírgula. O código é o da Transparência (ex.: 3380, 3378). Aparecem como links na página.' })]],
  ['Posição', [F('ordem', 'Ordem de exibição', 'number', { hint: 'Menor número aparece primeiro.' })]],
];
SCHEMAS.projeto = [
  ['Projeto', [F('nome', 'Nome', 'text', { req: 1 }), F('area', 'Área', 'select', { opts: AREAS_PROJETO }), F('resumo', 'Resumo (cartão e abertura da página)', 'textarea', { req: 1, wide: 1 }), F('img', 'Foto ou cartaz', 'file', { wide: 1, dim: DIM.projeto }), F('poster', 'A imagem é um cartaz (aparece ao lado do texto, sem cortar)', 'check', { wide: 1 })]],
  ['Informações da página', [...detalhes, F('custo', 'Custo')]],
  ['Texto da página', [FP()]],
  ['Grade de horários (opcional)', [F('grade', '', 'rep', { wide: 1, add: 'Adicionar oficina', fields: [F('unidade', 'Unidade'), F('oficina', 'Oficina'), F('horario', 'Dias e horários', 'text', { wide: 1 })] })]],
  ['Contatos', [FC()]],
  ['Parcerias que financiam', [F('parcerias', 'Códigos das parcerias', 'text', { wide: 1, hint: 'Separe por vírgula (opcional).' })]],
  ['Posição', [F('ordem', 'Ordem de exibição', 'number')]],
];
SCHEMAS.evento = [['Evento, notícia ou material', [
  F('tipo', 'Tipo', 'select', { opts: TIPOS_ACONTECE }), F('data', 'Data', 'text', { hint: 'Como deve aparecer. Ex.: 20/08/2026' }),
  F('titulo', 'Título', 'text', { req: 1, wide: 1 }), F('texto', 'Texto', 'textarea', { req: 1, wide: 1 }),
  F('img', 'Foto de capa', 'file', { wide: 1, dim: DIM.evento }), F('pdf', 'Arquivo para baixar (PDF)', 'file', { wide: 1, hint: 'Opcional. Ex.: edição do Wise News.' }),
  F('galeria', '', 'rep', { wide: 1, add: 'Adicionar foto à galeria', fields: [F('url', 'Foto', 'file', { dim: DIM.galeria })] }),
  F('ordem', 'Ordem de exibição', 'number', { hint: 'Menor número aparece primeiro (mais recente = 0).' }),
]]];
SCHEMAS.parceiro = [['Parceiro', [
  F('nome', 'Nome', 'text', { req: 1 }), F('grupo', 'Grupo', 'select', { opts: GRUPOS_PARCEIROS }),
  F('arquivo', 'Logo', 'file', { req: 1, wide: 1, dim: DIM.logo }),
  F('destaque', 'Mostrar na página inicial', 'check', { wide: 1 }), F('ordem', 'Ordem de exibição', 'number'),
]]];
SCHEMAS.faqitem = [['Pergunta', [F('pergunta', 'Pergunta', 'text', { req: 1, wide: 1 }), F('resposta', 'Resposta', 'textarea', { req: 1, wide: 1 }), F('onde', 'Onde aparece', 'select', { opts: FAQ_LOCAIS }), F('ordem', 'Ordem de exibição', 'number')]]];
SCHEMAS.numero = [['Número de impacto', [F('n', 'Número', 'text', { req: 1, hint: 'Ex.: 565 ou 622.200' }), F('ordem', 'Ordem de exibição', 'number'), F('t', 'Descrição', 'text', { req: 1, wide: 1 })]]];
SCHEMAS.marco = [['Marco da história', [F('ano', 'Ano', 'text', { req: 1 }), F('ordem', 'Ordem de exibição', 'number'), F('texto', 'O que aconteceu', 'textarea', { req: 1, wide: 1 })]]];

// textos fixos das páginas, agrupados por página
const tx = (k, label, type = 'text', o = {}) => F(k, label, type, Object.assign({ wide: type === 'textarea' || type === 'file' ? 1 : 0 }, o));
SCHEMAS.site = [
  ['Faixa de aviso (topo do site)', [tx('faixa', 'Texto da faixa', 'textarea', { hint: 'Deixe vazio para esconder a faixa.' })]],
  ['Página inicial · abertura', [tx('hero_selo', 'Selo acima do título'), tx('hero_titulo', 'Título', 'text', { wide: 1 }), tx('hero_texto', 'Texto', 'textarea'), tx('hero_btn1', 'Botão principal'), tx('hero_btn2', 'Botão secundário'), tx('hero_img', 'Foto de fundo', 'file', { dim: DIM.hero }), tx('hero_alt', 'Descrição da foto (acessibilidade)', 'text', { wide: 1 })]],
  ['Página inicial · seções', [
    tx('home_fazemos_titulo', 'O que fazemos · título'), tx('home_fazemos_texto', 'O que fazemos · texto', 'textarea'),
    tx('home_transp_titulo', 'Transparência · título'), tx('home_transp_btn', 'Transparência · botão'), tx('home_transp_texto', 'Transparência · texto', 'textarea'),
    tx('home_acontece_titulo', 'Acontece · título'), tx('home_acontece_texto', 'Acontece · texto', 'textarea'),
    tx('home_parc_titulo', 'Parceiros · título'), tx('home_parc_texto', 'Parceiros · texto', 'textarea'),
    tx('home_doe_titulo', 'Quadro "Doe" · título'), tx('home_doe_btn', 'Quadro "Doe" · botão'), tx('home_doe_texto', 'Quadro "Doe" · texto', 'textarea'),
    tx('home_part_titulo', 'Quadro "Participe" · título'), tx('home_part_btn', 'Quadro "Participe" · botão'), tx('home_part_texto', 'Quadro "Participe" · texto', 'textarea'),
  ]],
  ['Quem somos', [tx('qs_titulo', 'Título', 'text', { wide: 1 }), tx('qs_lead', 'Texto de abertura', 'textarea'), tx('qs_historia', 'Título da história'), tx('qs_img', 'Foto', 'file', { dim: DIM.quem }), tx('qs_img_alt', 'Descrição da foto', 'text', { wide: 1 }),
    tx('qs_dir_titulo', 'Diretoria · título'), tx('qs_dir_texto', 'Diretoria · texto', 'text', { wide: 1 }), tx('qs_ata', 'Ata da diretoria (PDF)', 'file'),
    tx('qs_uni_titulo', 'Unidades · título'), tx('qs_uni_texto', 'Unidades · texto', 'textarea'),
    tx('qs_premio_titulo', 'Prêmio · título'), tx('qs_premio_texto', 'Prêmio · texto', 'textarea')]],
  ['O que fazemos', [tx('of_titulo', 'Título'), tx('of_lead', 'Texto de abertura', 'textarea'), tx('of_servicos', 'Título da lista de serviços'), tx('of_projetos', 'Título da lista de projetos')]],
  ['Acontece na Wise', [tx('ac_titulo', 'Título'), tx('ac_lead', 'Texto de abertura', 'textarea'), tx('ac_video_texto', 'Rodapé · texto antes do link'), tx('ac_video_link', 'Rodapé · texto do link'), tx('ac_video_url', 'Rodapé · endereço do link', 'text', { wide: 1 })]],
  ['Parceiros', [tx('pc_titulo', 'Título'), tx('pc_lead', 'Texto de abertura', 'textarea', { hint: 'Use {n} para mostrar o número de parceiros.' }), tx('pc_apoiadores', 'Título do grupo "Apoiadores"'), tx('pc_cta_titulo', 'Quadro final · título'), tx('pc_cta_btn', 'Quadro final · botão'), tx('pc_cta_texto', 'Quadro final · texto', 'textarea')]],
  ['Participe', [tx('pt_titulo', 'Título'), tx('pt_lead', 'Texto de abertura', 'textarea'), tx('pt_doar_titulo', 'Quadro Doar · título'), tx('pt_doar_btn', 'Quadro Doar · botão'), tx('pt_doar_texto', 'Quadro Doar · texto', 'textarea'), tx('pt_emp_titulo', 'Quadro Empresas · título'), tx('pt_emp_btn', 'Quadro Empresas · botão'), tx('pt_emp_texto', 'Quadro Empresas · texto', 'textarea'), tx('pt_vol_titulo', 'Voluntário · título'), tx('pt_vol_texto', 'Voluntário · texto', 'textarea')]],
  ['Contato', [tx('ct_titulo', 'Título'), tx('ct_lead', 'Texto de abertura', 'textarea'), tx('ct_unidades', 'Título da lista de unidades')]],
  ['Página de doação', [tx('dc_titulo', 'Título', 'text', { wide: 1 }), tx('dc_lead', 'Texto de abertura', 'textarea'), tx('dc_foto', 'Foto', 'file', { dim: DIM.doe }), tx('dc_foto_alt', 'Descrição da foto', 'text', { wide: 1 }), tx('dc_onde_titulo', 'Título "para onde vai"'), tx('dc_onde', 'Lista "para onde vai a doação"', 'textarea', { hint: 'Um item por linha.' }), tx('dc_transp', 'Frase sobre transparência', 'textarea'), tx('dc_faq_titulo', 'Título das perguntas')]],
  ['Perguntas, termos e privacidade', [tx('fq_titulo', 'Título das perguntas frequentes'), tx('termos_titulo', 'Termos de uso · título'), tx('termos_texto', 'Termos de uso · texto', 'textarea', { hint: 'Separe os parágrafos com uma linha em branco.' }), tx('priv_titulo', 'Privacidade · título'), tx('priv_texto', 'Privacidade · texto', 'textarea', { hint: 'Separe os parágrafos com uma linha em branco.' })]],
  ['Rodapé', [tx('rodape_texto', 'Texto abaixo do logo', 'textarea')]],
  ['Botão do WhatsApp (canto da tela)', [tx('wa_numero', 'Número com DDD', 'text', { hint: 'Ex.: +55 14 3208-7400. Deixe vazio para esconder o botão.' }), tx('wa_rotulo', 'Texto do botão (computador)'), tx('wa_mensagem', 'Mensagem pronta ao abrir a conversa', 'textarea')]],
];
SCHEMAS.org = [
  ['Dados da associação', [F('nome', 'Nome', 'text', { req: 1 }), F('cnpj', 'CNPJ'), F('abertura', 'Ativa desde'), F('email', 'E-mail'), F('tel', 'Telefone'), F('horario', 'Horário de atendimento'), F('sede', 'Endereço da sede', 'text', { wide: 1 })]],
  ['Missão, visão e valores', [F('missao', 'Missão', 'textarea', { wide: 1 }), F('visao', 'Visão', 'textarea', { wide: 1 }), F('valores', 'Valores', 'textarea', { wide: 1, hint: 'Um valor por linha.' })]],
  ['Redes sociais', [F('redes', '', 'rep', { wide: 1, add: 'Adicionar rede', fields: [F('rede', 'Rede', 'select', { opts: ['Instagram', 'Facebook', 'YouTube', 'LinkedIn'] }), F('url', 'Endereço (link)', 'text', { req: 1 })] })]],
];

// conversões entre o formato guardado e o formato do formulário
const SITE = {
  servico: { col: 'servicos', list: 'adm-servicos', slug: 'servico-', novo: 'Novo serviço', nome: x => x.titulo,
    blank: () => ({ titulo: '', resumo: '', img: '', tituloHome: '', tagHome: '', resumoHome: '', tagLista: '', publico: '', onde: '', quando: '', texto: toParas(), contatos: [], parcerias: '', ordem: 50 }),
    toForm: x => ({ ...x, texto: toParas(x.texto), contatos: toContatos(x.contatos), parcerias: toIds(x.parcerias) }),
    fromForm: d => ({ ...d, texto: fromParas(d.texto), contatos: fromContatos(d.contatos), parcerias: fromIds(d.parcerias) }) },
  projeto: { col: 'projetos', list: 'adm-projetos', slug: 'projeto-', novo: 'Novo projeto', nome: x => x.nome,
    blank: () => ({ nome: '', area: AREAS_PROJETO[0], resumo: '', img: '', poster: false, publico: '', onde: '', quando: '', custo: 'Gratuito', texto: toParas(), grade: [], contatos: [], parcerias: '', ordem: 50 }),
    toForm: x => ({ ...x, poster: !!x.poster, texto: toParas(x.texto), contatos: toContatos(x.contatos), parcerias: toIds(x.parcerias),
      grade: Object.entries(x.grade || {}).flatMap(([unidade, rows]) => rows.map(([oficina, horario]) => ({ unidade, oficina, horario }))) }),
    fromForm: d => {
      const grade = {}; (d.grade || []).filter(g => (g.oficina || '').trim()).forEach(g => { (grade[g.unidade.trim() || 'Unidade'] ||= []).push([g.oficina.trim(), g.horario.trim()]); });
      const o = { ...d, texto: fromParas(d.texto), contatos: fromContatos(d.contatos), parcerias: fromIds(d.parcerias), grade };
      if (!Object.keys(grade).length) delete o.grade; if (!o.poster) delete o.poster; if (!o.parcerias.length) delete o.parcerias; return o;
    } },
  evento: { col: 'acontece', list: 'adm-eventos', slug: 'acontece-', novo: 'Novo item em Acontece', nome: x => x.titulo,
    blank: () => ({ tipo: TIPOS_ACONTECE[0], data: '', titulo: '', texto: '', img: '', pdf: '', galeria: [], ordem: 0 }),
    toForm: x => ({ ...x, pdf: x.pdf || '', img: x.img || '', galeria: (x.galeria || []).map(url => ({ url })) }),
    fromForm: d => { const o = { ...d, galeria: (d.galeria || []).map(g => g.url.trim()).filter(Boolean) }; if (!o.galeria.length) delete o.galeria; if (!o.pdf) delete o.pdf; if (!o.img) o.img = null; return o; } },
  parceiro: { col: 'parceiros', list: 'adm-parceiros', novo: 'Novo parceiro', nome: x => x.nome, blank: () => ({ nome: '', arquivo: '', grupo: 'Apoiadores', destaque: false, ordem: 500 }), toForm: x => x, fromForm: d => d },
  faqitem: { col: 'faq', list: 'adm-faq', novo: 'Nova pergunta', nome: x => x.pergunta, blank: () => ({ pergunta: '', resposta: '', onde: FAQ_LOCAIS[0], ordem: 50 }), toForm: x => x, fromForm: d => d },
  numero: { col: 'stats', list: 'adm-numeros', novo: 'Novo número', nome: x => x.n, blank: () => ({ n: '', t: '', ordem: 50 }), toForm: x => x, fromForm: d => d },
  marco: { col: 'timeline', list: 'adm-historia', novo: 'Novo marco', nome: x => x.ano, blank: () => ({ ano: '', texto: '', ordem: 50 }), toForm: x => x, fromForm: d => d },
};
Object.entries(SITE).forEach(([k, v]) => { BLANK[k] = v.blank; });
const SINGLES = {
  'adm-site': { kind: 'site', col: 'site', id: 'textos', titulo: 'Textos do site', get: () => ({ ...TX, dc_onde: linhasTxt(Array.isArray(TX.dc_onde) ? TX.dc_onde : dasLinhas(TX.dc_onde)) }), fromForm: d => ({ ...d, dc_onde: dasLinhas(d.dc_onde) }) },
  'adm-contatos': { kind: 'org', col: 'site', id: 'org', titulo: 'Contatos e redes', get: () => ({ ...ORG, valores: linhasTxt(ORG.valores), redes: (ORG.redes || []).map(([rede, url]) => ({ rede, url })) }), fromForm: d => ({ ...d, valores: dasLinhas(d.valores), redes: (d.redes || []).filter(r => (r.url || '').trim()).map(r => [r.rede, r.url.trim()]) }) },
};
const SINGLE_BY_KIND = Object.fromEntries(Object.entries(SINGLES).map(([route, v]) => [v.kind, { ...v, route }]));
const isSingle = k => k === 'config' || !!SINGLE_BY_KIND[k];
const kindList = k => k === 'parceiro' ? L.parceiros : (L[COLLECTION_BY[k]] || []);
const singleView = kind => { const sg = SINGLE_BY_KIND[kind]; S_.kind = kind; S_.cur = JSON.parse(JSON.stringify(sg.get())); return formView(kind, kind, S_.cur, false); };
const nameOf = (it, kind) => (SITE[kind] ? SITE[kind].nome(it) : '') || it.nome || it.uso || '';

// listas do painel
const orderCol = (a, b) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0);
const listaSite = (titulo, sub, kind, rows, cols, row) => simpleList(titulo, sub, kind, rows.slice().sort(orderCol), cols, row);
const listServicos = () => listaSite('Serviços', 'Serviços socioassistenciais mostrados na página inicial e em "O que fazemos".', 'servico', L.servicos, ['Título', 'Etiqueta', 'Ordem'], r => [`<b>${esc(r.titulo)}</b><small>${esc(r.resumo)}</small>`, esc(r.tagLista || ''), r.ordem ?? '']);
const listProjetos = () => listaSite('Projetos', 'Projetos de arte, esporte e qualificação.', 'projeto', L.projetos, ['Projeto', 'Área', 'Ordem'], r => [`<b>${esc(r.nome)}</b><small>${esc(r.resumo)}</small>`, esc(r.area), r.ordem ?? '']);
const listEventos = () => listaSite('Acontece (eventos e notícias)', 'Eventos, notícias, edições do Wise News e materiais para baixar.', 'evento', L.acontece, ['Data', 'Título', 'Tipo', 'Ordem'], r => [esc(r.data), `<b>${esc(r.titulo)}</b>`, esc(r.tipo), r.ordem ?? '']);
const listParceiros = () => listaSite('Parceiros', 'Logos dos parceiros, por grupo. Marque "Mostrar na página inicial" para destacar.', 'parceiro', L.parceiros, ['Logo', 'Nome', 'Grupo', 'Início', 'Ordem'], r => [`<img src="${esc(logoSrc(r.arquivo))}" alt="" style="height:34px;width:auto">`, `<b>${esc(r.nome)}</b>`, esc(r.grupo), r.destaque ? '<span class="pill ok">Sim</span>' : '–', r.ordem ?? '']);
const listFaq = () => listaSite('Perguntas frequentes', 'Aparecem em "Perguntas frequentes" e na página de doação.', 'faqitem', L.faq, ['Pergunta', 'Onde aparece', 'Ordem'], r => [`<b>${esc(r.pergunta)}</b>`, esc(r.onde), r.ordem ?? '']);
const listNumeros = () => listaSite('Números de impacto', 'Faixa de números logo abaixo da abertura da página inicial.', 'numero', L.stats, ['Número', 'Descrição', 'Ordem'], r => [`<b>${esc(r.n)}</b>`, esc(r.t), r.ordem ?? '']);
const listMarcos = () => listaSite('Nossa história', 'Linha do tempo da página Quem somos.', 'marco', L.timeline, ['Ano', 'O que aconteceu', 'Ordem'], r => [`<b>${esc(r.ano)}</b>`, esc(r.texto), r.ordem ?? '']);

// ---------- estado ----------
const S_ = { editing: false, dirty: false, form: null, kind: null, id: null, isNew: false, cur: null, skipHash: false };
const toast = (t, err) => { document.querySelectorAll('.toast').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'toast' + (err ? ' err' : ''); d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 4200); };
const confirmBox = (title, text, ok = 'Confirmar', danger) => new Promise(res => {
  const d = document.createElement('div'); d.className = 'cfm'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  d.innerHTML = `<div class="box"><h3 style="margin-bottom:8px">${title}</h3><p>${text}</p><div><button class="ab" type="button" data-r="0">Cancelar</button><button class="ab ${danger ? 'red' : 'solid'}" type="button" data-r="1">${ok}</button></div></div>`;
  document.body.appendChild(d); d.querySelector('[data-r="1"]').focus();
  d.onclick = e => { const r = e.target.dataset && e.target.dataset.r; if (r !== undefined || e.target === d) { d.remove(); res(r === '1'); } };
});

// ---------- pendências ----------
function pendencias() {
  const P2 = [];
  const add = (key, title, items) => items.length && P2.push({ key, title, items });
  const pr = L.parcerias;
  add('alerta', 'parcerias com dado em revisão', pr.filter(p => p.alerta).map(p => [p.nome, 'adm-parceria-' + p.id]));
  add('pc', 'parcerias encerradas sem prestação de contas publicada', pr.filter(p => p.fim < TODAY && !pcOk(p.pcStatus) && p.pcStatus !== 'Rejeitada').map(p => [p.nome, 'adm-parceria-' + p.id]));
  add('objeto', 'parcerias sem descrição do objeto (MROSC)', pr.filter(p => !p.objeto).map(p => [p.nome, 'adm-parceria-' + p.id]));
  add('assin', 'parcerias sem data de assinatura (MROSC)', pr.filter(p => !p.assinatura).map(p => [p.nome, 'adm-parceria-' + p.id]));
  add('rel', 'repasses sem relatório', pr.flatMap(p => p.repasses.filter(r => !r.relatorio).map(r => [`${p.nome} · ${dt(r.data)}`, 'adm-parceria-' + p.id])));
  add('semdoc', 'parcerias sem nenhum documento', pr.filter(p => !p.docs.length).map(p => [p.nome, 'adm-parceria-' + p.id]));
  const cert = L.documentos.filter(d => d.cat === 'Certidões');
  add('venc', 'certidões vencidas', cert.filter(d => d.validade && d.validade < TODAY).map(d => [`${d.nome} (venceu em ${dt(d.validade)})`, 'adm-documento-' + d.id]));
  add('val', 'certidões sem data de validade', cert.filter(d => !d.validade).map(d => [d.nome, 'adm-documento-' + d.id]));
  const anos = new Set(L.documentos.filter(d => d.cat === 'Balanços e auditoria').map(d => d.ano)); const falt = [];
  for (let y = 2016; y < Number(TODAY.slice(0, 4)); y++) if (!anos.has(y)) falt.push([`Balanço de ${y}`, 'adm-documento-novo']);
  add('bal', 'anos sem demonstrações financeiras', falt);
  add('ouv', 'manifestações novas na ouvidoria', L.ouvidoria.filter(m => m.status === 'Nova').map(m => [`${m.protocolo} · ${m.tipo}`, 'adm-ouvidoria']));
  add('cargo', 'dirigentes sem cargo informado', L.dirigentes.filter(d => !d.cargo).map(d => [d.nome, 'adm-dirigente-' + d.id]));
  return P2;
}

// ---------- telas ----------
const whoBar = () => CAP.session ? `<span class="adm-who">${esc(CAP.email)}${CAP.recovery ? '' : `<button class="ab" type="button" data-chpw style="background:transparent;color:#fff;border-color:#fff">Alterar senha</button>`}<button class="ab" type="button" data-signout style="background:transparent;color:#fff;border-color:#fff">Sair</button></span>` : '';
const topBar = (detail) => `<div class="adm-top"><div class="wrap"><div><h1>Área administrativa</h1>${detail ? `<p>${detail}</p>` : ''}</div><span style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">${whoBar()}<a class="ab" style="background:transparent;color:#fff;border-color:#fff" href="#transparencia">Ver a Transparência pública</a></span></div></div>`;
const gateShell = body => `${topBar('')}<div class="adm-solo">${body}</div>`;
const shell = (h, body) => `${topBar(`Transparência · ${L.source === 'banco' ? 'dados do banco' : 'dados de reserva do site atual'} · última atualização ${fmtDT(L.config.atualizadoEm)}`)}
<div class="wrap adm"><nav class="adm-nav" aria-label="Área administrativa">${NAV.map(([r, t]) => r === '-' ? '<hr>' : r === '#' ? `<p class="navh">${t}</p>` : `<a href="#${r}" ${navActive(h, r) ? 'aria-current="page"' : ''}>${t}${r === 'adm-ouvidoria' && L.ouvidoria.filter(m => m.status === 'Nova').length ? `<span class="n">${L.ouvidoria.filter(m => m.status === 'Nova').length}</span>` : ''}</a>`).join('')}</nav><div id="admBody">${body}</div></div>`;
const navActive = (h, r) => h === r || Object.entries(SITE).some(([k, v]) => v.list === r && h.startsWith(`adm-${k}-`)) || (r === 'adm-parcerias' && h.startsWith('adm-parceria-')) || (r === 'adm-documentos' && h.startsWith('adm-documento-')) || (r === 'adm-contas' && h.startsWith('adm-conta-')) || (r === 'adm-diretoria' && h.startsWith('adm-dirigente-')) || (r === 'adm-unidades' && h.startsWith('adm-unidade-'));

function gate() {
  if (!CAP.ready) return `<div class="gate"><h2>Verificando seu acesso…</h2><p class="muted">Isso leva poucos segundos.</p></div>`;
  if (!CAP.sb) return `<div class="gate"><h2>Área administrativa indisponível</h2><p>Não foi possível falar com o servidor do site agora. Tente de novo em instantes; se continuar, avise quem cuida do site.</p><a class="ab" href="#transparencia">Voltar para a Transparência</a></div>`;
  if (CAP.recovery) return `<div class="gate"><h2>Alterar senha</h2><p class="muted">Use pelo menos 10 caracteres.</p>
    <form id="gNew" novalidate><div><label for="gPw0">Senha atual</label><input type="password" id="gPw0" autocomplete="current-password" required></div><div><label for="gPw1">Nova senha</label><input type="password" id="gPw1" autocomplete="new-password" minlength="10" required></div>
    <div><label for="gPw2">Repita a nova senha</label><input type="password" id="gPw2" autocomplete="new-password" required></div>
    <p class="err" id="gErr" role="alert"></p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="ab solid" type="submit" id="gBtn">Salvar nova senha</button>${CAP.session ? '<button class="ab" type="button" id="gCancel">Cancelar</button>' : ''}</div></form></div>`;
  if (!CAP.session) return `<div class="gate"><h2>Entrar</h2><p class="muted">Acesso restrito à equipe que administra a Transparência.</p>
    <form id="gLogin" novalidate><div><label for="gEmail">E-mail</label><input type="email" id="gEmail" autocomplete="username" required></div>
    <div><label for="gPw">Senha</label><input type="password" id="gPw" autocomplete="current-password" required></div>
    <p class="err" id="gErr" role="alert"></p>
    <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><button class="ab solid" type="submit" id="gBtn">Entrar</button><button class="lnk" type="button" id="gForgot">Esqueci minha senha</button></div></form></div>`;
  if (!CAP.canEdit) return `<div class="gate"><h2>Acesso restrito</h2><p>A conta <b>${esc(CAP.email)}</b> não tem permissão para administrar a Transparência. Peça a quem administra o site para cadastrar você.</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="ab solid" type="button" data-signout>Sair</button><a class="ab" href="#transparencia">Voltar para a Transparência</a></div></div>`;
  return null;
}

function bindSignout() {
  document.querySelectorAll('[data-chpw]').forEach(b => b.onclick = () => { if (S_.dirty) return toast('Salve ou descarte as alterações antes.', true); S_.editing = false; CAP.recovery = true; emit('auth'); });
  document.querySelectorAll('[data-signout]').forEach(b => b.onclick = async () => { b.disabled = true; try { await signOut(); } catch (e) { b.disabled = false; toast('Não foi possível sair agora.', true); } });
}

function bindGate() {
  bindSignout();
  const err = $('#gErr'), btn = $('#gBtn');
  const login = $('#gLogin');
  if (login) {
    $('#gEmail').focus();
    login.onsubmit = async e => {
      e.preventDefault();
      const email = $('#gEmail').value.trim(), pw = $('#gPw').value;
      if (!email || !pw) { err.textContent = 'Informe e-mail e senha.'; return; }
      btn.disabled = true; btn.textContent = 'Entrando…'; err.textContent = '';
      try { await signIn(email, pw); }
      catch (x) {
        btn.disabled = false; btn.textContent = 'Entrar';
        err.textContent = x.code === 'rate_limit' ? 'Muitas tentativas. Aguarde alguns minutos.' : x.code === 'unauthorized' ? 'E-mail ou senha incorretos.' : 'Não foi possível entrar agora. Tente de novo.';
        $('#gPw').value = ''; $('#gPw').focus();
      }
    };
    $('#gForgot').onclick = async () => {
      const email = $('#gEmail').value.trim();
      if (!email) { err.textContent = 'Digite seu e-mail acima e clique de novo em "Esqueci minha senha".'; $('#gEmail').focus(); return; }
      err.textContent = '';
      toast('Para redefinir a senha, peça a quem administra o servidor do site (comando npm run admin:senha).');
    };
  }
  const nw = $('#gNew');
  if (nw) $('#gPw0').focus();
  const cancel = $('#gCancel');
  if (cancel) cancel.onclick = () => { CAP.recovery = false; emit('auth'); };
  if (nw) nw.onsubmit = async e => {
    e.preventDefault();
    const a0 = $('#gPw0').value, a = $('#gPw1').value, b = $('#gPw2').value;
    if (!a0) { err.textContent = 'Informe a senha atual.'; return; }
    if (a.length < 10) { err.textContent = 'A senha precisa ter pelo menos 10 caracteres.'; return; }
    if (a !== b) { err.textContent = 'As senhas não são iguais.'; return; }
    btn.disabled = true; err.textContent = '';
    try { await setNewPassword(a0, a); toast('Senha alterada.'); emit('auth'); }
    catch (x) { btn.disabled = false; err.textContent = x.message || 'Não foi possível salvar agora.'; }
  };
}

function painel() {
  const pend = pendencias();
  return `<h2>Painel</h2><p class="sub">O que está publicado e o que falta para a Transparência ficar completa.</p>
  <div class="ak"><div><b>${L.parcerias.length}</b><span>parcerias</span></div><div><b>${L.documentos.length}</b><span>documentos</span></div><div><b>${L.contas.length + new Set(L.parcerias.map(p => p.conta).filter(Boolean)).size}</b><span>contas bancárias</span></div><div><b>${L.ouvidoria.filter(m => m.status !== 'Respondida').length}</b><span>manifestações em aberto</span></div></div>
  <div class="adm-bar"><h3 style="font-size:1.3rem">Pendências</h3><span style="display:flex;gap:8px;flex-wrap:wrap"><a class="ab solid" href="#adm-parceria-nova">Nova parceria</a><a class="ab" href="#adm-documento-novo">Novo documento</a></span></div>
  ${pend.length ? `<ul class="pend">${pend.map(p => `<li><details><summary><b>${p.items.length}</b>${p.title}</summary><ul>${p.items.map(([t, r]) => `<li><a href="#${r}">${esc(t)}</a></li>`).join('')}</ul></details></li>`).join('')}</ul>` : '<p>Nenhuma pendência. Tudo publicado.</p>'}`;
}

function listParcerias() {
  return `<div class="adm-bar"><div><h2>Parcerias</h2><p class="sub" style="margin:0">Termos de fomento e colaboração com o poder público.</p></div><a class="ab solid" href="#adm-parceria-nova">Nova parceria</a></div>
  <div class="adm-bar"><input type="search" id="aq" placeholder="Buscar parceria" aria-label="Buscar parceria"></div>
  <div class="tscroll"><table class="at"><thead><tr><th>Parceria</th><th>Vigência</th><th class="r">Valor</th><th>Situação</th><th></th></tr></thead><tbody id="atb">${L.parcerias.map(p => `<tr data-s="${esc((p.nome + ' ' + p.num + ' ' + p.orgao).toLowerCase())}"><td><b>${esc(p.nome)}</b><small>${esc(p.num.split(' · ')[0])}</small></td><td>${dt(p.ini)} a ${dt(p.fim)}</td><td class="r">${money(p.valor)}</td><td>${pStatus(p)}</td><td class="r"><a class="ab" href="#adm-parceria-${p.id}">Editar</a></td></tr>`).join('')}</tbody></table></div>`;
}
function listDocs() {
  return `<div class="adm-bar"><div><h2>Documentos</h2><p class="sub" style="margin:0">Estatuto, atas, certidões, balanços e relatórios.</p></div><a class="ab solid" href="#adm-documento-novo">Novo documento</a></div>
  <div class="adm-bar"><input type="search" id="aq" placeholder="Buscar documento" aria-label="Buscar documento"></div>
  <div class="tscroll"><table class="at"><thead><tr><th>Ano</th><th>Documento</th><th>Categoria</th><th>Validade</th><th></th></tr></thead><tbody id="atb">${L.documentos.map(d => `<tr data-s="${esc((d.nome + ' ' + d.cat + ' ' + d.ano).toLowerCase())}"><td>${d.ano}</td><td><b>${esc(d.nome)}</b>${d.obs ? `<small>${esc(d.obs)}</small>` : ''}</td><td>${esc(d.cat)}</td><td>${d.cat === 'Certidões' ? (d.validade ? (d.validade < TODAY ? `<span class="pill red">Vencida ${dt(d.validade)}</span>` : `<span class="pill ok">Até ${dt(d.validade)}</span>`) : '<span class="pill warn">Informar</span>') : '–'}</td><td class="r"><a class="ab" href="${esc(fileUrl(d.url))}" target="_blank" rel="noopener">Abrir</a> <a class="ab" href="#adm-documento-${d.id}">Editar</a></td></tr>`).join('')}</tbody></table></div>`;
}
const simpleList = (title, sub, kind, rows, cols, row) => `<div class="adm-bar"><div><h2>${title}</h2><p class="sub" style="margin:0">${sub}</p></div><a class="ab solid" href="#adm-${kind}-novo">Adicionar</a></div>
  <div class="tscroll"><table class="at"><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}<th></th></tr></thead><tbody>${rows.map(r => `<tr>${row(r).map(c => `<td>${c}</td>`).join('')}<td class="r"><a class="ab" href="#adm-${kind}-${r.id}">Editar</a></td></tr>`).join('')}</tbody></table></div>`;

function textos() { return formView('config', 'config', L.config, false); }

function ouvidoria() {
  if (!L.ouvidoria.length) return `<h2>Ouvidoria</h2><p class="sub">Nenhuma manifestação recebida ainda.</p>`;
  return `<h2>Ouvidoria</h2><p class="sub">${L.ouvidoria.length} manifestações. Mude a situação e registre a resposta dada.</p>
  ${L.ouvidoria.map((m, i) => `<article class="msgcard" data-i="${i}"><header><b>${esc(m.protocolo)}</b><span class="pill ${m.tipo === 'Denúncia' || m.tipo === 'Reclamação' ? 'red' : 'off'}">${esc(m.tipo)}</span><span class="muted small">${fmtDT(m.criadoEm)}</span><span class="small">${m.anonimo ? 'Anônima' : esc((m.nome || 'Sem nome') + (m.contato ? ' · ' + m.contato : ''))}</span></header>
  <p>${esc(m.msg)}</p>
  <div class="af" style="gap:12px"><div class="grid"><div><label class="l">Situação</label><select data-f="status">${['Nova', 'Em análise', 'Respondida', 'Encaminhada'].map(o => `<option ${m.status === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div><div class="wide"><label class="l">Resposta ou providência</label><textarea data-f="resposta">${esc(m.resposta || '')}</textarea></div></div><div><button class="ab solid" type="button" data-save="${i}">Salvar</button></div></div></article>`).join('')}`;
}

function arquivos() {
  return `<h2>Arquivos enviados</h2><p class="sub">PDFs e imagens enviados pela área administrativa. Fotos maiores que 2200 px são reduzidas automaticamente antes de subir. Um arquivo só pode ser apagado quando nenhum item usa mais ele.</p>
  <div class="adm-bar"><span id="usage" class="muted">Carregando…</span><label class="ab solid" style="cursor:pointer">Enviar arquivo<input type="file" id="upAny" hidden accept=".pdf,image/*"></label></div>
  <div id="assetList"></div>`;
}

// ---------- motor de formulários ----------
const getPath = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
function fieldHTML(f, val, path) {
  const id = 'f_' + path.replace(/\./g, '_');
  const lab = f.label ? `<label class="l" for="${id}">${f.label}${f.req ? ' <span class="req" aria-hidden="true">*</span>' : ''}</label>` : '';
  const hint = f.hint ? `<p class="hint">${f.hint}</p>` : '';
  const wrap = inner => `<div class="${f.wide ? 'wide' : ''}">${lab}${inner}${hint}</div>`;
  const common = `id="${id}" data-k="${path}" data-t="${f.type}" ${f.req ? 'data-req="1" aria-required="true"' : ''}`;
  switch (f.type) {
    case 'textarea': return wrap(`<textarea ${common}>${esc(val ?? '')}</textarea>`);
    case 'select': return wrap(`<select ${common}>${f.opts.map(o => `<option ${o === val ? 'selected' : ''}>${o}</option>`).join('')}</select>`);
    case 'date': return wrap(`<input type="date" ${common} value="${esc(val || '')}">`);
    case 'number': return wrap(`<input type="number" ${common} value="${esc(val ?? '')}">`);
    case 'money': return wrap(`<input type="text" inputmode="decimal" ${common} value="${esc(fmtMoneyInput(val))}">`);
    case 'check': return `<div class="wide"><label class="check" style="font-weight:600"><input type="checkbox" ${common} ${val ? 'checked' : ''}> ${f.label}</label>${hint}</div>`;
    case 'file': return wrap(`<div class="file"><input type="text" ${common} value="${esc(val || '')}" placeholder="Envie um arquivo ou cole um link"><label class="ab" style="cursor:pointer">Enviar<input type="file" hidden accept="${f.dim ? 'image/*' : '.pdf,image/*'}" data-up="${path}" ${f.dim ? `data-max="${f.dim.max}" data-min="${f.dim.min}"` : ''}></label>${val ? `<a class="ab" href="${esc(fileUrl(val))}" target="_blank" rel="noopener">Abrir</a>` : ''}</div><p class="st" data-st="${path}"></p>${val && f.dim && !/\.pdf$/i.test(val) ? `<img src="${esc(fileUrl(val))}" alt="Prévia" style="max-height:90px;max-width:100%;border-radius:8px;margin-top:6px;border:1px solid var(--line)">` : ''}${dimHTML(f.dim)}`);
    case 'rep': return `<div class="wide"><div class="rep" data-rep="${path}">${(val || []).map((row, i) => `<div class="row" style="grid-template-columns:${f.fields.length > 2 ? '1fr 1fr' : '1fr 1.4fr'}">${f.fields.map(sf => fieldHTML(Object.assign({}, sf, { wide: 0, hint: i ? '' : sf.hint }), row[sf.k], `${path}.${i}.${sf.k}`)).join('')}<button class="ab red x" type="button" data-del="${path}.${i}" style="grid-column:1/-1">Remover</button></div>`).join('') || '<p class="muted small" style="margin:0">Nenhum item.</p>'}</div><p style="margin:12px 0 0"><button class="ab" type="button" data-add="${path}">+ ${f.add}</button></p></div>`;
    default: return wrap(`<input type="text" ${common} value="${esc(val ?? '')}" ${f.list ? `list="${f.list}"` : ''}>`);
  }
}
function collect() {
  const data = JSON.parse(JSON.stringify(S_.cur));
  document.querySelectorAll('#aform [data-k]').forEach(el => {
    const path = el.dataset.k.split('.'); let o = data;
    for (let i = 0; i < path.length - 1; i++) { const k = /^\d+$/.test(path[i]) ? Number(path[i]) : path[i]; o = o[k]; }
    const last = path[path.length - 1];
    o[last] = el.dataset.t === 'check' ? el.checked : el.dataset.t === 'money' ? parseMoney(el.value) : el.dataset.t === 'number' ? (el.value === '' ? '' : Number(el.value)) : el.value.trim();
  });
  return data;
}
function formView(kind, id, item, isNew) {
  const schema = SCHEMAS[kind];
  const title = { parceria: 'parceria', documento: 'documento', conta: 'conta bancária', dirigente: 'dirigente', unidade: 'unidade', config: '' }[kind];
  const single = isSingle(kind), sg = SINGLE_BY_KIND[kind];
  const back = single ? (sg ? sg.route : 'adm') : LIST_ROUTE[COLLECTION_BY[kind]];
  const pub = kind === 'parceria' && !isNew ? `<a class="ab" href="#parceria-${id}" target="_self">Ver no site</a>` : (SITE[kind] && SITE[kind].slug && !isNew ? `<a class="ab" href="#${esc(id)}" target="_blank" rel="noopener">Ver no site</a>` : '');
  return `<div class="adm-bar"><div>${!single ? `<p style="margin:0 0 6px"><a class="link" href="#${back}">Voltar</a></p>` : ''}<h2>${kind === 'config' ? 'Textos da Transparência' : sg ? sg.titulo : (isNew ? (SITE[kind] ? SITE[kind].novo : 'Nova ' + title) : esc(nameOf(item, kind) || title))}</h2></div>${pub}</div>
  <form id="aform" class="af" novalidate>
    ${kind === 'parceria' && isNew ? `<fieldset><legend>Código</legend><div class="grid"><div><label class="l" for="f_newid">Código curto <span class="req">*</span></label><input type="text" id="f_newid" placeholder="Ex.: 3316 ou condeca-2026"><p class="hint">Vira o endereço da página: #parceria-código. Não pode ser trocado depois.</p></div></div></fieldset>` : ''}
    ${schema.map(([leg, fields]) => `<fieldset><legend>${leg}</legend><div class="grid">${fields.map(f => fieldHTML(f, item[f.k], f.k)).join('')}</div></fieldset>`).join('')}
    <datalist id="areas">${[...new Set(L.parcerias.map(p => p.area))].map(a => `<option value="${esc(a)}">`).join('')}</datalist>
    <datalist id="grupos">${[...new Set(L.contas.map(c => c.grupo))].map(a => `<option value="${esc(a)}">`).join('')}</datalist>
    <div class="savebar"><button class="btn btn-red btn-sm" type="submit" id="aSave">Salvar e publicar</button><a class="ab" href="#${back}">Cancelar</a>${!isNew && !single ? `<button class="ab red" type="button" id="aDel">Excluir</button>` : ''}<span class="msg" id="aMsg">Alterações aparecem no site assim que você salva.</span></div>
  </form>`;
}
function bindForm(kind, id, isNew) {
  const form = $('#aform');
  S_.editing = true; S_.dirty = false;
  const rerender = () => { S_.cur = collect(); const y = scrollY; $('#admBody').innerHTML = formView(kind, id, S_.cur, isNew); bindForm(kind, id, isNew); S_.dirty = true; scrollTo(0, y); };
  form.addEventListener('input', () => { S_.dirty = true; $('#aMsg').textContent = 'Alterações não salvas.'; });
  form.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
    const cur = collect(); const path = b.dataset.add; const f = SCHEMAS[kind].flatMap(s => s[1]).find(x => x.k === path);
    cur[path] = (cur[path] || []).concat([Object.fromEntries(f.fields.map(sf => [sf.k, sf.type === 'money' ? 0 : '']))]); S_.cur = cur; rerender();
  });
  form.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const [k, i] = b.dataset.del.split('.'); const cur = collect(); cur[k].splice(Number(i), 1); S_.cur = cur; rerender(); });
  form.querySelectorAll('[data-up]').forEach(inp => inp.onchange = async () => {
    const file = inp.files[0]; if (!file) return; const path = inp.dataset.up; const stEl = form.querySelector(`[data-st="${path}"]`);
    stEl.textContent = `Enviando ${file.name}…`;
    try {
      const mx = Number(inp.dataset.max) || undefined, mn = Number(inp.dataset.min) || 0;
      const r = await uploadFile(file, { maxW: mx }); form.querySelector(`[data-k="${path}"]`).value = r.url;
      const dims = r.width ? `${r.width} × ${r.height} px, ` : '';
      const aviso = mn && r.width && r.width < mn ? ` ATENÇÃO: a largura (${r.width} px) é menor que o mínimo recomendado (${mn} px); a imagem pode ficar embaçada.` : '';
      stEl.textContent = `Enviado: ${file.name} (${dims}${Math.round(r.sizeBytes / 1024)} KB${r.reduzida ? `, reduzida de ${Math.round(r.antes / 1024)} KB para o site carregar rápido` : ''}). Salve para publicar.${aviso}`;
      stEl.style.color = aviso ? 'var(--red-d)' : ''; S_.dirty = true;
    }
    catch (e) { stEl.textContent = e.code === 'too_large' ? 'Arquivo maior que 20 MB. Comprima o PDF e tente de novo.' : e.code === 'unsupported_type' ? 'Formato não aceito. Envie PDF ou imagem.' : 'Não foi possível enviar agora. Tente de novo.'; }
  });
  form.onsubmit = async e => {
    e.preventDefault();
    form.querySelectorAll('.bad').forEach(x => x.classList.remove('bad'));
    let newId = id;
    if (isNew && kind === 'parceria') { newId = slugify($('#f_newid').value); if (!newId) { $('#f_newid').classList.add('bad'); $('#f_newid').focus(); $('#aMsg').textContent = 'Informe o código da parceria.'; return; } if (L.parcerias.some(p => p.id === newId)) { $('#f_newid').classList.add('bad'); $('#aMsg').textContent = 'Já existe uma parceria com esse código.'; return; } }
    const missing = [...form.querySelectorAll('[data-req]')].filter(el => el.dataset.t === 'money' ? !parseMoney(el.value) && el.value.trim() === '' : !el.value.trim());
    if (missing.length) { missing.forEach(x => x.classList.add('bad')); missing[0].focus(); $('#aMsg').textContent = `Preencha os ${missing.length} campo(s) obrigatório(s) marcados.`; return; }
    let data = collect();
    if (SITE[kind]) data = SITE[kind].fromForm(data);
    if (SINGLE_BY_KIND[kind]) data = SINGLE_BY_KIND[kind].fromForm(data);
    if (isNew && SITE[kind]) {
      const sk = SITE[kind]; const base = sk.slug ? slugify(sk.slug + (nameOf(data, kind) || Date.now().toString(36))) : kind + '-' + Date.now().toString(36);
      let cand = base, n = 2; while (kindList(kind).some(x => x.id === cand)) cand = base + '-' + n++;
      newId = cand;
    }
    if (SITE[kind] && SITE[kind].slug) data.slug = newId;
    if (kind === 'parceria' && data.fim && data.ini && data.fim < data.ini) { $('#f_fim').classList.add('bad'); $('#aMsg').textContent = 'O fim da vigência é anterior ao início.'; return; }
    $('#aSave').disabled = true; $('#aMsg').textContent = 'Salvando…';
    try {
      if (kind === 'config') await saveConfig(data);
      else if (SINGLE_BY_KIND[kind]) await saveItem(SINGLE_BY_KIND[kind].col, SINGLE_BY_KIND[kind].id, data);
      else { if (isNew) { data.ordem = data.ordem ?? 0; } await saveItem(COLLECTION_BY[kind], newId, data); }
      S_.dirty = false; S_.editing = false; toast('Salvo e publicado.');
      if (SINGLE_BY_KIND[kind]) { S_.dirty = false; S_.editing = false; return emit('auth'); }
      location.hash = kind === 'config' ? 'adm' : LIST_ROUTE[COLLECTION_BY[kind]];
    } catch (err) { $('#aSave').disabled = false; $('#aMsg').textContent = (err.code === 'unauthorized' || err.code === 'forbidden') ? 'Sua sessão expirou ou você não tem permissão. Entre de novo.' : 'Não foi possível salvar agora. Tente de novo.'; }
  };
  const del = $('#aDel');
  if (del) del.onclick = async () => {
    const ok = await confirmBox('Excluir este item?', 'Ele sai do site público na hora. Os arquivos enviados continuam guardados em "Arquivos enviados".', 'Excluir', true);
    if (!ok) return;
    try { await deleteItem(COLLECTION_BY[kind], id); S_.dirty = false; S_.editing = false; toast('Item excluído.'); location.hash = LIST_ROUTE[COLLECTION_BY[kind]]; }
    catch (e) { toast('Não foi possível excluir agora.', true); }
  };
}

// ---------- roteamento interno ----------
let lastHash = '';

// ---------- doações (Asaas) ----------
// A chave é enviada UMA vez para a API do servidor, que a testa e guarda criptografada
// no banco do servidor. Ela nunca volta para o navegador: aqui só aparece o final (••••1234).
async function asaasCall(acao, extra = {}) {
  if (acao === 'status') return asaasApi.status();
  if (acao === 'salvar') return asaasApi.salvar(extra.chave);
  if (acao === 'testar') return asaasApi.testar();
  if (acao === 'remover') return asaasApi.remover();
}
function doacoes() {
  return `<h2>Doações (Asaas)</h2>
<p class="sub">Conecte a conta Asaas da Associação para receber as doações do site por PIX, cartão e boleto.</p>
<div class="af">
  <fieldset><legend>Situação</legend><div id="asSt" class="muted">Verificando…</div></fieldset>
  <fieldset><legend>Chave de API</legend>
    <form id="asForm" autocomplete="off">
      <label class="l" for="asKey">Cole a chave de API do Asaas</label>
      <input id="asKey" type="password" name="asaas-chave" autocomplete="new-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="$aact_..." style="width:100%;font:inherit;padding:11px 12px;border:1.5px solid #C9CED4;border-radius:10px">
      <p class="hint">No Asaas: <b>Integrações → Chaves de API → Gerar nova chave</b>. A chave é testada no Asaas, guardada criptografada no banco do servidor e <b>nunca mais é exibida</b>, nem para você. Para trocar, cole uma nova. Chaves de teste (<code>$aact_hmlg_</code>) funcionam no modo de testes do Asaas.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">
        <button class="ab solid" type="submit" id="asSave">Testar e salvar chave</button>
        <button class="ab" type="button" id="asTest" hidden>Testar conexão</button>
        <button class="ab red" type="button" id="asDel" hidden>Remover chave</button>
      </div>
      <p class="err" id="asErr" role="alert" style="color:var(--red-d);margin:12px 0 0"></p>
    </form>
  </fieldset>
  <fieldset><legend>Aviso de pagamentos (webhook)</legend>
    <p style="margin:0 0 10px">Para o site registrar as doações confirmadas, cadastre no Asaas (<b>Integrações → Webhooks → Cobranças</b>):</p>
    <ol style="margin:0 0 14px;padding-left:20px;line-height:1.8">
      <li>URL: <code id="asHook" style="user-select:all"></code></li>
      <li>Token de autenticação: crie um de 32+ caracteres (o Asaas pode gerar) e cole aqui também.</li>
      <li>Eventos: marque os de <b>cobrança</b> (criada, confirmada, recebida, vencida, estornada).</li>
    </ol>
    <form id="asHookForm" autocomplete="off">
      <label class="l" for="asHookTk">Token do webhook</label>
      <input id="asHookTk" type="password" name="asaas-webhook" autocomplete="new-password" autocapitalize="off" spellcheck="false" placeholder="o mesmo token cadastrado no Asaas" style="width:100%;font:inherit;padding:11px 12px;border:1.5px solid #C9CED4;border-radius:10px">
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;align-items:center">
        <button class="ab solid" type="submit" id="asHookSave">Salvar token</button>
        <button class="ab red" type="button" id="asHookDel" hidden>Remover token</button>
        <span id="asHookSt" class="muted"></span>
      </div>
      <p class="err" id="asHookErr" role="alert" style="color:var(--red-d);margin:12px 0 0"></p>
    </form>
  </fieldset>
  <fieldset><legend>Doações recebidas</legend><p style="margin:0">Totais por dia, mês e ano, e a escolha de publicar na Transparência, estão no <a class="link" href="#adm-recebidas">Painel de doações</a>.</p></fieldset>
  <fieldset><legend>Como as doações chegam</legend>
    <ol style="margin:0;padding-left:20px;line-height:1.8">
      <li>A pessoa escolhe o valor em <a class="link" href="#doe">/#doe</a> e clica em <b>Doar</b>.</li>
      <li>O site cria um link de pagamento no Asaas (avulso ou assinatura mensal).</li>
      <li>Ela paga na página segura do Asaas e o valor cai na conta Asaas da Associação.</li>
    </ol>
  </fieldset>
  <fieldset><legend>Segurança</legend>
    <ul style="margin:0;padding-left:20px;line-height:1.8">
      <li>A chave fica criptografada (AES-256) no banco, aberta só com a ENCRYPTION_KEY do servidor, fora do código e do repositório.</li>
      <li>Só administradores logados conseguem trocar ou remover a chave, e ninguém consegue lê-la.</li>
      <li>Se suspeitar de vazamento, gere uma nova chave no Asaas, cole aqui e desative a antiga lá.</li>
    </ul>
  </fieldset>
</div>`;
}
async function bindDoacoes() {
  const st = $('#asSt'), err = $('#asErr'), key = $('#asKey');
  const show = d => {
    const ok = d && d.configurada;
    st.innerHTML = ok
      ? `<span class="pill ok">Conectado</span> &nbsp;Ambiente: <b>${d.ambiente === 'sandbox' ? 'testes (sandbox)' : 'produção'}</b> · chave terminada em <b>••••${esc(d.ultimos4)}</b><br><small class="muted">Atualizada em ${esc(fmtDT(d.atualizado_em))} por ${esc(d.atualizado_por || '—')}</small>${d.criptografiaAtiva === false ? '<br><small style="color:var(--red-d)">Defina a variável ENCRYPTION_KEY (32+ caracteres) no servidor para poder salvar a chave.</small>' : ''}${d.ambiente === 'sandbox' ? '<br><small style="color:var(--red-d)">Modo de testes: as doações não são reais. Troque por uma chave de produção para receber de verdade.</small>' : ''}`
      : '<span class="pill warn">Não conectado</span> &nbsp;O botão Doar do site ainda não funciona.';
    $('#asTest').hidden = !ok; $('#asDel').hidden = !ok;
    const wk = $('#asHookSt'); if (wk) { wk.innerHTML = d && d.webhookConfigurado ? `<span class="pill ok">Token salvo</span> terminado em ••••${esc(d.webhookUltimos4)}` : '<span class="pill warn">Sem token</span> o site ainda não recebe os avisos do Asaas'; $('#asHookDel').hidden = !(d && d.webhookConfigurado); }
  };
  const refresh = async () => {
    try { show(await asaasCall('status')); }
    catch (e) { st.innerHTML = `<span class="pill warn">Indisponível</span> &nbsp;${esc(e.message)}`; }
  };
  $('#asForm').onsubmit = async ev => {
    ev.preventDefault(); err.textContent = '';
    const v = key.value.trim(); if (!v) { err.textContent = 'Cole a chave de API.'; return; }
    const b = $('#asSave'); b.disabled = true; b.textContent = 'Testando no Asaas…';
    try { await asaasCall('salvar', { chave: v }); key.value = ''; toast('Chave salva e conectada ao Asaas.'); await refresh(); }
    catch (e) { err.textContent = e.message; }
    finally { b.disabled = false; b.textContent = 'Testar e salvar chave'; }
  };
  $('#asTest').onclick = async () => {
    const b = $('#asTest'); b.disabled = true;
    try { const r = await asaasCall('testar'); toast(r.ok ? 'Conexão com o Asaas funcionando.' : 'O Asaas recusou a chave. Gere uma nova.', !r.ok); }
    catch (e) { toast(e.message, true); } finally { b.disabled = false; }
  };
  $('#asDel').onclick = async () => {
    if (!(await confirmBox('Remover a chave do Asaas?', 'O botão Doar do site deixa de funcionar até você cadastrar outra chave.', 'Remover', true))) return;
    try { await asaasCall('remover'); toast('Chave removida.'); await refresh(); } catch (e) { toast(e.message, true); }
  };
  $('#asHook').textContent = location.origin + '/api/asaas/webhook';
  $('#asHookForm').onsubmit = async ev => {
    ev.preventDefault(); const er = $('#asHookErr'); er.textContent = '';
    const v = $('#asHookTk').value.trim(); if (!v) { er.textContent = 'Cole o token do webhook.'; return; }
    const b = $('#asHookSave'); b.disabled = true;
    try { await asaasApi.salvarWebhook(v); $('#asHookTk').value = ''; toast('Token do webhook salvo.'); await refresh(); }
    catch (e) { er.textContent = e.message; } finally { b.disabled = false; }
  };
  $('#asHookDel').onclick = async () => {
    if (!(await confirmBox('Remover o token do webhook?', 'O site deixa de registrar as doações confirmadas até você cadastrar outro.', 'Remover', true))) return;
    try { await asaasApi.removerWebhook(); toast('Token removido.'); await refresh(); } catch (e) { toast(e.message, true); }
  };
  refresh();
}


// ---------- painel de doações (por dia / mês / ano) e publicação na Transparência ----------
let recView = 'mes';
function recebidas() {
  return `<h2>Painel de doações</h2>
<p class="sub">Quanto a Wise recebeu de doações pelo site, confirmado pelo Asaas. Estornos e doações pendentes não entram na conta.</p>
<div class="ak" id="rkpi"><div><b>–</b><span>hoje</span></div><div><b>–</b><span>neste mês</span></div><div><b>–</b><span>neste ano</span></div><div><b>–</b><span>no total</span></div></div>
<fieldset class="pubbox" style="border:1px solid var(--line);border-radius:14px;padding:18px 22px;margin:0 0 28px">
  <legend style="font-family:var(--display);font-size:1.25rem;padding:0 8px">Transparência</legend>
  <p style="margin:0 0 12px">Decida se o resumo de doações aparece para o público na página <b>Transparência → Doações recebidas</b>. Só aparecem totais, nunca nomes ou dados de quem doou.</p>
  <label style="display:flex;gap:10px;align-items:center;font-weight:600;margin-bottom:8px"><input type="checkbox" id="pubAtivo"> <span id="pubTxt">Publicar na Transparência</span></label>
  <label style="display:flex;gap:10px;align-items:center;margin:0 0 12px 0"><input type="checkbox" id="pubDia"> Mostrar também os totais por dia (mais detalhado; em dias de poucas doações permite deduzir valores individuais)</label>
  <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><button class="ab solid" type="button" id="pubSave">Salvar</button><span id="pubSt" class="muted"></span><a class="link" href="#transparencia-doacoes" target="_blank" rel="noopener">Ver como o público vê</a></div>
</fieldset>
<div class="adm-bar"><div class="chips" id="rvChips" role="group" aria-label="Período" style="margin:0">${[['dia', 'Por dia (31 dias)'], ['mes', 'Por mês (12 meses)'], ['ano', 'Por ano']].map(([k, t]) => `<button class="chip" type="button" data-v="${k}" aria-pressed="${k === recView}">${t}</button>`).join('')}</div><button class="ab" type="button" id="rvCsv">Baixar CSV</button></div>
<div id="rvBody" class="muted">Carregando…</div>`;
}
async function bindRecebidas() {
  const BRLx = n => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  let dados = null;
  const draw = () => { if (dados) $('#rvBody').innerHTML = graficoDoacoes(dados.serie, dados.agrupar, true); };
  const load = async () => {
    $('#rvBody').textContent = 'Carregando…';
    try {
      dados = await asaasApi.resumo(recView, recView === 'dia' ? 31 : recView === 'mes' ? 12 : undefined);
      const k = dados.kpis;
      $('#rkpi').innerHTML = `<div><b>${BRLx(k.hoje)}</b><span>hoje</span></div><div><b>${BRLx(k.mes)}</b><span>neste mês</span></div><div><b>${BRLx(k.ano)}</b><span>neste ano</span></div><div><b>${BRLx(k.total)}</b><span>no total · ${k.pagas} doações${k.pendentes ? ` · ${k.pendentes} aguardando pagamento` : ''}</span></div>`;
      $('#rvBody').className = ''; draw();
    } catch (e) { $('#rvBody').textContent = 'Não foi possível carregar os valores agora.'; }
  };
  document.querySelectorAll('#rvChips .chip').forEach(c => c.onclick = () => { recView = c.dataset.v; document.querySelectorAll('#rvChips .chip').forEach(x => x.setAttribute('aria-pressed', x === c)); load(); });
  $('#rvCsv').onclick = () => {
    if (!dados) return;
    const linhas = [['periodo', 'total', 'doacoes', 'unicas', 'mensais'], ...dados.serie.map(x => [x.periodo, String(x.total).replace('.', ','), x.qtd, String(x.unica).replace('.', ','), String(x.mensal).replace('.', ',')])];
    const blob = new Blob(['\ufeff' + linhas.map(l => l.join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `doacoes-por-${recView}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  // publicação na Transparência
  const st = $('#pubSt');
  const sync = () => { $('#pubDia').disabled = !$('#pubAtivo').checked; };
  $('#pubAtivo').onchange = sync;
  try {
    const p = await asaasApi.publicacao();
    $('#pubAtivo').checked = p.ativo; $('#pubDia').checked = p.mostrarDia; sync();
    st.innerHTML = p.ativo ? '<span class="pill ok">Publicado</span>' : '<span class="pill off">Não publicado</span>';
  } catch (e) { st.textContent = 'Não foi possível ler a configuração.'; }
  $('#pubSave').onclick = async () => {
    const b = $('#pubSave'); b.disabled = true;
    try {
      const p = await asaasApi.salvarPublicacao($('#pubAtivo').checked, $('#pubAtivo').checked && $('#pubDia').checked);
      st.innerHTML = p.ativo ? '<span class="pill ok">Publicado</span>' : '<span class="pill off">Não publicado</span>';
      toast(p.ativo ? 'Doações publicadas na Transparência.' : 'Doações ocultadas da Transparência.');
    } catch (e) { toast(e.message || 'Não foi possível salvar.', true); } finally { b.disabled = false; }
  };
  load();
}


// ---------- usuários do painel ----------
function usuarios() {
  return `<h2>Usuários</h2>
<p class="sub">Quem pode entrar na área administrativa. A senha de um novo usuário (ou redefinida) aparece <b>uma única vez</b>: copie e envie para a pessoa.</p>
<form id="uForm" class="adm-bar" autocomplete="off" style="justify-content:flex-start"><input id="uEmail" type="email" placeholder="email@wisemadness.com.br" required style="min-width:280px"><button class="ab solid" type="submit" id="uAdd">Criar usuário</button></form>
<div id="uBox"></div>
<div id="uList" class="muted">Carregando…</div>`;
}
async function bindUsuarios() {
  const box = $('#uBox');
  const mostrarSenha = (r, titulo) => {
    const texto = `Olá! Segue o seu acesso à área administrativa do site da Wise Madness:\n\nEndereço: ${location.origin}/#adm\nE-mail: ${r.email}\nSenha: ${r.senha}\n\nNo primeiro acesso, clique em "Alterar senha" (no topo da página) e crie uma senha só sua.`;
    box.innerHTML = `<div style="border:1.5px solid var(--ink);border-radius:12px;padding:16px 18px;margin:0 0 22px"><b>${esc(titulo)}</b><p class="small muted" style="margin:6px 0 10px">Esta senha não será mostrada de novo.</p><textarea id="uTxt" readonly rows="7" style="width:100%;font:inherit;font-size:.92rem;border:1.5px solid var(--line);border-radius:10px;padding:10px">${esc(texto)}</textarea><button class="ab solid" type="button" id="uCopy" style="margin-top:8px">Copiar texto para enviar</button></div>`;
    $('#uCopy').onclick = async () => { try { await navigator.clipboard.writeText(texto); } catch (e) { $('#uTxt').select(); document.execCommand && document.execCommand('copy'); } $('#uCopy').textContent = 'Copiado!'; };
  };
  const carregar = async () => {
    try {
      const us = await usuariosApi.listar();
      $('#uList').className = '';
      $('#uList').innerHTML = `<table class="at"><thead><tr><th>E-mail</th><th>Criado em</th><th>Último acesso</th><th></th></tr></thead><tbody>${us.map(u => `<tr><td><b>${esc(u.email)}</b>${u.email === CAP.email ? ' <span class="pill off">você</span>' : ''}</td><td>${esc(fmtDT(u.criado_em))}</td><td>${u.ultimo_login ? esc(fmtDT(u.ultimo_login)) : '–'}</td><td class="r"><button class="ab" type="button" data-reset="${u.id}">Nova senha</button> ${u.email === CAP.email ? '' : `<button class="ab red" type="button" data-del="${u.id}" data-em="${esc(u.email)}">Remover</button>`}</td></tr>`).join('')}</tbody></table>`;
      document.querySelectorAll('[data-reset]').forEach(b => b.onclick = async () => {
        if (!(await confirmBox('Gerar nova senha?', 'A senha atual deixa de funcionar e a pessoa será desconectada.', 'Gerar nova senha'))) return;
        try { mostrarSenha(await usuariosApi.redefinir(b.dataset.reset), 'Nova senha gerada'); } catch (e) { toast(e.message, true); }
      });
      document.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
        if (!(await confirmBox('Remover usuário?', `${b.dataset.em} perde o acesso ao painel agora.`, 'Remover', true))) return;
        try { await usuariosApi.remover(b.dataset.del); toast('Usuário removido.'); carregar(); } catch (e) { toast(e.message, true); }
      });
    } catch (e) { $('#uList').textContent = 'Não foi possível carregar os usuários agora.'; }
  };
  $('#uForm').onsubmit = async ev => {
    ev.preventDefault(); const b = $('#uAdd'); b.disabled = true;
    try { const r = await usuariosApi.criar($('#uEmail').value.trim()); $('#uEmail').value = ''; mostrarSenha(r, 'Usuário criado: ' + r.email); await carregar(); }
    catch (e) { toast(e.message, true); } finally { b.disabled = false; }
  };
  carregar();
}

const ADM = window.ADM = {
  isEditing: () => S_.editing,
  guardLeave() {
    if (!S_.dirty) { S_.editing = false; return true; }
    const target = location.hash;
    history.replaceState(null, '', '#' + lastHash);
    confirmBox('Descartar alterações?', 'Você tem alterações que ainda não foram salvas.', 'Descartar', true).then(ok => { if (ok) { S_.dirty = false; S_.editing = false; location.hash = target; } });
    return false;
  },
  render(h) {
    lastHash = h;
    const g = gate(); if (g) { S_.editing = false; return gateShell(g); }
    const m = h.match(new RegExp(`^adm-(parceria|documento|conta|dirigente|unidade|${SITE_KINDS})-(.+)$`));
    if (m) {
      const [, kind, id] = m; const isNew = id === 'novo' || id === 'nova';
      const item = isNew ? BLANK[kind]() : (kindList(kind).find(x => x.id === id));
      if (!item) return shell(h, `<h2>Item não encontrado</h2><p><a class="link" href="#${LIST_ROUTE[COLLECTION_BY[kind]]}">Voltar para a lista</a></p>`);
      S_.kind = kind; S_.id = isNew ? (kind === 'parceria' ? null : kind + '-' + Date.now().toString(36)) : id; S_.isNew = isNew;
      S_.cur = JSON.parse(JSON.stringify(SITE[kind] && !isNew ? SITE[kind].toForm(item) : item));
      return shell(h, formView(kind, S_.id, S_.cur, isNew));
    }
    S_.editing = false;
    const views = {
      adm: painel, 'adm-parcerias': listParcerias, 'adm-documentos': listDocs, 'adm-site': () => singleView('site'), 'adm-contatos': () => singleView('org'),
      'adm-numeros': listNumeros, 'adm-historia': listMarcos, 'adm-servicos': listServicos, 'adm-projetos': listProjetos, 'adm-eventos': listEventos, 'adm-parceiros': listParceiros, 'adm-faq': listFaq,
      'adm-textos': () => { S_.kind = 'config'; S_.cur = JSON.parse(JSON.stringify(L.config)); return formView('config', 'config', S_.cur, false); },
      'adm-contas': () => simpleList('Contas bancárias', 'Contas de doações, recursos próprios e projetos incentivados. As contas das parcerias são editadas em cada parceria.', 'conta', L.contas, ['Grupo', 'Uso', 'Banco', 'Agência', 'Conta'], r => [esc(r.grupo), `<b>${esc(r.uso)}</b>`, esc(r.banco), esc(r.agencia), esc(r.conta)]),
      'adm-diretoria': () => simpleList('Diretoria', 'Dirigentes eleitos, com cargo e mandato.', 'dirigente', L.dirigentes, ['Nome', 'Cargo', 'Mandato'], r => [`<b>${esc(r.nome)}</b>`, r.cargo ? esc(r.cargo) : '<span class="pill warn">Informar</span>', r.mandatoIni ? `${dt(r.mandatoIni)}${r.mandatoFim ? ' a ' + dt(r.mandatoFim) : ''}` : '–']),
      'adm-unidades': () => simpleList('Unidades', 'Unidades de atendimento e sede.', 'unidade', L.unidades, ['Código', 'Nome', 'Telefone', 'Endereço'], r => [esc(r.codigo), `<b>${esc(r.nome)}</b><small>${esc(r.tipo)}</small>`, esc(r.tel), r.protegido ? '<span class="pill off">Oculto</span>' : esc(r.end)]),
      'adm-ouvidoria': ouvidoria, 'adm-doacoes': doacoes, 'adm-recebidas': recebidas, 'adm-usuarios': usuarios, 'adm-arquivos': arquivos,
    };
    return shell(h, (views[h] || painel)());
  },
  after(h) {
    if (gate()) return bindGate();
    bindSignout();
    if (new RegExp(`^adm-(parceria|documento|conta|dirigente|unidade|${SITE_KINDS})-`).test(h) && S_.cur) return bindForm(S_.kind, S_.id, S_.isNew);
    if (SINGLES[h]) return bindForm(SINGLES[h].kind, SINGLES[h].kind, false);
    if (h === 'adm-textos') return bindForm('config', 'config', false);
    const q = $('#aq'); if (q) q.oninput = () => document.querySelectorAll('#atb tr').forEach(tr => tr.hidden = !tr.dataset.s.includes(q.value.toLowerCase()));
    if (h === 'adm-ouvidoria') document.querySelectorAll('[data-save]').forEach(b => b.onclick = async () => {
      const m = L.ouvidoria[Number(b.dataset.save)]; const card = b.closest('.msgcard');
      b.disabled = true;
      try { await updateManifestacao(m.id, card.querySelector('[data-f="status"]').value, card.querySelector('[data-f="resposta"]').value.trim()); toast('Manifestação atualizada.'); }
      catch (e) { toast('Não foi possível salvar.', true); b.disabled = false; }
    });
    if (h === 'adm-arquivos') loadAssets();
    if (h === 'adm-doacoes') bindDoacoes();
    if (h === 'adm-recebidas') bindRecebidas();
    if (h === 'adm-usuarios') bindUsuarios();
  },
};

async function loadAssets() {
  if (!CAP.canEdit) { $('#usage').textContent = 'Envio de arquivos indisponível.'; return; }
  const used = new Map();
  L.parcerias.forEach(p => { p.docs.forEach(d => used.set(d.url, p.nome)); p.repasses.forEach(r => { used.set(r.extrato, p.nome); used.set(r.relatorio, p.nome); }); p.pc.forEach(x => used.set(x.url, p.nome)); });
  L.documentos.forEach(d => used.set(d.url, d.nome));
  SERVICOS.concat(PROJETOS).forEach(x => used.set(x.img, x.titulo || x.nome));
  ACONTECE.forEach(x => { used.set(x.img, x.titulo); used.set(x.pdf, x.titulo); (x.galeria || []).forEach(g => used.set(g, x.titulo)); });
  (L.parceiros || []).forEach(x => used.set(x.arquivo, x.nome));
  ['hero_img', 'qs_img', 'dc_foto', 'qs_ata'].forEach(k => used.set(TX[k], 'Textos do site'));
  try {
    const { assets, usage } = await ASSETS.list();
    $('#usage').textContent = `${usage.files} arquivo(s) · ${(usage.bytes / 1048576).toFixed(1)} MB de ${(usage.maxBytes / 1048576).toFixed(0)} MB`;
    $('#assetList').innerHTML = assets.length ? `<table class="at"><thead><tr><th>Enviado em</th><th>Usado em</th><th class="r">Tamanho</th><th></th></tr></thead><tbody>${assets.slice().reverse().map(a => { const u = used.get(a.url); return `<tr><td>${fmtDT(a.createdAt)}<small>${esc(a.contentType)}</small></td><td>${u ? esc(u) : '<span class="pill warn">Nenhum item</span>'}</td><td class="r">${Math.round(a.sizeBytes / 1024)} KB</td><td class="r"><a class="ab" href="${esc(a.url)}" target="_blank" rel="noopener">Abrir</a> ${u ? '' : `<button class="ab red" type="button" data-rm="${a.id}">Apagar</button>`}</td></tr>`; }).join('')}</tbody></table>` : '<p class="muted">Nenhum arquivo enviado ainda. Os documentos atuais continuam hospedados no site antigo até serem reenviados.</p>';
    document.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { if (!(await confirmBox('Apagar arquivo?', 'Ele será removido para sempre. Nenhum item do site usa este arquivo.', 'Apagar', true))) return; try { await ASSETS.delete(b.dataset.rm); toast('Arquivo apagado.'); loadAssets(); } catch (e) { toast('Não foi possível apagar.', true); } });
  } catch (e) { $('#usage').textContent = 'Não foi possível listar os arquivos agora.'; }
  const up = $('#upAny'); if (up) up.onchange = async () => { const f = up.files[0]; if (!f) return; $('#usage').textContent = 'Enviando…'; try { const r = await uploadFile(f, { maxW: 2200 }); toast('Arquivo enviado. Use-o num documento colando o link ' + r.url); loadAssets(); } catch (e) { toast('Não foi possível enviar.', true); loadAssets(); } };
}
})();
