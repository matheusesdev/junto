import { createHmac } from "node:crypto";
import { banco, transacao } from "./banco";

/** Por rede (ou pela conta, onde quem chama passa a conta), em uma hora. Folgados: no celular, muita gente sai pela mesma rede da operadora. */
const POR_HORA = { cadastro: 20, codigo: 60, senha: 20, entrada: 60, apagar: 20, convite: 20, conviteDoCasal: 5, relato: 6, avaliacao: 5, reenvio: 20, trocaDeEmail: 5, senhaPara: 5, cartas: 120, video: 5, avisoAoDono: 1 };
/** Quase tudo conta por hora. `cartas` são os e-mails que uma rede faz o Juntô mandar, e contam pelo dia: assim uma só não gasta os de todo mundo. */
const HORAS: Partial<Record<keyof typeof POR_HORA, number>> = { cartas: 24 };
export type Acao = keyof typeof POR_HORA;

/** No IPv6, cada casa recebe uma faixa inteira: vale o começo do endereço. */
export const redeDe = (ip: string) => (ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip);

const resumo = (texto: string) => createHmac("sha256", process.env.CRON_SECRET ?? "sem-segredo").update(texto).digest("hex");

/** Anota a tentativa e diz se ainda cabe. O endereço não é guardado, só um resumo que depende de um segredo do servidor. */
export async function cabeMais(acao: Acao, ip: string, limite = POR_HORA[acao]): Promise<boolean> {
  const chave = resumo(`${acao}:${redeDe(ip)}`);
  return transacao(async (c) => {
    await c.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [chave]);
    await c.query("delete from tentativas where em < now() - interval '1 day'");
    const { rows } = await c.query<{ n: number }>("select count(*)::int as n from tentativas where chave = $1 and em > now() - make_interval(hours => $2)", [chave, HORAS[acao] ?? 1]);
    if (rows[0].n >= limite) return false;
    await c.query("insert into tentativas (chave) values ($1)", [chave]);
    return true;
  });
}
export const DEMAIS = "Muitas tentativas seguidas da sua rede. Espere um pouco e tente de novo.";

/** Senhas erradas: 8 em 5 minutos para cada rede, e 200 por hora somando todas, para quem tenta de muitas ao mesmo tempo. */
const POR_REDE = 8, DE_TODAS = 200;
/**
 * O bloqueio é de quem erra, e não da conta: errar a senha de alguém não impede essa pessoa de entrar da rede dela.
 * O resumo leva a senha guardada, então trocar a senha recomeça a conta. Sem `rede`, é alguém que já está dentro e confirma a própria senha:
 * tem a sua contagem, e o que acontece do lado de fora não atrapalha.
 */
export function errosDeSenha(usuarioId: number, senhaHash: string, rede: string | null) {
  const base = `erro:${usuarioId}:${senhaHash}`;
  const daqui = resumo(rede === null ? `${base}:dentro` : `${base}:rede:${redeDe(rede)}`), todas = resumo(`${base}:todas`);
  return {
    async demais(): Promise<boolean> {
      const { rows } = await banco().query<{ daqui: number; todas: number }>(
        `select (count(*) filter (where chave = $1 and em > now() - interval '5 minutes'))::int as daqui, (count(*) filter (where chave = $2))::int as todas
           from tentativas where chave in ($1, $2) and em > now() - interval '1 hour'`,
        [daqui, todas],
      );
      return rows[0].daqui >= POR_REDE || (rede !== null && rows[0].todas >= DE_TODAS);
    },
    anotar: () => banco().query("insert into tentativas (chave) select unnest($1::text[])", [rede === null ? [daqui] : [daqui, todas]]),
    esquecer: () => banco().query("delete from tentativas where chave = $1", [daqui]),
  };
}
