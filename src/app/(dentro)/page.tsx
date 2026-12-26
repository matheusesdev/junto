import { novaCartela } from "@/app/acoes";
import { Cartela } from "@/componentes/Cartela";
import { Formulario } from "@/componentes/Formulario";
import { cartelaAtual } from "@/lib/cartelas";
import { exigirUsuario } from "@/lib/sessao";

const campoMeta = (inicial?: string) => [
  { nome: "meta", rotulo: "Sua meta", prefixo: "R$", numerico: true, inicial, dica: "De R$ 100 a R$ 20.000, terminando em 0 ou 5." },
];

export default async function Pagina() {
  const eu = await exigirUsuario();
  const cartela = await cartelaAtual(eu.id);

  if (!cartela)
    return (
      <section className="painel">
        <h1>Quanto você quer guardar, {eu.nome}?</h1>
        <p>As bolinhas de 5, 10, 20, 50 e 100 da sua cartela vão somar esse valor.</p>
        <Formulario key="primeira" acao={novaCartela} campos={campoMeta()} botao="Montar minha cartela" enviando="Montando…" />
      </section>
    );

  const marcadas = cartela.bolinhas.filter((b) => b.marcada).length;
  return (
    <>
      {marcadas === cartela.bolinhas.length && (
        <section className="painel festa">
          <h2>Cartela completa, {eu.nome}!</h2>
          <p>Você bateu a meta. O valor continua no total de vocês; escolha a meta da próxima cartela.</p>
          <Formulario key="proxima" acao={novaCartela} campos={campoMeta()} botao="Começar nova cartela" enviando="Montando…" />
        </section>
      )}
      <h1>Minha cartela{cartela.numero > 1 && ` nº ${cartela.numero}`}</h1>
      <Cartela key={cartela.id} dados={cartela} minha />
      {marcadas === 0 && (
        <details className="trocar">
          <summary>Mudar a meta</summary>
          <Formulario key="trocar" acao={novaCartela} campos={campoMeta(String(cartela.meta))} botao="Montar outra cartela" enviando="Montando…" />
        </details>
      )}
    </>
  );
}
