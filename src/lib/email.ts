import { createTransport } from "nodemailer";
import { NOME_MARCA } from "./marca";

export type Carta = { para: string; assunto: string; linhas: string[]; codigo?: string; botao?: { texto: string; url: string }; /** Para onde vai a resposta, quando não é o Juntô. */ responder?: string; anexos?: { nome: string; tipo: string; dados: Buffer }[] };

const escapar = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** Carregado só aqui: quase nunca é preciso. E se o banco também estiver fora do ar, o envio falha do mesmo jeito, sem quebrar a tela. */
async function contarFalha(codigo: string): Promise<void> {
  try {
    await (await import("./falhas")).emailFalhou(codigo);
  } catch (e) { console.error("Falha de e-mail não anotada", (e as Error).message); }
}

/** Envia pela conta do Gmail do Juntô. `EMAIL_SERVIDOR` troca o Gmail por outro servidor, nos testes. */
export async function mandar({ para, assunto, linhas, codigo, botao, responder, anexos }: Carta): Promise<boolean> {
  const { EMAIL_USUARIO: user, EMAIL_SENHA: pass, EMAIL_SERVIDOR: url } = process.env;
  if (!url && !(user && pass)) {
    console.error("E-mail não enviado: faltam EMAIL_USUARIO e EMAIL_SENHA");
    await contarFalha("sem senha");
    return false;
  }
  const tempo = { connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12_000 };
  // As senhas de app do Google são mostradas com espaços.
  const carteiro = createTransport(url ? { url, ...tempo } : { host: "smtp.gmail.com", port: 465, secure: true, auth: { user: user!, pass: pass!.replace(/\s/g, "") }, ...tempo });
  const p = (t: string) => `<p style="margin:0 0 16px">${escapar(t)}</p>`;
  try {
    await carteiro.sendMail({
      from: { name: NOME_MARCA, address: user ?? "teste@localhost" },
      to: { name: "", address: para },
      replyTo: responder && { name: "", address: responder },
      subject: assunto,
      attachments: anexos?.map((a) => ({ filename: a.nome, content: a.dados, contentType: a.tipo })),
      text: [linhas[0], ...(codigo ? [codigo] : []), ...(botao ? [`${botao.texto}: ${botao.url}`] : []), ...linhas.slice(1)].join("\n\n"),
      html: `<div style="max-width:440px;margin:0 auto;padding:24px;font:16px/1.5 Arial,sans-serif;color:#1f1b16"><h1 style="margin:0 0 20px;font-size:26px;color:#a5662a">${NOME_MARCA}</h1>${p(linhas[0])}${codigo ? `<p style="margin:0 0 16px;padding:18px;background:#f3ede4;border-radius:14px;text-align:center;font:bold 32px/1 monospace;letter-spacing:8px">${codigo}</p>` : ""}${botao ? `<p style="margin:24px 0"><a href="${escapar(botao.url)}" style="display:inline-block;padding:15px 28px;border-radius:999px;background:#a5662a;color:#ffffff;font-weight:bold;text-decoration:none">${escapar(botao.texto)}</a></p>` : ""}${linhas.slice(1).map(p).join("")}</div>`,
    });
    return true;
  } catch (erro) {
    // Sem o endereço de quem ia receber: o registro da hospedagem não é lugar de dado pessoal.
    const { code, responseCode, response } = erro as { code?: string; responseCode?: number; response?: string };
    console.error("E-mail não enviado", code, responseCode ?? "");
    // 5.1.x é endereço que não existe: problema de quem digitou, e não do Juntô.
    if (!/\b5\.1\.\d/.test(response ?? "")) await contarFalha([code, responseCode].filter(Boolean).join(" ") || "sem código");
    return false;
  }
}
