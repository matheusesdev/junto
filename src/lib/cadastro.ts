import { createHash, randomBytes, randomInt } from "node:crypto";
import type { PoolClient } from "pg";
import { banco, transacao } from "./banco";
import { conferirSenha, gerarHash, hashDoToken, porNoCasal, type Resultado, type Usuario } from "./contas";
import { gastarConvite, gastarConviteDoEmail, lerConvite, lerConviteDoEmail } from "./convites";
import { chegou } from "./divisao";
import { mandar, type Carta } from "./email";
import { podeEnviar, VARIOS } from "./envios";
import { cabeMais, redeDe } from "./limites";
import { SITE } from "./marca";
import { VERSAO } from "./termos";
import { limparEmail, limparNome, problemaNaSenha, problemaNoCadastro, problemaNoConvidado, problemaNoEmail, type DadosDoCadastro, type DadosDoConvidado, type Problema } from "./validar";

const MINUTOS = 10, TENTATIVAS = 5, REENVIOS = 4, ESPERA = 60;

type Tipo = "conta" | "senha" | "email";
type NovaConta = { nome: string; sobrenome: string; senhaHash: string; convite: string | null; par?: string | null; termos: { versao: string; em: string } };
export type Pedido = { tipo: Tipo; email: string };
export type Falha = { ok: false; erro: string; campo?: string };
type Mandar = (c: Carta) => Promise<boolean>;
const falha = (p: Problema): Falha => ({ ok: false, ...p });
const NAO_FOI = "Não conseguimos enviar o e-mail agora. Tente de novo daqui a pouco.";

/** Aberto ao público só com CADASTRO_ABERTO=sim. Fechado, entra quem tem um convite. */
export const cadastroAberto = () => process.env.CADASTRO_ABERTO === "sim";

// O token, que só o navegador tem, entra na conta: com o banco na mão, não dá para descobrir os 6 números.
const hashDoCodigo = (token: string, codigo: string) => createHash("sha256").update(`${token}:${codigo}`).digest("hex");
const novoCodigo = () => String(randomInt(1_000_000)).padStart(6, "0");

function carta(tipo: Tipo, para: string, serve: boolean, codigo: string): Carta {
  if (!serve)
    return {
      para, assunto: "Você já tem conta no Juntô",
      linhas: ["Alguém tentou usar este e-mail num cadastro do Juntô, mas ele já tem conta.", "Se foi você, é só entrar com este e-mail. Se esqueceu a senha, toque em \"Esqueci a senha\" na tela de entrada.", "Se não foi você, pode ignorar. Nada mudou na sua conta."],
    };
  const [assunto, abertura] = {
    conta: ["Seu código do Juntô", "Digite este código no Juntô para terminar o cadastro:"],
    senha: ["Trocar a senha do Juntô", "Digite este código no Juntô para criar uma senha nova:"],
    email: ["Confirme seu e-mail no Juntô", "Digite este código no Juntô para confirmar o seu e-mail:"],
  }[tipo];
  return { para, assunto, codigo, linhas: [abertura, `Ele vale por ${MINUTOS} minutos. O Juntô nunca pede este código por mensagem ou ligação.`, "Se não foi você, ignore este e-mail. Sem o código, nada acontece."] };
}

async function guardar(d: { tipo: Tipo; email: string; serve: boolean; usuarioId?: number; dados?: NovaConta }): Promise<{ token: string; codigo: string }> {
  const token = randomBytes(32).toString("base64url"), codigo = novoCodigo();
  await apagarVencidas();
  await banco().query(
    `insert into confirmacoes (token_hash, tipo, email, serve, codigo_hash, usuario_id, dados, expira_em)
     values ($1, $2, $3, $4, $5, $6, $7, now() + make_interval(mins => $8))`,
    [hashDoToken(token), d.tipo, d.email, d.serve, hashDoCodigo(token, codigo), d.usuarioId ?? null, d.dados ? JSON.stringify(d.dados) : null, MINUTOS],
  );
  return { token, codigo };
}

