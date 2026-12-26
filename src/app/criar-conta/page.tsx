import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cadastrar } from "@/app/acoes";
import { Enfeite } from "@/componentes/Enfeite";
import { Formulario } from "@/componentes/Formulario";
import { usuarioAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Criar conta" };

export default async function Pagina() {
  if (await usuarioAtual()) redirect("/");
  return (
    <main className="porta">
      <Enfeite />
      <h1>Criar sua conta</h1>
      <p>São só duas contas: a sua e a do seu par.</p>
      <Formulario
        acao={cadastrar}
        botao="Criar conta"
        enviando="Criando…"
        campos={[
          { nome: "codigo", rotulo: "Código de convite", dica: "Vocês dois usam o mesmo código." },
          { nome: "nome", rotulo: "Seu nome", autoComplete: "given-name", dica: "É como você aparece no ranking." },
          { nome: "login", rotulo: "Usuário", autoComplete: "username", dica: "Para entrar. Sem espaços nem acentos." },
          { nome: "senha", rotulo: "Senha", tipo: "password", autoComplete: "new-password", dica: "Pelo menos 8 caracteres." },
        ]}
      >
        <Link href="/entrar">Já tenho conta</Link>
      </Formulario>
    </main>
  );
}
