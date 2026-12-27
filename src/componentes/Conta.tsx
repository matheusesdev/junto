"use client";

import { useState } from "react";
import { trocarEmail } from "@/app/acoes";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { Formulario } from "./Formulario";

/** O e-mail da pessoa: é com ele que ela entra e recupera a senha. */
export function Conta({ email }: { email: string | null }) {
  const [aberta, setAberta] = useState(false);
  return (
    <section className="ct-cartao is-claro cf-avisos" id="conta">
      <h2 className="ct-h2">Sua conta</h2>
      {email ? <p>Você entra com <b className="cf-email">{email}</b>. É para ele que vai o código se você esquecer a senha.</p> : <p>Cadastre o seu e-mail para entrar com ele e poder trocar a senha se esquecer. O usuário de hoje continua funcionando.</p>}
      <PressButton size="lg" variant={email ? "outline" : "primary"} onClick={() => setAberta(true)}>{email ? "Trocar o e-mail" : "Cadastrar meu e-mail"}</PressButton>
      <SettleModal open={aberta} onClose={() => setAberta(false)} title={email ? "Trocar o e-mail" : "Cadastrar e-mail"} description="Vamos mandar um código para o e-mail novo.">
        <Formulario acao={trocarEmail} conferir="email" botao="Mandar o código" enviando="Enviando…" campos={[
          { nome: "email", rotulo: "E-mail", tipo: "email", autoComplete: "email" },
          { nome: "confirmaEmail", rotulo: "Confirme o e-mail", tipo: "email", autoComplete: "off" },
          { nome: "senhaAtual", rotulo: "Sua senha", tipo: "password", autoComplete: "current-password" },
        ]} />
      </SettleModal>
    </section>
  );
}
