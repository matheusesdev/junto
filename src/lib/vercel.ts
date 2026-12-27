import { createHash, timingSafeEqual } from "node:crypto";

const resumo = (t: string) => createHash("sha256").update(t).digest();

/** As chamadas com hora marcada (vercel.json) trazem o `CRON_SECRET` no cabeçalho. */
export function veioDaVercel(pedido: Request): boolean {
  const segredo = process.env.CRON_SECRET;
  return Boolean(segredo) && timingSafeEqual(resumo(pedido.headers.get("authorization") ?? ""), resumo(`Bearer ${segredo}`));
}
