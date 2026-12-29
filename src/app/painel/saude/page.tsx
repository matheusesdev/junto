import { Archive, Bug, Clock, Database, Mail } from "lucide-react";
import { Topo, Tracos } from "@/componentes/painel/Pecas";
import { saude, tudoBem } from "@/lib/numeros";
import { painelAberto } from "@/lib/painel";
import { diaEHora, haQuanto } from "@/lib/quando";

const MB = 1024 * 1024, BANCO = 500 * MB;

export default async function Saude() {
  if (!(await painelAberto())) return null;
  const s = await saude();
  const bem = tudoBem(s), cheio = s.banco / BANCO;
  const itens = [
    { nome: "Site", bem: bem.erros, icone: <Bug aria-hidden className="is-rosa" />, valor: bem.erros ? "Sem erros nas últimas 24 horas" : `${s.errosNoDia} ${s.errosNoDia === 1 ? "tipo de erro" : "tipos de erro"} nas últimas 24 horas` },
    { nome: "Tarefas automáticas", bem: bem.sinal, icone: <Clock aria-hidden className="is-laranja" />, valor: s.sinal ? `Último sinal ${haQuanto(s.sinal)}` : "Nenhum sinal ainda" },
    { nome: "Cópia de segurança", bem: bem.copia, icone: <Archive aria-hidden className="is-verde" />, valor: s.copia ? `${diaEHora(s.copia)}, ${(s.copiaBytes! / MB).toFixed(1).replace(".", ",")} MB` : "Nenhuma ainda" },
    { nome: "E-mails", bem: bem.emails, icone: <Mail aria-hidden className="is-azul" />, valor: `${s.emails} de ${s.limite} nas últimas 24 horas${s.emailFalhou ? `. O último que não saiu foi ${haQuanto(s.emailFalhou)}` : ""}`, parte: s.emails / s.limite },
    { nome: "Espaço do banco", bem: cheio < 0.8, icone: <Database aria-hidden className="is-roxo" />, valor: `${Math.round(s.banco / MB)} de 500 MB`, parte: cheio },
  ];
  const ruins = itens.filter((i) => !i.bem).length;
  return (
    <div className="pn-pagina">
      <Topo titulo="Saúde" sub={ruins ? `${ruins} ${ruins === 1 ? "item precisa" : "itens precisam"} de atenção` : "Tudo funcionando"} />
      <ul className="pn-saude">
        {itens.map((i) => (
          <li key={i.nome} className="pn-cartao"><h2>{i.icone}{i.nome}<span className={`pn-pilula ${i.bem ? "is-bem" : "is-atencao"}`}>{i.bem ? "Certo" : "Olhar"}</span></h2><p>{i.valor}</p>{i.parte !== undefined && <Tracos de={24} cheios={Math.ceil(i.parte * 24)} />}</li>
        ))}
      </ul>
      <section className="pn-cartao">
        <h2>Erros <span>últimos 30 dias</span></h2>
        <table className="pn-tabela">
          <thead><tr><th>Tela</th><th>Código</th><th>Vezes</th><th>Última</th></tr></thead>
          <tbody>
            {s.erros.map((e) => <tr key={e.codigo + e.rota}><td><b>{e.rota}</b></td><td><code>{e.codigo}</code></td><td>{e.vezes}</td><td>{haQuanto(e.em)}</td></tr>)}
            {s.erros.length === 0 && <tr><td colSpan={4} className="pn-vazio">Nenhum erro anotado.</td></tr>}
          </tbody>
        </table>
      </section>
      <p className="pn-nota">Quando um e-mail não sai, você também recebe um aviso no celular, se os avisos do Juntô estiverem ligados nele. Para investigar um erro, copie o código e a tela. O detalhe completo fica nos registros da Vercel.</p>
    </div>
  );
}