export async function apagarVencidas(): Promise<void> {
  await banco().query("delete from envios where em < now() - interval '1 day'");
  await banco().query("delete from tentativas where em < now() - interval '1 day'");
  await banco().query("delete from confirmacoes where expira_em < now()");
  await banco().query("delete from convites where expira_em < now()"); // leva junto o e-mail de quem não aceitou
}
export const esquecerPedido = (token: string) => banco().query("delete from confirmacoes where token_hash = $1", [hashDoToken(token)]);

const temConta = async (email: string) => (await banco().query<{ id: number }>("select id from usuarios where email = $1", [email])).rows[0]?.id;

/** Guarda o cadastro à espera do código. Se o e-mail já tem conta, a tela é igual e quem fica sabendo é só o dono do e-mail. */
export async function pedirConta(d: DadosDoCadastro & { convite: string | null }, enviar: Mandar = mandar): Promise<Resultado<string> | Falha> {
  const problema = problemaNoCadastro(d);
  if (problema) return falha(problema);
  if (d.convite ? !(await lerConvite(d.convite)) : !cadastroAberto())
    return { ok: false, erro: d.convite ? "Esse convite não vale mais. Peça outro link ao seu par." : "O cadastro ainda não abriu." };
  const email = limparEmail(d.email);
  const senhaHash = await gerarHash(d.senha);
  const serve = !(await temConta(email));
  const limite = await podeEnviar(email, true);
  if (limite) return { ok: false, erro: limite };
  const { token, codigo } = await guardar({ tipo: "conta", email, serve, dados: serve ? { nome: limparNome(d.nome), sobrenome: limparNome(d.sobrenome), senhaHash, convite: d.convite, par: d.convite ? null : limparEmail(d.emailPar ?? "") || null, termos: { versao: VERSAO, em: new Date().toISOString() } } : undefined });
  if (await enviar(carta("conta", email, serve, codigo))) return { ok: true, valor: token };
  await esquecerPedido(token);
  return { ok: false, erro: NAO_FOI };
}

/** Quantos códigos de senha cada rede pede para um endereço. Uma rede no limite não impede o dono de pedir da dele. */
const senhaPara = (email: string, rede: string) => cabeMais("senhaPara", hashDoToken(`${email} ${redeDe(rede)}`));

/** `entregar` roda depois da resposta: a demora do envio não revela se o e-mail tem conta. */
export async function pedirSenha(digitado: string, rede: string, enviar: Mandar = mandar): Promise<(Resultado<string> & { entregar?: () => Promise<unknown> }) | Falha> {
  const problema = problemaNoEmail(digitado, digitado);
  if (problema) return falha(problema);
  const email = limparEmail(digitado);
  const id = await temConta(email);
  if (!(await senhaPara(email, rede))) return { ok: false, erro: VARIOS };
  const limite = await podeEnviar(email, id !== undefined, "senha");
  if (limite) return { ok: false, erro: limite };
  const { token, codigo } = await guardar({ tipo: "senha", email, serve: id !== undefined, usuarioId: id });
  return { ok: true, valor: token, entregar: async () => id !== undefined && enviar(carta("senha", email, true, codigo)) };
}

export async function pedirTrocaDeEmail(eu: { id: number }, d: { email: string; confirmaEmail: string; senha: string }, enviar: Mandar = mandar): Promise<Resultado<string> | Falha> {
  const problema = problemaNoEmail(d.email, d.confirmaEmail);
  if (problema) return falha(problema);
  const conferida = await conferirSenha(eu.id, d.senha);
  if (!conferida.ok) return conferida;
  const email = limparEmail(d.email);
  const dono = await temConta(email);
  if (dono === eu.id) return { ok: false, erro: "Esse já é o seu e-mail." };
  if (!(await cabeMais("trocaDeEmail", `conta ${eu.id}`))) return { ok: false, erro: "Você já pediu várias trocas de e-mail. Espere uma hora e tente de novo." };
  const limite = await podeEnviar(email, true);
  if (limite) return { ok: false, erro: limite };
  const { token, codigo } = await guardar({ tipo: "email", email, serve: dono === undefined, usuarioId: eu.id });
  if (await enviar(carta("email", email, dono === undefined, codigo))) return { ok: true, valor: token };
  await esquecerPedido(token);
  return { ok: false, erro: NAO_FOI };
}

