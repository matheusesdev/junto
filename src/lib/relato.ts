import { randomUUID } from "node:crypto";
import { mandar, type Carta } from "./email";
import { podeEnviar } from "./envios";
import { fotoValida } from "./jogo";
import { contato } from "./termos";
import { emailValido, limparEmail, RELATO_MAXIMO, TIPOS_DE_RELATO, type TipoDeRelato } from "./validar";

/** O que a tela conta. Nada aqui é de confiança: qualquer um pode mandar qualquer coisa. */
export type Relato = { tipo: string; texto: string; email: string; foto?: Buffer; tela: string; codigo: string; medida: string; navegador: string };
export type QuemRelata = { id: number; nome: string; email: string | null } | null;

const APARELHOS: [RegExp, string][] = [[/iPhone/, "iPhone"], [/iPad/, "iPad"], [/Android/, "Android"], [/Windows/, "Windows"], [/Mac OS/, "Mac"], [/Linux/, "Linux"]];
const umaLinha = (t: string, ate: number) => t.replace(/\s+/g, " ").trim().slice(0, ate);

export const NAO_FOI = () => `Não conseguimos enviar agora. Tente de novo ou escreva para ${contato()}.`;

/** Manda o relato para o e-mail do Juntô. Não fica nada no banco. Devolve o que deu errado, ou null. */
export async function relatar(quem: QuemRelata, r: Relato, enviar: (c: Carta) => Promise<boolean> = mandar): Promise<string | null> {
  const tipo = Object.hasOwn(TIPOS_DE_RELATO, r.tipo) ? TIPOS_DE_RELATO[r.tipo as TipoDeRelato] : null;
  const texto = r.texto.trim();
  if (!tipo) return "Escolha uma das três opções.";
  if (!texto) return "Conte o que aconteceu.";
  if (texto.length > RELATO_MAXIMO) return `Cabem até ${RELATO_MAXIMO} letras. Encurte um pouco.`;
  if (r.foto && !fotoValida(r.foto)) return "Não consegui usar essa imagem. Tente outra.";
  const digitado = limparEmail(r.email);
  if (!quem?.email && digitado && !emailValido(digitado)) return "Confira o e-mail, ou deixe em branco.";
  const responder = quem?.email ?? (digitado || undefined);
  // Conta como qualquer outro envio do dia. Quem está de fora já passou pelo limite da rede.
  if (await podeEnviar(`relato:${quem?.id ?? randomUUID()}`, true)) return `Já recebemos várias mensagens agora há pouco. Tente daqui a uma hora ou escreva para ${contato()}.`;
  const foi = await enviar({
    para: contato(),
    assunto: `[${tipo}] ${umaLinha(texto, 60)}`,
    responder,
    anexo: r.foto && { nome: "print.jpg", dados: r.foto },
    linhas: [
      ...texto.split(/\n+/),
      "—",
      quem ? `De ${quem.nome}, conta ${quem.id}.` : "De alguém que não estava na conta.",
      responder ? `Para responder, é só responder este e-mail${quem?.email ? "" : ". O endereço foi digitado e não foi conferido"}.` : "A pessoa não deixou um e-mail para resposta.",
      ...(/^\/[a-z-]+$|^\/$/.test(r.tela) ? [`Tela: ${r.tela}`] : []),
      ...(/^[\w@-]{1,60}$/.test(r.codigo) ? [`Código do erro: ${r.codigo}`] : []),
      `Aparelho: ${APARELHOS.find(([e]) => e.test(r.navegador))?.[1] ?? "não identificado"}${/^\d{2,5}x\d{2,5}( app)?$/.test(r.medida) ? `, tela de ${r.medida.replace(" app", ", aberto pelo ícone")}` : ""}`,
      `Navegador: ${umaLinha(r.navegador, 300) || "não informado"}`,
    ],
  });
  return foi ? null : NAO_FOI();
}
