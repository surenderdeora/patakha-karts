// effects.js: Particle systems, smoke, shock rings, screen shake and blast() explosions.
// Classic script (not a module). All files in js/ share one global scope and load in number order.

function PSys(n, add) {
  const g = new THREE.BufferGeometry(),
    A = (k) => new THREE.BufferAttribute(new Float32Array(n * k), k);
  g.setAttribute('position', A(3));
  g.setAttribute('pc', A(3));
  g.setAttribute('ps', A(1));
  g.setAttribute('pa', A(1));
  const u = { value: 400 };
  PU.push(u);
  const m = new THREE.ShaderMaterial({
    uniforms: { map: { value: dotT }, sc: u },
    vertexShader:
      'attribute vec3 pc;attribute float ps;attribute float pa;varying vec3 vC;varying float vA;uniform float sc;void main(){vC=pc;vA=pa;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=ps*sc/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader:
      'uniform sampler2D map;varying vec3 vC;varying float vA;void main(){gl_FragColor=vec4(vC,vA*texture2D(map,gl_PointCoord).a);}',
    transparent: true,
    depthWrite: false,
    blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  S.add(p);
  const L = [];
  for (let i = 0; i < n; i++) L.push({ l: 0 });
  return { g, L, n, i: 0 };
}
const FX = PSys(440, 1),
  SMK = PSys(280, 0);
function emit(P, x, y, z, vx, vy, vz, s0, s1, l, c, a, g) {
  if (SET.gfx === 0 && Math.random() < 0.5) return;
  const p = P.L[P.i];
  P.i = (P.i + 1) % P.n;
  Object.assign(p, { x, y, z, vx, vy, vz, s0, s1, l, m: l, a, g: g || 0 });
  tc.set(c);
  p.r = tc.r;
  p.gc = tc.g;
  p.b = tc.b;
}
function upd(P, dt) {
  const at = P.g.attributes,
    pos = at.position.array,
    pc = at.pc.array,
    ps = at.ps.array,
    pa = at.pa.array;
  for (let i = 0; i < P.n; i++) {
    const p = P.L[i];
    if (p.l > 0) {
      p.l -= dt;
      p.vy -= p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const k = 1 - Math.max(0, p.l) / p.m;
      pos[i * 3] = p.x;
      pos[i * 3 + 1] = p.y;
      pos[i * 3 + 2] = p.z;
      pc[i * 3] = p.r;
      pc[i * 3 + 1] = p.gc;
      pc[i * 3 + 2] = p.b;
      ps[i] = p.s0 + (p.s1 - p.s0) * k;
      pa[i] = p.a * (1 - k);
    } else pa[i] = 0;
  }
  at.position.needsUpdate = at.pc.needsUpdate = at.ps.needsUpdate = at.pa.needsUpdate = true;
}
const RINGS = [];
for (let i = 0; i < 5; i++) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.7, 1, 48),
    new THREE.MeshBasicMaterial({
      color: 0xffd9a0,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  S.add(m);
  RINGS.push({ m, t: 0, s: 1 });
}
let ri = 0;
function ring(x, y, z, s, c) {
  const r = RINGS[ri];
  ri = (ri + 1) % RINGS.length;
  r.m.position.set(x, y + 0.15, z);
  r.t = 0.5;
  r.s = s;
  r.m.material.color.set(c);
}
let shake = 0;
function blast(x, y, z, big) {
  const n = big ? 26 : 18;
  for (let i = 0; i < n; i++)
    emit(
      FX,
      x + rn(1),
      y + rn(1),
      z + rn(1),
      rn(16),
      Math.random() * 8 + 2,
      rn(16),
      2.4,
      0.6,
      0.55,
      i % 3 ? 0xff7a1f : 0xffd06a,
      1,
      8,
    );
  for (let i = 0; i < 10; i++)
    emit(
      SMK,
      x + rn(2),
      y,
      z + rn(2),
      rn(5),
      Math.random() * 3 + 1.5,
      rn(5),
      2,
      big ? 7 : 5,
      1.4,
      0xd2c6dc,
      0.75,
      -1,
    );
  ring(x, gH(x, z), z, big ? 7 : 5, 0xffc080);
  fl.color.set(0xff9a40);
  fl.position.set(x, y + 2, z);
  fl.intensity = big ? 5 : 3.5;
  if (Math.hypot(x - K[0].x, z - K[0].z) < 16) shake = big ? 0.5 : 0.35;
  sfxAt('boom', x, z);
}
