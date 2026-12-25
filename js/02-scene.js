// scene.js: three.js renderer, scene, cameras, resize handling, sky + environment map, sun light and shadows, mesh/material helpers, arena size constants.
// Classic script (not a module). All files in js/ share one global scope and load in number order.

const R = new THREE.WebGLRenderer({ antialias: true });
R.outputEncoding = THREE.sRGBEncoding;
R.toneMapping = THREE.ACESFilmicToneMapping;
R.toneMappingExposure = 1.05;
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFSoftShadowMap;
R.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
W.prepend(R.domElement);
const S = new THREE.Scene();
S.fog = new THREE.Fog(0xffcdb0, 70, 220);
const C = new THREE.PerspectiveCamera(62, 1, 0.1, 700),
  EC = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300);
EC.position.set(0, 52, 0);
EC.up.set(0, 0, -1);
EC.lookAt(0, 0, 0);
const PU = [];
function rs() {
  const w = W.clientWidth,
    h = W.clientHeight;
  if (!w || !h) return;
  const pr = Math.min(PRW, Math.max(0.75, Math.sqrt(2.4e6 / (w * h))));
  if (Math.abs(R.getPixelRatio() - pr) > 0.01) R.setPixelRatio(pr);
  R.setSize(w, h, false);
  C.aspect = w / h;
  C.updateProjectionMatrix();
  const a = w / h,
    hw = 49 * Math.max(1, a),
    hh = 49 * Math.max(1, 1 / a);
  EC.left = -hw;
  EC.right = hw;
  EC.top = hh;
  EC.bottom = -hh;
  EC.updateProjectionMatrix();
  PU.forEach((u) => (u.value = R.domElement.height / 1.3));
}
new ResizeObserver(rs).observe(W);
const skyM = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  vertexShader:
    'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:
    'varying vec3 vP;void main(){float h=max(vP.y,0.);vec3 c=mix(vec3(1.,.804,.69),vec3(.36,.56,.93),pow(h,.5));float s=max(dot(vP,normalize(vec3(.55,.32,.45))),0.);c+=vec3(1.,.86,.62)*(pow(s,90.)*1.5+pow(s,8.)*.22);gl_FragColor=vec4(c,1.);}',
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), skyM);
S.add(sky);
const skyE = skyM.clone();
skyE.fragmentShader = skyM.fragmentShader.replace(
  'gl_FragColor=vec4(c,1.);',
  'gl_FragColor=linearToOutputTexel(vec4(c,1.));',
);
const es = new THREE.Scene();
es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyE));
S.environment = new THREE.PMREMGenerator(R).fromScene(es, 0.02).texture;
S.add(new THREE.HemisphereLight(0xfff1e0, 0xb08a6a, 0.45));
const sun = new THREE.DirectionalLight(0xffe9cf, 1.3);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 120;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;
S.add(sun, sun.target);
function sb(h) {
  const c = sun.shadow.camera;
  c.left = c.bottom = -h;
  c.right = c.top = h;
  c.updateProjectionMatrix();
}
sb(28);
const fl = new THREE.PointLight(0xff9a40, 0, 24, 2);
S.add(fl);
const mc = {},
  M = (c, r = 0.8, m = 0) => {
    const k = c + '_' + r + '_' + m;
    return (
      mc[k] || (mc[k] = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }))
    );
  };
function RB(w, h, d, r, s = 4) {
  const g = new THREE.BoxGeometry(w, h, d, s, s, s),
    p = g.attributes.position,
    n = g.attributes.normal,
    v = new THREE.Vector3(),
    c = new THREE.Vector3(),
    a = w / 2 - r,
    b = h / 2 - r,
    e = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(cl(v.x, -a, a), cl(v.y, -b, b), cl(v.z, -e, e));
    v.sub(c).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    v.multiplyScalar(r).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
function mk(g, c, x, y, z, par, cs = 1) {
  const m = new THREE.Mesh(g, typeof c === 'number' ? M(c) : c);
  m.position.set(x, y, z);
  m.castShadow = !!cs;
  m.receiveShadow = true;
  (par || S).add(m);
  return m;
}
const dm = new THREE.Object3D(),
  tc = new THREE.Color();
dm.rotation.order = 'YXZ';
function inst(g, mat, n, par, cs = 1) {
  const m = new THREE.InstancedMesh(g, mat, n);
  m.castShadow = !!cs;
  m.receiveShadow = true;
  m.frustumCulled = false;
  (par || S).add(m);
  return m;
}
function put3(m, i, x, y, z, rx, ry, rz, sx, sy, sz, col) {
  dm.position.set(x, y, z);
  dm.rotation.set(rx, ry, rz);
  dm.scale.set(sx, sy, sz);
  dm.updateMatrix();
  m.setMatrixAt(i, dm.matrix);
  if (col !== undefined) m.setColorAt(i, tc.set(col));
}
function put(m, i, x, y, z, s, ry, col) {
  const q = typeof s === 'number' ? [s, s, s] : s;
  put3(m, i, x, y, z, 0, ry || 0, 0, q[0], q[1], q[2], col);
}
const AR = 40,
  KR = 1.25;
