import { createHash, timingSafeEqual } from "node:crypto";
import { cofre, temCofre } from "@/lib/cofre";
import { relatorioDe } from "@/lib/copia";
import { copiarSeFalta } from "@/lib/copias";
import { enviarLembretes } from "@/lib/jogo";
import { montarPlanilha } from "@/lib/planilha";

const resumo = (t: string) => createHash("sha256").update(t).digest();

/** Chamado de hora em hora pela Vercel (vercel.json), que manda o segredo no cabeçalho. */
export async function GET(pedido: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || !timingSafeEqual(resumo(pedido.headers.get("authorization") ?? ""), resumo(`Bearer ${segredo}`)))
    return new Response(null, { status: 401 });
  const lembrados = await enviarLembretes();
  console.log(`lembretes: ${lembrados} enviados`); // deixa rastro de que a hora marcada rodou
  // A cópia do mês pega carona. Um erro nela não atrapalha os lembretes, e a próxima hora tenta de novo.
  let copia: string | null = null;
  if (temCofre())
    try {
      const agora = new Date();
      copia = await copiarSeFalta(cofre, async () => montarPlanilha(await relatorioDe(agora), agora), agora);
      if (copia) console.log(`cópia de segurança guardada: ${copia}`);
    } catch (erro) {
      console.error("Cópia de segurança falhou", erro);
    }
  return Response.json({ lembrados, copia });
}
