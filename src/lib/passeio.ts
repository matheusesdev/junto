import { cache } from "react";
import { banco } from "./banco";

/** Se o passeio guiado ainda deve abrir para a pessoa. */
export const faltaPasseio = cache(async (usuarioId: number): Promise<boolean> =>
  (await banco().query("select 1 from usuarios where id = $1 and passeio_em is null", [usuarioId])).rowCount === 1);

export async function marcarPasseio(usuarioId: number, feito: boolean): Promise<void> {
  await banco().query("update usuarios set passeio_em = case when $2 then now() end where id = $1", [usuarioId, feito]);
}
