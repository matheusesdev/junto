import type { ReactNode } from "react";
import { Palavra, Pote } from "./Marca";
import { NOME_MARCA } from "@/lib/marca";
import { VALORES } from "@/lib/regras";

/** Tela de fora (entrar, criar conta), com o mural de valores correndo no fundo. */
export function Porta({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  return (
    <main className="ct-abertura cf-porta">
      <div className="ct-mural cf-mural" aria-hidden>
        {Array.from({ length: 9 }, (_, linha) => (
          <div key={linha} className={`ct-mural-linha${linha % 2 ? " is-volta" : ""}`} style={{ animationDuration: `${80 + linha * 9}s` }}>
            {Array.from({ length: 40 }, (_, i) => <span key={i}>R$ {VALORES[(i * 3 + linha) % VALORES.length]}</span>)}
          </div>
        ))}
      </div>
      <div className="ct-abertura-miolo">
        {titulo === NOME_MARCA ? <h1 className="cf-palavra"><Palavra /></h1> : (
          <>
            <span className="ct-selo"><Pote /></span>
            <h1 className="ct-chamada">{titulo}</h1>
          </>
        )}
        <p className="ct-abertura-sub">{texto}</p>
        {children}
      </div>
    </main>
  );
}
