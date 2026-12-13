import { query } from './db.js';

// Doações confirmadas (dinheiro que entrou). Estorno/cancelamento mudam o status e saem da conta.
const PAGAS = "('RECEIVED','CONFIRMED','RECEIVED_IN_CASH')";
const TZ = 'America/Sao_Paulo';

const CFG = {
  dia: { passo: '1 day', trunc: 'day', fmt: 'YYYY-MM-DD', max: 366, padrao: 31 },
  mes: { passo: '1 month', trunc: 'month', fmt: 'YYYY-MM', max: 120, padrao: 12 },
};

// Série contínua (períodos sem doação aparecem com zero). agrupar: 'dia' | 'mes' | 'ano'
export async function serie(agrupar, n) {
  if (agrupar === 'ano') {
    const { rows } = await query(
      `with lim as (
         select coalesce(extract(year from min(paga_em at time zone '${TZ}'))::int, extract(year from now() at time zone '${TZ}')::int) as ini,
                extract(year from now() at time zone '${TZ}')::int as fim
         from doacoes where status in ${PAGAS} and paga_em is not null),
       anos as (select generate_series(ini, fim) as ano from lim),
       agg as (select extract(year from paga_em at time zone '${TZ}')::int as ano, sum(valor) as total, count(*) as qtd,
                      coalesce(sum(valor) filter (where not recorrente),0) as unica, coalesce(sum(valor) filter (where recorrente),0) as mensal
               from doacoes where status in ${PAGAS} and paga_em is not null group by 1)
       select a.ano::text as periodo, coalesce(g.total,0)::float as total, coalesce(g.qtd,0)::int as qtd,
              coalesce(g.unica,0)::float as unica, coalesce(g.mensal,0)::float as mensal
       from anos a left join agg g on g.ano = a.ano order by a.ano`);
    return rows;
  }
  const c = CFG[agrupar];
  if (!c) throw new Error('agrupamento inválido');
  const total = Math.min(Math.max(parseInt(n, 10) || c.padrao, 1), c.max);
  const { rows } = await query(
    `with hoje as (select date_trunc('${c.trunc}', now() at time zone '${TZ}')::date as d),
          per as (select generate_series((select d from hoje) - ($1::int - 1) * interval '${c.passo}', (select d from hoje), interval '${c.passo}')::date as d),
          agg as (select date_trunc('${c.trunc}', paga_em at time zone '${TZ}')::date as d, sum(valor) as total, count(*) as qtd,
                         coalesce(sum(valor) filter (where not recorrente),0) as unica, coalesce(sum(valor) filter (where recorrente),0) as mensal
                  from doacoes where status in ${PAGAS} and paga_em is not null group by 1)
     select to_char(p.d, '${c.fmt}') as periodo, coalesce(g.total,0)::float as total, coalesce(g.qtd,0)::int as qtd,
            coalesce(g.unica,0)::float as unica, coalesce(g.mensal,0)::float as mensal
     from per p left join agg g on g.d = p.d order by p.d`, [total]);
  return rows;
}

// Totais para os cartões do painel
export async function kpis() {
  const { rows } = await query(
    `with t as (select valor, status, (paga_em at time zone '${TZ}') as dt from doacoes),
          h as (select (now() at time zone '${TZ}') as agora)
     select
       coalesce(sum(valor) filter (where status in ${PAGAS} and dt::date = (select agora::date from h)),0)::float as hoje,
       coalesce(sum(valor) filter (where status in ${PAGAS} and date_trunc('month', dt) = date_trunc('month', (select agora from h))),0)::float as mes,
       coalesce(sum(valor) filter (where status in ${PAGAS} and date_trunc('year', dt) = date_trunc('year', (select agora from h))),0)::float as ano,
       coalesce(sum(valor) filter (where status in ${PAGAS}),0)::float as total,
       count(*) filter (where status in ${PAGAS})::int as pagas,
       count(*) filter (where status = 'PENDING')::int as pendentes
     from t`);
  return rows[0];
}

// Preferência do administrador: publicar (ou não) o resumo na Transparência
export async function lerPublicacao() {
  const { rows } = await query("select data, updated_at from transparencia where colecao = 'transp' and id = 'doacoes'");
  const d = rows[0]?.data || {};
  return { ativo: d.ativo === true, mostrarDia: d.mostrarDia === true, atualizadoEm: rows[0]?.updated_at ?? null };
}
