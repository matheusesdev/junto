import { renderToBuffer } from "@react-pdf/renderer";
import { baixar, relatorioDoCasal } from "@/lib/copia";
import { fotoDoObjetivo } from "@/lib/jogo";
import { usuarioAtual } from "@/lib/sessao";
import { Relatorio } from "@/pdf/Relatorio";

/** O mesmo relatório da planilha, em PDF. */
export async function GET() {
  if (!(await usuarioAtual())) return new Response(null, { status: 401 });
  const agora = new Date();
  const [dados, foto] = await Promise.all([relatorioDoCasal(agora), fotoDoObjetivo()]);
  return baixar(await renderToBuffer(<Relatorio dados={dados} foto={foto} />), "application/pdf", "pdf", agora);
}
