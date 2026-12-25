// island.js: The sunset island: water, waves, beach, ground, fence, grass, flowers, lamps, lighthouse, clouds.
// Classic script (not a module). All files in js/ share one global scope and load in number order.

const wtG = new THREE.PlaneGeometry(600, 600, 90, 90);
wtG.rotateX(-Math.PI / 2);
const wP = wtG.attributes.position,
  w0 = Float32Array.from(wP.array);
const wat = new THREE.Mesh(
  wtG,
  new THREE.MeshStandardMaterial({
    color: 0x2fb5c4,
    roughness: 0.1,
    metalness: 0.15,
    flatShading: true,
  }),
);
wat.position.y = -0.75;
wat.receiveShadow = true;
S.add(wat);
function waves(t) {
  for (let i = 0; i < wP.count; i++) {
    const x = w0[i * 3],
      z = w0[i * 3 + 2];
    wP.array[i * 3 + 1] = Math.sin(x * 0.16 + t * 1.3) * 0.28 + Math.cos(z * 0.19 + t * 1.1) * 0.28;
  }
  wP.needsUpdate = true;
}
const sand = new THREE.Mesh(new THREE.CylinderGeometry(AR + 8, AR + 12, 1.4, 72), M(0xf3d29c, 0.9));
sand.position.y = -0.7;
sand.receiveShadow = true;
S.add(sand);
function flat(g, c, y) {
  const m = new THREE.Mesh(g, M(c, 0.9));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = true;
  S.add(m);
}
flat(new THREE.CircleGeometry(AR + 0.2, 72), 0x8fd17c, 0.02);
flat(new THREE.RingGeometry(14, 20, 72), 0xd9c4a0, 0.05);
const dash = inst(RB(0.22, 0.03, 1.6, 0.01, 1), M(0xffffff, 0.6), 36, S, 0);
for (let i = 0; i < 36; i++) {
  const a = (i / 36) * Math.PI * 2;
  put(dash, i, Math.cos(a) * 17, 0.07, Math.sin(a) * 17, 1, -a);
}
const FN = 72,
  fen = inst(RB(0.8, 1.3, 0.8, 0.3, 3), new THREE.MeshStandardMaterial({ roughness: 0.6 }), FN);
for (let i = 0; i < FN; i++) {
  const a = (i / FN) * Math.PI * 2;
  put(
    fen,
    i,
    Math.cos(a) * (AR + 0.9),
    0.65,
    Math.sin(a) * (AR + 0.9),
    1,
    -a,
    i % 2 ? 0xfff1e0 : 0xff6f52,
  );
}
function scat(m, y, cols, sc) {
  for (let i = 0; i < m.count; i++) {
    let r, a;
    do {
      r = Math.sqrt(Math.random()) * 38;
      a = Math.random() * Math.PI * 2;
    } while (r > 12 && r < 20.5);
    put(
      m,
      i,
      Math.cos(a) * r,
      y,
      Math.sin(a) * r,
      sc ? [1, 0.6 + Math.random() * 0.8, 1] : 1,
      a,
      cols[i % cols.length],
    );
  }
}
const grass = inst(
  new THREE.ConeGeometry(0.16, 0.7, 4),
  new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }),
  560,
  S,
  0,
);
scat(grass, 0.3, [0x5fb84f, 0x4ea845, 0x7ccc5e], 1);
const flow = inst(
  new THREE.IcosahedronGeometry(0.18, 0),
  new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true }),
  150,
  S,
  0,
);
scat(flow, 0.45, [0xffffff, 0xffd23f, 0xff6f9f, 0xb98cff]);
const dc = document.createElement('canvas');
dc.width = dc.height = 64;
const d2 = dc.getContext('2d'),
  gr = d2.createRadialGradient(32, 32, 0, 32, 32, 32);
gr.addColorStop(0, 'rgba(255,255,255,1)');
gr.addColorStop(0.4, 'rgba(255,255,255,.55)');
gr.addColorStop(1, 'rgba(255,255,255,0)');
d2.fillStyle = gr;
d2.fillRect(0, 0, 64, 64);
const dotT = new THREE.CanvasTexture(dc);
const glow = (c) =>
  new THREE.SpriteMaterial({
    map: dotT,
    color: c,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.75,
  });
const plG = new THREE.ConeGeometry(0.55, 3.2, 4);
plG.translate(0, 1.6, 0);
const pt = inst(new THREE.CylinderGeometry(0.26, 0.36, 1.25, 7), M(0xb08457, 0.9), 14 * 5),
  pl = inst(plG, new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), 14 * 7);
