import "server-only";
import { historico } from "./cartelas";
import { banco } from "./banco";
import { conferencias, rendimentos, retiradas } from "./dinheiro";
import { duplas } from "./dupla";
import { apostas, objetivoAtual } from "./jogo";
import { hojeAqui } from "./regras";
import { montarRelatorio } from "./relatorio";

/** Os dados dos dois, prontos para a planilha e para o PDF. Quem chama confere antes se a pessoa pode ver. */
export async function relatorioDe(agora: Date) {
  const [pessoas, h, objetivo, premios, saidas, contadas, rendeu, emDupla] = await Promise.all([
    banco().query<{ id: number; nome: string }>("select id, nome from usuarios"), historico(), objetivoAtual(), apostas(), retiradas(), conferencias(), rendimentos(), duplas(),
  ]);
  const nome = (id: number) => pessoas.rows.find((p) => p.id === id)?.nome ?? "Seu par";
  return montarRelatorio({ ...h, nomes: [nome(1), nome(2)], objetivo, apostas: premios, retiradas: saidas, conferencias: contadas, rendimentos: rendeu, emDupla }, agora);
}

export const baixar = (bytes: Uint8Array, tipo: string, extensao: string, agora: Date) =>
  new Response(bytes as Uint8Array<ArrayBuffer>, {
    headers: {
      "Content-Type": tipo,
      "Content-Disposition": `attachment; filename="cofrinho-${hojeAqui(agora)}.${extensao}"`,
      "Cache-Control": "no-store",
    },
  });
