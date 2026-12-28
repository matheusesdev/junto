import { fotoDoMarco } from "@/lib/caminho";
import { marcasDe, responderFoto } from "@/lib/foto";
import { usuarioAtual } from "@/lib/sessao";

export async function GET(pedido: Request, { params }: { params: Promise<{ id: string }> }) {
  const eu = await usuarioAtual();
  if (!eu) return new Response(null, { status: 401 });
  return responderFoto(await fotoDoMarco(eu.casal, (await params).id, marcasDe(pedido)));
}
