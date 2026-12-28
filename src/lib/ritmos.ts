import { cache } from "react";
import { aparelhosDe, enviar } from "./avisos";
import { banco } from "./banco";
import { parceiroDe } from "./contas";
import { hojeAqui } from "./regras";
import { mesSeguinte, POR, ritmoDe, type Escolha, type Ritmo } from "./ritmo";

const ler = async (casal: number) => (await banco().query<Escolha>("select desde, ritmo from ritmos where casal_id = $1 order by desde", [casal])).rows;
export const escolhasDeRitmo = cache(ler);

/** Vale para os dois, e a conta muda na hora. No ranking, um mês em que alguém já guardou termina do jeito em que começou. Devolve se mudou. */
export async function definirRitmo(casal: number, ritmo: Ritmo, hoje = hojeAqui()): Promise<boolean> {
  if (ritmoDe(await ler(casal)) === ritmo) return false;
  const mes = hoje.slice(0, 7);
  await banco().query(
    `with jogado as (select exists (
       select 1 from bolinhas b join cartelas c on c.id = b.cartela_id join usuarios u on u.id = c.usuario_id
        where u.casal_id = $1 and to_char(b.marcada_em at time zone 'America/Sao_Paulo', 'YYYY-MM') = $2) as sim),
     nova as (insert into ritmos (casal_id, desde, ritmo) select $1, case when sim then $3 else $2 end, $4 from jogado
              on conflict (casal_id, desde) do update set ritmo = excluded.ritmo)
     update objetivo set mudado_em = clock_timestamp() where casal_id = $1`, // a tela do par se atualiza
    [casal, mes, mesSeguinte(mes), ritmo],
  );
  return true;
}

export async function avisarRitmo(eu: { id: number; nome: string }, ritmo: Ritmo): Promise<void> {
  const par = await parceiroDe(eu.id);
  if (par) await enviar(await aparelhosDe(par.id), { titulo: `Agora vocês guardam ${POR[ritmo]}`, corpo: `${eu.nome} mudou a conta da meta para os dois. Veja quanto ficou a sua parte.`, url: "/#cartela" });
}
