import {
  CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, DoubleSide, DynamicDrawUsage, ExtrudeGeometry, Group, InstancedMesh, LatheGeometry,
  Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, OctahedronGeometry, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  Quaternion, Scene, Shape, SplineCurve, SRGBColorSpace, TubeGeometry, Vector2, Vector3, WebGLRenderer, type BufferGeometry, type Material, type Texture,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Nivel } from "@/lib/trofeus";

const METAL: Record<Nivel, { cor: string; fundo: string; tinta: string; aspero: number }> = {
  bronze: { cor: "#c0713a", fundo: "#7c3f1b", tinta: "#ffe3c9", aspero: 0.3 },
  prata: { cor: "#dfe3e8", fundo: "#5d646e", tinta: "#ffffff", aspero: 0.2 },
  ouro: { cor: "#f6b92f", fundo: "#8a5606", tinta: "#fff3cf", aspero: 0.17 },
  diamante: { cor: "#c4ecff", fundo: "#1f5c7d", tinta: "#effbff", aspero: 0.08 },
};
const PAPEIS = ["#f6b92f", "#fff3cf", "#d98a3f", "#fbfaf7", "#e46a4a"];

function pintar(l: number, a: number, desenho: (c: CanvasRenderingContext2D) => void) {
  const t = document.createElement("canvas");
  t.width = l;
  t.height = a;
  desenho(t.getContext("2d")!);
  const textura = new CanvasTexture(t);
  textura.colorSpace = SRGBColorSpace;
  textura.anisotropy = 4;
  return textura;
}

/** O desenho do troféu, gravado na medalha. */
async function medalha(icone: string, m: (typeof METAL)[Nivel]) {
  const img = new Image();
  img.src = `data:image/svg+xml,${encodeURIComponent(icone.replaceAll("currentColor", m.tinta))}`;
  await img.decode();
  return pintar(256, 256, (c) => {
    c.fillStyle = m.fundo;
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = m.cor;
    c.lineWidth = 8;
    c.beginPath();
    c.arc(128, 128, 112, 0, 7);
    c.stroke();
    c.drawImage(img, 62, 62, 132, 132);
  });
}

const placa = (nome: string, m: (typeof METAL)[Nivel]) =>
  pintar(512, 104, (c) => {
    c.fillStyle = m.cor;
    c.fillRect(0, 0, 512, 104);
    c.fillStyle = "#2a1a0c";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = '600 64px "Oswald", sans-serif';
    let t = nome.toUpperCase();
    while (c.measureText(t).width > 470) t = `${t.replace(/…$/, "").slice(0, -1)}…`;
    c.fillText(t, 256, 57);
  });

function estrela() {
  const s = new Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.1 : 0.23, a = (i * Math.PI) / 5 + Math.PI / 2;
    s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 });
  g.translate(0, 0, -0.025);
  return g;
}

type Opcoes = { pe: number;  nivel: Nivel; icone: string; nome: string; calmo: boolean; erguida: boolean };

