"use client";

import { motion, useReducedMotion } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Driver } from "driver.js";
import "driver.js/dist/driver.css";
import { sair, terminarPasseio } from "@/app/acoes";
import { falaDoTreino, jaFeito, podePular, roteiro, type Passo, type Situacao } from "@/lib/roteiro";
import { Carinha } from "./Carinha";
import { AccessibleDialog } from "./easyui/AccessibleDialog";
import { PressButton } from "./easyui/PressButton";

const ONDE = "cf-passeio"; // em que passo parou, para recarregar a página sem recomeçar
const ESPERA = 6000; // quanto espera o alvo aparecer antes de seguir sem ele
const TREINO = [5, 10, 20, 50], ALVO = 35;

const lembrar = (chave: string | null) => {
  try { if (chave) sessionStorage.setItem(ONDE, chave); else sessionStorage.removeItem(ONDE); } catch { /* sem armazenamento, recomeça */ }
};
const lembrado = () => { try { return sessionStorage.getItem(ONDE); } catch { return null; } };

const numero = (seletor: string) => Number(document.querySelector<HTMLInputElement>(seletor)?.value.replace(/\D/g, "") ?? 0);
/** Confere o campo do passo antes de seguir. */
function problema(campo: Passo["campo"]): string | null {
  if (campo === "nome" && !document.querySelector<HTMLInputElement>("#obj-nome")?.value.trim()) return "Dê um nome à meta para continuar.";
  if (campo === "valor" && numero("#obj-valor") < 100) return "Coloque um valor de pelo menos R$ 100.";
  if (campo === "cartela" && !numero("#meta")) return "Escolha um valor para a sua cartela.";
  return null;
}

/** Espera o alvo existir e parar de se mexer: as telas entram deslizando. */
async function achar(seletor: string, vivo: () => boolean): Promise<Element | null> {
  let antes = "";
  for (const fim = performance.now() + ESPERA; vivo() && performance.now() < fim; ) {
    const el = document.querySelector(seletor);
    const r = el?.getBoundingClientRect();
    const agora = r && r.width > 0 ? `${r.left} ${r.width}` : "";
    if (agora && agora === antes) return el;
    antes = agora;
    await new Promise((f) => setTimeout(f, 90));
  }
  return null;
}

const CAMPOS = { nome: "#obj-nome", valor: "#obj-valor", cartela: "#meta" };
const BASE = { allowClose: false, allowKeyboardControl: false, scrollIntoView: false, overlayColor: "#14110d", overlayOpacity: 0.72, stagePadding: 8, stageRadius: 22, popoverOffset: 14, popoverClass: "cf-balao", focus: "none" } as const;

/** O teclado do celular cobre a página sem avisar: aqui se mede o pedaço que continua visível.
 * Marca `data-digitando` no <html> e devolve um número que muda quando a tela para de se ajustar. */
function useTeclado(ligado: boolean): number {
  const [assentou, setAssentou] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!ligado || !vv || !matchMedia("(pointer: coarse)").matches) return;
    const raiz = document.documentElement;
    let largura = innerWidth, cheia = innerHeight;
    let espera: ReturnType<typeof setTimeout> | undefined;
    const medir = () => {
      if (innerWidth !== largura) { largura = innerWidth; cheia = 0; } // girou o celular
      const altura = vv.height * vv.scale; // o zoom também encolhe, e não é teclado
      cheia = Math.max(cheia, innerHeight, altura);
      const digita = document.activeElement?.matches("input:not([type=range], [type=checkbox])") ?? false;
      if (digita && cheia - altura > 140) raiz.dataset.digitando = "sim";
      else delete raiz.dataset.digitando;
      raiz.style.setProperty("--vis-topo", `${vv.offsetTop}px`);
      raiz.style.setProperty("--vis-altura", `${vv.height}px`);
    };
    const mudou = () => { medir(); clearTimeout(espera); espera = setTimeout(() => setAssentou((n) => n + 1), 140); };
    medir();
    vv.addEventListener("resize", mudou);
    vv.addEventListener("scroll", medir);
    document.addEventListener("focusin", mudou);
    return () => {
      clearTimeout(espera);
      vv.removeEventListener("resize", mudou);
      vv.removeEventListener("scroll", medir);
      document.removeEventListener("focusin", mudou);
      delete raiz.dataset.digitando;
      raiz.style.removeProperty("--vis-topo");
      raiz.style.removeProperty("--vis-altura");
    };
  }, [ligado]);
  return assentou;
}
const digitando = () => "digitando" in document.documentElement.dataset;

