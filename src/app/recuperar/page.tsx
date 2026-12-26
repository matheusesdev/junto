import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { recuperar } from "@/app/acoes";
import { Formulario } from "@/componentes/Formulario";
import { Porta } from "@/componentes/Porta";
import { usuarioAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Trocar a senha" };

export default async function Pagina() {
  if (await usuarioAtual()) redirect("/");
  return (
    <Porta titulo="Trocar a senha" texto="Use o código de recuperação que você criou em Nós dois.">
      <Formulario
        acao={recuperar}
        botao="Trocar a senha"
        enviando="Trocando…"
        campos={[
          { nome: "login", rotulo: "Usuário", autoComplete: "username" },
          { nome: "codigo", rotulo: "Código de recuperação", dica: "São 16 letras e números. Não é o código de convite." },
          { nome: "senha", rotulo: "Senha nova", tipo: "password", autoComplete: "new-password", dica: "Pelo menos 8 caracteres." },
        ]}
      >
        <Link className="cf-link justify-self-center" href="/entrar">Voltar para entrar</Link>
      </Formulario>
    </Porta>
  );
}
