import type { Metadata } from "next";
import { Minus, Plus } from "lucide-react";
import Link from "next/link";
import { Avisos } from "@/componentes/Avisos";
import { Caminho } from "@/componentes/Caminho";
import { Documentos } from "@/componentes/Documento";
import { Conta } from "@/componentes/Conta";
import { Convidar } from "@/componentes/Convite";
import { Divisao } from "@/componentes/Divisao";
import { Dinheiro } from "@/componentes/Dinheiro";
import { Filtro, Indice } from "@/componentes/Indice";
import { TabelaDeRegistros } from "@/componentes/Site";
import { Lembrete } from "@/componentes/Lembrete";
import { Objetivo } from "@/componentes/Objetivo";
import { Provocar } from "@/componentes/Provocar";
import { SuaCor } from "@/componentes/SuaCor";
import { Seguranca } from "@/componentes/Seguranca";
import { cartelaAtual, todasAsMarcas, ultimosRegistros } from "@/lib/cartelas";
import { dadosDaConta } from "@/lib/contas";
import { conviteDe } from "@/lib/convites";
import { corDe } from "@/lib/cores";
import { dadosProvocar, lembreteDe, minhasProvocacoes, objetivoAtual } from "@/lib/jogo";
import { marcos } from "@/lib/caminho";
import { bilhetes } from "@/lib/bilhetes";
import { albuns, type Bilhete, type Marco } from "@/lib/marcos";
import { temCofre } from "@/lib/cofre";
import { ultimaCopia } from "@/lib/copias";
import { conferencias, rendimentos, retiradas } from "@/lib/dinheiro";
import { andamentoDoPrazo, fraseDoPrazo, fraseDoRitmo } from "@/lib/prazo";
import { dadosDaDivisao, emReais } from "@/lib/partes";
import { movimentos, paraObjetivo, saldo } from "@/lib/pote";
import { lerFiltro, linhaDoTempo } from "@/lib/registros";
import { fraseDaPrevisao, hojeAqui, nomeDoMes, prever, reais } from "@/lib/regras";
import { casal } from "@/lib/sessao";

export const metadata: Metadata = { title: "Nós dois" };

const quando = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
});

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** De 5 em 5, para cima: é assim que as bolinhas somam. */
function frasePorSemana(partes: [number, number], lado: number, par: string) {
  const [minha, dele] = [partes[lado - 1], partes[2 - lado]].map((v) => reais(Math.ceil(v / 5) * 5));
  return minha === dele ? `São ${minha} para cada um.` : `São ${minha} para você e ${dele} para ${par}.`;
}

