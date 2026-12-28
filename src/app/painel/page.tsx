import { ArrowLeft, Clock, Info, MessageSquareReply, MessageSquareText, Radio } from "lucide-react";
import Link from "next/link";
import { Fatias } from "@/componentes/painel/Fatias";
import { Filtro } from "@/componentes/painel/Moldura";
import { Estrelas, Numero, Tipo, Topo, Tracos } from "@/componentes/painel/Pecas";
import { Responder } from "@/componentes/painel/Responder";
import { abrir, contar, listar, type Aberta, type Contagem, type Situacao } from "@/lib/mensagens";
import { pessoas, resumo } from "@/lib/numeros";
import { painelAberto } from "@/lib/painel";
import { diaEHora, diaMes, duracao, haQuanto, iniciais } from "@/lib/quando";
import { ASSUNTOS, TIPOS_DE_MENSAGEM, type TipoDeMensagem } from "@/lib/validar";

const ABAS: { chave: Situacao; nome: string }[] = [{ chave: "nova", nome: "Novas" }, { chave: "respondida", nome: "Respondidas" }, { chave: "resolvida", nome: "Resolvidas" }];
const NOME_DA_TELA: Record<string, string> = { "/": "Início", "/nos-dois": "Nós dois", "/minha-meta": "Minha meta", "/ranking": "Ranking", "/trofeus": "Troféus", "/entrar": "Entrar", "/criar-conta": "Criar conta", "/convite": "Convite", "/confirmar": "Código", "/recuperar": "Senha nova" };
const tela = (t: string) => NOME_DA_TELA[t] ?? t;
type Busca = Record<string, string | string[] | undefined>;

export default async function Entrada({ searchParams }: { searchParams: Promise<Busca> }) {
  if (!(await painelAberto())) return null;
  const p = await searchParams;
  const um = (c: string) => (typeof p[c] === "string" ? (p[c] as string) : "");
  const situacao = ABAS.find((a) => a.chave === um("aba"))?.chave ?? "nova";
  const tipo = Object.hasOwn(TIPOS_DE_MENSAGEM, um("tipo")) ? (um("tipo") as TipoDeMensagem) : null;
  const q = um("q").slice(0, 100);
  const [lista, c, r, agora] = await Promise.all([listar({ situacao, tipo, busca: q }), contar(), resumo(), pessoas({ filtro: "agora", limite: 4 })]);
  const escolhida = um("m");
  const m = await abrir(escolhida || lista[0]?.id || "");
  const link = (muda: Record<string, string | null>) => {
    const novo = new URLSearchParams(Object.entries({ aba: situacao === "nova" ? "" : situacao, tipo: tipo ?? "", q, ...muda }).filter((x): x is [string, string] => Boolean(x[1])));
    return `/painel${novo.size ? `?${novo}` : ""}`;
  };
  const total = { nova: c.nova, respondida: c.respondida, resolvida: c.resolvida };
  const tempo = c.horas === null ? null : duracao(c.horas);
  return (
    <div className={`pn-entrada${escolhida ? " is-lendo" : ""}`}>
      <Topo titulo="Caixa de entrada" sub={`${c.semana} ${c.semana === 1 ? "mensagem" : "mensagens"} nesta semana`}>
        {q && <Link className="pn-claro" href={link({ q: null })}>Limpar “{q}”</Link>}
        <Filtro atual={link({})} opcoes={[{ nome: "Todos os tipos", para: link({ tipo: null }) }, ...Object.entries(TIPOS_DE_MENSAGEM).map(([t, nome]) => ({ nome, para: link({ tipo: t }) }))]} />
      </Topo>
      <section className="pn-coluna" aria-label="Mensagens">
        <Fatias nome="Situação" atual={situacao} opcoes={ABAS.map((a) => ({ chave: a.chave, para: link({ aba: a.chave === "nova" ? null : a.chave }), texto: <>{a.nome} <small>{total[a.chave]}</small></> }))} />
        <ul className="pn-lista" key={`${situacao}${tipo}${q}`}>
          {lista.map((x) => (
            <li key={x.id}>
              <Link href={link({ m: x.id })} scroll={false} aria-current={x.id === m?.id ? "true" : undefined}>
                <span className="pn-rosto">{iniciais(x.nome)}</span>
                <b>{x.nome ?? "Sem conta"}</b>
                <time dateTime={x.em.toISOString()}>{haQuanto(x.em)}</time>
                <p>{x.texto || "Sem comentário"}</p>
                {x.dias ? <span className="pn-dias" title="Dias de uso nas últimas duas semanas">{x.dias.map((d, i) => <i key={i} className={d ? "is-cheio" : ""} />)}</span> : <span className="pn-dias" />}
                {x.nota ? <Estrelas nota={x.nota} /> : <Tipo de={x.tipo} />}
              </Link>
            </li>
          ))}
          {lista.length === 0 && <li className="pn-vazio">{q || tipo ? "Nada com esse filtro." : situacao === "nova" ? "Nenhuma mensagem nova. Quando alguém contar um problema ou uma ideia, aparece aqui." : "Nada por aqui ainda."}</li>}
        </ul>
        <Link href="/painel/pessoas" className="pn-andando">
          <Radio aria-hidden /><b>{r.agora === 0 ? "Ninguém usando agora" : r.agora === 1 ? "1 pessoa usando agora" : `${r.agora} pessoas usando agora`}</b><span>{r.hoje} hoje</span>
          <i><i style={{ width: `${r.hoje ? Math.min(100, (r.agora / r.hoje) * 100) : 0}%` }} /></i>
        </Link>
      </section>
      <div className="pn-leitura">
        <Link className="pn-voltar" href={link({ m: null })}><ArrowLeft aria-hidden /> Mensagens</Link>
        {m ? <Mensagem key={`lendo-${m.id}`} m={m} c={c} /> : <section className="pn-cartao pn-vazio is-alto"><MessageSquareText aria-hidden />Escolha uma mensagem para ler.</section>}
        <section className="pn-numeros" aria-label="Últimos 30 dias">
          <Numero icone={<MessageSquareText aria-hidden className="is-azul" />} nome="Mensagens" valor={c.mes}>em 30 dias</Numero>
          <Numero icone={<MessageSquareReply aria-hidden className="is-verde" />} nome="Atendidas" valor={c.mesRespondidas} un={`/ ${c.mes}`}><Tracos de={Math.min(8, Math.max(1, c.mes))} cheios={c.mes ? Math.round((c.mesRespondidas / c.mes) * Math.min(8, c.mes)) : 0} /></Numero>
          <Numero icone={<Clock aria-hidden className="is-laranja" />} nome="Tempo de resposta" valor={tempo?.n ?? "–"} un={tempo?.un}>{tempo ? "em média" : "sem respostas"}</Numero>
        </section>
        <section className="pn-cartao">
          <h2>Usando agora <span>{agora.length} de {r.agora}</span><Link href="/painel/pessoas">Ver todas</Link></h2>
          <table className="pn-tabela">
            <thead><tr><th>Pessoa</th><th>Casal</th><th>Conta desde</th><th>Situação</th></tr></thead>
            <tbody>
              {agora.map((x) => <tr key={x.id}><td><b>{x.nome}</b></td><td>{x.comPar ? "Com par" : "Sem par"}</td><td>{diaMes(x.desde)}</td><td><span className="pn-pilula is-bem">Agora</span></td></tr>)}
              {agora.length === 0 && <tr><td colSpan={4} className="pn-vazio">Ninguém com o Juntô aberto neste momento.</td></tr>}
            </tbody>
          </table>
        </section>
        {m && <Responder key={m.id} id={m.id} para={m.email} nome={m.nome ?? "a pessoa"} situacao={m.situacao} conferido={m.conferido} />}
      </div>
    </div>
  );
}

