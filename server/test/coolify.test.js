// Valida o fluxo do scripts/coolify-deploy.mjs contra uma API do Coolify simulada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';

function falsoCoolify() {
  const chamadas = [];
  const apps = [];
  const srv = http.createServer((req, res) => {
    let b = ''; req.on('data', (d) => (b += d)); req.on('end', () => {
      const corpo = b ? JSON.parse(b) : null;
      chamadas.push({ m: req.method, u: req.url, corpo, auth: req.headers.authorization });
      const ok = (o, s = 200) => { res.writeHead(s, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
      if (req.headers.authorization !== 'Bearer tok') return ok({ message: 'Unauthenticated.' }, 401);
      const { method: m, url: u } = req;
      if (m === 'GET' && u === '/api/v1/servers') return ok([{ uuid: 's1', name: 'vps', is_reachable: true }]);
      if (m === 'GET' && u === '/api/v1/projects') return ok([]);
      if (m === 'POST' && u === '/api/v1/projects') return ok({ uuid: 'p1' }, 201);
      if (m === 'GET' && u === '/api/v1/applications') return ok(apps);
      if (m === 'POST' && u === '/api/v1/applications/public') { apps.push({ uuid: 'a1', name: corpo.name }); return ok({ uuid: 'a1' }, 201); }
      if (m === 'GET' && u === '/api/v1/applications/a1/envs') return ok([]);
      if (m === 'POST' && u === '/api/v1/applications/a1/envs') return ok({ uuid: 'e' }, 201);
      if (m === 'PATCH' && u === '/api/v1/applications/a1') return ok({ uuid: 'a1' });
      if (m === 'GET' && u.startsWith('/api/v1/deploy?uuid=a1')) return ok({ deployments: [] });
      ok({ message: 'rota inesperada ' + m + ' ' + u }, 404);
    });
  });
  return new Promise((r) => srv.listen(0, () => r({ srv, chamadas, url: `http://127.0.0.1:${srv.address().port}` })));
}

const rodar = (env) => new Promise((resolve) => {
  const p = spawn(process.execPath, ['scripts/coolify-deploy.mjs'], { env: { ...process.env, ...env }, cwd: process.cwd() });
  let out = ''; p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
  p.on('close', (code) => resolve({ code, out }));
});

test('cria projeto, app compose, variáveis e dispara o deploy', async () => {
  const f = await falsoCoolify();
  const env = { COOLIFY_URL: f.url, COOLIFY_TOKEN: 'tok', SITE_DOMAIN: 'www.exemplo.org.br', ADMIN_EMAIL: 'Adm@Exemplo.org.br' };
  const r1 = await rodar(env);
  assert.equal(r1.code, 0, r1.out);
  const criar = f.chamadas.find((c) => c.u === '/api/v1/applications/public');
  assert.equal(criar.corpo.build_pack, 'dockercompose');
  assert.equal(criar.corpo.docker_compose_location, '/docker-compose.yml');
  assert.deepEqual(criar.corpo.docker_compose_domains, [{ name: 'app', domain: 'https://www.exemplo.org.br' }]);
  const envs = f.chamadas.filter((c) => c.m === 'POST' && c.u.endsWith('/envs')).map((c) => c.corpo);
  assert.ok(envs.find((e) => e.key === 'ADMIN_EMAIL' && e.value === 'adm@exemplo.org.br'));
  const senha = envs.find((e) => e.key === 'ADMIN_PASSWORD');
  assert.ok(senha && senha.value.length >= 15);
  assert.ok(f.chamadas.some((c) => c.u.startsWith('/api/v1/deploy?uuid=a1')));
  assert.match(r1.out, /Senha:/);

  // segunda execução: não recria o app nem gera outra senha
  const antes = f.chamadas.length;
  const r2 = await rodar(env);
  assert.equal(r2.code, 0, r2.out);
  const novas = f.chamadas.slice(antes);
  assert.ok(!novas.some((c) => c.u === '/api/v1/applications/public'));
  assert.ok(!novas.some((c) => c.corpo && c.corpo.key === 'ADMIN_PASSWORD'));
  assert.doesNotMatch(r2.out, /Senha:/);
  f.srv.close();
});

test('token inválido dá erro claro', async () => {
  const f = await falsoCoolify();
  const r = await rodar({ COOLIFY_URL: f.url, COOLIFY_TOKEN: 'errado', SITE_DOMAIN: 'x.com', ADMIN_EMAIL: 'a@b.com' });
  assert.notEqual(r.code, 0);
  assert.match(r.out, /HTTP 401/);
  f.srv.close();
});
