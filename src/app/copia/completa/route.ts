import { relatorioDe } from "@/lib/copia";
import { montarCopia } from "@/lib/copias";
import { montarPlanilha } from "@/lib/planilha";
import { hojeAqui } from "@/lib/regras";
import { usuarioAtual } from "@/lib/sessao";

/** Tudo do próprio casal, montado na hora: planilha, fotos e dados. O que está lacrado nunca sai por aqui. */
export async function GET() {
  const eu = await usuarioAtual();
  if (!eu) return new Response(null, { status: 401 });
  const agora = new Date();
  const { zip } = await montarCopia({ casal: eu.casal, planilha: montarPlanilha(await relatorioDe(eu.casal, agora), agora) });
  // Aos poucos: com muitas fotos, passa do tamanho que a Vercel deixa mandar de uma vez.
  return new Response(new Blob([zip as Uint8Array<ArrayBuffer>]).stream(), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="junto-copia-${hojeAqui(agora)}.zip"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
