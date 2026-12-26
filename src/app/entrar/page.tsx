import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { entrar } from "@/app/acoes";
import { Enfeite } from "@/componentes/Enfeite";
import { Formulario } from "@/componentes/Formulario";
import { usuarioAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Entrar" };

export default async function Pagina() {
  if (await usuarioAtual()) redirect("/");
  return (
    <main className="porta">
      <Enfeite />
      <h1>Cofrinho a dois</h1>
      <p>Guardou, marcou. Vejam o total crescer e quem está na frente.</p>
      <Formulario
        acao={entrar}
        botao="Entrar"
        enviando="Entrando…"
        campos={[
          { nome: "login", rotulo: "Usuário", autoComplete: "username" },
          { nome: "senha", rotulo: "Senha", tipo: "password", autoComplete: "current-password" },
        ]}
      >
        <Link href="/criar-conta">Tenho um código de convite</Link>
      </Formulario>
    </main>
  );
}
