import { fotoDoMarco } from "@/lib/caminho";
import { responderFoto } from "@/lib/foto";
import { usuarioAtual } from "@/lib/sessao";

export async function GET(pedido: Request, { params }: { params: Promise<{ id: string }> }) {
  const eu = await usuarioAtual();
  if (!eu) return new Response(null, { status: 401 });
  const foto = await fotoDoMarco(eu.casal, (await params).id);
  if (!foto) return new Response(null, { status: 404 });
  return responderFoto(pedido, foto);
}
