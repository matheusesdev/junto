import { banco } from "./banco";

/** O que só o banco sabe sobre os primeiros passos: se escreveu um bilhete, se algum aparelho recebe avisos e se fechou a lista. */
export async function sobrePassos(usuarioId: number): Promise<{ bilhete: boolean; avisos: boolean; fechados: boolean }> {
  const { rows } = await banco().query(
    `select exists (select 1 from bilhetes where de = $1) as bilhete, passos_fechados as fechados,
            exists (select 1 from aparelhos a join sessoes s on s.token_hash = a.sessao_hash where s.usuario_id = $1 and s.expira_em > now()) as avisos
       from usuarios where id = $1`,
    [usuarioId],
  );
  return rows[0];
}
export async function esconderPassos(usuarioId: number): Promise<void> {
  await banco().query("update usuarios set passos_fechados = true where id = $1", [usuarioId]);
}
