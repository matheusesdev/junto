import "server-only";
import { historico } from "./cartelas";
import { apostas, objetivoAtual } from "./jogo";
import { hojeAqui } from "./regras";
import { montarRelatorio } from "./relatorio";
import { casal } from "./sessao";

/** Os dados dos dois, prontos para a planilha e para o PDF. */
export async function relatorioDoCasal(agora: Date) {
  const [{ pessoas }, h, objetivo, premios] = await Promise.all([casal(), historico(), objetivoAtual(), apostas()]);
  return montarRelatorio({ ...h, nomes: [pessoas[0].nome, pessoas[1]?.nome ?? "Seu par"], objetivo, apostas: premios }, agora);
}

export const baixar = (bytes: Uint8Array, tipo: string, extensao: string, agora: Date) =>
  new Response(bytes as Uint8Array<ArrayBuffer>, {
    headers: {
      "Content-Type": tipo,
      "Content-Disposition": `attachment; filename="cofrinho-${hojeAqui(agora)}.${extensao}"`,
      "Cache-Control": "no-store",
    },
  });
