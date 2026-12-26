import Link from "next/link";
import { redirect } from "next/navigation";
import { Cartela } from "@/componentes/Cartela";
import { cartelaAtual } from "@/lib/cartelas";
import { casal } from "@/lib/sessao";

export default async function Pagina() {
  const { par } = await casal();
  const cartela = par && (await cartelaAtual(par.id));
  if (!cartela) redirect("/nos-dois");
  return (
    <>
      <Link href="/nos-dois">Voltar para Nós dois</Link>
      <h1>Cartela de {par.nome}</h1>
      <Cartela key={cartela.id} dados={cartela} minha={false} />
    </>
  );
}
