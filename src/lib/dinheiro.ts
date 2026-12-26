import { aparelhosDe, enviar } from "./avisos";
import { banco, transacao } from "./banco";
import { parceiroDe, type Resultado } from "./contas";
import type { Conferencia, Rendimento, Retirada } from "./pote";
import { linhaUnica, reais } from "./regras";

const AQUI = "at time zone 'America/Sao_Paulo'";
const GUARDADO = "(select coalesce(sum(valor), 0)::int from bolinhas where marcada_em is not null)";
const RENDEU = "(select coalesce(sum(valor), 0)::int from rendimentos)";
const SALDO = `greatest(0, ${GUARDADO} + ${RENDEU} - (select coalesce(sum(valor), 0)::int from retiradas))`;
/** SQL: o que vale para o objetivo, antes de tirar a base. Usado também por quem guarda objetivo, fotos e bilhetes. */
export const PARA_OBJETIVO = `(${GUARDADO} + ${RENDEU} - (select coalesce(sum(valor), 0)::int from retiradas where not do_objetivo))`;
const valido = (v: number, minimo: number) => Number.isInteger(v) && v >= minimo && v <= 999_999;

/** Da mais antiga à mais nova. */
export async function retiradas(): Promise<Retirada[]> {
  const { rows } = await banco().query<Retirada>(
    `select id::text, usuario_id as "usuarioId", valor, motivo, do_objetivo as "doObjetivo",
            to_char(criada_em ${AQUI}, 'YYYY-MM-DD') as dia, to_char(criada_em ${AQUI}, 'HH24:MI') as hora
       from retiradas order by criada_em, id`,
  );
  return rows;
}

export async function retirar(eu: { id: number }, d: { valor: number; motivo: string; doObjetivo: boolean }): Promise<Resultado<{ motivo: string }>> {
  const motivo = linhaUnica(d.motivo);
  if (!valido(d.valor, 1)) return { ok: false, erro: "Digite quanto saiu, em reais, sem centavos." };
  if (motivo.length < 1 || motivo.length > 60) return { ok: false, erro: "Escreva para que foi, com até 60 letras." };
  return transacao(async (c) => {
    // Uma de cada vez: duas juntas não tiram mais do que há.
    await c.query("lock table retiradas in share row exclusive mode");
    const { rows } = await c.query<{ saldo: number }>(`select ${SALDO} as saldo`);
    if (d.valor > rows[0].saldo) return { ok: false, erro: rows[0].saldo ? `O pote tem ${reais(rows[0].saldo)}. Não dá para tirar mais do que isso.` : "O pote está vazio." };
    await c.query(
      `insert into retiradas (usuario_id, valor, motivo, do_objetivo)
       values ($1, $2, $3, $4 and exists (select 1 from objetivo))`,
      [eu.id, d.valor, motivo, d.doObjetivo],
    );
    return { ok: true, valor: { motivo } };
  });
}

/** Qualquer um dos dois pode desfazer: o pote é dos dois. */
export async function desfazerRetirada(id: string): Promise<void> {
  if (/^\d{1,18}$/.test(id)) await banco().query("delete from retiradas where id = $1", [id]);
}

export async function avisarRetirada(eu: { id: number; nome: string }, valor: number, motivo: string): Promise<void> {
  const par = await parceiroDe(eu.id);
  if (par) await enviar(await aparelhosDe(par.id), { titulo: `${eu.nome} retirou ${reais(valor)}`, corpo: `Para: ${motivo}`, url: "/nos-dois#dinheiro" });
}

/* ---------- Rendimento ---------- */
/** Do mais antigo ao mais novo. */
export async function rendimentos(): Promise<Rendimento[]> {
  const { rows } = await banco().query<Rendimento>(
    `select id::text, usuario_id as "usuarioId", valor,
            to_char(criado_em ${AQUI}, 'YYYY-MM-DD') as dia, to_char(criado_em ${AQUI}, 'HH24:MI') as hora
       from rendimentos order by criado_em, id`,
  );
  return rows;
}

/** Só a sobra da última conferência pode virar rendimento: assim ele nunca inventa dinheiro, e um toque duplo não conta duas vezes. */
export async function render(eu: { id: number }, valor: number): Promise<Resultado<null>> {
  return transacao(async (c) => {
    await c.query("lock table rendimentos in share row exclusive mode");
    const { rows } = await c.query<{ sobra: number }>(`select valor - ${SALDO} as sobra from conferencias order by id desc limit 1`);
    if (!valido(valor, 1) || valor > (rows[0]?.sobra ?? 0)) return { ok: false, erro: "O pote mudou desde a contagem. Confiram de novo." };
    await c.query("insert into rendimentos (usuario_id, valor) values ($1, $2)", [eu.id, valor]);
    return { ok: true, valor: null };
  });
}
export async function desfazerRendimento(id: string): Promise<void> {
  if (/^\d{1,18}$/.test(id)) await banco().query("delete from rendimentos where id = $1", [id]);
}
export async function avisarRendimento(eu: { id: number; nome: string }, valor: number): Promise<void> {
  const par = await parceiroDe(eu.id);
  if (par) await enviar(await aparelhosDe(par.id), { titulo: `O dinheiro de vocês rendeu ${reais(valor)}`, corpo: `${eu.nome} anotou. Tem bolinha dourada no pote.`, url: "/nos-dois#dinheiro" });
}

/* ---------- Conferência ---------- */
/** Da mais antiga à mais nova. */
export async function conferencias(): Promise<Conferencia[]> {
  const { rows } = await banco().query<Conferencia>(
    `select usuario_id as "usuarioId", valor, esperado, to_char(feita_em ${AQUI}, 'YYYY-MM-DD') as dia from conferencias order by id`,
  );
  return rows;
}

export async function conferir(eu: { id: number }, valor: number): Promise<Resultado<{ valor: number; esperado: number }>> {
  if (!valido(valor, 0)) return { ok: false, erro: "Digite quanto há, em reais, sem centavos." };
  const { rows } = await banco().query<{ valor: number; esperado: number }>(
    `insert into conferencias (usuario_id, valor, esperado) values ($1, $2, ${SALDO}) returning valor, esperado`,
    [eu.id, valor],
  );
  return { ok: true, valor: rows[0] };
}

/* ---------- Desafio da semana ---------- */
export async function desafioVisto(usuarioId: number): Promise<number> {
  const { rows } = await banco().query<{ v: number | null }>("select desafio_visto as v from usuarios where id = $1", [usuarioId]);
  return rows[0]?.v ?? 0;
}
export async function verDesafio(usuarioId: number, semana: number): Promise<void> {
  if (!Number.isInteger(semana) || semana < 1 || semana > 100_000) return;
  await banco().query("update usuarios set desafio_visto = greatest(coalesce(desafio_visto, 0), $2) where id = $1", [usuarioId, semana]);
}
