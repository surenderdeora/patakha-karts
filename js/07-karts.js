// karts.js: Kart roster (You + 7 bots), kart models, shields, name/health bars and spawn().
// Classic script (not a module). All files in js/ share one global scope and load in number order.

const COL = [0xff4a36, 0x3f6fff, 0xffaa1a, 0x1fbf8a, 0xa855ff, 0xff5fae, 0x22bde0, 0x8ccf34],
  NM = ['You', 'Raju', 'Pinky', 'Tiger', 'Chotu', 'Bunty', 'Golu', 'Mini'],
  K = [];
const dark = M(0x2f2a3d, 0.55),
  cream = M(0xfff3e3, 0.7),
  skin = M(0xffd2ad, 0.7),
  chrome = M(0xdedde6, 0.22, 1),
  tyreM = M(0x26222e, 0.92),
  visM = new THREE.MeshPhysicalMaterial({ color: 0x1d2433, roughness: 0.08, clearcoat: 1 }),
  hlM = new THREE.MeshStandardMaterial({
    color: 0xfff6d8,
    emissive: 0xfff0c0,
    emissiveIntensity: 1.3,
  });
const G = {
  ch: RB(1.8, 0.42, 2.9, 0.2),
  hood: RB(1.25, 0.3, 1.05, 0.14),
  bump: RB(1.95, 0.28, 0.34, 0.12),
  wing: RB(2, 0.1, 0.5, 0.05),
  post: RB(0.1, 0.42, 0.12, 0.04),
  seat: RB(1.05, 0.8, 0.24, 0.1),
  torso: RB(0.78, 0.55, 0.5, 0.18),
  head: new THREE.SphereGeometry(0.4, 20, 14),
  helm: new THREE.SphereGeometry(0.45, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
  vis: RB(0.62, 0.2, 0.12, 0.06),
  sw: new THREE.TorusGeometry(0.22, 0.045, 8, 20),
  pipe: new THREE.CylinderGeometry(0.11, 0.13, 0.5, 12),
  hl: new THREE.SphereGeometry(0.13, 12, 8),
  tyre: new THREE.CylinderGeometry(0.46, 0.46, 0.44, 24),
  rim: new THREE.CylinderGeometry(0.3, 0.3, 0.46, 16),
  spk: RB(0.47, 0.5, 0.1, 0.03, 2),
  arm: RB(0.16, 0.16, 0.6, 0.07),
};
G.tyre.rotateZ(Math.PI / 2);
G.rim.rotateZ(Math.PI / 2);
G.pipe.rotateX(Math.PI / 2);
const shM = new THREE.MeshStandardMaterial({
    color: 0x9fe8ff,
    transparent: true,
    opacity: 0.3,
    roughness: 0.1,
    depthWrite: false,
  }),
  shG = new THREE.SphereGeometry(2.1, 24, 16),
  hbG = new THREE.PlaneGeometry(1.6, 0.18),
  hbB = new THREE.MeshBasicMaterial({
    color: 0x2f2a3d,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
COL.forEach((col, i) => {
  const pm = new THREE.MeshPhysicalMaterial({
      color: col,
      roughness: 0.32,
      metalness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    }),
    root = new THREE.Group(),
    body = new THREE.Group();
  root.add(body);
  const b = (g, m, x, y, z, c) => mk(g, m, x, y, z, body, c);
  b(G.ch, pm, 0, 0.62, 0);
  b(G.hood, pm, 0, 0.92, 0.95);
  b(G.bump, dark, 0, 0.5, 1.55);
  b(G.bump, dark, 0, 0.5, -1.5);
  b(G.wing, dark, 0, 1.32, -1.35);
  b(G.post, dark, 0.6, 1.1, -1.35, 0);
  b(G.post, dark, -0.6, 1.1, -1.35, 0);
  b(G.pipe, chrome, 0.42, 0.62, -1.6, 0);
  b(G.pipe, chrome, -0.42, 0.62, -1.6, 0);
  b(G.hl, hlM, 0.55, 0.68, 1.62, 0);
  b(G.hl, hlM, -0.55, 0.68, 1.62, 0);
  b(G.seat, cream, 0, 1.15, -0.78);
  b(G.torso, cream, 0, 1.17, -0.38);
  b(G.sw, dark, 0, 1.2, 0.25, 0).rotation.x = -0.9;
  b(G.arm, skin, 0.3, 1.2, -0.05, 0).rotation.x = 0.5;
  b(G.arm, skin, -0.3, 1.2, -0.05, 0).rotation.x = 0.5;
  b(G.head, skin, 0, 1.68, -0.38);
  b(G.helm, pm, 0, 1.72, -0.38);
  b(G.vis, visM, 0, 1.72, -0.04, 0);
  const wh = [];
  [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ].forEach(([sx, sz]) => {
    const piv = new THREE.Group();
    piv.position.set(sx * 0.98, 0.46, sz * 0.92);
    root.add(piv);
    const sp = new THREE.Group();
    piv.add(sp);
    mk(G.tyre, tyreM, 0, 0, 0, sp);
    mk(G.rim, chrome, 0, 0, 0, sp, 0);
    mk(G.spk, pm, 0, 0, 0, sp, 0);
    wh.push({ piv, sp, f: sz > 0 });
  });
  const sh = new THREE.Mesh(shG, shM);
  sh.position.y = 1;
  sh.visible = false;
  root.add(sh);
  S.add(root);
  const hb = new THREE.Group(),
    hf = new THREE.Mesh(
      hbG,
      new THREE.MeshBasicMaterial({ color: 0x6ee07a, transparent: true, depthWrite: false }),
    );
  hb.add(new THREE.Mesh(hbG, hbB));
  hf.position.z = 0.01;
  hb.add(hf);
  S.add(hb);
  K.push({
    m: root,
    body,
    wh,
    sh,
    hb,
    hf,
    name: NM[i],
    bot: i > 0,
    on: 0,
    x: 0,
    z: 0,
    y: 0,
    vy: 0,
    lg: 0,
    gr: 1,
    h: 0,
    vx: 0,
    vz: 0,
    vs: 0,
    vf: 0,
    af: 0,
    st: 0,
    yr: 0,
    p: 0,
    pv: 0,
    q: 0,
    qv: 0,
    sq: 0,
    hp: 100,
    ht: 9,
    score: 0,
    wp: null,
    dead: 0,
    inv: 0,
    boost: 0,
    shield: 0,
    nitro: 0,
    nit: 0,
    pc: 0,
    gun: 0,
    gt: 0,
    gs: 0.4,
    chk: 0,
    ch: null,
    ai: { t: 0, stuck: 0, rev: 0 },
  });
});
let AK = [];
function spawn(k) {
  let ok = false,
    n = 0;
  while (!ok && n++ < 40) {
    const a = Math.random() * Math.PI * 2,
      r = n < 25 ? 32 : 8 + Math.random() * 28;
    k.x = Math.cos(a) * r;
    k.z = Math.sin(a) * r;
    ok =
      gH(k.x, k.z) === 0 &&
      AK.every((o) => o === k || Math.hypot(o.x - k.x, o.z - k.z) > 5) &&
      OB.every((o) => Math.hypot(o.x - k.x, o.z - k.z) > o.r + 2.5);
  }
  k.h = Math.atan2(-k.x, -k.z);
  k.vx = k.vz = k.vy = 0;
  k.y = k.lg = gH(k.x, k.z);
  k.dead = 0;
  k.inv = 1.5;
  k.hp = 100;
  k.gr = 1;
  k.m.rotation.set(0, k.h, 0);
  k.p = k.q = k.pv = k.qv = 0;
}
