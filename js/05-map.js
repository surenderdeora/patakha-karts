// map.js: Map pieces (trees, rocks, crates, tyres, mushrooms, pads, ramps, gems), map state, ground height gH(), rebuild() and defMap().
// Classic script (not a module). All files in js/ share one global scope and load in number order.

const trunkG = new THREE.CylinderGeometry(0.35, 0.5, 2.4, 8),
  crownG = new THREE.IcosahedronGeometry(2.1, 1),
  crownM = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }),
  rockG = new THREE.DodecahedronGeometry(1.6, 0),
  rockM = new THREE.MeshStandardMaterial({ color: 0xb4aacd, roughness: 0.85, flatShading: true }),
  crateG = RB(2.6, 1.8, 2.6, 0.3),
  tyG = new THREE.TorusGeometry(0.72, 0.3, 10, 22),
  tyM = new THREE.MeshStandardMaterial({ roughness: 0.85 }),
  stemG = new THREE.CylinderGeometry(0.55, 0.75, 1.2, 14),
  capG = new THREE.SphereGeometry(1.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
  padG = new THREE.PlaneGeometry(3, 5),
  lipG = RB(4.4, 0.16, 0.3, 0.06);
function wedge(w, l, h) {
  const a = w / 2,
    b = l / 2,
    v = [
      -a,
      0,
      -b,
      a,
      0,
      -b,
      a,
      h,
      b,
      -a,
      0,
      -b,
      a,
      h,
      b,
      -a,
      h,
      b,
      -a,
      0,
      b,
      -a,
      h,
      b,
      a,
      h,
      b,
      -a,
      0,
      b,
      a,
      h,
      b,
      a,
      0,
      b,
      -a,
      0,
      -b,
      -a,
      h,
      b,
      -a,
      0,
      b,
      a,
      0,
      -b,
      a,
      0,
      b,
      a,
      h,
      b,
    ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}
const rampG = wedge(4.4, 8, 2.2),
  rampM = new THREE.MeshStandardMaterial({
    color: 0xf2913f,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
const cv = document.createElement('canvas');
cv.width = 64;
cv.height = 128;
const cx = cv.getContext('2d');
cx.fillStyle = '#38c6ff';
cx.fillRect(0, 0, 64, 128);
cx.strokeStyle = '#fff';
cx.lineWidth = 9;
cx.lineCap = cx.lineJoin = 'round';
for (let i = 0; i < 3; i++) {
  cx.beginPath();
  cx.moveTo(14, 44 + i * 32);
  cx.lineTo(32, 26 + i * 32);
  cx.lineTo(50, 44 + i * 32);
  cx.stroke();
}
const ptx = new THREE.CanvasTexture(cv);
ptx.encoding = THREE.sRGBEncoding;
const pM = new THREE.MeshBasicMaterial({ map: ptx });
const gG = new THREE.OctahedronGeometry(0.9, 0),
  gM = new THREE.MeshStandardMaterial({
    color: 0xffc83d,
    emissive: 0xb06000,
    emissiveIntensity: 0.6,
    roughness: 0.2,
    metalness: 0.3,
    flatShading: true,
  }),
  gemGlow = glow(0xffc860);
const MG = new THREE.Group();
S.add(MG);
let MAP = [],
  OB = [],
  BP = [],
  PK = [],
  RM = [];
const PIECES = {
  T: 'Tree',
  R: 'Rock',
  C: 'Crate',
  Y: 'Tyres',
  B: 'Bumper',
  M: 'Ramp',
  P: 'Nitro pad',
  G: 'Gem',
};
function gH(x, z) {
  let h = 0;
  for (const r of RM) {
    const dx = x - r.x,
      dz = z - r.z,
      lz = dx * r.s + dz * r.c,
      lx = dx * r.c - dz * r.s;
    if (Math.abs(lx) < 2.2 && lz > -4 && lz < 4) {
      const v = ((lz + 4) / 8) * 2.2;
      if (v > h) h = v;
    }
  }
  return h;
}
function rebuild() {
  save();
  MG.children.slice().forEach((c) => {
    MG.remove(c);
    if (c.isInstancedMesh && c.dispose) c.dispose();
  });
  OB = SOB.slice();
  BP = [];
  PK = [];
  RM = [];
  const by = (t) => MAP.filter((o) => o.t === t);
  const tr = by('T');
  if (tr.length) {
    const a = inst(trunkG, M(0x8f5f3e), tr.length, MG),
      b = inst(crownG, crownM, tr.length * 2, MG);
    tr.forEach((o, i) => {
      const col = i % 4 === 3 ? 0xf58fb4 : i % 2 ? 0x58b84a : 0x479f3f;
      put(a, i, o.x, 1.2, o.z, 1);
      put(b, i * 2, o.x, 3.4, o.z, 1, i, col);
      put(b, i * 2 + 1, o.x, 4.8, o.z, 0.62, i + 1, col);
      OB.push({ x: o.x, z: o.z, r: 1.4 });
    });
  }
  const rk = by('R');
  if (rk.length) {
    const a = inst(rockG, rockM, rk.length, MG);
    rk.forEach((o, i) => {
      put(a, i, o.x, 0.7, o.z, [1.25, 0.85, 1.1], i * 2);
      OB.push({ x: o.x, z: o.z, r: 1.8 });
    });
  }
  const cr = by('C');
  if (cr.length) {
    const a = inst(crateG, M(0xf0a06a, 0.6), cr.length, MG);
    cr.forEach((o, i) => {
      put(a, i, o.x, 0.9, o.z, 1);
      OB.push({ x: o.x, z: o.z, r: 1.6 });
    });
  }
  const ty = by('Y');
  if (ty.length) {
    const a = inst(tyG, tyM, ty.length * 3, MG);
    ty.forEach((o, i) => {
      for (let j = 0; j < 3; j++)
        put3(
          a,
          i * 3 + j,
          o.x,
          0.3 + j * 0.58,
          o.z,
          Math.PI / 2,
          0,
          0,
          1,
          1,
          1,
          j === 1 ? 0xff4a36 : 0x2b2733,
        );
      OB.push({ x: o.x, z: o.z, r: 1.25 });
    });
  }
  by('B').forEach((o) => {
    mk(stemG, 0xfff1e0, o.x, 0.6, o.z, MG);
    const cap = mk(capG, M(0xff5f78, 0.35), o.x, 1.1, o.z, MG);
    OB.push({ x: o.x, z: o.z, r: 1.4, b: 1, cap, t: 0 });
  });
  by('M').forEach((o) => {
    const g = new THREE.Group(),
      a = (o.r || 0) * D;
    mk(rampG, rampM, 0, 0, 0, g);
    mk(lipG, M(0xffffff, 0.5), 0, 2.2, 3.92, g);
    g.position.set(o.x, 0, o.z);
    g.rotation.y = a;
    MG.add(g);
    RM.push({ x: o.x, z: o.z, s: Math.sin(a), c: Math.cos(a) });
  });
  by('P').forEach((o) => {
    const g = new THREE.Group(),
      m = new THREE.Mesh(padG, pM);
    m.rotation.set(-Math.PI / 2, 0, Math.PI);
    g.add(m);
    g.position.set(o.x, 0.08, o.z);
    g.rotation.y = (o.r || 0) * D;
    MG.add(g);
    BP.push({ x: o.x, z: o.z });
  });
  by('G').forEach((o) => {
    const m = mk(gG, gM, o.x, 1.4, o.z, MG, 0),
      sp = new THREE.Sprite(gemGlow);
    sp.scale.set(3.2, 3.2, 1);
    m.add(sp);
    PK.push({ m, x: o.x, z: o.z, t: 0 });
  });
  $('cnt').textContent = MAP.length + '/80 pieces';
}
function defMap() {
  const m = [],
    p = (t, a, r, ro) =>
      m.push({
        t,
        x: Math.round(Math.cos(a * D) * r),
        z: Math.round(Math.sin(a * D) * r),
        r: ro || 0,
      });
  [20, 70, 115, 160, 205, 250, 295, 340].forEach((a) => p('T', a, 36.5));
  [30, 150, 270].forEach((a) => p('T', a, 22));
  [90, 210, 330].forEach((a) => p('R', a, 22));
  [45, 135, 225, 315].forEach((a) => p('B', a, 9));
  [0, 90, 180, 270].forEach((a) => p('P', a, 17, (360 - a) % 360));
  p('M', 120, 22, 240);
  p('M', 300, 22, 60);
  p('Y', 60, 30);
  p('Y', 240, 30);
  p('C', 185, 30);
  p('C', 5, 30);
  for (let a = 0; a < 360; a += 45) p('G', a, 27);
  m.push({ t: 'G', x: 0, z: 0, r: 0 });
  return m;
}
