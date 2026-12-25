// ai.js: Bot brain(): steering, aiming, gem seeking, getting unstuck.
// Classic script (not a module). All files in js/ share one global scope and load in number order.

function brain(k, dt) {
  const ai = k.ai,
    df = DIF[SET.diff],
    fx = Math.sin(k.h),
    fz = Math.cos(k.h),
    spd = Math.hypot(k.vx, k.vz);
  ai.t -= dt;
  if (k.wp) ai.hold += dt;
  let tg = null,
    td = 1e9;
  for (const v of AK) {
    if (v === k || !alive(v)) continue;
    const d = Math.hypot(v.x - k.x, v.z - k.z);
    if (d < td) {
      td = d;
      tg = v;
    }
  }
  let gx,
    gz,
    gem = null;
  if (!k.wp) {
    let gd = 1e9;
    for (const g of PK) {
      if (g.t > 0) continue;
      const d = Math.hypot(g.x - k.x, g.z - k.z);
      if (d < gd) {
        gd = d;
        gem = g;
      }
    }
  }
  if (gem) {
    gx = gem.x;
    gz = gem.z;
  } else if (!tg || !k.wp || k.wp === 'Mine' || k.wp === 'Shield') {
    const a = Math.atan2(k.z, k.x) + (k.id % 2 ? 0.5 : -0.5);
    gx = Math.cos(a) * 17;
    gz = Math.sin(a) * 17;
  } else {
    gx = tg.x + tg.vx * 0.35;
    gz = tg.z + tg.vz * 0.35;
  }
  let da = ang(Math.atan2(gx - k.x, gz - k.z) - k.h);
  const px = k.x + fx * 5.5,
    pz = k.z + fz * 5.5;
  for (const o of OB)
    if (Math.hypot(px - o.x, pz - o.z) < o.r + 2) {
      da += (o.x - k.x) * -fz + (o.z - k.z) * fx > 0 ? 1.1 : -1.1;
      break;
    }
  if (gH(px, pz) - k.y > 0.6) da += 1.1;
  if (Math.hypot(px, pz) > AR - 3) da = ang(Math.atan2(-k.x, -k.z) - k.h);
  let th = Math.abs(da) > 1.9 && spd > 9 ? -0.4 : 1,
    sv = cl(-da * 2.2, -1, 1);
  if (ai.rev > 0) {
    ai.rev -= dt;
    th = -1;
    sv = ai.rs;
  } else if (spd < 1.2 && k.gr) {
    ai.stuck += dt;
    if (ai.stuck > 0.8) {
      ai.stuck = 0;
      ai.rev = 0.9;
      ai.rs = Math.random() < 0.5 ? -1 : 1;
    }
  } else ai.stuck = 0;
  if (k.wp && tg && ai.t <= 0) {
    const a = Math.abs(ang(Math.atan2(tg.x - k.x, tg.z - k.z) - k.h)),
      t = (tg.x - k.x) * fx + (tg.z - k.z) * fz;
    if (WPN[k.wp].ai(td, a, t, df.tol) || ai.hold > 9 || (k.wp === 'Shield' && k.hp < 55)) {
      const h0 = k.h;
      k.h += rn(AIMERR[SET.diff]);
      fire(k);
      k.h = h0;
      ai.hold = 0;
      ai.t = df.rt * (0.6 + Math.random() * 0.8);
    } else ai.t = 0.15;
  }
  if (k.nitro >= 100 && k.nit <= 0 && Math.abs(da) < 0.35 && td > 10 && Math.random() < dt * 0.9)
    nit(k);
  return [th, sv];
}
