import type { PoolClient } from "pg";
import { banco, transacao } from "./banco";
import type { Bolinha } from "./cartelas";
import type { Resultado } from "./contas";
import { gerarBolinhas, linhaUnica, META_MAXIMA, META_MINIMA, reais } from "./regras";

/**
 * A meta que a pessoa guarda sozinha. Só ela vê: nada daqui entra no pote, no ranking, nos troféus, nos avisos ou na cópia do casal.
 * Toda função recebe a pessoa que está na sessão e filtra por ela.
 */
export type MetaPessoal = { id: string; nome: string; valor: number; guardado: number; etapa: number; bolinhas: Bolinha[] };
export type MetaFeita = { id: string; nome: string; valor: number; dia: string };
export const PESSOAL_MAXIMA = 999_995;

const ATIVA = "(select id from metas_pessoais where usuario_id = $1 and terminada_em is null)";

export async function metaPessoal(usuarioId: number): Promise<MetaPessoal | null> {
  const { rows } = await banco().query<MetaPessoal>(
    `select m.id::text, m.nome, m.valor, max(b.etapa)::int as etapa, coalesce(sum(b.valor) filter (where b.marcada_em is not null), 0)::int as guardado,
            (select json_agg(json_build_object('id', x.id::text, 'valor', x.valor, 'marcada', x.marcada_em is not null) order by x.posicao)
               from bolinhas_pessoais x where x.meta_id = m.id and x.etapa = max(b.etapa)) as bolinhas
       from metas_pessoais m join bolinhas_pessoais b on b.meta_id = m.id where m.id = ${ATIVA} group by m.id`,
    [usuarioId],
  );
  return rows[0] ?? null;
}

export async function metasFeitas(usuarioId: number): Promise<MetaFeita[]> {
  const { rows } = await banco().query<MetaFeita>(
    `select id::text, nome, valor, to_char(terminada_em at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') as dia
       from metas_pessoais where usuario_id = $1 and terminada_em is not null order by terminada_em desc, id desc limit 50`,
    [usuarioId],
  );
  return rows;
}

function conferir(d: { nome: string; valor: number }): { nome: string } | { erro: string } {
  const nome = linhaUnica(d.nome);
  if (nome.length < 1 || nome.length > 40) return { erro: "Dê um nome à sua meta, com até 40 letras." };
  if (!Number.isInteger(d.valor) || d.valor < META_MINIMA || d.valor > PESSOAL_MAXIMA) return { erro: `Escolha um valor entre ${reais(META_MINIMA)} e ${reais(PESSOAL_MAXIMA)}.` };
  if (d.valor % 5) return { erro: "O valor precisa terminar em 0 ou 5." };
  return { nome };
}

const por = (c: PoolClient, meta: string, etapa: number, soma: number) =>
  c.query(
    `insert into bolinhas_pessoais (meta_id, etapa, posicao, valor)
     select $1, $2, p + (select coalesce(max(posicao), 0) from bolinhas_pessoais where meta_id = $1 and etapa = $2), v from unnest($3::int[]) with ordinality t (v, p)`,
    [meta, etapa, gerarBolinhas(soma)],
  );

/** A meta em andamento, com a linha da pessoa segura até o fim: dois toques juntos não criam nem apagam em dobro. */
async function travada(c: PoolClient, usuarioId: number) {
  await c.query("select 1 from usuarios where id = $1 for update", [usuarioId]);
  const { rows } = await c.query<{ id: string; valor: number; guardado: number; etapa: number; naEtapa: number; abertas: number }>(
    `select m.id::text, m.valor, coalesce(sum(b.valor) filter (where b.marcada_em is not null), 0)::int as guardado, max(b.etapa)::int as etapa,
            coalesce(sum(b.valor) filter (where b.marcada_em is not null and b.etapa = (select max(etapa) from bolinhas_pessoais where meta_id = m.id)), 0)::int as "naEtapa",
            count(*) filter (where b.marcada_em is null)::int as abertas
       from metas_pessoais m join bolinhas_pessoais b on b.meta_id = m.id where m.id = ${ATIVA} group by m.id`,
    [usuarioId],
  );
  return rows[0];
}
const SEM = { ok: false, erro: "Essa meta não está mais aberta. Atualize a página." } as const;

