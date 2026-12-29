"use client";

import { animate, motion, useReducedMotion } from "framer-motion";
import { Download, Play, Share2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LETRA, passarinho } from "@/lib/passarinho";
import { mostrarPorcento, nomeDoMes, reais } from "@/lib/regras";
import type { Retrospectiva as Dados } from "@/lib/retrospectiva";
import { Carinha } from "../Carinha";
import { PressButton } from "../easyui/PressButton";
import { Historias, type Tela } from "../Historias";
import { Tacinha } from "../trofeu/Tacinha";
import { desenharCartaz } from "./cartaz";

export type Ano = { dados: Dados; objetivo: { nome: string; parte: number; foto: string | null } | null };
type Props = { anos: Ano[]; nomes: [string, string]; temPar: boolean };

const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const LETRAS = "JFMAMJJASOND".split("");
const mesPorExtenso = (ano: string, i: number) => nomeDoMes(`${ano}-${String(i + 1).padStart(2, "0")}`).split(" ")[0].toLowerCase();
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Entra subindo, uma linha depois da outra. */
function Sobe({ quando = 0, className, children }: { quando?: number; className?: string; children: ReactNode }) {
  const calmo = useReducedMotion();
  return (
    <motion.div className={className} initial={calmo ? { opacity: 0 } : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
      transition={calmo ? { duration: 0.2 } : { type: "spring", duration: 0.7, bounce: 0.25, delay: 0.1 + quando * 0.18 }}>
      {children}
    </motion.div>
  );
}

/** O valor sobe de zero, e a largura não muda no caminho. */
function Conta({ ate }: { ate: number }) {
  const calmo = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (calmo) return;
    const a = animate(0, ate, { duration: 1.6, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { if (ref.current) ref.current.textContent = reais(Math.round(v)); } });
    return () => a.stop();
  }, [ate, calmo]);
  return <><span className="ct-oculto">{reais(ate)}</span><span ref={ref} aria-hidden>{reais(ate)}</span></>;
}

async function pintar(tela: HTMLCanvasElement, valor: number, dono: number) {
  const css = getComputedStyle(tela);
  await document.fonts.load(LETRA).catch(() => {});
  const c = tela.getContext("2d")!;
  c.setTransform(1, 0, 0, 1, 110, 116);
  c.clearRect(-110, -116, 220, 220);
  passarinho(c, valor, css.getPropertyValue(dono === 1 ? "--um" : "--dois").trim(), "#1f1c18");
}
function Chuva({ bolas }: { bolas: Dados["amostra"] }) {
  if (useReducedMotion()) return null;
  return (
    <div className="cf-retro-chuva" aria-hidden>
      {bolas.slice(0, 18).map(([valor, dono], i) => (
        <motion.canvas key={i} width={220} height={220} style={{ left: `${(i * 37) % 92}%` }} ref={(tela) => { if (tela) pintar(tela, valor, dono); }}
          initial={{ y: "-20vh", rotate: 0 }} animate={{ y: "115vh", rotate: (i % 2 ? 1 : -1) * 300 }}
          transition={{ duration: 2.6 + (i % 5) * 0.35, delay: (i * 0.17) % 2.4, ease: "easeIn", repeat: Infinity, repeatDelay: 0.4 }} />
      ))}
    </div>
  );
}

function Final({ dados, nomes }: { dados: Dados; nomes: [string, string] }) {
  const [comValores, setComValores] = useState(true);
  const [imagem, setImagem] = useState<{ blob: Blob; url: string; file: File } | null>(null);
  const [erro, setErro] = useState(false);
  const rosto = useRef<HTMLSpanElement>(null);
  const [n0, n1] = nomes;
  useEffect(() => {
    let vale = true, url = "";
    desenharCartaz(dados, [n0, n1], rosto.current!.innerHTML, comValores).then((blob) => {
      if (!vale) return;
      url = URL.createObjectURL(blob);
      setErro(false);
      setImagem({ blob, url, file: new File([blob], `junto-${dados.ano}.png`, { type: "image/png" }) });
    }, () => vale && setErro(true));
    return () => { vale = false; if (url) URL.revokeObjectURL(url); };
  }, [dados, n0, n1, comValores]);
  const partilha = imagem !== null && !!navigator.canShare?.({ files: [imagem.file] });
  return (
    <div className="cf-retro-final">
      <span ref={rosto} hidden><Carinha humor="feliz" /></span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {imagem && <motion.img src={imagem.url} alt={`Imagem com o resumo de ${dados.ano}`} draggable={false} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }} />}
      {erro && <p role="alert">Não consegui montar a imagem neste aparelho. Tire um print das telas anteriores.</p>}
      <div className="cf-retro-botoes">
        {partilha ? (
          // Quem fecha a janela de compartilhar sem escolher também cai no erro: não é problema.
          <PressButton size="lg" fullWidth onClick={() => navigator.share({ files: [imagem.file] }).catch(() => {})}><Share2 aria-hidden /> Postar ou salvar</PressButton>
        ) : imagem && (
          <a className="cf-retro-baixar" href={imagem.url} download={`junto-${dados.ano}.png`}><Download aria-hidden /> Salvar a imagem</a>
        )}
        <button type="button" className="cf-link" aria-pressed={!comValores} onClick={() => setComValores(!comValores)}>{comValores ? "Esconder os valores" : "Mostrar os valores"}</button>
      </div>
    </div>
  );
}

