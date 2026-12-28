import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { Cartela } from "@/componentes/Cartela";
import { RocketPartyPopper } from "@/componentes/easyui/RocketPartyPopper";
import { Meta } from "@/componentes/Meta";
import { Hoje, LembrarDeConferir, PrimeirosPassos, type ItemDeHoje } from "@/componentes/Hoje";
import { Retrospectiva } from "@/componentes/retrospectiva/Retrospectiva";
import { Provocar } from "@/componentes/Provocar";
import { MesAMes, PlacarDoMes, UltimosRegistros } from "@/componentes/Site";
import { DesafioDaSemana } from "@/componentes/DesafioDaSemana";
import { Objetivo } from "@/componentes/Objetivo";
import { Proposta } from "@/componentes/Divisao";
import { cartelaAtual, todasAsMarcas } from "@/lib/cartelas";
import { conviteDe } from "@/lib/convites";
import { cartelaSugerida, dadosDaDivisao, emReais, faltaNaParte as quantoFalta, minhaParte } from "@/lib/partes";
import { dadosDaConta } from "@/lib/contas";
import { desafios } from "@/lib/desafios";
import { retrospectivas } from "@/lib/anos";
import { assuntosDeHoje, primeirosPassos, type Assunto } from "@/lib/hoje";
import { apostas, dadosProvocar, lembreteDe, objetivoAtual } from "@/lib/jogo";
import { planoDe, ritmosDeAgora } from "@/lib/ritmo";
import { escolhasDeRitmo } from "@/lib/ritmos";
import { faltaPasseio } from "@/lib/passeio";
import { sobrePassos } from "@/lib/passos";
import { PlacarDaDupla } from "@/componentes/PlacarDaDupla";
import { conferencias, rendimentos, retiradas } from "@/lib/dinheiro";
import { duplas } from "@/lib/dupla";
import { andamentoDaDupla, faltaDoMes } from "@/lib/duplas";
import { movimentos, paraObjetivo } from "@/lib/pote";
import { anoEmDestaque, anosComRetrospectiva } from "@/lib/retrospectiva";
import { linhaDoTempo, mesAMes } from "@/lib/registros";
import { calcularPlacar, fraseDaPrevisao, hojeAqui, META_MAXIMA, nomeDoMes, prever, reais, semanaDe } from "@/lib/regras";
import { casal } from "@/lib/sessao";

