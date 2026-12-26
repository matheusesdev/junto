"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Carinha } from "./Carinha";
import { ocupado } from "./ocupado";
import { ouvirPote } from "./pote/avisos";

type Cena = "fora" | "pedindo" | "feliz" | "tirou" | "conquista";
const FALAS = {
  pedindo: [
    "Ain, bota!", "Só cincão, vai…", "Bota no pote!", "Tá me olhando? Bota!", "Um dezinho, vai?",
    "Tô com fome de bolinha!", "Bota que eu paro de rolar.", "Eu vi você pedindo delivery…",
    "Pix pro pote, confia!", "O pote tá fazendo eco.", "Vai, ninguém tá olhando.",
    "Bota uma, eu finjo surpresa.", "Seu dinheiro quer morar aqui.", "Cinquentinha? Sonhei alto?",
    "Já rolei até aqui, bota!", "Não me faz fazer cara de choro.", "Esse cafezinho cabia no pote…",
    "Bota logo, tô ficando tonta!", "Era promoção ou era cilada?", "Carrinho cheio, pote vazio…",
    "Eu não julgo. Mentira, julgo.", "Bota hoje, se gaba amanhã.", "Vou contar pro seu amor, hein?",
    "Me alimenta, por favor!",
  ],
  mais: [
    "Bota mais!", "Só mais uma…", "Ain, bota outra!", "Cabe mais, viu?", "Já botou? Nem senti.",
    "Repete que eu gostei!", "Uma é pouco, duas é bom…", "Tá com a mão boa hoje!",
    "Mais uma e eu te deixo em paz. Mentira.", "Essa foi de aquecimento, né?", "O pote pediu bis!",
    "Bota outra só pra provocar.", "Hoje você tá impossível!", "Quem bota uma, bota duas.",
  ],
  feliz: [
    "Ain, botou!", "Assim que eu gosto!", "Botou bonito!", "Isso, bota mais!", "Que delícia de barulhinho!",
    "Chama que tá rendendo!", "Rica! Tô ficando rica!", "Orgulho desse casal!", "Nham! Outra?",
  ],
  tirou: ["Ain, tirou?", "Bota de volta…", "Poxa, tirou…", "Eu já tinha me apegado…", "Devolve, vai!", "Assalto! É um assalto!"],
};
const FICA = { pedindo: 18_000, feliz: 5000, tirou: 5000, conquista: 7000 };
const TROCA = 6000; // muda de frase enquanto está na tela
const CHEGADA = 4000; // ao abrir o Cofrinho
const VOLTA = 20_000; // entre uma visita e outra

/** Embaralha para as frases não virem sempre na mesma ordem; a primeira da lista continua abrindo. */
const embaralhar = ([primeira, ...resto]: string[]) => [
  primeira,
  ...resto.map((f) => [Math.random(), f] as const).sort((a, b) => a[0] - b[0]).map(([, f]) => f),
];

