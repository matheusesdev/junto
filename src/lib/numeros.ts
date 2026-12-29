import { banco } from "./banco";
import { LIMITE_DO_DIA } from "./envios";
import { TELA_DO_EMAIL } from "./falhas";

/** Os números do painel do dono. Nada aqui lê valores, metas, bilhetes ou fotos dos casais: só quem usa, quando e quantos. */
const HOJE = "(now() at time zone 'America/Sao_Paulo')::date";
/** A tela aberta pergunta por novidades a cada poucos segundos, e a presença anda de minuto em minuto. */
const AGORA = "u.visto_em > now() - interval '2 minutes'";

export type Pessoa = { id: number; nome: string; comPar: boolean; desde: Date; visto: Date | null; agora: boolean };
export async function pessoas({ busca, filtro, limite = 100 }: { busca?: string; filtro?: "agora" | "novas" | "sozinhas"; limite?: number } = {}): Promise<Pessoa[]> {
  const so = { agora: AGORA, novas: "u.criado_em > now() - interval '7 days'", sozinhas: "not exists (select 1 from usuarios p where p.casal_id = u.casal_id and p.id <> u.id)" };
  const { rows } = await banco().query<Pessoa>(
    `select u.id, concat_ws(' ', u.nome, u.sobrenome) as nome, exists (select 1 from usuarios p where p.casal_id = u.casal_id and p.id <> u.id) as "comPar",
            u.criado_em as desde, u.visto_em as visto, coalesce(${AGORA}, false) as agora
       from usuarios u where ${filtro ? so[filtro] : "true"} and ($2::text is null or position(lower($2) in lower(concat_ws(' ', u.nome, u.sobrenome))) > 0)
      order by u.visto_em desc nulls last, u.id desc limit $1`, [limite, busca?.trim() || null]);
  return rows;
}

/** Uma pessoa, para o dono ajudar. `convite`: o que está aberto; sem e-mail, foi por link. */
export type Ficha = Pessoa & { email: string | null; dono: boolean; par: { id: number; nome: string; dono: boolean } | null; convite: { email: string | null; ate: Date } | null };
export async function ficha(id: number): Promise<Ficha | null> {
  const { rows } = await banco().query<Omit<Ficha, "convite" | "par" | "comPar"> & { parId: number | null; parNome: string; parDono: boolean; ate: Date | null; conviteEmail: string | null }>(
    `select u.id, concat_ws(' ', u.nome, u.sobrenome) as nome, u.email, u.dono, u.criado_em as desde, u.visto_em as visto, coalesce(${AGORA}, false) as agora,
            p.id as "parId", concat_ws(' ', p.nome, p.sobrenome) as "parNome", p.dono as "parDono", v.expira_em as ate, v.email as "conviteEmail"
       from usuarios u left join usuarios p on p.casal_id = u.casal_id and p.id <> u.id left join convites v on v.casal_id = u.casal_id and v.expira_em > now() where u.id = $1`, [id]);
  if (!rows[0]) return null;
  const { parId, parNome, parDono, ate, conviteEmail, ...r } = rows[0];
  return { ...r, comPar: parId !== null, par: parId === null ? null : { id: parId, nome: parNome, dono: parDono }, convite: ate && parId === null ? { email: conviteEmail, ate } : null };
}

export type Resumo = { agora: number; hoje: number; pessoas: number; casais: number; completos: number; novas: number; sozinhas: number };
export async function resumo(): Promise<Resumo> {
  const { rows: [r] } = await banco().query<Resumo>(
    `with c as (select casal_id, count(*) as n from usuarios group by 1)
     select (select count(*)::int from usuarios u where ${AGORA}) as agora, (select count(*)::int from presencas where dia = ${HOJE}) as hoje,
            (select count(*)::int from usuarios) as pessoas, (select count(*)::int from c) as casais, (select count(*)::int from c where n = 2) as completos,
            (select count(*)::int from c where n = 1) as sozinhas, (select count(*)::int from usuarios where criado_em > now() - interval '7 days') as novas`);
  return r;
}

