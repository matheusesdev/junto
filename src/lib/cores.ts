import type { Lado } from "./contas";

/** As cores que a pessoa pode escolher: matiz e, no claro e no escuro, luz e força (OKLCH).
 * Caramelo e tinta, as cores de quem não escolhe, ficam fora da lista para nunca repetirem a do par. */
export const CORES = {
  rosa: { nome: "Rosa", matiz: 358, claro: [0.52, 0.19], escuro: [0.75, 0.15] },
  vermelho: { nome: "Vermelho", matiz: 25, claro: [0.45, 0.17], escuro: [0.71, 0.17] },
  roxo: { nome: "Roxo", matiz: 303, claro: [0.5, 0.18], escuro: [0.75, 0.14] },
  azul: { nome: "Azul", matiz: 258, claro: [0.51, 0.16], escuro: [0.74, 0.13] },
  turquesa: { nome: "Turquesa", matiz: 212, claro: [0.5, 0.09], escuro: [0.79, 0.11] },
  verde: { nome: "Verde", matiz: 152, claro: [0.49, 0.12], escuro: [0.79, 0.15] },
  oliva: { nome: "Oliva", matiz: 116, claro: [0.5, 0.1], escuro: [0.82, 0.14] },
} as const satisfies Record<string, { nome: string; matiz: number; claro: readonly [number, number]; escuro: readonly [number, number] }>;
export type Cor = keyof typeof CORES;
export type Tema = "claro" | "escuro";
type DoPar = Cor | null;

export const LISTA = (Object.keys(CORES) as Cor[]).map((chave) => ({ chave, nome: CORES[chave].nome }));
export const ehCor = (c: unknown): c is Cor => typeof c === "string" && Object.hasOwn(CORES, c);
/** O que veio do banco: nome desconhecido vale como a cor de sempre. */
export const corDe = (c: string | null | undefined): DoPar => (ehCor(c) ? c : null);

/** OKLCH em hexadecimal, que o pote em 3D também entende. Perde força até caber no que a tela mostra. */
function hex(l: number, c: number, h: number): string {
  const a = Math.cos((h * Math.PI) / 180), b = Math.sin((h * Math.PI) / 180);
  for (;; c = Math.max(0, c - 0.005)) {
    const [L, M, S] = [l + c * (0.3963377774 * a + 0.2158037573 * b), l - c * (0.1055613458 * a + 0.0638541728 * b), l - c * (0.0894841775 * a + 1.291485548 * b)].map((x) => x ** 3);
    const rgb = [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S];
    if (c > 0 && rgb.some((x) => x < -0.0005 || x > 1.0005)) continue;
    return "#" + rgb.map((x) => Math.min(1, Math.max(0, x))).map((x) => Math.round((x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, "0")).join("");
  }
}

/** O acento e os fundos de uma cor. Os fundos têm a mesma luz dos de sempre, só puxados para a cor. */
export function tons(cor: Cor, tema: Tema): Record<"acento" | "acento-suave" | "fundo" | "papel" | "papel-2" | "celula" | "linha" | "neutro", string> {
  const { matiz: h, [tema]: [l, c] } = CORES[cor];
  const t = (luz: number, forca: number) => hex(luz, forca, h);
  return tema === "claro"
    ? { acento: t(l, c), "acento-suave": t(0.915, 0.04), fundo: t(0.93, 0.016), papel: t(0.963, 0.009), "papel-2": t(0.987, 0.004), celula: t(0.925, 0.014), linha: t(0.88, 0.02), neutro: t(0.81, 0.024) }
    : { acento: t(l, c), "acento-suave": t(0.3, 0.05), fundo: t(0.178, 0.012), papel: t(0.217, 0.014), "papel-2": t(0.242, 0.015), celula: t(0.267, 0.016), linha: t(0.317, 0.018), neutro: t(0.4, 0.02) };
}

const SEMPRE = { claro: ["#a5662a", "#1f1c18"], escuro: ["#f2992e", "#f1eee8"] } as const;
export const FUNDO = "#ece8e1";
/** A cor das bolinhas de quem está em `lado`. */
export const acentoDe = (cor: DoPar, lado: Lado, tema: Tema): string => (cor ? tons(cor, tema).acento : SEMPRE[tema][lado - 1]);

/** O estilo que põe as cores do casal na tela de uma pessoa: a dela no sistema todo, a de cada um nas bolinhas. Vazio se ninguém escolheu.
 * Só entram valores desta lista, nunca texto digitado. */
export function estiloDasCores(cores: [DoPar, DoPar], minha: DoPar): string {
  if (!cores[0] && !cores[1]) return "";
  return (["claro", "escuro"] as const).map((tema) => {
    const meus = minha ? Object.entries(tons(minha, tema)).map(([n, v]) => `--ct-${n}:${v}`) : [];
    const pessoas = [1, 2].map((lado) => `--cor${lado}:${acentoDe(cores[lado - 1], lado as Lado, tema)}`);
    const onde = tema === "claro" ? "html" : 'html[data-tema="escuro"]';
    // A meta pessoal só é verde para quem não escolheu cor.
    const pessoal = minha ? `${onde} .cf-pessoal{${meus.slice(0, 2).join(";")}}` : "";
    return `${onde} .ct{${[...pessoas, ...meus].join(";")}}${pessoal}`;
  }).join("");
}
