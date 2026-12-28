"use client";

import { ChevronRight, Download, Gauge, KeyRound, LogOut, Mail, MessageCircleWarning, Star, Trash2, UserRound } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { sair, trocarEmail, trocarMinhaSenha, trocarNome } from "@/app/acoes";
import { abrirAvaliacao } from "./Avaliar";
import { SettleModal } from "./easyui/SettleModal";
import { Formulario } from "./Formulario";

const Linha = ({ icone, nome, valor }: { icone: ReactNode; nome: string; valor?: string }) => (
  <>{icone}<span><b>{nome}</b>{valor && <small>{valor}</small>}</span><ChevronRight aria-hidden /></>
);

/** A conta da pessoa, uma linha por assunto: o que está valendo e, ao tocar, a mudança. */
export function Conta({ nome, sobrenome, email, dono }: { nome: string; sobrenome: string | null; email: string | null; dono: boolean }) {
  const [aberta, setAberta] = useState<"email" | "nome" | "senha" | null>(null);
  const [trocou, setTrocou] = useState(false);
  return (
    <section className="ct-cartao is-claro cf-avisos" id="conta">
      <h2 className="ct-h2">Sua conta</h2>
      {!email && <p>Cadastre o seu e-mail para entrar com ele e poder trocar a senha se esquecer. O usuário de hoje continua funcionando.</p>}
      <ul className="cf-lista">
        {dono && <li><Link href="/painel"><Linha icone={<Gauge aria-hidden />} nome="Painel do dono" valor="Mensagens, pessoas e uso. Só quem cuida do Juntô vê." /></Link></li>}
        <li><button type="button" onClick={() => setAberta("nome")}><Linha icone={<UserRound aria-hidden />} nome="Mudar meu nome" valor={[nome, sobrenome].filter(Boolean).join(" ")} /></button></li>
        <li><button type="button" onClick={() => setAberta("email")}><Linha icone={<Mail aria-hidden />} nome={email ? "Trocar o e-mail" : "Cadastrar meu e-mail"} valor={email ?? undefined} /></button></li>
        <li><button type="button" onClick={() => { setTrocou(false); setAberta("senha"); }}><Linha icone={<KeyRound aria-hidden />} nome="Trocar a senha" /></button></li>
        <li><a href="/meus-dados" download><Linha icone={<Download aria-hidden />} nome="Baixar meus dados" /></a></li>
        <li><Link href="/problema"><Linha icone={<MessageCircleWarning aria-hidden />} nome="Contar um problema" valor="Algo quebrado, estranho ou uma ideia" /></Link></li>
        <li><button type="button" onClick={abrirAvaliacao}><Linha icone={<Star aria-hidden />} nome="Avaliar o Juntô" valor="O que está bom e o que podia melhorar" /></button></li>
        <li><form action={sair}><button type="submit"><Linha icone={<LogOut aria-hidden />} nome="Sair da conta" /></button></form></li>
        <li><Link href="/apagar-conta"><Linha icone={<Trash2 aria-hidden />} nome="Apagar minha conta" /></Link></li>
      </ul>
      <p className="cf-dica" role="status">{trocou && `Senha trocada. Os outros aparelhos saíram da conta${email ? ", e mandamos um aviso para o seu e-mail" : ""}.`}</p>
      <SettleModal open={aberta === "senha"} onClose={() => setAberta(null)} title="Trocar a senha" description="Os outros aparelhos saem da conta.">
        <Formulario acao={trocarMinhaSenha} feito="Senha trocada!" pronto={() => { setAberta(null); setTrocou(true); }} conferir="senha" botao="Trocar a senha" enviando="Trocando…" campos={[
          { nome: "senhaAtual", rotulo: "Senha atual", tipo: "password", autoComplete: "current-password" },
          { nome: "senha", rotulo: "Senha nova", tipo: "password", autoComplete: "new-password", forca: true, dica: "Pelo menos 8 caracteres." },
          { nome: "confirmaSenha", rotulo: "Confirme a senha nova", tipo: "password", autoComplete: "new-password" },
        ]} />
      </SettleModal>
      <SettleModal open={aberta === "nome"} onClose={() => setAberta(null)} title="Mudar meu nome" description="O nome aparece para o seu par. O sobrenome, só no convite e nas cópias.">
        <Formulario acao={trocarNome} feito="Nome salvo!" pronto={() => setAberta(null)} conferir="nome" botao="Salvar" enviando="Salvando…" campos={[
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
