"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { trocarEmail, trocarNome } from "@/app/acoes";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { Formulario } from "./Formulario";

/** A conta da pessoa: nome, e-mail, os dados dela e apagar tudo. */
export function Conta({ nome, sobrenome, email }: { nome: string; sobrenome: string | null; email: string | null }) {
  const [aberta, setAberta] = useState<"email" | "nome" | null>(null);
  return (
    <section className="ct-cartao is-claro cf-avisos" id="conta">
      <h2 className="ct-h2">Sua conta</h2>
      {email ? <p>Você entra com <b className="cf-email">{email}</b>. É para ele que vai o código se você esquecer a senha.</p> : <p>Cadastre o seu e-mail para entrar com ele e poder trocar a senha se esquecer. O usuário de hoje continua funcionando.</p>}
      <div className="cf-baixar-dois">
        <PressButton size="lg" variant={email ? "outline" : "primary"} onClick={() => setAberta("email")}>{email ? "Trocar o e-mail" : "Cadastrar meu e-mail"}</PressButton>
        <PressButton size="lg" variant="outline" onClick={() => setAberta("nome")}>Mudar meu nome</PressButton>
      </div>
      <hr className="cf-corte" />
      <h2 className="ct-h2">Seus dados</h2>
      <p>Baixe tudo o que o Juntô tem sobre você, ou apague a sua conta quando quiser.</p>
      <a className="cf-baixar" href="/meus-dados" download><Download aria-hidden /> Baixar meus dados</a>
      <Link className="cf-link justify-self-start" href="/apagar-conta">Apagar minha conta</Link>
      <SettleModal open={aberta === "nome"} onClose={() => setAberta(null)} title="Mudar meu nome" description="O nome aparece para o seu par. O sobrenome, só no convite e nas cópias.">
        <Formulario acao={async (e, d) => { const r = await trocarNome(e, d); if (!r) setAberta(null); return r; }} conferir="nome" botao="Salvar" enviando="Salvando…" campos={[
          { nome: "nome", rotulo: "Nome", autoComplete: "given-name", inicial: nome },
          { nome: "sobrenome", rotulo: "Sobrenome", autoComplete: "family-name", inicial: sobrenome ?? "" },
        ]} />
      </SettleModal>
      <SettleModal open={aberta === "email"} onClose={() => setAberta(null)} title={email ? "Trocar o e-mail" : "Cadastrar e-mail"} description="Vamos mandar um código para o e-mail novo.">
        <Formulario acao={trocarEmail} conferir="email" botao="Mandar o código" enviando="Enviando…" campos={[
          { nome: "email", rotulo: "E-mail", tipo: "email", autoComplete: "email" },
          { nome: "confirmaEmail", rotulo: "Confirme o e-mail", tipo: "email", autoComplete: "off" },
          { nome: "senhaAtual", rotulo: "Sua senha", tipo: "password", autoComplete: "current-password" },
        ]} />
      </SettleModal>
    </section>
  );
}
