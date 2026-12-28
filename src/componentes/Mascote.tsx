"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Carinha } from "./Carinha";
import { ocupado } from "./ocupado";
import { ouvirPote } from "./pote/avisos";

type Cena = "fora" | "pedindo" | "feliz" | "tirou";
const FALAS = {
  pedindo: [
    "Tem lugar pra mais uma aqui!", "Só cincão, vai…", "Ô, lembra de mim?", "Um dezinho hoje, que tal?",
    "Eu vi você olhando o delivery…", "Pix pro pote, confia!", "O pote tá fazendo eco.",
    "Uma bolinha por dia já faz festa.", "Seu dinheiro quer morar aqui.", "Cinquentinha? Sonhei alto?",
    "Voei até aqui só pra te lembrar.", "Esse cafezinho cabia no pote…", "Era promoção ou era cilada?",
    "Carrinho cheio, pote vazio…", "Eu não julgo. Mentira, julgo.", "Guarda hoje, se gaba amanhã.",
    "Vou contar pro seu par, hein?", "O sonho de vocês mandou um oi.", "Tô guardando seu lugar no ranking.",
    "Me apresenta uma bolinha nova?", "O você do futuro agradece.", "De grão em grão, o pote enche o papo.",
  ],
  mais: [
    "Já guardou hoje! Que orgulho.", "Cabe mais uma, viu?", "Hoje tem bis?", "Dia bom pra fazer gracinha no ranking.",
    "Uma é bom, duas é ranking.", "Tá com a mão boa hoje!", "Mais uma e eu te deixo em paz. Mentira.",
    "Essa foi de aquecimento, né?", "O pote pediu bis!", "Hoje você tá impossível!",
    "Seu par já viu isso?", "Quem guarda uma, guarda duas.",
  ],
  feliz: [
    "Guardou! O sonho ficou mais perto.", "É isso aí!", "Que barulhinho bom!", "Entrou bonito no pote!",
    "Tá rendendo, hein?", "Orgulho desse casal!", "Mais uma pra família!", "Bati até as asas!", "Assim o ranking treme!",
  ],
  tirou: ["Ué… cadê a bolinha que tava aqui?", "Poxa, essa era minha amiga…", "Eu já tinha me apegado…", "Volta logo, tá?", "Foi engano, né? Diz que foi.", "O pote sentiu essa."],
};
const FICA = { pedindo: 18_000, feliz: 5000, tirou: 5000 };
const TROCA = 6000; // muda de frase enquanto está na tela
const CHEGADA = 4000; // ao abrir o Juntô
const VOLTA = 20_000; // entre uma visita e outra

/** Embaralha para as frases não virem sempre na mesma ordem; a primeira da lista continua abrindo. */
const embaralhar = ([primeira, ...resto]: string[]) => [
  primeira,
  ...resto.map((f) => [Math.random(), f] as const).sort((a, b) => a[0] - b[0]).map(([, f]) => f),
];

/** O mascote visita todas as telas de tempos em tempos e reage a cada bolinha. */
export function Mascote({ guardouHoje, parGuardou, separar }: { /** Quanto falta separar neste mês ou nesta semana. */ separar: string | null; guardouHoje: boolean; /** Nome do par, se ele já guardou hoje. */ parGuardou: string | null }) {
  const [cena, setCena] = useState<Cena>("fora");
  const [fala, setFala] = useState(-1); // a primeira visita começa pela primeira frase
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

  // Voltou para o Juntô: conta como uma nova chegada.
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

  const feliz = cena === "feliz";
  const provoca = cena === "pedindo" && !guardouHoje && parGuardou !== null;
  const falas = cena === "fora" ? [] : falasMisturadas[cena === "pedindo" && guardouHoje ? "mais" : cena];
  // A cada quatro frases, uma lembra que o par já guardou.
  const lembra = provoca && fala % 4 === 1;
  // E uma diz quanto separar. É a primeira de cada chegada, para quem abre no começo do mês já saber.
  const conta = cena === "pedindo" && separar !== null && fala % 4 === 0;
  const longe = calmo ? { opacity: 0 } : { x: 190, y: -120, rotate: 16 };
  return (
    <AnimatePresence>
      {cena !== "fora" && (
        <motion.div
          className="cf-mascote"
          initial={{ y: 0 }}
          // Sobe quando a pessoa marca ou desmarca, para dar lugar ao aviso de Desfazer.
          animate={{ y: cena === "pedindo" ? 0 : -84 }}
          transition={calmo ? { duration: 0 } : { type: "spring", duration: 0.5, bounce: 0.3 }}
        >
          <motion.span
            key={`${cena}${fala}`}
            className="cf-mascote-fala"
            initial={{ opacity: 0, scale: calmo ? 1 : 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.22, delay: 0.15 }}
          >
            {conta ? separar : lembra ? `${parGuardou} já guardou hoje. E você?` : falas[fala % falas.length]}
          </motion.span>
          <motion.button
            type="button"
            // Só recebe toque enquanto pede: depois, os dedos estão nas bolinhas.
            style={{ pointerEvents: cena === "pedindo" ? "auto" : "none" }}
            aria-label="Mascote lembrando você de guardar. Toque para ouvir outra frase."
            onClick={() => { if (cena === "pedindo") { setFala((n) => n + 1); setVez((n) => n + 1); } }}
            initial={longe}
            animate={calmo ? { opacity: 1 } : { x: 0, y: 0, rotate: 0 }}
            exit={longe}
            transition={{ type: "spring", duration: 0.9, bounce: 0.25 }}
            whileTap={calmo ? undefined : { scaleY: 0.82, scaleX: 1.1 }}
          >
            <motion.span
              key={`${cena}${fala}`}
              animate={calmo ? {} : feliz ? { y: [0, -26, 0, -12, 0] } : { rotate: [0, -7, 6, -4, 0] }}
              transition={{ duration: feliz ? 0.9 : 0.6, delay: 0.15 }}
            >
              <Carinha humor={feliz ? "feliz" : cena === "tirou" ? "triste" : lembra ? "piscando" : "pedindo"} />
            </motion.span>
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
