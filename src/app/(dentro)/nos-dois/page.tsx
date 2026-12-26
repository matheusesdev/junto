import type { Metadata } from "next";
import Link from "next/link";
import { sair } from "@/app/acoes";
import { cartelaAtual, ultimosRegistros } from "@/lib/cartelas";
import { reais } from "@/lib/regras";
import { casal } from "@/lib/sessao";

export const metadata: Metadata = { title: "Nós dois" };

const quando = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
});

export default async function Pagina() {
  const { eu, par, pessoas } = await casal();
  const [cartelas, registros] = await Promise.all([Promise.all([cartelaAtual(1), cartelaAtual(2)]), ultimosRegistros()]);
  return (
    <>
      <h1>Nós dois</h1>
      {!par && <p className="recado">Seu par ainda não tem conta. Passe o endereço do site e o código de convite para começar a disputa.</p>}
      <ul className="pessoas">
        {pessoas.map((p, i) => {
          if (!p || (p.id !== eu.id && !par)) return null;
          const c = cartelas[i];
          const guardado = c?.bolinhas.reduce((a, b) => a + (b.marcada ? b.valor : 0), 0) ?? 0;
          return (
            <li key={p.id} className={`p${i + 1}`}>
              <h2>{p.nome}</h2>
              {c ? (
                <>
                  <p>{reais(guardado)} de {reais(c.meta)} na cartela atual</p>
                  <progress value={guardado} max={c.meta} aria-label={`Progresso de ${p.nome}`} />
                  <Link href={p.id === eu.id ? "/" : "/nos-dois/cartela"}>{p.id === eu.id ? "Abrir minha cartela" : `Ver a cartela de ${p.nome}`}</Link>
                </>
              ) : (
                <p>Ainda não montou a cartela.</p>
              )}
            </li>
          );
        })}
      </ul>

      <h2>Últimos registros</h2>
      {registros.length === 0 ? (
        <p>Nada marcado ainda. Quem começa?</p>
      ) : (
        <ol className="registros">
          {registros.map((r) => (
            <li key={r.id}>
              <span className={`bola cheia v${r.valor}`} aria-hidden>{r.valor}</span>
              <span><b className={`p${r.usuarioId}`}>{pessoas[r.usuarioId - 1]?.nome}</b> guardou {reais(r.valor)}</span>
              <time dateTime={r.quando.toISOString()}>{quando.format(r.quando)}</time>
            </li>
          ))}
        </ol>
      )}
      <form action={sair} className="sair"><button className="botao claro">Sair da conta</button></form>
    </>
  );
}
