import { milhar, reais, semanaDe, type Marca } from "./regras";

/** Semana em que os desafios começaram; as de antes não contam. */
export const PRIMEIRA = semanaDe("2026-12-21");
const RITMO = 8; // quantas semanas para trás formam o ritmo dos dois

type Tipo = { chave: string; titulo: (alvo: number) => string; alvo: number | ((marcas: Marca[], semana: number) => number); medir: (daSemana: Marca[]) => number };

const quantas = (m: Marca[], id: number) => m.filter((x) => x.usuarioId === id).length;
const POR_PESSOA = 2;

/** O valor pedido acompanha o que os dois costumam guardar por semana, para dar trabalho sem ser impossível. */
function valorDoRitmo(marcas: Marca[], semana: number) {
  const antes = marcas.filter((m) => semanaDe(m.dia) < semana);
  if (!antes.length) return 50;
  const semanas = Math.min(RITMO, semana - semanaDe(antes[0].dia));
  const soma = antes.reduce((a, m) => a + (semanaDe(m.dia) >= semana - semanas ? m.valor : 0), 0);
  return Math.min(1000, Math.max(50, Math.ceil(soma / semanas / 10) * 10));
}

/** Um por semana, nesta ordem, e depois recomeça. */
const TIPOS: Tipo[] = [
  {
    chave: "mesmoDia", titulo: () => "Guardem os dois no mesmo dia", alvo: 2,
    medir: (m) => m.reduce((a, x) => Math.max(a, new Set(m.filter((y) => y.dia === x.dia).map((y) => y.usuarioId)).size), 0),
  },
  { chave: "dias", titulo: (n) => `Guardem em ${n} dias diferentes`, alvo: 3, medir: (m) => new Set(m.map((x) => x.dia)).size },
  { chave: "valor", titulo: (n) => `Juntem ${reais(n)} até domingo`, alvo: valorDoRitmo, medir: (m) => m.reduce((a, x) => a + x.valor, 0) },
  {
    chave: "cada", titulo: () => `Cada um marca ${POR_PESSOA} bolinhas`, alvo: POR_PESSOA * 2,
    medir: (m) => Math.min(POR_PESSOA, quantas(m, 1)) + Math.min(POR_PESSOA, quantas(m, 2)),
  },
  { chave: "bolinhas", titulo: (n) => `Marquem ${n} bolinhas, somando os dois`, alvo: 6, medir: (m) => m.length },
  { chave: "valores", titulo: (n) => `Marquem bolinhas de ${n} valores diferentes`, alvo: 3, medir: (m) => new Set(m.map((x) => x.valor)).size },
];

export type Desafio = { semana: number; chave: string; titulo: string; alvo: number; feito: number; cumprido: boolean };

export function desafioDe(semana: number, marcas: Marca[]): Desafio {
  const n = TIPOS.length;
  const t = TIPOS[(((semana - PRIMEIRA) % n) + n) % n];
  const alvo = typeof t.alvo === "number" ? t.alvo : t.alvo(marcas, semana);
  const feito = Math.min(alvo, t.medir(marcas.filter((m) => semanaDe(m.dia) === semana)));
  return { semana, chave: t.chave, titulo: t.titulo(alvo), alvo, feito, cumprido: feito >= alvo };
}

/** O desafio desta semana, quantos já foram cumpridos e quantos em seguida. `marcas` da mais antiga à mais nova. */
export function desafios(marcas: Marca[], hoje: string) {
  const semana = semanaDe(hoje);
  const atual = desafioDe(semana, marcas);
  const passados: Desafio[] = [];
  for (let s = PRIMEIRA; s < semana; s++) passados.push(desafioDe(s, marcas));
  let seguidos = atual.cumprido ? 1 : 0;
  // A semana em andamento ainda não quebra a sequência.
  for (let i = passados.length - 1; i >= 0 && passados[i].cumprido; i--) seguidos++;
  const cumpridos = passados.filter((d) => d.cumprido).length + (atual.cumprido ? 1 : 0);
  /** Segunda é 0 e domingo é 6. */
  const faltamDias = 6 - ((new Date(`${hoje}T00:00:00Z`).getUTCDay() + 6) % 7);
  return { atual, anterior: passados.at(-1) ?? null, seguidos, cumpridos, faltamDias };
}

export const andamento = ({ chave, feito, alvo }: Desafio) => (chave === "valor" ? `${reais(feito)} de ${reais(alvo)}` : `${milhar(feito)} de ${milhar(alvo)}`);

/** Se foram as `valor` últimas marcas de `usuarioId` que fecharam o desafio da semana. */
export function acabouDeCumprir(marcas: Marca[], usuarioId: number, valor: number, hoje: string): Desafio | null {
  const depois = desafioDe(semanaDe(hoje), marcas);
  if (!depois.cumprido) return null;
  let resto = valor;
  const antes = [...marcas].reverse().filter((m) => m.usuarioId !== usuarioId || resto <= 0 || ((resto -= m.valor), false)).reverse();
  return desafioDe(semanaDe(hoje), antes).cumprido ? null : depois;
}
