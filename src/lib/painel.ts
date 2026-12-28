import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { donoDaSessao } from "./dono";
import { tokenAtual } from "./sessao";

/** Para quem não é dono, a página não existe. */
export const donoAtual = cache(async () => {
  const token = await tokenAtual();
  return (token && (await donoDaSessao(token))) || notFound();
});
/** O layout não protege as páginas: cada uma confere por conta própria. */
export const painelAberto = async () => (await donoAtual()).aberto;
