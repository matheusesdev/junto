import {
  ACESFilmicToneMapping, AdditiveBlending, BackSide, BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Scene, ShaderMaterial, Shape, ShapeGeometry, SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLRenderer, type Texture,
} from "three";
import { PALAVRA } from "@/lib/marca";
import { aberturaEm, festaEm, poseEm, telaEm, TELAS, type Pose } from "@/lib/palco";
import { corpoDaTaca, estrela } from "../trofeu/taca";

/** O palco da apresentação: um celular, um notebook, um tablet e a taça do mês em 3D, com telas de verdade do Juntô. A rolagem da página move tudo. */

function retangulo(l: number, a: number, r: number) {
  const s = new Shape(), x = -l / 2, y = -a / 2;
  s.moveTo(x + r, y).lineTo(x + l - r, y).absarc(x + l - r, y + r, r, -Math.PI / 2, 0, false)
    .lineTo(x + l, y + a - r).absarc(x + l - r, y + a - r, r, 0, Math.PI / 2, false)
    .lineTo(x + r, y + a).absarc(x + r, y + a - r, r, Math.PI / 2, Math.PI, false)
    .lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
/** Uma chapa de cantos redondos, centrada, com a quina suave que pega a luz. */
function chapa(l: number, a: number, fundo: number, r: number, quina: number) {
  const g = new ExtrudeGeometry(retangulo(l - quina * 2, a - quina * 2, Math.max(0.01, r - quina)), { depth: fundo - quina * 2, bevelThickness: quina, bevelSize: quina, bevelSegments: 6, curveSegments: 20 });
  return g.translate(0, 0, -(fundo - quina * 2) / 2);
}
function face(l: number, a: number, r: number) {
  const g = new ShapeGeometry(retangulo(l, a, r), 20), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / l + 0.5, p.getY(i) / a + 0.5);
  return g;
}

function pintar(l: number, a: number, desenhar: (c: CanvasRenderingContext2D) => void) {
  const t = document.createElement("canvas");
  t.width = l;
  t.height = a;
  desenhar(t.getContext("2d")!);
  const textura = new CanvasTexture(t);
  textura.colorSpace = SRGBColorSpace;
  textura.anisotropy = 8;
  return textura;
}
/** A palavra "juntô" gravada nas costas dos aparelhos. */
const marca = () => pintar(1024, 512, (c) => {
  const [x, y, l, a] = PALAVRA.caixa, e = Math.min(1024 / l, 512 / a) * 0.92;
  c.translate(512 - (x + l / 2) * e, 256 - (y + a / 2) * e);
  c.scale(e, e);
  c.lineJoin = "round";
  for (const t of PALAVRA.tracos) { c.strokeStyle = t.tom === "acento" ? "#f0a860" : "#f1dcbf"; c.lineWidth = t.peso; c.stroke(new Path2D(t.d)); }
  for (const b of PALAVRA.bolas) { c.fillStyle = b.tom === "acento" ? "#f0a860" : "#f1dcbf"; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); }
});
const teclado = () => pintar(1400, 520, (c) => {
  c.fillStyle = "#17110c";
  c.beginPath(); c.roundRect(0, 0, 1400, 520, 22); c.fill();
  c.fillStyle = "#3b2d22";
  const linhas = [[14, 1], [13.5, 1.5], [13.2, 1.8], [12.4, 2.3]];
  linhas.forEach(([n, ponta], i) => {
    const u = (1400 - 28) / (Math.floor(n) - 2 + ponta * 2), y = 14 + i * 100;
    let x = 14;
    for (let k = 0; k < Math.floor(n); k++) { const w = (k === 0 || k === Math.floor(n) - 1 ? ponta : 1) * u; c.beginPath(); c.roundRect(x + 5, y + 5, w - 10, 90, 12); c.fill(); x += w; }
  });
  let x = 14;
  for (const w of [98, 98, 98, 120, 560, 120, 98, 60, 60, 60]) { c.beginPath(); c.roundRect(x + 5, 419, w - 10, 86, 12); c.fill(); x += w; }
});

