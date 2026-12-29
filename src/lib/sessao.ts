import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { cabeMais, type Acao } from "./limites";
import { abrirSessao, fecharSessao, parceiroDe, usuarioDaSessao, type Usuario } from "./contas";

const NOME = "sessao";

export const tokenAtual = async () => (await cookies()).get(NOME)?.value;

export const usuarioAtual = cache(async (): Promise<Usuario | null> => {
  const token = await tokenAtual();
  return token ? usuarioDaSessao(token) : null;
});

export async function exigirUsuario(): Promise<Usuario> {
  return (await usuarioAtual()) ?? redirect("/entrar");
}

/** As duas pessoas, sempre na mesma ordem para os dois verem o placar igual. */
export const casal = cache(async () => {
  const eu = await exigirUsuario();
  const par = await parceiroDe(eu.id);
  const pessoas: [Usuario, Usuario | null] = eu.lado === 1 ? [eu, par] : [par ?? { id: 0, nome: "Seu par", casal: eu.casal, lado: 1, cor: null }, eu];
  return { eu, par, pessoas };
});

export async function iniciarSessao(usuarioId: number): Promise<string> {
  const { token, expiraEm } = await abrirSessao(usuarioId);
  (await cookies()).set(NOME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiraEm,
  });
  return token;
}

export async function encerrarSessao(): Promise<void> {
  const loja = await cookies();
  const token = loja.get(NOME)?.value;
  if (token) await fecharSessao(token);
  loja.delete(NOME);
}

const PEDIDO = "pedido";
/** O pedido de código em andamento neste navegador (cadastro, senha ou e-mail). */
export const pedidoAtual = async () => (await cookies()).get(PEDIDO)?.value;
export async function guardarPedido(token: string | null): Promise<void> {
  const loja = await cookies();
  if (token) loja.set(PEDIDO, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
  else loja.delete(PEDIDO);
}

/** A rede de quem pediu. Na Vercel, é ela que escreve este cabeçalho. */
export const redeAtual = async () => (await headers()).get("x-real-ip") ?? "local";

/** Segura robôs: conta as tentativas da rede de quem pediu. */
export async function redeDentroDoLimite(acao: Acao): Promise<boolean> {
  return cabeMais(acao, await redeAtual());
}
