import type { CSSProperties, ReactNode } from "react";
import { AnimatedNumber } from "@/componentes/easyui/AnimatedNumber";
import { Navegacao, Topo } from "@/componentes/Navegacao";
import { totais } from "@/lib/cartelas";
import { reais } from "@/lib/regras";
import { casal } from "@/lib/sessao";

export default async function Dentro({ children }: { children: ReactNode }) {
  const { pessoas } = await casal();
  const porPessoa = await totais();
  const partes = [porPessoa.get(1) ?? 0, porPessoa.get(2) ?? 0];
  const juntos = partes[0] + partes[1];
  return (
    <div className="ct-app cf-app">
      <Navegacao />
      <div className="ct-meio">
        <Topo />
        <section className="ct-cartao" aria-label="Total dos dois">
          <p>Juntos, vocês guardaram</p>
          <div className="cf-total"><AnimatedNumber value={juntos} prefix={"R$\u00a0"} /></div>
          {juntos === 0 ? (
            <p className="ct-sub">A primeira bolinha marcada aparece aqui.</p>
          ) : (
            <div className="ct-regua cf-regua">
              <div className="ct-regua-fatias">
                {pessoas.map((p, i) => (
                  <div key={i} className={`ct-fatia p${i + 1}${partes[i] === 0 ? " is-zero" : ""}`} style={{ "--p": partes[i] / juntos } as CSSProperties}>
                    <div className="ct-fatia-rotulo">
                      <b>{Math.round((partes[i] / juntos) * 100)}%</b>
                      <span>{p?.nome ?? "Seu par"}</span>
                      <em>{reais(partes[i])}</em>
                    </div>
                    <div className="ct-fatia-tracos" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
        <main className="ct-meio">{children}</main>
      </div>
    </div>
  );
}