export async function pedidoDe(token: string): Promise<Pedido | null> {
  const { rows } = await banco().query<Pedido>("select tipo, email from confirmacoes where token_hash = $1 and expira_em > now()", [hashDoToken(token)]);
  return rows[0] ?? null;
}

/** Outro código para o mesmo pedido, com o prazo inteiro. O anterior para de valer. `entregar`: como em pedirSenha. */
export async function reenviar(token: string, rede: string, enviar: Mandar = mandar): Promise<Resultado<null> & { entregar?: () => Promise<unknown> }> {
  const { rows } = await banco().query<Pedido & { serve: boolean; pronto: boolean; envios: number }>(
    `select tipo, email, serve, envios, enviado_em < now() - make_interval(secs => $2) as pronto from confirmacoes where token_hash = $1 and expira_em > now()`,
    [hashDoToken(token), ESPERA],
  );
  const p = rows[0];
  if (!p) return { ok: false, erro: "Esse pedido venceu. Comece de novo." };
  if (p.envios >= REENVIOS) return { ok: false, erro: "Já enviamos vários códigos. Confira o e-mail digitado e comece de novo." };
  if (!p.pronto) return { ok: false, erro: "Espere um minuto antes de pedir outro código." };
  const vai = p.serve || p.tipo !== "senha";
  if (p.tipo === "senha" && !(await senhaPara(p.email, rede))) return { ok: false, erro: VARIOS };
  const limite = await podeEnviar(p.email, vai, p.tipo === "senha" ? "senha" : "geral");
  if (limite) return { ok: false, erro: limite };
  const codigo = novoCodigo();
  const { rowCount } = await banco().query(
    `update confirmacoes set codigo_hash = $2, tentativas = 0, envios = envios + 1, enviado_em = now(), expira_em = now() + make_interval(mins => $4)
      where token_hash = $1 and envios = $3`,
    [hashDoToken(token), hashDoCodigo(token, codigo), p.envios, MINUTOS],
  );
  if (p.tipo === "senha") return { ok: true, valor: null, entregar: async () => Boolean(rowCount) && vai && enviar(carta(p.tipo, p.email, true, codigo)) };
  if (rowCount && vai && !(await enviar(carta(p.tipo, p.email, p.serve, codigo)))) return { ok: false, erro: NAO_FOI };
  return { ok: true, valor: null };
}

export type Confirmado = { tipo: Tipo; usuario: Usuario; comPar: boolean; convidar: string | null; emailAntigo: string | null; senhaDe: string | null };

