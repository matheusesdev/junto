"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";

/** A escolha de menu responde no toque, sem esperar o servidor. Quando a tela troca, volta a valer o endereço. */
export function useEscolha(aqui: string): [string, (para: string) => void] {
  const [toque, setToque] = useState({ de: aqui, para: aqui });
  return [toque.de === aqui ? toque.para : aqui, (para) => setToque({ de: aqui, para })];
}
/** A pastilha branca que desliza até a escolha. */
export function Pastilha({ de }: { de: string }) {
  const calmo = useReducedMotion();
  return <motion.i aria-hidden className="pn-pastilha" layoutId={de} transition={calmo ? { duration: 0 } : { type: "spring", duration: 0.4, bounce: 0.16 }} />;
}

/** `chave` diz qual é a escolha atual; `para` é o endereço de cada uma. */
export function Fatias({ nome, atual, opcoes }: { nome: string; atual: string; opcoes: { chave: string; para: string; texto: ReactNode }[] }) {
  const id = useId();
  const [escolha, escolher] = useEscolha(atual);
  return (
    <motion.nav layoutRoot className="pn-fatias" aria-label={nome}>
      {opcoes.map((o) => (
        <Link key={o.chave} href={o.para} scroll={false} onNavigate={() => escolher(o.chave)} className={o.chave === escolha ? "is-aqui" : undefined} aria-current={o.chave === atual ? "page" : undefined}>
          {o.chave === escolha && <Pastilha de={id} />}<span className="pn-texto">{o.texto}</span>
        </Link>
      ))}
    </motion.nav>
  );
}
