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
        conferir="senha"
        botao="Trocar a senha"
        enviando="Trocando…"
        campos={[
          { nome: "login", rotulo: "E-mail ou usuário", autoComplete: "username" },
          { nome: "codigo", rotulo: "Código de recuperação", dica: "São 16 letras e números." },
          { nome: "senha", rotulo: "Senha nova", tipo: "password", autoComplete: "new-password", forca: true, dica: "Pelo menos 8 caracteres." },
          { nome: "confirmaSenha", rotulo: "Confirme a senha nova", tipo: "password", autoComplete: "new-password" },
        ]}
      >
        <Link className="cf-link justify-self-center" href="/entrar">Voltar para entrar</Link>
      </Formulario>
    </Porta>
  );
}
