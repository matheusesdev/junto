/** `foto` vem null quando o aparelho já tem a mesma. */
export type Foto = { marca: string; foto: Buffer | null };

/** SQL: a foto com a sua marca, e sem os bytes se ela está entre as marcas de `$n`. É o que poupa a cota de saída do banco. */
export const fotoComMarca = (n: number) => `md5(foto) as marca, case when md5(foto) = any($${n}::text[]) then null else foto end as foto`;

/** As marcas que o aparelho diz ter. No caminho, um servidor que comprime pode devolver a marca com W/ na frente. */
export const marcasDe = (pedido: Request): string[] => (pedido.headers.get("if-none-match") ?? "").split(",").flatMap((m) => /^\s*(?:W\/)?"([0-9a-f]{32})"\s*$/.exec(m)?.[1] ?? []).slice(0, 10);

/**
 * A foto de um casal. O aparelho guarda uma cópia, mas pergunta antes de mostrar: depois de sair da conta, a resposta passa a ser não.
 * Se a foto é a mesma, a resposta vai vazia: ela nem sai do banco, nem é baixada de novo.
 */
export function responderFoto(f: Foto | null): Response {
  if (!f) return new Response(null, { status: 404 });
  const headers = { "Cache-Control": "private, no-cache", ETag: `"${f.marca}"` };
  return f.foto ? new Response(new Uint8Array(f.foto), { headers: { ...headers, "Content-Type": "image/jpeg" } }) : new Response(null, { status: 304, headers });
}
