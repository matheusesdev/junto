/** Sons feitos na hora, sem arquivo. No iPhone, a chave de silencioso também cala. */
const CHAVE = "cf-som";
let ctx: AudioContext | null = null;
let subida: { osc: OscillatorNode; vol: GainNode } | null = null;

export function somLigado() {
  try { return localStorage.getItem(CHAVE) !== "nao"; } catch { return true; }
}
export function ligarSom(sim: boolean) {
  try { localStorage.setItem(CHAVE, sim ? "sim" : "nao"); } catch { /* vale até fechar */ }
  if (!sim) pararSubida();
}

/** Só funciona a partir de um toque: é regra dos navegadores. */
function pronto() {
  if (!somLigado()) return null;
  try {
    ctx ??= new AudioContext();
    ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

function nota(c: AudioContext, hz: number, em: number, dura: number, volume: number, tipo: OscillatorType = "triangle") {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + em;
  o.type = tipo;
  o.frequency.value = hz;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dura);
}

/** Um zumbido que fica mais agudo conforme a taça sobe. */
export function subir(forca: number) {
  const c = subida ? ctx : pronto();
  if (!c) return;
  if (!subida) {
    const osc = c.createOscillator(), vol = c.createGain();
    osc.type = "triangle";
    vol.gain.value = 0;
    osc.connect(vol).connect(c.destination);
    osc.start();
    subida = { osc, vol };
  }
  subida.osc.frequency.setTargetAtTime(130 + forca * 390, c.currentTime, 0.03);
  subida.vol.gain.setTargetAtTime(forca * 0.07, c.currentTime, 0.03);
}
export function pararSubida() {
  if (!subida || !ctx) return;
  subida.vol.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
  subida.osc.stop(ctx.currentTime + 0.3);
  subida = null;
}

export function fanfarra() {
  pararSubida();
  const c = pronto();
  if (!c) return;
  [523, 659, 784].forEach((hz, i) => nota(c, hz, i * 0.11, 0.35, 0.13));
  for (const hz of [523, 659, 784, 1047]) nota(c, hz, 0.36, 1.5, 0.085);
  // Moedinhas caindo
  for (let i = 0; i < 9; i++) nota(c, 1800 + Math.random() * 1900, 0.5 + i * 0.09 + Math.random() * 0.05, 0.22, 0.025, "sine");
}
