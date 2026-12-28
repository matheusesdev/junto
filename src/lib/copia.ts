import "server-only";
import { historico } from "./cartelas";
import { banco } from "./banco";
import { conferencias, rendimentos, retiradas } from "./dinheiro";
import { duplas } from "./dupla";
import { apostas, objetivoAtual } from "./jogo";
import { hojeAqui } from "./regras";
import { movimentos } from "./pote";
import { montarRelatorio } from "./relatorio";
import { folgaDe, planosDe, quantoGuardar, ritmoDe } from "./ritmo";
import { escolhasDeRitmo } from "./ritmos";

/** Os dados dos dois, prontos para a planilha e para o PDF. Quem chama confere antes se a pessoa pode ver. */
export async function relatorioDe(casal: number, agora: Date) {
  const [pessoas, h, objetivo, premios, saidas, contadas, rendeu, emDupla, escolhas] = await Promise.all([
    banco().query<{ lado: number; nome: string }>("select lado, nome from usuarios where casal_id = $1", [casal]),
    historico(casal), objetivoAtual(casal), apostas(casal), retiradas(casal), conferencias(casal), rendimentos(casal), duplas(casal), escolhasDeRitmo(casal),
  ]);
  const nome = (lado: number) => pessoas.rows.find((p) => p.lado === lado)?.nome ?? "Seu par";
  const ritmo = ritmoDe(escolhas);
  return montarRelatorio({ ...h, folga: folgaDe(ritmo), quanto: quantoGuardar(planosDe(objetivo, h.registros, movimentos(saidas, rendeu), ritmo, hojeAqui(agora))), nomes: [nome(1), nome(2)], objetivo, apostas: premios, retiradas: saidas, conferencias: contadas, rendimentos: rendeu, emDupla }, agora);
}

export const baixar = (bytes: Uint8Array, tipo: string, extensao: string, agora: Date) =>
  new Response(bytes as Uint8Array<ArrayBuffer>, {
    headers: {
      "Content-Type": tipo,
      "Content-Disposition": `attachment; filename="junto-${hojeAqui(agora)}.${extensao}"`,
      "Cache-Control": "no-store",
    },
  });
