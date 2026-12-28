import { MessageSquareText, Star, ThumbsUp, Wrench } from "lucide-react";
import Link from "next/link";
import { Estrelas, Numero, Topo } from "@/componentes/painel/Pecas";
import { avaliacoes, notas, type Notas } from "@/lib/avaliacao";
import { painelAberto } from "@/lib/painel";
import { haQuanto, iniciais } from "@/lib/quando";
import { ASSUNTOS } from "@/lib/validar";

export default async function Avaliacoes({ searchParams }: { searchParams: Promise<{ n?: string | string[] }> }) {
  if (!(await painelAberto())) return null;
  const { n } = await searchParams;
  const nota = typeof n === "string" && /^[1-5]$/.test(n) ? Number(n) : null;
  const [r, lista] = await Promise.all([notas(), avaliacoes(nota)]);
  const maior = Math.max(1, ...r.por);
  return (
    <div className="pn-pagina">
      <Topo titulo="Avaliações" sub={r.total === 1 ? "1 pessoa avaliou" : `${r.total} pessoas avaliaram`} />
      <section className="pn-numeros">
        <Numero icone={<Star aria-hidden className="is-laranja" />} nome="Nota média" valor={r.media === null ? "–" : r.media.toFixed(1).replace(".", ",")} un="/ 5">{r.media !== null && <Estrelas nota={Math.round(r.media)} />}</Numero>
        <Numero icone={<ThumbsUp aria-hidden className="is-verde" />} nome="Deram 4 ou 5" valor={r.total ? `${Math.round(((r.por[0] + r.por[1]) / r.total) * 100)}%` : "–"}>{r.total ? `${r.por[0] + r.por[1]} de ${r.total}` : "sem avaliações"}</Numero>
        <Numero icone={<MessageSquareText aria-hidden className="is-azul" />} nome="Responderam ao convite" valor={r.total} un={`/ ${Math.max(r.total, r.pediram)}`} />
      </section>
      <div className="pn-tres">
        <section className="pn-cartao">
          <h2>Notas</h2>
          <ul className="pn-notas">
            {r.por.map((q, i) => <li key={i}><Link href={nota === 5 - i ? "/painel/avaliacoes" : `/painel/avaliacoes?n=${5 - i}`} aria-current={nota === 5 - i ? "true" : undefined}><span>{5 - i} <Star aria-hidden /></span><i><i style={{ width: `${(q / maior) * 100}%` }} /></i><b>{q}</b></Link></li>)}
          </ul>
        </section>
        <Assuntos titulo="Do que mais gostam" icone={<ThumbsUp aria-hidden className="is-verde" />} lista={r.gostam} />
        <Assuntos titulo="O que precisa melhorar" icone={<Wrench aria-hidden className="is-laranja" />} lista={r.melhorar} />
      </div>
      <section className="pn-cartao">
        <h2>{nota ? `Com ${nota} ${nota === 1 ? "estrela" : "estrelas"}` : "O que disseram"}{nota && <Link href="/painel/avaliacoes">Ver todas</Link>}</h2>
        <ul className="pn-falas">
          {lista.map((a) => (
            <li key={a.id}><Link href={`/painel?m=${a.id}`}>
              <span className="pn-rosto">{iniciais(a.nome)}</span>
              <div><p><b>{a.nome}</b><Estrelas nota={a.nota} />{a.respondida && <span className="pn-pilula is-bem">Respondida</span>}</p>{a.texto && <p>{a.texto}</p>}{a.escolhas.length > 0 && <small>{a.escolhas.map((e) => ASSUNTOS[e]).join(", ")}</small>}</div>
              <time dateTime={a.em.toISOString()}>{haQuanto(a.em)}</time>
            </Link></li>
          ))}
          {lista.length === 0 && <li className="pn-vazio">{nota ? "Ninguém deu essa nota." : "Nenhuma avaliação ainda. O Juntô pergunta depois de uma semana de uso."}</li>}
        </ul>
      </section>
    </div>
  );
}

function Assuntos({ titulo, icone, lista }: { titulo: string; icone: React.ReactNode; lista: Notas["gostam"] }) {
  const maior = Math.max(1, ...lista.map((x) => x.n));
  return (
    <section className="pn-cartao">
      <h2>{icone}{titulo}</h2>
      {lista.length ? <ul className="pn-notas is-larga">{lista.slice(0, 5).map((x) => <li key={x.assunto}><span>{ASSUNTOS[x.assunto]}</span><i><i style={{ width: `${(x.n / maior) * 100}%` }} /></i><b>{x.n}</b></li>)}</ul> : <p className="pn-vazio">Ninguém marcou ainda.</p>}
    </section>
  );
}
