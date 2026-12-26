import { aparelhosDe, enviar } from "./avisos";
import { banco } from "./banco";
import { parceiroDe, type Resultado } from "./contas";
import { mesesAbertos, META_DUPLA, type MesEmDupla } from "./duplas";
import { hojeAqui, nomeDoMes, reais } from "./regras";

export async function duplas(): Promise<Map<string, MesEmDupla>> {
  const { rows } = await banco().query<MesEmDupla>(`select mes, meta, usuario_id as "usuarioId" from meses_em_dupla order by mes`);
  return new Map(rows.map((d) => [d.mes, d]));
}

export async function combinar(eu: { id: number }, d: { mes: string; meta: number }, hoje = hojeAqui()): Promise<Resultado<{ mudou: boolean }>> {
  if (!mesesAbertos(hoje).includes(d.mes)) return { ok: false, erro: "Esse mês já não pode mudar. Escolha o próximo." };
  if (!Number.isInteger(d.meta) || d.meta < META_DUPLA[0] || d.meta > META_DUPLA[1]) return { ok: false, erro: `Escolha uma meta entre ${reais(META_DUPLA[0])} e ${reais(META_DUPLA[1])}.` };
  if (!(await parceiroDe(eu.id))) return { ok: false, erro: "Seu par ainda não tem conta." };
  const { rowCount } = await banco().query(
    `insert into meses_em_dupla (mes, meta, usuario_id) values ($1, $2, $3)
     on conflict (mes) do update set meta = $2, usuario_id = $3, mudado_em = clock_timestamp() where meses_em_dupla.meta <> $2`,
    [d.mes, d.meta, eu.id],
  );
  return { ok: true, valor: { mudou: rowCount === 1 } };
}
/** Qualquer um dos dois pode desmarcar enquanto o mês ainda pode mudar. */
export async function descombinar(mes: string, hoje = hojeAqui()): Promise<Resultado<null>> {
  if (!mesesAbertos(hoje).includes(mes)) return { ok: false, erro: "Esse mês já está valendo e não muda mais." };
  await banco().query("delete from meses_em_dupla where mes = $1", [mes]);
  return { ok: true, valor: null };
}
export async function avisarDupla(eu: { id: number; nome: string }, mes: string, meta: number): Promise<void> {
  const par = await parceiroDe(eu.id);
  if (par) await enviar(await aparelhosDe(par.id), { titulo: `${eu.nome} quer jogar no seu time 🤝`, corpo: `${nomeDoMes(mes).split(" ")[0]} vai ser em dupla: a meta dos dois é ${reais(meta)}.`, url: "/ranking" });
}
