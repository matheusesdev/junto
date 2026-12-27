import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { entrar } from "@/app/acoes";
import { Formulario } from "@/componentes/Formulario";
import { Documentos } from "@/componentes/Documento";
import { Porta } from "@/componentes/Porta";
import { NOME_MARCA } from "@/lib/marca";
import { cadastroAberto } from "@/lib/cadastro";
import { pareceConvite } from "@/lib/convites";
import { usuarioAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Entrar" };

export default async function Pagina({ searchParams }: { searchParams: Promise<{ convite?: string }> }) {
  const { convite } = await searchParams;
  const chamado = pareceConvite(convite) ? convite : null;
  if (await usuarioAtual()) redirect(chamado ? `/convite/${chamado}` : "/");
  return (
    <Porta titulo={NOME_MARCA} texto="Guardou, marcou. Vejam o total crescer e quem está na frente.">
      <Formulario
        acao={entrar}
        botao="Entrar"
        enviando="Entrando…"
        campos={[
          { nome: "login", rotulo: "E-mail", autoComplete: "username" },
          { nome: "senha", rotulo: "Senha", tipo: "password", autoComplete: "current-password" },
        ]}
      >
        {chamado && <input type="hidden" name="convite" value={chamado} />}
        {(chamado || cadastroAberto()) && <Link className="cf-baixar justify-center w-full" href={chamado ? `/convite/${chamado}` : "/criar-conta"}>Criar conta</Link>}
        <Link className="cf-link justify-self-center" href="/recuperar">Esqueci a senha</Link>
      </Formulario>
      <Documentos ajuda="/entrar" />
    </Porta>
  );
}
