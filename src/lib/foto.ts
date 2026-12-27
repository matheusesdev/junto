import { createHash } from "node:crypto";

/**
 * A foto de um casal. O aparelho guarda uma cópia, mas pergunta antes de mostrar: depois de sair da conta, a resposta passa a ser não.
 * Se a foto é a mesma, a resposta vai vazia e a imagem não é baixada de novo.
 */
export function responderFoto(pedido: Request, foto: Buffer): Response {
  const marca = `"${createHash("sha256").update(foto).digest("base64url")}"`;
  const headers = { "Cache-Control": "private, no-cache", ETag: marca };
  // No caminho, um servidor que comprime pode devolver a marca com W/ na frente.
  if (pedido.headers.get("if-none-match")?.split(",").some((m) => m.trim().replace(/^W\//, "") === marca)) return new Response(null, { status: 304, headers });
  return new Response(new Uint8Array(foto), { headers: { ...headers, "Content-Type": "image/jpeg" } });
}
