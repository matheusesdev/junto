"use client";

import { Camera } from "lucide-react";
import { useEffect, useState, type ChangeEvent, type CSSProperties } from "react";
import { apagarMarco, salvarMarco } from "@/app/acoes";
import { FRASE_MAXIMA, NOMES, PARTES, valorDo, type Parte } from "@/lib/marcos";
import { reais } from "@/lib/regras";
import { Bilhetes, type Carta } from "./Bilhete";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { diminuir } from "./foto";
import { Historias, type Tela } from "./Historias";
import { useEnvio } from "./useEnvio";

export type Foto = { id: string; parte: Parte; foto: string; frase: string; dono: number; quem: string; quando: string };
type Album = { base: number; objetivo: string; fotos: Foto[]; cartas: Carta[] };

const endereco = (f: Foto) => `/objetivo/marco/${f.id}?v=${f.foto}`;
const CORES = ["noite", "cobre", "noite", "cobre"] as const;

/** Em cada ponto, a foto e depois os bilhetes que já abriram. */
const telasDo = ({ objetivo, fotos, cartas }: Album): Tela[] =>
  PARTES.flatMap((parte): Tela[] => [
    ...fotos.filter((f) => f.parte === parte).map((f) => ({ id: f.id, cor: CORES[PARTES.indexOf(parte)], conteudo: (
      <div className="cf-album-tela">
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={endereco(f)} alt={f.frase || `Foto de ${NOMES[f.parte].toLowerCase()}`} draggable={false} />
          {f.frase && <figcaption>{f.frase}</figcaption>}
        </figure>
        <h2>{NOMES[f.parte]}</h2>
        <p>{objetivo}. {f.quem}, {f.quando}.</p>
      </div>
    ) })),
    ...cartas.filter((c) => c.parte === parte && c.texto !== null && (c.lido || !c.meu)).map((c) => ({ id: `carta-${c.id}`, cor: CORES[(PARTES.indexOf(parte) + 1) % 4], conteudo: (
      <div className="cf-album-tela">
        <blockquote className="cf-carta"><p>{c.texto}</p><footer>{c.quem}, {c.quando}</footer></blockquote>
        <h2>{NOMES[parte]}</h2>
      </div>
    ) })),
  ]);

function Formulario({ base, parte, foto: atual, pronto }: { base: number; parte: Parte; foto: Foto | null; pronto: () => void }) {
  const [nova, setNova] = useState<{ blob: Blob; url: string } | null>(null);
  // Como estava ao abrir: a recém-guardada não ganha o "Tirar" enquanto o botão confirma.
  const [foto] = useState(atual);
  const [frase, setFrase] = useState(foto?.frase ?? "");
  const [tirando, setTirando] = useState(false);
  const { fase, enviando, erro, setErro, enviar } = useEnvio();
  const apagar = useEnvio();
  const mostrada = nova?.url ?? (foto && endereco(foto));
  useEffect(() => () => { if (nova) URL.revokeObjectURL(nova.url); }, [nova]);

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setErro(null);
    try {
      const blob = await diminuir(arquivo);
      setNova({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setErro("Não consegui abrir essa foto. Tente outra.");
    }
  }
  return (
    <form
      className="cf-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!mostrada) return setErro("Escolha uma foto.");
        const dados = new FormData();
        dados.set("base", String(base));
        dados.set("parte", String(parte));
        dados.set("frase", frase);
        if (nova) dados.set("foto", nova.blob);
        if (await enviar(() => salvarMarco(dados))) pronto();
      }}
    >
      <div className="cf-foto cf-foto-quadrada">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {mostrada && <img src={mostrada} alt="Foto escolhida" />}
        <label className="cf-foto-escolher">
          <Camera aria-hidden /> {mostrada ? "Trocar a foto" : "Escolher a foto"}
          <input type="file" accept="image/*" className="ct-oculto" onChange={escolher} />
        </label>
      </div>
      <div className="ct-campo">
        <label htmlFor="marco-frase">Uma frase, se quiser</label>
        <div className="cf-entrada">
          <input id="marco-frase" value={frase} maxLength={FRASE_MAXIMA} autoComplete="off" autoCapitalize="sentences" placeholder="O dia em que paramos de pedir pizza" onChange={(e) => setFrase(e.target.value)} />
        </div>
      </div>
      <p className="cf-erro" role="alert">{erro ?? apagar.erro}</p>
      <PressButton type="submit" size="lg" fullWidth fase={fase} indo="Salvando…" feito="Guardada!">Guardar no caminho</PressButton>
      {foto && (
        <button type="button" className="cf-link" disabled={enviando || apagar.enviando}
          onClick={async () => { if (!tirando) return setTirando(true); if (await apagar.enviar(() => apagarMarco(foto.id), "Foto tirada")) pronto(); }}>
          {apagar.enviando ? "Tirando…" : tirando ? "Tirar mesmo? A foto some para os dois" : "Tirar esta foto"}
        </button>
      )}
    </form>
  );
}

