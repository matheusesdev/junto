import {
  CanvasTexture, Color, DirectionalLight, DoubleSide, Euler, Group, HemisphereLight, InstancedMesh, LatheGeometry, Matrix4, Mesh,
  MeshStandardMaterial, PerspectiveCamera, Quaternion, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from "three";
import { Fisica, MAXIMO, PARADA, POTE } from "@/lib/fisica";
import { carinha } from "@/lib/passarinho";
import { VALORES } from "@/lib/regras";

export type NoPote = { id: string; valor: number; dono: number };
const FOLGA = 0.05; // o vidro fica um pouco para fora da parede da física

/** A pele da bola: a carinha do filhote na frente e atrás. O que rendeu não é de ninguém e continua uma bolinha dourada. */
function pele(valor: number | "+", cor: string, papel: string) {
  const t = document.createElement("canvas");
  t.width = 768;
  t.height = 384;
  const c = t.getContext("2d")!;
  c.fillStyle = cor;
  c.fillRect(0, 0, 768, 384);
  for (const x of [192, 576]) {
    c.save();
    c.translate(x, 192);
    if (valor === "+") {
      c.fillStyle = papel;
      c.font = '600 225px "Plus Jakarta Sans Variable", sans-serif';
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("+", 0, 8);
    } else {
      // A volta da esfera estica para os lados e achata em cima: 122 é meio quarto de volta.
      c.scale(1.3, 1.3);
      carinha(c, valor, cor, papel);
    }
    c.restore();
  }
  const textura = new CanvasTexture(t);
  textura.colorSpace = SRGBColorSpace;
  textura.anisotropy = 4;
  return textura;
}

function vidro() {
  const r = POTE.raio + FOLGA;
  const p: Vector2[] = [new Vector2(0, -FOLGA), new Vector2(r - 0.22, -FOLGA)];
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    p.push(new Vector2(r - 0.22 + Math.sin(a) * 0.22, 0.22 - FOLGA - Math.cos(a) * 0.22));
  }
  p.push(new Vector2(r, POTE.altura), new Vector2(r + 0.07, POTE.altura + 0.05), new Vector2(r + 0.07, POTE.altura + 0.13), new Vector2(r, POTE.altura + 0.16));
  // Transparente de frente e marcado nas bordas, como vidro.
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: { cor: { value: new Color() }, brilho: { value: 0.5 } },
    vertexShader: `varying vec3 n; varying vec3 v;
      void main() { vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 cor; uniform float brilho; varying vec3 n; varying vec3 v;
      void main() {
        vec3 a = normalize(n); float borda = pow(1. - abs(dot(a, normalize(v))), 2.4);
        float faixa = gl_FrontFacing ? smoothstep(.07, .0, abs(a.x + .62)) * brilho : 0.;
        gl_FragColor = vec4(mix(cor, vec3(1.), faixa), clamp(.03 + borda * .62 + faixa * .6, 0., .8));
        #include <colorspace_fragment>
      }`,
  });
  return new Mesh(new LatheGeometry(p, 56), material);
}

