/**
 * Física das bolinhas no pote: esferas num cilindro, por correção de posição.
 * Só contas, sem tela, para poder ser testada.
 */
export const POTE = { raio: 1, altura: 2.3 };
export const MAXIMO = 160;
/** Abaixo disto o movimento é menor que um quarto de pixel por quadro: o pote está parado. */
export const PARADA = 0.2;

const GRAVIDADE = 13;
const PASSOS = 3;
const TOPO = POTE.altura + 3;
/** Velocidade é distância sobre tempo: num passo de quase zero, qualquer encosto viraria um salto. */
const PASSO_MINIMO = 1 / 240;

export type Corpo = {
  id: string;
  valor: number;
  dono: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  /** Raio de agora; persegue o raio certo para a quantidade de bolinhas. */
  r: number;
  giro: number;
  saindo: boolean;
  /** Encostou em outra, no fundo ou no vidro neste passo. */
  toca: boolean;
};

const TAMANHO: Record<number, number> = { 5: 0.8, 10: 0.88, 20: 0.96, 50: 1.06, 100: 1.18 };
const tamanho = (valor: number) => TAMANHO[valor] ?? 1;

/** Raio para que a pilha sempre suba quando entra bolinha, sem nunca passar da boca. */
export function raioBase(corpos: Pick<Corpo, "valor">[], total = corpos.length): number {
  if (corpos.length === 0) return 0.3;
  const altura = (1.9 * total) / (total + 25);
  const volumes = corpos.reduce((a, c) => a + tamanho(c.valor) ** 3, 0);
  return Math.min(0.34, Math.cbrt((0.6 * Math.PI * altura * 0.75) / (Math.PI * volumes)));
}

export class Fisica {
  corpos: Corpo[] = [];
  /** Total de bolinhas marcadas, mesmo que o pote mostre só as últimas. */
  total = 0;
  inclinacao = 0;

  soltar(b: { id: string; valor: number; dono: number }, altura = POTE.altura + 0.5) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.random() * 0.35;
    this.corpos.push({
      ...b, x: Math.cos(a) * d, y: altura, z: Math.sin(a) * d,
      vx: 0, vy: -2, vz: 0,
      r: raioBase([...this.corpos, b], Math.max(this.total, this.corpos.length + 1)) * tamanho(b.valor),
      giro: (Math.random() - 0.5) * 1.2, saindo: false, toca: false,
    });
  }

  /** Empurra todas para cima, como quem dá um tapinha no pote. */
  pular(forca = 4) {
    for (const c of this.corpos) {
      c.vy += forca * (0.6 + Math.random() * 0.6);
      c.vx += (Math.random() - 0.5) * forca * 0.6;
      c.vz += (Math.random() - 0.5) * forca * 0.6;
    }
  }

  /** Avança o tempo e devolve a maior velocidade, para saber quando tudo parou. */
  avancar(dt: number): number {
    dt = Math.max(dt, PASSO_MINIMO);
    const base = raioBase(this.corpos, Math.max(this.total, this.corpos.length));
    const h = dt / PASSOS;
    const gx = -Math.sin(this.inclinacao) * GRAVIDADE;
    const gy = -Math.cos(this.inclinacao) * GRAVIDADE;
    let mudandoRaio = false;
    for (const c of this.corpos) {
      const alvo = base * tamanho(c.valor);
      if (Math.abs(alvo - c.r) > 0.001) mudandoRaio = true;
      c.r += (alvo - c.r) * Math.min(1, dt * 6);
    }
    this.corpos = this.corpos.filter((c) => !(c.saindo && c.y >= TOPO - 0.3));

    let maior = 0;
    for (let passo = 0; passo < PASSOS; passo++) {
      const antes = this.corpos.map((c) => [c.x, c.y, c.z]);
      for (const c of this.corpos) {
        c.toca = false;
        c.vx += gx * h;
        c.vy = c.saindo ? 9 : c.vy + gy * h;
        c.x += c.vx * h; c.y += c.vy * h; c.z += c.vz * h;
      }
      for (let volta = 0; volta < 3; volta++) {
        this.separar();
        for (const c of this.corpos) this.conter(c);
      }
      for (let i = 0; i < this.corpos.length; i++) {
        const c = this.corpos[i];
        const [x, y, z] = antes[i];
        c.vx = ((c.x - x) / h) * 0.985;
        c.vy = ((c.y - y) / h) * 0.995;
        c.vz = ((c.z - z) / h) * 0.985;
        const v = Math.hypot(c.vx, c.vy, c.vz);
        // Quase parada e apoiada: atrito extra, para a pilha cheia não ficar tremendo.
        if (v < 0.35 && c.toca && !c.saindo) { c.vx *= 0.65; c.vy *= 0.65; c.vz *= 0.65; }
        if (v > 10) { c.vx *= 10 / v; c.vy *= 10 / v; c.vz *= 10 / v; }
        c.giro -= (c.x - x) / c.r;
        maior = Math.max(maior, Math.min(v, 10));
      }
    }
    return mudandoRaio ? Math.max(maior, 1) : maior;
  }

  private separar() {
    const cs = this.corpos;
    for (let i = 0; i < cs.length; i++) {
      const a = cs[i];
      if (a.saindo) continue;
      for (let j = i + 1; j < cs.length; j++) {
        const b = cs[j];
        if (b.saindo) continue;
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
        const junto = a.r + b.r;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= junto * junto) continue;
        a.toca = b.toca = true;
        const d = Math.sqrt(d2);
        // Dois centros no mesmo ponto: separa na vertical.
        const [nx, ny, nz] = d > 1e-6 ? [dx / d, dy / d, dz / d] : [0, 1, 0];
        const meio = (junto - d) / 2;
        a.x -= nx * meio; a.y -= ny * meio; a.z -= nz * meio;
        b.x += nx * meio; b.y += ny * meio; b.z += nz * meio;
      }
    }
  }

  private conter(c: Corpo) {
    const limite = POTE.raio - c.r;
    const d = Math.hypot(c.x, c.z);
    if (d > limite) { c.x *= limite / d; c.z *= limite / d; }
    if (c.y < c.r) { c.y = c.r; c.toca = true; }
    if (c.y > TOPO) c.y = TOPO;
  }

  /** Deixa tudo no lugar de uma vez (quem pediu menos movimento não vê a queda). */
  assentar() {
    for (let i = 0; i < 400; i++) if (this.avancar(1 / 60) < 0.05 && i > 30) break;
  }
}
