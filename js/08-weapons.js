// weapons.js: Projectile meshes, rocket(), and WPN: the table of all 9 weapons.
// Classic script (not a module). All files in js/ share one global scope and load in number order.

const P = [],
  B = [],
  rG = RB(0.42, 0.42, 1.3, 0.2, 3),
  rM = M(0xff3d2a, 0.4),
  buG = RB(0.16, 0.16, 0.7, 0.07, 2),
  buM = new THREE.MeshBasicMaterial({ color: 0xfff1a0 }),
  bG = new THREE.SphereGeometry(0.6, 18, 12),
  fG = new THREE.SphereGeometry(0.2, 10, 8),
  fM = new THREE.MeshStandardMaterial({
    color: 0xff4d4d,
    emissive: 0xff2020,
    emissiveIntensity: 1,
  }),
  ldG = new THREE.IcosahedronGeometry(0.6, 1),
  ldM = new THREE.MeshStandardMaterial({ color: 0xffa52f, roughness: 0.7, flatShading: true }),
  chG = new THREE.TorusGeometry(0.5, 0.16, 8, 16),
  chM = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    emissive: 0xff7a00,
    emissiveIntensity: 0.9,
  });
function rocket(k, ang) {
  const h = k.h + ang,
    fx = Math.sin(h),
    fz = Math.cos(h);
  P.push({
    ty: 'r',
    m: mk(rG, rM, k.x, k.y + 1, k.z, S, 0),
    x: k.x + fx * 2,
    z: k.z + fz * 2,
    y: k.y + 1,
    dx: fx,
    dz: fz,
    o: k,
    t: 2.6,
  });
}
const WPN = {
  Rocket: {
    use: (k) => {
      rocket(k, 0);
      sfxAt('rocket', k.x, k.z);
    },
    ai: (n, a, t, tol) => n < 28 && a < tol,
  },
  'Triple rocket': {
    use: (k) => {
      rocket(k, -0.2);
      rocket(k, 0);
      rocket(k, 0.2);
      sfxAt('rocket', k.x, k.z);
    },
    ai: (n, a, t, tol) => n < 26 && a < tol,
  },
  Gatling: {
    use: (k) => {
      k.gun = 2.4;
    },
    ai: (n, a, t, tol) => n < 20 && a < tol * 0.8,
  },
  Mine: {
    use: (k) => {
      const fx = Math.sin(k.h),
        fz = Math.cos(k.h),
        g = new THREE.Group(),
        q = Math.min(1, (AR - 1.5) / Math.max(0.01, Math.hypot(k.x - fx * 2.4, k.z - fz * 2.4))),
        x = (k.x - fx * 2.4) * q,
        z = (k.z - fz * 2.4) * q;
      mk(bG, dark, 0, 0, 0, g);
      mk(fG, fM, 0, 0.6, 0, g, 0);
      g.position.set(x, gH(x, z) + 0.6, z);
      S.add(g);
      B.push({ m: g, x, z, o: k, t: 0 });
    },
    ai: (n, a, t) => t < 0,
  },
  'Laddoo bomb': {
    use: (k) => {
      const fx = Math.sin(k.h),
        fz = Math.cos(k.h);
      P.push({
        ty: 'l',
        m: mk(ldG, ldM, k.x, k.y + 1.5, k.z),
        x: k.x + fx * 1.5,
        z: k.z + fz * 1.5,
        y: k.y + 1.6,
        vx: fx * 17 + k.vx * 0.4,
        vz: fz * 17 + k.vz * 0.4,
        vy: 10,
        o: k,
        t: 4,
      });
      sfxAt('whoosh', k.x, k.z);
    },
    ai: (n, a, t, tol) => n > 6 && n < 16 && a < tol * 0.8,
  },
  Spinner: {
    use: (k) => {
      k.chk = 6;
      if (!k.ch) k.ch = [0, 1, 2].map(() => mk(chG, chM, k.x, 1, k.z, S, 0));
    },
    ai: (n) => n < 12,
  },
  Zapper: { use: (k) => bijli(k), ai: (n) => n < 30 },
  Shockwave: {
    use: (k) => {
      toofan(k);
      sfxAt('whoosh', k.x, k.z);
    },
    ai: (n) => n < 8,
  },
  Shield: {
    use: (k) => {
      k.shield = 6;
    },
    ai: (n, a, t) => t < 1,
  },
};
const WP = Object.keys(WPN);
