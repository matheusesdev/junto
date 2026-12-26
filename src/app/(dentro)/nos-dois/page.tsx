import type { Metadata } from "next";
import Link from "next/link";
import { sair } from "@/app/acoes";
import { Avisos } from "@/componentes/Avisos";
import { PressButton } from "@/componentes/easyui/PressButton";
import { Lembrete } from "@/componentes/Lembrete";
import { Objetivo } from "@/componentes/Objetivo";
import { Provocar } from "@/componentes/Provocar";
import { Seguranca } from "@/componentes/Seguranca";
import { cartelaAtual, todasAsMarcas, ultimosRegistros } from "@/lib/cartelas";
import { temRecuperacao } from "@/lib/contas";
import { dadosProvocar, lembreteDe, minhasProvocacoes, objetivoAtual } from "@/lib/jogo";
import { fraseDaPrevisao, hojeAqui, prever, reais } from "@/lib/regras";
import { casal } from "@/lib/sessao";

export const metadata: Metadata = { title: "Nós dois" };

const quando = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
});

export default async function Pagina() {
  const { eu, par, pessoas } = await casal();
  const [cartelas, registros, marcas, objetivo, provocar, minhas, lembrete, temCodigo] = await Promise.all([
    Promise.all([cartelaAtual(1), cartelaAtual(2)]), ultimosRegistros(), todasAsMarcas(), objetivoAtual(),
    dadosProvocar(eu, par), minhasProvocacoes(eu.id), lembreteDe(eu.id), temRecuperacao(eu.id),
  ]);
  const hoje = hojeAqui();
  const juntos = marcas.reduce((a, m) => a + m.valor, 0);
  const guardadoParaEle = Math.max(0, juntos - (objetivo?.base ?? 0));
  return (
    <>
      {!par && <p className="ct-aviso">Seu par ainda não tem conta. Passe o endereço do site e o código de convite para começar a disputa.</p>}
      <Objetivo
        dados={objetivo && { nome: objetivo.nome, valor: objetivo.valor, foto: objetivo.foto, guardado: guardadoParaEle }}
        previsao={objetivo && marcas.length > 0 ? fraseDaPrevisao(prever(marcas, objetivo.valor - guardadoParaEle, hoje), hoje, "vocês chegam lá") : null}
      />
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
      {registros.length === 0 ? (
        <p>Nada marcado ainda. Quem começa?</p>
      ) : (
        <ol className="cf-registros">
          {registros.map((r) => (
            <li key={r.id}>
              <span className="cf-bola" aria-hidden>{r.valor}</span>
              <span><b className={`cf-quem p${r.usuarioId}`}>{pessoas[r.usuarioId - 1]?.nome}</b> guardou {reais(r.valor)}</span>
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
