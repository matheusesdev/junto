import { expect, it } from "vitest";
import { responderFoto } from "@/lib/foto";

const pedir = (marca?: string, foto = "uma foto") => responderFoto(new Request("http://x/", { headers: marca ? { "If-None-Match": marca } : {} }), Buffer.from(foto));

it("a foto é guardada, mas o aparelho pergunta antes de mostrar", async () => {
  const r = pedir(), marca = r.headers.get("etag")!;
  expect([r.status, r.headers.get("cache-control"), await r.text()]).toEqual([200, "private, no-cache", "uma foto"]);
  for (const m of [marca, `W/${marca}`, `"outra", ${marca}`]) expect([pedir(m).status, pedir(m).headers.get("etag")]).toEqual([304, marca]);
  expect(pedir(marca, "outra foto").status).toBe(200);
});
