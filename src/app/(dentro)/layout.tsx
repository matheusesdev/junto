import type { Viewport } from "next";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Aceite } from "@/componentes/Aceite";
import { Avaliar } from "@/componentes/Avaliar";
import { RenovarAvisos } from "@/componentes/Avisos";
import { Confirmacao } from "@/componentes/Confirmacao";
import { Chave, SoDoCasal } from "@/componentes/DasDuas";
import { Cerimonia } from "@/componentes/Cerimonia";
import { Juntos } from "@/componentes/Juntos";
import { Mascote } from "@/componentes/Mascote";
import { Navegacao, Topo } from "@/componentes/Navegacao";
import { Passeio } from "@/componentes/Passeio";
import { Palco } from "@/componentes/Palco";
import { Abertura, Rodape } from "@/componentes/Site";
import { Surpresas, type Surpresa } from "@/componentes/Surpresas";
import { bolinhasNoPote, situacaoDe, todasAsMarcas, versao } from "@/lib/cartelas";
import { desafios } from "@/lib/desafios";
import { marcos, marcoVisto } from "@/lib/caminho";
import { chegaramA, ordemDo } from "@/lib/marcos";
import { bilhetes } from "@/lib/bilhetes";
import { desafioVisto, rendimentos, retiradas } from "@/lib/dinheiro";
import { horaDeAvaliar } from "@/lib/avaliacao";
import { dadosDaConta } from "@/lib/contas";
import { versaoAceita } from "@/lib/conta";
import { VERSAO } from "@/lib/termos";
import { duplas } from "@/lib/dupla";
import { andamentoDaDupla } from "@/lib/duplas";
import { conviteDe } from "@/lib/convites";
import { faltaPasseio } from "@/lib/passeio";
import { MAXIMO } from "@/lib/fisica";
import { emReais } from "@/lib/partes";
import { apostas, dadosProvocar, faltaVerMes, naoVistas, objetivoAtual, trofeusErguidos } from "@/lib/jogo";
import { andamentoDoPrazo, fraseDoPrazo } from "@/lib/prazo";
import { movimentos, paraObjetivo, saldo } from "@/lib/pote";
import { campeoes, fraseDaPrevisao, hojeAqui, mesAnterior, nomeDoMes, prever, reais } from "@/lib/regras";
import { corDe, estiloDasCores, FUNDO, tons } from "@/lib/cores";
import { casal, usuarioAtual } from "@/lib/sessao";
import { folgaDe, planoDe, quantoGuardar, recadoDoPlano, ritmosDeAgora, type Plano } from "@/lib/ritmo";
import { escolhasDeRitmo } from "@/lib/ritmos";
import { trofeusDe } from "@/lib/trofeus";

/** A barra do celular acompanha o fundo. */
export async function generateViewport(): Promise<Viewport> {
  const cor = corDe((await usuarioAtual())?.cor);
  return { themeColor: cor ? tons(cor, "claro").fundo : FUNDO };
}

