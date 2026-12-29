import { Heart, Radio, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { Fatias } from "@/componentes/painel/Fatias";
import { Numero, Topo } from "@/componentes/painel/Pecas";
import { pessoas, resumo } from "@/lib/numeros";
import { painelAberto } from "@/lib/painel";
import { diaMes, haQuanto, iniciais } from "@/lib/quando";

const FILTROS = { agora: "Usando agora", novas: "Novas", sozinhas: "Sem par" } as const;

export default async function Pessoas({ searchParams }: { searchParams: Promise<{ f?: string | string[]; q?: string | string[] }> }) {
  if (!(await painelAberto())) return null;
  const p = await searchParams;
  const f = typeof p.f === "string" && Object.hasOwn(FILTROS, p.f) ? (p.f as keyof typeof FILTROS) : undefined;
  const q = typeof p.q === "string" ? p.q.slice(0, 100) : "";
  const [r, lista] = await Promise.all([resumo(), pessoas({ filtro: f, busca: q })]);
  const n = { agora: r.agora, novas: r.novas, sozinhas: r.sozinhas };
  const ir = (x?: string) => { const b = new URLSearchParams({ ...(x && { f: x }), ...(q && { q }) }); return `/painel/pessoas${b.size ? `?${b}` : ""}`; };
  return (
    <div className="pn-pagina">
      <Topo titulo="Pessoas" sub={`${r.pessoas} contas em ${r.casais} casais`}>{q && <Link className="pn-claro" href={f ? `/painel/pessoas?f=${f}` : "/painel/pessoas"}>Limpar “{q}”</Link>}</Topo>
      <section className="pn-numeros is-quatro">
        <Numero icone={<Radio aria-hidden className="is-azul" />} nome="Usando agora" valor={r.agora}>{r.hoje} hoje</Numero>
        <Numero icone={<Users aria-hidden className="is-verde" />} nome="Contas" valor={r.pessoas} />
        <Numero icone={<Heart aria-hidden className="is-rosa" />} nome="Casais completos" valor={r.completos} un={`/ ${r.casais}`} />
        <Numero icone={<UserPlus aria-hidden className="is-roxo" />} nome="Contas novas" valor={r.novas}>em 7 dias</Numero>
      </section>
      <Fatias nome="Filtro" atual={f || "todas"} opcoes={[{ chave: "todas", para: ir(), texto: <>Todas <small>{r.pessoas}</small></> }, ...(Object.keys(FILTROS) as (keyof typeof FILTROS)[]).map((x) => ({ chave: x, para: ir(x), texto: <>{FILTROS[x]} <small>{n[x]}</small></> }))]} />
      <section className="pn-cartao">
        <table className="pn-tabela">
          <thead><tr><th>Pessoa</th><th>Casal</th><th>Conta desde</th><th>Último uso</th></tr></thead>
          <tbody>
            {lista.map((x) => (
              <tr key={x.id}><td><Link href={`/painel/pessoas/${x.id}`}><span className="pn-rosto">{iniciais(x.nome)}</span><b>{x.nome}</b></Link></td><td>{x.comPar ? "Com par" : "Sem par"}</td><td>{diaMes(x.desde)}</td>
                <td>{x.agora ? <span className="pn-pilula is-bem">Agora</span> : x.visto ? haQuanto(x.visto) : "Ainda não medido"}</td></tr>
            ))}
            {lista.length === 0 && <tr><td colSpan={4} className="pn-vazio">Ninguém aqui.</td></tr>}
          </tbody>
        </table>
      </section>
      {lista.length === 100 && <p className="pn-nota">Mostrando as 100 mais recentes. Use a busca para achar outras.</p>}
      <p className="pn-nota">Toque numa pessoa para ajudar a entrar, convidar o par ou excluir. O painel não mostra valores, metas, bilhetes nem fotos dos casais.</p>
    </div>
  );
}
