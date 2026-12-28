"use client";

import { LogOut } from "lucide-react";
import { useFormStatus } from "react-dom";
import { sairDoPainel } from "@/app/painel/acoes";

function Botao() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending}><LogOut aria-hidden /><span>{pending ? "Saindo…" : <>Sair<span className="pn-largo"> do painel</span></>}</span></button>;
}
/** Fecha o painel neste aparelho e volta ao Juntô. A conta continua aberta. */
export const Sair = () => <form action={sairDoPainel} className="pn-sair"><Botao /></form>;
