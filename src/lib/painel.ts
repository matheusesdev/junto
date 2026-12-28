import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { donoDaSessao } from "./dono";
import { tokenAtual, usuarioAtual } from "./sessao";

/** Para as outras contas, a página não existe. Sem conta aberta, pede para entrar: o dono também chega assim num aparelho novo. */
export const donoAtual = cache(async () => {
  const token = await tokenAtual();
  if (!(await usuarioAtual())) redirect("/entrar?ir=painel");
  return (await donoDaSessao(token!)) ?? notFound();
});
/** O layout não protege as páginas: cada uma confere por conta própria. */
export const painelAberto = async () => (await donoAtual()).aberto;
