import { versao } from "@/lib/cartelas";
import { usuarioAtual } from "@/lib/sessao";

/** Resposta mínima, pedida a cada poucos segundos: só diz se algo mudou. */
export async function GET() {
  if (!(await usuarioAtual())) return new Response(null, { status: 401 });
  return new Response(await versao(), { headers: { "Cache-Control": "no-store" } });
}
