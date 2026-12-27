import type { Metadata } from "next";
import { ContarProblema } from "@/componentes/ContarProblema";
import { temCofre } from "@/lib/cofre";
import { dadosDaConta } from "@/lib/contas";
import { usuarioAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Contar um problema" };

/** Mandar um vídeo por e-mail leva alguns segundos. */
export const maxDuration = 60;

/** Aberta a todos: quem não consegue entrar é quem mais precisa avisar. */
export default async function Pagina({ searchParams }: { searchParams: Promise<{ tela?: string | string[]; erro?: string | string[] }> }) {
  const { tela, erro } = await searchParams;
  // Com o banco fora do ar esta página ainda precisa abrir: ela serve justamente para avisar disso.
  const eu = await usuarioAtual().catch(() => null);
  const email = eu && (await dadosDaConta(eu.id).catch(() => null))?.email;
  const um = (v?: string | string[]) => (typeof v === "string" ? v : "");
  return <ContarProblema pedeEmail={!email} dentro={Boolean(eu)} comVideo={Boolean(eu) && temCofre()} tela={um(tela)} codigo={um(erro)} />;
}