function Mensagem({ m, c }: { m: Aberta; c: Contagem }) {
  const maior = Math.max(1, ...c.telas.map((t) => t.n));
  return (
    <section className="pn-cartao pn-mensagem">
      <h2><MessageSquareText aria-hidden className="is-azul" />{m.nome ?? "Sem conta"} <Tipo de={m.tipo} /><span>{diaEHora(m.em)}</span></h2>
      <div className="pn-mesa">
        <article className="pn-folha">
          {m.nota && <p><Estrelas nota={m.nota} /></p>}
          <p>{m.texto || "Sem comentário."}</p>
          {m.escolhas.length > 0 && <ul className="pn-marcou" aria-label={m.nota! >= 4 ? "Do que mais gosta" : "O que precisa melhorar"}>{m.escolhas.map((e) => <li key={e} className="pn-selo">{ASSUNTOS[e]}</li>)}</ul>}
          {(m.prints > 0 || m.video) && (
            <ul className="pn-anexos">
              {Array.from({ length: m.prints }, (_, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <li key={i}><a href={`/painel/print/${m.id}/${i}`} target="_blank" rel="noreferrer"><img src={`/painel/print/${m.id}/${i}`} alt={`Print ${i + 1}, abrir maior`} /></a></li>
              ))}
              {m.video && <li className="is-video"><video src={`/painel/video/${m.id}`} controls playsInline preload="metadata" aria-label="Vídeo enviado" /></li>}
            </ul>
          )}
          {m.fora && <small>Parte dos anexos ficou só no Gmail do Juntô.</small>}
        </article>
        {m.respostas.map((r) => <article key={r.id} className="pn-folha is-minha"><small>Você respondeu, {diaEHora(r.em)}</small><p>{r.texto}</p></article>)}
      </div>
      <div className="pn-telas">
        <h3>Telas mais citadas</h3>
        {c.telas.map((t) => <p key={t.tela} className={t.tela === (m.tela ?? "Não informada") ? "is-esta" : ""}><span>{tela(t.tela)}</span><i><i style={{ width: `${(t.n / maior) * 100}%` }} /></i><b>{t.n}</b></p>)}
      </div>
      <div className="pn-detalhe">
        <span className="pn-selo is-ideia-azul"><Info aria-hidden />{m.nota ? "Aparelho" : "Onde aconteceu"}</span>
        {!m.nota && <h3>{m.tela ? tela(m.tela) : "Tela não informada"}</h3>}
        <p>{m.aparelho}</p>
        {m.codigo && <p>Código do erro: <code>{m.codigo}</code></p>}
        {m.navegador && <details><summary>Navegador</summary><p>{m.navegador}</p></details>}
      </div>
    </section>
  );
}