export type Uso = { dias: { dia: string; pessoas: number; novas: number }[]; antigas: number; voltaram: number; funcoes: { nome: string; n: number }[]; total: number };
export async function uso(): Promise<Uso> {
  const [dias, volta, f] = await Promise.all([
    banco().query<Uso["dias"][number]>(
      `select to_char(d, 'YYYY-MM-DD') as dia, (select count(*)::int from presencas where dia = d::date) as pessoas,
              (select count(*)::int from usuarios where (criado_em at time zone 'America/Sao_Paulo')::date = d::date) as novas
         from generate_series(${HOJE} - 29, ${HOJE}, interval '1 day') d order by d`),
    banco().query<{ antigas: number; voltaram: number }>(
      `select count(*)::int as antigas, count(*) filter (where visto_em > now() - interval '7 days')::int as voltaram from usuarios where criado_em < now() - interval '7 days'`),
    // Quantos casais já usaram cada coisa. Só a contagem sai do banco.
    banco().query<Record<string, number>>(
      `with em(nome, casal) as (
         select 'Cartela', u.casal_id from cartelas t join usuarios u on u.id = t.usuario_id
         union select 'Meta do casal', casal_id from objetivo union select 'Aposta do mês', casal_id from apostas
         union select 'Provocações', u.casal_id from provocacoes t join usuarios u on u.id = t.de union select 'Bilhetes', u.casal_id from bilhetes t join usuarios u on u.id = t.de
         union select 'Fotos do caminho', casal_id from marcos union select 'Mês em dupla', casal_id from meses_em_dupla
         union select 'Meta pessoal', u.casal_id from metas_pessoais t join usuarios u on u.id = t.usuario_id union select 'Conferir o dinheiro', u.casal_id from conferencias t join usuarios u on u.id = t.usuario_id
         union select 'Avisos no celular', u.casal_id from aparelhos a join sessoes s on s.token_hash = a.sessao_hash join usuarios u on u.id = s.usuario_id
         union select 'Cor escolhida', casal_id from usuarios where cor is not null)
       select f.nome, (select count(*)::int from em where em.nome = f.nome) as n
         from unnest(array['Cartela', 'Meta do casal', 'Aposta do mês', 'Provocações', 'Bilhetes', 'Fotos do caminho', 'Mês em dupla', 'Meta pessoal', 'Conferir o dinheiro', 'Avisos no celular', 'Cor escolhida']) f(nome) order by 2 desc, 1`),
  ]);
  const total = (await banco().query<{ n: number }>("select count(distinct casal_id)::int as n from usuarios")).rows[0].n;
  return { dias: dias.rows, ...volta.rows[0], funcoes: f.rows as unknown as Uso["funcoes"], total };
}

export type Saude = { copia: Date | null; copiaBytes: number | null; sinal: Date | null; emails: number; limite: number; /** O último envio que falhou, nas últimas 24 horas. */ emailFalhou: Date | null; banco: number; erros: { codigo: string; rota: string; vezes: number; em: Date }[]; errosNoDia: number };
export async function saude(): Promise<Saude> {
  const [{ rows: [r] }, { rows: erros }] = await Promise.all([
    banco().query(
      `select (select feita_em from copias order by feita_em desc limit 1) as copia, (select bytes from copias order by feita_em desc limit 1) as "copiaBytes", (select em from sinal_de_vida limit 1) as sinal,
              (select count(*)::int from envios where de_verdade and em > now() - interval '1 day') as emails, pg_database_size(current_database())::float as banco,
              (select count(*)::int from erros where ultimo_em > now() - interval '1 day' and rota <> $1) as "errosNoDia",
              (select max(ultimo_em) from erros where ultimo_em > now() - interval '1 day' and rota = $1) as "emailFalhou"`, [TELA_DO_EMAIL]),
    banco().query<Saude["erros"][number]>("select codigo, rota, vezes, ultimo_em as em from erros order by ultimo_em desc limit 20"),
  ]);
  return { ...r, limite: LIMITE_DO_DIA, erros };
}
/** A cópia sai uma vez por dia e o sinal, a cada 4 horas. Com folga, para não assustar à toa. */
export const tudoBem = (s: Pick<Saude, "copia" | "sinal" | "errosNoDia" | "emails" | "limite" | "emailFalhou">, agora = Date.now()) => {
  const horas = (d: Date | null) => (d ? (agora - d.getTime()) / 3_600_000 : Infinity);
  return { copia: horas(s.copia) < 30, sinal: horas(s.sinal) < 9, erros: s.errosNoDia === 0, emails: !s.emailFalhou && s.emails < s.limite * 0.8 };
};