/** Deixa o destaque e o balão inteiros na tela, longe do menu de baixo, e diz de que lado o balão cabe. */
function enquadrar(el: Element, balaoEmCima: boolean): "top" | "bottom" {
  const BALAO = 290;
  let r = el.getBoundingClientRect();
  if (digitando()) {
    const { offsetTop, height } = window.visualViewport!;
    const tira = document.querySelector(".cf-balao")?.getBoundingClientRect().height ?? 90;
    scrollBy({ top: r.top - offsetTop - Math.max(12, (height - tira - 8 - r.height) / 2), behavior: "instant" });
    return "bottom";
  }
  const sobra = innerHeight - r.height - BALAO;
  const topo = sobra < 24 ? 14 : sobra / 2 + (balaoEmCima ? BALAO : 0);
  scrollTo({ top: Math.max(0, scrollY + r.top - topo), behavior: "instant" });
  // No fim da página não dá para rolar o quanto queria: vale o espaço que sobrou.
  r = el.getBoundingClientRect();
  const cabeEmCima = r.top >= BALAO, cabeEmbaixo = innerHeight - r.bottom >= BALAO;
  return cabeEmCima && (balaoEmCima || !cabeEmbaixo) ? "top" : "bottom";
}

function Treino({ resolvido, acertou }: { resolvido: boolean; acertou: () => void }) {
  const [marcadas, setMarcadas] = useState<number[]>([]);
  const soma = marcadas.reduce((a, v) => a + v, 0);
  return (
    <div className="cf-treino">
      <div className="cf-treino-bolas" role="group" aria-label="Bolinhas do treino">
        {TREINO.map((v) => (
          <button key={v} type="button" className={`cf-bola${marcadas.includes(v) ? " cheia" : ""}`} aria-pressed={marcadas.includes(v)} aria-label={`${v} reais`} onClick={() => {
            const novas = marcadas.includes(v) ? marcadas.filter((x) => x !== v) : [...marcadas, v];
            setMarcadas(novas);
            navigator.vibrate?.(12);
            if (novas.reduce((a, x) => a + x, 0) === ALVO) acertou();
          }}>{v}</button>
        ))}
      </div>
      <span className="cf-barra" aria-hidden><i style={{ width: `${Math.min(1, soma / ALVO) * 100}%` }} /></span>
      <p className={resolvido && soma === ALVO ? "cf-treino-fala is-certo" : "cf-treino-fala"} role="status">{falaDoTreino(soma, ALVO)}</p>
    </div>
  );
}

/** Boas-vindas e despedida, com o mascote em tela cheia. */
function Cena({ rotulo, humor, falas, nota, children, bolinhas }: { rotulo: string; humor: "feliz" | "piscando"; falas: string[]; nota: string; children: React.ReactNode; bolinhas?: boolean }) {
  const calmo = useReducedMotion();
  const [fala, setFala] = useState(0);
  useEffect(() => {
    if (fala >= falas.length - 1) return;
    const t = setTimeout(() => setFala(fala + 1), 2100);
    return () => clearTimeout(t);
  }, [fala, falas.length]);
  return (
    <AccessibleDialog open onOpenChange={() => {}} closeOnOutsidePress={false} label={rotulo} className="cf-surpresa cf-passeio-cena" backdropClassName="cf-passeio-fundo">
      <div className="cf-surpresa-fala">
        <motion.div key={fala} className="is-aberta" aria-hidden initial={calmo ? { opacity: 0 } : { opacity: 0, scale: 0.6, y: 22 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={calmo ? { duration: 0.2 } : { type: "spring", duration: 0.55, bounce: 0.4, delay: fala ? 0 : 0.7 }}>{falas[fala]}</motion.div>
        <p className="ct-oculto">{falas.join(" ")}</p>
      </div>
      <motion.div className="cf-surpresa-cara" aria-hidden initial={calmo ? { opacity: 0 } : { x: "-110vw", rotate: -360 }} animate={{ opacity: 1, x: 0, rotate: 0 }} transition={calmo ? { duration: 0.2 } : { type: "spring", duration: 1.1, bounce: 0.2 }}>
        <motion.span key={fala} animate={calmo ? {} : { y: [0, -34, 0, -12, 0] }} transition={{ duration: 0.9, delay: fala ? 0 : 1 }}><Carinha humor={fala ? humor : "feliz"} /></motion.span>
        {bolinhas && !calmo && [5, 100, 20, 50, 10, 100, 5, 20, 50, 10].map((v, i) => (
          <motion.i key={i} className="cf-bola cheia cf-voa" initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }} animate={{ x: (i - 4.5) * 30, y: [0, -170 - ((i * 53) % 80), 120], scale: 1, rotate: (i % 2 ? 1 : -1) * 160, opacity: [1, 1, 0] }} transition={{ duration: 1.5, delay: 0.9 + i * 0.03, times: [0, 0.4, 1] }}>{v}</motion.i>
        ))}
      </motion.div>
      <p className="cf-surpresa-nota">{nota}</p>
      {children}
    </AccessibleDialog>
  );
}

