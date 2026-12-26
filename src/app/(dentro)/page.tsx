import { ChevronDown } from "lucide-react";
import { Cartela } from "@/componentes/Cartela";
import { RocketPartyPopper } from "@/componentes/easyui/RocketPartyPopper";
import { Meta } from "@/componentes/Meta";
import Link from "next/link";
import { Retrospectiva } from "@/componentes/retrospectiva/Retrospectiva";
import { DesafioDaSemana } from "@/componentes/DesafioDaSemana";
import { cartelaAtual, todasAsMarcas } from "@/lib/cartelas";
import { desafios } from "@/lib/desafios";
import { retrospectivas } from "@/lib/anos";
import { PlacarDaDupla } from "@/componentes/PlacarDaDupla";
import { conferencias, rendimentos, retiradas } from "@/lib/dinheiro";
import { duplas } from "@/lib/dupla";
import { andamentoDaDupla, faltaDoMes } from "@/lib/duplas";
import { movimentos } from "@/lib/pote";
import { anoEmDestaque, anosComRetrospectiva } from "@/lib/retrospectiva";
import { fraseDaPrevisao, hojeAqui, nomeDoMes, prever, reais, semanaDe } from "@/lib/regras";
import { casal } from "@/lib/sessao";

export default async function Pagina() {
  const { eu, par, pessoas } = await casal();
  const [cartela, marcas, contadas, saidas, rendeu, emDupla] = await Promise.all([cartelaAtual(eu.id), todasAsMarcas(), conferencias(), retiradas(), rendimentos(), duplas()]);

  if (!cartela)
    return (
      <section className="ct-cartao is-claro cf-pilha">
        <h2 className="ct-h2">Quanto você quer guardar, {eu.nome}?</h2>
        <p>As bolinhas de 5, 10, 20, 50 e 100 da sua cartela vão somar esse valor.</p>
        <Meta key="primeira" botao="Montar minha cartela" />
      </section>
    );

  const falta = cartela.bolinhas.reduce((a, b) => a + (b.marcada ? 0 : b.valor), 0);
  const hoje = hojeAqui();
  const minhas = marcas.filter((m) => m.usuarioId === eu.id);
  const previsao = falta && minhas.length ? fraseDaPrevisao(prever(minhas, falta, hoje), hoje, "você completa a cartela") : null;
  const marcadas = cartela.bolinhas.filter((b) => b.marcada).length;
  const desafio = desafios(marcas, hoje);
  // Nos que pedem os dois, diz de quem está faltando.
  const pedeOsDois = { mesmoDia: 1, cada: 2 }[desafio.atual.chave];
  const jaFez = (id: number) => marcas.filter((m) => m.usuarioId === id && (desafio.atual.chave === "mesmoDia" ? m.dia === hoje : semanaDe(m.dia) === desafio.atual.semana)).length >= pedeOsDois!;
  const quemFalta = !pedeOsDois || !par ? null : jaFez(eu.id) && !jaFez(par.id) ? `Você já fez a sua parte. Falta ${par.nome}.` : !jaFez(eu.id) && jaFez(par.id) ? `${par.nome} já guardou. Falta você.` : null;
  const destaque = anoEmDestaque(hoje);
  const anos = await retrospectivas(anosComRetrospectiva(marcas, hoje).filter((a) => a === destaque), hoje, marcas, movimentos(saidas, rendeu), par !== null);
  const dupla = par && emDupla.get(hoje.slice(0, 7));
  const faltaConferir = marcas.length > 0 && !contadas.at(-1)?.dia.startsWith(hoje.slice(0, 7));
  return (
    <>
      {marcadas === cartela.bolinhas.length && (
        <section className="ct-cartao cf-pilha">
          <RocketPartyPopper />
          <h2 className="ct-h2">Cartela completa, {eu.nome}!</h2>
          <p>Você bateu a meta. O valor continua no total de vocês; escolha a meta da próxima cartela.</p>
          <Meta key="proxima" botao="Começar nova cartela" />
        </section>
      )}
      <Retrospectiva convite anos={anos} nomes={[pessoas[0]?.nome ?? "Seu par", pessoas[1]?.nome ?? "Seu par"]} temPar={par !== null} />
      {dupla && <PlacarDaDupla nome={nomeDoMes(dupla.mes).split(" ")[0]} meta={dupla.meta} dados={andamentoDaDupla(marcas, dupla)} nomes={[pessoas[0]!.nome, pessoas[1]!.nome]} resta={faltaDoMes(hoje)} />}
      {par && <DesafioDaSemana dados={desafio} quemFalta={quemFalta} />}
      <Cartela key={cartela.id} dados={cartela} minha previsao={previsao} />
      {faltaConferir && <Link className="cf-link" href="/nos-dois#dinheiro">Conferir o dinheiro deste mês</Link>}
      {marcadas === 0 && (
        <details className="ct-cartao is-claro cf-trocar" key={`trocar-${cartela.id}`}>
          <summary><span className="ct-h2">Mudar a meta</span><ChevronDown aria-hidden /></summary>
          <p>Hoje ela é de {reais(cartela.meta)}. Dá para trocar enquanto nenhuma bolinha estiver marcada.</p>
          <Meta inicial={cartela.meta} botao="Montar outra cartela" />
        </details>
      )}
    </>
  );
}
