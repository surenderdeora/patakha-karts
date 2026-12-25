// combat.js: HUD element refs, core game state, difficulty, fire/nitro, damage and kill feedback, weapon effects, projectiles, gem pickups and boost pads.
// Classic script (not a module). All files in js/ share one global scope and load in number order.

const hudL = $('hudL'),
  tmEl = $('tm'),
  hpEl = $('hpf'),
  lb = $('lb'),
  feed = $('feed'),
  big = $('big'),
  hitEl = $('hit'),
  vig = $('vig'),
  ov = $('ov'),
  pal = $('pal'),
  etb = $('etb'),
  qb = $('qb'),
  lt = $('lt'),
  sp = $('sp'),
  fpsEl = $('fps');
let GS = 'menu',
  PREV = 'menu',
  T = 120,
  ht = 0,
  ft = 0,
  tool = 'T',
  TT = 0,
  nmsg = 0;
const DIF = [
  { sp: 0.88, tol: 0.2, rt: 1.6 },
  { sp: 0.95, tol: 0.32, rt: 1 },
  { sp: 1, tol: 0.45, rt: 0.5 },
];
function say(t, c) {
  feed.textContent = t;
  feed.className = c || '';
  ft = 2.4;
}
function fire(k) {
  if (!k.wp || k.dead > 0) return;
  const w = k.wp;
  k.wp = null;
  if (WPN[w].use(k) === false) {
    k.wp = w;
    if (k === K[0]) say('Nobody close enough to zap, bro');
  }
  if (k === K[0]) uf();
}
function nit(k) {
  if (k.dead > 0) return;
  if (k.nitro < 100 || k.nit > 0) {
    if (k === K[0] && nmsg <= 0) {
      say(k.nit > 0 ? 'Already flying, bro' : 'Nitro still charging, chill');
      nmsg = 1.3;
    }
    return;
  }
  k.nitro = 0;
  k.nit = 2.2;
  sfxAt('nitro', k.x, k.z);
  if (k === K[0]) {
    say('Nitro! Hold on tight', 'good');
    nbar();
  }
}
const TOP = 15,
  ACC = 18,
  BRK = 30,
  REV = 6,
  GRIP = 7.5,
  TURN = 2.3,
  GRAV = 22,
  AIMERR = [0.32, 0.16, 0.05];
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  alive = (k) => !!k.on && k.dead <= 0,
  hex = (c) => '#' + c.toString(16).padStart(6, '0');
let CD = 0,
  FIN = 0,
  cdN = 0,
  bgT = 0,
  vigA = 0,
  tenS = 0,
  lagT = 0,
  lagN = 0,
  lagTip = 0,
  HELPON = 0,
  RES = null,
  lbKey = '';
