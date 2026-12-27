import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { cartao } from "@/lib/marca";

test("o cartão do link aponta para uma imagem que existe, do tamanho anunciado e leve o bastante para o WhatsApp", () => {
  const [imagem] = cartao("a", "b").images;
  const arquivo = readFileSync(`public${imagem.url}`);
  expect(arquivo.length).toBeLessThan(300_000);
  // O tamanho fica logo depois da marca do quadro do JPEG (FFC0 ou FFC2).
  const quadro = [arquivo.indexOf("ffc0", 0, "hex"), arquivo.indexOf("ffc2", 0, "hex")].filter((i) => i > 0).sort((a, b) => a - b)[0];
  expect([arquivo.readUInt16BE(quadro + 7), arquivo.readUInt16BE(quadro + 5)]).toEqual([imagem.width, imagem.height]);
});
