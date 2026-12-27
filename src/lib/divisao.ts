import type { PoolClient } from "pg";
import { aparelhosDe, enviar } from "./avisos";
import { DO_CASAL, transacao } from "./banco";
import { parceiroDe, travarCasal, type Lado, type Resultado, type Usuario } from "./contas";
import { minhaParte, parteValida, type Proposta } from "./partes";

/** Como o casal divide a meta. Com os dois, uma mudança só vale quando um propõe e o outro aceita. */

const AQUI = "at time zone 'America/Sao_Paulo'";
/** SQL: quanto da meta do casal `o` cabe à pessoa `u`. */
const PARTE = "greatest(100, round(o.valor * (case u.lado when 1 then o.parte1 else 100 - o.parte1 end) / 100.0))::int";
/** SQL: a régua da pessoa em $1, ou null se o casal ainda não tem meta. */
export const REGUA = `(select ${PARTE} from usuarios u join objetivo o on o.casal_id = u.casal_id where u.id = $1)`;

/** No mês que está correndo, todas as bolinhas dos dois competem pela divisão de agora. Os meses encerrados ficam como estavam. */
export async function acertarRegua(c: PoolClient, casal: number): Promise<void> {
  await c.query(
    `update bolinhas b set regua = r.regua
       from cartelas k join (select u.id, ${PARTE} as regua from usuarios u left join objetivo o on o.casal_id = u.casal_id where u.casal_id = $1) r on r.id = k.usuario_id
      where k.id = b.cartela_id and k.usuario_id in ${DO_CASAL} and b.marcada_em is not null and b.regua is distinct from r.regua
        and to_char(b.marcada_em ${AQUI}, 'YYYY-MM') = to_char(now() ${AQUI}, 'YYYY-MM')`,
    [casal],
  );
}

type Quem = Pick<Usuario, "id" | "casal" | "lado">;
const temPar = async (c: PoolClient, casal: number) => (await c.query("select 1 from usuarios where casal_id = $1", [casal])).rowCount === 2;

/** Para quem já está com o casal travado. `valeu`: já está em vigor, sem precisar de resposta. */
export async function propor(c: PoolClient, eu: Pick<Quem, "casal" | "lado">, minha: number): Promise<{ valeu: boolean; mudou: boolean }> {
  const parte1 = minhaParte(minha, eu.lado);
  const { rows: [o] } = await c.query<Proposta & { parte1: number }>(`select parte1, proposta, proposta_de as de from objetivo where casal_id = $1`, [eu.casal]);
  if (!o) return { valeu: false, mudou: false };
  // Sozinho, vale na hora. Propor o que o outro já tinha proposto é aceitar. Propor o que já vale é retirar a proposta.
  const valeu = !(await temPar(c, eu.casal)) || parte1 === o.parte1 || (o.proposta === parte1 && o.de !== eu.lado);
  if (!valeu && o.proposta === parte1) return { valeu: false, mudou: false };
  await c.query(
    `update objetivo set mudado_em = clock_timestamp(), parte1 = case when $3 then $2 else parte1 end, proposta = case when $3 then null else $2::smallint end, proposta_de = case when $3 then null else $4::smallint end where casal_id = $1`,
    [eu.casal, parte1, valeu, eu.lado],
  );
  if (valeu) await acertarRegua(c, eu.casal);
  return { valeu, mudou: !valeu || parte1 !== o.parte1 };
}

/** `minha`: a porcentagem de quem está pedindo. */
export async function proporDivisao(eu: Quem, minha: number): Promise<Resultado<{ valeu: boolean; mudou: boolean }>> {
  if (!parteValida(minha)) return { ok: false, erro: "Escolha entre 10% e 90%, de 5 em 5." };
  return transacao(async (c) => {
    await travarCasal(c, eu.casal);
    if (!(await c.query("select 1 from objetivo where casal_id = $1", [eu.casal])).rowCount) return { ok: false, erro: "Escolham a meta do casal antes de dividir." };
    return { ok: true, valor: await propor(c, eu, minha) };
  });
}

/**
 * Aceitar cabe a quem recebeu; dispensar, aos dois (quem propôs desiste, quem recebeu mantém como está).
 * `parte1` é a proposta que a pessoa tinha na tela: se mudou nesse meio-tempo, ninguém aceita sem ver.
 */
export async function responderDivisao(eu: Quem, aceita: boolean, parte1: number): Promise<Resultado<null>> {
  return transacao(async (c) => {
    await travarCasal(c, eu.casal);
    const { rowCount } = await c.query(
      `update objetivo set mudado_em = clock_timestamp(), parte1 = case when $4 then proposta else parte1 end, proposta = null, proposta_de = null
        where casal_id = $1 and proposta = $2 and (not $4 or proposta_de <> $3)`,
      [eu.casal, parte1, eu.lado, aceita],
    );
    if (!rowCount) return { ok: false, erro: "Essa proposta mudou. Veja a de agora." };
    if (aceita) await acertarRegua(c, eu.casal);
    return { ok: true, valor: null };
  });
}

/** Alguém acabou de entrar no casal. Uma divisão que não é meio a meio, escolhida por um só, vira proposta para quem chegou. */
export async function chegou(c: PoolClient, casal: number, quemChegou: Lado): Promise<void> {
  await c.query("update objetivo set mudado_em = clock_timestamp(), proposta = parte1, proposta_de = $2, parte1 = 50 where casal_id = $1 and parte1 <> 50", [casal, 3 - quemChegou]);
  await acertarRegua(c, casal);
}

export async function avisarDivisao(eu: { id: number; nome: string }, minha: number, valeu: boolean): Promise<void> {
  const par = await parceiroDe(eu.id);
  if (par)
    await enviar(await aparelhosDe(par.id), valeu
      ? { titulo: "A divisão da meta mudou", corpo: `Você e ${eu.nome} combinaram: ${100 - minha}% para você e ${minha}% para ${eu.nome}.`, url: "/nos-dois#divisao" }
      : { titulo: `${eu.nome} propôs outra divisão`, corpo: `${100 - minha}% para você e ${minha}% para ${eu.nome}. Só vale se você aceitar.`, url: "/nos-dois#divisao" });
}
