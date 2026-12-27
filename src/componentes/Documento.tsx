import Link from "next/link";
import type { ReactNode } from "react";
import { VERSAO_ESCRITA } from "@/lib/termos";

/** Página de leitura: termos e privacidade. */
export function Documento({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="cf-doc">
      <Link className="cf-link" href="/">Voltar para o Juntô</Link>
      <h1>{titulo}</h1>
      <p>Em vigor desde {VERSAO_ESCRITA}.</p>
      {children}
      <Documentos />
    </main>
  );
}

/** `ajuda`: nas telas de fora, onde não há a lista de Sua conta. */
export function Documentos({ ajuda }: { ajuda?: string }) {
  return (
    <nav className="cf-documentos" aria-label="Documentos">
      <Link className="cf-link" href="/termos">Termos de uso</Link>
      <Link className="cf-link" href="/privacidade">Política de privacidade</Link>
      {ajuda && <Link className="cf-link" href={`/problema?tela=${ajuda}`}>Contar um problema</Link>}
    </nav>
  );
}