export default async function Dentro({ children }: { children: ReactNode }) {
  const { eu, par, pessoas } = await casal();
  const aceita = await versaoAceita(eu.id);
  if (aceita !== VERSAO) return <Aceite antes={aceita} />;
  // Antes dos dados: se algo mudar no meio, a próxima checagem percebe.
  const agora = await versao(eu.casal);
  const hoje = hojeAqui();
  const mesAtual = hoje.slice(0, 7);
  const mesPassado = mesAnterior(mesAtual);
  const [saidas, visto, pote, situacao, marcas, objetivo, provocar, chegaram, faltaMes, premios, erguidos, fotos, marcoJaVisto, rendeu, emDupla, cartas, noPasseio, convite, avaliar, conta, escolhas] = await Promise.all([
    retiradas(eu.casal), desafioVisto(eu.id), bolinhasNoPote(eu.casal, MAXIMO), situacaoDe(eu.id), todasAsMarcas(eu.casal), objetivoAtual(eu.casal),
    dadosProvocar(eu, par), naoVistas(eu), faltaVerMes(eu.id, mesPassado), apostas(eu.casal), trofeusErguidos(eu.id), marcos(eu.casal), marcoVisto(eu.id), rendimentos(eu.casal), duplas(eu.casal), bilhetes(eu), faltaPasseio(eu.id), par ? null : conviteDe(eu.casal), horaDeAvaliar(eu.id), dadosDaConta(eu.id), escolhasDeRitmo(eu.casal),
  ]);
  const partes: [number, number] = [0, 0];
  for (const m of marcas) partes[m.lado - 1] += m.valor;
  const juntos = partes[0] + partes[1];
  const mexeu = movimentos(saidas, rendeu);
  const retirado = saidas.reduce((a, s) => a + s.valor, 0);
  const rendido = rendeu.reduce((a, r) => a + r.valor, 0);
  const trofeus = trofeusDe(marcas, eu.lado, objetivo, mesAtual, mexeu, emDupla);
  const ganhos = trofeus.filter((t) => t.ganhou);

  const surpresas: Surpresa[] = chegaram.map((p) => ({ tipo: "provocacao", qual: p.id, texto: p.texto }));
  const fim = faltaMes && par ? campeoes(marcas, [1, 2], mesAtual, emDupla).find((c) => c.mes === mesPassado) : undefined;
  if (fim) {
    const nome = (lado: number) => (lado === eu.lado ? eu.nome : par!.nome);
    const premio = fim.lider && premios.get(mesPassado)?.premio;
    surpresas.push({
      tipo: "mes", qual: mesPassado, mes: nomeDoMes(mesPassado).toLowerCase().split(" ")[0],
      titulo: fim.lider ? `${nome(fim.lider)} venceu!` : "Deu empate!",
      placar: `Placar final: ${Math.max(...fim.pontos)} a ${Math.min(...fim.pontos)}${fim.lider && fim.pontos[0] === fim.pontos[1] ? ", e ganhou quem foi mais longe na própria meta" : ""}.`,
      premio: premio ? `${nome(3 - fim.lider!)} ${premio}.` : null,
    });
  }

  const dupla = faltaMes && par ? emDupla.get(mesPassado) : undefined;
  if (dupla) {
    const { juntos: soma, bateu, falta } = andamentoDaDupla(marcas, dupla);
    surpresas.push({
      tipo: "mes", dupla: true, qual: mesPassado, mes: nomeDoMes(mesPassado).toLowerCase().split(" ")[0], premio: null,
      titulo: bateu ? "Vocês conseguiram!" : soma >= dupla.meta * 0.8 ? "Foi por pouco!" : "Dessa vez não deu",
      placar: `Juntaram ${reais(soma)} no mês em dupla. ${bateu ? `A meta era ${reais(dupla.meta)}.` : `Faltaram ${reais(falta)} para a meta.`}`,
    });
  }

  const { atual, anterior } = desafios(marcas, hoje);
  // Quem não abriu desde domingo ainda comemora o da semana passada.
  for (const d of [anterior, atual])
    if (par && d?.cumprido && d.semana > visto) surpresas.push({ tipo: "desafio", qual: String(d.semana), texto: d.titulo, passou: d !== atual });

  const noPote = saldo(juntos, mexeu);
  const guardadoParaEle = objetivo && paraObjetivo(juntos, objetivo.base, mexeu);
  const rumo = objetivo && guardadoParaEle! / objetivo.valor;
  const parte = objetivo && chegaramA(guardadoParaEle!, objetivo.valor);
  if (objetivo && parte && ordemDo(objetivo.base, parte) > marcoJaVisto)
    surpresas.push({ tipo: "marco", qual: String(ordemDo(objetivo.base, parte)), texto: objetivo.nome, parte, temFoto: fotos.some((f) => f.base === objetivo.base && f.parte === parte) });
  const ritmos = ritmosDeAgora(escolhas, par ? [1, 2] : [eu.lado]);
  const planos = [1, 2].map((lado) => objetivo && planoDe(objetivo, marcas, mexeu, lado, ritmos[lado - 1], hoje)) as [Plano | null, Plano | null];
  const fraseDaData = objetivo?.prazo && fraseDoPrazo(andamentoDoPrazo(objetivo.prazo, objetivo.valor, guardadoParaEle!, hoje, folgaDe(ritmos)), objetivo.prazo.ate, quantoGuardar(planos, [pessoas[0]?.nome ?? "Seu par", pessoas[1]?.nome ?? "Seu par"]));
  // Um bilhete só aparece depois que chegaram ao ponto dele.
  if (par) for (const c of cartas) if (c.de !== eu.lado && c.chegou && !c.lido) surpresas.push({ tipo: "bilhete", qual: c.id, texto: c.texto!, parte: c.parte, quando: c.dia.split("-").reverse().join("/") });
  const cores = estiloDasCores([corDe(pessoas[0]?.cor), corDe(pessoas[1]?.cor)], corDe(eu.cor));
  return (
    <div className="ct-app cf-app">
      {cores && <style dangerouslySetInnerHTML={{ __html: cores }} />}
      <Navegacao versao={agora} sozinho={!par} nome={eu.nome} />
      <RenovarAvisos />
      <div className="ct-meio">
        <div className="cf-faixa cf-so-site" aria-hidden />
        <Topo />
        <Chave temPar={par !== null} />
        <SoDoCasal>
        <Juntos cores={cores} eu={eu.lado} nomes={[pessoas[0]?.nome ?? "Seu par", pessoas[1]?.nome ?? "Seu par"]} partes={partes} saldo={noPote} retirado={retirado} rendeu={rendido} emDupla={emDupla.has(mesAtual)} {...pote}>
          <Abertura nomes={par && `${pessoas[0]!.nome} e ${pessoas[1]!.nome}`} meta={objetivo && {
            nome: objetivo.nome, valor: objetivo.valor, guardado: guardadoParaEle!, prazo: fraseDaData || null,
            frase: marcas.length > 0 ? fraseDaPrevisao(prever(marcas, objetivo.valor - guardadoParaEle!, hoje), hoje, "vocês chegam lá") : null,
          }} />
          {juntos === 0 ? (
            <p className="ct-sub">Marque a primeira bolinha: ela cai no pote.</p>
          ) : (
            <>
            {retirado + rendido > 0 && <p className="ct-sub">Vocês já guardaram {reais(juntos)}{retirado > 0 && `${rendido ? "," : " e"} usaram ${reais(retirado)}`}{rendido > 0 && ` e o dinheiro rendeu ${reais(rendido)}`}.</p>}
            <div className="ct-regua cf-regua">
              <div className="ct-regua-fatias">
                {pessoas.map((p, i) => (
                  <div key={i} className={`ct-fatia p${i + 1}${partes[i] === 0 ? " is-zero" : ""}`} style={{ "--p": partes[i] / juntos } as CSSProperties}>
                    <div className="ct-fatia-rotulo">
                      <b>{Math.round((partes[i] / juntos) * 100)}%</b>
                      <span>{p?.nome ?? "Seu par"}</span>
                      <em>{reais(partes[i])}</em>
                    </div>
                    <div className="ct-fatia-tracos" />
                  </div>
                ))}
              </div>
            </div>
            </>
          )}
          <Link href="/nos-dois#objetivo" className="cf-rumo">
            {objetivo ? (
              <>
                <span><b>{objetivo.nome}</b> <em>{Math.floor(Math.min(1, rumo!) * 100)}%</em></span>
                <span className="cf-barra" aria-hidden><i style={{ width: `${Math.min(1, rumo!) * 100}%` }} /></span>
                {fraseDaData && <small>{fraseDaData}</small>}
              </>
            ) : "Escolher a meta do casal"}
          </Link>
        </Juntos>
        </SoDoCasal>
        <Palco>{children}</Palco>
      </div>
      <Rodape />
      {situacao.temCartela && <SoDoCasal><Mascote separar={recadoDoPlano(planos[eu.lado - 1])} guardouHoje={situacao.guardouHoje} parGuardou={par && marcas.some((m) => m.lado === par.lado && m.dia === hoje) ? par.nome : null} /></SoDoCasal>}
      <Cerimonia novos={ganhos.filter((t) => !erguidos.has(t.chave))} eu={eu.nome} tem={ganhos.length} ao={trofeus.length} provocar={provocar} />
      {noPasseio && <Passeio situacao={{
        eu: eu.nome, par: par?.nome ?? null, convidou: convite !== null, objetivo: objetivo && { nome: objetivo.nome, valor: objetivo.valor, minha: emReais(objetivo.valor, objetivo.parte1)[eu.lado - 1] },
        proposta: Boolean(par && objetivo?.proposta && objetivo.propostaDe !== eu.lado), temCartela: situacao.temCartela, temMarcas: marcas.length > 0,
      }} />}
      {/* Uma coisa de cada vez: a avaliação espera as surpresas, os troféus e o passeio. */}
      <Avaliar pedir={avaliar && !noPasseio && surpresas.length === 0 && ganhos.every((t) => erguidos.has(t.chave))} temEmail={conta.email !== null} />
      <Confirmacao />
      <Surpresas lista={surpresas} provocar={provocar} />
    </div>
  );
}
