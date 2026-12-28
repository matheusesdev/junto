import { after } from "next/server";
import { novidades } from "@/lib/cartelas";
import { marcarPresenca } from "@/lib/presenca";
import { tokenAtual } from "@/lib/sessao";

/** Resposta mínima, pedida a cada poucos segundos: só diz se algo mudou. */
export async function GET() {
  const token = await tokenAtual();
  const r = token ? await novidades(token) : null;
  if (!r) return new Response(null, { status: 401 });
  if (r.presenca) after(() => marcarPresenca(r.id).catch((e) => console.error("Presença não anotada", e)));
  return new Response(r.versao, { headers: { "Cache-Control": "no-store" } });
}
