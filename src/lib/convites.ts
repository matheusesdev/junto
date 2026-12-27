import { randomBytes } from "node:crypto";
import type { PoolClient } from "pg";
import { banco, transacao } from "./banco";
import { travarCasal, type Eu, type Resultado } from "./contas";

const DIAS = 7;
export const pareceConvite = (t: unknown): t is string => typeof t === "string" && /^[\w-]{22}$/.test(t);
const VENCIDO = "Esse convite não vale mais. Peça outro link ao seu par.";
const SOZINHO = "(select count(*) from usuarios where casal_id = $1) = 1";

export async function conviteDe(casal: number): Promise<string | null> {
  const { rows } = await banco().query<{ token: string }>("select token from convites where casal_id = $1 and expira_em > now()", [casal]);
  return rows[0]?.token ?? null;
}

/** Um link novo, que vale 7 dias. O anterior para de funcionar. */
export async function criarConvite(eu: Eu): Promise<Resultado<string>> {
  const token = randomBytes(16).toString("base64url");
  const { rowCount } = await banco().query(
    `insert into convites (casal_id, de, token, expira_em) select $1, $2, $3, now() + make_interval(days => $4) where ${SOZINHO}
     on conflict (casal_id) do update set de = $2, token = $3, expira_em = excluded.expira_em`,
    [eu.casal, eu.id, token, DIAS],
  );
  return rowCount ? { ok: true, valor: token } : { ok: false, erro: "Seu par já está com você no Juntô." };
}

export async function cancelarConvite(casal: number): Promise<void> {
  await banco().query("delete from convites where casal_id = $1", [casal]);
}

export type Convite = { casal: number; nome: string; sobrenome: string | null };
export async function lerConvite(token: unknown): Promise<Convite | null> {
  if (!pareceConvite(token)) return null;
  const { rows } = await banco().query<Convite>(
    `select v.casal_id as casal, u.nome, u.sobrenome from convites v join usuarios u on u.id = v.de
      where v.token = $1 and v.expira_em > now() and (select count(*) from usuarios where casal_id = v.casal_id) = 1`,
    [token],
  );
  return rows[0] ?? null;
}

/** Gasta o convite e diz de qual casal ele é. */
export async function gastarConvite(c: PoolClient, token: string): Promise<number | null> {
  const { rows } = await c.query<{ casal: number }>("delete from convites where token = $1 and expira_em > now() returning casal_id as casal", [token]);
  return rows[0]?.casal ?? null;
}

/**
 * Para quem já tinha conta e estava sozinho: passa para o casal de quem convidou.
 * O que é da pessoa (cartelas, retiradas, troféus) vai junto; o que ela montou como casal (objetivo, fotos, apostas) fica para trás.
 */
export async function entrarNoCasal(eu: Eu, token: string): Promise<Resultado<number>> {
  const convite = await lerConvite(token);
  if (!convite) return { ok: false, erro: VENCIDO };
  if (convite.casal === eu.casal) return { ok: false, erro: "Esse convite é seu. Mande o link para o seu par." };
  return transacao(async (c): Promise<Resultado<number>> => {
    // Sempre na mesma ordem: dois que se convidaram e aceitam juntos não travam um ao outro.
    for (const casal of [eu.casal, convite.casal].sort((a, b) => a - b)) await travarCasal(c, casal);
    const sozinho = await c.query(`select 1 from usuarios where id = $2 and casal_id = $1 and ${SOZINHO}`, [eu.casal, eu.id]);
    if (!sozinho.rowCount) return { ok: false, erro: "Você já está com o seu par no Juntô." };
    const { rows } = await c.query<{ lado: number }>("select lado from usuarios where casal_id = $1", [convite.casal]);
    if (rows.length !== 1 || (await gastarConvite(c, token)) !== convite.casal) return { ok: false, erro: VENCIDO };
    for (const t of ["apostas", "meses_em_dupla", "marcos", "objetivo", "convites"]) await c.query(`delete from ${t} where casal_id = $1`, [eu.casal]);
    await c.query("delete from bilhetes where de = $1", [eu.id]); // eram do objetivo que ficou para trás
    await c.query("update usuarios set casal_id = $2, lado = $3, marco_visto = 0 where id = $1", [eu.id, convite.casal, 3 - rows[0].lado]);
    await c.query("delete from casais where id = $1", [eu.casal]);
    return { ok: true, valor: convite.casal };
  });
}