export function criarCena(tela: HTMLCanvasElement, calmo: boolean) {
  const renderer = new WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const cena = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.1, 60);
  const sol = new DirectionalLight(0xffffff, 2.1);
  sol.position.set(-2.5, 5, 5);
  cena.add(new HemisphereLight(0xffffff, 0xb59b80, 2.1), sol);

  const pote = new Group();
  const parede = vidro();
  parede.renderOrder = 2;
  pote.add(parede);
  // Inclina em torno do meio, para não sair do quadro.
  const eixo = new Group();
  const MEIO = 1.2;
  eixo.position.y = MEIO;
  pote.position.y = -MEIO;
  eixo.add(pote);
  cena.add(eixo);

  const esfera = new SphereGeometry(1, 28, 20);
  // Uma malha por tipo de filhote (valor e dono): poucas chamadas de desenho.
  const malhas = new Map<string, InstancedMesh<SphereGeometry, MeshStandardMaterial>>();
  for (const dono of [1, 2])
    for (const valor of VALORES) {
      const m = new InstancedMesh(esfera, new MeshStandardMaterial({ roughness: 0.42 }), MAXIMO);
      m.count = 0;
      m.frustumCulled = false;
      malhas.set(`${dono}-${valor}`, m);
      pote.add(m);
    }

  // O que o dinheiro rendeu: uma bolinha dourada, sem valor fixo.
  const ouro = new InstancedMesh(esfera, new MeshStandardMaterial({ roughness: 0.2, metalness: 0.15, emissive: 0x6b4300, emissiveIntensity: 0.35 }), MAXIMO);
  ouro.count = 0;
  ouro.frustumCulled = false;
  malhas.set("3-0", ouro);
  pote.add(ouro);

  const fisica = new Fisica();
  const m4 = new Matrix4(), q = new Quaternion(), e = new Euler(), pos = new Vector3(), esc = new Vector3();
  const fila: { b: NoPote; altura: number }[] = [];
  let quadro = 0, ultimo = 0, desde = 0, quietos = 0, alvo = 0, velocidade = 0, morta = false;

  function desenhar() {
    for (const m of malhas.values()) m.count = 0;
    for (const c of fisica.corpos) {
      const m = malhas.get(c.dono === 3 ? "3-0" : `${c.dono}-${c.valor}`);
      if (!m) continue;
      // João-bobo: balança enquanto rola e nunca fica de cabeça para baixo, para a carinha e o valor se lerem. O "+" quase não inclina, para não virar "×".
      q.setFromEuler(e.set(Math.sin(Number(c.id) * 7) * 0.22, Math.sin(Number(c.id) * 13) * 0.4, Math.sin(c.giro) * (c.dono === 3 ? 0.15 : 0.6), "XYZ"));
      m.setMatrixAt(m.count++, m4.compose(pos.set(c.x, c.y, c.z), q, esc.setScalar(c.r)));
      m.instanceMatrix.needsUpdate = true;
    }
    eixo.rotation.z = fisica.inclinacao;
    renderer.render(cena, camera);
  }

  function passo(agora: number) {
    quadro = 0;
    if (morta) return;
    const dt = Math.min((agora - ultimo) / 1000, 1 / 30);
    ultimo = agora;
    // Mola do pote: segue o dedo e volta ao prumo quando ele solta.
    velocidade += ((alvo - fisica.inclinacao) * 130 - velocidade * 15) * dt;
    fisica.inclinacao += velocidade * dt;
    if (fila.length && fisica.corpos.length < MAXIMO + 20) {
      const { b, altura } = fila.shift()!;
      fisica.soltar(b, altura);
    }
    const v = fisica.avancar(dt);
    desenhar();
    quietos = v < PARADA && !fila.length && Math.abs(velocidade) + Math.abs(alvo - fisica.inclinacao) < 0.004 ? quietos + 1 : 0;
    // Tudo parado: para de desenhar e poupa a bateria.
    // O limite de tempo garante isso mesmo se um pote cheio ainda tremer um pouco.
    if (fila.length || alvo !== 0) desde = agora;
    if (quietos < 20 && agora - desde < 5000) quadro = requestAnimationFrame(passo);
  }
  function acordar() {
    quietos = 0;
    desde = performance.now();
    if (quadro || morta) return;
    ultimo = performance.now();
    quadro = requestAnimationFrame(passo);
  }

  const cena3d = {
    colorir() {
      const css = getComputedStyle(tela);
      const cor = (nome: string) => css.getPropertyValue(nome).trim();
      const papel = cor("--ct-papel-2");
      for (const [chave, m] of malhas) {
        const [dono, valor] = chave.split("-");
        m.material.map?.dispose();
        m.material.map = dono === "3" ? pele("+", "#f0b429", "#4a2f00") : pele(Number(valor), cor(dono === "1" ? "--cor1" : "--cor2"), papel);
        m.material.needsUpdate = true;
      }
      parede.material.uniforms.cor.value.set(cor("--ct-tinta"));
      acordar();
    },
    redimensionar() {
      const { clientWidth: l, clientHeight: a } = tela;
      if (!l || !a) return;
      renderer.setSize(l, a, false);
      camera.aspect = l / a;
      const t = Math.tan((camera.fov * Math.PI) / 360);
      const d = Math.max(1.62 / t, 1.6 / (t * camera.aspect)) + 1;
      camera.position.set(0, 1.2 + d * 0.2, d);
      camera.lookAt(0, 1.2, 0);
      camera.updateProjectionMatrix();
      desenhar();
    },
    /** Deixa o pote igual à lista: solta as que faltam e tira as que sobraram. */
    sincronizar(lista: NoPote[], total: number) {
      const inicio = fisica.corpos.length + fila.length === 0;
      const ids = new Set(lista.map((b) => b.id));
      const dentro = new Set([...fisica.corpos.filter((c) => !c.saindo).map((c) => c.id), ...fila.map((f) => f.b.id)]);
      fisica.total = total;
      for (let i = fila.length - 1; i >= 0; i--) if (!ids.has(fila[i].b.id)) fila.splice(i, 1);
      for (const c of fisica.corpos) if (!ids.has(c.id)) c.saindo = true;
      const novas = lista.filter((b) => !dentro.has(b.id));
      if (calmo) {
        fisica.corpos = fisica.corpos.filter((c) => !c.saindo);
        novas.forEach((b, i) => fisica.soltar(b, 0.4 + (i / MAXIMO) * 3));
        fisica.assentar();
        desenhar();
        return;
      }
      for (const b of novas) fila.push({ b, altura: POTE.altura + (inicio ? 0.6 : 0.4) });
      acordar();
    },
    inclinar(x: number) { alvo = Math.max(-0.42, Math.min(0.42, x)); acordar(); },
    pular() { if (!calmo) { fisica.pular(); acordar(); } },
    destruir() {
      morta = true;
      cancelAnimationFrame(quadro);
      esfera.dispose();
      parede.geometry.dispose();
      parede.material.dispose();
      for (const m of malhas.values()) { m.material.map?.dispose(); m.material.dispose(); m.dispose(); }
      renderer.dispose();
    },
  };
  return cena3d;
}
export type Cena = ReturnType<typeof criarCena>;
