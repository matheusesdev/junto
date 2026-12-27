import "server-only";
import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import { generateClientTokenFromReadWriteToken } from "@vercel/blob/client";
import type { Cofre } from "./copias";
import { VIDEO_MAXIMO, VIDEOS } from "./validar";

/** Armazenamento privado da Vercel: só abre com a chave do projeto, nunca por um endereço público. */
export const temCofre = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
export const cofre: Cofre = {
  async guardar(nome, bytes) {
    await put(nome, Buffer.from(bytes), { access: "private", allowOverwrite: true, contentType: nome.endsWith(".zip") ? "application/zip" : "application/json" });
  },
  async apagar(nomes) { await del(nomes); },
};

/** O vídeo de um problema sobe direto do aparelho, porque não cabe num pedido comum. Fica aqui só até o e-mail sair; se a pessoa desistir no meio, some sozinho em um ou dois dias. */
export async function lugarParaVideo(usuarioId: number, tipo: string): Promise<{ caminho: string; chave: string }> {
  const caminho = `relatos/${usuarioId}/${randomUUID()}.${VIDEOS[tipo]}`;
  const chave = await generateClientTokenFromReadWriteToken({ pathname: caminho, allowedContentTypes: [tipo], maximumSizeInBytes: VIDEO_MAXIMO, validUntil: Date.now() + 10 * 60_000, ttlDays: 1 });
  return { caminho, chave };
}
/** Só abre o que a própria pessoa subiu. */
export async function pegarVideo(usuarioId: number, caminho: string): Promise<{ tipo: string; dados: Buffer } | null> {
  const [, dono, fim] = /^relatos\/(\d+)\/[0-9a-f-]{36}\.(mp4|mov|webm)$/.exec(caminho) ?? [];
  if (dono !== String(usuarioId)) return null;
  const r = await get(caminho, { access: "private", useCache: false });
  if (r?.statusCode !== 200 || r.blob.size > VIDEO_MAXIMO) return null;
  return { tipo: Object.keys(VIDEOS).find((t) => VIDEOS[t] === fim)!, dados: Buffer.from(await new Response(r.stream).arrayBuffer()) };
}
