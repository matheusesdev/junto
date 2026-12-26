import { historico } from "@/lib/cartelas";
import { hojeAqui } from "@/lib/regras";
import { usuarioAtual } from "@/lib/sessao";

// Um nome que começa com = + - @ viraria fórmula na planilha.
const celula = (v: string | number) => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`;

/** Tudo o que os dois guardaram, em planilha: ponto e vírgula e BOM, como o Excel em português espera. */
export async function GET() {
  if (!(await usuarioAtual())) return new Response(null, { status: 401 });
  const linhas = [
    ["Data", "Hora", "Quem", "Valor (R$)", "Cartela", "Meta da cartela (R$)"],
    ...(await historico()).map((h) => [h.dia, h.hora, h.quem, h.valor, h.numero, h.meta]),
  ];
  return new Response(`\ufeff${linhas.map((l) => l.map(celula).join(";")).join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cofrinho-${hojeAqui()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
