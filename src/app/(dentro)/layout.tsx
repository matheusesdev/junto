import type { CSSProperties, ReactNode } from "react";
import { RenovarAvisos } from "@/componentes/Avisos";
import { Bota } from "@/componentes/Bota";
import { Juntos } from "@/componentes/Juntos";
import { Navegacao, Topo } from "@/componentes/Navegacao";
import { Palco } from "@/componentes/Palco";
import { bolinhasNoPote, situacaoDe, totais, versao } from "@/lib/cartelas";
import { MAXIMO } from "@/lib/fisica";
import { reais } from "@/lib/regras";
import { casal } from "@/lib/sessao";

export default async function Dentro({ children }: { children: ReactNode }) {
  const { eu, pessoas } = await casal();
  // Antes dos dados: se algo mudar no meio, a próxima checagem percebe.
  const agora = await versao();
  const [porPessoa, pote, situacao] = await Promise.all([totais(), bolinhasNoPote(MAXIMO), situacaoDe(eu.id)]);
  const partes: [number, number] = [porPessoa.get(1) ?? 0, porPessoa.get(2) ?? 0];
  const juntos = partes[0] + partes[1];
  return (
    <div className="ct-app cf-app">
      <Navegacao versao={agora} />
      <RenovarAvisos />
      <div className="ct-meio">
        <Topo />
        <Juntos eu={eu.id} nomes={[pessoas[0]?.nome ?? "Seu par", pessoas[1]?.nome ?? "Seu par"]} partes={partes} {...pote}>
          {juntos === 0 ? (
            <p className="ct-sub">Marque a primeira bolinha: ela cai no pote.</p>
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
        </Juntos>
        <Palco>{children}</Palco>
      </div>
      {situacao.temCartela && <Bota guardouHoje={situacao.guardouHoje} />}
    </div>
  );
}
