import { meusDados } from "@/lib/conta";
import { hojeAqui } from "@/lib/regras";
import { usuarioAtual } from "@/lib/sessao";

/** Tudo o que há sobre a própria pessoa (LGPD, art. 18, II). */
export async function GET() {
  const eu = await usuarioAtual();
  if (!eu) return new Response(null, { status: 401 });
  // Aos poucos, como a cópia do casal: com fotos, passa do que a Vercel manda de uma vez.
  return new Response(new Blob([(await meusDados(eu.id)) as Uint8Array<ArrayBuffer>]).stream(), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="junto-meus-dados-${hojeAqui()}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
