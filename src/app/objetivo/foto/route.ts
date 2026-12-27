import { fotoDoObjetivo } from "@/lib/jogo";
import { usuarioAtual } from "@/lib/sessao";

/** O endereço leva a versão da imagem, então o celular pode guardar. */
export async function GET() {
  const eu = await usuarioAtual();
  if (!eu) return new Response(null, { status: 401 });
  const foto = await fotoDoObjetivo(eu.casal);
  if (!foto) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(foto), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=31536000, immutable" } });
}
