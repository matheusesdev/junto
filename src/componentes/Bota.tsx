"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Carinha } from "./Carinha";
import { ocupado } from "./ocupado";
import { ouvirPote } from "./pote/avisos";

type Cena = "fora" | "pedindo" | "feliz" | "tirou" | "conquista";
const FALAS = {
  pedindo: ["Ain, bota!", "Só cincão, vai…", "Bota no pote!", "Tá me olhando? Bota!", "Um dezinho, vai?"],
  mais: ["Bota mais!", "Só mais uma…", "Ain, bota outra!", "Cabe mais, viu?"],
  feliz: ["Ain, botou!", "Assim que eu gosto!", "Botou bonito!", "Isso, bota mais!"],
  tirou: ["Ain, tirou?", "Bota de volta…", "Poxa, tirou…"],
};
const FICA = { pedindo: 8000, feliz: 2600, tirou: 3000, conquista: 5000 };
const CHEGADA = 4000; // ao abrir o Cofrinho
const VOLTA = 40_000; // entre uma visita e outra, para quem ainda não guardou hoje
const VOLTA_DEPOIS = 90_000; // quem já guardou hoje é visitado com mais calma


/** A carinha visita todas as telas de tempos em tempos, reage a cada bolinha e anuncia as conquistas. */
export function Bota({ guardouHoje, conquistas }: { guardouHoje: boolean; conquistas: string[] }) {
  const [cena, setCena] = useState<Cena>("fora");
  const [fala, setFala] = useState(-1); // a primeira visita começa pelo "Ain, bota!"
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
    t = setTimeout(tentar, !jaVeio.current ? CHEGADA : guardouHoje ? VOLTA_DEPOIS : VOLTA);
    return () => clearTimeout(t);
  }, [cena, fala, guardouHoje]);

  // Voltou para o Cofrinho: conta como uma nova chegada.
  useEffect(() => {
    const saiu = () => { if (document.hidden) { jaVeio.current = false; setCena("fora"); setFala((n) => n + 1); } };
    document.addEventListener("visibilitychange", saiu);
    return () => document.removeEventListener("visibilitychange", saiu);
  }, []);

  useEffect(() => ouvirPote((r) => {
    if (r.tipo === "festa") return;
    jaVeio.current = true;
    setFala((n) => n + 1);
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
    setCena("conquista");
  }, [conquistas]);

  const feliz = cena === "feliz" || cena === "conquista";
  const falas = cena === "fora" ? [] : cena === "conquista" ? [`Conquista: ${conquista}!`] : FALAS[cena === "pedindo" && guardouHoje ? "mais" : cena];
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
            onClick={() => cena === "pedindo" && setFala((n) => n + 1)}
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
