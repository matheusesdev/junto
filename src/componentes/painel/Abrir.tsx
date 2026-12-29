"use client";

import { LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { entrarNoPainel } from "@/app/painel/acoes";
import { motivo } from "../useEnvio";

export function Abrir({ nome }: { nome: string }) {
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  return (
    <form className="pn-abrir" onSubmit={async (e) => {
      e.preventDefault();
      const senha = String(new FormData(e.currentTarget).get("senha") ?? "");
      if (!senha) return setErro("Digite a sua senha.");
      setIndo(true);
      setErro(await entrarNoPainel(senha).catch((e) => motivo(e, "Não foi. Verifique a internet e tente de novo.")));
      setIndo(false);
    }}>
      <span className="pn-cadeado"><LockKeyhole aria-hidden /></span>
      <h1>Painel do dono</h1>
      <p>{nome}, confirme a sua senha do Juntô. Depois, o painel fica aberto neste aparelho por 12 horas.</p>
      <label htmlFor="senha">Senha</label>
      <input id="senha" name="senha" type="password" autoComplete="current-password" autoFocus aria-describedby="pn-erro" onChange={() => setErro(null)} />
      <p id="pn-erro" className="pn-erro" role="alert">{erro}</p>
      <button className="pn-forte" type="submit" disabled={indo}>{indo ? "Abrindo…" : "Abrir o painel"}</button>
      <Link href="/">Voltar para o Juntô</Link>
    </form>
  );
}
