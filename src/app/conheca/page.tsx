import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import { Documentos } from "@/componentes/Documento";
import { Palavra } from "@/componentes/Marca";
import { Abertura } from "@/componentes/conheca/Abertura";
import { Justo } from "@/componentes/conheca/Justo";
import { Palco } from "@/componentes/conheca/Palco";
import { Treino } from "@/componentes/conheca/Treino";
import { Video } from "@/componentes/conheca/Video";
import { SITE } from "@/lib/marca";
import "./conheca.css";

/**
 * A página de apresentação. Quem não entrou vê esta página no endereço principal (rewrites, em next.config.ts).
 * É a única que o Google pode mostrar: as outras herdam o "noindex" do layout.
 */
export const metadata: Metadata = {
  title: { absolute: "Juntô: juntar dinheiro a dois virou disputa" },
  description: "Aplicativo grátis para o casal juntar dinheiro competindo. Vocês escolhem a meta, cada um guarda a sua parte e o placar mostra quem está na frente.",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
};

// Quem abre pelo ícone da tela inicial já conhece o Juntô: vai direto para entrar.
const INSTALADO = `if(matchMedia("(display-mode: standalone)").matches||navigator.standalone)location.replace("/entrar")`;

/** As cenas do palco. A imagem só aparece quando o aparelho não consegue mostrar o 3D. */
const CENAS = [
  { titulo: <>Começar a juntar é fácil.<br /><i>Difícil é continuar</i> <i>depois do segundo mês.</i></>, texto: "Por isso o Juntô põe os dois na mesma meta e um contra o outro no placar.", tela: "inicio" },
  { titulo: "Guardou, marcou.", texto: "Você guarda no seu banco e toca no valor aqui. O ovinho choca na sua cartela, e a parte da semana já vem calculada.", tela: "cartela2" },
  { titulo: "O pote é dos dois.", texto: "Cada ovinho vira um passarinho na cor de quem guardou. Dá até para sacudir o pote com o dedo.", tela: "pote" },
  { titulo: "Quem ficou para trás escuta.", texto: "São cinco provocações por dia, prontas ou escritas por você. O aviso chega no celular; a surpresa, só dentro do Juntô.", tela: "provocar" },
  { titulo: "O mês tem um vencedor.", texto: "São quatro disputas, um ponto cada. Quem perder paga a aposta que vocês combinaram.", tela: "rank" },
  { titulo: "No computador, cabe mais.", texto: "O pote, a cartela e a disputa lado a lado. Os registros saem em PDF ou planilha.", tela: "pc" },
  { titulo: "Celular, tablet e computador.", texto: "O Juntô abre no navegador, sem baixar nada. O que um marca, o outro vê em poucos segundos.", tela: "tablet" },
];

const PASSOS = [
  ["Crie a sua conta", "É grátis e leva um minuto."],
  ["Chame o seu par", "Por e-mail ou por um link no WhatsApp. Cada um entra no próprio aparelho."],
  ["Escolham a meta", "O valor, o prazo e a divisão: meio a meio ou do jeito que couber no bolso de cada um."],
];

const PERGUNTAS = [
  ["É grátis mesmo?", "É. Não tem anúncios, e nada será cobrado sem você aceitar antes."],
  ["Funciona no iPhone e no Android?", "Funciona. O Juntô abre no navegador do celular ou do computador, sem baixar nada. Se quiser, dá para colocar o ícone na tela inicial."],
  ["O que o meu par vê?", "O que você registra para o casal: os valores, a meta, as fotos e as mensagens. Se você criar uma meta pessoal, só você vê."],
  ["Posso apagar a conta?", "Quando quiser, em Nós dois, Sua conta. Antes, dá para baixar os seus dados."],
];

const Entradas = () => (
  <div className="cv-entradas">
    <a className="cv-botao" href="/criar-conta">Criar conta grátis</a>
    <a className="cf-link" href="/entrar">Já tenho conta</a>
  </div>
);

const DADOS = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebApplication", name: "Juntô", url: SITE, inLanguage: "pt-BR", applicationCategory: "FinanceApplication", operatingSystem: "Navegador", description: metadata.description, offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" } },
    { "@type": "FAQPage", mainEntity: PERGUNTAS.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) },
  ],
};

export default function Conheca() {
  return (
    <div className="cv">
      <script dangerouslySetInnerHTML={{ __html: INSTALADO }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(DADOS) }} />
      <header className="cv-topo">
        <Palavra />
        <nav aria-label="Conta">
          <a href="/entrar">Entrar</a>
          <a className="cv-topo-criar" href="/criar-conta">Criar conta</a>
        </nav>
      </header>
      <main>
        <Abertura>
          <div className="cv-luz" aria-hidden />
          <div className="cv-gigante" aria-hidden><Palavra muda /></div>
          <div className="cv-frente">
            <h1>Juntar dinheiro virou disputa.</h1>
            <div className="cv-chamada">
              <p className="cv-texto">Vocês escolhem a meta. Cada um guarda a sua parte, o pote dos dois enche e o placar mostra quem está na frente.</p>
              <div className="cv-entradas">
                <a className="cv-botao" href="/criar-conta">Criar conta grátis</a>
                <Video />
              </div>
            </div>
            <Treino />
          </div>
        </Abertura>

        <Palco>
          {CENAS.map((c, i) => (
            <article key={c.tela} className="cv-cena" style={{ "--i": i } as CSSProperties}>
              <div>
                <h2>{c.titulo}</h2>
                <p className="cv-texto">{c.texto}</p>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/conheca/tela-${c.tela}.webp`} alt="" loading="lazy" />
            </article>
          ))}
        </Palco>

        <section className="cv-justo">
          <div className="cv-largura">
            <h2>Quem ganha menos também vence.</h2>
            <p className="cv-texto">O placar olha quanto cada um cumpriu da própria parte, não o valor. Arraste e veja.</p>
            <Justo />
          </div>
        </section>

        <section className="cv-dinheiro">
          <div className="cv-largura">
            <h2>O dinheiro fica na conta de vocês.</h2>
            <p className="cv-texto">O Juntô não é banco, não recebe dinheiro e nunca pede senha de banco, cartão ou Pix. Vocês guardam onde quiserem e marcam aqui.</p>
          </div>
        </section>

        <section className="cv-comecar">
          <div className="cv-largura">
            <div>
              <h2>Para começar</h2>
              <ol>{PASSOS.map(([titulo, texto]) => <li key={titulo}><h3>{titulo}</h3><p>{texto}</p></li>)}</ol>
            </div>
            <div className="cv-perguntas">
              <h2>Perguntas rápidas</h2>
              {PERGUNTAS.map(([pergunta, resposta]) => (
                <details key={pergunta}>
                  <summary>{pergunta} <ChevronDown aria-hidden /></summary>
                  <p>{resposta}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="cv-fim">
        <div className="cv-luz" aria-hidden />
        <div className="cv-largura">
          <h2>Uma meta, um pote e dois rivais.</h2>
          <div className="cv-entradas">
            <a className="cv-botao" href="/criar-conta">Criar conta grátis</a>
            <a className="cf-link" href="/entrar">Já tenho conta</a>
          </div>
        </div>
        <div className="cv-gigante" aria-hidden><Palavra muda /></div>
        <div className="cv-largura cv-pe">
          <p>Idealizado por Louise e criado por Matheus</p>
          <Documentos ajuda="/conheca" />
        </div>
      </footer>
    </div>
  );
}
