import { versao } from "@/lib/cartelas";
import { usuarioAtual } from "@/lib/sessao";

/** Resposta mínima, pedida a cada poucos segundos: só diz se algo mudou. */
export async function GET() {
  const eu = await usuarioAtual();
  if (!eu) return new Response(null, { status: 401 });
  return new Response(await versao(eu.casal), { headers: { "Cache-Control": "no-store" } });
}
