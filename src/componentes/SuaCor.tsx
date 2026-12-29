"use client";

import { Check } from "lucide-react";
import { useOptimistic, useState, useTransition, type CSSProperties } from "react";
import { escolherCor } from "@/app/acoes";
import { confirmar } from "./Confirmacao";
import { motivo } from "./useEnvio";
import { acentoDe, estiloDasCores, LISTA, type Cor } from "@/lib/cores";

type Props = { lado: 1 | 2; minha: Cor | null; doPar: Cor | null; par: string | null };

/** A cor da pessoa: os passarinhos dela no pote, para os dois, e o Juntô inteiro, só para ela. */
export function SuaCor({ lado, minha, doPar, par }: Props) {
  const [cor, setCor] = useOptimistic(minha);
  const [, comecar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const mudar = (nova: Cor | null) => {
    if (nova === cor) return;
    setErro(null);
    comecar(async () => {
      setCor(nova);
      const e = await escolherCor(nova).catch((e) => motivo(e, "Não deu certo. Verifique a internet e tente de novo."));
      if (e) setErro(e);
      else confirmar(nova ? `Cor salva: ${LISTA.find((c) => c.chave === nova)!.nome.toLowerCase()}` : "Voltou para a cor padrão");
    });
  };
  // Pinta na hora, antes de o servidor responder. Voltando ao padrão, espera: não há estilo para tirar o que já está na tela.
  const jaPinta = cor !== minha && cor ? estiloDasCores(lado === 1 ? [cor, doPar] : [doPar, cor], cor) : "";
  return (
    <section className="ct-cartao is-claro cf-avisos" id="cor">
      {jaPinta && <style dangerouslySetInnerHTML={{ __html: jaPinta }} />}
      <h2 className="ct-h2">Sua cor</h2>
      <p>Ela pinta os seus passarinhos no pote e todo o Juntô para você. {par ? `${par} vê a sua cor só no que é seu.` : "Seu par escolhe a dele."}</p>
      <div className="cf-cores" role="group" aria-label="Escolha a sua cor">
        {[{ chave: null, nome: "Padrão" }, ...LISTA].map(({ chave, nome }) => {
          const doOutro = chave !== null && chave === doPar;
          return (
            <button key={nome} type="button" aria-pressed={cor === chave} disabled={doOutro} onClick={() => mudar(chave)}
              style={{ "--clara": acentoDe(chave, lado, "claro"), "--escura": acentoDe(chave, lado, "escuro") } as CSSProperties}>
              <i aria-hidden>{cor === chave && <Check />}</i>
              <span>{doOutro ? `De ${par ?? "seu par"}` : nome}</span>
            </button>
          );
        })}
      </div>
      {erro && <p className="cf-erro" role="alert">{erro}</p>}
    </section>
  );
}
