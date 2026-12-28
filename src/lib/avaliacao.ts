import { banco } from "./banco";
import { guardarMensagem } from "./mensagens";
import { ASSUNTOS, RELATO_MAXIMO, type Assunto } from "./validar";

const DIAS_ATE_PEDIR = 7, DIAS_ATE_INSISTIR = 30, NUNCA_MAIS = "9999-12-31";

/** Uma semana de conta e alguma bolinha marcada: antes disso não há o que avaliar. */
export async function horaDeAvaliar(usuarioId: number): Promise<boolean> {
  return (await banco().query(
    `select 1 from usuarios u where u.id = $1
        and case when u.avaliar_apos is null then u.criado_em < now() - make_interval(days => $2) else u.avaliar_apos < now() end
        and exists (select 1 from cartelas c join bolinhas b on b.cartela_id = c.id where c.usuario_id = u.id and b.marcada_em is not null)`, [usuarioId, DIAS_ATE_PEDIR])).rowCount === 1;
}

/** "Agora não": pergunta mais uma vez dali a um mês, e depois não pergunta mais. */
export async function adiarAvaliacao(usuarioId: number): Promise<void> {
  await banco().query(
    `update usuarios set avaliar_apos = case when avaliar_apos is null then now() + make_interval(days => $2) else $3::timestamptz end
      where id = $1 and (avaliar_apos is null or avaliar_apos < now())`, [usuarioId, DIAS_ATE_INSISTIR, NUNCA_MAIS]);
}

/** Devolve o que deu errado, ou null. */
export async function avaliar(usuarioId: number, a: { nota: number; escolhas: string[]; texto: string; aparelho: string; navegador: string }): Promise<string | null> {
  const texto = a.texto.trim();
  if (!Number.isInteger(a.nota) || a.nota < 1 || a.nota > 5) return "Escolha de uma a cinco estrelas.";
  if (texto.length > RELATO_MAXIMO) return `Cabem até ${RELATO_MAXIMO} letras. Encurte um pouco.`;
  const escolhas = (Object.keys(ASSUNTOS) as Assunto[]).filter((x) => a.escolhas.includes(x));
  await guardarMensagem({ usuarioId, email: null, tipo: "avaliacao", nota: a.nota, escolhas, texto, tela: null, codigo: null, aparelho: a.aparelho, navegador: a.navegador, fotos: [] });
  await banco().query("update usuarios set avaliar_apos = $2 where id = $1", [usuarioId, NUNCA_MAIS]);
  return null;
}

export type Notas = { media: number | null; total: number; por: number[]; gostam: Contado[]; melhorar: Contado[]; pediram: number };
type Contado = { assunto: Assunto; n: number };
/** Só a última nota de cada pessoa entra na conta. */
export async function notas(): Promise<Notas> {
  const ultimas = "(select distinct on (usuario_id) nota, escolhas from mensagens where nota is not null order by usuario_id, id desc) m";
  const [{ rows: por }, { rows: es }, { rows: [p] }] = await Promise.all([
    banco().query<{ nota: number; n: number }>(`select nota, count(*)::int as n from ${ultimas} group by 1`),
    banco().query<{ boa: boolean; assunto: Assunto; n: number }>(`select nota >= 4 as boa, e as assunto, count(*)::int as n from ${ultimas}, unnest(escolhas) e group by 1, 2 order by 3 desc, 2`),
    banco().query<{ n: number }>("select count(*)::int as n from usuarios where avaliar_apos is not null"),
  ]);
  const de = [5, 4, 3, 2, 1].map((n) => por.find((x) => x.nota === n)?.n ?? 0), total = de.reduce((a, b) => a + b, 0);
  return {
    media: total ? de.reduce((a, n, i) => a + n * (5 - i), 0) / total : null, total, por: de, pediram: p.n,
    gostam: es.filter((e) => e.boa && Object.hasOwn(ASSUNTOS, e.assunto)), melhorar: es.filter((e) => !e.boa && Object.hasOwn(ASSUNTOS, e.assunto)),
  };
}

export type Avaliada = { id: string; nome: string | null; nota: number; escolhas: Assunto[]; texto: string; em: Date; respondida: boolean };
export async function avaliacoes(nota: number | null): Promise<Avaliada[]> {
  return (await banco().query<Avaliada>(
    `select m.id, nullif(concat_ws(' ', u.nome, u.sobrenome), '') as nome, m.nota, m.escolhas, m.texto, m.criada_em as em, exists (select 1 from respostas r where r.mensagem_id = m.id) as respondida
       from mensagens m left join usuarios u on u.id = m.usuario_id where m.nota is not null and ($1::int is null or m.nota = $1) order by m.criada_em desc limit 100`, [nota])).rows;
}
