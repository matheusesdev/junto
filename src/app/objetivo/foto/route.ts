import { fotoDoObjetivo } from "@/lib/jogo";
import { responderFoto } from "@/lib/foto";
import { usuarioAtual } from "@/lib/sessao";

export async function GET(pedido: Request) {
  const eu = await usuarioAtual();
  if (!eu) return new Response(null, { status: 401 });
  const foto = await fotoDoObjetivo(eu.casal);
  if (!foto) return new Response(null, { status: 404 });
  return responderFoto(pedido, foto);
}