function note(t) {
  if (ft < 0.3) say(t);
}
function bigT(t, d, sm) {
  big.textContent = t;
  big.className = sm ? 'sm' : '';
  bgT = d || 0;
}
function hitFx() {
  hitEl.classList.remove('on');
  void hitEl.offsetWidth;
  hitEl.classList.add('on');
  AU.tone(1500, 'triangle', 0.05, 0.08);
}
function hurt(v, d, s) {
  if (!alive(v) || v.inv > 0) return;
  if (v.shield > 0) {
    ring(v.x, v.y, v.z, 2.6, 0x9fe8ff);
    if (v === K[0]) note('Shield ate that');
    return;
  }
  v.hp -= d;
  v.ht = 0;
  if (v === K[0]) {
    vigA = Math.min(1, vigA + 0.35 + d / 250);
    if (SET.shake) shake = Math.max(shake, 0.22);
  } else if (s === K[0]) hitFx();
  if (v.hp <= 0) die(v, s);
}
function die(v, s) {
  const me = K[0],
    by = s && s !== v ? s : null;
  v.hp = 0;
  v.dead = 2.6;
  v.wp = null;
  v.gun = v.nit = v.chk = v.shield = 0;
  if (v.ch) {
    v.ch.forEach((m) => S.remove(m));
    v.ch = null;
  }
  blast(v.x, v.y + 0.8, v.z, 1);
  v.m.visible = v.hb.visible = false;
  if (by) by.score++;
  if (by === me) {
    say('You smoked ' + v.name + '!', 'good');
    AU.sfx('pick');
  } else if (v === me) {
    say((by ? by.name + ' smoked you' : 'You blew up') + '. Payback time', 'bad');
    uf();
  } else note(by ? by.name + ' smoked ' + v.name : v.name + ' blew up lol');
}
function boom(x, y, z, r, dmg, o, big, dv, spl) {
  blast(x, y, z, big);
  for (const v of AK) {
    if (v === o || !alive(v)) continue;
    const dx = v.x - x,
      dz = v.z - z,
      d = Math.hypot(dx, dz);
    if (d > r && v !== dv) continue;
    const f = Math.max(0, 1 - d / r),
      n = 1 / Math.max(d, 0.3);
    v.vx += dx * n * (4 + 9 * f);
    v.vz += dz * n * (4 + 9 * f);
    v.vy = Math.max(v.vy, 3 + 5 * f);
    v.gr = 0;
    hurt(v, v === dv ? dmg : Math.round(spl * (0.3 + 0.7 * f)), o);
  }
}
const ZP = [],
  zM = new THREE.LineBasicMaterial({
    color: 0xb8f6ff,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
function bolt(a, b) {
  for (let q = 0; q < 2; q++) {
    const pts = [];
    for (let i = 0; i <= 9; i++) {
      const f = i / 9,
        j = i % 9 ? 1 : 0;
      pts.push(
        new THREE.Vector3(
          a.x + (b.x - a.x) * f + rn(1.3) * j,
          a.y + 1 + (b.y - a.y) * f + rn(1.2) * j,
          a.z + (b.z - a.z) * f + rn(1.3) * j,
        ),
      );
    }
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), zM.clone());
    l.frustumCulled = false;
    S.add(l);
    ZP.push({ l, t: 0.32 });
  }
  for (let i = 0; i < 8; i++) {
    const f = Math.random();
    emit(
      FX,
      a.x + (b.x - a.x) * f,
      a.y + 1 + (b.y - a.y) * f,
      a.z + (b.z - a.z) * f,
      rn(2),
      rn(2),
      rn(2),
      1.7,
      0.3,
      0.25,
      0x9fefff,
      1,
      0,
    );
  }
}
function bijli(k) {
  const near = (p, ex, r) => {
      let b = null,
        bd = r;
      for (const v of AK) {
        if (ex.includes(v) || !alive(v)) continue;
        const d = Math.hypot(v.x - p.x, v.z - p.z);
        if (d < bd) {
          bd = d;
          b = v;
        }
      }
      return b;
    },
    a = near(k, [k], 28);
  if (!a) return false;
  const b = near(a, [k, a], 13);
  sfxAt('zap', k.x, k.z);
  bolt(k, a);
  fl.color.set(0x8fe8ff);
  fl.position.set(a.x, a.y + 2, a.z);
  fl.intensity = 3;
  hurt(a, 70, k);
  if (b) {
    bolt(a, b);
    hurt(b, 40, k);
  }
}
function toofan(k) {
  ring(k.x, k.y, k.z, 10, 0xcff2ff);
  ring(k.x, k.y, k.z, 6, 0xffffff);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2,
      s = Math.sin(a),
      c = Math.cos(a);
    emit(
      SMK,
      k.x + s * 1.6,
      k.y + 0.4,
      k.z + c * 1.6,
      s * 13,
      0.8,
      c * 13,
      1.4,
      3.4,
      0.7,
      0xf3e7d6,
      0.6,
      0,
    );
  }
  if (k === K[0] && SET.shake) shake = Math.max(shake, 0.3);
  for (const v of AK) {
    if (v === k || !alive(v)) continue;
    const dx = v.x - k.x,
      dz = v.z - k.z,
      d = Math.hypot(dx, dz);
    if (d > 10) continue;
    const f = 1 - d / 10,
      n = 1 / Math.max(d, 0.3);
    v.vx += dx * n * (9 + 16 * f);
    v.vz += dz * n * (9 + 16 * f);
    v.vy = 3 + 5 * f;
    v.gr = 0;
    hurt(v, 35, k);
  }
}
function aimAt(k, c, r) {
  let b = null,
    bd = r;
  for (const v of AK) {
    if (v === k || !alive(v)) continue;
    const dx = v.x - k.x,
      dz = v.z - k.z,
      d = Math.hypot(dx, dz);
    if (d < bd && Math.abs(ang(Math.atan2(dx, dz) - k.h)) < c) {
      bd = d;
      b = v;
    }
  }
  return b;
}
function shoot(k) {
  const t = aimAt(k, 0.4, 30);
  let h = t ? Math.atan2(t.x - k.x, t.z - k.z) : k.h;
  h += rn(0.1) + (k.bot ? rn(AIMERR[SET.diff]) : 0);
  const fx = Math.sin(h),
    fz = Math.cos(h),
    x = k.x + fx * 1.9,
    z = k.z + fz * 1.9,
    y = k.y + 0.95;
  P.push({ ty: 'b', m: mk(buG, buM, x, y, z, S, 0), x, y, z, dx: fx, dz: fz, o: k, t: 0.7 });
  sfxAt('gun', k.x, k.z);
  emit(FX, x, y, z, fx * 4, 0, fz * 4, 1.2, 0.2, 0.07, 0xffe08a, 1, 0);
}
function updP(dt) {
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i];
    p.t -= dt;
    let ex = p.t <= 0,
      dv = null;
    if (p.ty === 'l') {
      p.vy -= GRAV * dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.y += p.vy * dt;
      p.m.rotation.x += dt * 7;
      p.m.rotation.z += dt * 4;
      if (p.y <= gH(p.x, p.z) + 0.5 || Math.hypot(p.x, p.z) > AR + 1) ex = 1;
    } else {
      const v0 = p.ty === 'b' ? 46 : 24;
      if (p.ty === 'r') {
        let tg = null,
          bd = 32;
        for (const v of AK) {
          if (v === p.o || !alive(v)) continue;
          const dx = v.x - p.x,
            dz = v.z - p.z,
            d = Math.hypot(dx, dz);
          if (d < bd && d > 0.01 && (dx * p.dx + dz * p.dz) / d > 0.62) {
            bd = d;
            tg = v;
          }
        }
        if (tg) {
          const ca = Math.atan2(p.dx, p.dz),
            na = ca + cl(ang(Math.atan2(tg.x - p.x, tg.z - p.z) - ca), -1.9 * dt, 1.9 * dt);
          p.dx = Math.sin(na);
          p.dz = Math.cos(na);
        }
        if (Math.random() < 0.7)
          emit(
            SMK,
            p.x - p.dx * 0.8,
            p.y,
            p.z - p.dz * 0.8,
            rn(0.6),
            0.5,
            rn(0.6),
            0.5,
            1.7,
            0.55,
            0xebe3f2,
            0.5,
            -0.4,
          );
        emit(
          FX,
          p.x - p.dx * 0.8,
          p.y,
          p.z - p.dz * 0.8,
          -p.dx * 3,
          0,
          -p.dz * 3,
          0.9,
          0.2,
          0.12,
          0xffb347,
          1,
          0,
        );
      }
      p.x += p.dx * v0 * dt;
      p.z += p.dz * v0 * dt;
      p.y += (gH(p.x, p.z) + (p.ty === 'b' ? 0.95 : 1) - p.y) * Math.min(1, dt * 8);
      p.m.rotation.y = Math.atan2(p.dx, p.dz);
      if (Math.hypot(p.x, p.z) > AR + 0.5) ex = 1;
      else
        for (const o of OB)
          if (Math.hypot(p.x - o.x, p.z - o.z) < o.r + 0.2) {
            ex = 1;
            break;
          }
    }
    p.m.position.set(p.x, p.y, p.z);
    if (!ex)
      for (const v of AK) {
        if (v === p.o || !alive(v)) continue;
        if (
          Math.hypot(v.x - p.x, v.z - p.z) < (p.ty === 'b' ? 1.45 : 1.8) &&
          Math.abs(v.y + 0.8 - p.y) < 1.8
        ) {
          ex = 1;
          dv = v;
          break;
        }
      }
    if (!ex) continue;
    S.remove(p.m);
    P.splice(i, 1);
    if (p.ty === 'b') {
      if (dv) hurt(dv, 20, p.o);
      if (p.t > 0)
        for (let j = 0; j < 4; j++)
          emit(FX, p.x, p.y, p.z, rn(6), Math.random() * 4, rn(6), 0.9, 0.1, 0.2, 0xffd27a, 1, 10);
    } else if (p.ty === 'r') boom(p.x, p.y, p.z, 4.5, 100, p.o, 0, dv, 40);
    else boom(p.x, Math.max(p.y, 0.5), p.z, 7, 100, p.o, 1, dv, 100);
  }
}
function updB(dt) {
  for (let i = B.length - 1; i >= 0; i--) {
    const b = B[i],
      by = b.m.position.y - 0.6;
    b.t += dt;
    const arm = b.t > 0.7;
    b.m.children[1].visible = !arm || ((TT * 5) | 0) % 2 === 0;
    let dv = null;
    if (arm)
      for (const v of AK) {
        if (v === b.o || !alive(v)) continue;
        if (Math.hypot(v.x - b.x, v.z - b.z) < 2.1 && Math.abs(v.y - by) < 1.5) {
          dv = v;
          break;
        }
      }
    if (!dv && b.t < 30) continue;
    S.remove(b.m);
    B.splice(i, 1);
    if (dv) boom(b.x, by + 0.6, b.z, 5, 90, b.o, 0, dv, 45);
    else
      for (let j = 0; j < 6; j++)
        emit(SMK, b.x, by + 0.6, b.z, rn(2), 1.5, rn(2), 0.8, 2.2, 0.8, 0xcfc6d8, 0.6, -1);
  }
}
function pick(dt) {
  for (const g of PK) {
    if (g.t > 0) {
      g.t -= dt;
      if (g.t <= 0) g.m.visible = true;
      continue;
    }
    for (const k of AK) {
      if (!alive(k) || k.wp || k.y > 3) continue;
      if (Math.hypot(k.x - g.x, k.z - g.z) < 2.2) {
        k.wp = WP[(Math.random() * WP.length) | 0];
        g.t = 6;
        g.m.visible = false;
        if (k === K[0]) {
          AU.sfx('pick');
          say('Got ' + k.wp + '! Go get em', 'good');
          uf();
        } else {
          k.ai.t = Math.max(k.ai.t, DIF[SET.diff].rt * (0.5 + Math.random() * 0.5));
          k.ai.hold = 0;
        }
        break;
      }
    }
  }
}
function pads() {
  for (const b of BP)
    for (const k of AK) {
      if (!alive(k) || k.pc > 0 || !k.gr || k.y > 0.5) continue;
      if (Math.hypot(k.x - b.x, k.z - b.z) < 2.3) {
        k.nitro = Math.min(100, k.nitro + 35);
        k.pc = 1.5;
        if (k === K[0]) {
          AU.sfx('pick');
          note('+35 nitro');
          nbar();
        }
      }
    }
}