/** Uma taça que começa no escuro, ganha luz com a força do dedo e, erguida, gira para onde for puxada. */
export async function criarTaca(tela: HTMLCanvasElement, { nivel, icone, nome, calmo, erguida, pe }: Opcoes) {
  const metal = METAL[nivel];
  const [desenho] = await Promise.all([medalha(icone, metal), document.fonts.load('600 64px "Oswald"').catch(() => {})]);
  const renderer = new WebGLRenderer({ canvas: tela, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const cena = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 80);
  const pmrem = new PMREMGenerator(renderer);
  const sala = new RoomEnvironment();
  const ambiente = pmrem.fromScene(sala, 0.03);
  sala.dispose();
  pmrem.dispose();
  cena.environment = ambiente.texture;
  const luz = new DirectionalLight(0xfff1d6, 0);
  luz.position.set(2.5, 4, 5);
  const contra = new DirectionalLight(0xffc46b, 0.5); // desenha a silhueta enquanto está no escuro
  contra.position.set(-3, 3, -4);
  cena.add(luz, contra);

  const lixo: { dispose(): void }[] = [renderer, ambiente, desenho];
  const guardar = <T extends BufferGeometry | Material | Texture>(x: T) => (lixo.push(x), x);
  const taca = new Group();
  const por = (g: BufferGeometry, m: Material | Material[]) => {
    const malha = new Mesh(guardar(g), m);
    taca.add(malha);
    return malha;
  };

  const brilho = guardar(new MeshPhysicalMaterial({
    color: metal.cor, metalness: nivel === "diamante" ? 0.85 : 1, roughness: metal.aspero, side: DoubleSide,
    ...(nivel === "diamante" && { iridescence: 1, iridescenceIOR: 1.6, clearcoat: 1 }),
  }));
  const madeira = guardar(new MeshStandardMaterial({ color: "#2b1b10", roughness: 0.35, metalness: 0.1 }));
  const bojo = new SplineCurve([[0.15, 1.02], [0.4, 1.12], [0.6, 1.4], [0.69, 1.75], [0.73, 2.06]].map(([x, y]) => new Vector2(x, y))).getPoints(22);
  const dentro = new SplineCurve([[0.7, 2.13], [0.64, 1.75], [0.54, 1.42], [0.34, 1.2], [0, 1.13]].map(([x, y]) => new Vector2(x, y))).getPoints(18);
  por(new LatheGeometry([
    ...[[0, 0.36], [0.47, 0.36], [0.48, 0.38], [0.48, 0.44], [0.46, 0.46], [0.3, 0.5], [0.16, 0.6], [0.1, 0.74], [0.11, 0.82], [0.19, 0.86], [0.19, 0.9], [0.11, 0.95]].map(([x, y]) => new Vector2(x, y)),
    ...bojo, new Vector2(0.78, 2.1), new Vector2(0.78, 2.14), ...dentro,
  ], 72), brilho);
  por(new CylinderGeometry(0.56, 0.64, 0.36, 72), madeira).position.y = 0.18;
  por(new CylinderGeometry(0.66, 0.66, 0.05, 72), brilho).position.y = 0.0;

  if (nivel !== "bronze") {
    const curva = new CatmullRomCurve3([[0.68, 1.93], [0.95, 2.02], [1.09, 1.8], [0.95, 1.5], [0.5, 1.27]].map(([x, y]) => new Vector3(x, y, 0)));
    const alca = guardar(new TubeGeometry(curva, 40, 0.055, 12));
    for (const giro of [0, Math.PI]) {
      const m = new Mesh(alca, brilho);
      m.rotation.y = giro;
      taca.add(m);
    }
  }
  // Medalha dos dois lados, para o desenho aparecer enquanto gira.
  const face = guardar(new MeshStandardMaterial({ map: desenho, metalness: 0.35, roughness: 0.4, emissive: "#ffffff", emissiveMap: desenho, emissiveIntensity: 0 }));
  const disco = guardar(new CylinderGeometry(0.36, 0.36, 0.07, 48));
  for (const lado of [0, Math.PI]) {
    const eixo = new Group();
    const d = new Mesh(disco, [brilho, face, face]);
    d.rotation.set(Math.PI / 2, Math.PI / 2, 0);
    d.position.set(0, 1.67, 0.7);
    eixo.rotation.y = lado;
    eixo.add(d);
    taca.add(eixo);
  }
  const gravacao = guardar(placa(nome, metal));
  const chapa = por(new PlaneGeometry(0.82, 0.167), guardar(new MeshStandardMaterial({ map: gravacao, color: "#b3aca4", metalness: 0.15, roughness: 0.55 })));
  chapa.position.set(0, 0.18, 0.612);
  chapa.rotation.x = -0.22;

  const enfeite = new Group();
  enfeite.position.y = nivel === "diamante" ? 2.48 : 2.5;
  if (nivel === "ouro") enfeite.add(new Mesh(guardar(estrela()), brilho));
  if (nivel === "diamante") {
    const gema = new Mesh(guardar(new OctahedronGeometry(0.24)), guardar(new MeshPhysicalMaterial({
      color: "#9fe3ff", roughness: 0, metalness: 0.2, flatShading: true, iridescence: 1, iridescenceIOR: 2, clearcoat: 1, emissive: "#2d9fd8", emissiveIntensity: 0.25,
    })));
    gema.scale.y = 1.25;
    enfeite.add(gema);
  }
  taca.add(enfeite);
  const CENTRO = 1.25;
  taca.position.y = -CENTRO;
  const eixo = new Group();
  eixo.add(taca);
  cena.add(eixo);

  // Papel picado: uma malha só, cada pedaço com o seu caminho.
  const QUANTOS = 150;
  const papel = new InstancedMesh(guardar(new PlaneGeometry(0.075, 0.12)), guardar(new MeshBasicMaterial({ side: DoubleSide })), QUANTOS);
  papel.instanceMatrix.setUsage(DynamicDrawUsage);
  papel.frustumCulled = false;
  papel.visible = false;
  lixo.push(papel);
  for (let i = 0; i < QUANTOS; i++) papel.setColorAt(i, new Color(i % 3 ? PAPEIS[i % 5] : metal.cor));
  cena.add(papel);
  const pedacos = Array.from({ length: QUANTOS }, () => ({ p: new Vector3(), v: new Vector3(), eixo: new Vector3().randomDirection(), giro: 0, vg: 0 }));

  let forca = 0, luzes = erguida ? 1 : 0, altura = erguida ? 0 : -0.3, subida = 0, angulo = 0, velocidade = erguida && !calmo ? 9 : 0;
  let noAlto = erguida, solto = true, tempo = 0, festa = 0, quadro = 0, ultimo = performance.now(), morta = false;
  const m4 = new Matrix4(), q = new Quaternion(), um = new Vector3(1, 1, 1);

  function passo(agora: number) {
    if (morta) return;
    const dt = Math.min((agora - ultimo) / 1000, 1 / 30);
    ultimo = agora;
    tempo += dt;
    if (noAlto) {
      luzes += (1 - luzes) * Math.min(1, dt * 9);
      subida += (-altura * 90 - subida * 11) * dt;
      altura += subida * dt;
      velocidade *= Math.exp(-dt * 1.5);
      angulo += velocidade * dt;
      if (solto && Math.abs(velocidade) < 2.2) {
        // Volta devagar para a frente mais próxima: a medalha existe dos dois lados, a placa só de um.
        const frente = Math.round(angulo / (2 * Math.PI)) * 2 * Math.PI + (calmo ? 0 : Math.sin(tempo * 0.9) * 0.32);
        angulo += (frente - angulo) * Math.min(1, dt * 1.8);
      }
    } else {
      luzes = forca * 0.3;
      altura = -0.3 + forca * 0.28;
      angulo = calmo ? 0 : Math.sin(tempo * 1.3) * 0.25 + Math.sin(tempo * 46) * forca * forca * 0.07;
    }
    cena.environmentIntensity = 0.03 + luzes * 1.02;
    luz.intensity = luzes * 2.6;
    contra.intensity = 1.2 + forca * 5 + (noAlto ? 1 : 0);
    face.emissiveIntensity = luzes * 0.22;
    eixo.position.y = altura + (noAlto && !calmo ? Math.sin(tempo * 1.4) * 0.025 : 0);
    eixo.rotation.set(noAlto ? 0.1 : 0.14, angulo, noAlto || calmo ? 0 : Math.sin(tempo * 53) * forca * forca * 0.035);
    enfeite.rotation.y = calmo ? 0 : tempo * 1.1;
    if (festa > 0) {
      festa -= dt;
      pedacos.forEach((c, i) => {
        c.v.y -= 4.2 * dt;
        c.v.multiplyScalar(Math.exp(-dt * 1.5));
        c.p.addScaledVector(c.v, dt);
        c.giro += c.vg * dt;
        papel.setMatrixAt(i, m4.compose(c.p, q.setFromAxisAngle(c.eixo, c.giro), um));
      });
      papel.instanceMatrix.needsUpdate = true;
      papel.visible = festa > 0;
    }
    const perto = Math.min(1, dt * 7);
    camera.position.y += (enquadre.x - camera.position.y) * perto;
    camera.position.z += (enquadre.y - camera.position.z) * perto;
    renderer.render(cena, camera);
    quadro = requestAnimationFrame(passo);
  }

  const enquadre = new Vector2();
  function redimensionar() {
    const { clientWidth: l, clientHeight: a } = tela;
    if (!l || !a) return;
    renderer.setSize(l, a, false);
    camera.aspect = l / a;
    // A taça cabe no que sobra acima do texto e dos botões, que ocupam `pe`.
    const livre = Math.max(a * 0.16, a - pe - 64);
    const alto = Math.max((3.3 * a) / livre, 2.9 / camera.aspect);
    enquadre.set(0.12 - (0.5 - (a - pe + 40) / 2 / a) * alto, alto / 2 / Math.tan((camera.fov * Math.PI) / 360));
    if (!quadro || calmo) camera.position.set(0, enquadre.x, enquadre.y);
    camera.updateProjectionMatrix();
  }
  redimensionar();
  const olho = new ResizeObserver(redimensionar);
  olho.observe(tela);
  quadro = requestAnimationFrame(passo);

  return {
    forcar(f: number) { forca = f; },
    abrirEspaco(novo: number) { pe = novo; redimensionar(); },
    erguer() {
      if (noAlto) return;
      noAlto = true;
      forca = 0;
      if (calmo) { altura = 0; return; }
      subida = 5;
      velocidade = 17;
      festa = 6;
      for (const c of pedacos) {
        const a = Math.random() * Math.PI * 2, r = Math.random();
        c.p.set(0, 0.6, 0.3);
        c.v.set(Math.cos(a) * r * 5, 3.5 + Math.random() * 5.5, Math.sin(a) * r * 4);
        c.vg = 4 + Math.random() * 10;
      }
    },
    /** O dedo puxou `dx` pontos da tela. */
    puxar(dx: number, dt: number) {
      const a = dx * 0.012;
      solto = false;
      angulo += a;
      velocidade = Math.max(-22, Math.min(22, a / Math.max(dt, 0.008)));
    },
    segurar() { solto = false; velocidade = 0; },
    soltar() { solto = true; },
    destruir() {
      morta = true;
      cancelAnimationFrame(quadro);
      olho.disconnect();
      for (const x of lixo.reverse()) x.dispose();
    },
  };
}
export type Taca3D = Awaited<ReturnType<typeof criarTaca>>;
