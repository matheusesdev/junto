import type { Metadata } from "next";
import Link from "next/link";
import { ContaDoConvidado, CriarConta } from "@/componentes/CriarConta";
import { AceitarConvite } from "@/componentes/Convite";
import { Porta } from "@/componentes/Porta";
import { lerConvite, lerConviteDoEmail } from "@/lib/convites";
import { cartao } from "@/lib/marca";
import { objetivoAtual } from "@/lib/jogo";
import { usuarioAtual } from "@/lib/sessao";
import { parceiroDe } from "@/lib/contas";

export const metadata: Metadata = { title: "Convite", description: "Guardar dinheiro a dois, competindo.", robots: { index: false, follow: false }, openGraph: cartao("Seu par chamou você para o Juntô", "Guardem dinheiro juntos e vejam quem está na frente. Toque para aceitar o convite.") };

export default async function Pagina({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ c?: string }> }) {
  const { token } = await params;
  const { c: prova } = await searchParams;
  const [convite, eu, porEmail] = await Promise.all([lerConvite(token), usuarioAtual(), lerConviteDoEmail(token, prova)]);
  const voltar = <Link className="cf-link justify-self-center" href={eu ? "/" : "/entrar"}>{eu ? "Voltar para o Juntô" : "Já tenho conta"}</Link>;
  if (eu && convite?.casal === eu.casal) return <Porta titulo="Esse é o seu link" texto="Mande para o seu par. É essa pessoa que precisa abrir.">{voltar}</Porta>;
  if (eu && (await parceiroDe(eu.id))) return <Porta titulo="Vocês já estão juntos" texto="A sua conta já está com o seu par no Juntô.">{voltar}</Porta>;
  if (!convite) return <Porta titulo="Convite vencido" texto="Esse link não vale mais. Peça outro para quem mandou.">{voltar}</Porta>;
  const quem = [convite.nome, convite.sobrenome].filter(Boolean).join(" ");
  if (!eu && porEmail?.temConta)
    return (
      <Porta titulo={`${convite.nome} chamou você`} texto={`${quem} quer guardar dinheiro com você. O e-mail ${porEmail.email} já tem conta no Juntô: entre com ele para aceitar.`}>
        <Link className="cf-baixar justify-center w-full" href={`/entrar?convite=${token}`}>Entrar e aceitar</Link>
      </Porta>
    );
  if (!eu && porEmail)
    return (
      <Porta titulo={`${convite.nome} chamou você`} texto={`${quem} quer guardar dinheiro com você no Juntô. Falta só o seu nome e uma senha.`}>
        <ContaDoConvidado convite={token} prova={prova!} email={porEmail.email} />
      </Porta>
    );
  if (!eu)
    return (
      <Porta titulo={`${convite.nome} chamou você`} texto={`${quem} quer guardar dinheiro com você no Juntô. Crie a sua conta e entre no mesmo pote.`}>
        <CriarConta convite={token} />
      </Porta>
    );
  const objetivo = await objetivoAtual(eu.casal);
  return (
    <Porta titulo={`Entrar com ${convite.nome}?`} texto={`Você e ${quem} passam a ter o mesmo pote. As suas cartelas e o que você já guardou vão junto. A sua meta pessoal continua só sua.${objetivo ? ` A meta do casal "${objetivo.nome}" e as fotos dela são apagadas: passa a valer a de ${convite.nome}.` : ""}`}>
      <AceitarConvite token={token} nome={convite.nome} />
      {voltar}
    </Porta>
  );
}
