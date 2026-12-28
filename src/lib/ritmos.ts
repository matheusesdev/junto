import { cache } from "react";
import { banco } from "./banco";
import type { Eu } from "./contas";
import { hojeAqui } from "./regras";
import { mesSeguinte, ritmosDeAgora, type Escolha, type Ritmo } from "./ritmo";

export const escolhasDeRitmo = cache(async (casal: number): Promise<Escolha[]> => {
  const { rows } = await banco().query<Escolha>("select u.lado, r.desde, r.ritmo from ritmos r join usuarios u on u.id = r.usuario_id where u.casal_id = $1 order by r.desde", [casal]);
  return rows;
});

/** A conta muda na hora. No ranking, um mês em que alguém já guardou termina do jeito em que começou. */
export async function definirRitmo(eu: Eu & { lado: number }, ritmo: Ritmo, hoje = hojeAqui()): Promise<void> {
  const { rows } = await banco().query<Escolha>("select $2::int as lado, desde, ritmo from ritmos where usuario_id = $1", [eu.id, eu.lado]);
  if (ritmosDeAgora(rows, [eu.lado])[0] === ritmo) return;
  const mes = hoje.slice(0, 7);
  await banco().query(
    `with jogado as (select exists (
       select 1 from bolinhas b join cartelas c on c.id = b.cartela_id join usuarios u on u.id = c.usuario_id
        where u.casal_id = $2 and to_char(b.marcada_em at time zone 'America/Sao_Paulo', 'YYYY-MM') = $3) as sim),
     nova as (insert into ritmos (usuario_id, desde, ritmo) select $1, case when sim then $4 else $3 end, $5 from jogado
              on conflict (usuario_id, desde) do update set ritmo = excluded.ritmo)
     update objetivo set mudado_em = clock_timestamp() where casal_id = $2`, // avisa a tela do par
    [eu.id, eu.casal, mes, mesSeguinte(mes), ritmo],
  );
}
