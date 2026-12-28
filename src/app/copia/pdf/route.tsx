import { renderToBuffer } from "@react-pdf/renderer";
import { baixar, relatorioDe } from "@/lib/copia";
import { fotoDoObjetivo } from "@/lib/jogo";
import { usuarioAtual } from "@/lib/sessao";
import { Relatorio } from "@/pdf/Relatorio";

/** O mesmo relatório da planilha, em PDF. */
export async function GET() {
  const eu = await usuarioAtual();
  if (!eu) return new Response(null, { status: 401 });
  const agora = new Date();
  const [dados, foto] = await Promise.all([relatorioDe(eu.casal, agora), fotoDoObjetivo(eu.casal)]);
  return baixar(await renderToBuffer(<Relatorio dados={dados} foto={foto?.foto ?? null} />), "application/pdf", "pdf", agora);
}
