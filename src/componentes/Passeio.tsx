"use client";

import { motion, useReducedMotion } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { sair, terminarPasseio } from "@/app/acoes";
import { falaDaCartela, falaDoTreino, jaFeito, podePular, retomar, roteiro, type Passo, type Situacao } from "@/lib/roteiro";
import { Carinha } from "./Carinha";
import { usePiscadas } from "./piscadas";
import { abrirParte } from "./partes";
import { naTela, useLugar } from "./useLugar";
import { useReais } from "./useReais";
import { AccessibleDialog } from "./easyui/AccessibleDialog";
import { PressButton } from "./easyui/PressButton";

const ONDE = "cf-passeio"; // em que passo parou, para recarregar a página sem recomeçar
const ESPERA = 6000; // quanto espera o alvo aparecer antes de seguir sem ele
const TREINO = [5, 10, 20, 50], ALVO = 35;

const lembrar = (chave: string | null) => {
  try { if (chave) sessionStorage.setItem(ONDE, chave); else sessionStorage.removeItem(ONDE); } catch { /* sem armazenamento, recomeça */ }
};
const lembrado = () => { try { return sessionStorage.getItem(ONDE); } catch { return null; } };

/** O campo da página que cada passo preenche. */
const CAMPOS = { nome: "#obj-nome", valor: "#obj-valor" };
const daPagina = (campo: NonNullable<Passo["campo"]>) => document.querySelector<HTMLInputElement>(CAMPOS[campo]);
const numero = (campo: NonNullable<Passo["campo"]>) => Number(daPagina(campo)?.value.replace(/\D/g, "") ?? 0);
/** Confere o campo do passo antes de seguir. */
function problema(campo: Passo["campo"]): string | null {
  if (campo === "nome" && !daPagina("nome")?.value.trim()) return "Dê um nome à meta para continuar.";
  if (campo === "valor" && numero("valor") < 100) return "Coloque um valor de pelo menos R$ 100.";
  return null;
}

/** Espera o alvo existir e parar de se mexer: as telas entram deslizando. */
async function achar(seletor: string, vivo: () => boolean): Promise<Element | null> {
  let antes = "";
  for (const fim = performance.now() + ESPERA; vivo() && performance.now() < fim; ) {
    const el = naTela(seletor);
    if (!el) abrirParte(document.querySelector(seletor), true); // no computador, a parte pode estar fechada
    const r = el?.getBoundingClientRect();
    const agora = r && r.width > 0 ? `${r.left} ${r.width}` : "";
    if (agora && agora === antes) return el;
    antes = agora;
    await new Promise((f) => setTimeout(f, 90));
  }
  return null;
}

/** O campo do passo, dentro do cartão. Tudo o que se digita aqui vai para o campo da página, que é quem salva.
 * É sempre o mesmo elemento: de um passo para o outro, o teclado continua aberto. */
function Campo({ qual, erro, mexeu }: { qual: NonNullable<Passo["campo"]>; erro: boolean; mexeu: () => void }) {
  const [nome, setNome] = useState("");
  const { valor, setValor, texto, campo, digitar } = useReais(null);
  const [lido, setLido] = useState<string | null>(null); // só copia para a página depois de ler o que já estava lá
  const escrito = qual === "nome" ? nome : texto;
  useLayoutEffect(() => {
    if (qual === "nome") setNome(daPagina("nome")?.value ?? "");
    else setValor(numero(qual) || null);
    setLido(qual);
    // No celular, quem abre o teclado é o toque da pessoa.
    if (!matchMedia("(pointer: coarse)").matches) campo.current?.focus({ preventScroll: true });
  }, [qual, campo, setValor]);
  useEffect(() => {
    const el = daPagina(qual);
    if (lido !== qual || !el || el.value === escrito) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, escrito);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, [lido, qual, escrito, valor]);
  return (
    <div className="cf-entrada">
      {qual !== "nome" && <span aria-hidden>R$</span>}
      <input ref={campo} id="passeio-campo" aria-labelledby="passeio-titulo" aria-describedby="passeio-texto" aria-invalid={erro || undefined} autoComplete="off" autoCapitalize="sentences" enterKeyHint="next"
        inputMode={qual === "nome" ? "text" : "numeric"} maxLength={qual === "nome" ? 40 : undefined} placeholder={qual === "nome" ? "Viagem para a praia" : "8.000"}
        value={escrito} onChange={(e) => { mexeu(); if (qual === "nome") setNome(e.target.value); else digitar(e); }} />
    </div>
  );
}

/** Espera o teclado do celular terminar de fechar: até lá, as medidas da tela não valem. */
async function semTeclado() {
  const vv = window.visualViewport;
  if (!vv || !matchMedia("(pointer: coarse)").matches || vv.scale > 1.05) return;
  const cheia = document.documentElement.clientHeight;
  for (const fim = performance.now() + 900; cheia - vv.height > 140 && performance.now() < fim; ) await new Promise((f) => setTimeout(f, 60));
}

