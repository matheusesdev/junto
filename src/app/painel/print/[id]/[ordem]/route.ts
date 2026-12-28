import { responderFoto } from "@/lib/foto";
import { donoDaSessao } from "@/lib/dono";
import { printDe } from "@/lib/mensagens";
import { tokenAtual } from "@/lib/sessao";

export async function GET(pedido: Request, { params }: { params: Promise<{ id: string; ordem: string }> }) {
  const token = await tokenAtual();
  if (!token || !(await donoDaSessao(token))?.aberto) return new Response(null, { status: 404 });
  const { id, ordem } = await params;
  const foto = await printDe(id, ordem);
  return foto ? responderFoto(pedido, foto) : new Response(null, { status: 404 });
}