/** Confere o código e faz o que ele autoriza: criar a conta, trocar a senha ou trocar o e-mail. */
export async function confirmar(token: string, digitado: string, nova?: { senha: string; confirmaSenha: string }): Promise<Resultado<Confirmado> | Falha> {
  const pedido = await pedidoDe(token);
  const venceu = { ok: false, erro: "Esse código venceu ou já teve tentativas demais. Peça outro." } as const;
  if (!pedido) return venceu;
  const codigo = digitado.replace(/\D/g, "");
  if (codigo.length !== 6) return { ok: false, campo: "codigo", erro: "O código tem 6 números." };
  if (pedido.tipo === "senha") {
    const problema = problemaNaSenha(nova?.senha ?? "", nova?.confirmaSenha ?? "", [pedido.email.split("@")[0]]);
    if (problema) return falha(problema); // antes de gastar uma tentativa
  }
  const senhaHash = pedido.tipo === "senha" ? await gerarHash(nova!.senha) : null;
  // Conta a tentativa e lê numa tacada só: pedidos juntos não ganham chutes a mais.
  const { rows } = await banco().query<{ serve: boolean; codigo_hash: string; usuario_id: number | null; dados: NovaConta | null; tentativas: number }>(
    `update confirmacoes set tentativas = tentativas + 1 where token_hash = $1 and tentativas < $2 and expira_em > now()
     returning serve, codigo_hash, usuario_id, dados, tentativas`,
    [hashDoToken(token), TENTATIVAS],
  );
  const p = rows[0];
  if (!p) return venceu;
  if (!p.serve || p.codigo_hash !== hashDoCodigo(token, codigo))
    return p.tentativas >= TENTATIVAS ? venceu : { ok: false, campo: "codigo", erro: "Código incorreto. Confira o e-mail mais recente que enviamos." };
  try {
    return await transacao((c) => cumprir(c, hashDoToken(token), pedido, p, senhaHash));
  } catch (erro) {
    if ((erro as { constraint?: string }).constraint === "usuarios_email") return { ok: false, erro: "Esse e-mail já tem conta. Entre com ele." };
    throw erro;
  }
}

async function cumprir(c: PoolClient, tokenHash: string, { tipo, email }: Pedido, p: { usuario_id: number | null; dados: NovaConta | null }, senhaHash: string | null): Promise<Resultado<Confirmado> | Falha> {
  if (!(await c.query("delete from confirmacoes where token_hash = $1", [tokenHash])).rowCount) return { ok: false, erro: "Esse código já foi usado." };
  const PESSOA = "id, nome, casal_id as casal, lado";
  if (tipo === "conta") {
    const { convite, par, ...conta } = p.dados!;
    const casal = convite ? await gastarConvite(c, convite) : null;
    const usuario = convite && !casal ? null : await porNoCasal(c, casal, { ...conta, email });
    if (!usuario) return { ok: false, erro: "Esse convite não vale mais. Peça outro link ao seu par." };
    if (casal !== null) await chegou(c, casal, usuario.lado);
    return { ok: true, valor: { tipo, usuario, comPar: casal !== null, convidar: par ?? null, emailAntigo: null, senhaDe: null } };
  }
  const antes = (await c.query<{ email: string | null }>("select email from usuarios where id = $1 for update", [p.usuario_id])).rows[0];
  const { rows } = tipo === "senha"
    // Se a conta trocou de e-mail nesse meio-tempo, o código do antigo não serve mais.
    ? await c.query<Usuario>(`update usuarios set senha_hash = $2, recuperacao_hash = null where id = $1 and email = $3 returning ${PESSOA}`, [p.usuario_id, senhaHash, email])
    : await c.query<Usuario>(`update usuarios set email = $2, recuperacao_hash = null where id = $1 returning ${PESSOA}`, [p.usuario_id, email]);
  if (!rows[0]) return { ok: false, erro: "Esse código não vale mais. Comece de novo." };
  if (tipo === "senha") await c.query("delete from sessoes where usuario_id = $1", [p.usuario_id]);
  await c.query("delete from confirmacoes where usuario_id = $1", [p.usuario_id]);
  return { ok: true, valor: { tipo, usuario: rows[0], comPar: false, convidar: null, emailAntigo: tipo === "email" ? antes.email : null, senhaDe: tipo === "senha" ? email : null } };
}

/**
 * Quem recebeu o convite por e-mail: a prova que veio na mensagem já mostra que o endereço é da pessoa, então a conta nasce sem código.
 * O e-mail é o do convite, nunca o que vier da tela.
 */