function telasDe({ dados: r, objetivo }: Ano, nomes: [string, string], temPar: boolean): Tela[] {
  const telas: Tela[] = [];
  const por = (id: string, cor: Tela["cor"], conteudo: ReactNode, parada = false) => telas.push({ id, cor, conteudo, parada });
  const cabe = (texto: string, maximo: number) => ({ fontSize: `min(${maximo}px, calc((100vw - 56px) / ${(texto.length * 0.62).toFixed(2)}))` });

  por("inicio", "cobre", (
    <div className="cf-retro cf-retro-inicio">
      <Sobe><p className="cf-retro-ano">{r.ano}</p></Sobe>
      <motion.div className="cf-retro-cara" initial={{ x: "-100vw", y: -160, rotate: -18 }} animate={{ x: 0, y: 0, rotate: 0 }} transition={{ type: "spring", duration: 1.3, bounce: 0.25, delay: 0.3 }}><Carinha humor="feliz" /></motion.div>
      <Sobe quando={5}><h2>{temPar ? `${nomes[0]} e ${nomes[1]}, olhem o que vocês fizeram` : "Olha o que você fez"}</h2></Sobe>
    </div>
  ));
  por("total", "noite", (
    <div className="cf-retro">
      <Chuva bolas={r.amostra} />
      <Sobe><h2>{temPar ? "Vocês guardaram" : "Você guardou"}</h2></Sobe>
      <p className="cf-retro-valor" style={cabe(reais(r.total), 92)}><Conta ate={r.total} /></p>
      <Sobe quando={5}><p>Foram {plural(r.bolinhas, "passarinho", "passarinhos")} em {plural(r.dias, "dia", "dias")}{r.ate ? ", e o ano ainda não acabou" : ""}.</p></Sobe>
    </div>
  ));
  if (temPar) por("divisao", "creme", (
    <div className="cf-retro">
      <Sobe><h2>{r.partes[0] === r.partes[1] ? "Exatamente meio a meio" : "Cada um com a sua parte"}</h2></Sobe>
      <div className="cf-retro-torres">
        {r.partes.map((v, i) => (
          <div key={i} className={`de${i + 1}`}>
            <b>{reais(v)}</b>
            <motion.i initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ type: "spring", duration: 1.1, bounce: 0.2, delay: 0.4 + i * 0.2 }} style={{ height: `${(v / Math.max(...r.partes)) * 100}%` }} />
            <span>{nomes[i]}</span>
          </div>
        ))}
      </div>
    </div>
  ));
  if (r.melhorMes !== null) {
    const topo = Math.max(...r.meses);
    por("mes", "cobre", (
      <div className="cf-retro">
        <Sobe><h2>O mês mais forte foi {mesPorExtenso(r.ano, r.melhorMes)}</h2></Sobe>
        <div className="cf-retro-meses" aria-hidden>
          {r.meses.map((v, i) => (
            <div key={i} className={i === r.melhorMes ? "is-melhor" : undefined}>
              <motion.i initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ type: "spring", duration: 0.8, bounce: 0.25, delay: 0.3 + i * 0.06 }} style={{ height: `${Math.max(1, (v / topo) * 100)}%` }} />
              <span>{LETRAS[i]}</span>
            </div>
          ))}
        </div>
        <Sobe quando={6}><p className="cf-retro-valor" style={cabe(reais(topo), 60)}>{reais(topo)}</p></Sobe>
      </div>
    ));
  }
  por("dia", "noite", (
    <div className="cf-retro">
      <Sobe><h2>O melhor dia de todos</h2></Sobe>
      <motion.div className="cf-retro-folha" initial={{ rotateX: -95, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} transition={{ type: "spring", duration: 1, bounce: 0.4, delay: 0.35 }}>
        <span>{mesPorExtenso(r.ano, Number(r.melhorDia.dia.slice(5, 7)) - 1)}</span>
        <b>{Number(r.melhorDia.dia.slice(8))}</b>
      </motion.div>
      <Sobe quando={4}><p>{reais(r.melhorDia.valor)} num dia só.{r.diaFavorito !== null && ` O dia da semana em que mais nasceu passarinho foi ${SEMANA[r.diaFavorito]}.`}</p></Sobe>
    </div>
  ));
  if (temPar && r.duelo) {
    const [a, b] = r.duelo.vitorias;
    por("duelo", "creme", (
      <div className="cf-retro">
        <Sobe><h2>{a === b ? "No duelo dos meses, empate" : `${nomes[a > b ? 0 : 1]} levou o duelo dos meses`}</h2></Sobe>
        <div className="cf-retro-duelo">
          {[a, b].map((v, i) => <Sobe key={i} quando={2 + i * 2} className={`de${i + 1}`}><b>{v}</b><span>{nomes[i]}</span></Sobe>)}
        </div>
        <Sobe quando={6}><p>{plural(a + b, "mês decidido", "meses decididos")}{r.duelo.empates ? ` e ${plural(r.duelo.empates, "empate", "empates")}` : ""}.</p></Sobe>
      </div>
    ));
  }
  if (temPar && r.provocou) {
    const [a, b] = r.provocou, mais = a >= b ? 0 : 1;
    por("provocou", "cobre", (
      <div className="cf-retro">
        <Sobe className="cf-retro-balao"><p>{a === b ? "Um não deixou o outro quieto" : `${nomes[mais]} não deu sossego`}</p></Sobe>
        <motion.div className="cf-retro-cara" animate={{ rotate: [0, -7, 7, -5, 5, 0] }} transition={{ duration: 0.8, delay: 0.7, repeat: 2, repeatDelay: 0.8 }}><Carinha humor="piscando" /></motion.div>
        <Sobe quando={4}><p>{a === b ? `Foram ${plural(a, "provocação", "provocações")} de cada um.` : `Foram ${plural(r.provocou[mais], "provocação", "provocações")}. ${nomes[1 - mais]} ${r.provocou[1 - mais] ? `mandou ${r.provocou[1 - mais]}` : "nem respondeu"}.`}</p></Sobe>
      </div>
    ));
  }
  const conta = r.tacas[0].length + r.tacas[1].length;
  if (conta) por("trofeus", "noite", (
    <div className="cf-retro">
      <Sobe><h2>{plural(conta, "troféu na estante", "troféus na estante")}</h2></Sobe>
      {r.tacas.map((l, i) => l.length > 0 && (
        <div key={i} className="cf-retro-tacas">
          <Sobe quando={1 + i * 2}><p>{nomes[i]}, {l.length}</p></Sobe>
          <div>{l.slice(0, 4).map((t, k) => (
            <motion.span key={t.chave} initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", duration: 0.7, bounce: 0.5, delay: 0.5 + i * 0.4 + k * 0.12 }}>
              <Tacinha trofeu={{ ...t, ganhou: true }} /><em>{t.nome}</em>
            </motion.span>
          ))}</div>
        </div>
      ))}
    </div>
  ));
  if (objetivo) por("objetivo", "noite", (
    <div className={`cf-retro cf-retro-rumo${objetivo.foto ? " tem-foto" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {objetivo.foto && <motion.img src={objetivo.foto} alt="" draggable={false} initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 7, ease: "linear" }} />}
      <Sobe quando={1}><p className="cf-retro-valor" style={{ fontSize: "min(150px, 34vw)" }}>{mostrarPorcento(objetivo.parte)}</p></Sobe>
      <Sobe quando={2}><h2>{objetivo.parte >= 100 ? `${objetivo.nome}: conseguiram!` : `do caminho até ${objetivo.nome}`}</h2></Sobe>
    </div>
  ));
  por("final", "creme", <Final dados={r} nomes={nomes} />, true);
  return telas;
}

/** Na tela inicial, no fim do ano, é um convite; no ranking, a lista de todos os anos. */
export function Retrospectiva({ anos, nomes, temPar, convite = false }: Props & { convite?: boolean }) {
  const [vendo, setVendo] = useState<string | null>(null);
  const escolhido = anos.find((a) => a.dados.ano === vendo);
  if (!anos.length) return null;
  const ano = anos[0].dados.ano;
  return (
    <>
      {convite ? (
        <button type="button" className="cf-convite" onClick={() => setVendo(ano)}>
          <span className="cf-convite-ano" aria-hidden>{ano}</span>
          <span><b>A retrospectiva de vocês</b>{anos[0].dados.ate ? "Como foi o ano até aqui" : "Como foi o ano, tela por tela"}</span>
          <Play aria-hidden />
        </button>
      ) : (
        <section className="ct-cartao cf-pilha">
          <h2 className="ct-h2">Retrospectivas</h2>
          <p>O ano de vocês, tela por tela, com uma imagem no fim para postar ou guardar.</p>
          <div className="cf-retro-anos">{anos.map(({ dados }) => <PressButton key={dados.ano} size="lg" variant="secondary" onClick={() => setVendo(dados.ano)}>Ver {dados.ano}</PressButton>)}</div>
        </section>
      )}
      <Historias aberta={!!escolhido} fechar={() => setVendo(null)} rotulo={`Retrospectiva de ${vendo ?? ano}`} telas={escolhido ? telasDe(escolhido, nomes, temPar) : []} />
    </>
  );
}
