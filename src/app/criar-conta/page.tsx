import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CriarConta } from "@/componentes/CriarConta";
import { Documentos } from "@/componentes/Documento";
import { Porta } from "@/componentes/Porta";
import { cadastroAberto } from "@/lib/cadastro";
import { usuarioAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Criar conta" };

export default async function Pagina() {
  if (await usuarioAtual()) redirect("/");
  if (!cadastroAberto())
    return (
      <Porta titulo="Ainda não abriu" texto="Estamos terminando os últimos detalhes. Se o seu par já usa o Juntô, peça o link do convite.">
        <Link className="cf-link justify-self-center" href="/entrar">Já tenho conta</Link>
      </Porta>
    );
  return (
    <Porta titulo="Criar sua conta" texto="Uma pessoa cria e já chama a outra, que só escolhe o nome e a senha.">
      <CriarConta />
      <Documentos ajuda="/criar-conta" />
    </Porta>
  );
}
