// Comandos de administração:
//   npm run migrate
//   npm run admin:criar -- email@dominio.com            (pergunta a senha, sem mostrar)
//   npm run admin:senha -- email@dominio.com            (redefine a senha, encerra as sessões)
import readline from 'node:readline';
import { migrate, pool, query } from './db.js';
import { hashSenha, senhaForte } from './security.js';

function perguntarSenha(texto) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => { if (s.includes(texto)) rl.output.write(s); }; // não ecoa a senha
    rl.question(texto, (r) => { rl.close(); process.stdout.write('\n'); resolve(r); });
  });
}

async function senhaDoAmbienteOuPrompt() {
  const s = process.env.NOVA_SENHA || (await perguntarSenha('Senha (mínimo 10 caracteres): '));
  if (!senhaForte(s)) throw new Error('A senha precisa ter pelo menos 10 caracteres.');
  return s;
}

const [, , cmd, emailArg] = process.argv;
const email = (emailArg || '').trim().toLowerCase();

try {
  if (cmd === 'migrate') {
    await migrate();
  } else if (cmd === 'admin-criar') {
    if (!email.includes('@')) throw new Error('Informe o e-mail: npm run admin:criar -- email@dominio.com');
    await migrate();
    const senha = await senhaDoAmbienteOuPrompt();
    await query('insert into admins (email, senha_hash) values ($1,$2)', [email, await hashSenha(senha)]);
    console.log(`Administrador criado: ${email}`);
  } else if (cmd === 'admin-senha') {
    if (!email.includes('@')) throw new Error('Informe o e-mail: npm run admin:senha -- email@dominio.com');
    const senha = await senhaDoAmbienteOuPrompt();
    const r = await query('update admins set senha_hash = $1 where email = $2 returning id', [await hashSenha(senha), email]);
    if (!r.rowCount) throw new Error('Administrador não encontrado.');
    await query('delete from sessoes where admin_id = $1', [r.rows[0].id]);
    console.log('Senha redefinida e sessões encerradas.');
  } else {
    console.log('Comandos: migrate | admin-criar <email> | admin-senha <email>');
  }
} catch (e) {
  console.error('Erro:', e.code === '23505' ? 'Este e-mail já é administrador.' : e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
