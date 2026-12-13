#!/usr/bin/env node
// Publica o site no Coolify com UM comando:
//
//   npm run coolify
//
// Pergunta só o que faltar (endereço do Coolify, token da API, domínio e e-mail do admin) e então,
// pela API do Coolify: cria o projeto, cria o app a partir do docker-compose.yml do repositório
// (app Node.js + PostgreSQL + volumes), define as variáveis e dispara o deploy.
// É seguro rodar de novo: se o app já existe, só atualiza as variáveis e publica outra vez.
//
// Não-interativo (CI): COOLIFY_URL, COOLIFY_TOKEN, SITE_DOMAIN, ADMIN_EMAIL [, ADMIN_PASSWORD, GIT_REPO,
// GIT_BRANCH, COOLIFY_SERVER_UUID, COOLIFY_DEPLOY_KEY_UUID] ou flags --url --token --domain --email.
import readline from 'node:readline';
import crypto from 'node:crypto';

const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => {
  const [k, ...v] = a.slice(2).split('='); return [k, v.join('=') || 'true'];
}));
const env = (k, a) => args[a] ?? process.env[k] ?? '';

function perguntar(texto, { secreto = false, padrao = '' } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (secreto) rl._writeToOutput = (s) => { if (s.includes(texto)) rl.output.write(s); };
    rl.question(texto + (padrao ? ` [${padrao}] ` : ' '), (r) => { rl.close(); if (secreto) process.stdout.write('\n'); resolve(r.trim() || padrao); });
  });
}
const sair = (msg) => { console.error(`\n✖ ${msg}`); process.exit(1); };

async function main() {
  console.log('Publicar o site da Wise Madness no Coolify\n');
  let base = env('COOLIFY_URL', 'url') || await perguntar('Endereço do seu Coolify (ex.: https://coolify.seudominio.com ou http://IP:8000):');
  base = base.replace(/\/+$/, '');
  if (!/^https?:\/\//.test(base)) sair('O endereço precisa começar com http:// ou https://');
  const token = env('COOLIFY_TOKEN', 'token') || await perguntar('Token da API (Coolify → Keys & Tokens → API tokens, permissão "write"):', { secreto: true });
  let dominio = env('SITE_DOMAIN', 'domain') || await perguntar('Domínio do site (ex.: https://www.wisemadness.org.br):');
  if (dominio && !/^https?:\/\//.test(dominio)) dominio = 'https://' + dominio;
  const email = (env('ADMIN_EMAIL', 'email') || await perguntar('E-mail do primeiro administrador:')).toLowerCase();
  if (!token || !dominio || !email.includes('@')) sair('Faltou token, domínio ou e-mail.');

  const repo = env('GIT_REPO', 'repo') || 'https://github.com/Mercattatech/Wise_site';
  const branch = env('GIT_BRANCH', 'branch') || 'main';
  const deployKey = env('COOLIFY_DEPLOY_KEY_UUID', 'deploy-key'); // só para repositório privado
  const NOME = 'wise-madness';

  const api = async (method, caminho, corpo) => {
    let r;
    try {
      r = await fetch(`${base}/api/v1${caminho}`, {
        method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: corpo ? JSON.stringify(corpo) : undefined, signal: AbortSignal.timeout(30000),
      });
    } catch (e) { sair(`Não consegui falar com ${base} (${e.message}). Confira o endereço e se a API está ligada em Settings → Advanced → API Access.`); }
    const texto = await r.text(); let dados = null; try { dados = JSON.parse(texto); } catch { /* texto puro */ }
    if (!r.ok) sair(`O Coolify recusou ${method} ${caminho} (HTTP ${r.status}): ${(dados && (dados.message || JSON.stringify(dados.errors))) || texto.slice(0, 300)}`);
    return dados;
  };

  // 1) servidor
  const servidores = await api('GET', '/servers');
  let servidor = (servidores || []).find((s) => s.uuid === env('COOLIFY_SERVER_UUID', 'server'));
  if (!servidor) servidor = (servidores || []).find((s) => s.is_reachable !== false) || (servidores || [])[0];
  if (!servidor) sair('Nenhum servidor cadastrado no Coolify.');
  console.log(`✔ Servidor: ${servidor.name}`);

  // 2) projeto
  const projetos = await api('GET', '/projects');
  let projeto = (projetos || []).find((p) => p.name === 'Wise Madness');
  if (!projeto) projeto = await api('POST', '/projects', { name: 'Wise Madness', description: 'Site da Associação Wise Madness' });
  console.log('✔ Projeto: Wise Madness');

  // 3) aplicativo (docker compose do repositório)
  const apps = await api('GET', '/applications');
  let app = (apps || []).find((a) => a.name === NOME);
  let senhaNova = '';
  const dominiosCompose = [{ name: 'app', domain: dominio }];
  if (!app) {
    const comum = {
      project_uuid: projeto.uuid, server_uuid: servidor.uuid, environment_name: 'production',
      git_branch: branch, build_pack: 'dockercompose', docker_compose_location: '/docker-compose.yml',
      ports_exposes: '3000', name: NOME, description: 'Site Wise Madness (Node.js + PostgreSQL)',
      docker_compose_domains: dominiosCompose, instant_deploy: false,
    };
    const criado = deployKey
      ? await api('POST', '/applications/private-deploy-key', { ...comum, git_repository: repo.replace(/^https:\/\/github\.com\//, 'git@github.com:'), private_key_uuid: deployKey })
      : await api('POST', '/applications/public', { ...comum, git_repository: repo });
    app = { uuid: criado.uuid, name: NOME };
    console.log('✔ Aplicativo criado');
    senhaNova = env('ADMIN_PASSWORD', 'password') || crypto.randomBytes(15).toString('base64url');
  } else {
    console.log('✔ Aplicativo já existia: atualizando');
    await api('PATCH', `/applications/${app.uuid}`, { docker_compose_domains: dominiosCompose });
  }

  // 4) variáveis (o Coolify gera as senhas do banco e a ENCRYPTION_KEY sozinho, a partir do compose)
  const variaveis = [['ADMIN_EMAIL', email]];
  if (senhaNova) variaveis.push(['ADMIN_PASSWORD', senhaNova]);
  const existentes = await api('GET', `/applications/${app.uuid}/envs`).catch(() => []);
  for (const [key, value] of variaveis) {
    const ja = (existentes || []).find((e) => e.key === key);
    if (ja) await api('PATCH', `/applications/${app.uuid}/envs`, { key, value, is_preview: false });
    else await api('POST', `/applications/${app.uuid}/envs`, { key, value, is_preview: false });
  }
  console.log('✔ Variáveis definidas');

  // 5) deploy
  await api('GET', `/deploy?uuid=${app.uuid}&force=true`);
  console.log('✔ Deploy iniciado (leva de 2 a 5 minutos; acompanhe em Coolify → Deployments)\n');

  console.log('────────────────────────────────────────');
  console.log(`Site:       ${dominio}`);
  console.log(`Painel:     ${dominio}/#adm`);
  console.log(`Login:      ${email}`);
  if (senhaNova) {
    console.log(`Senha:      ${senhaNova}   ← anote agora, ela não será mostrada de novo`);
    console.log('Depois do primeiro acesso: troque a senha em "Alterar senha" e apague ADMIN_PASSWORD no Coolify.');
  }
  console.log('────────────────────────────────────────');
  console.log(`Falta só: DNS do domínio (registro A) apontando para o IP do servidor do Coolify, e ativar backups do banco.`);
}
main().catch((e) => sair(e.message));