/** A carinha visita todas as telas de tempos em tempos, reage a cada bolinha e anuncia as conquistas. */
export function Bota({ guardouHoje, conquistas }: { guardouHoje: boolean; conquistas: string[] }) {
  const [cena, setCena] = useState<Cena>("fora");
  const [fala, setFala] = useState(-1); // a primeira visita começa pelo "Ain, bota!"
  const [vez, setVez] = useState(0); // cada chegada ou toque recomeça o tempo na tela
  const [falasMisturadas] = useState(() => ({
    pedindo: embaralhar(FALAS.pedindo), mais: embaralhar(FALAS.mais), feliz: embaralhar(FALAS.feliz), tirou: embaralhar(FALAS.tirou),
  }));
  const jaVeio = useRef(false);
  const calmo = useReducedMotion();

  useEffect(() => {
    if (cena !== "fora") {
      const t = setTimeout(() => setCena("fora"), FICA[cena]);
      return () => clearTimeout(t);
    }
    let t: ReturnType<typeof setTimeout>;
    const tentar = () => {
      if (ocupado()) {
        t = setTimeout(tentar, 3000);
        return;
      }
      jaVeio.current = true;
      setFala((n) => n + 1);
      setCena("pedindo");
    };
    t = setTimeout(tentar, jaVeio.current ? VOLTA : CHEGADA);
    return () => clearTimeout(t);
  }, [cena, vez]);

  useEffect(() => {
    if (cena !== "pedindo") return;
    const t = setTimeout(() => setFala((n) => n + 1), TROCA);
    return () => clearTimeout(t);
  }, [cena, fala]);

  // Voltou para o Cofrinho: conta como uma nova chegada.
  useEffect(() => {
    const saiu = () => { if (document.hidden) { jaVeio.current = false; setCena("fora"); setVez((n) => n + 1); } };
    document.addEventListener("visibilitychange", saiu);
    return () => document.removeEventListener("visibilitychange", saiu);
  }, []);

  useEffect(() => ouvirPote((r) => {
    if (r.tipo === "festa") return;
    jaVeio.current = true;
    setFala((n) => n + 1);
    setVez((n) => n + 1);
    setCena(r.tipo === "guardou" ? "feliz" : "tirou");
  }), []);

  // Uma conquista que não estava na lista anterior acabou de ser ganha.
  const tinha = useRef(conquistas);
  const [conquista, setConquista] = useState("");
  useEffect(() => {
    const nova = conquistas.filter((c) => !tinha.current.includes(c)).pop();
    tinha.current = conquistas;
    if (!nova) return;
    setConquista(nova);
    setFala((n) => n + 1);
    setVez((n) => n + 1);
    setCena("conquista");
  }, [conquistas]);

  const feliz = cena === "feliz" || cena === "conquista";
  const falas = cena === "fora" ? [] : cena === "conquista" ? [`Conquista: ${conquista}!`] : falasMisturadas[cena === "pedindo" && guardouHoje ? "mais" : cena];
  const longe = calmo ? { opacity: 0 } : { x: 190, rotate: 200 };
  return (
    <AnimatePresence>
      {cena !== "fora" && (
        <motion.div
          className="cf-bota"
          initial={{ y: 0 }}
          // Sobe quando a pessoa marca ou desmarca, para dar lugar ao aviso de Desfazer.
          animate={{ y: cena === "pedindo" ? 0 : -84 }}
          transition={calmo ? { duration: 0 } : { type: "spring", duration: 0.5, bounce: 0.3 }}
        >
          <motion.span
            key={`${cena}${fala}`}
            className="cf-bota-fala"
            initial={{ opacity: 0, scale: calmo ? 1 : 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.22, delay: 0.15 }}
          >
            {falas[fala % falas.length]}
          </motion.span>
          <motion.button
            type="button"
            // Só recebe toque enquanto pede: depois, os dedos estão nas bolinhas.
            style={{ pointerEvents: cena === "pedindo" ? "auto" : "none" }}
            aria-label="Carinha pedindo para você guardar. Toque para ouvir outra."
            onClick={() => { if (cena === "pedindo") { setFala((n) => n + 1); setVez((n) => n + 1); } }}
            initial={longe}
            animate={calmo ? { opacity: 1 } : { x: 0, rotate: 0 }}
            exit={longe}
            transition={{ type: "spring", duration: 0.9, bounce: 0.25 }}
            whileTap={calmo ? undefined : { scaleY: 0.82, scaleX: 1.1 }}
          >
            <motion.span
              key={`${cena}${fala}`}
              animate={calmo ? {} : feliz ? { y: [0, -26, 0, -12, 0] } : { rotate: [0, -7, 6, -4, 0] }}
              transition={{ duration: feliz ? 0.9 : 0.6, delay: 0.15 }}
            >
              <Carinha feliz={feliz} />
            </motion.span>
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
