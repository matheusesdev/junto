import type { ReactNode } from "react";
import { Navegacao } from "@/componentes/Navegacao";
import { totais } from "@/lib/cartelas";
import { reais } from "@/lib/regras";
import { casal } from "@/lib/sessao";

export default async function Dentro({ children }: { children: ReactNode }) {
  const { pessoas } = await casal();
  const porPessoa = await totais();
  const partes = [porPessoa.get(1) ?? 0, porPessoa.get(2) ?? 0];
  const juntos = partes[0] + partes[1];
  return (
    <>
      <header className="topo">
        <div className="largura">
          <p>Juntos, vocês guardaram</p>
          <strong className="juntos">{reais(juntos)}</strong>
          <div className="divisao" aria-hidden>
            {partes.map((v, i) => v > 0 && <span key={i} className={`p${i + 1}`} style={{ flexGrow: v }} />)}
          </div>
          <dl className="partes">
            {pessoas.map((p, i) => (
              <div key={i} className={`p${i + 1}`}>
                <dt>{p?.nome ?? "Seu par"}</dt>
                <dd>{reais(partes[i])}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>
      <main className="largura conteudo">{children}</main>
      <Navegacao />
    </>
  );
}
