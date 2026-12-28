"use server";

import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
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