export default async function Pagina() {
  const { eu, par, pessoas } = await casal();
  const [cartela, marcas, contadas, saidas, rendeu, emDupla, objetivo, sobre, conta, convite, noPasseio, premios, provocar, escolhas, lembrete] = await Promise.all([cartelaAtual(eu.id), todasAsMarcas(eu.casal), conferencias(eu.casal), retiradas(eu.casal), rendimentos(eu.casal), duplas(eu.casal), objetivoAtual(eu.casal), sobrePassos(eu.id), dadosDaConta(eu.id), par ? null : conviteDe(eu.casal), faltaPasseio(eu.id), apostas(eu.casal), dadosProvocar(eu, par), escolhasDeRitmo(eu.casal), lembreteDe(eu.id)]);

  const mexeu = movimentos(saidas, rendeu);
  const ritmos = ritmosDeAgora(escolhas, par ? [1, 2] : [eu.lado]);
  const dupla = { lado: eu.lado, par: par?.nome ?? null, ritmo: ritmos[eu.lado - 1] };
  const divisao = objetivo && dadosDaDivisao(objetivo, marcas, mexeu, paraObjetivo(marcas.reduce((a, m) => a + m.valor, 0), objetivo.base, mexeu), eu.lado, par?.nome ?? null);
  const minhaFatia = objetivo && emReais(objetivo.valor, objetivo.parte1)[eu.lado - 1];
  const jaFiz = divisao?.guardou[eu.lado - 1] ?? 0;
  const faltaNaParte = objetivo ? quantoFalta(objetivo, marcas, mexeu, eu.lado) : 0;
  const sugerida = cartelaSugerida(faltaNaParte);
  // Uma parte grande não cabe numa cartela só: explica antes, para o valor preenchido não parecer engano.
  const emEtapas = sugerida !== null && faltaNaParte > META_MAXIMA && ` Cada cartela vai até ${reais(META_MAXIMA)}: ao completar uma, você monta a próxima.`;
  const pedido = divisao?.proposta && !divisao.proposta.minha && <section className="ct-cartao is-claro"><Proposta dados={divisao} /></section>;

  const criarMeta = noPasseio && !objetivo && <Objetivo naTela dados={null} previsao={null} plano={null} dupla={dupla} />;

  if (!cartela)
    return objetivo ? (
      <>
        {pedido}
        <section className="ct-cartao is-claro cf-pilha">
          <h2 className="ct-h2">Sua parte é {reais(minhaFatia!)}</h2>
          <p>São {minhaParte(objetivo.parte1, eu.lado)}% de <b>{objetivo.nome}</b>, que custa {reais(objetivo.valor)}. Sua cartela divide esse valor em bolinhas para você marcar.{emEtapas}</p>
          <Meta key={`parte-${sugerida}`} parte={sugerida} botao="Montar minha cartela" />
        </section>
      </>
    ) : criarMeta || (
      <>
        <Objetivo dados={null} previsao={null} plano={null} dupla={dupla} />
        <details className="ct-cartao is-claro cf-trocar">
          <summary><span className="ct-h2">Começar sem uma meta</span><ChevronDown aria-hidden /></summary>
          <p>Monte só a sua cartela agora e escolham a meta do casal depois.</p>
          <Meta key="primeira" botao="Montar minha cartela" />
        </details>
      </>
    );

  const falta = cartela.bolinhas.reduce((a, b) => a + (b.marcada ? 0 : b.valor), 0);
  const hoje = hojeAqui();
  const minhas = marcas.filter((m) => m.lado === eu.lado);
  const previsao = falta && minhas.length ? fraseDaPrevisao(prever(minhas, falta, hoje), hoje, "você completa a cartela") : null;
  const marcadas = cartela.bolinhas.filter((b) => b.marcada).length;
  const desafio = desafios(marcas, hoje);
  // Nos que pedem os dois, diz de quem está faltando.
  const pedeOsDois = { mesmoDia: 1, cada: 2 }[desafio.atual.chave];
  const jaFez = (lado: number) => marcas.filter((m) => m.lado === lado && (desafio.atual.chave === "mesmoDia" ? m.dia === hoje : semanaDe(m.dia) === desafio.atual.semana)).length >= pedeOsDois!;
  const quemFalta = !pedeOsDois || !par ? null : jaFez(eu.lado) && !jaFez(par.lado) ? `Você já fez a sua parte. Falta ${par.nome}.` : !jaFez(eu.lado) && jaFez(par.lado) ? `${par.nome} já guardou. Falta você.` : null;
  const destaque = anoEmDestaque(hoje);
  const anos = await retrospectivas(eu.casal, anosComRetrospectiva(marcas, hoje).filter((a) => a === destaque), hoje, marcas, mexeu, par !== null);
  const combinado = par && emDupla.get(hoje.slice(0, 7));
  const faltaConferir = marcas.length > 0 && !contadas.at(-1)?.dia.startsWith(hoje.slice(0, 7));
  const passos = primeirosPassos({ bolinha: minhas.length > 0, objetivo: objetivo !== null, bilhete: sobre.bilhete, avisos: sobre.avisos, convidou: convite !== null }, par?.nome ?? null);
  const feitos = passos.filter((p) => p.feito).length;
  const nomes: [string, string] = [pessoas[0]?.nome ?? "Seu par", pessoas[1]?.nome ?? "Seu par"];
  const andou = combinado && andamentoDaDupla(marcas, combinado);
  const placar = calcularPlacar(marcas.filter((m) => m.dia.startsWith(hoje.slice(0, 7))), [1, 2]);
  const { atual, faltamDias } = desafio;
  const itens: Record<Assunto, () => Omit<ItemDeHoje, "assunto">> = {
    passos: () => ({ titulo: passos.find((p) => !p.feito)!.texto, nota: `Primeiros passos, ${feitos} de ${passos.length}`, cartao: <PrimeirosPassos passos={passos} /> }),
    desafio: () => ({
      titulo: atual.titulo, nota: atual.cumprido ? "Desafio da semana cumprido" : (quemFalta ?? `Desafio da semana, ${faltamDias === 0 ? "acaba hoje" : faltamDias === 1 ? "acaba amanhã" : `faltam ${faltamDias} dias`}`),
      cartao: <DesafioDaSemana dados={desafio} quemFalta={quemFalta} />,
    }),
    conferir: () => ({ titulo: "Conferir o dinheiro", nota: "Ainda não foi feito este mês", cartao: <LembrarDeConferir texto="Vejam se o que está na conta bate com o Juntô. Neste mês ainda não conferiram." /> }),
    dupla: () => ({
      titulo: andou!.bateu ? "Vocês bateram a meta do mês!" : `Faltam ${reais(andou!.falta)} para os dois`, nota: `${nomeDoMes(combinado!.mes).split(" ")[0]} em dupla`,
      cartao: <PlacarDaDupla nome={nomeDoMes(combinado!.mes).split(" ")[0]} meta={combinado!.meta} dados={andou!} nomes={nomes} resta={faltaDoMes(hoje)} />,
    }),
    retrospectiva: () => ({ titulo: `A retrospectiva de ${destaque}`, nota: "Como foi o ano de vocês", cartao: <Retrospectiva convite anos={anos} nomes={nomes} temPar={par !== null} /> }),
  };
  const lista = assuntosDeHoje({
    passos: !sobre.fechados && feitos < passos.length, dupla: Boolean(combinado), retrospectiva: anos.length > 0, conferir: faltaConferir,
    // O desafio pede dias e bolinhas espalhados pela semana: não é para um casal que guarda uma vez por mês.
    desafio: par && (atual.cumprido || ritmos.includes("semana")) && { cumprido: atual.cumprido, faltamDias }, dia: Number(hoje.slice(8)),
  }).map((assunto) => ({ assunto, ...itens[assunto]() }));
  return (
    <>
      {marcadas === cartela.bolinhas.length && (
        <section className="ct-cartao cf-pilha">
          <RocketPartyPopper />
          <h2 className="ct-h2">Cartela completa, {eu.nome}!</h2>
          <p>{objetivo && faltaNaParte === 0 ? `E a sua parte de ${objetivo.nome} está completa. Se quiser, siga guardando.` : objetivo ? `Faltam ${reais(faltaNaParte)} para a sua parte de ${objetivo.nome}.` : "O valor continua no total de vocês. Escolha o valor da próxima."}{emEtapas}</p>
          <Meta key={`proxima-${sugerida}`} parte={sugerida} botao="Começar nova cartela" />
        </section>
      )}
      {!conta.email && <p className="ct-aviso"><span>Agora o Juntô entra com e-mail. <Link href="/nos-dois#conta">Cadastre o seu</Link>, leva um minuto.</span></p>}
      {criarMeta}
      {pedido}
      <aside className="cf-lado">
        <Hoje itens={lista} />
        {par && !combinado && (
          <PlacarDoMes mes={hoje.slice(0, 7)} pontos={placar.pontos} lider={placar.lider} nomes={nomes} aposta={premios.get(hoje.slice(0, 7))?.premio ?? null}>
            {provocar && <Provocar {...provocar} />}
          </PlacarDoMes>
        )}
        <UltimosRegistros linhas={linhaDoTempo(marcas, saidas, rendeu).slice(0, 6)} nomes={nomes} />
      </aside>
      <div className="cf-corpo">
      {/* Com a meta do casal, a cartela em branco só muda para acompanhar a parte: a meta veio depois, mudou de valor ou de divisão. */}
      {marcadas === 0 && sugerida !== null && cartela.meta !== sugerida && (
        <section className="ct-cartao is-claro cf-pilha" key={`acertar-${cartela.id}`}>
          <h2 className="ct-h2">Sua parte é {reais(minhaFatia!)}</h2>
          <p>Esta cartela é de {reais(cartela.meta)}. Refaça para ela ficar do tamanho da sua parte de <b>{objetivo!.nome}</b>.{emEtapas}</p>
          <Meta key={`acertar-${sugerida}`} parte={sugerida} botao="Refazer a cartela" />
        </section>
      )}
      <Cartela key={cartela.id} dados={cartela} minha previsao={previsao} plano={objetivo && planoDe(objetivo, marcas, mexeu, eu.lado, ritmos[eu.lado - 1], hoje)} lembrar={!lembrete} parte={objetivo && (
        <Link href="/nos-dois#divisao" className="cf-minha-parte">
          <span>Sua parte de <b>{objetivo.nome}</b>, {minhaParte(objetivo.parte1, eu.lado)}%</span>
          {/* Com a cartela do tamanho da parte, os dois números seriam os mesmos. */}
          {cartela.meta !== minhaFatia && <span className="ct-num"><b>{reais(jaFiz)}</b> de {reais(minhaFatia!)}</span>}
        </Link>
      )} />
      {marcadas === 0 && sugerida === null && (
        <details className="ct-cartao is-claro cf-trocar" key={`trocar-${cartela.id}`}>
          <summary><span className="ct-h2">Mudar o valor da cartela</span><ChevronDown aria-hidden /></summary>
          <p>Hoje ele é de {reais(cartela.meta)}. Dá para trocar enquanto nenhuma bolinha estiver marcada.</p>
          <Meta inicial={cartela.meta} botao="Montar outra cartela" />
        </details>
      )}
      <MesAMes meses={mesAMes(marcas, hoje.slice(0, 7))} nomes={nomes} sozinho={par ? null : eu.lado} />
      </div>
    </>
  );
}
