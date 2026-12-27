import { transacao } from "./banco";
import { hashDoToken } from "./contas";

/** Por endereço, a cada hora; e no total, por dia. O Gmail para em 500 por dia. */
const POR_HORA = 5, POR_DIA = 450;

/** Anota mais um envio, ou diz por que não dá. */
export async function podeEnviar(email: string, deVerdade: boolean): Promise<string | null> {
  return transacao(async (c) => {
    await c.query("select pg_advisory_xact_lock(110011)"); // um de cada vez, para o limite valer com pedidos juntos
    await c.query("delete from envios where em < now() - interval '1 day'");
    const para = hashDoToken(email);
    const { rows } = await c.query<{ hora: number; dia: number }>(
      "select (count(*) filter (where para = $1 and em > now() - interval '1 hour'))::int as hora, (count(*) filter (where de_verdade))::int as dia from envios",
      [para],
    );
    if (rows[0].hora >= POR_HORA) return "Já enviamos vários e-mails para esse endereço. Espere uma hora e tente de novo.";
    if (rows[0].dia >= POR_DIA) return "Muita gente entrou no Juntô hoje e chegamos ao limite de e-mails. Tente de novo amanhã.";
    await c.query("insert into envios (para, de_verdade) values ($1, $2)", [para, deVerdade]);
    return null;
  });
}
