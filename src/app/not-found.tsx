import type { Metadata } from "next";
import Link from "next/link";
import { Porta } from "@/componentes/Porta";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NaoAchei() {
  return (
    <Porta titulo="Endereço errado" texto="Essa página não existe. Confira o que foi digitado: é tudo em letras minúsculas.">
      <Link className="cf-link justify-self-center" href="/">Ir para o Juntô</Link>
    </Porta>
  );
}
