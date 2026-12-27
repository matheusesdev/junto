"use client";

import { Copy, Share2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { aceitarConvite, convidar, desconvidar } from "@/app/acoes";
import { PressButton } from "./easyui/PressButton";
import { useEnvio } from "./useEnvio";

/** Em Nós dois, para quem ainda está sozinho: cria o link e ajuda a mandar. */
export function Convidar({ token }: { token: string | null }) {
  const { enviando, erro, setErro, enviar } = useEnvio();
  const [copiado, setCopiado] = useState(false);
  // O endereço do site só existe no navegador.
  const site = useSyncExternalStore(() => () => {}, () => location.host, () => "");
  const link = () => `${location.origin}/convite/${token}`;
  const copiar = () => navigator.clipboard.writeText(link()).then(() => setCopiado(true)).catch(() => setErro("Não deu para copiar. Segure o link e copie."));
  return (
    <section className="ct-cartao is-claro cf-avisos" id="convite">
      <h2 className="ct-h2">Chame o seu par</h2>
      {token ? (
        <>
          <p>Mande este link só para o seu par. Ele vale por 7 dias e serve uma vez.</p>
          <output className="cf-codigo cf-link-convite">{site}/convite/{token}</output>
          <div className="cf-baixar-dois">
            <PressButton size="lg" onClick={() => {
              if (!navigator.share) return copiar();
              navigator.share({ title: "Juntô", text: "Vem guardar dinheiro comigo no Juntô:", url: link() }).catch((e: Error) => { if (e.name !== "AbortError") copiar(); });
            }}><Share2 size={20} aria-hidden /> Mandar o link</PressButton>
            <PressButton size="lg" variant="outline" onClick={copiar}><Copy size={20} aria-hidden /> {copiado ? "Copiado" : "Copiar"}</PressButton>
          </div>
          <button type="button" className="cf-link" disabled={enviando} onClick={() => { setCopiado(false); enviar(desconvidar); }}>Cancelar este link</button>
        </>
      ) : (
        <>
          <p>O Juntô é a dois. Crie um link e mande para quem vai guardar com você.</p>
          <PressButton size="lg" disabled={enviando} onClick={() => enviar(convidar)}>{enviando ? "Criando…" : "Criar o link do convite"}</PressButton>
        </>
      )}
      <p className="cf-erro" role="alert">{erro}</p>
    </section>
  );
}

export function AceitarConvite({ token, nome }: { token: string; nome: string }) {
  const { enviando, erro, enviar } = useEnvio();
  return (
    <div className="cf-form">
      <p className="cf-erro" role="alert">{erro}</p>
      <PressButton size="lg" fullWidth disabled={enviando} onClick={() => enviar(() => aceitarConvite(token))}>{enviando ? "Entrando…" : `Entrar no pote com ${nome}`}</PressButton>
    </div>
  );
}