export async function aceitarPeloEmail(d: DadosDoConvidado & { convite: string; prova: string }): Promise<Resultado<Usuario> | Falha> {
  const vencido = { ok: false, erro: "Esse convite não vale mais. Peça outro ao seu par." } as const;
  const convite = await lerConviteDoEmail(d.convite, d.prova);
  if (!convite) return vencido;
  const problema = problemaNoConvidado(d, convite.email);
  if (problema) return falha(problema);
  const senhaHash = await gerarHash(d.senha);
  try {
    return await transacao(async (c): Promise<Resultado<Usuario>> => {
      const gasto = await gastarConviteDoEmail(c, d.convite, d.prova);
      if (!gasto) return vencido;
      const usuario = await porNoCasal(c, gasto.casal, { nome: limparNome(d.nome), sobrenome: limparNome(d.sobrenome), senhaHash, email: gasto.email, termos: { versao: VERSAO, em: new Date().toISOString() } });
      if (!usuario) return vencido;
      await c.query("delete from confirmacoes where email = $1 and tipo = 'conta'", [gasto.email]);
      await chegou(c, gasto.casal, usuario.lado);
      return { ok: true, valor: usuario };
    });
  } catch (erro) {
    if ((erro as { constraint?: string }).constraint === "usuarios_email") return { ok: false, erro: "Esse e-mail já tem conta. Toque em \"Já tenho conta\" para entrar e aceitar o convite." };
    throw erro;
  }
}

/** Quem tinha o e-mail antigo fica sabendo, para o caso de não ter sido a própria pessoa. */
export const avisarEmailAntigo = (para: string, enviar: Mandar = mandar) => enviar({
  para, assunto: "O e-mail da sua conta do Juntô mudou",
  linhas: ["A sua conta do Juntô agora usa outro e-mail, e este aqui não serve mais para entrar.", "Se não foi você, responda a esta mensagem o quanto antes."],
});

export const avisarSenhaTrocada = (para: string, enviar: Mandar = mandar) => enviar({
  para, assunto: "A senha da sua conta do Juntô mudou",
  linhas: ["A senha da sua conta do Juntô acabou de ser trocada, e os outros aparelhos saíram da conta.", "Se não foi você, toque em \"Esqueci a senha\" na tela de entrada para criar outra e responda a esta mensagem."],
});

/** Quando quem exclui é o dono, pelo painel. O motivo vai escrito, como os Termos prometem. */
export const avisarContaExcluida = (para: string, motivo: string, enviar: Mandar = mandar) => enviar({
  para, assunto: "Sua conta do Juntô foi apagada",
  linhas: ["Quem cuida do Juntô apagou a sua conta e tudo o que era seu.", `Motivo: ${motivo}`, "As cópias de segurança que ainda têm esses dados somem em até 30 dias.", "Se você tem alguma dúvida ou não concorda, responda a esta mensagem."],
});

/** O dono manda pelo painel. Não leva código nem link secreto: quem recebe pede o código dali, no aparelho que vai usar. */
export async function ajudarAEntrar(usuarioId: number, enviar: Mandar = mandar): Promise<string | null> {
  const { rows: [p] } = await banco().query<{ nome: string; email: string | null }>("select nome, email from usuarios where id = $1", [usuarioId]);
  if (!p) return "Essa conta não existe mais.";
  if (!p.email) return "Essa conta não tem e-mail.";
  const limite = await podeEnviar(p.email, true);
  if (limite) return limite;
  const foi = await enviar({
    para: p.email, assunto: "Como voltar a entrar no Juntô",
    linhas: [`Oi, ${p.nome}! Para voltar a entrar no Juntô, toque no botão e digite este e-mail. Mandamos um código na hora, e com ele você cria uma senha nova.`, "O que você guardou continua lá.", "Se você não pediu ajuda, pode ignorar. Nada mudou na sua conta."],
    botao: { texto: "Criar uma senha nova", url: `${SITE}/recuperar` },
  });
  return foi ? null : NAO_FOI;
}

export const avisarContaApagada = (para: string, enviar: Mandar = mandar) => enviar({
  para, assunto: "Sua conta do Juntô foi apagada",
  linhas: ["A sua conta do Juntô e tudo o que era seu foram apagados, como você pediu. As cópias de segurança que ainda têm esses dados somem em até 30 dias.", "Se não foi você, responda a esta mensagem o quanto antes."],
});
