import { aparelhosDe, enviar } from "./avisos";
import { banco } from "./banco";
import { cabeMais } from "./limites";
import { anotarErro } from "./presenca";

/** O nome da linha na lista de erros do painel. */
export const TELA_DO_EMAIL = "E-mail";

/** Um e-mail não saiu: fica anotado na Saúde, e o dono recebe um aviso no celular, no máximo um por hora. */
export async function emailFalhou(codigo: string, avisar: typeof enviar = enviar): Promise<void> {
  await anotarErro(codigo, TELA_DO_EMAIL);
  if (!(await cabeMais("avisoAoDono", "e-mail"))) return;
  const { rows } = await banco().query<{ id: number }>("select id from usuarios where dono");
  const aparelhos = (await Promise.all(rows.map((d) => aparelhosDe(d.id)))).flat();
  await avisar(aparelhos, { titulo: "Um e-mail do Juntô não saiu", corpo: "Alguém pode estar sem conseguir criar a conta. Toque para ver.", url: "/painel/saude" });
}
