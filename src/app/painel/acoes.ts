"use server";

import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { avisarSaida } from "@/lib/avisos";
import { ajudarAEntrar, avisarContaExcluida } from "@/lib/cadastro";
import { excluirPeloPainel } from "@/lib/conta";
import { convidarPeloPainel } from "@/lib/convites";
import { devolverTrofeus } from "@/lib/jogo";
import { abrirPainel, donoDaSessao, fecharPainel } from "@/lib/dono";
import { mudarSituacao, responder, type Situacao } from "@/lib/mensagens";
import { encerrarSessao, tokenAtual } from "@/lib/sessao";

/** Toda ação do painel passa por aqui: qualquer um pode chamar uma ação, mesmo sem ver a tela. */
async function exigirPainel(): Promise<string> {
  const token = await tokenAtual();
  const dono = token ? await donoDaSessao(token) : null;
  if (!dono?.aberto) notFound();
  return token!;
}

export async function entrarNoPainel(senha: string): Promise<string | null> {
  const token = await tokenAtual();
  if (!token || typeof senha !== "string") return "Não deu para abrir.";
  const r = await abrirPainel(token, senha);
  if (!r.ok) return r.erro;
  revalidatePath("/painel", "layout");
  return null;
}
/** Sai da conta que está aberta e volta para cá depois de entrar com a certa. */
export async function entrarComOutra(): Promise<void> {
  await encerrarSessao();
  redirect("/entrar?ir=painel");
}
/** Para abrir de novo, só com a senha. Se o painel já tinha fechado sozinho, sair também funciona. */
export async function sairDoPainel(): Promise<void> {
  const token = await tokenAtual();
  if (token) await fecharPainel(token);
  redirect("/");
}
export async function responderMensagem(id: string, texto: string): Promise<string | null> {
  await exigirPainel();
  if (typeof id !== "string" || typeof texto !== "string") return "Escreva a resposta.";
  const erro = await responder(id, texto);
  if (!erro) revalidatePath("/painel", "layout");
  return erro;
}
export async function moverMensagem(id: string, para: Situacao): Promise<string | null> {
  await exigirPainel();
  if (!(await mudarSituacao(String(id), para))) return "Essa mensagem não existe mais.";
  revalidatePath("/painel", "layout");
  return null;
}

const ehId = (id: unknown): id is number => Number.isSafeInteger(id) && (id as number) > 0;
export async function mandarAjuda(id: number): Promise<string | null> {
  await exigirPainel();
  return ehId(id) ? ajudarAEntrar(id) : "Essa conta não existe mais.";
}
export async function convidarParDe(id: number, email: string): Promise<string | null> {
  await exigirPainel();
  if (!ehId(id) || typeof email !== "string") return "Confira o e-mail.";
  const erro = await convidarPeloPainel(id, email);
  revalidatePath("/painel", "layout"); // mesmo sem o e-mail sair, o convite pode ter mudado
  return erro;
}
/** `osDois`: o casal inteiro. O motivo vai no e-mail de cada um que sai. */
export async function excluirPessoa(id: number, d: { osDois: boolean; nome: string; motivo: string }): Promise<string | null> {
  await exigirPainel();
  if (!ehId(id) || typeof d?.nome !== "string" || typeof d.motivo !== "string") return "Confira os campos.";
  const motivo = d.motivo.trim().slice(0, 300);
  if (!motivo) return "Escreva o motivo. Ele vai no e-mail para a pessoa.";
  const r = await excluirPeloPainel(id, d.osDois === true, d.nome);
  if (!r.ok) return r.erro;
  const { casal, nome, emails, par } = r.valor;
  for (const e of emails) after(() => avisarContaExcluida(e, motivo));
  if (par) {
    await devolverTrofeus(casal);
    after(() => avisarSaida(par, nome).catch((e) => console.error("Aviso da saída falhou", e)));
  }
  revalidatePath("/painel", "layout");
  return null;
}
