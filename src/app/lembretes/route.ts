import { createHash, timingSafeEqual } from "node:crypto";
import { enviarLembretes } from "@/lib/jogo";

const resumo = (t: string) => createHash("sha256").update(t).digest();

/** Chamado de hora em hora pela Vercel (vercel.json), que manda o segredo no cabeçalho. */
export async function GET(pedido: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || !timingSafeEqual(resumo(pedido.headers.get("authorization") ?? ""), resumo(`Bearer ${segredo}`)))
    return new Response(null, { status: 401 });
  const lembrados = await enviarLembretes();
  console.log(`lembretes: ${lembrados} enviados`); // deixa rastro de que a hora marcada rodou
  return Response.json({ lembrados });
}
