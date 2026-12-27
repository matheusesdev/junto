import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { Cartela } from "@/componentes/Cartela";
import { FormularioPessoal, MetasFeitas, ResumoPessoal } from "@/componentes/MetaPessoal";
import { metaPessoal, metasFeitas } from "@/lib/pessoal";
import { casal } from "@/lib/sessao";

export const metadata: Metadata = { title: "Minha meta" };

export default async function Pagina() {
  const { eu, par } = await casal();
  const [meta, feitas] = await Promise.all([metaPessoal(eu.id), metasFeitas(eu.id)]);
  return (
    <div className="cf-pessoal cf-pessoal-tela">
      {meta ? (
        <>
          <ResumoPessoal key={`${meta.id}-${meta.nome}-${meta.valor}`} meta={meta} />
          <Cartela key={`${meta.id}-${meta.etapa}-${meta.valor}`} pessoal minha dados={{ id: meta.id, numero: meta.etapa, meta: meta.bolinhas.reduce((a, b) => a + b.valor, 0), bolinhas: meta.bolinhas }} />
        </>
      ) : (
        <section className="ct-cartao is-claro cf-pilha">
          <h2 className="ct-h2">Uma meta só sua</h2>
          <p>Para algo que é só seu, sem dividir com ninguém. Ela tem a própria cartela e não mexe na meta do casal.</p>
          <FormularioPessoal />
        </section>
      )}
      {feitas.length > 0 && <MetasFeitas metas={feitas.map((f) => ({ ...f, quando: f.dia.split("-").reverse().join("/") }))} />}
      <p className="ct-aviso"><Lock size={18} aria-hidden /><span>{par ? `${par.nome} não vê esta tela: nem o nome da meta, nem os valores, nem que ela existe.` : "Só você vê esta tela. Quando o seu par entrar, ela continua só sua."}</span></p>
    </div>
  );
}
