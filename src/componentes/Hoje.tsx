import { BookOpen, Check, ChevronDown, Flag, Handshake, ListChecks, Scale } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Assunto, Passo } from "@/lib/hoje";
import { FecharPassos } from "./FecharPassos";

const ICONES = { passos: ListChecks, desafio: Flag, conferir: Scale, dupla: Handshake, retrospectiva: BookOpen };
export type ItemDeHoje = { assunto: Assunto; titulo: string; nota: string; cartao: ReactNode };

/** Tudo o que não é a cartela, num cartão só. Fechado, mostra o mais importante do dia; aberto, mostra o resto. */
export function Hoje({ itens }: { itens: ItemDeHoje[] }) {
  if (!itens.length) return null;
  const { assunto, titulo, nota } = itens[0];
  const Icone = ICONES[assunto];
  return (
    <details className="cf-hoje">
      <summary className="ct-cartao is-claro">
        <span className="cf-hoje-icone" aria-hidden><Icone /></span>
        <span className="cf-hoje-texto cf-hoje-aberto"><b>Para hoje</b></span>
        <span className="cf-hoje-texto cf-hoje-fechado"><b>{titulo}</b><small>{nota}{itens.length > 1 && `, e mais ${itens.length - 1}`}</small></span>
        <ChevronDown aria-hidden />
      </summary>
      <div className="cf-hoje-lista">{itens.map((i) => <div key={i.assunto}>{i.cartao}</div>)}</div>
    </details>
  );
}

export function PrimeirosPassos({ passos }: { passos: Passo[] }) {
  return (
    <section className="ct-cartao is-claro cf-pilha" aria-labelledby="passos">
      <h2 className="ct-h2" id="passos">Primeiros passos</h2>
      <ol className="cf-passos">
        {passos.map((p) => (
          <li key={p.chave} className={p.feito ? "is-feito" : undefined}>
            <i aria-hidden>{p.feito && <Check />}</i>
            {p.feito ? <span>{p.texto}<span className="ct-oculto">, feito</span></span> : <Link className="cf-link" href={p.href}>{p.texto}</Link>}
          </li>
        ))}
      </ol>
      <FecharPassos />
    </section>
  );
}

export function LembrarDeConferir({ texto }: { texto: string }) {
  return (
    <section className="ct-cartao is-claro cf-pilha">
      <h2 className="ct-h2">Conferir o dinheiro</h2>
      <p>{texto}</p>
      <Link className="cf-link" href="/nos-dois#dinheiro">Conferir agora</Link>
    </section>
  );
}
