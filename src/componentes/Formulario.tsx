"use client";

import { useActionState, type ReactNode } from "react";
import type { EstadoFormulario } from "@/app/acoes";
import { PressButton } from "./easyui/PressButton";

type Campo = {
  nome: string;
  rotulo: string;
  dica?: string;
  tipo?: "text" | "password";
  autoComplete?: string;
};

export function Formulario({ acao, campos, botao, enviando, children }: {
  acao: (e: EstadoFormulario, d: FormData) => Promise<EstadoFormulario>;
  campos: Campo[];
  botao: string;
  enviando: string;
  children?: ReactNode;
}) {
  const [estado, enviar, pendente] = useActionState(acao, null);
  return (
    <form action={enviar} className="cf-form">
      {campos.map((c) => (
        <div className="ct-campo" key={c.nome}>
          <label htmlFor={c.nome}>{c.rotulo}</label>
          <div className="cf-entrada">
            <input
              id={c.nome}
              name={c.nome}
              type={c.tipo ?? "text"}
              autoComplete={c.autoComplete ?? "off"}
              autoCapitalize={c.nome === "nome" ? "words" : "none"}
              defaultValue={estado?.campos[c.nome]}
              aria-describedby={c.dica ? `${c.nome}-dica` : undefined}
              required
            />
          </div>
          {c.dica && <p className="cf-dica" id={`${c.nome}-dica`}>{c.dica}</p>}
        </div>
      ))}
      <p className="cf-erro" role="alert">{estado?.erro}</p>
      <PressButton type="submit" size="lg" fullWidth disabled={pendente}>{pendente ? enviando : botao}</PressButton>
      {children}
    </form>
  );
}
