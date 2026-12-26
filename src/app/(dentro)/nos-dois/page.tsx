import type { Metadata } from "next";
import { Minus } from "lucide-react";
import Link from "next/link";
import { sair } from "@/app/acoes";
import { Avisos } from "@/componentes/Avisos";
import { PressButton } from "@/componentes/easyui/PressButton";
import { Caminho } from "@/componentes/Caminho";
import { Dinheiro } from "@/componentes/Dinheiro";
import { Lembrete } from "@/componentes/Lembrete";
import { Objetivo } from "@/componentes/Objetivo";
import { Provocar } from "@/componentes/Provocar";
import { Seguranca } from "@/componentes/Seguranca";
import { cartelaAtual, todasAsMarcas, ultimosRegistros } from "@/lib/cartelas";
import { temRecuperacao } from "@/lib/contas";
import { dadosProvocar, lembreteDe, minhasProvocacoes, objetivoAtual } from "@/lib/jogo";
import { marcos } from "@/lib/caminho";
import { albuns, type Marco } from "@/lib/marcos";
import { conferencias, retiradas } from "@/lib/dinheiro";
import { paraObjetivo, saldo } from "@/lib/pote";
import { fraseDaPrevisao, hojeAqui, prever, reais } from "@/lib/regras";
import { casal } from "@/lib/sessao";

export const metadata: Metadata = { title: "Nós dois" };

const quando = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
});

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export default async function Pagina() {
  const { eu, par, pessoas } = await casal();
  const [cartelas, registros, marcas, objetivo, provocar, minhas, lembrete, temCodigo, saidas, contadas, fotos] = await Promise.all([
    Promise.all([cartelaAtual(1), cartelaAtual(2)]), ultimosRegistros(), todasAsMarcas(), objetivoAtual(),
    dadosProvocar(eu, par), minhasProvocacoes(eu.id), lembreteDe(eu.id), temRecuperacao(eu.id),
    retiradas(), conferencias(), marcos(),
  ]);
  const hoje = hojeAqui();
  const juntos = marcas.reduce((a, m) => a + m.valor, 0);
  const guardadoParaEle = paraObjetivo(juntos, objetivo?.base ?? 0, saidas);
  const noPote = saldo(juntos, saidas);
  const nomeDe = (id: number) => pessoas[id - 1]?.nome ?? "Seu par";
  const dia = (d: string) => `${Number(d.slice(8))} de ${MESES[Number(d.slice(5, 7)) - 1]}${d.startsWith(hoje.slice(0, 4)) ? "" : ` de ${d.slice(0, 4)}`}`;
  const foto = (m: Marco) => ({ id: m.id, parte: m.parte, foto: m.foto, frase: m.frase, dono: m.usuarioId, quem: nomeDe(m.usuarioId), quando: dia(m.dia) });
  const ultima = contadas.at(-1);
  // Guardar e retirar na mesma linha do tempo.
  const linhas = [
    ...registros.map((r) => ({ id: `b${r.id}`, dono: r.usuarioId, valor: r.valor, quando: r.quando, motivo: null })),
    ...[...saidas].reverse().map((s) => ({ id: `r${s.id}`, dono: s.usuarioId, valor: s.valor, quando: new Date(`${s.dia}T${s.hora}:59-03:00`), motivo: s.motivo })),
  ].sort((a, b) => b.quando.getTime() - a.quando.getTime()).slice(0, 15);
  return (
    <>
      {!par && <p className="ct-aviso">Seu par ainda não tem conta. Passe o endereço do site e o código de convite para começar a disputa.</p>}
      <Objetivo
        dados={objetivo && { nome: objetivo.nome, valor: objetivo.valor, foto: objetivo.foto, guardado: guardadoParaEle }}
        previsao={objetivo && marcas.length > 0 ? fraseDaPrevisao(prever(marcas, objetivo.valor - guardadoParaEle, hoje), hoje, "vocês chegam lá") : null}
      />
      {objetivo && (
        <Caminho
          objetivo={{ nome: objetivo.nome, base: objetivo.base, valor: objetivo.valor, guardado: guardadoParaEle, fotos: fotos.filter((m) => m.base === objetivo.base).map(foto) }}
          anteriores={albuns(fotos.filter((m) => m.base < objetivo.base)).map((a) => ({ ...a, fotos: a.fotos.map(foto) }))}
        />
      )}
      {marcas.length > 0 && (
        <Dinheiro
          saldo={noPote} guardado={juntos} retirado={juntos - noPote} quantas={saidas.length}
          retiradas={saidas.slice(-5).reverse().map((s) => ({ id: s.id, dono: s.usuarioId, quem: nomeDe(s.usuarioId), valor: s.valor, motivo: s.motivo, quando: dia(s.dia) }))}
          ultima={ultima ? { quem: nomeDe(ultima.usuarioId), valor: ultima.valor, esperado: ultima.esperado, quando: dia(ultima.dia), desteMes: ultima.dia.startsWith(hoje.slice(0, 7)) } : null}
          objetivo={objetivo && { nome: objetivo.nome, tevePassados: objetivo.base > 0 }}
        />
      )}
      <ul className="cf-dupla">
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
      {process.env.VAPID_PUBLICA && <Lembrete key={JSON.stringify(lembrete)} atual={lembrete} />}
      <Seguranca temCodigo={temCodigo} />
      <section className="ct-cartao is-claro">
      <h2 className="ct-h2">Últimos registros</h2>
      {linhas.length === 0 ? (
        <p>Nada marcado ainda. Quem começa?</p>
      ) : (
        <ol className="cf-registros">
          {linhas.map((r) => (
            <li key={r.id}>
              <span className="cf-bola" aria-hidden>{r.motivo === null ? r.valor : <Minus />}</span>
              <span className="cf-fato"><b className={`cf-quem p${r.dono}`}>{nomeDe(r.dono)}</b> {r.motivo === null ? <>guardou {reais(r.valor)}</> : <>retirou {reais(r.valor)}: {r.motivo}</>}</span>
              <time dateTime={r.quando.toISOString()}>{quando.format(r.quando)}</time>
            </li>
          ))}
        </ol>
      )}
      </section>
      <form action={sair}><PressButton type="submit" size="lg" variant="outline">Sair da conta</PressButton></form>
    </>
  );
}
