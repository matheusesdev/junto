import { baixar, relatorioDe } from "@/lib/copia";
import { montarPlanilha } from "@/lib/planilha";
import { usuarioAtual } from "@/lib/sessao";

/** Planilha do Excel com painel, gráficos e tudo o que os dois guardaram. */
export async function GET() {
  const eu = await usuarioAtual();
  if (!eu) return new Response(null, { status: 401 });
  const agora = new Date();
  return baixar(montarPlanilha(await relatorioDe(eu.casal, agora), agora), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "xlsx", agora);
}
