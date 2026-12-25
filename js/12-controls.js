// controls.js: Input state, touch controls (buttons/joystick), default layouts, saving to localStorage, control buttons and the nitro ring.
// Classic script (not a module). All files in js/ share one global scope and load in number order.

const IN = { l: 0, r: 0, g: 0, b: 0 },
  JS = { on: 0, x: 0, y: 0, id: -1 },
  KB = new Set();
function pin() {
  const kb = (c) => KB.has(c),
    kl = kb('arrowleft') || kb('a'),
    kr = kb('arrowright') || kb('d'),
    ku = kb('arrowup') || kb('w'),
    kd = kb('arrowdown') || kb('s'),
    c = SET.ctrl;
  let sv = 0,
    th = c === 'btn' ? 0 : 1;
  if (c === 'joy') {
    const a = Math.abs(JS.x),
      z = 0.12;
    sv = a < z ? 0 : Math.sign(JS.x) * Math.pow((a - z) / (1 - z), 1.5);
    if (JS.y > 0.45) th = -1;
  } else {
    sv = IN.r - IN.l;
    if (c === 'btn') th = IN.g ? 1 : IN.b ? -1 : 0;
    else if (IN.b) th = -1;
  }
  if (kl || kr) sv = (kr ? 1 : 0) - (kl ? 1 : 0);
  if (ku) th = 1;
  else if (kd) th = -1;
  return [th, sv];
}
const ctl = $('ctl'),
  tz = $('tz'),
  cmsg = $('cmsg'),
  codeIn = $('code');
let BTN = {},
  LS = 'auto',
  SEL = null,
  DRG = null,
  SLD = null,
  TAB = 'Sound',
  sbm = -1,
  cy = 0,
  last = 0,
  fpsN = 0,
  fpsT = 0;
function clearIn() {
  IN.l = IN.r = IN.g = IN.b = 0;
  JS.on = 0;
  JS.x = JS.y = 0;
  KB.clear();
  for (const b of ctl.children) {
    b.classList.remove('dn');
    b.style.filter = '';
    if (b.dataset.id === 'J' && b.firstChild) b.firstChild.style.transform = '';
  }
}
const DEFL = {
  auto: {
    L: [0.13, 0.84, 76],
    R: [0.35, 0.84, 76],
    Br: [0.62, 0.9, 58],
    F: [0.86, 0.81, 86],
    N: [0.86, 0.6, 64],
  },
  btn: {
    L: [0.13, 0.84, 72],
    R: [0.34, 0.84, 72],
    Br: [0.65, 0.9, 58],
    G: [0.86, 0.84, 82],
    F: [0.86, 0.63, 68],
    N: [0.65, 0.71, 56],
  },
  joy: { J: [0.22, 0.8, 128], F: [0.86, 0.81, 86], N: [0.86, 0.6, 64] },
};
const defLay = (s) => {
    const o = {};
    for (const id in DEFL[s]) {
      const [x, y, z] = DEFL[s][id];
      o[id] = { x, y, s: z, o: 1 };
    }
    return o;
  },
  LAY = { auto: defLay('auto'), btn: defLay('btn'), joy: defLay('joy') };
function layFrom(o) {
  if (!o || typeof o !== 'object') return;
  const n = (v, a, b) => typeof v === 'number' && isFinite(v) && v >= a && v <= b;
  for (const s in LAY) {
    const q = o[s];
    if (!q || typeof q !== 'object') continue;
    for (const id in LAY[s]) {
      const c = q[id];
      if (
        c &&
        typeof c === 'object' &&
        n(c.x, 0, 1) &&
        n(c.y, 0, 1) &&
        n(c.s, 40, 140) &&
        n(c.o, 0.2, 1)
      )
        LAY[s][id] = { x: c.x, y: c.y, s: c.s, o: c.o };
    }
  }
}
layFrom(SAV.lay);
var svT = 0;
function save() {
  clearTimeout(svT);
  svT = setTimeout(saveNow, 300);
}
function saveNow() {
  clearTimeout(svT);
  if (!BOOT) return;
  try {
    localStorage.setItem(SK, JSON.stringify({ set: SET, lay: LAY, map: enc() }));
  } catch (e) {}
}
addEventListener('pagehide', saveNow);
const LBL = {
    L: '<span class="chv l"></span>',
    R: '<span class="chv r"></span>',
    G: '<span class="chv u"></span><small>Gas</small>',
    Br: '<span class="chv d"></span><small>Brake</small>',
    J: '<div class="kn2"></div>',
  },
  NAMES = {
    L: 'Steer left',
    R: 'Steer right',
    G: 'Gas',
    Br: 'Brake',
    F: 'Fire',
    N: 'Nitro',
    J: 'Joystick',
  };
