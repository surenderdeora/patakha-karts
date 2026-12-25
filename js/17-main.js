// main.js: Keyboard, focus and audio unlock, camera, sun, HUD tick, step(), the main loop, name tags and boot().
// Classic script (not a module). All files in js/ share one global scope and load in number order.

W.addEventListener('keydown', (e) => {
  const t = e.target;
  if (!t || !t.getAttribute) return;
  const r = t.getAttribute('role');
  if (r === 'slider' && /^Arrow/.test(e.key)) {
    e.preventDefault();
    e.stopPropagation();
    slPut(
      t,
      +t.getAttribute('aria-valuenow') +
        +t.dataset.st * (e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1),
    );
  } else if (
    (r === 'button' || r === 'switch') &&
    !t.classList.contains('cb') &&
    (e.key === 'Enter' || e.key === ' ')
  ) {
    e.preventDefault();
    e.stopPropagation();
    t.click();
  }
});
addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  const k = (e.key || '').toLowerCase();
  if ((k === 'escape' || k === 'p') && (GS === 'play' || GS === 'pause')) {
    e.preventDefault();
    GS === 'play' ? pause() : resume();
    return;
  }
  if (GS !== 'play') return;
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  if (!KB.has(k)) {
    if (k === ' ') fire(K[0]);
    else if (k === 'shift' || k === 'e') nit(K[0]);
  }
  KB.add(k);
  AU.init();
});
addEventListener('keyup', (e) => KB.delete((e.key || '').toLowerCase()));
addEventListener('blur', () => KB.clear());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    saveNow();
  }
});
qb.onclick = () => {
  AU.sfx('click');
  pause();
};
['pointerdown', 'touchend', 'click'].forEach((t) =>
  W.addEventListener(t, () => AU.init(), { capture: true, passive: true }),
);
const cp = new THREE.Vector3(),
  cl3 = new THREE.Vector3();
const fvA = (f) =>
  C.aspect < 0.7 ? (2 * Math.atan((Math.tan((f * D) / 2) * 0.7) / C.aspect)) / D : f;
