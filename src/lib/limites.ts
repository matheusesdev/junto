import { createHmac } from "node:crypto";
import { transacao } from "./banco";

/** Por rede, em uma hora. Folgados: no celular, muita gente sai pela mesma rede da operadora. */
const POR_HORA = { cadastro: 20, codigo: 60, senha: 20, entrada: 60, apagar: 20, convite: 20, conviteDoCasal: 5, relato: 6, video: 5 };
export type Acao = keyof typeof POR_HORA;

/** No IPv6, cada casa recebe uma faixa inteira: vale o começo do endereço. */
export const redeDe = (ip: string) => (ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip);

/** Anota a tentativa e diz se ainda cabe. O endereço não é guardado, só um resumo que depende de um segredo do servidor. */
export async function cabeMais(acao: Acao, ip: string, limite = POR_HORA[acao]): Promise<boolean> {
  const chave = createHmac("sha256", process.env.CRON_SECRET ?? "sem-segredo").update(`${acao}:${redeDe(ip)}`).digest("hex");
  return transacao(async (c) => {
    await c.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [chave]);
    await c.query("delete from tentativas where em < now() - interval '1 day'");
    const { rows } = await c.query<{ n: number }>("select count(*)::int as n from tentativas where chave = $1 and em > now() - interval '1 hour'", [chave]);
    if (rows[0].n >= limite) return false;
    await c.query("insert into tentativas (chave) values ($1)", [chave]);
    return true;
  });
}
export const DEMAIS = "Muitas tentativas seguidas da sua rede. Espere um pouco e tente de novo.";
