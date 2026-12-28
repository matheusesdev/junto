import type { Instrumentation } from "next";

/** Conta os erros para o painel do dono. O texto do erro continua só nos registros da Vercel. */
export const onRequestError: Instrumentation.onRequestError = async (erro, _pedido, { routePath }) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { anotarErro } = await import("./lib/presenca");
    await anotarErro((erro as { digest?: string }).digest ?? "sem código", routePath);
  } catch {} // com o banco fora do ar não há onde anotar
};
