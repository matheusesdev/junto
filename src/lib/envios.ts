import { transacao } from "./banco";
import { hashDoToken } from "./contas";

/**
 * Por endereço, a cada hora; e no total, por dia. O Gmail para em 500 por dia.
 * A senha nova tem contagem própria: cadastros e convites não gastam os últimos 100 do dia, nem os e-mails de quem só quer voltar a entrar.
 */
const LIMITES = { geral: { porHora: 5, porDia: 350 }, senha: { porHora: 15, porDia: 450 } };
/** O painel do dono mostra quanto falta. */
export const LIMITE_DO_DIA = LIMITES.senha.porDia;

export const VARIOS = "Já enviamos vários e-mails para esse endereço. Espere uma hora e tente de novo.";

/** Anota mais um envio, ou diz por que não dá. */
export async function podeEnviar(email: string, deVerdade: boolean, tipo: keyof typeof LIMITES = "geral"): Promise<string | null> {
  const { porHora, porDia } = LIMITES[tipo];
  return transacao(async (c) => {
    await c.query("select pg_advisory_xact_lock(110011)"); // um de cada vez, para o limite valer com pedidos juntos
    await c.query("delete from envios where em < now() - interval '1 day'");
    const para = hashDoToken(tipo === "senha" ? `senha:${email}` : email);
    const { rows } = await c.query<{ hora: number; dia: number }>(
      "select (count(*) filter (where para = $1 and em > now() - interval '1 hour'))::int as hora, (count(*) filter (where de_verdade))::int as dia from envios",
      [para],
    );
    if (rows[0].hora >= porHora) return VARIOS;
    if (rows[0].dia >= porDia) return "Muita gente entrou no Juntô hoje e chegamos ao limite de e-mails. Tente de novo amanhã.";
    await c.query("insert into envios (para, de_verdade) values ($1, $2)", [para, deVerdade]);
    return null;
  });
}