const ICO = {
  Rocket: 'rocket',
  'Triple rocket': 'rocket',
  Gatling: 'target',
  Mine: 'circle-dot',
  'Laddoo bomb': 'bomb',
  Spinner: 'disc',
  Zapper: 'bolt',
  Shockwave: 'ripple',
  Shield: 'shield',
};
function mkCtl(st) {
  st = st || SET.ctrl;
  ctl.innerHTML = '';
  BTN = {};
  const L = LAY[st],
    lay = GS === 'layout';
  for (const id in L) {
    const b = document.createElement('div');
    b.className = 'cb' + (lay ? ' lay' : '') + (lay && SEL === id ? ' sel' : '');
    b.dataset.id = id;
    b.setAttribute('role', 'button');
    b.setAttribute('aria-label', NAMES[id]);
    b.innerHTML = LBL[id] || '';
    ctl.appendChild(b);
    BTN[id] = b;
    styleBtn(id, st);
    bind(b, id);
  }
  uf();
  nbar();
}
const posBtn = (b, x, y, s) => {
  const h = s / 2 + 2,
    f = (v) => 'clamp(' + h + 'px,' + (v * 100).toFixed(2) + '%,calc(100% - ' + h + 'px))';
  b.style.left = f(x);
  b.style.top = f(y);
};
function styleBtn(id, st) {
  const b = BTN[id],
    c = LAY[st][id];
  if (!b || !c) return;
  const x = SET.lefty ? 1 - c.x : c.x;
  posBtn(b, x, c.y, c.s);
  Object.assign(b.style, {
    width: c.s + 'px',
    height: c.s + 'px',
    opacity: c.o,
    fontSize: Math.round(c.s * 0.34) + 'px',
  });
}
function bind(b, id) {
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    AU.init();
    if (GS === 'layout') {
      SEL = id;
      for (const c of ctl.children) c.classList.toggle('sel', c.dataset.id === id);
      mkLay();
      DRG = { pid: e.pointerId, r: W.getBoundingClientRect() };
      try {
        b.setPointerCapture(e.pointerId);
      } catch (_) {}
      return;
    }
    if (GS !== 'play') return;
    try {
      b.setPointerCapture(e.pointerId);
    } catch (_) {}
    b.classList.add('dn');
    if (id === 'F' || id === 'N') b.style.filter = 'brightness(1.25)';
    if (id === 'J') {
      JS.on = 1;
      JS.id = e.pointerId;
      jmove(b, e);
    } else press(id, 1);
  });
  b.addEventListener('pointermove', (e) => {
    if (GS === 'layout') {
      if (DRG && DRG.pid === e.pointerId) {
        const r = DRG.r,
          x = cl((e.clientX - r.left) / r.width, 0.03, 0.97),
          y = cl((e.clientY - r.top) / r.height, 0.03, 0.97),
          c = LAY[LS][id];
        c.x = SET.lefty ? 1 - x : x;
        c.y = y;
        posBtn(b, x, y, c.s);
        save();
      }
    } else if (id === 'J' && JS.on && JS.id === e.pointerId) jmove(b, e);
  });
  const up = (e) => {
    if (DRG && DRG.pid === e.pointerId) DRG = null;
    if (!b.classList.contains('dn')) return;
    b.classList.remove('dn');
    b.style.filter = '';
    if (id === 'J') {
      JS.on = 0;
      JS.x = JS.y = 0;
      b.firstChild.style.transform = '';
    } else press(id, 0);
  };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => b.addEventListener(t, up));
}
function jmove(b, e) {
  const r = b.getBoundingClientRect(),
    h = r.width / 2 || 1;
  let x = (e.clientX - r.left - h) / h,
    y = (e.clientY - r.top - h) / h;
  const m = Math.hypot(x, y);
  if (m > 1) {
    x /= m;
    y /= m;
  }
  JS.x = x;
  JS.y = y;
  b.firstChild.style.transform =
    'translate(' + (x * 70).toFixed(1) + '%,' + (y * 70).toFixed(1) + '%)';
}
function press(id, v) {
  if (id === 'L') IN.l = v;
  else if (id === 'R') IN.r = v;
  else if (id === 'G') IN.g = v;
  else if (id === 'Br') IN.b = v;
  else if (v && id === 'F') {
    if (K[0].dead > 0) return;
    if (!K[0].wp && nmsg <= 0) {
      say('Empty hands, grab a gem');
      nmsg = 1.3;
    }
    fire(K[0]);
  } else if (v && id === 'N') nit(K[0]);
}
function uf() {
  const b = BTN.F;
  if (!b) return;
  const w = K[0].wp;
  b.classList.toggle('arm', !!w);
  b.setAttribute('aria-label', w ? 'Fire ' + w : 'Fire');
  b.innerHTML = w
    ? '<i class="ti ti-' +
      ICO[w] +
      '" style="font-size:1.15em" aria-hidden="true"></i><small style="padding:0 6px;text-align:center;line-height:1.05">' +
      w +
      '</small>'
    : '<span class="xh"></span><small>Fire</small>';
}
function nbar() {
  const b = BTN.N;
  if (!b) return;
  const k = K[0],
    n = Math.floor(k.nitro),
    on = k.nit > 0,
    rdy = n >= 100 && !on,
    t = on ? 'Go' : rdy ? 'Nitro' : n + '%';
  b.style.backgroundImage = on
    ? 'none'
    : 'radial-gradient(closest-side,rgba(18,12,26,.62) 76%,rgba(0,0,0,0) 78%),conic-gradient(#3cc8ff ' +
      n +
      '%,rgba(255,255,255,.22) 0)';
  b.style.backgroundColor = on ? '#3cc8ff' : '';
  b.classList.toggle('rdy', rdy);
  if (b._t !== t) {
    b._t = t;
    b.innerHTML =
      '<i class="ti ti-flame" style="font-size:.95em" aria-hidden="true"></i><small>' +
      t +
      '</small>';
  }
}
