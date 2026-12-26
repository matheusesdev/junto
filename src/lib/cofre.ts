import "server-only";
import { del, get, put } from "@vercel/blob";
import type { Cofre } from "./copias";

/** Armazenamento privado da Vercel: só abre com a chave do projeto, nunca por um endereço público. */
export const temCofre = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
export const cofre: Cofre = {
  async guardar(nome, bytes) {
    await put(nome, Buffer.from(bytes), { access: "private", allowOverwrite: true, contentType: nome.endsWith(".zip") ? "application/zip" : "application/json" });
  },
  async apagar(nomes) { await del(nomes); },
};
export const abrirDoCofre = (nome: string) => get(nome, { access: "private", useCache: false });
