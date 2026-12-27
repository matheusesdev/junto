"use client";

import { Camera, Play, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { contarProblema, prepararVideo } from "@/app/acoes";
import { PRINTS_MAXIMO, RELATO_MAXIMO, TIPOS_DE_RELATO, VIDEO_MAXIMO, VIDEOS, type TipoDeRelato } from "@/lib/validar";
import { Porta } from "./Porta";
import { PressButton } from "./easyui/PressButton";
import { diminuir } from "./foto";
import { semInternet, useEnvio } from "./useEnvio";

const MB = 1024 * 1024, PARADO = 20_000;
/** `caminho`: onde o vídeo ficou depois de subir, para não subir outra vez se o envio falhar. */
type Anexo = { url: string; blob: Blob; video: boolean; caminho?: string };

const DICAS: Record<TipoDeRelato, string> = {
  defeito: "Toquei em Guardar e não aconteceu nada…",
  estranho: "O total do pote não bate com o que marcamos…",
  ideia: "Seria legal se desse para…",
};

/** `pedeEmail`: não sabemos para onde responder. `tela` e `codigo` vêm da tela de erro. */
export function ContarProblema({ pedeEmail, dentro, comVideo, tela, codigo }: { pedeEmail: boolean; dentro: boolean; comVideo: boolean; tela: string; codigo: string }) {
  const [tipo, setTipo] = useState<TipoDeRelato>("defeito");
  const [texto, setTexto] = useState("");
  const [email, setEmail] = useState("");
  const [anexos, setAnexos] = useState<Anexo[]>([]);
  const [subindo, setSubindo] = useState<number | null>(null);
  const [foi, setFoi] = useState(false);
  const { fase, enviando, erro, setErro, enviar } = useEnvio();
  // Os endereços das miniaturas valem até a pessoa sair da página.
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const prints = anexos.filter((a) => !a.video), video = anexos.find((a) => a.video);

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivos = [...(e.target.files ?? [])];
    e.target.value = "";
    let aviso: string | null = null;
    setErro(null);
    const novos: Anexo[] = [];
    for (const a of arquivos) {
      const ehVideo = a.type.startsWith("video/");
      let blob: Blob = a;
      if (ehVideo) {
        if (!comVideo) { aviso = "Para mandar um vídeo, entre na sua conta."; continue; }
        if (video || novos.some((n) => n.video)) { aviso = "Cabe um vídeo só. Tire o que está aí para trocar."; continue; }
        if (!Object.hasOwn(VIDEOS, a.type)) { aviso = "Não consigo usar esse tipo de vídeo. Tente em MP4 ou MOV."; continue; }
        if (a.size > VIDEO_MAXIMO) { aviso = `Esse vídeo tem ${Math.ceil(a.size / MB)} MB, e cabem ${VIDEO_MAXIMO / MB}. Corte só o pedaço do problema e tente de novo.`; continue; }
      } else {
        if (prints.length + novos.filter((n) => !n.video).length >= PRINTS_MAXIMO) { aviso = `Cabem até ${PRINTS_MAXIMO} prints.`; continue; }
        try { blob = await diminuir(a); } catch { aviso = "Não consegui abrir uma das imagens. Tente outra."; continue; }
      }
      const url = URL.createObjectURL(blob);
      urls.current.push(url);
      novos.push({ url, blob, video: ehVideo });
    }
    setAnexos((antes) => [...antes, ...novos]);
    setErro(aviso);
  }

  /** O vídeo sobe antes, direto para o armazenamento. Devolve o que deu errado, ou null. */
  async function subir(v: Anexo): Promise<string | null> {
    if (v.caminho) return null;
    const lugar = await prepararVideo(v.blob.type, v.blob.size);
    if ("erro" in lugar) return lugar.erro;
    // Sozinha, a biblioteca insiste por minutos. Vinte segundos sem andar e a pessoa fica sabendo.
    const desistir = new AbortController();
    let parado = setTimeout(() => desistir.abort(), PARADO);
    let foiAte = 0;
    try {
      setSubindo(0);
      const { put } = await import("@vercel/blob/client");
      await put(lugar.caminho, v.blob, { access: "private", token: lugar.chave, contentType: v.blob.type, abortSignal: desistir.signal, onUploadProgress: ({ loaded, percentage }) => {
        if (loaded <= foiAte) return; // uma nova tentativa volta ao zero, e isso não é andar
        foiAte = loaded;
        clearTimeout(parado);
        parado = setTimeout(() => desistir.abort(), PARADO);
        setSubindo(Math.round(percentage));
      } });
      v.caminho = lugar.caminho;
      return null;
    } catch {
      return "O vídeo não subiu. Verifique a internet e tente de novo, ou envie sem ele.";
    } finally {
      clearTimeout(parado);
      setSubindo(null);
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
        for (const p of prints) dados.append("foto", p.blob);
        const mandar = async () => {
          const problema = video ? await subir(video) : null;
          if (problema) return problema;
          if (video) dados.set("video", video.caminho!);
          return contarProblema(dados);
        };
        if (await enviar(() => mandar().catch(semInternet))) setFoi(true);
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
        <div className="cf-foto">
          {anexos.length > 0 && (
            <ul className="cf-anexos">
              {anexos.map((a, i) => {
                const nome = a.video ? "o vídeo" : `o print ${anexos.slice(0, i + 1).filter((x) => !x.video).length}`;
                return (
                  <li key={a.url}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {a.video ? <><video src={`${a.url}#t=0.1`} muted playsInline preload="metadata" aria-label="Vídeo escolhido" /><Play aria-hidden /></> : <img src={a.url} alt={`Print ${nome.slice(8)}`} />}
                    <button type="button" aria-label={`Tirar ${nome}`} disabled={enviando} onClick={() => { setErro(null); setAnexos((l) => l.filter((x) => x !== a)); }}><span><X aria-hidden /></span></button>
                  </li>
                );
              })}
            </ul>
          )}
          {(prints.length < PRINTS_MAXIMO || (comVideo && !video)) && (
            <label className="cf-foto-escolher">
              <Camera aria-hidden /> {anexos.length ? "Juntar mais" : comVideo ? "Juntar prints ou vídeo" : "Juntar prints"}
              <input type="file" multiple accept={comVideo ? "image/*,video/mp4,video/quicktime,video/webm" : "image/*"} className="ct-oculto" disabled={enviando} aria-describedby="relato-cabem" onChange={escolher} />
            </label>
          )}
          <p className="cf-dica" id="relato-cabem">{comVideo ? `Até ${PRINTS_MAXIMO} prints e um vídeo curto, de até ${VIDEO_MAXIMO / MB} MB.` : `Até ${PRINTS_MAXIMO} prints.`}</p>
        </div>
        {pedeEmail && (
          <div className="ct-campo">
            <label htmlFor="relato-email">Seu e-mail<span className="cf-opcional"> (se quiser resposta)</span></label>
            <div className="cf-entrada"><input id="relato-email" name="email" type="email" autoComplete="email" autoCapitalize="none" value={email} onChange={(e) => { setErro(null); setEmail(e.target.value); }} /></div>
          </div>
        )}
        <input className="cf-isca" type="text" name="site" tabIndex={-1} autoComplete="off" aria-hidden />
        <p className="cf-erro" role="alert">{erro}</p>
        <PressButton type="submit" size="lg" fullWidth fase={fase} indo={subindo === null ? "Enviando…" : `Enviando o vídeo, ${subindo}%`} feito="Enviado!">Enviar</PressButton>
        <p className="cf-dica cf-relato-junto">{vai.length > 1 ? "Junto vão" : "Junto vai"} {new Intl.ListFormat("pt-BR").format(vai)}. Valores, só se você escrever ou se aparecerem {comVideo ? "nos prints ou no vídeo" : "nos prints"}. <Link href="/privacidade">Política de privacidade</Link></p>
        {voltar}
      </form>
    </Porta>
  );
}