export async function criarMetaPessoal(usuarioId: number, d: { nome: string; valor: number }): Promise<Resultado<null>> {
  const v = conferir(d);
  if ("erro" in v) return { ok: false, erro: v.erro };
  return transacao(async (c) => {
    if (await travada(c, usuarioId)) return { ok: false, erro: "Você já tem uma meta pessoal em andamento." };
    const { rows } = await c.query<{ id: string }>("insert into metas_pessoais (usuario_id, nome, valor) values ($1, $2, $3) returning id::text", [usuarioId, v.nome, d.valor]);
    await por(c, rows[0].id, 1, Math.min(META_MAXIMA, d.valor));
    return { ok: true, valor: null };
  });
}

/** Mudar o valor troca só as bolinhas em aberto da cartela atual: o que já foi marcado fica. */
export async function mudarMetaPessoal(usuarioId: number, d: { nome: string; valor: number }): Promise<Resultado<null>> {
  const v = conferir(d);
  if ("erro" in v) return { ok: false, erro: v.erro };
  return transacao(async (c) => {
    const m = await travada(c, usuarioId);
    if (!m) return SEM;
    if (d.valor < m.guardado) return { ok: false, erro: `Você já guardou ${reais(m.guardado)}. O valor não pode ser menor que isso.` };
    await c.query("update metas_pessoais set nome = $2, valor = $3 where id = $1", [m.id, v.nome, d.valor]);
    if (d.valor === m.valor) return { ok: true, valor: null };
    await c.query("delete from bolinhas_pessoais where meta_id = $1 and marcada_em is null", [m.id]);
    // Cabe na cartela atual o que falta para a meta, sem passar do tamanho de uma cartela.
    const cabe = Math.min(META_MAXIMA - m.naEtapa, d.valor - m.guardado);
    if (cabe > 0) await por(c, m.id, m.etapa, cabe);
    return { ok: true, valor: null };
  });
}

/** Cartela completa e ainda falta: monta a próxima com o que resta. */
export async function proximaEtapa(usuarioId: number): Promise<Resultado<null>> {
  return transacao(async (c) => {
    const m = await travada(c, usuarioId);
    if (!m) return SEM;
    if (m.abertas > 0) return { ok: false, erro: "Complete a cartela atual antes de abrir a próxima." };
    if (m.guardado >= m.valor) return { ok: false, erro: "Você já alcançou essa meta." };
    await por(c, m.id, m.etapa + 1, Math.min(META_MAXIMA, m.valor - m.guardado));
    return { ok: true, valor: null };
  });
}

/** Guarda a meta alcançada na lista das que já foram e libera a próxima. */
export async function terminarMetaPessoal(usuarioId: number): Promise<Resultado<null>> {
  return transacao(async (c) => {
    const m = await travada(c, usuarioId);
    if (!m) return SEM;
    if (m.guardado < m.valor) return { ok: false, erro: `Ainda faltam ${reais(m.valor - m.guardado)}.` };
    await c.query("update metas_pessoais set terminada_em = now() where id = $1", [m.id]);
    return { ok: true, valor: null };
  });
}

/** Em andamento ou já alcançada. */
export async function apagarMetaPessoal(usuarioId: number, id: string): Promise<void> {
  if (/^\d{1,18}$/.test(id)) await banco().query("delete from metas_pessoais where id = $2 and usuario_id = $1", [usuarioId, id]);
}

/** Marca ou desmarca bolinhas da cartela atual: ou todas mudam, ou nenhuma. */
export async function marcarPessoal(usuarioId: number, ids: string[], marcada: boolean): Promise<boolean> {
  const unicos = [...new Set(ids)];
  if (!unicos.length || unicos.length > 1000 || !unicos.every((id) => /^\d{1,18}$/.test(id))) return false;
  class Mudou extends Error {}
  return transacao(async (c) => {
    await c.query("select 1 from usuarios where id = $1 for update", [usuarioId]);
    const { rowCount } = await c.query(
      `update bolinhas_pessoais set marcada_em = case when $3 then coalesce(marcada_em, now()) end
        where id = any($2::bigint[]) and meta_id = ${ATIVA} and etapa = (select max(etapa) from bolinhas_pessoais where meta_id = ${ATIVA})`,
      [usuarioId, unicos, marcada],
    );
    if (rowCount !== unicos.length) throw new Mudou();
    return true;
  }).catch((e) => { if (e instanceof Mudou) return false; throw e; });
}
