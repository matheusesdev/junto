"use client";

import { ChevronDown, Copy, Mail, Share2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { aceitarConvite, convidar, convidarEmail, desconvidar } from "@/app/acoes";
import { PressButton } from "./easyui/PressButton";
import { useEnvio } from "./useEnvio";

type Aberto = { token: string; email: string | null };

/** Em Nós dois, para quem ainda está sozinho: manda o convite por e-mail ou cria um link. */
export function Convidar({ convite }: { convite: Aberto | null }) {
  const { fase, erro, setErro, enviar } = useEnvio();
  // O link tem o envio dele, para o botão do e-mail não girar junto.
  const porLink = useEnvio();
  const [copiado, setCopiado] = useState(false);
  const [mandado, setMandado] = useState(false);
  const [email, setEmail] = useState("");
  const [trocar, setTrocar] = useState(false);
  // O endereço do site só existe no navegador.
  const site = useSyncExternalStore(() => () => {}, () => location.host, () => "");
  const link = () => `${location.origin}/convite/${convite!.token}`;
  const copiar = () => navigator.clipboard.writeText(link()).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 1800); }).catch(() => setErro("Não deu para copiar. Segure o link e copie."));
  const mandar = async (para: string, deNovo = false) => {
    setMandado(false);
    if (await enviar(() => convidarEmail(para), deNovo ? undefined : "Convite mandado")) { setMandado(true); setTrocar(false); setEmail(""); }
  };
  const porEmail = convite?.email && !trocar;
  return (
    <section className="ct-cartao is-claro cf-avisos" id="convite">
      <h2 className="ct-h2">Chame o seu par</h2>
      {porEmail ? (
        <>
          <p>O convite está com <b className="cf-email">{convite.email}</b>. Seu par abre a mensagem, escolhe o nome e a senha, e já entra com você.</p>
          <p className="cf-dica" role="status">{mandado ? "Mandamos de novo." : "Não chegou? Peça para olhar no spam."} Ele vale por 7 dias.</p>
          <div className="cf-baixar-dois">
            <PressButton size="lg" variant="outline" fase={fase} indo="Mandando…" feito="Mandado!" onClick={() => mandar(convite.email!, true)}><Mail size={20} aria-hidden /> Mandar de novo</PressButton>
          </div>
          <button type="button" className="cf-link" onClick={() => { setErro(null); setTrocar(true); }}>Usar outro e-mail</button>
        </>
      ) : (
        <form className="cf-form" onSubmit={(e) => { e.preventDefault(); if (!email.trim()) return setErro("Digite o e-mail do seu par."); mandar(email); }} noValidate>
          <p>A conta do Juntô é a dois. Seu par recebe um e-mail, escolhe o nome e a senha, e já entra com você.</p>
          <div className="ct-campo">
            <label htmlFor="convite-email">E-mail do seu par</label>
            <div className="cf-entrada"><input id="convite-email" type="email" autoComplete="off" autoCapitalize="none" spellCheck={false} value={email} onChange={(e) => { setErro(null); setEmail(e.target.value); }} /></div>
          </div>
          <PressButton type="submit" size="lg" fase={fase} indo="Mandando…"><Mail size={20} aria-hidden /> Mandar o convite</PressButton>
        </form>
      )}
      <p className="cf-erro" role="alert">{erro ?? porLink.erro}</p>
      {convite ? (
        <details className="cf-outro-jeito" open={!convite.email}>
          <summary>Mandar por WhatsApp ou outro app <ChevronDown aria-hidden /></summary>
          <p>Mande este link só para o seu par. Ele vale por 7 dias e serve uma vez.</p>
          <output className="cf-codigo cf-link-convite">{site}/convite/{convite.token}</output>
          <div className="cf-baixar-dois">
            <PressButton size="lg" onClick={() => {
              if (!navigator.share) return copiar();
              navigator.share({ title: "Juntô", text: "Vem guardar dinheiro comigo no Juntô:", url: link() }).catch((e: Error) => { if (e.name !== "AbortError") copiar(); });
            }}><Share2 size={20} aria-hidden /> Mandar o link</PressButton>
            <PressButton size="lg" variant="outline" fase={copiado ? "ok" : undefined} feito="Copiado!" onClick={copiar}><Copy size={20} aria-hidden /> Copiar</PressButton>
          </div>
          <button type="button" className="cf-link" disabled={porLink.enviando} onClick={() => { setCopiado(false); setTrocar(false); porLink.enviar(desconvidar, "Convite cancelado. O link não vale mais"); }}>{porLink.enviando ? "Cancelando…" : "Cancelar o convite"}</button>
        </details>
      ) : (
        <button type="button" className="cf-link" disabled={porLink.enviando} onClick={() => porLink.enviar(convidar, "Link criado")}>{porLink.enviando ? "Criando o link…" : "Prefiro mandar um link pelo WhatsApp"}</button>
      )}
    </section>
  );
}

export function AceitarConvite({ token, nome }: { token: string; nome: string }) {
  const { fase, erro, enviar } = useEnvio();
  return (
    <div className="cf-form">
      <p className="cf-erro" role="alert">{erro}</p>
      <PressButton size="lg" fullWidth fase={fase} indo="Entrando…" onClick={() => enviar(() => aceitarConvite(token), null)}>{`Entrar no pote com ${nome}`}</PressButton>
    </div>
  );
}
