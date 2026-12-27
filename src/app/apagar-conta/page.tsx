import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { apagarMinhaConta } from "@/app/acoes";
import { Formulario } from "@/componentes/Formulario";
import { Porta } from "@/componentes/Porta";
import { parceiroDe } from "@/lib/contas";
import { usuarioAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Apagar a conta" };

export default async function Pagina({ searchParams }: { searchParams: Promise<{ feito?: string }> }) {
  const eu = await usuarioAtual();
  if (!eu) {
    if (!(await searchParams).feito) redirect("/entrar");
    return <Porta titulo="Conta apagada" texto="Tudo o que era seu saiu do Juntô. As cópias de segurança somem em até 30 dias, e nenhuma lei nos obriga a guardar mais nada da sua conta."><Link className="cf-link" href="/entrar">Voltar para o início</Link></Porta>;
  }
  const par = await parceiroDe(eu.id);
  return (
    <Porta titulo="Apagar a conta" texto={`Não dá para desfazer. Suas cartelas, retiradas, fotos do caminho, mensagens e troféus são apagados agora.${par ? ` O que você marcou sai do pote. ${par.nome} continua com o que já guardou e com a meta do casal.` : " A meta do casal e a foto dela também."}`}>
      <a className="cf-link" href="/meus-dados" download>Baixar meus dados antes</a>
      <Formulario acao={apagarMinhaConta} botao="Apagar para sempre" enviando="Apagando…" campos={[{ nome: "senhaAtual", rotulo: "Sua senha", tipo: "password", autoComplete: "current-password" }]}>
        <Link className="cf-link justify-self-center" href="/nos-dois">Desistir</Link>
      </Formulario>
    </Porta>
  );
}
