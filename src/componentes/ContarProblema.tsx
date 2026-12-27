"use client";

import { Camera } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ChangeEvent } from "react";
import { contarProblema } from "@/app/acoes";
import { RELATO_MAXIMO, TIPOS_DE_RELATO, type TipoDeRelato } from "@/lib/validar";
import { Porta } from "./Porta";
import { PressButton } from "./easyui/PressButton";
import { diminuir } from "./foto";
import { semInternet, useEnvio } from "./useEnvio";

const DICAS: Record<TipoDeRelato, string> = {
  defeito: "Toquei em Guardar e não aconteceu nada…",
  estranho: "O total do pote não bate com o que marcamos…",
  ideia: "Seria legal se desse para…",
};

/** `pedeEmail`: não sabemos para onde responder. `tela` e `codigo` vêm da tela de erro. */
export function ContarProblema({ pedeEmail, dentro, tela, codigo }: { pedeEmail: boolean; dentro: boolean; tela: string; codigo: string }) {
  const [tipo, setTipo] = useState<TipoDeRelato>("defeito");
  const [texto, setTexto] = useState("");
  const [email, setEmail] = useState("");
  const [print, setPrint] = useState<{ blob: Blob; url: string } | null>(null);
  const [foi, setFoi] = useState(false);
  const { fase, erro, setErro, enviar } = useEnvio();
  useEffect(() => () => { if (print) URL.revokeObjectURL(print.url); }, [print]);

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setErro(null);
    try {
      const blob = await diminuir(arquivo);
      setPrint({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setErro("Não consegui abrir essa imagem. Tente outra.");
    }
  }
  const vai = [dentro && "o seu nome", dentro && !pedeEmail && "o e-mail da conta", tela && "a tela de onde você veio", "o tipo do seu aparelho"].filter((x): x is string => Boolean(x));
  const voltar = <Link className="cf-link justify-self-center" href={dentro ? "/nos-dois#conta" : "/entrar"}>{dentro ? "Voltar para Nós dois" : "Voltar para o início"}</Link>;
  if (foi)
    return (
      <Porta titulo="Recebemos!" texto={`Obrigado por contar. ${!pedeEmail ? "Se precisarmos de mais detalhes, respondemos no e-mail da sua conta." : email.trim() ? "Se precisarmos de mais detalhes, respondemos no e-mail que você deixou." : "Você não deixou um e-mail, então não vamos conseguir responder, mas vamos ler."}`}>
        <p className="ct-oculto" role="status">Enviado.</p>
        {voltar}
      </Porta>
    );
  return (
    <Porta titulo="Contar um problema" texto="Algo quebrou, ficou estranho ou podia ser melhor? Quem cuida do Juntô recebe e lê.">
      <form className="cf-form" noValidate onSubmit={async (e) => {
        e.preventDefault();
        if (!texto.trim()) {
          document.getElementById("relato")?.focus();
          return setErro("Conte o que aconteceu.");
        }
        const dados = new FormData(e.currentTarget);
        dados.set("tipo", tipo);
        dados.set("tela", tela);
        dados.set("codigo", codigo);
        dados.set("medida", `${innerWidth}x${innerHeight}${matchMedia("(display-mode: standalone)").matches ? " app" : ""}`);
        if (print) dados.set("foto", print.blob);
        if (await enviar(() => contarProblema(dados).catch(semInternet))) setFoi(true);
      }}>
        <div className="cf-escolha" role="group" aria-label="Sobre o quê">
          {(Object.keys(TIPOS_DE_RELATO) as TipoDeRelato[]).map((t) => (
            <button key={t} type="button" aria-pressed={tipo === t} onClick={() => setTipo(t)}>{TIPOS_DE_RELATO[t]}</button>
          ))}
        </div>
        <div className="ct-campo">
          <label htmlFor="relato">{tipo === "ideia" ? "Qual é a ideia?" : "O que aconteceu, e em qual tela?"}</label>
          <textarea id="relato" name="texto" className="cf-folha" rows={6} value={texto} maxLength={RELATO_MAXIMO} autoCapitalize="sentences" placeholder={DICAS[tipo]} aria-describedby="relato-dica" onChange={(e) => { setErro(null); setTexto(e.target.value); }} />
          <p className="cf-dica" id="relato-dica">{texto.length > RELATO_MAXIMO - 200 ? `Cabem mais ${RELATO_MAXIMO - texto.length} letras.` : "Não escreva senhas nem códigos."}</p>
        </div>
        <div className="cf-foto cf-relato-print">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {print && <img src={print.url} alt="Print escolhido" />}
          <label className="cf-foto-escolher">
            <Camera aria-hidden /> {print ? "Trocar o print" : "Juntar um print"}
            <input type="file" accept="image/*" className="ct-oculto" onChange={escolher} />
          </label>
          {print && <button type="button" className="cf-link" onClick={() => setPrint(null)}>Tirar</button>}
        </div>
        {pedeEmail && (
          <div className="ct-campo">
            <label htmlFor="relato-email">Seu e-mail<span className="cf-opcional"> (se quiser resposta)</span></label>
            <div className="cf-entrada"><input id="relato-email" name="email" type="email" autoComplete="email" autoCapitalize="none" value={email} onChange={(e) => { setErro(null); setEmail(e.target.value); }} /></div>
          </div>
        )}
        <input className="cf-isca" type="text" name="site" tabIndex={-1} autoComplete="off" aria-hidden />
        <p className="cf-erro" role="alert">{erro}</p>
        <PressButton type="submit" size="lg" fullWidth fase={fase} indo="Enviando…" feito="Enviado!">Enviar</PressButton>
        <p className="cf-dica cf-relato-junto">{vai.length > 1 ? "Junto vão" : "Junto vai"} {new Intl.ListFormat("pt-BR").format(vai)}. Valores, só se você escrever ou se aparecerem no print. <Link href="/privacidade">Política de privacidade</Link></p>
        {voltar}
      </form>
    </Porta>
  );
}