/** Raios de luz saindo de trás da taça. */
const clarao = () => pintar(1024, 1024, (c) => {
  c.translate(512, 512);
  for (let i = 0; i < 22; i++) {
    const g = c.createRadialGradient(0, 0, 60, 0, 0, 512), forte = i % 3 ? 0.34 : 0.6;
    g.addColorStop(0, `rgb(255 214 140 / ${forte})`);
    g.addColorStop(1, "rgb(255 190 100 / 0)");
    const a = (i / 22) * Math.PI * 2, l = i % 3 ? 0.05 : 0.09;
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 512, a - l, a + l); c.fill();
  }
});
/** A coroa do placar, gravada na medalha da taça. */
const coroa = () => pintar(256, 256, (c) => {
  c.fillStyle = "#8a5606"; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = "#f6b92f"; c.lineWidth = 8;
  c.beginPath(); c.arc(128, 128, 112, 0, 7); c.stroke();
  c.translate(62, 60); c.scale(5.5, 5.5);
  c.strokeStyle = "#fff3cf"; c.lineWidth = 2; c.lineCap = c.lineJoin = "round";
  c.stroke(new Path2D("M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294zM5 21h14"));
});

/** Uma tela acesa, que passa de uma imagem para a outra e mostra a onda do toque. */
function vidraca() {
  return new ShaderMaterial({
    uniforms: { a: { value: null }, b: { value: null }, m: { value: 0 }, onde: { value: new Vector2(0.5, 0.5) }, onda: { value: 1 }, razao: { value: 2.16 } },
    vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform sampler2D a; uniform sampler2D b; uniform float m; uniform vec2 onde; uniform float onda; uniform float razao; varying vec2 u;
      void main(){
        vec3 c = mix(texture2D(a, u).rgb, texture2D(b, vec2(u.x, u.y + (1. - m) * .05)).rgb, m);
        float d = length((u - onde) * vec2(1., razao));
        float r = onda * .26, some = 1. - onda;
        float anel = smoothstep(.022, 0., abs(d - r)) + smoothstep(r, 0., d) * .35;
        c = mix(c, vec3(.42, .14, .03), clamp(anel * some, 0., .75));
        gl_FragColor = vec4(c * .97, 1.);
        #include <colorspace_fragment>
      }`,
  });
}

export async function criarPalco(tela: HTMLCanvasElement, calmo: boolean, aoAndar: (p: number) => void) {
  const renderer = new WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  const cena = new Scene(), camera = new PerspectiveCamera(28, 1, 0.1, 40);
  camera.position.z = 8;

  // O estúdio que o metal e o vidro refletem: caixas de luz quentes em volta de um quarto escuro.
  const estudio = new Scene();
  const luz = (cor: string, forca: number, l: number, a: number, x: number, y: number, z: number) => {
    const m = new Mesh(new PlaneGeometry(l, a), new MeshBasicMaterial({ color: new Color(cor).multiplyScalar(forca), side: 2 }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    estudio.add(m);
  };
  estudio.add(new Mesh(new BoxGeometry(24, 24, 24), new MeshBasicMaterial({ color: "#0c0806", side: BackSide })));
  luz("#ffb066", 9, 3, 12, -9, 2, 3);
  luz("#ff8a3c", 11, 2, 12, 9, 0, -2);
  luz("#fff0dc", 7, 10, 2, 0, 10, 2);
  luz("#ffd9ae", 3, 5, 5, 4, 4, 10);
  const fabrica = new PMREMGenerator(renderer);
  cena.environment = fabrica.fromScene(estudio, 0.025).texture;
  fabrica.dispose();
  const contra = new DirectionalLight("#ffa75c", 2.2);
  contra.position.set(-4, 3, -3);
  const frente = new DirectionalLight("#fff1df", 1.1);
  frente.position.set(3, 4, 6);
  cena.add(contra, frente);

  const metal = new MeshStandardMaterial({ color: "#5b3f2a", metalness: 1, roughness: 0.27 });
  const fosco = new MeshStandardMaterial({ color: "#3a281b", metalness: 0.85, roughness: 0.42 });
  const aluminio = new MeshStandardMaterial({ color: "#d8cdc0", metalness: 0.7, roughness: 0.46 });
  const preto = new MeshStandardMaterial({ color: "#060403", metalness: 0.2, roughness: 0.25 });
  // Só o reflexo do vidro, somado por cima da tela.
  const reflexo = new MeshStandardMaterial({ color: "#000", metalness: 0, roughness: 0.12, transparent: true, opacity: 0.1, blending: AdditiveBlending, depthWrite: false });
  const gravura = new MeshBasicMaterial({ map: marca(), transparent: true, toneMapped: false });
  const por = (pai: Group, g: ConstructorParameters<typeof Mesh>[0], m: ConstructorParameters<typeof Mesh>[1], x = 0, y = 0, z = 0) => {
    const malha = new Mesh(g, m);
    malha.position.set(x, y, z);
    pai.add(malha);
    return malha;
  };

  const telaCel = vidraca(), telaNote = vidraca(), telaTab = vidraca();
  const cel = new Group(), note = new Group(), tab = new Group();

  // Celular
  const A = 2077 / 960, F = 0.055;
  por(cel, chapa(1.11, A + 0.11, 0.115, 0.19, 0.022), metal);
  por(cel, face(1.075, A + 0.075, 0.175), preto, 0, 0, F + 0.0035);
  por(cel, face(1, A, 0.14), telaCel, 0, 0, F + 0.0065);
  por(cel, face(0.29, 0.085, 0.0425), new MeshBasicMaterial({ color: "#050302" }), 0, A / 2 - 0.09, F + 0.009);
  por(cel, face(1.075, A + 0.075, 0.175), reflexo, 0, 0, F + 0.012);
  for (const [y, a, x] of [[0.52, 0.12, -1], [0.27, 0.22, -1], [0, 0.22, -1], [0.22, 0.34, 1]]) por(cel, chapa(0.02, a, 0.035, 0.009, 0.004), metal, x * 0.558, y);
  const costas = new Group();
  costas.rotation.y = Math.PI;
  por(costas, face(1.075, A + 0.075, 0.175), fosco, 0, 0, F + 0.0035);
  por(costas, new PlaneGeometry(0.62, 0.31), gravura, 0, -0.1, F + 0.007);
  por(costas, chapa(0.46, 0.46, 0.05, 0.13, 0.012), metal, -0.25, A / 2 - 0.26, F + 0.012);
  for (const [x, y] of [[-0.35, 0.36], [-0.15, 0.16]]) {
    por(costas, new CircleGeometry(0.092, 40), metal, x, A / 2 - y, F + 0.0385);
    por(costas, new CircleGeometry(0.076, 40), preto, x, A / 2 - y, F + 0.04);
  }
  cel.add(costas);

  // Notebook: a base deitada e a tampa presa na dobradiça
  const L = 3.2, Aberta = L * 0.625, base = new Group(), tampa = new Group();
  const deitada = new Group();
  deitada.rotation.x = -Math.PI / 2;
  por(deitada, chapa(L + 0.16, 2.3, 0.1, 0.13, 0.02), aluminio);
  por(deitada, new PlaneGeometry(2.85, 1.06), new MeshStandardMaterial({ map: teclado(), roughness: 0.6, metalness: 0.2 }), 0, 0.42, 0.0515);
  por(deitada, face(1.15, 0.72, 0.05), aluminio, 0, -0.62, 0.0515);
  base.add(deitada);
  const folha = new Group();
  folha.position.y = Aberta / 2 + 0.1;
  por(folha, chapa(L + 0.16, Aberta + 0.17, 0.055, 0.1, 0.014), aluminio);
  por(folha, face(L + 0.13, Aberta + 0.14, 0.09), preto, 0, 0, 0.0285);
  por(folha, face(L, Aberta, 0.04), telaNote, 0, 0, 0.031);
  por(folha, face(L + 0.13, Aberta + 0.14, 0.09), reflexo, 0, 0, 0.034);
  const verso = por(folha, new PlaneGeometry(0.9, 0.45), gravura, 0, 0, -0.0285);
  verso.rotation.y = Math.PI;
  tampa.add(folha);
  tampa.position.set(0, 0.05, -1.13);
  note.add(base, tampa);

  // Tablet
  const T = 1612 / 1120;
  por(tab, chapa(1.5, 1.4 * T + 0.1, 0.085, 0.1, 0.018), aluminio);
  por(tab, face(1.48, 1.4 * T + 0.08, 0.09), preto, 0, 0, 0.0445);
  por(tab, face(1.4, 1.4 * T, 0.05), telaTab, 0, 0, 0.047);
  por(tab, face(1.48, 1.4 * T + 0.08, 0.09), reflexo, 0, 0, 0.05);
  // A taça do mês, com a luz e o papel picado
  const taca = new Group();
  const ouro = new MeshStandardMaterial({ color: "#ffd25e", metalness: 0.92, roughness: 0.3, side: DoubleSide, emissive: "#8a5200", emissiveIntensity: 0.55 });
  const corpo = corpoDaTaca(ouro, new MeshStandardMaterial({ color: "#2b1b10", roughness: 0.35, metalness: 0.1 }), true);
  const medalha = new MeshStandardMaterial({ map: coroa(), metalness: 0.1, roughness: 0.6 });
  const disco = new Mesh(new CylinderGeometry(0.36, 0.36, 0.07, 48), [ouro, medalha, medalha]);
  disco.rotation.set(Math.PI / 2, Math.PI / 2, 0);
  disco.position.set(0, 1.67, 0.7);
  const enfeite = new Mesh(estrela(), ouro);
  enfeite.position.y = 2.5;
  corpo.add(disco, enfeite);
  corpo.position.y = -1.3;
  taca.add(corpo);
  const raios = new Mesh(new PlaneGeometry(9, 9), new MeshBasicMaterial({ map: clarao(), transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
  const PEDACOS = 90, papel = new InstancedMesh(new PlaneGeometry(0.075, 0.12), new MeshBasicMaterial({ side: DoubleSide, toneMapped: false }), PEDACOS);
  papel.frustumCulled = false;
  const caminhos = Array.from({ length: PEDACOS }, (_, i) => {
    papel.setColorAt(i, new Color(["#f6b92f", "#fff3cf", "#f2992e", "#fff6ea", "#e46a4a"][i % 5]));
    return { x: Math.random() * 2 - 1, y: Math.random(), z: Math.random() * 3.4 - 2.6, cai: 0.09 + Math.random() * 0.1, gira: 1 + Math.random() * 3, eixo: new Vector3().randomDirection() };
  });
  const lugar = new Matrix4(), onde = new Vector3(), volta = new Quaternion(), tamanho = new Vector3();
  function festejar(t: number) {
    const f = festaEm(p), largo = emPe ? 1.15 : 2.3;
    taca.visible = raios.visible = papel.visible = f > 0.001;
    if (!f) return;
    colocar(taca, poseEm("taca", p, emPe), giro + (calmo ? 0 : Math.sin(t * 0.8) * 0.3), calmo ? 0 : Math.sin(t * 1.2) * 0.04);
    taca.scale.setScalar(emPe ? 0.94 : 1.4);
    raios.position.set(taca.position.x, emPe ? 0.9 : 0.2, -2.6);
    raios.rotation.z = t * 0.06;
    raios.material.opacity = f * 0.8;
    caminhos.forEach((c, i) => {
      const y = 1 - ((c.y + t * c.cai) % 1);
      onde.set((emPe ? 0 : 1.9) + c.x * largo + Math.sin(t * c.gira * 0.5 + i) * 0.12, y * 5.4 - 2.7, c.z);
      papel.setMatrixAt(i, lugar.compose(onde, volta.setFromAxisAngle(c.eixo, t * c.gira + i), tamanho.setScalar(f)));
    });
    papel.instanceMatrix.needsUpdate = true;
  }
  cena.add(cel, note, tab, taca, raios, papel);

  // As telas. A primeira segura a abertura do palco; as outras chegam enquanto a pessoa rola.
  const carregador = new TextureLoader();
  const abrir = (nome: string) => carregador.loadAsync(`/conheca/tela-${nome}.webp`).then((t) => {
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    t.minFilter = LinearMipmapLinearFilter;
    t.magFilter = LinearFilter;
    return t;
  });
  const imagens: Partial<Record<string, Texture>> = {};
  const primeira = await abrir(TELAS[0]);
  for (const t of TELAS) imagens[t] = primeira;
  const outras = Promise.all([
    ...TELAS.slice(1).map((t) => abrir(t).then((i) => { imagens[t] = i; })),
    abrir("pc").then((t) => { telaNote.uniforms.a.value = telaNote.uniforms.b.value = t; }),
    abrir("tablet").then((t) => { telaTab.uniforms.a.value = telaTab.uniforms.b.value = t; }),
  ]).catch(() => {}); // sem uma delas, a anterior continua na tela
  telaNote.uniforms.a.value = telaNote.uniforms.b.value = telaTab.uniforms.a.value = telaTab.uniforms.b.value = primeira;

  let emPe = false, folga = 1, alvo = -1, p = -1, quadro = 0, ultimo = 0, visivel = false, morto = false;
  let giro = 0, impulso = 0, segura = false, toque = 0, chegou = false;
  const mouse = new Vector2(), leve = new Vector2();

  const colocar = (g: Group, q: Pose, bx: number, by: number) => {
    g.position.set(q[0] * folga, q[1] + by - (folga - 1) * 0.7, q[2]);
    g.rotation.set(q[3] + leve.y * 0.12, q[4] + leve.x * 0.22 + bx, q[5]);
  };
  function desenhar(agora: number, dt: number) {
    const bom = calmo ? 0 : 1, t = agora / 1000;
    leve.lerp(mouse, 1 - Math.exp(-dt * 5));
    if (!segura) { // solto, o aparelho gira com o embalo e volta para a frente pelo lado mais curto
      const casa = Math.round(giro / (Math.PI * 2)) * Math.PI * 2;
      impulso += ((casa - giro) * 26 - impulso * 5.5) * dt;
      giro += impulso * dt;
    }
    colocar(cel, poseEm("cel", p, emPe), giro + Math.sin(t * 0.7) * 0.035 * bom, Math.sin(t * 1.1) * 0.025 * bom);
    colocar(note, poseEm("note", p, emPe), giro, Math.sin(t * 0.9) * 0.012 * bom);
    colocar(tab, poseEm("tab", p, emPe), giro + Math.sin(t * 0.8 + 1) * 0.03 * bom, Math.sin(t + 2) * 0.02 * bom);
    festejar(calmo ? 0 : t);
    // Em pé, a tela é estreita: os aparelhos grandes encolhem, e o celular também quando os três ficam juntos.
    note.scale.setScalar(emPe ? 0.49 * folga : 1);
    tab.scale.setScalar(emPe ? 0.52 * folga : 1);
    cel.scale.setScalar(emPe ? 1 - aberturaEm(p - 1) * (1 - 0.52 * folga) : 1);
    // Fechada, a tampa deita sobre a base; aberta, passa um pouco do prumo.
    tampa.rotation.x = Math.PI / 2 - aberturaEm(p) * (Math.PI / 2 + 0.26);
    note.visible = p > 4.05;
    tab.visible = p > 5.05;

    const { de, para, quanto } = telaEm(p);
    // Na cena da cartela alguém toca num ovinho: a onda passa, e a tela mostra o que o Juntô mostra.
    const naCartela = Math.abs(p - 1) < 0.42;
    toque = naCartela ? toque + dt : 0;
    const tocou = calmo ? 1 : Math.min(1, Math.max(0, (toque - 1.25) / 0.3));
    telaCel.uniforms.onda.value = naCartela && !calmo ? Math.min(1, Math.max(0, (toque - 0.9) / 0.8)) || 1 : 1;
    telaCel.uniforms.onde.value.set(195 / 390, 1 - (393 + 44) / 844);
    if (naCartela) { telaCel.uniforms.a.value = imagens.cartela; telaCel.uniforms.b.value = imagens.cartela2; telaCel.uniforms.m.value = tocou; }
    else { telaCel.uniforms.a.value = imagens[de === "cartela" && p > 1 ? "cartela2" : de]; telaCel.uniforms.b.value = imagens[para]; telaCel.uniforms.m.value = quanto; }
    renderer.render(cena, camera);
  }

  function passo(agora: number) {
    quadro = 0;
    if (morto || !visivel) return;
    const dt = Math.min((agora - ultimo) / 1000, 0.05);
    ultimo = agora;
    p = calmo ? Math.round(alvo) : p + (alvo - p) * (1 - Math.exp(-dt * 7));
    aoAndar(p);
    desenhar(agora, dt);
    if (!calmo) quadro = requestAnimationFrame(passo);
  }
  const acordar = () => {
    if (quadro || morto || !visivel) return;
    ultimo = performance.now();
    quadro = requestAnimationFrame(passo);
  };
  if (calmo) outras.then(acordar);

  let x0 = 0;
  const pega = (e: PointerEvent) => { if ((e.target as Element).closest("a, button")) return; segura = true; x0 = e.clientX; impulso = 0; };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && !calmo) mouse.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    if (!segura) return;
    const d = (e.clientX - x0) * 0.009;
    x0 = e.clientX;
    giro += d;
    impulso = impulso * 0.6 + d * 24;
    acordar();
  };
  const solta = () => { if (!segura) return; segura = false; if (calmo) { giro = 0; impulso = 0; acordar(); } };
  const area = tela.closest("section")!;
  area.addEventListener("pointerdown", pega);
  addEventListener("pointermove", move, { passive: true });
  addEventListener("pointerup", solta);
  addEventListener("pointercancel", solta);

  return {
    irPara(v: number) {
      if (!chegou) { chegou = true; p = v; } // a página pode abrir já no meio do palco
      alvo = v;
      acordar();
    },
    mostrar(v: boolean) { visivel = v; if (v) acordar(); },
    redimensionar() {
      const { clientWidth: l, clientHeight: a } = tela;
      if (!l || !a) return;
      emPe = l / a < 0.86;
      folga = emPe ? Math.min(1.3, Math.max(1, l / a / 0.47)) : 1; // o tablet em pé tem mais lugar que o celular
      camera.position.z = emPe ? 8 : 8 * Math.max(1, (1.6 * a) / l);
      renderer.setPixelRatio(Math.min(devicePixelRatio, l < 760 ? 2 : 1.75));
      renderer.setSize(l, a, false);
      camera.aspect = l / a;
      camera.updateProjectionMatrix();
      acordar();
    },
    destruir() {
      morto = true;
      cancelAnimationFrame(quadro);
      area.removeEventListener("pointerdown", pega);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", solta);
      removeEventListener("pointercancel", solta);
      renderer.dispose();
    },
  };
}
export type Palco = Awaited<ReturnType<typeof criarPalco>>;
