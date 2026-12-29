import { cache } from "react";
import { createHash, randomBytes } from "node:crypto";
import type { PoolClient } from "pg";
import { banco, transacao } from "./banco";
import { travarCasal, type Eu, type Lado, type Resultado } from "./contas";
import { chegou } from "./divisao";
import { mandar, type Carta } from "./email";
import { podeEnviar } from "./envios";
import { cabeMais } from "./limites";
import { SITE } from "./marca";
import { emailValido, limparEmail } from "./validar";

const DIAS = 7;
export const pareceConvite = (t: unknown): t is string => typeof t === "string" && /^[\w-]{22}$/.test(t);
const JUNTOS = "Seu par já está com você no Juntô.";
const resumo = (prova: string) => createHash("sha256").update(prova).digest("hex");
const VENCIDO = "Esse convite não vale mais. Peça outro link ao seu par.";
const COM_PAR = "exists (select 1 from usuarios p where p.casal_id = u.casal_id and p.id <> u.id)";
const SOZINHO = "(select count(*) from usuarios where casal_id = $1) = 1";

/** `email` é para quem o convite foi enviado, se foi por e-mail. Só quem convidou vê. */
export type ConviteAberto = { token: string; email: string | null };
export const conviteDe = cache(async (casal: number): Promise<ConviteAberto | null> => {
  const { rows } = await banco().query<ConviteAberto>("select token, email from convites where casal_id = $1 and expira_em > now()", [casal]);
  return rows[0] ?? null;
});

/** Um link novo, que vale 7 dias. O anterior para de funcionar. */
export async function criarConvite(eu: Eu): Promise<Resultado<string>> {
  const token = randomBytes(16).toString("base64url");
  const { rowCount } = await banco().query(
    `insert into convites (casal_id, de, token, expira_em) select $1, $2, $3, now() + make_interval(days => $4) where ${SOZINHO}
     on conflict (casal_id) do update set de = $2, token = $3, expira_em = excluded.expira_em, email = null, prova_hash = null`,
    [eu.casal, eu.id, token, DIAS],
  );
  return rowCount ? { ok: true, valor: token } : { ok: false, erro: JUNTOS };
}

/**
 * Convida pelo e-mail. A mensagem leva o link e uma prova, que quem convidou nunca vê: é ela que permite criar a conta sem código.
 * Mandar de novo mantém o link que a pessoa talvez já tenha recebido e recomeça os 7 dias.
 * `entregar` manda a mensagem; separado para o cadastro não esperar por ela.
 */
export async function convidarPorEmail(eu: Eu, digitado: string, enviar: (c: Carta) => Promise<boolean> = mandar): Promise<(Resultado<null> & { entregar?: () => Promise<boolean> })> {
  const email = limparEmail(digitado);
  if (!emailValido(email)) return { ok: false, erro: "Confira o e-mail. Ele precisa ser como nome@exemplo.com." };
  const { rows: [quem] } = await banco().query<{ nome: string; sobrenome: string | null; email: string | null; sozinho: boolean }>(`select nome, sobrenome, email, ${SOZINHO} as sozinho from usuarios where id = $2`, [eu.casal, eu.id]);
  if (!quem?.sozinho) return { ok: false, erro: JUNTOS };
  if (quem.email === email) return { ok: false, erro: "Esse é o seu e-mail. Coloque o do seu par." };
  if (!(await cabeMais("conviteDoCasal", `casal ${eu.casal}`))) return { ok: false, erro: "Você já mandou vários convites. Espere uma hora, ou mande o link." };
  const limite = await podeEnviar(email, true);
  if (limite) return { ok: false, erro: limite };
  const prova = randomBytes(16).toString("base64url");
  const { rows } = await banco().query<{ token: string }>(
    `insert into convites (casal_id, de, token, expira_em, email, prova_hash) select $1, $2, $3, now() + make_interval(days => $4), $5, $6 where ${SOZINHO}
     on conflict (casal_id) do update set de = $2, expira_em = excluded.expira_em, email = $5, prova_hash = $6,
       token = case when convites.expira_em > now() and coalesce(convites.email, $5) = $5 then convites.token else $3 end returning token`,
    [eu.casal, eu.id, randomBytes(16).toString("base64url"), DIAS, email, resumo(prova)],
  );
  if (!rows[0]) return { ok: false, erro: JUNTOS };
  const nome = [quem.nome, quem.sobrenome].filter(Boolean).join(" ");
  return { ok: true, valor: null, entregar: () => enviar({
    para: email, assunto: `${quem.nome} chamou você para o Juntô`,
    linhas: [
      `${nome} quer guardar dinheiro com você no Juntô, um site grátis em que casais juntam para uma meta e ainda competem.`,
      `Falta só o seu nome e uma senha. O convite vale por ${DIAS} dias e é só para você: não encaminhe esta mensagem.`,
      "O Juntô não é banco: ele não recebe dinheiro e nunca pede senha de banco, cartão ou Pix.",
      "Se você não conhece essa pessoa, ignore este e-mail. Sem o seu aceite, nada acontece.",
    ],
    botao: { texto: "Aceitar o convite", url: `${SITE}/convite/${rows[0].token}?c=${prova}` },
  }) };
}

