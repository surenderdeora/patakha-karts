// match.js: Match flow: park(), start(), end(), pause(), resume(), quit() and ui().
// Classic script (not a module). All files in js/ share one global scope and load in number order.

function clearFx() {
  P.splice(0).forEach((p) => S.remove(p.m));
  B.splice(0).forEach((b) => S.remove(b.m));
  ZP.splice(0).forEach((z) => S.remove(z.l));
  K.forEach((k) => {
    if (k.ch) {
      k.ch.forEach((m) => S.remove(m));
      k.ch = null;
    }
    k.chk = 0;
    k.gun = 0;
  });
}
function park() {
  AK = K.slice(0, SET.bots + 1);
  K.forEach((k, i) => {
    k.on = i < AK.length ? 1 : 0;
    k.m.visible = !!k.on;
    k.hb.visible = false;
    k.vx = k.vz = 0;
  });
  AK.forEach((k) => {
    spawn(k);
    k.inv = 0;
  });
}
function start() {
  if (!MAP.some((o) => o.t === 'G')) {
    const t = 'Drop at least one gem first, bro';
    say(t);
    cmsg.textContent = t;
    return;
  }
  AU.init();
  clearFx();
  clearIn();
  PK.forEach((g) => {
    g.t = 0;
    g.m.visible = true;
  });
  park();
  K.forEach((k) => {
    Object.assign(k, {
      score: 0,
      wp: null,
      nitro: 0,
      nit: 0,
      boost: 0,
      gun: 0,
      gt: 0,
      chk: 0,
      shield: 0,
      pc: 0,
      ht: 9,
      dr: 0,
      st: 0,
      yr: 0,
      sq: 0,
      af: 0,
      rp: 0,
      inv: 1.5,
      sk: DIF[SET.diff].sp * (0.97 + Math.random() * 0.03),
    });
    k.ai = { t: 1 + Math.random(), stuck: 0, rev: 0, hold: 0, rs: 1 };
  });
  T = SET.time;
  GS = 'play';
  CD = 3.4;
  cdN = 9;
  FIN = 0;
  tenS = 0;
  lagN = lagT = 0;
  vigA = 0;
  lbKey = '';
  cy = K[0].h;
  C.position.set(K[0].x - Math.sin(cy) * 9, 6, K[0].z - Math.cos(cy) * 9);
  mkCtl();
  cmsg.textContent = '';
  ui();
  hudTick();
}
function end() {
  GS = 'over';
  FIN = 0;
  clearIn();
  const r = AK.slice().sort((a, b) => b.score - a.score),
    me = r.indexOf(K[0]) + 1,
    w = r[0],
    tie = r.length > 1 && r[1].score === w.score;
  RES = {
    head:
      w.score === 0
        ? 'No smokes this round'
        : tie
          ? 'Tie at the top with ' + w.score + '!'
          : w === K[0]
            ? 'GG bro, you took the W!'
            : w.name + ' took the W',
    sub:
      'You: ' +
      K[0].score +
      (K[0].score === 1 ? ' smoke' : ' smokes') +
      ', rank ' +
      me +
      ' of ' +
      r.length,
    rows: r
      .map(
        (k, i) =>
          '<div' +
          (k === K[0] ? ' class="me"' : '') +
          '><b>' +
          (i + 1) +
          '</b><i style="background:' +
          hex(COL[k.id]) +
          '"></i><span>' +
          k.name +
          '</span>' +
          k.score +
          '</div>',
      )
      .join(''),
  };
  setOv();
  ui();
  AU.sfx('pick');
}
function pause() {
  if (GS !== 'play') return;
  GS = 'pause';
  clearIn();
  setOv();
  ui();
}
function resume() {
  if (GS !== 'pause') return;
  GS = 'play';
  cdN = 9;
  clearIn();
  ui();
}
function quit() {
  GS = 'menu';
  FIN = 0;
  CD = 0;
  clearFx();
  clearIn();
  park();
  setOv();
  ui();
}
function ui() {
  const g = GS,
    o = g === 'menu' || g === 'pause' || g === 'over',
    m = g === 'play' || g === 'pause' || g === 'over';
  ov.style.display = o ? 'flex' : 'none';
  sp.style.display = g === 'set' ? 'flex' : 'none';
  etb.style.display = g === 'edit' ? 'flex' : 'none';
  pal.style.display = g === 'edit' ? 'grid' : 'none';
  lt.style.display = g === 'layout' ? 'flex' : 'none';
  qb.style.display = g === 'play' ? 'flex' : 'none';
  ctl.style.display = g === 'play' || g === 'layout' ? '' : 'none';
  tz.style.display = g === 'play' ? '' : 'none';
  hudL.style.display = lb.style.display = m ? '' : 'none';
  GRD.visible = g === 'edit';
  feed.style.top = g === 'edit' ? '62px' : '';
  if (g !== 'play' && g !== 'edit') {
    feed.textContent = '';
    ft = 0;
  }
  if (g !== 'play') {
    big.textContent = '';
    bgT = 0;
    vigA = 0;
    vig.style.opacity = 0;
  }
  if (g === 'play' || g === 'edit')
    try {
      W.focus({ preventScroll: true });
    } catch (_) {}
}
