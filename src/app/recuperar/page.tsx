import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { pedirSenhaNova } from "@/app/acoes";
import { Formulario } from "@/componentes/Formulario";
import { Porta } from "@/componentes/Porta";
import { usuarioAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Esqueci a senha" };

export default async function Pagina() {
  if (await usuarioAtual()) redirect("/");
  return (
    <Porta titulo="Esqueci a senha" texto="Mandamos um código para o seu e-mail, e com ele você cria uma senha nova.">
      <Formulario acao={pedirSenhaNova} botao="Mandar o código" enviando="Enviando…" campos={[{ nome: "email", rotulo: "E-mail da sua conta", tipo: "email", autoComplete: "email" }]}>
        <Link className="cf-link justify-self-center" href="/recuperar/codigo">Tenho um código de recuperação</Link>
        <Link className="cf-link justify-self-center" href="/entrar">Voltar para entrar</Link>
      </Formulario>
    </Porta>
  );
}
