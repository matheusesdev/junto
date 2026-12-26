import { abrirDoCofre, temCofre } from "@/lib/cofre";
import { ultimaCopia } from "@/lib/copias";
import { usuarioAtual } from "@/lib/sessao";

/** A última cópia guardada, com planilha, fotos e dados. O que está lacrado nunca sai por aqui. */
export async function GET() {
  if (!(await usuarioAtual())) return new Response(null, { status: 401 });
  const copia = temCofre() ? await ultimaCopia() : null;
  const arquivo = copia && (await abrirDoCofre(copia.arquivo));
  if (arquivo?.statusCode !== 200) return new Response("Ainda não há uma cópia guardada.", { status: 404 });
  return new Response(arquivo.stream, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="cofrinho-copia-${copia!.dia}.zip"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
