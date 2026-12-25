// physics.js: Arcade kart physics drive(), kart-vs-kart bumps, per-kart tick() and visual pose().
// Classic script (not a module). All files in js/ share one global scope and load in number order.

function drive(k, dt, th, sv, sm) {
  sm = sm || 1;
  const fx = Math.sin(k.h),
    fz = Math.cos(k.h),
    rx = -fz,
    rz = fx,
    nt = k.nit > 0,
    top = TOP * SET.speed * (k.bot ? k.sk : 1) * (nt ? 1.45 : 1);
  let vf = k.vx * fx + k.vz * fz,
    vs = k.vx * rx + k.vz * rz;
  const spd = Math.abs(vf);
  k.dr = 0;
  if (k.gr) {
    if (nt) th = 1;
    if (th > 0) {
      if (vf < 0) vf = Math.min(0, vf + BRK * dt);
      else if (vf < top) vf = Math.min(top, vf + ACC * SET.speed * (nt ? 1.7 : 1) * th * dt);
    } else if (th < 0) {
      if (vf > 0.3) vf = Math.max(0, vf + BRK * th * dt);
      else vf = Math.max(-REV * SET.speed, vf + ACC * 0.65 * th * dt);
    } else vf -= Math.sign(vf) * Math.min(Math.abs(vf), 5 * dt);
    if (vf > top) vf = Math.max(top, vf - 12 * dt);
    k.dr = spd > 8 && Math.abs(sv) > 0.6 && th >= 0 ? 1 : 0;
    vs *= Math.exp(-GRIP * (k.dr ? 0.4 : 1) * dt);
    const yt = sv * sm * TURN * Math.min(1, spd / 4) * (vf < 0 ? -1 : 1) * (k.dr ? 1.12 : 1);
    k.yr += (yt - k.yr) * Math.min(1, dt * 10);
  } else {
    k.yr *= Math.exp(-3 * dt);
    vs *= Math.exp(-0.6 * dt);
  }
  k.st += (cl(sv, -1, 1) - k.st) * Math.min(1, dt * 12);
  k.af += ((k.gr ? th : 0) - k.af) * Math.min(1, dt * 5);
  k.h = ang(k.h - k.yr * dt);
  k.vx = fx * vf + rx * vs;
  k.vz = fz * vf + rz * vs;
  const ox = k.x,
    oz = k.z;
  k.x += k.vx * dt;
  k.z += k.vz * dt;
  let g = gH(k.x, k.z);
  if (g - k.y > 0.65) {
    k.x = ox;
    k.z = oz;
    k.vx *= -0.35;
    k.vz *= -0.35;
    g = gH(k.x, k.z);
    if (k === K[0]) AU.sfx('bump', 0.5);
  }
  if (k.gr) {
    if (g < k.y - 0.18) k.gr = 0;
    else {
      k.vy = cl((g - k.y) / dt, -7, 7);
      k.y = g;
    }
  }
  if (!k.gr) {
    k.vy -= GRAV * dt;
    k.y += k.vy * dt;
    if (k.y <= g) {
      const im = -k.vy;
      k.y = g;
      k.gr = 1;
      k.vy = 0;
      if (im > 4) {
        k.sq = Math.min(0.3, im * 0.022);
        k.pv += im * 0.04;
        for (let i = 0; i < 6; i++)
          emit(
            SMK,
            k.x + rn(2),
            g + 0.2,
            k.z + rn(2),
            rn(4),
            0.6,
            rn(4),
            1,
            2.6,
            0.6,
            0xeadcc6,
            0.55,
            0,
          );
        if (k === K[0]) AU.sfx('bump', 0.7);
      }
    }
  }
  const r = Math.hypot(k.x, k.z),
    lim = AR - 0.8;
  if (r > lim) {
    const nx = k.x / r,
      nz = k.z / r,
      vn = k.vx * nx + k.vz * nz;
    k.x = nx * lim;
    k.z = nz * lim;
    if (vn > 0) {
      k.vx -= 1.5 * vn * nx;
      k.vz -= 1.5 * vn * nz;
      if (vn > 6) sfxAt('bump', k.x, k.z);
    }
  }
  for (const o of OB) {
    const dx = k.x - o.x,
      dz = k.z - o.z,
      d = Math.hypot(dx, dz),
      m = o.r + 1.05;
    if (d >= m || k.y > 2.4) continue;
    const nx = d > 0.01 ? dx / d : 1,
      nz = d > 0.01 ? dz / d : 0,
      vn = k.vx * nx + k.vz * nz;
    k.x = o.x + nx * m;
    k.z = o.z + nz * m;
    if (o.b) {
      if (vn < 4) {
        k.vx += nx * (15 - vn);
        k.vz += nz * (15 - vn);
        o.t = 0.35;
        sfxAt('bump', k.x, k.z);
        if (k.gr) {
          k.vy = 3;
          k.gr = 0;
        }
      }
    } else if (vn < 0) {
      k.vx -= 1.45 * vn * nx;
      k.vz -= 1.45 * vn * nz;
      if (vn < -6) sfxAt('bump', k.x, k.z);
    }
  }
}
function kk() {
  for (let i = 0; i < AK.length; i++) {
    const a = AK[i];
    if (!alive(a)) continue;
    for (let j = i + 1; j < AK.length; j++) {
      const b = AK[j];
      if (!alive(b)) continue;
      const dx = b.x - a.x,
        dz = b.z - a.z,
        d = Math.hypot(dx, dz);
      if (d >= 2.3 || d < 0.001 || Math.abs(a.y - b.y) > 1.6) continue;
      const nx = dx / d,
        nz = dz / d,
        o = (2.3 - d) / 2,
        rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      a.x -= nx * o;
      a.z -= nz * o;
      b.x += nx * o;
      b.z += nz * o;
      if (rv < 0) {
        const im = -0.8 * rv;
        a.vx -= im * nx;
        a.vz -= im * nz;
        b.vx += im * nx;
        b.vz += im * nz;
        if (im > 5) sfxAt('bump', a.x, a.z);
      }
    }
  }
}
function tick(k, dt) {
  if (k.dead > 0) {
    k.dead -= dt;
    if (k.dead <= 0) {
      spawn(k);
      if (k === K[0]) {
        say('Back in it, bro');
        uf();
      }
    }
    return;
  }
  k.inv -= dt;
  k.shield -= dt;
  k.pc -= dt;
  k.ht += dt;
  if (k.nit > 0) k.nit -= dt;
  else k.nitro = Math.min(100, k.nitro + (5 + (k.dr ? 10 : 0)) * dt);
  if (k.ht > 4 && k.hp < 100) k.hp = Math.min(100, k.hp + 9 * dt);
  if (k.gun > 0) {
    k.gun -= dt;
    k.gt -= dt;
    if (k.gt <= 0) {
      k.gt = 0.12;
      shoot(k);
    }
  }
  if (k.ch) {
    k.chk -= dt;
    k.ch.forEach((m, i) => {
      const a = TT * 5.5 + i * 2.094,
        x = k.x + Math.sin(a) * 2.7,
        z = k.z + Math.cos(a) * 2.7;
      m.position.set(x, k.y + 0.8, z);
      m.rotation.set(Math.PI / 2, 0, TT * 14);
      for (const v of AK) {
        if (v === k || !alive(v) || TT - (v.spT || 0) < 0.6) continue;
        if (Math.hypot(v.x - x, v.z - z) < 1.7 && Math.abs(v.y - k.y) < 1.6) {
          v.spT = TT;
          const ex = v.x - k.x,
            ez = v.z - k.z,
            d = Math.hypot(ex, ez) || 1;
          v.vx += (ex / d) * 9;
          v.vz += (ez / d) * 9;
          for (let j = 0; j < 6; j++)
            emit(
              FX,
              x,
              k.y + 0.8,
              z,
              rn(8),
              Math.random() * 5,
              rn(8),
              1.2,
              0.2,
              0.3,
              0xffe066,
              1,
              10,
            );
          sfxAt('bump', x, z);
          hurt(v, 30, k);
        }
      }
    });
    if (k.chk <= 0 && k.ch) {
      k.ch.forEach((m) => S.remove(m));
      k.ch = null;
    }
  }
}
function pose(k, dt) {
  const vis = alive(k);
  k.m.visible = vis && (k.inv <= 0 || ((TT * 12) | 0) % 2 === 0);
  k.hb.visible = vis && !!SET.hp && k.bot;
  if (!vis) return;
  const fx = Math.sin(k.h),
    fz = Math.cos(k.h),
    vf = k.vx * fx + k.vz * fz,
    spd = Math.abs(vf);
  if (dt > 0) {
    k.boost += ((k.nit > 0 ? 1 : 0) - k.boost) * Math.min(1, dt * 3);
    const tp = -k.af * 0.055,
      tq = -k.yr * Math.min(1, spd / 14) * 0.1;
    k.pv += ((tp - k.p) * 90 - k.pv * 11) * dt;
    k.p += k.pv * dt;
    k.qv += ((tq - k.q) * 90 - k.qv * 11) * dt;
    k.q += k.qv * dt;
    k.sq *= Math.exp(-7 * dt);
    const rp = k.gr
      ? -Math.atan((gH(k.x + fx, k.z + fz) - gH(k.x - fx, k.z - fz)) / 2)
      : cl(-k.vy * 0.03, -0.35, 0.35);
    k.rp += (rp - k.rp) * Math.min(1, dt * 10);
    k.wh.forEach((w) => {
      w.sp.rotation.x += (vf * dt) / 0.46;
    });
    if (k.nit > 0)
      for (const s of [-1, 1])
        emit(
          FX,
          k.x - fx * 1.75 + fz * 0.42 * s,
          k.y + 0.62,
          k.z - fz * 1.75 - fx * 0.42 * s,
          -fx * 7 + rn(1),
          rn(1),
          -fz * 7 + rn(1),
          1.3,
          0.25,
          0.22,
          Math.random() < 0.4 ? 0xffffff : 0x4fc3ff,
          1,
          0,
        );
    if (k.dr && k.gr && Math.random() < 0.6) {
      const s = Math.random() < 0.5 ? -1 : 1;
      emit(
        SMK,
        k.x - fx * 0.92 + fz * 0.98 * s,
        k.y + 0.25,
        k.z - fz * 0.92 - fx * 0.98 * s,
        rn(1.5),
        0.8,
        rn(1.5),
        0.9,
        2.2,
        0.6,
        0xf2ece6,
        0.5,
        -0.5,
      );
    }
  }
  k.m.position.set(k.x, k.y, k.z);
  k.m.rotation.set(k.rp, k.h, 0);
  k.body.rotation.set(k.p, 0, k.q);
  k.body.scale.set(1 + k.sq * 0.35, 1 - k.sq, 1 + k.sq * 0.35);
  k.wh.forEach((w) => {
    if (w.f) w.piv.rotation.y = -k.st * 0.42;
  });
  k.sh.visible = k.shield > 0 && (k.shield > 1.4 || ((TT * 8) | 0) % 2 === 0);
  if (k.sh.visible) k.sh.scale.setScalar(1 + Math.sin(TT * 9) * 0.04);
  k.hb.position.set(k.x, k.y + 2.8, k.z);
  k.hb.quaternion.copy(C.quaternion);
  const f = cl(k.hp / 100, 0, 1);
  k.hf.scale.x = Math.max(0.001, f);
  k.hf.position.x = -(1 - f) * 0.8;
  k.hf.material.color.setHex(f > 0.55 ? 0x6ee07a : f > 0.28 ? 0xffc23d : 0xff5a4a);
}
