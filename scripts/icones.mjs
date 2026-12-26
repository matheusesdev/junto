// Gera os ícones do app. Rode só se quiser mudar o desenho: node scripts/icones.mjs (precisa do Playwright)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const bola = (x, y, cor, cheia) => `<circle cx="${x}" cy="${y}" r="15" fill="${cheia ? cor : "#fbfaf7"}" stroke="${cor}" stroke-width="6"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" fill="#ece8e1"/>${bola(44, 44, "#a5662a", true)}${bola(84, 44, "#c9c0b3", false)}${bola(44, 84, "#c9c0b3", false)}${bola(84, 84, "#a5662a", true)}</svg>`;
const navegador = await chromium.launch();
for (const [arquivo, lado] of [["public/icone-192.png", 192], ["public/icone-512.png", 512], ["src/app/apple-icon.png", 180], ["src/app/icon.png", 64]]) {
  const p = await navegador.newPage({ viewport: { width: lado, height: lado } });
  await p.setContent(`<style>body{margin:0}svg{display:block}</style>${svg}`);
  await p.screenshot({ path: arquivo });
}
await navegador.close();