function Treino({ resolvido, acertou }: { resolvido: boolean; acertou: () => void }) {
  const [marcadas, setMarcadas] = useState<number[]>([]);
  const soma = marcadas.reduce((a, v) => a + v, 0);
  const ninho = useRef<HTMLDivElement>(null);
  usePiscadas(ninho);
  return (
    <div className="cf-treino">
      <div ref={ninho} className="cf-treino-bolas" role="group" aria-label="Bolinhas do treino">
        {TREINO.map((v) => (
          <button key={v} type="button" data-v={v} className={`cf-bola cf-ovo${marcadas.includes(v) ? " cheia" : ""}`} aria-pressed={marcadas.includes(v)} aria-label={`${v} reais`} onClick={() => {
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
      <motion.div className="cf-surpresa-cara" aria-hidden initial={calmo ? { opacity: 0 } : { x: "-110vw", y: -160, rotate: -18 }} animate={{ opacity: 1, x: 0, y: 0, rotate: 0 }} transition={calmo ? { duration: 0.2 } : { type: "spring", duration: 1.1, bounce: 0.2 }}>
        <motion.span key={fala} animate={calmo ? {} : { y: [0, -34, 0, -12, 0] }} transition={{ duration: 0.9, delay: fala ? 0 : 1 }}><Carinha humor={fala ? humor : "feliz"} /></motion.span>
        {bolinhas && !calmo && [5, 100, 20, 50, 10, 100, 5, 20, 50, 10].map((v, i) => (
          <motion.i key={i} data-v={v} className="cf-bola cf-ovo cheia cf-voa" initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }} animate={{ x: (i - 4.5) * 30, y: [0, -170 - ((i * 53) % 80), 120], scale: 1, rotate: (i % 2 ? 1 : -1) * 160, opacity: [1, 1, 0] }} transition={{ duration: 1.5, delay: 0.9 + i * 0.03, times: [0, 0.4, 1] }}>{v}</motion.i>
        ))}
      </motion.div>
      <p className="cf-surpresa-nota">{nota}</p>
      {children}
    </AccessibleDialog>
  );
}

/** O primeiro acesso: boas-vindas, a meta do casal feita passo a passo e uma volta por todas as telas.
 * Quem decide o lugar da luz e do balão, a cada quadro, é o useLugar. */
export function Passeio({ situacao }: { situacao: Situacao }) {
  const [passos] = useState(() => roteiro(situacao));
  const [onde, setOnde] = useState<string | null>(null); // "oi", a chave de um passo ou "fim"
  const [erro, setErro] = useState<string | null>(null);
  const [treinou, setTreinou] = useState(false);
  const [acabou, setAcabou] = useState(false);
  const [visto, setVisto] = useState<string | null>(null); // o passo que já está no lugar
  const luz = useRef<HTMLDivElement>(null);
  const balao = useRef<HTMLDivElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const caminho = usePathname();
  const router = useRouter();

  const i = passos.findIndex((p) => p.chave === onde);
  const passo = i < 0 ? null : passos[i];
  // Entre dois passos de digitar, o cartão não sai da tela: se saísse, o teclado fecharia.
  const pronto = passo !== null && (visto === passo.chave || Boolean(passo.campo && passos.find((p) => p.chave === visto)?.campo));
  useLugar(luz, balao, pronto && !passo.campo ? passo : null);

  const ir = useCallback((chave: string) => { setErro(null); lembrar(chave); setOnde(chave); }, []);
  /** O próximo passo que ainda faz sentido, para a frente ou para trás. */
  const vizinho = useCallback((de: number, lado: 1 | -1) => {
    for (let n = de + lado; n >= 0 && n < passos.length; n += lado) if (!jaFeito(passos[n].chave, situacao)) return passos[n].chave;
    return null;
  }, [passos, situacao]);
  const seguir = useCallback((de: number) => ir(vizinho(de, 1) ?? "fim"), [ir, vizinho]);

  useEffect(() => {
    setOnde(retomar(lembrado(), passos));
    // Enquanto o passeio está aberto, mascote, surpresas e troféus esperam (ver ocupado.ts).
    document.documentElement.dataset.passeio = "sim";
    return () => { delete document.documentElement.dataset.passeio; };
  }, [passos]);

  // A pessoa fez o que o passo pedia, ou o par fez antes dela.
  useEffect(() => { if (passo && jaFeito(passo.chave, situacao)) seguir(i); }, [passo, situacao, i, seguir]);

  useEffect(() => {
    if (!passo) return;
    if (caminho !== passo.tela) { router.push(passo.tela); return; }
    let vivo = true;
    (async () => {
      const seletor = passo.campo ? CAMPOS[passo.campo] : passo.alvo;
      if (!passo.campo) await semTeclado();
      const alvo = seletor ? await achar(seletor, () => vivo) : null;
      if (!vivo) return;
      if (seletor && !alvo) return seguir(i); // a parte não existe para esta pessoa
      setVisto(passo.chave);
      if (passo.campo) document.documentElement.dataset.passeio = "preso";
      setTimeout(() => { if (vivo && !document.activeElement?.matches(".cf-balao input")) titulo.current?.focus({ preventScroll: true }); }, 60);
    })();
    return () => { vivo = false; };
    // `seguir` muda a cada atualização da tela; só o passo e a tela movem o guia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passo, caminho, router]);

  // Tab anda só pelo balão e, quando se pode mexer, pelo destaque.
  useEffect(() => {
    if (!passo) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const lista = [...document.querySelectorAll<HTMLElement>(":is(.cf-balao, [data-alvo]) :is(button, input, select, textarea, a[href]), [data-alvo]:is(button, input)")].filter((x) => !x.matches(":disabled, [tabindex='-1']") && x.checkVisibility());
      if (!lista.length) return;
      e.preventDefault();
      const n = lista.indexOf(document.activeElement as HTMLElement);
      lista[e.shiftKey ? (n <= 0 ? lista.length : n) - 1 : (n + 1) % lista.length].focus({ preventScroll: true });
    };
    document.addEventListener("keydown", tecla, true);
    return () => document.removeEventListener("keydown", tecla, true);
  }, [passo]);

  const avancar = useCallback(() => {
    if (!passo) return;
    const p = problema(passo.campo);
    if (p) return setErro(p);
    const proximo = passos.find((x) => x.chave === vizinho(i, 1));
    if (!proximo?.campo) (document.activeElement as HTMLElement | null)?.blur();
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

  if (acabou || onde === null) return null;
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
        nota="Guarde qualquer valor hoje, nem que seja R$ 5, e marque a primeira bolinha. Para rever o passeio, toque no ? em Metas ou, no computador, abra o menu do seu nome.">
        <PressButton size="lg" fullWidth onClick={() => encerrar("/#cartela")}>Ir para a minha cartela</PressButton>
        {!par && !situacao.convidou && <PressButton size="lg" fullWidth variant="secondary" onClick={() => encerrar("/nos-dois#convite")}>Chamar o meu par</PressButton>}
      </Cena>
    );
  if (!passo) return null;
  const volta = vizinho(i, -1);
  const travado = passo.treino && !treinou;
  return createPortal(
    <div className="cf-guia">
      <div className="cf-luz" ref={luz} aria-hidden />
      {pronto && <div className={passo.campo ? "cf-balao cf-ficha" : "cf-balao"} ref={balao} key={passo.campo ? "ficha" : passo.chave} role="dialog" aria-label={passo.titulo}><div className="cf-balao-corpo">
      <span className="cf-balao-cara" aria-hidden><Carinha humor={passo.treino && treinou ? "feliz" : passo.humor ?? "pedindo"} /></span>
      <h2 ref={titulo} id="passeio-titulo" tabIndex={-1}>{passo.titulo}</h2>
      {passo.campo && <Campo qual={passo.campo} erro={erro !== null} mexeu={() => setErro(null)} />}
      {/* O roteiro é montado antes de a meta existir: a parte de cada um só se sabe agora. */}
      <p id="passeio-texto">{passo.chave === "montar" ? falaDaCartela(situacao) : passo.texto}</p>
      {passo.treino && <Treino resolvido={treinou} acertou={() => setTreinou(true)} />}
      {erro && <p className="cf-erro" role="alert">{erro}</p>}
      <div className="cf-balao-pe">
        {volta && <button type="button" className="cf-link" onMouseDown={(e) => { if (passo.campo) e.preventDefault(); }} onClick={() => ir(volta)}>Voltar</button>}
        {passo.botao !== null && <PressButton size="md" className="cf-balao-seguir" disabled={travado} onMouseDown={(e) => e.preventDefault() /* o campo não perde o teclado */} onClick={avancar}>{passo.botao ?? "Continuar"}</PressButton>}
      </div>
      <div className="cf-balao-fim">
        <span className="cf-barra" role="progressbar" aria-label="Quanto do passeio você já viu" aria-valuemin={0} aria-valuemax={passos.length} aria-valuenow={i + 1}><i style={{ width: `${((i + 1) / passos.length) * 100}%` }} /></span>
        {podePular(situacao) && <button type="button" className="cf-link" onClick={() => encerrar()}>Pular</button>}
      </div>
      </div></div>}
    </div>,
    document.body,
  );
}