export default async function Pagina({ searchParams }: { searchParams: Promise<{ mes?: string | string[]; quem?: string | string[] }> }) {
  const filtro = lerFiltro(await searchParams);
  const { eu, par, pessoas } = await casal();
  const [cartelas, registros, marcas, objetivo, provocar, minhas, lembrete, conta, saidas, contadas, fotos, rendeu, cartas, copia, convite] = await Promise.all([
    Promise.all(pessoas.map((p) => (p ? cartelaAtual(p.id) : null))), ultimosRegistros(eu.casal), todasAsMarcas(eu.casal), objetivoAtual(eu.casal),
    dadosProvocar(eu, par), minhasProvocacoes(eu.id), lembreteDe(eu.id), dadosDaConta(eu.id),
    retiradas(eu.casal), conferencias(eu.casal), marcos(eu.casal), rendimentos(eu.casal), bilhetes(eu), ultimaCopia(), par ? null : conviteDe(eu.casal),
  ]);
  const hoje = hojeAqui();
  const juntos = marcas.reduce((a, m) => a + m.valor, 0);
  const mexeu = movimentos(saidas, rendeu);
  const guardadoParaEle = paraObjetivo(juntos, objetivo?.base ?? 0, mexeu);
  const noPote = saldo(juntos, mexeu);
  const doPrazo = objetivo?.prazo && andamentoDoPrazo(objetivo.prazo, objetivo.valor, guardadoParaEle, hoje);
  const fraseDaData = doPrazo && fraseDoPrazo(doPrazo, objetivo.prazo!.ate);
  const somar = (l: { valor: number }[]) => l.reduce((a, x) => a + x.valor, 0);
  const nomeDe = (lado: number) => pessoas[lado - 1]?.nome ?? "Seu par";
  const dia = (d: string) => `${Number(d.slice(8))} de ${MESES[Number(d.slice(5, 7)) - 1]}${d.startsWith(hoje.slice(0, 4)) ? "" : ` de ${d.slice(0, 4)}`}`;
  const foto = (m: Marco) => ({ id: m.id, parte: m.parte, foto: m.foto, frase: m.frase, dono: m.lado, quem: nomeDe(m.lado), quando: dia(m.dia) });
  const carta = (b: Bilhete) => ({ id: b.id, parte: b.parte, meu: b.de === eu.lado, texto: b.texto, lido: b.lido, quem: nomeDe(b.de), quando: dia(b.dia) });
  const ultima = contadas.at(-1);
  // Guardar e retirar na mesma linha do tempo.
  const linhas = [
    ...registros.map((r) => ({ id: `b${r.id}`, dono: r.lado, valor: r.valor, quando: r.quando, motivo: null, rendeu: false })),
    ...[...saidas].reverse().map((s) => ({ id: `r${s.id}`, dono: s.lado, valor: s.valor, quando: new Date(`${s.dia}T${s.hora}:59-03:00`), motivo: s.motivo, rendeu: false })),
    ...[...rendeu].reverse().map((s) => ({ id: `n${s.id}`, dono: s.lado, valor: s.valor, quando: new Date(`${s.dia}T${s.hora}:59-03:00`), motivo: null, rendeu: true })),
  ].sort((a, b) => b.quando.getTime() - a.quando.getTime()).slice(0, 15);
  // No computador, a tabela mostra os mais recentes ou um mês inteiro.
  const tudo = linhaDoTempo(marcas, saidas, rendeu);
  const meses = [...new Set(tudo.map((l) => l.dia.slice(0, 7)))].map((m): [string, string] => [m, nomeDoMes(m)]);
  const filtradas = tudo.filter((l) => (!filtro.mes || l.dia.startsWith(filtro.mes)) && (!filtro.quem || l.lado === filtro.quem));
  const nomes: [string, string] = [nomeDe(1), nomeDe(2)];
  const existe = (...l: [boolean, string, string][]) => l.filter(([sim]) => sim).map(([, id, nome]): [string, string] => [id, nome]);
  return (
    <>
      <Indice grupos={[
        existe([!par, "convite", "Chamar o seu par"], [true, "objetivo", "Nossa meta"], [objetivo !== null, "divisao", "A parte de cada um"], [objetivo !== null, "caminho", "O caminho até lá"], [tudo.length > 0, "registros", "Registros"], [marcas.length > 0, "dinheiro", "Dinheiro de verdade"], [true, "cartelas", "As cartelas"]),
        existe([Boolean(process.env.VAPID_PUBLICA), "avisos", "Avisos e lembrete"], [true, "cor", "Sua cor"], [true, "conta", "Sua conta"], [true, "relatorios", "Relatórios"]),
      ]} />
      <div className="cf-corpo">
      {!par && <Convidar convite={convite} />}
      <Objetivo
        dupla={{ lado: eu.lado, par: par?.nome ?? null }}
        dados={objetivo && { nome: objetivo.nome, valor: objetivo.valor, foto: objetivo.foto, guardado: guardadoParaEle, prazo: objetivo.prazo?.ate ?? null }}
        plano={fraseDaData && doPrazo ? {
          tipo: doPrazo.tipo, frase: fraseDaData, ritmo: fraseDoRitmo(doPrazo),
          cada: par && doPrazo.porSemana && !doPrazo.acaba ? frasePorSemana(emReais(doPrazo.porSemana, objetivo!.parte1), eu.lado, par.nome) : null,
        } : null}
        previsao={objetivo && marcas.length > 0 ? fraseDaPrevisao(prever(marcas, objetivo.valor - guardadoParaEle, hoje), hoje, "vocês chegam lá") : null}
      />
      {objetivo && <Divisao dados={dadosDaDivisao(objetivo, marcas, mexeu, guardadoParaEle, eu.lado, par?.nome ?? null)} />}
      {objetivo && (
        <Caminho
          objetivo={{ nome: objetivo.nome, base: objetivo.base, valor: objetivo.valor, guardado: guardadoParaEle, fotos: fotos.filter((m) => m.base === objetivo.base).map(foto), cartas: cartas.filter((c) => c.base === objetivo.base).map(carta) }}
          par={par?.nome ?? null}
          anteriores={albuns(fotos.filter((m) => m.base < objetivo.base), cartas.filter((c) => c.base < objetivo.base)).map((a) => ({ base: a.base, objetivo: a.objetivo, fotos: a.fotos.map(foto), cartas: a.bilhetes.map(carta) }))}
        />
      )}
      {tudo.length > 0 && (
        <section className="cf-so-site cf-bloco" id="registros">
          <div className="cf-bloco-topo">
            <h2 className="ct-h2">Registros</h2>
            <Filtro mes={filtro.mes} quem={filtro.quem} meses={meses} nomes={nomes} />
            <a className="cf-link" href="/copia" download>Baixar planilha</a>
          </div>
          <TabelaDeRegistros linhas={filtro.mes ? filtradas : filtradas.slice(0, 15)} nomes={nomes} />
          {!filtro.mes && filtradas.length > 15 && <p className="ct-kpi-pe">São os 15 mais recentes. Escolha um mês para ver todos os dele.</p>}
        </section>
      )}
      {marcas.length > 0 && (
        <Dinheiro
          saldo={noPote} guardado={juntos} retirado={somar(saidas)} quantas={saidas.length}
          rendeu={somar(rendeu)} quantosRendimentos={rendeu.length} rendimentos={rendeu.slice(-3).reverse().map((s) => ({ id: s.id, dono: s.lado, quem: nomeDe(s.lado), valor: s.valor, quando: dia(s.dia) }))}
          retiradas={saidas.slice(-5).reverse().map((s) => ({ id: s.id, dono: s.lado, quem: nomeDe(s.lado), valor: s.valor, motivo: s.motivo, quando: dia(s.dia) }))}
          ultima={ultima ? { quem: nomeDe(ultima.lado), valor: ultima.valor, esperado: ultima.esperado, quando: dia(ultima.dia), desteMes: ultima.dia.startsWith(hoje.slice(0, 7)) } : null}
          objetivo={objetivo && { nome: objetivo.nome, tevePassados: objetivo.base > 0 }}
        />
      )}
      <ul className="cf-dupla" id="cartelas">
        {pessoas.map((p, i) => {
          if (!p || (p.id !== eu.id && !par)) return null;
          const c = cartelas[i];
          const guardado = c?.bolinhas.reduce((a, b) => a + (b.marcada ? b.valor : 0), 0) ?? 0;
          return (
            <li key={p.id} className={`ct-cartao cf-pessoa p${i + 1}`}>
              <h2 className="ct-h2">{p.nome}</h2>
              {c ? (
                <>
                  <p><span className="ct-kpi-valor">{reais(guardado)}</span></p>
                  <span className="cf-barra" aria-hidden><i style={{ width: `${(guardado / c.meta) * 100}%` }} /></span>
                  <p className="ct-kpi-pe">{Math.floor((guardado / c.meta) * 100)}% da cartela atual, que é de {reais(c.meta)}</p>
                  <Link className="cf-link" href={p.id === eu.id ? "/" : "/nos-dois/cartela"}>{p.id === eu.id ? "Abrir minha cartela" : `Ver a cartela de ${p.nome}`}</Link>
                </>
              ) : (
                <p>Ainda não montou a cartela.</p>
              )}
              {provocar && p.id !== eu.id && (
                <>
                  <Provocar {...provocar} />
                  {minhas.ultima && <p className="ct-kpi-pe">Sua última: “{minhas.ultima.texto}” {minhas.ultima.vista ? "Já foi vista." : "Ainda não foi vista."}</p>}
                </>
              )}
            </li>
          );
        })}
      </ul>

      {process.env.VAPID_PUBLICA && <Avisos chave={process.env.VAPID_PUBLICA} par={par?.nome ?? "seu par"} />}
      {process.env.VAPID_PUBLICA && <Lembrete atual={lembrete} />}
      <SuaCor lado={eu.lado} minha={corDe(eu.cor)} doPar={corDe(par?.cor)} par={par?.nome ?? null} />
      <Conta nome={conta.nome} sobrenome={conta.sobrenome} email={conta.email} dono={conta.dono} />
      <Seguranca temCodigo={conta.email ? null : conta.temCodigo} copia={temCofre() ? { ultima: copia && dia(copia.dia) } : null} />
      <section className="ct-cartao is-claro cf-so-fone">
      <h2 className="ct-h2">Últimos registros</h2>
      {linhas.length === 0 ? (
        <p>Nada marcado ainda. Quem começa?</p>
      ) : (
        <ol className="cf-registros">
          {linhas.map((r) => (
            <li key={r.id}>
              <span className={`cf-bola${r.rendeu ? " is-ouro" : ""}`} aria-hidden>{r.rendeu ? <Plus /> : r.motivo === null ? r.valor : <Minus />}</span>
              <span className="cf-fato"><b className={`cf-quem p${r.dono}`}>{nomeDe(r.dono)}</b> {r.rendeu ? <>anotou {reais(r.valor)} que rendeu</> : r.motivo === null ? <>guardou {reais(r.valor)}</> : <>retirou {reais(r.valor)}: {r.motivo}</>}</span>
              <time dateTime={r.quando.toISOString()}>{quando.format(r.quando)}</time>
            </li>
          ))}
        </ol>
      )}
      </section>
      <Documentos />
      </div>
    </>
  );
}
