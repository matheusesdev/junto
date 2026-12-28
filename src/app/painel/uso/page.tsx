import { Repeat2, Sparkles, Users } from "lucide-react";
import { Numero, Topo } from "@/componentes/painel/Pecas";
import { resumo, uso } from "@/lib/numeros";
import { painelAberto } from "@/lib/painel";

const dia = (d: string) => `${Number(d.slice(8))}/${Number(d.slice(5, 7))}`;

export default async function Uso() {
  if (!(await painelAberto())) return null;
  const [u, r] = await Promise.all([uso(), resumo()]);
  const maior = Math.max(1, ...u.dias.map((d) => d.pessoas));
  const parte = (n: number) => (u.total ? Math.round((n / u.total) * 100) : 0);
  return (
    <div className="pn-pagina">
      <Topo titulo="Uso" sub="Últimos 30 dias" />
      <section className="pn-numeros">
        <Numero icone={<Users aria-hidden className="is-azul" />} nome="Pessoas hoje" valor={r.hoje} un={`/ ${r.pessoas}`} />
        <Numero icone={<Repeat2 aria-hidden className="is-verde" />} nome="Continuam usando" valor={u.antigas ? `${Math.round((u.voltaram / u.antigas) * 100)}%` : "–"}>{u.antigas ? `${u.voltaram} de ${u.antigas} com mais de 7 dias` : "ninguém tem 7 dias ainda"}</Numero>
        <Numero icone={<Sparkles aria-hidden className="is-roxo" />} nome="Contas novas" valor={r.novas}>em 7 dias</Numero>
      </section>
      <section className="pn-cartao">
        <h2>Pessoas por dia <span>O número mais alto foi {maior === 1 && !u.dias.some((d) => d.pessoas) ? 0 : maior}</span></h2>
        <ol className="pn-barras">
          {u.dias.map((d, i) => <li key={d.dia} tabIndex={0} aria-label={`${dia(d.dia)}: ${d.pessoas} pessoas, ${d.novas} contas novas`}><i style={{ height: `${(d.pessoas / maior) * 100}%` }} />{(i % 7 === 1 || i === 29) && <small>{i === 29 ? "hoje" : dia(d.dia)}</small>}<span aria-hidden><b>{dia(d.dia)}</b>{d.pessoas} {d.pessoas === 1 ? "pessoa" : "pessoas"}{d.novas > 0 && <>, {d.novas} {d.novas === 1 ? "conta nova" : "contas novas"}</>}</span></li>)}
        </ol>
      </section>
      <section className="pn-cartao">
        <h2>O que os casais usam <span>de {u.total} casais</span></h2>
        <ul className="pn-funcoes">{u.funcoes.map((f) => <li key={f.nome}><span>{f.nome}</span><i><i style={{ width: `${parte(f.n)}%` }} /></i><b>{f.n}</b><small>{parte(f.n)}%</small></li>)}</ul>
      </section>
      <p className="pn-nota">Conta quantos casais já usaram cada parte, sem mostrar quem são nem quanto guardaram. A contagem de pessoas por dia começou junto com este painel.</p>
    </div>
  );
}