/** O dono manda o convite pelo painel, em nome de quem está sem par. Quem recebe ainda precisa aceitar. */
export async function convidarPeloPainel(usuarioId: number, digitado: string, enviar: (c: Carta) => Promise<boolean> = mandar): Promise<string | null> {
  const { rows: [quem] } = await banco().query<Eu & { email: string | null; comPar: boolean }>(
    `select u.id, u.casal_id as casal, u.email, ${COM_PAR} as "comPar" from usuarios u where u.id = $1`, [usuarioId]);
  if (!quem) return "Essa conta não existe mais.";
  if (quem.comPar) return "Essa pessoa já tem par no Juntô.";
  const email = limparEmail(digitado);
  if (email === quem.email) return "Esse é o e-mail da própria pessoa. Coloque o do par.";
  const { rows: [par] } = await banco().query(`select 1 from usuarios u where u.email = $1 and ${COM_PAR}`, [email]);
  if (par) return "Quem usa esse e-mail já tem par no Juntô.";
  const r = await convidarPorEmail(quem, email, enviar);
  if (!r.ok) return r.erro;
  return (await r.entregar!()) ? null : "O convite ficou pronto, mas o e-mail não saiu. Tente de novo daqui a pouco.";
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

/** O convite de quem veio pela mensagem: só com a prova dela o e-mail aparece. `temConta` só é contado a essa pessoa. */
export async function lerConviteDoEmail(token: unknown, prova: unknown): Promise<(Convite & { email: string; temConta: boolean }) | null> {
  const convite = pareceConvite(prova) ? await lerConvite(token) : null;
  if (!convite) return null;
  const { rows } = await banco().query<{ email: string; temConta: boolean }>(
    `select email, exists (select 1 from usuarios u where u.email = v.email) as "temConta" from convites v where token = $1 and prova_hash = $2 and email is not null`, [token, resumo(prova as string)]);
  return rows[0] ? { ...convite, ...rows[0] } : null;
}
export async function gastarConviteDoEmail(c: PoolClient, token: string, prova: string): Promise<{ casal: number; email: string } | null> {
  const { rows } = await c.query<{ casal: number; email: string }>("delete from convites where token = $1 and prova_hash = $2 and email is not null and expira_em > now() returning casal_id as casal, email", [token, resumo(prova)]);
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
    const { rows } = await c.query<{ lado: Lado }>("select lado from usuarios where casal_id = $1", [convite.casal]);
    if (rows.length !== 1 || (await gastarConvite(c, token)) !== convite.casal) return { ok: false, erro: VENCIDO };
    for (const t of ["apostas", "meses_em_dupla", "marcos", "objetivo", "convites"]) await c.query(`delete from ${t} where casal_id = $1`, [eu.casal]);
    await c.query("delete from bilhetes where de = $1", [eu.id]); // eram do objetivo que ficou para trás
    await c.query("update usuarios set casal_id = $2, lado = $3, marco_visto = 0 where id = $1", [eu.id, convite.casal, 3 - rows[0].lado]);
    await c.query("delete from casais where id = $1", [eu.casal]);
    await chegou(c, convite.casal, (3 - rows[0].lado) as Lado);
    return { ok: true, valor: convite.casal };
  });
}
