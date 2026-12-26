import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { entrar } from "@/app/acoes";
import { Formulario } from "@/componentes/Formulario";
import { Porta } from "@/componentes/Porta";
import { NOME_MARCA } from "@/lib/marca";
import { usuarioAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Entrar" };

export default async function Pagina() {
  if (await usuarioAtual()) redirect("/");
  return (
    <Porta titulo={NOME_MARCA} texto="Guardou, marcou. Vejam o total crescer e quem está na frente.">
      <Formulario
        acao={entrar}
        botao="Entrar"
        enviando="Entrando…"
        campos={[
          { nome: "login", rotulo: "Usuário", autoComplete: "username" },
          { nome: "senha", rotulo: "Senha", tipo: "password", autoComplete: "current-password" },
        ]}
      >
        <Link className="cf-link justify-self-center" href="/recuperar">Esqueci a senha</Link>
        <Link className="cf-link justify-self-center" href="/criar-conta">Tenho um código de convite</Link>
      </Formulario>
    </Porta>
  );
}
