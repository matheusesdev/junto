import { CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh, Shape, SplineCurve, TubeGeometry, Vector2, Vector3, type BufferGeometry, type Material } from "three";

export function estrela() {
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

/** O corpo da taça do Juntô: pé de madeira, bojo e alças. O mesmo na cerimônia do troféu e na página de apresentação.
 * `guardar` recebe cada forma criada, para quem precisa descartar tudo depois. */
export function corpoDaTaca(brilho: Material, madeira: Material, alcas: boolean, guardar: <T extends BufferGeometry>(g: T) => T = (g) => g) {
  const taca = new Group();
  const por = (g: BufferGeometry, m: Material) => {
    const malha = new Mesh(guardar(g), m);
    taca.add(malha);
    return malha;
  };
  const bojo = new SplineCurve([[0.15, 1.02], [0.4, 1.12], [0.6, 1.4], [0.69, 1.75], [0.73, 2.06]].map(([x, y]) => new Vector2(x, y))).getPoints(22);
  const dentro = new SplineCurve([[0.7, 2.13], [0.64, 1.75], [0.54, 1.42], [0.34, 1.2], [0, 1.13]].map(([x, y]) => new Vector2(x, y))).getPoints(18);
  por(new LatheGeometry([
    ...[[0, 0.36], [0.47, 0.36], [0.48, 0.38], [0.48, 0.44], [0.46, 0.46], [0.3, 0.5], [0.16, 0.6], [0.1, 0.74], [0.11, 0.82], [0.19, 0.86], [0.19, 0.9], [0.11, 0.95]].map(([x, y]) => new Vector2(x, y)),
    ...bojo, new Vector2(0.78, 2.1), new Vector2(0.78, 2.14), ...dentro,
  ], 72), brilho);
  por(new CylinderGeometry(0.56, 0.64, 0.36, 72), madeira).position.y = 0.18;
  por(new CylinderGeometry(0.66, 0.66, 0.05, 72), brilho).position.y = 0.0;
  if (alcas) {
    const curva = new CatmullRomCurve3([[0.68, 1.93], [0.95, 2.02], [1.09, 1.8], [0.95, 1.5], [0.5, 1.27]].map(([x, y]) => new Vector3(x, y, 0)));
    const alca = new TubeGeometry(curva, 40, 0.055, 12);
    por(alca, brilho);
    const outra = new Mesh(alca, brilho);
    outra.rotation.y = Math.PI;
    taca.add(outra);
  }
  return taca;
}
