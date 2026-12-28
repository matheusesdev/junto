import { expect, it } from "vitest";
import { marcasDe, responderFoto } from "@/lib/foto";

const marca = "0123456789abcdef0123456789abcdef";
const mandou = (m?: string) => marcasDe(new Request("http://x/", { headers: m ? { "If-None-Match": m } : {} }));

it("a foto é guardada, mas o aparelho pergunta antes de mostrar", async () => {
  const r = responderFoto({ marca, foto: Buffer.from("uma foto") });
  expect([r.status, r.headers.get("cache-control"), r.headers.get("etag"), await r.text()]).toEqual([200, "private, no-cache", `"${marca}"`, "uma foto"]);
  const igual = responderFoto({ marca, foto: null });
  expect([igual.status, igual.headers.get("etag"), await igual.text()]).toEqual([304, `"${marca}"`, ""]);
  expect(responderFoto(null).status).toBe(404);
});
it("só vale como marca o que o Juntô escreveu", () => {
  for (const m of [`"${marca}"`, `W/"${marca}"`, `"outra", "${marca}"`]) expect(mandou(m)).toEqual([marca]);
  for (const m of [undefined, "*", marca, `"${marca}0"`]) expect(mandou(m)).toEqual([]);
});
