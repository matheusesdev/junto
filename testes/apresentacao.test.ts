import { readdirSync, readFileSync, statSync } from "node:fs";
import { expect, test } from "vitest";
import config from "../next.config";
import { acabou, devendo, NOVO, noPote, OVINHOS, partes, RESPOSTAS, type Treino } from "@/lib/treino";

test("o treino começa empatado e quem visita vence, seja qual for a ordem dos toques", () => {
  expect(partes(NOVO)[0]).toBe(partes(NOVO)[1]);
  for (const ordem of [OVINHOS.map((_, i) => i), OVINHOS.map((_, i) => i).reverse()]) {
    let t: Treino = NOVO;
    for (const i of ordem) {
      t = { ...t, meus: [...t.meus, i] };
      if (devendo(t) > 0) t = { ...t, respondidas: t.respondidas + 1 };
    }
    expect(acabou(t)).toBe(true);
    expect(devendo(t)).toBe(0);
    expect(partes(t)[0]).toBeGreaterThan(partes(t)[1]);
  }
});

test("o pote do treino tem o mesmo valor que as partes somadas, sem código repetido", () => {
  const t: Treino = { meus: OVINHOS.map((_, i) => i), respondidas: RESPOSTAS.length };
  const bolinhas = noPote(t);
  expect(bolinhas.reduce((a, b) => a + b.valor, 0)).toBe(partes(t)[0] + partes(t)[1]);
  expect(new Set(bolinhas.map((b) => b.id)).size).toBe(bolinhas.length);
});

test("a apresentação só toma o endereço principal de quem não entrou", async () => {
  const regras = await config.rewrites!();
  if (Array.isArray(regras)) throw new Error("a regra precisa valer antes das páginas");
  expect(regras.beforeFiles).toEqual([{ source: "/", missing: [{ type: "cookie", key: "sessao" }], destination: "/conheca" }]);
  // O nome do cookie está escrito nos dois lugares.
  expect(readFileSync("src/lib/sessao.ts", "utf8")).toContain('const NOME = "sessao";');
});

test("só a apresentação pode aparecer no Google", () => {
  const paginas = readdirSync("src/app", { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx$/.test(f));
  expect(paginas.filter((f) => /index:\s*true/.test(readFileSync(`src/app/${f}`, "utf8")))).toEqual(["conheca/page.tsx"]);
  expect(readFileSync("src/app/layout.tsx", "utf8")).toContain("robots: { index: false, follow: false }");
});

test("os arquivos da apresentação são leves para a internet do celular", () => {
  for (const f of readdirSync("public/conheca")) expect(statSync(`public/conheca/${f}`).size, f).toBeLessThan(f.endsWith(".mp4") ? 2_500_000 : 110_000);
});
