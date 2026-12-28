import type { Metadata } from "next";
import { Prateleira, type NaEstante } from "@/componentes/Estante";
import { Tacinha } from "@/componentes/trofeu/Tacinha";
import { todasAsMarcas } from "@/lib/cartelas";
import { rendimentos, retiradas } from "@/lib/dinheiro";
import { duplas } from "@/lib/dupla";
import { movimentos } from "@/lib/pote";
import { objetivoAtual } from "@/lib/jogo";
import { hojeAqui } from "@/lib/regras";
import { casal } from "@/lib/sessao";
import { esconder, GRUPOS, trofeusDe } from "@/lib/trofeus";

export const metadata: Metadata = { title: "Troféus" };

export default async function Pagina() {
  const { eu, par } = await casal();
  const [marcas, objetivo, saidas, rendeu, emDupla] = await Promise.all([todasAsMarcas(eu.casal), objetivoAtual(eu.casal), retiradas(eu.casal), rendimentos(eu.casal), duplas(eu.casal)]);
  const de = (lado: number) => trofeusDe(marcas, lado, objetivo, hojeAqui().slice(0, 7), movimentos(saidas, rendeu), emDupla);
  const dela = par ? de(par.lado) : null;
  const meus: NaEstante[] = de(eu.lado).map((t, i) => esconder({ ...t, par: dela?.[i].ganhou ?? false }));
  const conta = meus.filter((t) => t.ganhou).length;
  const placar = [{ ...eu, n: conta }, ...(par ? [{ ...par, n: dela!.filter((t) => t.ganhou).length }] : [])];
  const quase = meus.filter((t) => !t.ganhou && t.andamento && t.parte > 0 && t.grupo !== "Secretos").sort((a, b) => b.parte - a.parte).slice(0, 3);
  const cores: [string, string] = [`p${eu.lado}`, `p${3 - eu.lado}`];

  return (
    <>
      <section className="ct-cartao is-claro">
        <h2 className="ct-h2">Quem tem mais</h2>
        <div className="cf-disputas">
          <div>
            {placar.map((p) => (
              <div key={p.id} className={`cf-linha p${p.lado}${placar.every((o) => o.id === p.id || o.n < p.n) && p.n ? " venceu" : ""}`}>
                <span>{p.nome}</span>
                <span className="cf-barra" aria-hidden><i style={{ width: `${(p.n / meus.length) * 100}%` }} /></span>
                <span className="ct-num">{p.n} de {meus.length}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {quase.length > 0 && (
        <section className="ct-cartao">
          <h2 className="ct-h2">Quase seus</h2>
          <ul className="cf-quase">
            {quase.map((t) => (
              <li key={t.chave}>
                <Tacinha trofeu={t} />
                <div>
                  <h3>{t.nome}</h3>
                  <span className="cf-barra" aria-hidden><i style={{ width: `${t.parte * 100}%` }} /></span>
                  <p>{t.como}. {/^1 /.test(t.falta) ? "Falta" : "Faltam"} {t.falta}.</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {GRUPOS.map((g, i) => (
        <section key={g} className="ct-cartao is-claro" data-passo={i === 0 ? "trofeus" : undefined}>
          <h2 className="ct-h2">{g}</h2>
          <Prateleira trofeus={meus.filter((t) => t.grupo === g)} eu={eu.nome} par={par?.nome ?? null} cores={cores} />
        </section>
      ))}
    </>
  );
}
