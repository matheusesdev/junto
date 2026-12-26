import { Handshake } from "lucide-react";
import type { CSSProperties } from "react";
import type { andamentoDaDupla } from "@/lib/duplas";
import { reais } from "@/lib/regras";

type Props = { nome: string; meta: number; dados: ReturnType<typeof andamentoDaDupla>; nomes: [string, string]; resta: string; encerrado?: boolean };

/** Os dois contra uma meta: uma barra só, com a parte de cada um dentro dela. */
export function PlacarDaDupla({ nome, meta, dados: { partes, juntos, falta, bateu }, nomes, resta, encerrado }: Props) {
  const total = Math.max(meta, juntos);
  return (
    <section className={`ct-cartao is-claro cf-time${bateu ? " is-feito" : ""}`} aria-labelledby="time">
      <p className="cf-desafio-topo"><span id="time">{nome} em dupla</span><span>{bateu ? "meta batida" : encerrado ? "não deu" : resta}</span></p>
      <h2 className="ct-h2">{bateu ? "Vocês bateram a meta!" : encerrado ? `Faltaram ${reais(falta)}` : juntos ? `Faltam ${reais(falta)} para os dois` : `Vocês dois contra ${reais(meta)}`}</h2>
      <div className="cf-time-barra" role="img" aria-label={`${reais(juntos)} de ${reais(meta)}`}>
        {partes.map((p, i) => <i key={i} className={`p${i + 1}`} style={{ width: `${(p / total) * 100}%` } as CSSProperties} />)}
        <Handshake aria-hidden />
      </div>
      <p className="cf-time-pe ct-num"><span><b>{reais(juntos)}</b> de {reais(meta)}</span><span>{Math.floor((juntos / meta) * 100)}%</span></p>
      <p className="ct-kpi-pe">{partes.map((p, i) => <span key={i}><b className={`cf-quem p${i + 1}`}>{nomes[i]}</b> trouxe {reais(p)}{i ? "." : " e "}</span>)}</p>
    </section>
  );
}