/** A trilha do objetivo atual: uma foto a cada quarto. No fim, vira o álbum. */
export function Caminho({ objetivo, anteriores, par }: { objetivo: { nome: string; base: number; valor: number; guardado: number; fotos: Foto[]; cartas: Carta[] }; anteriores: Album[]; par: string | null }) {
  const { nome, base, valor, guardado, fotos, cartas } = objetivo;
  const [mexendo, setMexendo] = useState<Parte | null>(null);
  const [vendo, setVendo] = useState<{ base: number; inicio: number } | null>(null);
  const atual: Album = { base, objetivo: nome, fotos, cartas };
  const album = vendo && [atual, ...anteriores].find((a) => a.base === vendo.base);
  const telas = album ? telasDo(album) : [];
  return (
    <section className="ct-cartao cf-caminho" id="caminho">
      <h2 className="ct-h2">O caminho até lá</h2>
      <p>Uma foto a cada quarto da meta{par && ", e bilhetes que só abrem quando vocês chegam lá"}. No fim, vira o álbum de como vocês chegaram.</p>
      <ol className="cf-trilha">
        {PARTES.map((parte, i) => {
          const foto = fotos.find((f) => f.parte === parte) ?? null;
          const alvo = valorDo(parte, valor);
          const chegou = guardado >= alvo;
          // Quantos quartos já foram andados: o trecho entre duas pedras se divide entre a linha de cima e a de baixo.
          const andou = (guardado / valor) * 4;
          const cheio = (de: number) => ({ "--ate": `${Math.max(0, Math.min(1, (andou - de) * 2)) * 100}%` }) as CSSProperties;
          return (
            <li key={parte} className={`${chegou ? "is-chegou" : ""}${foto ? " tem-foto" : ""}`}>
              <span className="cf-trecho" aria-hidden><i style={cheio(i + 0.5)} /></span>
              {i < 3 && <span className="cf-trecho is-saida" aria-hidden><i style={cheio(i + 1)} /></span>}
              <span className="cf-pedra ct-num">{parte}%</span>
              {foto ? (
                <button type="button" className="cf-polaroide" onClick={() => setVendo({ base, inicio: telasDo(atual).findIndex((t) => t.id === foto.id) })} aria-label={`Ver a foto de ${NOMES[parte].toLowerCase()}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={endereco(foto)} alt="" loading="lazy" />
                </button>
              ) : chegou ? (
                <button type="button" className="cf-polaroide is-vaga" onClick={() => setMexendo(parte)}><Camera aria-hidden /><span>Colocar a foto</span></button>
              ) : (
                <span className="cf-polaroide is-longe" aria-hidden />
              )}
              <div className="cf-trilha-texto">
                <h3>{NOMES[parte]}</h3>
                {foto ? (
                  <>
                    {foto.frase && <p>“{foto.frase}”</p>}
                    <p className="ct-kpi-pe"><b className={`cf-quem p${foto.dono}`}>{foto.quem}</b>, {foto.quando}</p>
                    <button type="button" className="cf-link" onClick={() => setMexendo(parte)}>Mudar</button>
                  </>
                ) : (
                  <p className="ct-kpi-pe">{chegou ? `Vocês passaram de ${reais(alvo)}.` : `Faltam ${reais(alvo - guardado)}.`}</p>
                )}
                {par && <Bilhetes base={base} parte={parte} chegou={chegou} par={par} cartas={cartas.filter((c) => c.parte === parte)} />}
              </div>
            </li>
          );
        })}
      </ol>
      {telasDo(atual).length > 1 && <PressButton size="lg" onClick={() => setVendo({ base, inicio: 0 })}>Ver o álbum</PressButton>}
      {anteriores.length > 0 && (
        <div className="cf-anteriores">
          <h3 className="cf-subtitulo">Álbuns de metas anteriores</h3>
          {anteriores.map((a) => <button key={a.base} type="button" className="cf-link" onClick={() => setVendo({ base: a.base, inicio: 0 })}>{a.objetivo}, {[[a.fotos.length, "foto"], [telasDo(a).length - a.fotos.length, "bilhete"]].filter(([n]) => n).map(([n, t]) => `${n} ${t}${n === 1 ? "" : "s"}`).join(" e ")}</button>)}
        </div>
      )}
      <SettleModal open={mexendo !== null} onClose={() => setMexendo(null)} title={mexendo ? NOMES[mexendo] : ""}>
        {mexendo && <Formulario base={base} parte={mexendo} foto={fotos.find((f) => f.parte === mexendo) ?? null} pronto={() => setMexendo(null)} />}
      </SettleModal>
      <Historias aberta={telas.length > 0} fechar={() => setVendo(null)} rotulo={`Álbum de ${album?.objetivo ?? nome}`} telas={telas} inicio={vendo?.inicio} />
    </section>
  );
}
