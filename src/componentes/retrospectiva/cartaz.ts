import { PALAVRA } from "@/lib/marca";
import { milhar, reais } from "@/lib/regras";
import type { Retrospectiva } from "@/lib/retrospectiva";

export const LARGURA = 1080, ALTURA = 1920;
const COBRE = "#a5662a", TINTA = "#1f1c18", CREME = "#f5e8d5";
const TITULO = "Oswald", MONO = "IBM Plex Mono", TEXTO = "Plus Jakarta Sans Variable";

function comoImagem(svg: string) {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="660" height="660" '))}`;
  return img.decode().then(() => img);
}

/** A imagem final, no formato dos stories. `carinha` é o SVG da carinha feliz. */
export async function desenharCartaz(r: Retrospectiva, nomes: [string, string], carinha: string, comValores: boolean): Promise<Blob> {
  // Sem isto o primeiro desenho sai com a letra errada.
  await Promise.all([`600 100px ${TITULO}`, `500 60px "${MONO}"`, `400 60px "${MONO}"`, `600 40px "${TEXTO}"`].map((f) => document.fonts.load(f)));
  const tela = document.createElement("canvas");
  tela.width = LARGURA;
  tela.height = ALTURA;
  const c = tela.getContext("2d")!;
  /** Encolhe até caber na largura; nome muito comprido termina em reticências. */
  const escrever = (texto: string, x: number, y: number, tam: number, letra: string, cor: string, largura = LARGURA - 160, onde: CanvasTextAlign = "center") => {
    c.textAlign = onde;
    c.fillStyle = cor;
    let t = tam;
    do c.font = letra.replace("#", `${t}px`); while (c.measureText(texto).width > largura && (t -= 4) > tam * 0.55);
    while (c.measureText(texto).width > largura && texto.length > 2) texto = `${texto.slice(0, -2).trimEnd()}…`;
    c.fillText(texto, x, y);
  };

  c.fillStyle = COBRE;
  c.fillRect(0, 0, LARGURA, ALTURA);
  c.textBaseline = "alphabetic";
  escrever(r.ano, LARGURA / 2, 520, 470, `600 # ${TITULO}`, CREME);
  escrever(`${nomes[0]} e ${nomes[1]}`, LARGURA / 2, 645, 68, `600 # "${TEXTO}"`, "#fff");

  // Papel com os números
  c.fillStyle = CREME;
  c.beginPath();
  c.roundRect(80, 720, LARGURA - 160, 560, 56);
  c.fill();
  escrever(comValores ? "Juntamos" : "Marcamos", LARGURA / 2, 810, 44, `600 # "${TEXTO}"`, TINTA);
  escrever(comValores ? reais(r.total) : `${milhar(r.bolinhas)} ${r.bolinhas === 1 ? "bolinha" : "bolinhas"}`, LARGURA / 2, 945, 132, `400 # "${MONO}"`, COBRE, 800);
  c.fillStyle = "#d9c4a5";
  c.fillRect(140, 1000, LARGURA - 280, 3);
  const tacas = r.tacas[0].length + r.tacas[1].length;
  const fatos: [string, string][] = [
    [milhar(r.dias), r.dias === 1 ? "dia guardando" : "dias guardando"],
    comValores ? [milhar(r.bolinhas), r.bolinhas === 1 ? "bolinha" : "bolinhas"] : [milhar(r.semanas), r.semanas === 1 ? "semana" : "semanas"],
    [milhar(tacas), tacas === 1 ? "troféu" : "troféus"],
  ];
  fatos.forEach(([n, o], i) => {
    const x = 80 + (LARGURA - 160) * ((i + 0.5) / 3);
    escrever(n, x, 1130, 92, `500 # "${MONO}"`, TINTA, 270);
    escrever(o, x, 1195, 34, `600 # "${TEXTO}"`, "#6b5a45", 270);
  });

  // As bolinhas do ano, empilhadas no pé da imagem
  const raio = 74, passo = raio * 2 + 6;
  let filas = 0;
  r.amostra.forEach(([valor, dono], i) => {
    let fila = 0, k = i;
    while (k >= (fila % 2 ? 6 : 7)) { k -= fila % 2 ? 6 : 7; fila++; }
    // Do meio para os lados, para um ano com poucas bolinhas não pender
    const centro = fila % 2 ? 2 : 3;
    const x = (fila % 2 ? passo / 2 : 0) + LARGURA / 2 - 3 * passo + (k % 2 ? centro + (k + 1) / 2 : centro - k / 2) * passo;
    filas = fila;
    const y = ALTURA - raio + 24 - fila * passo * 0.87;
    c.save();
    c.translate(x, y);
    c.rotate((((i * 47) % 60) - 30) * (Math.PI / 180));
    c.fillStyle = dono === 1 ? "#f2b36a" : TINTA;
    c.beginPath();
    c.arc(0, 0, raio, 0, Math.PI * 2);
    c.fill();
    c.textBaseline = "middle";
    escrever(String(valor), 0, 6, 54, `500 # "${MONO}"`, dono === 1 ? TINTA : CREME);
    c.restore();
  });
  c.drawImage(await comoImagem(carinha), LARGURA / 2 - 190, Math.max(1230, ALTURA + 24 - raio * 2 - filas * passo * 0.87 - 310), 380, 380);
  // A marca no alto, com 210 de largura
  const escala = 210 / PALAVRA.caixa[2];
  c.save();
  c.translate(LARGURA / 2 - 105, 62);
  c.scale(escala, escala);
  c.translate(-PALAVRA.caixa[0], -PALAVRA.caixa[1]);
  c.lineJoin = "round";
  for (const t of PALAVRA.tracos) { c.lineWidth = t.peso; c.strokeStyle = t.tom === "tinta" ? CREME : "#f2b36a"; c.stroke(new Path2D(t.d)); }
  for (const b of PALAVRA.bolas) { c.fillStyle = b.tom === "tinta" ? CREME : "#f2b36a"; c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.fill(); }
  c.restore();
  return new Promise((ok, falha) => tela.toBlob((b) => (b ? ok(b) : falha(new Error("sem imagem"))), "image/png"));
}
