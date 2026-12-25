// settings.js: Custom sliders, the BGMI-style layout editor, the Settings panel (4 tabs) and apply().
// Classic script (not a module). All files in js/ share one global scope and load in number order.

function slH(id, v, a, b, st, c) {
  const f = ((v - a) / (b - a)) * 100;
  return (
    '<div class="sl' +
    (c || '') +
    '" role="slider" tabindex="0" data-s="' +
    id +
    '" data-a="' +
    a +
    '" data-b="' +
    b +
    '" data-st="' +
    st +
    '" aria-valuemin="' +
    a +
    '" aria-valuemax="' +
    b +
    '" aria-valuenow="' +
    v +
    '"><div class="tr"><div class="fi" style="width:' +
    f +
    '%"></div><div class="kn" style="left:' +
    f +
    '%"></div></div></div>'
  );
}
const fmtV = (id, v) =>
  id === 'bots'
    ? String(Math.round(v))
    : id === 'lsz'
      ? Math.round(v) + 'px'
      : Math.round(v * 100) + '%';
function slPut(s, v) {
  const a = +s.dataset.a,
    b = +s.dataset.b,
    st = +s.dataset.st,
    id = s.dataset.s;
  v = +cl(Math.round(v / st) * st, a, b).toFixed(4);
  const f = ((v - a) / (b - a)) * 100;
  s.querySelector('.fi').style.width = f + '%';
  s.querySelector('.kn').style.left = f + '%';
  s.setAttribute('aria-valuenow', v);
  const o = s.parentNode.querySelector('.val');
  if (o) o.textContent = fmtV(id, v);
  if (id === 'lsz' || id === 'lop') {
    const c = SEL && LAY[LS][SEL];
    if (c) {
      c[id === 'lsz' ? 's' : 'o'] = v;
      styleBtn(SEL, LS);
      save();
    }
  } else if (SET[id] !== v) {
    SET[id] = v;
    apply(id);
  }
}
function slAt(e) {
  const s = SLD.s,
    r = s.querySelector('.tr').getBoundingClientRect();
  slPut(
    s,
    +s.dataset.a + cl((e.clientX - r.left) / (r.width || 1), 0, 1) * (s.dataset.b - s.dataset.a),
  );
}
W.addEventListener('pointerdown', (e) => {
  const s = e.target.closest && e.target.closest('.sl');
  if (!s || s.classList.contains('off')) return;
  e.preventDefault();
  SLD = { s, pid: e.pointerId };
  try {
    s.setPointerCapture(e.pointerId);
  } catch (_) {}
  slAt(e);
});
W.addEventListener('pointermove', (e) => {
  if (SLD && SLD.pid === e.pointerId) slAt(e);
});
['pointerup', 'pointercancel'].forEach((t) =>
  W.addEventListener(t, (e) => {
    if (SLD && SLD.pid === e.pointerId) SLD = null;
  }),
);
function layOpen() {
  PREV = GS;
  GS = 'layout';
  LS = SET.ctrl;
  SEL = null;
  mkCtl(LS);
  mkLay();
  ui();
}
function mkLay() {
  const c = SEL && LAY[LS][SEL],
    off = c ? '' : ' off';
  lt.innerHTML =
    '<div class="tabs">' +
    [
      ['auto', 'Auto drive'],
      ['btn', 'Buttons'],
      ['joy', 'Joystick'],
    ]
      .map(
        ([k, l]) =>
          '<div class="tab' +
          (LS === k ? ' on' : '') +
          '" role="button" tabindex="0" data-m="' +
          k +
          '">' +
          l +
          '</div>',
      )
      .join('') +
    '</div><div class="row"><span class="lab">Size</span>' +
    slH('lsz', c ? c.s : 72, 40, 140, 2, off) +
    '<span class="val">' +
    (c ? c.s + 'px' : '') +
    '</span></div><div class="row"><span class="lab">Opacity</span>' +
    slH('lop', c ? c.o : 1, 0.2, 1, 0.05, off) +
    '<span class="val">' +
    (c ? Math.round(c.o * 100) + '%' : '') +
    '</span></div><div class="hint">' +
    (c
      ? 'Editing ' + NAMES[SEL] + '. Drag it anywhere'
      : 'Tap a button to edit it, drag to move it') +
    '</div><div class="g2"><div class="btn sm" role="button" tabindex="0" data-act="lrs">Reset</div><div class="btn sm pri" role="button" tabindex="0" data-act="ldn">Done</div></div>';
}
lt.addEventListener('click', (e) => {
  const m = e.target.closest('[data-m]'),
    a = e.target.closest('[data-act]');
  if (m) {
    AU.sfx('click');
    LS = m.dataset.m;
    SEL = null;
    mkCtl(LS);
    mkLay();
  } else if (a) {
    AU.sfx('click');
    if (a.dataset.act === 'lrs') {
      LAY[LS] = defLay(LS);
      SEL = null;
      mkCtl(LS);
      mkLay();
      save();
    } else {
      save();
      GS = PREV;
      SEL = null;
      DRG = null;
      mkCtl();
      setOv();
      ui();
    }
  }
});
const sch = (k) => {
  for (const t in SCHEMA) for (const r of SCHEMA[t]) if (r[0] === k) return r;
};
function mkSet() {
  let h =
    '<div class="card"><div style="display:flex;align-items:center;gap:8px"><span style="flex:1;font-size:20px;font-weight:500">Settings</span><div class="btn sm pri" role="button" tabindex="0" data-act="done">Done</div></div><div class="tabs">' +
    Object.keys(SCHEMA)
      .map(
        (t) =>
          '<div class="tab' +
          (t === TAB ? ' on' : '') +
          '" role="button" tabindex="0" data-tab="' +
          t +
          '">' +
          t +
          '</div>',
      )
      .join('') +
    '</div><div>';
  for (const [k, l, ty, a, b, s] of SCHEMA[TAB]) {
    h += '<div class="row"><span class="lab">' + l + '</span>';
    if (ty === 'r')
      h += slH(k, SET[k], a, b, s) + '<span class="val">' + fmtV(k, SET[k]) + '</span>';
    else if (ty === 't')
      h +=
        '<div class="sw' +
        (SET[k] ? ' on' : '') +
        '" role="switch" tabindex="0" aria-checked="' +
        (SET[k] ? 'true' : 'false') +
        '" aria-label="' +
        l +
        '" data-k="' +
        k +
        '" data-t="1"></div>';
    else
      h +=
        '<div class="segs">' +
        a
          .map(
            (x, i) =>
              '<div class="seg' +
              (SET[k] === b[i] ? ' on' : '') +
              '" role="button" tabindex="0" data-k="' +
              k +
              '" data-i="' +
              i +
              '">' +
              x +
              '</div>',
          )
          .join('') +
        '</div>';
    h += '</div>';
  }
  const tip = {
    Game: 'Bot squad and match length kick in next match',
    Controls: 'Keyboard works too: WASD or arrows, Space fire, Shift or E nitro, P pause',
  }[TAB];
  if (tip) h += '<div class="hint" style="margin-top:6px">' + tip + '</div>';
  sp.innerHTML = h + '</div></div>';
}
sp.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act],[data-tab],[data-k]');
  if (!t) return;
  AU.init();
  AU.sfx('click');
  if (t.dataset.act === 'done') {
    GS = PREV;
    if (GS === 'menu') park();
    setOv();
    ui();
    return;
  }
  if (t.dataset.tab) {
    TAB = t.dataset.tab;
    mkSet();
    return;
  }
  const k = t.dataset.k;
  if (t.dataset.t) SET[k] = SET[k] ? 0 : 1;
  else if (t.dataset.i !== undefined) SET[k] = sch(k)[4][+t.dataset.i];
  else return;
  apply(k);
  mkSet();
});
function apply(k) {
  save();
  if (k === 'music' || k === 'sfx' || k === 'mute') AU.vol();
  else if (k === 'gfx') gfxApply();
  else if (k === 'pop') popApply();
  else if (k === 'fps') {
    fpsEl.style.display = SET.fps ? '' : 'none';
    fpsEl.textContent = '';
  } else if (k === 'ctrl' || k === 'lefty') mkCtl();
  else if (k === 'diff')
    K.forEach((q) => (q.sk = DIF[SET.diff].sp * (0.97 + Math.random() * 0.03)));
}
function gfxApply() {
  const g = SET.gfx,
    dpr = window.devicePixelRatio || 1;
  PRW = g === 0 ? 0.75 : g === 1 ? Math.min(dpr, 1.5) : Math.min(dpr, 2);
  sun.castShadow = g > 0;
  const ms = g === 2 ? 2048 : 1024;
  if (sun.shadow.mapSize.x !== ms) {
    sun.shadow.mapSize.set(ms, ms);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
  }
  grass.visible = flow.visible = g > 0;
  sbm = -1;
  rs();
}
function popApply() {
  const s = 0.55 + SET.pop * 0.65;
  R.domElement.style.filter = Math.abs(s - 1) < 0.03 ? '' : 'saturate(' + s.toFixed(2) + ')';
}
