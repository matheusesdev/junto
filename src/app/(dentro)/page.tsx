import { ChevronDown } from "lucide-react";
import { Bota } from "@/componentes/Bota";
import { Cartela } from "@/componentes/Cartela";
import { RocketPartyPopper } from "@/componentes/easyui/RocketPartyPopper";
import { Meta } from "@/componentes/Meta";
import { cartelaAtual, diaDeHoje } from "@/lib/cartelas";
import { reais } from "@/lib/regras";
import { exigirUsuario } from "@/lib/sessao";

export default async function Pagina() {
  const eu = await exigirUsuario();
  const [cartela, dia] = await Promise.all([cartelaAtual(eu.id), diaDeHoje(eu.id)]);

  if (!cartela)
    return (
      <section className="ct-cartao is-claro cf-pilha">
        <h2 className="ct-h2">Quanto você quer guardar, {eu.nome}?</h2>
        <p>As bolinhas de 5, 10, 20, 50 e 100 da sua cartela vão somar esse valor.</p>
        <Meta key="primeira" botao="Montar minha cartela" />
      </section>
    );

  const marcadas = cartela.bolinhas.filter((b) => b.marcada).length;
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
      <Cartela key={cartela.id} dados={cartela} minha />
      {marcadas < cartela.bolinhas.length && <Bota hoje={dia.hoje} guardouHoje={dia.guardou} />}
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
