import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { donoDaSessao } from "./dono";
import { tokenAtual, usuarioAtual } from "./sessao";

/** null: está dentro, mas com uma conta que não é a do dono. Sem conta aberta, pede para entrar: o dono também chega assim num aparelho novo. */
export const donoAtual = cache(async () => {
  const token = await tokenAtual();
  if (!(await usuarioAtual())) redirect("/entrar?ir=painel");
  return donoDaSessao(token!);
});
/** O layout não protege as páginas: cada uma confere por conta própria. */
export const painelAberto = async () => (await donoAtual())?.aberto ?? false;
