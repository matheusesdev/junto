import { banco } from "./banco";
import { apagarVencidas } from "./cadastro";

/** Anota que o banco está em uso. O plano gratuito do Supabase pausa projetos com pouca atividade em 7 dias. */
export async function acordar(): Promise<Date> {
  await apagarVencidas(); // cadastros que ninguém confirmou não ficam guardados
  const { rows } = await banco().query<{ em: Date }>("insert into sinal_de_vida (id, em) values (1, clock_timestamp()) on conflict (id) do update set em = excluded.em returning em");
  return rows[0].em;
}
