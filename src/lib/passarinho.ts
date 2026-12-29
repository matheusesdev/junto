/**
 * O filhote com o valor na barriga, na cor de quem guardou. Um desenho só para o pote, o voo e a imagem da retrospectiva.
 * Medidas para um corpo de raio 100, com o centro em 0, 0.
 */
export function carinha(c: CanvasRenderingContext2D, valor: number | string, cor: string, papel: string) {
  const bola = (x: number, y: number, r: number, tinta: string) => { c.fillStyle = tinta; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const sombra = "rgb(43 36 32 / .28)"; // separa os olhos e o bico de um corpo claro ou vermelho

  c.fillStyle = papel;
  c.beginPath(); c.ellipse(0, 43, 64, 45, 0, 0, Math.PI * 2); c.fill();
  for (const l of [-1, 1]) {
    bola(l * 29, -36, 27, sombra);
    bola(l * 29, -36, 24.5, "#fff");
    bola(l * 26, -34, 13.5, "#2b2420");
    bola(l * 26 - 4.5, -39.5, 4.8, "#fff");
  }
  c.beginPath();
  c.moveTo(-14, -16); c.quadraticCurveTo(0, -28, 14, -16); c.quadraticCurveTo(10, 0, 0, 5); c.quadraticCurveTo(-10, 0, -14, -16); c.closePath();
  c.fillStyle = "#ff6a4d"; c.strokeStyle = sombra; c.lineWidth = 5; c.stroke(); c.fill();

  const texto = String(valor);
  c.fillStyle = cor;
  c.font = `800 ${texto.length > 2 ? 52 : 66}px "Plus Jakarta Sans Variable", system-ui, sans-serif`;
  c.textAlign = "center"; c.textBaseline = "alphabetic";
  const m = c.measureText(texto);
  c.fillText(texto, 0, 45 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
}

/** O filhote inteiro, com corpo e topete, para onde não há esfera em 3D. */
export function passarinho(c: CanvasRenderingContext2D, valor: number, cor: string, papel: string) {
  c.fillStyle = cor;
  c.beginPath(); c.moveTo(-10, -92); c.bezierCurveTo(-14, -110, 2, -116, 14, -114); c.quadraticCurveTo(15, -106, 27, -103); c.lineTo(18, -90); c.fill();
  c.beginPath(); c.arc(0, 0, 100, 0, Math.PI * 2); c.fill();
  carinha(c, valor, cor, papel);
}
/** A letra da barriga, para esperar antes de desenhar. */
export const LETRA = '800 66px "Plus Jakarta Sans Variable"';
