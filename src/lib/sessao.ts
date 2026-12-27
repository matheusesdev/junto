import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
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
  const pessoas: [Usuario, Usuario | null] = eu.lado === 1 ? [eu, par] : [par ?? { id: 0, nome: "Seu par", casal: eu.casal, lado: 1 }, eu];
  return { eu, par, pessoas };
});

export async function iniciarSessao(usuarioId: number): Promise<void> {
  const { token, expiraEm } = await abrirSessao(usuarioId);
  (await cookies()).set(NOME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiraEm,
  });
}

export async function encerrarSessao(): Promise<void> {
  const loja = await cookies();
  const token = loja.get(NOME)?.value;
  if (token) await fecharSessao(token);
  loja.delete(NOME);
}
