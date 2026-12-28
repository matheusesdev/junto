import { fotoDoObjetivo } from "@/lib/jogo";
import { marcasDe, responderFoto } from "@/lib/foto";
import { usuarioAtual } from "@/lib/sessao";

export async function GET(pedido: Request) {
  const eu = await usuarioAtual();
  if (!eu) return new Response(null, { status: 401 });
  return responderFoto(await fotoDoObjetivo(eu.casal, marcasDe(pedido)));
}
