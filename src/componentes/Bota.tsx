"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { Carinha } from "./Carinha";
import { ouvirPote } from "./pote/avisos";

const PEDIDOS = ["Ain, bota!", "Só cincão, vai…", "Bota no pote!", "Tá me olhando? Bota!"];
const CHAVE = "cofrinho-bota";

/** Quem ainda não guardou hoje recebe a visita dele, uma vez por dia. Guardou, ele comemora e vai embora. */
export function Bota({ hoje, guardouHoje }: { hoje: string; guardouHoje: boolean }) {
  const [cena, setCena] = useState<"fora" | "pedindo" | "feliz">("fora");
  const [fala, setFala] = useState(0);
  const calmo = useReducedMotion();

  useEffect(() => {
    if (guardouHoje) return;
    try {
      if (localStorage.getItem(CHAVE) === hoje) return;
    } catch {
      return; // sem armazenamento, ele voltaria a cada tela
    }
    const t = setTimeout(() => {
      localStorage.setItem(CHAVE, hoje);
      setCena((c) => (c === "fora" ? "pedindo" : c));
    }, 5000);
    return () => clearTimeout(t);
  }, [hoje, guardouHoje]);

  useEffect(() => ouvirPote((r) => r.tipo === "guardou" && setCena((c) => (c === "pedindo" ? "feliz" : c))), []);

  useEffect(() => {
    if (cena === "fora") return;
    const t = setTimeout(() => setCena("fora"), cena === "feliz" ? 2600 : 9000);
    return () => clearTimeout(t);
  }, [cena, fala]);

  const longe = calmo ? { opacity: 0 } : { x: 190, rotate: 200 };
  return (
    <AnimatePresence>
      {cena !== "fora" && (
        <motion.div
          className="cf-bota"
          initial={{ y: 0 }}
          // Sobe quando a pessoa guarda, para dar lugar ao aviso de Desfazer.
          animate={{ y: cena === "feliz" ? -84 : 0 }}
          transition={calmo ? { duration: 0 } : { type: "spring", duration: 0.5, bounce: 0.3 }}
        >
          <motion.span
            key={`${cena}${fala}`}
            className="cf-bota-fala"
            role="status"
            initial={{ opacity: 0, scale: calmo ? 1 : 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.22, delay: fala || cena === "feliz" ? 0 : 0.6 }}
          >
            {cena === "feliz" ? "Ain, botou!" : PEDIDOS[fala % PEDIDOS.length]}
          </motion.span>
          <motion.button
            type="button"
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
              animate={calmo ? {} : cena === "feliz" ? { y: [0, -26, 0, -12, 0] } : { rotate: [0, -7, 6, -4, 0] }}
              transition={{ duration: cena === "feliz" ? 0.9 : 0.6, delay: fala || cena === "feliz" ? 0 : 0.95 }}
            >
              <Carinha feliz={cena === "feliz"} />
            </motion.span>
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
