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
      <Link className="cf-link" href="/nos-dois">Voltar para Nós dois</Link>
      <h2 className="ct-h2">Cartela de {par.nome}</h2>
      <div className={`cf-do-lado p${par.lado}`}><Cartela key={cartela.id} dados={cartela} minha={false} /></div>
    </>
  );
}
