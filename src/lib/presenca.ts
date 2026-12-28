import { banco } from "./banco";

/** Pega carona na pergunta que a tela aberta já faz. Grava no máximo uma vez por minuto. */
export async function marcarPresenca(usuarioId: number): Promise<void> {
  const { rowCount } = await banco().query("update usuarios set visto_em = now() where id = $1 and (visto_em is null or visto_em < now() - interval '1 minute')", [usuarioId]);
  if (rowCount) await banco().query("insert into presencas (dia, usuario_id) values ((now() at time zone 'America/Sao_Paulo')::date, $1) on conflict do nothing", [usuarioId]);
}

/** Os prazos que a Política de privacidade promete. */
export async function limparPainel(): Promise<void> {
  await banco().query("delete from presencas where dia < current_date - 90");
  await banco().query("delete from mensagens where criada_em < now() - interval '12 months'");
  await banco().query("delete from erros where ultimo_em < now() - interval '30 days'");
}

export async function anotarErro(codigo: string, rota: string): Promise<void> {
  await banco().query("insert into erros (codigo, rota) values ($1, $2) on conflict (codigo, rota) do update set vezes = erros.vezes + 1, ultimo_em = now()", [codigo.slice(0, 60), rota.slice(0, 120)]);
}