function cam(dt) {
  const k = K[0];
  if (GS === 'menu' || ((GS === 'set' || GS === 'layout') && PREV === 'menu')) {
    const a = TT * 0.06;
    C.position.set(Math.sin(a) * 56, 24, Math.cos(a) * 56);
    C.lookAt(0, 0, 0);
    const f0 = fvA(50);
    if (Math.abs(C.fov - f0) > 0.05) {
      C.fov = f0;
      C.updateProjectionMatrix();
    }
    return;
  }
  cy += ang(k.h - cy) * Math.min(1, dt * 4);
  const d = 8.6 * SET.cam * (1 + k.boost * 0.28);
  cp.set(
    k.x - Math.sin(cy) * d,
    k.y * 0.7 + 4.3 * SET.cam * (1 + k.boost * 0.08),
    k.z - Math.cos(cy) * d,
  );
  if (C.position.distanceTo(cp) > 25) C.position.copy(cp);
  else C.position.lerp(cp, Math.min(1, dt * 6));
  cl3.set(k.x + Math.sin(cy) * 3, k.y + 1.1, k.z + Math.cos(cy) * 3);
  C.lookAt(cl3);
  if (shake > 0 && SET.shake) {
    C.position.x += rn(shake);
    C.position.y += rn(shake * 0.6);
    C.position.z += rn(shake);
  }
  const f = fvA(62 + k.boost * 9);
  if (Math.abs(C.fov - f) > 0.05) {
    C.fov = f;
    C.updateProjectionMatrix();
  }
}
function sunAt(x, z, b) {
  if (sbm !== b) {
    sbm = b;
    sb(b ? 47 : SET.gfx === 2 ? 30 : 24);
  }
  sun.target.position.set(x, 0, z);
  sun.position.set(x + 30, 40, z + 24);
}
function hudTick() {
  const k = K[0],
    s = Math.max(0, Math.ceil(T));
  tmEl.textContent = ((s / 60) | 0) + ':' + String(s % 60).padStart(2, '0');
  tmEl.classList.toggle('low', GS === 'play' && T > 0 && T <= 10);
  const f = cl(k.hp / 100, 0, 1);
  hpEl.style.width = (f * 100).toFixed(1) + '%';
  hpEl.style.background = f > 0.55 ? '#5ad27a' : f > 0.28 ? '#ffc23d' : '#ff5a4a';
  const r = AK.slice().sort((a, b) => b.score - a.score),
    mi = r.indexOf(k);
  const L = mi > 3 ? r.slice(0, 3).concat(k) : r.slice(0, 4),
    key = L.map((v) => v.id + ':' + v.score).join() + '|' + mi;
  if (key !== lbKey) {
    lbKey = key;
    lb.innerHTML = L.map(
      (v) =>
        '<div' +
        (v === k ? ' class="me"' : '') +
        '><b>' +
        (r.indexOf(v) + 1) +
        '</b><i style="background:' +
        hex(COL[v.id]) +
        '"></i><span>' +
        v.name +
        '</span>' +
        v.score +
        '</div>',
    ).join('');
  }
  nbar();
  if (GS === 'play' && k.dead > 0 && CD <= 0 && FIN <= 0)
    bigT('Respawning in ' + Math.ceil(k.dead), 0.3, 1);
}
function step(dt) {
  T -= dt;
  if (T <= 0) {
    T = 0;
    FIN = 1.6;
    clearIn();
    bigT("Time's up!", 1.6);
    AU.sfx('whoosh');
    hudTick();
    return;
  }
  if (!tenS && T <= 10) {
    tenS = 1;
    say('10 seconds left, go go go!', 'bad');
  }
  const p = K[0];
  if (alive(p)) {
    const [th, sv] = pin();
    drive(p, dt, th, sv, SET.sens);
  }
  for (const k of AK)
    if (k.bot && alive(k)) {
      const [th, sv] = brain(k, dt);
      drive(k, dt, th, sv);
    }
  kk();
  for (const k of AK) tick(k, dt);
  updP(dt);
  updB(dt);
  pick(dt);
  pads();
}
function loop(now) {
  requestAnimationFrame(loop);
  const dt = cl(last ? (now - last) / 1000 : 0.016, 0.001, 0.05);
  last = now;
  TT += dt;
  fpsN++;
  fpsT += dt;
  if (fpsT >= 0.5) {
    if (SET.fps) fpsEl.textContent = Math.round(fpsN / fpsT) + ' fps';
    fpsN = fpsT = 0;
  }
  const fz = GS === 'pause' || ((GS === 'set' || GS === 'layout') && PREV === 'pause');
  if (GS === 'play') {
    if (CD > 0) {
      CD -= dt;
      const n = Math.max(0, Math.ceil(CD - 0.4));
      if (n !== cdN) {
        cdN = n;
        if (n > 0) {
          bigT(String(n), 1.2);
          AU.tone(620, 'square', 0.1, 0.12);
        } else {
          bigT('GO!', 0.9);
          AU.tone(990, 'square', 0.22, 0.16);
          say('Grab gems, smoke everyone');
        }
      }
    } else if (FIN > 0) {
      FIN -= dt;
      if (FIN <= 0) end();
    } else {
      step(dt);
      lagN++;
      lagT += dt;
      if (lagT >= 5) {
        if (!lagTip && SET.gfx > 0 && lagN / lagT < 26) {
          lagTip = 1;
          note('Feeling laggy? Try Settings, Graphics, Potato');
        }
        lagN = lagT = 0;
      }
    }
  }
  if (SET.gfx > 0) waves(TT);
  CLD.rotation.y += dt * 0.005;
  if (ft > 0) {
    ft -= dt;
    if (ft <= 0) feed.textContent = '';
  }
  if (bgT > 0) {
    bgT -= dt;
    if (bgT <= 0) big.textContent = '';
  }
  if (vigA > 0) {
    vigA = Math.max(0, vigA - dt * 1.8);
    vig.style.opacity = vigA.toFixed(3);
  }
  nmsg -= dt;
  shake = Math.max(0, shake - dt * 1.5);
  for (const o of OB)
    if (o.b) {
      if (o.t > 0) {
        o.t -= dt;
        const s = 1 + Math.sin(o.t * 30) * o.t;
        o.cap.scale.set(s, 1 / s, s);
      } else o.cap.scale.set(1, 1, 1);
    }
  for (const g of PK)
    if (g.m.visible) {
      g.m.rotation.y += dt * 1.8;
      g.m.position.y = 1.4 + Math.sin(TT * 2.6 + g.x) * 0.22;
    }
  if (!fz) {
    upd(FX, dt);
    upd(SMK, dt);
    for (const r of RINGS) {
      if (r.t > 0) {
        r.t -= dt;
        const q = 1 - Math.max(0, r.t) / 0.5;
        r.m.scale.setScalar(0.4 + r.s * q);
        r.m.material.opacity = 0.85 * (1 - q);
      } else r.m.material.opacity = 0;
    }
    for (let i = ZP.length - 1; i >= 0; i--) {
      const z = ZP[i];
      z.t -= dt;
      z.l.material.opacity = Math.max(0, z.t / 0.32);
      if (z.t <= 0) {
        S.remove(z.l);
        z.l.geometry.dispose();
        z.l.material.dispose();
        ZP.splice(i, 1);
      }
    }
    fl.intensity = Math.max(0, fl.intensity - dt * 12);
  }
  const k0 = K[0];
  if (GS !== 'edit') for (const k of AK) pose(k, GS === 'play' ? dt : 0);
  if (GS === 'menu' || GS === 'edit' || ((GS === 'set' || GS === 'layout') && PREV === 'menu'))
    sunAt(0, 0, 1);
  else sunAt(k0.x, k0.z, 0);
  cam(dt);
  AU.eng(
    k0.vx * Math.sin(k0.h) + k0.vz * Math.cos(k0.h),
    GS === 'play' && CD <= 0 && FIN <= 0 && alive(k0),
  );
  ht -= dt;
  if (ht <= 0 && (GS === 'play' || GS === 'over')) {
    ht = 0.1;
    hudTick();
  }
  R.render(S, GS === 'edit' ? EC : C);
}
function tags() {
  const rr = (x, a, b, w, h, r) => {
    x.beginPath();
    x.moveTo(a + r, b);
    x.arcTo(a + w, b, a + w, b + h, r);
    x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r);
    x.arcTo(a, b, a + w, b, r);
    x.closePath();
  };
  K.forEach((k) => {
    if (!k.bot) return;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const x = c.getContext('2d');
    x.font = '500 30px sans-serif';
    const w = Math.min(236, x.measureText(k.name).width + 50),
      a = 128 - w / 2;
    x.fillStyle = 'rgba(18,12,26,.66)';
    rr(x, a, 8, w, 48, 24);
    x.fill();
    x.fillStyle = hex(COL[k.id]);
    x.beginPath();
    x.arc(a + 24, 32, 9, 0, 7);
    x.fill();
    x.fillStyle = '#fff';
    x.textBaseline = 'middle';
    x.fillText(k.name, a + 40, 33);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    const sp2 = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }),
    );
    sp2.scale.set(2.4, 0.6, 1);
    sp2.position.y = 0.48;
    k.hb.add(sp2);
  });
}
K.forEach((k, i) => {
  k.id = i;
  k.m.rotation.order = 'YXZ';
  Object.assign(k, { rp: 0, dr: 0, sk: 1, spT: 0 });
  k.ai.hold = 0;
  k.ai.rs = 1;
});
tags();
function boot(d) {
  if (BOOT) return;
  BOOT = 1;
  d = d && typeof d === 'object' ? d : {};
  setFrom(d.set);
  layFrom(d.lay);
  if (typeof d.code === 'string') codeIn.value = d.code.slice(0, 4000);
  let m = null;
  for (const c of [d.map, SAV.map])
    if (m === null && typeof c === 'string')
      try {
        m = dec(c);
      } catch (e) {}
  MAP = m || defMap();
  rebuild();
  {
    const envI = (m) => {
      if (m && m.isMeshStandardMaterial) m.envMapIntensity = 0.55;
    };
    Object.values(mc).forEach(envI);
    [ldM, chM, fM, shM, gM].forEach(envI);
    S.traverse((o) => {
      if (o.material) [].concat(o.material).forEach(envI);
    });
  }
  gfxApply();
  popApply();
  fpsEl.style.display = SET.fps ? '' : 'none';
  park();
  setOv();
  ui();
  mkCtl();
  requestAnimationFrame(loop);
}
{
  const H = window.claude && window.claude.hot;
  if (H && H.snapshot)
    try {
      H.snapshot(() => ({ set: SET, lay: LAY, map: enc(), code: codeIn.value }));
    } catch (e) {}
  if (H && H.ready) H.ready(boot);
  else boot((H && H.data) || {});
}