for (let p = 0; p < 14; p++) {
  const a = (p / 14) * Math.PI * 2 + 0.2,
    r = 44.5 + (p % 3),
    x = Math.cos(a) * r,
    z = Math.sin(a) * r,
    ox = Math.cos(a),
    oz = Math.sin(a);
  for (let s = 0; s < 5; s++) {
    const o = s * s * 0.06;
    put(pt, p * 5 + s, x + ox * o, 0.4 + s * 1.15, z + oz * o, 1, 0);
  }
  const tx = x + ox * 1.6,
    tz = z + oz * 1.6;
  for (let j = 0; j < 7; j++)
    put3(pl, p * 7 + j, tx, 6, tz, 1.95, j * 0.9 + p, 0, 1, 1, 0.25, j % 2 ? 0x3f9e43 : 0x55b84a);
}
const SOB = [],
  lg = glow(0xffd27a),
  lp = inst(new THREE.CylinderGeometry(0.1, 0.14, 3.6, 8), M(0x3b3550, 0.4, 0.6), 8),
  lh = inst(
    new THREE.SphereGeometry(0.3, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xfff2cc, emissive: 0xffcf73, emissiveIntensity: 1.4 }),
    8,
    S,
    0,
  ),
  fg = inst(
    new THREE.ConeGeometry(0.2, 0.45, 3),
    new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }),
    80,
    S,
    0,
  ),
  LPP = [];
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2 + 22.5 * D,
    x = Math.cos(a) * 12.6,
    z = Math.sin(a) * 12.6;
  LPP.push([x, z]);
  put(lp, i, x, 1.8, z, 1);
  put(lh, i, x, 3.7, z, 1);
  const g = new THREE.Sprite(lg);
  g.position.set(x, 3.7, z);
  g.scale.set(2.6, 2.6, 1);
  S.add(g);
  SOB.push({ x, z, r: 0.45 });
}
for (let i = 0; i < 8; i++) {
  const A = LPP[i],
    B = LPP[(i + 1) % 8],
    yaw = Math.atan2(B[0] - A[0], B[1] - A[1]);
  for (let j = 0; j < 10; j++) {
    const f = (j + 0.5) / 10;
    put3(
      fg,
      i * 10 + j,
      A[0] + (B[0] - A[0]) * f,
      3.45 - 0.7 * Math.sin(Math.PI * f),
      A[1] + (B[1] - A[1]) * f,
      Math.PI,
      yaw,
      0,
      1,
      1,
      0.15,
      [0xff5d47, 0xffd23f, 0x3ec6e0, 0xff6fb5, 0x9ad94a][j % 5],
    );
  }
}
[
  [150, 40, 0x6fae5c, 28],
  [-140, 110, 0x86b86a, 22],
  [70, -170, 0x79a862, 32],
].forEach(([x, z, c, h]) => {
  const m = new THREE.Mesh(
    new THREE.ConeGeometry(h * 1.6, h, 7),
    new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true }),
  );
  m.position.set(x, h / 2 - 2, z);
  S.add(m);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(h * 1.75, h * 1.95, 2, 12), M(0xf3d29c, 0.9));
  s.position.set(x, -1, z);
  S.add(s);
});
const lhX = -112,
  lhZ = 92;
mk(new THREE.CylinderGeometry(1.6, 2.2, 16, 12), 0xfffaf0, lhX, 8, lhZ, S, 0);
[4, 10].forEach((y) =>
  mk(
    new THREE.CylinderGeometry(1.95 - y * 0.03, 2.05 - y * 0.03, 2.4, 12),
    0xe8493a,
    lhX,
    y,
    lhZ,
    S,
    0,
  ),
);
mk(
  new THREE.SphereGeometry(1.4, 12, 8),
  new THREE.MeshStandardMaterial({ color: 0xfff2cc, emissive: 0xffd27a, emissiveIntensity: 2 }),
  lhX,
  17,
  lhZ,
  S,
  0,
);
const lhg = new THREE.Sprite(lg);
lhg.position.set(lhX, 17, lhZ);
lhg.scale.set(14, 14, 1);
S.add(lhg);
const CLD = new THREE.Group(),
  cm2 = inst(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }),
    40,
    CLD,
    0,
  );
S.add(CLD);
for (let i = 0; i < 10; i++) {
  const a = (i / 10) * Math.PI * 2,
    r = 110 + Math.random() * 80,
    x = Math.cos(a) * r,
    z = Math.sin(a) * r,
    y = 50 + Math.random() * 15;
  for (let j = 0; j < 4; j++)
    put(cm2, i * 4 + j, x + j * 5 - 7, y + (j % 2) * 2, z + rn(4), 5 + Math.random() * 3, 0);
}
