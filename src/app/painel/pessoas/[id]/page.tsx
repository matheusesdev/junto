import { ArrowLeft, Heart, UserRound, UserX } from "lucide-react";
import Link from "next/link";
import { Ajudar, ConvidarPar, Excluir } from "@/componentes/painel/Cuidar";
import { Topo } from "@/componentes/painel/Pecas";
import { ficha, type Ficha } from "@/lib/numeros";
import { painelAberto } from "@/lib/painel";
import { diaEHora, diaMes, haQuanto } from "@/lib/quando";

const uso = (x: Ficha) => (x.agora ? "Usando agora" : x.visto ? `Último uso ${haQuanto(x.visto)}` : "Uso ainda não medido");

export default async function Pessoa({ params }: { params: Promise<{ id: string }> }) {
  if (!(await painelAberto())) return null;
  const { id } = await params;
  const x = /^[1-9]\d{0,8}$/.test(id) ? await ficha(Number(id)) : null;
  const voltar = <Link className="pn-claro" href="/painel/pessoas"><ArrowLeft aria-hidden />Todas as pessoas</Link>;
  if (!x) return <div className="pn-pagina"><Topo titulo="Pessoa" sub="">{voltar}</Topo><section className="pn-cartao pn-vazio is-alto"><UserX aria-hidden />Essa conta não existe mais.</section></div>;
  return (
    <div className="pn-pagina">
      <Topo titulo={x.nome} sub={uso(x)}>{voltar}</Topo>
      <div className="pn-fichas">
        <section className="pn-cartao">
          <h2><UserRound aria-hidden className="is-azul" />Conta{x.dono && <span className="pn-pilula is-bem">Cuida do Juntô</span>}</h2>
          <dl className="pn-dados">
            <div><dt>E-mail</dt><dd>{x.email ?? "Sem e-mail"}</dd></div>
            <div><dt>Desde</dt><dd>{diaMes(x.desde)}</dd></div>
          </dl>
          {x.email && <Ajudar id={x.id} />}
        </section>
        <section className="pn-cartao">
          <h2><Heart aria-hidden className="is-rosa" />Casal</h2>
          <dl className="pn-dados">
            <div><dt>Par</dt><dd>{x.par ? <Link href={`/painel/pessoas/${x.par.id}`}>{x.par.nome}</Link> : "Sem par"}</dd></div>
            {!x.par && <div><dt>Convite</dt><dd>{x.convite ? `${x.convite.email ? "Por e-mail" : "Por link"}, até ${diaEHora(x.convite.ate)}` : "Nenhum aberto"}</dd></div>}
          </dl>
          {!x.par && <ConvidarPar key={x.convite?.email} id={x.id} enviado={x.convite?.email ?? null} />}
        </section>
      </div>
      <Excluir key={x.par?.id} id={x.id} nome={x.nome} dono={x.dono} par={x.par} />
      <p className="pn-nota">O painel não mostra valores, metas, bilhetes nem fotos dos casais.</p>
    </div>
  );
}
