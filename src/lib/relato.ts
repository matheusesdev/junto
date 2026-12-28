import { randomUUID } from "node:crypto";
import { mandar, type Carta } from "./email";
import { podeEnviar, VARIOS } from "./envios";
import { fotoValida } from "./jogo";
import { guardarMensagem, type GuardarVideo } from "./mensagens";
import { SITE } from "./marca";
import { contato } from "./termos";
import { emailValido, limparEmail, PRINTS_MAXIMO, RELATO_MAXIMO, TIPOS_DE_RELATO, VIDEO_MAXIMO, VIDEOS, type TipoDeRelato } from "./validar";

/** O que a tela conta. Nada aqui é de confiança: qualquer um pode mandar qualquer coisa. */
export type Relato = { tipo: string; texto: string; email: string; fotos: Buffer[]; video?: { tipo: string; dados: Buffer }; tela: string; codigo: string; medida: string; navegador: string };
export type QuemRelata = { id: number; nome: string; email: string | null } | null;

const APARELHOS: [RegExp, string][] = [[/iPhone/, "iPhone"], [/iPad/, "iPad"], [/Android/, "Android"], [/Windows/, "Windows"], [/Mac OS/, "Mac"], [/Linux/, "Linux"]];
const umaLinha = (t: string, ate: number) => t.replace(/\s+/g, " ").trim().slice(0, ate);

export const deOnde = (medida: string, navegador: string) => ({
  aparelho: `${APARELHOS.find(([e]) => e.test(navegador))?.[1] ?? "não identificado"}${/^\d{2,5}x\d{2,5}( app)?$/.test(medida) ? `, tela de ${medida.replace(" app", ", aberto pelo ícone")}` : ""}`,
  navegador: umaLinha(navegador, 300) || "não informado",
});

/** Olha o começo do arquivo, e não só o nome: MP4 e MOV trazem "ftyp", WebM começa sempre igual. */
const videoValido = ({ tipo, dados }: { tipo: string; dados: Buffer }) =>
  Object.hasOwn(VIDEOS, tipo) && dados.length <= VIDEO_MAXIMO && (tipo === "video/webm" ? dados.subarray(0, 4).toString("hex") === "1a45dfa3" : dados.subarray(4, 8).toString() === "ftyp");

export const NAO_FOI = () => `Não conseguimos enviar agora. Tente de novo ou escreva para ${contato()}.`;

/** Põe o relato no painel do dono e manda uma cópia para o e-mail do Juntô. Basta um dos dois dar certo. Devolve o que deu errado, ou null. */
export async function relatar(quem: QuemRelata, r: Relato, enviar: (c: Carta) => Promise<boolean> = mandar, guardarVideo?: GuardarVideo): Promise<string | null> {
  const tipo = Object.hasOwn(TIPOS_DE_RELATO, r.tipo) ? TIPOS_DE_RELATO[r.tipo as TipoDeRelato] : null;
  const texto = r.texto.trim();
  if (!tipo) return "Escolha uma das três opções.";
  if (!texto) return "Conte o que aconteceu.";
  if (texto.length > RELATO_MAXIMO) return `Cabem até ${RELATO_MAXIMO} letras. Encurte um pouco.`;
  if (r.fotos.length > PRINTS_MAXIMO) return `Cabem até ${PRINTS_MAXIMO} prints.`;
  if (!r.fotos.every(fotoValida)) return "Não consegui usar uma das imagens. Tente outra.";
  if (r.video && !videoValido(r.video)) return "Não consegui usar esse vídeo. Tente outro.";
  const digitado = limparEmail(r.email);
  if (!quem?.email && digitado && !emailValido(digitado)) return "Confira o e-mail, ou deixe em branco.";
  const responder = quem?.email ?? (digitado || undefined);
  // Conta como qualquer outro envio do dia. Quem está de fora já passou pelo limite da rede.
  const semEnvio = await podeEnviar(`relato:${quem?.id ?? randomUUID()}`, true);
  if (semEnvio === VARIOS) return `Já recebemos várias mensagens agora há pouco. Tente daqui a uma hora ou escreva para ${contato()}.`;
  const tela = /^\/[a-z-]+$|^\/$/.test(r.tela) ? r.tela : null, codigo = /^[\w@-]{1,60}$/.test(r.codigo) ? r.codigo : null;
  const { aparelho, navegador } = deOnde(r.medida, r.navegador);
  const guardada = await guardarMensagem({ usuarioId: quem?.id ?? null, email: quem?.email ? null : (responder ?? null), tipo: r.tipo as TipoDeRelato, texto, tela, codigo, aparelho, navegador, fotos: r.fotos, video: r.video }, guardarVideo)
    .catch((e) => { console.error("Mensagem fora do painel", e); return null; });
  // Acabaram os e-mails do dia: fica só no painel, e a pessoa não perde o que escreveu.
  const foi = !semEnvio && await enviar({
    para: contato(),
    assunto: `[${tipo}] ${umaLinha(texto, 60)}`,
    responder,
    anexos: [
      ...r.fotos.map((dados, i) => ({ nome: `print-${i + 1}.jpg`, tipo: "image/jpeg", dados })),
      ...(r.video ? [{ nome: `video.${VIDEOS[r.video.tipo]}`, tipo: r.video.tipo, dados: r.video.dados }] : []),
    ],
    linhas: [
      ...texto.split(/\n+/),
      "—",
      quem ? `De ${quem.nome}, conta ${quem.id}.` : "De alguém que não estava na conta.",
      responder ? `Para responder, abra ${SITE}/painel ou responda este e-mail${quem?.email ? "" : ". O endereço foi digitado e não foi conferido"}.` : "A pessoa não deixou um e-mail para resposta.",
      ...(tela ? [`Tela: ${tela}`] : []),
      ...(codigo ? [`Código do erro: ${codigo}`] : []),
      `Aparelho: ${aparelho}`,
      `Navegador: ${navegador}`,
    ],
  });
  return foi || guardada ? null : NAO_FOI();
}
