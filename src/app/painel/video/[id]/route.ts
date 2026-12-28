import { abrirVideo } from "@/lib/cofre";
import { donoDaSessao } from "@/lib/dono";
import { videoDe } from "@/lib/mensagens";
import { tokenAtual } from "@/lib/sessao";

const PEDACO = 3 * 1024 * 1024;

/** Em pedaços: o Safari só toca assim, e a Vercel não manda mais de 4,5 MB de uma vez. */
export async function GET(pedido: Request, { params }: { params: Promise<{ id: string }> }) {
  const token = await tokenAtual();
  if (!token || !(await donoDaSessao(token))?.aberto) return new Response(null, { status: 404 });
  const caminho = await videoDe((await params).id);
  const v = caminho && (await abrirVideo(caminho).catch(() => null));
  if (!v) return new Response(null, { status: 404 });
  const total = v.dados.length, comuns = { "Content-Type": v.tipo, "Accept-Ranges": "bytes", "Cache-Control": "private, no-store" };
  const pediu = /^bytes=(\d*)-(\d*)$/.exec(pedido.headers.get("range") ?? "");
  if (!pediu || (!pediu[1] && !pediu[2])) return new Response(new Blob([new Uint8Array(v.dados)]).stream(), { headers: { ...comuns, "Content-Length": String(total) } });
  const de = pediu[1] ? Number(pediu[1]) : Math.max(0, total - Number(pediu[2]));
  if (de >= total) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
  const ate = Math.min(total - 1, de + PEDACO - 1, pediu[1] && pediu[2] ? Number(pediu[2]) : total - 1);
  if (ate < de) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
  return new Response(new Uint8Array(v.dados.subarray(de, ate + 1)), { status: 206, headers: { ...comuns, "Content-Range": `bytes ${de}-${ate}/${total}` } });
}
