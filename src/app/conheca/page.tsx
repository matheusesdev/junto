import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import { Documentos } from "@/componentes/Documento";
import { Palavra } from "@/componentes/Marca";
import { Treino } from "@/componentes/conheca/Treino";
import { Video } from "@/componentes/conheca/Video";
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

const PASSOS = [
  { titulo: "Chame o seu par", texto: "O convite vai por e-mail ou por um link no WhatsApp. Cada um entra no próprio celular.", imagem: "convite", altura: 501, alt: "Tela do convite: o e-mail do seu par, o botão Mandar o convite e a opção de mandar um link pelo WhatsApp." },
  { titulo: "Escolham a meta, o prazo e a divisão", texto: "Meio a meio ou do jeito que couber no bolso de cada um.", imagem: "divisao", altura: 677, alt: "Tela da divisão: 50% para cada um de uma meta de R$ 6.000, com opções de 30/70 a 70/30." },
  { titulo: "Guardou, marcou", texto: "Um ovinho choca, e o seu par vê em poucos segundos.", imagem: "cartela", altura: 496, alt: "Tela da cartela: ovinhos de R$ 5 a R$ 100, alguns já chocados." },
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

export default function Conheca() {
  return (
    <div className="cv">
      <script dangerouslySetInnerHTML={{ __html: INSTALADO }} />
      <header className="cv-largura cv-topo">
        <Palavra />
        <a className="cf-link" href="/entrar">Entrar</a>
      </header>
      <main>
        <div className="cv-largura cv-abertura">
          <div>
            <h1>Juntar dinheiro virou disputa.</h1>
            <p className="cv-texto">Vocês escolhem a meta. Cada um guarda a sua parte, o pote dos dois enche e o placar mostra quem está na frente.</p>
            <Entradas />
          </div>
          <Treino />
        </div>

        <section className="cv-faixa is-noite">
          <div className="cv-largura cv-cinema">
            <div>
              <h2>O Juntô em 36 segundos.</h2>
              <p className="cv-texto">Começar a juntar é fácil. Difícil é continuar depois do segundo mês, e é aí que a disputa ajuda.</p>
            </div>
            <Video />
          </div>
        </section>

        <section className="cv-faixa">
          <div className="cv-largura">
            <h2>Como funciona</h2>
            <ol className="cv-passos">
              {PASSOS.map((p, i) => (
                <li key={p.imagem}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className="cv-print"><img src={`/conheca/${p.imagem}.webp`} alt={p.alt} width={840} height={p.altura} loading="lazy" /></span>
                  <h3><span>{i + 1}.</span> {p.titulo}</h3>
                  <p>{p.texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="cv-faixa is-areia">
          <div className="cv-largura cv-justo">
            <div>
              <h2>Quem ganha menos também vence.</h2>
              <p className="cv-texto">O placar olha quanto cada um cumpriu da própria parte, não o valor.</p>
              <dl className="cv-barras">
                <div><dt>Louise</dt><dd>R$&nbsp;150 de R$&nbsp;1.000</dd><dd className="cv-conta">15%</dd><i style={{ width: "100%" }} aria-hidden /></div>
                <div><dt>Matheus</dt><dd>R$&nbsp;500 de R$&nbsp;5.000</dd><dd className="cv-conta">10%</dd><i style={{ width: "66.7%" }} aria-hidden /></div>
              </dl>
            </div>
            <div className="cv-aposta">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/conheca/placar.webp" alt="Placar de dezembro: Louise 2, Matheus 1. Louise está na frente." width={840} height={833} loading="lazy" />
              <p><b>Aposta do mês:</b> quem perder cozinha no domingo.</p>
            </div>
          </div>
        </section>

        <section className="cv-faixa is-marrom">
          <div className="cv-largura cv-dinheiro">
            <h2>O dinheiro fica na conta de vocês.</h2>
            <p className="cv-texto">O Juntô não é banco, não recebe dinheiro e nunca pede senha de banco, cartão ou Pix. Vocês guardam onde quiserem e marcam aqui.</p>
          </div>
        </section>

        <section className="cv-faixa">
          <div className="cv-largura cv-perguntas">
            <h2>Perguntas rápidas</h2>
            <div>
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

      <footer className="cv-faixa is-noite cv-fim">
        <div className="cv-largura">
          <h2>Uma meta, um pote e dois rivais.</h2>
          <Entradas />
          <p>Idealizado por Louise e criado por Matheus</p>
          <Documentos ajuda="/conheca" />
        </div>
      </footer>
    </div>
  );
}