/** O primeiro acesso: boas-vindas, a meta do casal feita passo a passo e uma volta por todas as telas.
 * O Driver.js escurece o resto e posiciona o balão. O que está escrito nele é desenhado aqui, e não como HTML, porque leva nomes que as pessoas digitam. */
export function Passeio({ situacao }: { situacao: Situacao }) {
  const [passos] = useState(() => roteiro(situacao));
  const [onde, setOnde] = useState<string | null>(null); // "oi", a chave de um passo ou "fim"
  const [erro, setErro] = useState<string | null>(null);
  const [treinou, setTreinou] = useState(false);
  const [acabou, setAcabou] = useState(false);
  const [visto, setVisto] = useState<string | null>(null); // o passo que já está no lugar
  const [caixa, setCaixa] = useState<HTMLDivElement | null>(null);
  const guia = useRef<Driver | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const caminho = usePathname();
  const router = useRouter();
  const calmo = useReducedMotion() ?? false;

  const assentou = useTeclado(onde !== null && !acabou);

  const i = passos.findIndex((p) => p.chave === onde);
  const passo = i < 0 ? null : passos[i];

  const ir = useCallback((chave: string) => { setErro(null); lembrar(chave); setOnde(chave); }, []);
  /** O próximo passo que ainda faz sentido, para a frente ou para trás. */
  const vizinho = useCallback((de: number, lado: 1 | -1) => {
    for (let n = de + lado; n >= 0 && n < passos.length; n += lado) if (!jaFeito(passos[n].chave, situacao)) return passos[n].chave;
    return null;
  }, [passos, situacao]);
  const seguir = useCallback((de: number) => ir(vizinho(de, 1) ?? "fim"), [ir, vizinho]);

  useEffect(() => {
    const div = document.createElement("div");
    setCaixa(div);
    const antes = lembrado();
    setOnde(antes === "fim" || passos.some((p) => p.chave === antes) ? antes : "oi");
    // Enquanto o passeio está aberto, mascote, surpresas e troféus esperam (ver ocupado.ts).
    document.documentElement.dataset.passeio = "sim";
    return () => { delete document.documentElement.dataset.passeio; guia.current?.destroy(); guia.current = null; };
  }, [passos]);

  // A pessoa fez o que o passo pedia, ou o par fez antes dela.
  useEffect(() => { if (passo && jaFeito(passo.chave, situacao)) seguir(i); }, [passo, situacao, i, seguir]);

  useEffect(() => {
    if (!passo) { guia.current?.destroy(); guia.current = null; return; }
    if (caminho !== passo.tela) { router.push(passo.tela); return; }
    let vivo = true;
    (async () => {
      const [{ driver }, alvo] = await Promise.all([import("driver.js"), passo.alvo ? achar(passo.alvo, () => vivo) : null]);
      if (!vivo || !caixa) return;
      if (passo.alvo && !alvo) return seguir(i); // a parte não existe para esta pessoa
      const lado = alvo ? enquadrar(alvo, Boolean(passo.campo) || passo.botao === null) : "bottom";
      setVisto(passo.chave);
      const base = { ...BASE, animate: !calmo };
      guia.current ??= driver(base);
      guia.current.setConfig(passo.justo && alvo ? { ...base, stagePadding: 0, stageRadius: parseFloat(getComputedStyle(alvo).borderTopLeftRadius) || 0 } : base);
      guia.current.highlight({
        element: alvo ?? undefined,
        disableActiveInteraction: !passo.mexe,
        onElementMissing: "stay",
        popover: {
          description: " ", showButtons: [], side: lado, align: "center",
          onPopoverRender: (p) => {
            p.description.replaceChildren(caixa);
            p.wrapper.setAttribute("aria-label", passo.titulo);
            // Com o teclado aberto, o próximo campo já recebe o toque: fechar e abrir de novo faria a tela pular.
            const campo = digitando() && passo.campo ? document.querySelector<HTMLInputElement>(CAMPOS[passo.campo]) : null;
            if (campo) { if (document.activeElement !== campo) campo.focus({ preventScroll: true }); }
            else setTimeout(() => { if (!document.activeElement?.matches("input")) titulo.current?.focus({ preventScroll: true }); }, 60);
          },
        },
      });
    })();
    return () => { vivo = false; };
    // `seguir` muda a cada atualização da tela; só o passo e a tela redesenham o destaque.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passo, caminho, caixa, calmo, router]);

  // O teclado abriu ou fechou: traz o campo de volta para a parte visível.
  useEffect(() => {
    if (!assentou || !passo?.alvo || visto !== passo.chave) return;
    const alvo = document.querySelector(passo.alvo);
    if (!alvo) return;
    enquadrar(alvo, Boolean(passo.campo) || passo.botao === null);
    guia.current?.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assentou]);

  // O balão muda de tamanho com o texto, e o destaque com o que a pessoa mexe.
  useEffect(() => {
    if (!caixa || !passo) return;
    const o = new ResizeObserver(() => guia.current?.refresh());
    o.observe(caixa);
    const alvo = passo.alvo && document.querySelector(passo.alvo);
    if (alvo) o.observe(alvo);
    return () => o.disconnect();
  }, [caixa, passo, caminho]);

  const avancar = useCallback(() => {
    if (!passo) return;
    const p = problema(passo.campo);
    if (p) return setErro(p);
    const proximo = passos.find((x) => x.chave === vizinho(i, 1));
    if (!(digitando() && proximo?.campo)) (document.activeElement as HTMLElement | null)?.blur();
    seguir(i);
  }, [passo, passos, i, seguir, vizinho]);

  // Enter num campo leva ao próximo passo, em vez de enviar o formulário pela metade.
  useEffect(() => {
    if (!passo?.campo) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || !(e.target instanceof HTMLInputElement)) return;
      e.preventDefault();
      e.stopPropagation();
      avancar();
    };
    document.addEventListener("keydown", tecla, true);
    return () => document.removeEventListener("keydown", tecla, true);
  }, [passo, avancar]);

  function encerrar(para?: string) {
    setAcabou(true);
    setOnde(null);
    lembrar(null);
    // Se não salvar, ele abre de novo na próxima visita, e dá para pular.
    terminarPasseio().catch(() => {});
    if (para) router.push(para);
  }

  if (acabou || onde === null || !caixa) return null;
  const { eu, par } = situacao;
  if (onde === "oi")
    return (
      <Cena rotulo="Boas-vindas" humor="piscando"
        falas={[`Que bom te ver aqui, ${eu}!`, par ? `E que bom ver ${par} também!` : situacao.convidou ? "O convite do seu par já está a caminho!" : "Só falta chamar o seu par!"]}
        nota={situacao.objetivo ? "Aqui vocês guardam dinheiro juntos e disputam quem chega mais longe. Vou te mostrar como funciona." : "Aqui vocês guardam dinheiro juntos e disputam quem chega mais longe. Vamos começar pela meta de vocês?"}>
        <PressButton size="lg" fullWidth onClick={() => seguir(-1)}>{situacao.objetivo ? "Me mostra" : "Vamos lá"}</PressButton>
        {podePular(situacao) ? <button type="button" className="cf-link" onClick={() => encerrar()}>Pular o passeio</button> : <form action={sair}><button type="submit" className="cf-link">Sair da conta</button></form>}
      </Cena>
    );
  if (onde === "fim")
    return (
      <Cena rotulo="Fim do passeio" humor="feliz" bolinhas falas={[`Pronto, ${eu}!`, "Agora é com vocês!"]}
        nota="Guarde qualquer valor hoje, nem que seja R$ 5, e marque a primeira bolinha. Para rever o passeio, toque no ? em Metas.">
        <PressButton size="lg" fullWidth onClick={() => encerrar("/#cartela")}>Ir para a minha cartela</PressButton>
        {!par && !situacao.convidou && <PressButton size="lg" fullWidth variant="secondary" onClick={() => encerrar("/nos-dois#convite")}>Chamar o meu par</PressButton>}
      </Cena>
    );
  if (!passo || visto !== passo.chave) return null;
  const volta = vizinho(i, -1);
  const travado = passo.treino && !treinou;
  return createPortal(
    <div className="cf-balao-corpo" key={passo.chave}>
      <span className="cf-balao-cara" aria-hidden><Carinha humor={passo.treino && treinou ? "feliz" : passo.humor ?? "pedindo"} /></span>
      <h2 ref={titulo} tabIndex={-1}>{passo.titulo}</h2>
      <p>{passo.texto}</p>
      {passo.treino && <Treino resolvido={treinou} acertou={() => setTreinou(true)} />}
      {erro && <p className="cf-erro" role="alert">{erro}</p>}
      <div className="cf-balao-pe">
        {volta && <button type="button" className="cf-link" onClick={() => ir(volta)}>Voltar</button>}
        {passo.botao !== null && <PressButton size="md" className="cf-balao-seguir" disabled={travado} onMouseDown={(e) => e.preventDefault() /* o campo não perde o teclado */} onClick={avancar}>{passo.botao ?? "Continuar"}</PressButton>}
      </div>
      <div className="cf-balao-fim">
        <span className="cf-barra" role="progressbar" aria-label="Quanto do passeio você já viu" aria-valuemin={0} aria-valuemax={passos.length} aria-valuenow={i + 1}><i style={{ width: `${((i + 1) / passos.length) * 100}%` }} /></span>
        {podePular(situacao) && <button type="button" className="cf-link" onClick={() => encerrar()}>Pular</button>}
      </div>
    </div>,
    caixa,
  );
}
