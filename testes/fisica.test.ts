import { expect, test } from "vitest";
import { Fisica, MAXIMO, PARADA, POTE } from "@/lib/fisica";

const encher = (n: number) => {
  const f = new Fisica();
  f.total = n;
  for (let i = 0; i < n; i++) f.soltar({ id: String(i), valor: [5, 10, 20, 50, 100][i % 5], dono: (i % 2) + 1 }, POTE.altura * Math.random() + 0.5);
  f.assentar();
  return f;
};
const topo = (f: Fisica) => Math.max(...f.corpos.map((c) => c.y + c.r));
const dentro = (f: Fisica) => f.corpos.every((c) => Math.hypot(c.x, c.z) + c.r <= POTE.raio + 0.01 && c.y >= c.r - 0.01);

test("o pote cheio não transborda e nada atravessa o vidro", () => {
  const f = encher(MAXIMO);
  expect(f.corpos).toHaveLength(MAXIMO);
  expect(dentro(f)).toBe(true);
  expect(topo(f)).toBeLessThan(POTE.altura);
});

test("mais bolinhas deixam a pilha mais alta", () => {
  expect(topo(encher(60))).toBeGreaterThan(topo(encher(10)));
});

test("chacoalhar e inclinar mantém tudo dentro do vidro", () => {
  const f = encher(50);
  f.inclinacao = 0.5;
  for (let i = 0; i < 60; i++) { if (i % 20 === 0) f.pular(); f.avancar(1 / 60); expect(dentro(f)).toBe(true); }
});

test.each([40, 100, MAXIMO])("%i bolinhas param, para a tela poder descansar", (n) => {
  const f = encher(n);
  let v = 9;
  for (let i = 0; i < 300; i++) v = f.avancar(1 / 60);
  expect(v).toBeLessThan(PARADA);
});

test("bolinha retirada sai pela boca do pote", () => {
  const f = encher(10);
  f.corpos[0].saindo = true;
  for (let i = 0; i < 90; i++) f.avancar(1 / 60);
  expect(f.corpos).toHaveLength(9);
});

test("um quadro curtíssimo, ou que começou antes do pote acordar, não joga a pilha para o alto", () => {
  for (const dt of [0.0002, 0.001, 0, -0.01]) {
    const f = encher(120);
    const antes = topo(f);
    f.avancar(dt);
    for (let i = 0; i < 30; i++) { f.avancar(1 / 60); expect(topo(f)).toBeLessThan(antes + 0.1); }
  }
});
