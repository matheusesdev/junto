import { Check } from "lucide-react";
import { andamento, type desafios } from "@/lib/desafios";

/** O desafio que os dois jogam no mesmo time, de segunda a domingo. */
export function DesafioDaSemana({ dados: { atual, seguidos, cumpridos, faltamDias }, quemFalta }: { dados: ReturnType<typeof desafios>; quemFalta: string | null }) {
  const prazo = faltamDias === 0 ? "acaba hoje" : faltamDias === 1 ? "acaba amanhã" : `faltam ${faltamDias} dias`;
  return (
    <section className={`ct-cartao is-claro cf-desafio${atual.cumprido ? " is-feito" : ""}`} aria-labelledby="desafio">
      <p className="cf-desafio-topo"><span id="desafio">Desafio da semana</span><span>{atual.cumprido ? "cumprido" : prazo}</span></p>
      <h2 className="ct-h2">{atual.titulo}</h2>
      <div className="cf-desafio-conta">
        {atual.chave === "valor" ? (
          <span className="cf-barra" aria-hidden><i style={{ width: `${(atual.feito / atual.alvo) * 100}%` }} /></span>
        ) : (
          <span className="cf-casas" aria-hidden>{Array.from({ length: atual.alvo }, (_, i) => <i key={i} className={i < atual.feito ? "is-cheia" : undefined}>{i < atual.feito && <Check />}</i>)}</span>
        )}
        <span className="ct-num">{andamento(atual)}</span>
      </div>
      <p className="ct-kpi-pe">
        {atual.cumprido ? "Vocês conseguiram! Na segunda sai outro." : (quemFalta ?? "Vale o que os dois marcarem até domingo.")}
        {seguidos > 1 ? ` São ${seguidos} semanas seguidas cumprindo.` : cumpridos > 1 ? ` Vocês já cumpriram ${cumpridos}.` : ""}
      </p>
    </section>
  );
}
