// editor.js: Map builder: grid, palette, placing/rotating/erasing pieces, map codes (enc/dec) and the Get code / Load buttons.
// Classic script (not a module). All files in js/ share one global scope and load in number order.

const GRD = new THREE.GridHelper(80, 40, 0xffffff, 0xffffff);
GRD.material.transparent = true;
GRD.material.opacity = 0.25;
GRD.material.depthWrite = false;
GRD.position.y = 0.11;
GRD.visible = false;
S.add(GRD);
const PICO = {
  T: 'tree',
  R: 'mountain',
  C: 'box',
  Y: 'lifebuoy',
  B: 'circle-dot',
  M: 'trending-up',
  P: 'bolt',
  G: 'diamond',
  X: 'eraser',
};
function mkPal() {
  pal.innerHTML = Object.keys(PIECES)
    .concat('X')
    .map(
      (p) =>
        '<div class="tb' +
        (tool === p ? ' on' : '') +
        '" role="button" tabindex="0" data-p="' +
        p +
        '"><i class="ti ti-' +
        PICO[p] +
        '" aria-hidden="true"></i>' +
        (p === 'X' ? 'Erase' : PIECES[p]) +
        '</div>',
    )
    .join('');
}
pal.addEventListener('click', (e) => {
  const b = e.target.closest('[data-p]');
  if (!b) return;
  AU.init();
  AU.sfx('click');
  tool = b.dataset.p;
  mkPal();
});
etb.innerHTML =
  '<div class="ibtn" role="button" tabindex="0" aria-label="Back to menu" data-act="eback"><span class="chv l"></span></div><div class="etl"><b>Map builder</b><span id="cnt"></span></div><div class="btn sm" role="button" tabindex="0" data-act="eclr">Clear</div><div class="btn sm" role="button" tabindex="0" data-act="edef">Default</div><div class="btn sm pri" role="button" tabindex="0" data-act="eplay">Play</div>';
etb.addEventListener('click', (e) => {
  const a = e.target.closest('[data-act]');
  if (!a) return;
  AU.init();
  AU.sfx('click');
  const x = a.dataset.act;
  if (x === 'eback') {
    GS = 'menu';
    park();
    setOv();
    ui();
  } else if (x === 'eclr') {
    MAP = [];
    rebuild();
    say('Clean slate. Go build');
  } else if (x === 'edef') {
    MAP = defMap();
    rebuild();
    say('Back to sunset island');
  } else start();
});
function editor() {
  GS = 'edit';
  clearFx();
  clearIn();
  K.forEach((k) => {
    k.m.visible = k.hb.visible = false;
  });
  mkPal();
  rebuild();
  ui();
  say('Tap to place. Tap a ramp or pad to spin it');
}
function hitP(o, x, z) {
  const dx = x - o.x,
    dz = z - o.z;
  if (o.t === 'M' || o.t === 'P') {
    const a = (o.r || 0) * D,
      s = Math.sin(a),
      c = Math.cos(a),
      w = o.t === 'M' ? 2.3 : 1.6,
      l = o.t === 'M' ? 4.1 : 2.6;
    return Math.abs(dx * c - dz * s) < w && Math.abs(dx * s + dz * c) < l;
  }
  return Math.hypot(dx, dz) < 1.8;
}
function edTap(x, z) {
  const sx = Math.round(x),
    sz = Math.round(z);
  let bi = -1,
    bd = 1e9;
  MAP.forEach((o, i) => {
    const d = Math.hypot(o.x - x, o.z - z);
    if (d < bd && hitP(o, x, z)) {
      bd = d;
      bi = i;
    }
  });
  if (tool === 'X') {
    if (bi < 0) return say('Nothing to erase there');
    const o = MAP.splice(bi, 1)[0];
    rebuild();
    ring(o.x, 0, o.z, 1.6, 0xffffff);
    return AU.sfx('click');
  }
  if (bi >= 0) {
    const o = MAP[bi];
    if (o.t !== tool || (o.t !== 'M' && o.t !== 'P')) return say('Spot taken. Erase it first');
    o.r = ((o.r || 0) + 45) % 360;
    rebuild();
    return AU.sfx('click');
  }
  if (MAP.length >= 80) return say('80 pieces max, bro');
  if (Math.hypot(sx, sz) > AR - 2.5) return say('Keep it inside the fence');
  if (SOB.some((o) => Math.hypot(o.x - sx, o.z - sz) < 2))
    return say('A lamp post is chilling there');
  MAP.push({ t: tool, x: sx, z: sz, r: 0 });
  rebuild();
  ring(sx, 0, sz, 1.6, 0xffffff);
  AU.sfx('click');
}
R.domElement.addEventListener('click', (e) => {
  if (GS !== 'edit') return;
  AU.init();
  const r = R.domElement.getBoundingClientRect();
  if (!r.width || !r.height) return;
  edTap(
    (((e.clientX - r.left) / r.width) * 2 - 1) * EC.right,
    (((e.clientY - r.top) / r.height) * 2 - 1) * EC.top,
  );
});
function enc() {
  return 'PK3:' + MAP.map((o) => o.t + o.x + ',' + o.z + (o.r ? ',' + o.r : '')).join(';');
}
function dec(s) {
  s = String(s || '').trim();
  if (!/^PK3:/i.test(s)) throw 0;
  const o = [];
  for (const p of s.slice(4).split(';')) {
    const q = p.trim();
    if (!q) continue;
    const m = q.match(/^([TRCYBMPG])(-?\d{1,3}),(-?\d{1,3})(?:,(\d{1,3}))?$/i);
    if (!m) throw 0;
    const x = +m[2],
      z = +m[3];
    if (Math.hypot(x, z) > AR - 1) continue;
    o.push({ t: m[1].toUpperCase(), x, z, r: m[4] ? +m[4] % 360 : 0 });
    if (o.length >= 80) break;
  }
  return o;
}
const inMatch = () =>
  GS === 'play' || GS === 'pause' || ((GS === 'set' || GS === 'layout') && PREV === 'pause');
$('cget').onclick = () => {
  AU.sfx('click');
  codeIn.value = enc();
  cmsg.textContent = MAP.length + ' pieces packed. Copy the code and flex it';
  try {
    if (!mob) codeIn.select();
    navigator.clipboard.writeText(codeIn.value).then(
      () => {
        cmsg.textContent = 'Copied! Share it with the squad';
      },
      () => {},
    );
  } catch (_) {}
};
$('cset').onclick = () => {
  AU.sfx('click');
  if (inMatch()) {
    cmsg.textContent = 'Finish or quit the match first, bro';
    return;
  }
  try {
    const m = dec(codeIn.value);
    MAP = m;
    rebuild();
    if (GS !== 'edit') park();
    cmsg.textContent =
      'Map loaded: ' +
      m.length +
      ' pieces' +
      (m.some((o) => o.t === 'G') ? '' : '. Add a gem before you play');
  } catch (_) {
    cmsg.textContent = 'That code looks broken, bro';
  }
};
