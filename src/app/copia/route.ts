import { baixar, relatorioDoCasal } from "@/lib/copia";
import { montarPlanilha } from "@/lib/planilha";
import { usuarioAtual } from "@/lib/sessao";

/** Planilha do Excel com painel, gráficos e tudo o que os dois guardaram. */
export async function GET() {
  if (!(await usuarioAtual())) return new Response(null, { status: 401 });
  const agora = new Date();
  return baixar(montarPlanilha(await relatorioDoCasal(agora), agora), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "xlsx", agora);
}
