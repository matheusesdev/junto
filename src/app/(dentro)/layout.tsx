import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { RenovarAvisos } from "@/componentes/Avisos";
import { Bota } from "@/componentes/Bota";
import { Cerimonia } from "@/componentes/Cerimonia";
import { Juntos } from "@/componentes/Juntos";
import { Navegacao, Topo } from "@/componentes/Navegacao";
import { Palco } from "@/componentes/Palco";
import { Surpresas, type Surpresa } from "@/componentes/Surpresas";
import { bolinhasNoPote, situacaoDe, todasAsMarcas, versao } from "@/lib/cartelas";
import { desafios } from "@/lib/desafios";
import { marcos, marcoVisto } from "@/lib/caminho";
import { chegaramA, ordemDo } from "@/lib/marcos";
import { desafioVisto, retiradas } from "@/lib/dinheiro";
import { MAXIMO } from "@/lib/fisica";
import { apostas, dadosProvocar, faltaVerMes, naoVistas, objetivoAtual, trofeusErguidos } from "@/lib/jogo";
import { paraObjetivo, saldo } from "@/lib/pote";
import { campeoes, hojeAqui, mesAnterior, nomeDoMes, reais } from "@/lib/regras";
import { casal } from "@/lib/sessao";
import { trofeusDe } from "@/lib/trofeus";

export default async function Dentro({ children }: { children: ReactNode }) {
  const { eu, par, pessoas } = await casal();
  // Antes dos dados: se algo mudar no meio, a próxima checagem percebe.
  const agora = await versao();
  const hoje = hojeAqui();
  const mesAtual = hoje.slice(0, 7);
  const mesPassado = mesAnterior(mesAtual);
  const [saidas, visto, pote, situacao, marcas, objetivo, provocar, chegaram, faltaMes, premios, erguidos, fotos, marcoJaVisto] = await Promise.all([
    retiradas(), desafioVisto(eu.id), bolinhasNoPote(MAXIMO), situacaoDe(eu.id), todasAsMarcas(), objetivoAtual(),
    dadosProvocar(eu, par), naoVistas(eu.id), faltaVerMes(eu.id, mesPassado), apostas(), trofeusErguidos(eu.id), marcos(), marcoVisto(eu.id),
  ]);
  const partes: [number, number] = [0, 0];
  for (const m of marcas) partes[m.usuarioId - 1] += m.valor;
  const juntos = partes[0] + partes[1];
  const trofeus = trofeusDe(marcas, eu.id, objetivo, mesAtual, saidas);
  const ganhos = trofeus.filter((t) => t.ganhou);

  const surpresas: Surpresa[] = chegaram.map((p) => ({ tipo: "provocacao", qual: p.id, texto: p.texto }));
  const fim = faltaMes && par ? campeoes(marcas, [1, 2], mesAtual).find((c) => c.mes === mesPassado) : undefined;
  if (fim) {
    const nome = (id: number) => (id === eu.id ? eu.nome : par!.nome);
    const premio = fim.lider && premios.get(mesPassado)?.premio;
    surpresas.push({
      tipo: "mes", qual: mesPassado, mes: nomeDoMes(mesPassado).toLowerCase().split(" ")[0],
      titulo: fim.lider ? `${nome(fim.lider)} venceu!` : "Deu empate!",
      placar: `Placar final: ${Math.max(...fim.pontos)} a ${Math.min(...fim.pontos)}${fim.lider && fim.pontos[0] === fim.pontos[1] ? ", e ganhou quem foi mais longe na própria meta" : ""}.`,
      premio: premio ? `${nome(3 - fim.lider!)} ${premio}.` : null,
    });
  }

  const { atual, anterior } = desafios(marcas, hoje);
  // Quem não abriu desde domingo ainda comemora o da semana passada.
  for (const d of [anterior, atual])
    if (par && d?.cumprido && d.semana > visto) surpresas.push({ tipo: "desafio", qual: String(d.semana), texto: d.titulo, passou: d !== atual });

  const noPote = saldo(juntos, saidas);
  const guardadoParaEle = objetivo && paraObjetivo(juntos, objetivo.base, saidas);
  const rumo = objetivo && guardadoParaEle! / objetivo.valor;
  const parte = objetivo && chegaramA(guardadoParaEle!, objetivo.valor);
  if (objetivo && parte && ordemDo(objetivo.base, parte) > marcoJaVisto)
    surpresas.push({ tipo: "marco", qual: String(ordemDo(objetivo.base, parte)), texto: objetivo.nome, parte, temFoto: fotos.some((f) => f.base === objetivo.base && f.parte === parte) });
  return (
    <div className="ct-app cf-app">
      <Navegacao versao={agora} />
      <RenovarAvisos />
      <div className="ct-meio">
        <Topo />
        <Juntos eu={eu.id} nomes={[pessoas[0]?.nome ?? "Seu par", pessoas[1]?.nome ?? "Seu par"]} partes={partes} saldo={noPote} {...pote}>
          {juntos === 0 ? (
            <p className="ct-sub">Marque a primeira bolinha: ela cai no pote.</p>
          ) : (
            <>
            {noPote < juntos && <p className="ct-sub">Vocês já guardaram {reais(juntos)} e usaram {reais(juntos - noPote)}.</p>}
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
              </>
            ) : "Escolher o objetivo de vocês"}
          </Link>
        </Juntos>
        <Palco>{children}</Palco>
      </div>
      {situacao.temCartela && <Bota guardouHoje={situacao.guardouHoje} />}
      <Cerimonia novos={ganhos.filter((t) => !erguidos.has(t.chave))} eu={eu.nome} tem={ganhos.length} ao={trofeus.length} provocar={provocar} />
      <Surpresas lista={surpresas} provocar={provocar} />
    </div>
  );
}
