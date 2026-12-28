import { after } from "next/server";
import { versao } from "@/lib/cartelas";
import { marcarPresenca } from "@/lib/presenca";
import { usuarioAtual } from "@/lib/sessao";

/** Resposta mínima, pedida a cada poucos segundos: só diz se algo mudou. */
export async function GET() {
  const eu = await usuarioAtual();
  if (!eu) return new Response(null, { status: 401 });
  after(() => marcarPresenca(eu.id).catch((e) => console.error("Presença não anotada", e)));
  return new Response(await versao(eu.casal), { headers: { "Cache-Control": "no-store" } });
}
