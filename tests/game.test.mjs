// Gameplay test suite: menu, countdown, physics, all 9 weapons, bot brawls at every
// difficulty, touch + keyboard controls, pause, settings, layout editor, map builder.
//   npm run test:game
import { join } from 'node:path';
import { SHOTS, batch, booted, launch, makeReport, startServer } from './helpers.mjs';

const rep = makeReport('game');
const { ok } = rep;
const { server, base } = await startServer();
const browser = await launch();
try {
  const ctx = await browser.newContext({
    viewport: { width: 400, height: 640 },
    deviceScaleFactor: 1,
  });
  const pg = await ctx.newPage();
  rep.watch(pg);
  await pg.goto(base);
  await pg.waitForFunction(booted, null, { timeout: 30000 });
  // Pretend we are embedded in a page with aggressive button styles.
  await pg.addStyleTag({
    content:
      'button{background:transparent!important;border:.5px solid rgba(0,0,0,.3)!important;color:#777!important;border-radius:8px!important}',
  });
  const E = (expr, arg) => pg.evaluate(expr, arg);
  const run = (n) => pg.evaluate(batch, n);
  const shot = (name) => pg.locator('#g').screenshot({ path: join(SHOTS, name) });
  const center = (sel) =>
    E((s) => {
      const e = document.querySelector(s).getBoundingClientRect();
      return [e.left + e.width / 2, e.top + e.height / 2];
    }, sel);
  const down = async (sel, dx = 0, dy = 0) => {
    const [x, y] = await center(sel);
    await pg.mouse.move(x + dx, y + dy);
    await pg.mouse.down();
    return [x, y];
  };

  ok('boots to menu', (await E('GS')) === 'menu');
  ok(
    'menu card rendered',
    (await E("ov.querySelectorAll('[data-act]').length")) >= 6,
    await E('ov.textContent.slice(0,60)'),
  );
  ok(
    'other panels hidden',
    await E("[sp,etb,pal,lt,qb,tz,hudL,lb].every(e=>e.style.display==='none')"),
  );
  ok(
    'menu shows 5 parked karts',
    (await E('AK.length')) === 5 && (await E('AK.every(k=>k.m.visible)')),
  );
  await shot('game_01_menu.png');
  await pg.click('#ov [data-act="help"]');
  ok('How to play opens tips', (await E('ov.textContent')).includes('Grab gems'));
  await pg.click('#ov [data-act="help"]');

  await pg.click('#ov [data-act="play"]');
  await pg.waitForTimeout(300);
  ok("Let's roll starts match", (await E('GS')) === 'play');
  ok(
    'countdown running',
    (await E('CD')) > 2 && ['3', '2'].includes(await E('big.textContent')),
    await E('big.textContent'),
  );
  ok(
    'player overhead bar hidden, bots have name tags',
    (await E('K[0].hb.visible')) === false && (await E('K[1].hb.children.length')) === 3,
  );
  const bg = await E('getComputedStyle(BTN.L).backgroundColor');
  ok('controls immune to host button css', bg.startsWith('rgba(18, 12, 26'), bg);
  ok(
    'controls are high contrast (white border)',
    (await E('getComputedStyle(BTN.L).borderTopColor')).startsWith('rgba(255, 255, 255'),
  );
  await E('brain=(k,dt)=>[0,0]');
  const x0 = await E("K[0].x+','+K[0].z");
  await run(60);
  ok('karts frozen during countdown', (await E("K[0].x+','+K[0].z")) === x0 && (await E('CD')) > 0);
  await run(220);
  ok('GO -> karts move', (await E('CD')) <= 0 && (await E('Math.hypot(K[0].vx,K[0].vz)')) > 3);
  await pg.waitForTimeout(1300);
  await shot('game_02_play.png');

  // ---- physics ----
  await E(
    'window.__OB0=OB.slice();OB.length=0;for(const k of AK)if(k!==K[0]){k.x=30;k.z=20;k.vx=k.vz=0;}',
  );
  await E('K[0].inv=1e9;K[0].x=0;K[0].z=-30;K[0].h=Math.PI/2;K[0].vx=K[0].vz=0;IN.l=IN.r=IN.b=0');
  await run(90);
  let sp = await E('Math.hypot(K[0].vx,K[0].vz)');
  ok('auto drive top speed ~15', sp > 13.5 && sp <= 15.2, sp.toFixed(2));
  await E('IN.b=1');
  await run(40);
  const vf = await E('K[0].vx*Math.sin(K[0].h)+K[0].vz*Math.cos(K[0].h)');
  ok('brake then reverse', vf >= -6.05 && vf < -1, vf.toFixed(2));
  await E('IN.b=0');
  await E(
    'K[0].x=-20;K[0].z=-12;K[0].h=Math.PI/2;K[0].vx=15;K[0].vz=0;K[0].nitro=100;K[0].nit=0;nit(K[0])',
  );
  await run(60);
  sp = await E('Math.hypot(K[0].vx,K[0].vz)');
  ok('nitro 1.45x', sp > 19 && sp <= 21.8, sp.toFixed(2));
  ok('nitro button shows Go', (await E('BTN.N.textContent')).includes('Go'));
  await run(120);
  await E('OB.length=0;window.__OB0.forEach(o=>OB.push(o))');
  const d1 = await E(
    '(()=>{const b=BP[1];K[0].x=b.x;K[0].z=b.z;K[0].y=0;K[0].gr=1;K[0].pc=0;K[0].nitro=10;const n=K[0].nitro;pads();return K[0].nitro-n})()',
  );
  ok('boost pad +35 nitro', Math.abs(d1 - 35) < 0.01, d1);

  // ---- weapons ----
  const setup = (w) => {
    const p = K[0],
      a = K[1],
      b = K[2];
    [p, a, b].forEach((k) => {
      k.inv = 0;
      k.shield = 0;
      k.hp = 100;
      k.dead = 0;
      k.vx = k.vz = 0;
      k.vy = 0;
      k.y = 0;
      k.gr = 1;
      k.nit = 0;
    });
    p.x = 0;
    p.z = -28;
    p.h = Math.PI / 2;
    OB.length = 0;
    const d = {
      Rocket: 12,
      'Triple rocket': 12,
      Gatling: 9,
      Mine: -3,
      'Laddoo bomb': 20,
      Spinner: 2.6,
      Zapper: 15,
      Shockwave: 5,
      Shield: 30,
    }[w];
    a.x = p.x + d;
    a.z = p.z;
    b.x = a.x + 5;
    b.z = a.z + 4;
    for (const k of AK)
      if (k !== p && k !== a && k !== b) {
        k.x = -30;
        k.z = 10 * AK.indexOf(k);
      }
    p.wp = w;
    uf();
    fire(p);
  };
  await E('window.__OB=OB.slice()');
  for (const w of await E('WP')) {
    await E((w) => {
      K[0].wp = w;
      uf();
    }, w);
    const armed =
      (await E("BTN.F.classList.contains('arm')")) && (await E('BTN.F.textContent')).includes(w);
    await E(setup, w);
    if (w === 'Mine') {
      await E('K[1].x=K[0].x-2.4;K[1].z=K[0].z');
      await run(70);
    } else await run(w === 'Spinner' ? 120 : 110);
    const [aHp, aDead] = await E('[K[1].hp,K[1].dead]');
    if (w === 'Shield') {
      await E('K[0].shield=6;K[0].hp=100;K[0].inv=0;hurt(K[0],50,K[1])');
      ok('Shield blocks damage', (await E('K[0].hp')) === 100);
    } else
      ok('weapon ' + w + ' hits', aHp < 100 || aDead > 0, {
        hp: Math.round(aHp),
        dead: aDead > 0,
        btnArmed: armed,
      });
    await E('for(const k of AK){k.dead=0;k.hp=100;k.m.visible=true;}clearFx();K[0].wp=null;uf()');
  }
  await E('OB.length=0;window.__OB.forEach(o=>OB.push(o))');
  ok(
    'fire button disarmed when empty',
    !(await E("BTN.F.classList.contains('arm')")) &&
      (await E('BTN.F.textContent')).includes('Fire'),
  );
  await E(
    "K[1].inv=0;K[1].shield=0;K[1].hp=100;K[0].score=0;hitEl.classList.remove('on');hurt(K[1],30,K[0])",
  );
  ok('hit marker flashes on your hit', await E("hitEl.classList.contains('on')"));
  await E('K[0].inv=0;K[0].shield=0;K[0].hp=100;vigA=0;hurt(K[0],30,K[1])');
  ok('damage vignette on getting hit', (await E('vigA')) > 0.3);
  await E('K[0].inv=1e9;K[1].hp=10;hurt(K[1],50,K[0])');
  ok(
    'kill: point + toast',
    (await E('K[0].score')) === 1 &&
      (await E('feed.textContent')).includes('smoked') &&
      (await E('feed.className')) === 'good',
  );
  await E("K[0].dead=2;K[0].wp=null;nmsg=0;feed.textContent='';press('F',1)");
  ok('no "empty hands" spam while dead', (await E('feed.textContent')) === '');
  await run(160);
  ok('respawn', (await E('K[0].dead')) <= 0 && (await E('K[1].dead')) <= 0);

  // ---- 45 s brawl with 7 bots at each difficulty ----
  await pg.reload();
  await pg.waitForFunction(booted, null, { timeout: 30000 });
  for (const diff of [0, 1, 2]) {
    await E((d) => {
      SET.diff = d;
      SET.bots = 7;
      start();
      CD = 0;
    }, diff);
    const stats = await E(() => {
      let fires = 0;
      const f0 = fire;
      fire = (k) => {
        fires++;
        f0(k);
      };
      const rafO = window.requestAnimationFrame,
        rO = R.render;
      window.requestAnimationFrame = () => 0;
      R.render = () => {};
      let t = performance.now() + 9000;
      try {
        for (let i = 0; i < 60 * 45; i++) {
          t += 16.7;
          if (i % 45 === 0) {
            IN.l = Math.random() < 0.3 ? 1 : 0;
            IN.r = !IN.l && Math.random() < 0.3 ? 1 : 0;
            IN.b = Math.random() < 0.08 ? 1 : 0;
          }
          if (i % 240 === 0 && !K[0].wp && K[0].dead <= 0) {
            K[0].wp = WP[((i / 240) | 0) % WP.length];
            uf();
          }
          if (i % 90 === 0) fire(K[0]);
          if (K[0].nitro >= 100) nit(K[0]);
          loop(t);
          if (AK.some((k) => !isFinite(k.x) || !isFinite(k.z) || !isFinite(k.y)))
            throw new Error('NaN kart at frame ' + i);
        }
      } finally {
        window.requestAnimationFrame = rafO;
        R.render = rO;
        fire = f0;
      }
      return {
        fires,
        scores: AK.map((k) => k.name + ':' + k.score).join(' '),
        out: AK.filter((k) => Math.hypot(k.x, k.z) > AR).length,
        T: Math.round(T),
        lb: lb.children.length,
      };
    });
    const total = stats.scores.split(' ').reduce((s, x) => s + Number(x.split(':')[1]), 0);
    ok(`45s brawl clean, diff ${diff}`, stats.out === 0 && stats.lb === 4, stats);
    ok(`bots fight and score, diff ${diff}`, total >= 3, total);
  }
  ok('leaderboard always includes You', (await E('lb.textContent')).includes('You'));
  await E('T=12');
  await run(150);
  ok('10s warning + red timer', (await E("tmEl.classList.contains('low')")) || (await E('T')) <= 0);
  await E('T=.05');
  await run(10);
  ok(
    "Time's up banner before results",
    (await E('FIN')) > 0 &&
      (await E('big.textContent')).includes("Time's up") &&
      (await E('GS')) === 'play',
  );
  await run(110);
  ok(
    'results card',
    (await E('GS')) === 'over' && (await E('ov.textContent')).includes('rank'),
    await E('RES&&RES.head'),
  );
  await pg.waitForTimeout(900);
  await shot('game_03_results.png');
  await pg.click('#ov [data-act="menu"]');
  ok('results -> Menu', (await E('GS')) === 'menu');
  await pg.click('#ov [data-act="play"]');
  await pg.waitForTimeout(200);
  await E('CD=0;K[0].inv=1e9');
  ok('fresh match', (await E('GS')) === 'play' && (await E('T')) > 100);

  // ---- touch controls through real pointer events ----
  await E('SET.bots=4;K[0].dead=0');
  await down('#ctl [data-id="L"]');
  ok('Left press', (await E('IN.l')) === 1 && (await E("BTN.L.classList.contains('dn')")));
  await pg.mouse.up();
  ok('Left release', (await E('IN.l')) === 0);
  await down('#ctl [data-id="L"]', -44, 0);
  ok('extended touch area catches near-miss', (await E('IN.l')) === 1);
  await pg.mouse.up();
  await down('#ctl [data-id="Br"]');
  ok('Brake press', (await E('IN.b')) === 1);
  await pg.mouse.up();
  await E("K[0].wp='Rocket';uf()");
  await down('#ctl [data-id="F"]');
  await pg.mouse.up();
  ok('Fire button fires', (await E('K[0].wp')) === null);
  await E('K[0].nitro=100;K[0].nit=0;nbar()');
  ok('nitro ready glow', await E("BTN.N.classList.contains('rdy')"));
  await down('#ctl [data-id="N"]');
  await pg.mouse.up();
  ok('Nitro button', (await E('K[0].nit')) > 0);
  await E("SET.ctrl='joy';mkCtl()");
  const [jx0, jy0] = await down('#ctl [data-id="J"]');
  await pg.mouse.move(jx0 + 60, jy0 + 50, { steps: 4 });
  const [jx, jy] = await E('[JS.x,JS.y]');
  ok('joystick analog', jx > 0.5 && jy > 0.3, [jx.toFixed(2), jy.toFixed(2)]);
  ok('joystick pull down = brake', (await E('pin()[0]')) === -1);
  await pg.mouse.up();
  ok('joystick recenters', (await E('JS.x')) === 0);
  await E("SET.ctrl='btn';mkCtl()");
  await down('#ctl [data-id="G"]');
  ok('Gas button', (await E('pin()[0]')) === 1);
  await pg.mouse.up();
  ok('buttons style coasts', (await E('pin()[0]')) === 0);
  await E("SET.ctrl='auto';mkCtl()");

  // ---- keyboard ----
  await pg.focus('#g');
  await pg.keyboard.down('a');
  ok('A steers left', (await E('pin()[1]')) === -1);
  await pg.keyboard.up('a');
  await E("K[0].wp='Shield';uf()");
  await pg.keyboard.press(' ');
  ok('Space fires', (await E('K[0].shield')) > 0);
  await pg.keyboard.press('p');
  ok('P pauses', (await E('GS')) === 'pause');
  await pg.keyboard.press('Escape');
  ok('Esc resumes', (await E('GS')) === 'play');

  // ---- pause, settings, layout editor ----
  await pg.click('#qb');
  ok('Pause button', (await E('GS')) === 'pause');
  await pg.click('#ov [data-act="set"]');
  ok('Settings from pause', (await E('GS')) === 'set');
  let clicked = 0;
  for (const tab of ['Sound', 'Graphics', 'Controls', 'Game']) {
    await pg.click(`#sp [data-tab="${tab}"]`);
    for (const sel of ['#sp .seg', '#sp .sw']) {
      const n = await E((s) => document.querySelectorAll(s).length, sel);
      for (let i = 0; i < n; i++) {
        await pg.locator(sel).nth(i).click();
        clicked++;
      }
    }
    const n = await E("document.querySelectorAll('#sp .sl').length");
    for (let i = 0; i < n; i++) {
      const bx = await pg.locator('#sp .sl').nth(i).boundingBox();
      await pg.mouse.move(bx.x + 4, bx.y + bx.height / 2);
      await pg.mouse.down();
      await pg.mouse.move(bx.x + bx.width - 2, bx.y + bx.height / 2, { steps: 3 });
      await pg.mouse.up();
    }
    await pg.waitForTimeout(250);
    await shot(`game_04_settings_${tab.toLowerCase()}.png`);
  }
  ok('all settings controls clickable', clicked >= 18, clicked);
  ok('slider drag sets max (bots=7)', (await E('SET.bots')) === 7 && (await E('SET.cam')) === 1.4, [
    await E('SET.bots'),
    await E('SET.cam'),
  ]);
  await E(
    "Object.assign(SET,{music:.45,sfx:.8,engine:.4,mute:0,gfx:1,pop:.7,shake:1,fps:0,cam:1,ctrl:'auto',sens:1,lefty:0,speed:1,bots:4,diff:1,time:120,hp:1});gfxApply();popApply();apply('fps');mkCtl()",
  );
  await pg.click('#sp [data-act="done"]');
  ok('Settings Done -> pause', (await E('GS')) === 'pause');
  await pg.click('#ov [data-act="ctl"]');
  ok('layout editor', (await E('GS')) === 'layout' && (await E('lt.style.display')) === 'flex');
  ok(
    'sliders disabled until a button is picked',
    (await E("lt.querySelectorAll('.sl.off').length")) === 2,
  );
  const [fx, fy] = await down('#ctl [data-id="F"]');
  await pg.mouse.move(fx - 100, fy - 90, { steps: 5 });
  await pg.mouse.up();
  ok('drag moves button', (await E('LAY.auto.F.y')) < 0.66, (await E('LAY.auto.F.y')).toFixed(2));
  ok(
    'selected + toolbar says Editing Fire',
    (await E('SEL')) === 'F' && (await E('lt.textContent')).includes('Editing Fire'),
  );
  const bx = await pg.locator('#lt .sl[data-s="lsz"]').boundingBox();
  await pg.mouse.click(bx.x + bx.width - 1, bx.y + bx.height / 2);
  ok(
    'size slider -> 140px',
    (await E('LAY.auto.F.s')) === 140 && (await E('BTN.F.style.width')) === '140px',
    await E('LAY.auto.F.s'),
  );
  await pg.waitForTimeout(400);
  await shot('game_05_layout.png');
  await pg.click('#lt [data-m="joy"]');
  ok('layout tabs', (await E('LS')) === 'joy' && (await E("'J' in BTN")));
  await pg.click('#lt [data-m="auto"]');
  await pg.click('#lt [data-act="lrs"]');
  ok('Reset', (await E('LAY.auto.F.s')) === 86);
  await pg.click('#lt [data-act="ldn"]');
  ok('Done -> pause', (await E('GS')) === 'pause');
  await pg.click('#ov [data-act="resume"]');
  ok('Resume', (await E('GS')) === 'play');

  // ---- quit, map builder ----
  await pg.click('#qb');
  await pg.click('#ov [data-act="quit"]');
  ok('Quit -> menu', (await E('GS')) === 'menu');
  await pg.click('#ov [data-act="set"]');
  await pg.click('#sp [data-tab="Game"]');
  const bb = await pg.locator('#sp .sl[data-s="bots"]').boundingBox();
  await pg.mouse.click(bb.x + 2, bb.y + bb.height / 2);
  await pg.click('#sp [data-act="done"]');
  ok(
    'bot count change updates menu karts',
    (await E('SET.bots')) === 1 && (await E('AK.length')) === 2,
  );
  await E('SET.bots=4;park();setOv()');
  await pg.click('#ov [data-act="edit"]');
  ok('map builder', (await E('GS')) === 'edit' && (await E('GRD.visible')));
  const n0 = await E('MAP.length');
  const box = await E(
    '(()=>{const r=R.domElement.getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()',
  );
  const ecr = await E('EC.right'),
    ect = await E('EC.top');
  const tap = (wx, wz) =>
    pg.mouse.click(box[0] + ((wx / ecr + 1) / 2) * box[2], box[1] + ((wz / ect + 1) / 2) * box[3]);
  await pg.click('#pal [data-p="M"]');
  await tap(4, 30);
  ok(
    'tap places ramp',
    (await E('MAP.length')) === n0 + 1 && (await E('MAP[MAP.length-1].t')) === 'M',
  );
  await tap(4, 30);
  ok('tap again rotates 45', (await E('MAP[MAP.length-1].r')) === 45);
  await pg.click('#pal [data-p="G"]');
  await tap(4, 30);
  ok('taken spot blocked', (await E('MAP.length')) === n0 + 1);
  await pg.click('#pal [data-p="X"]');
  await tap(4, 30);
  ok('erase', (await E('MAP.length')) === n0);
  await pg.click('#pal [data-p="T"]');
  await tap(39, 0);
  ok('outside fence blocked', (await E('feed.textContent')).includes('fence'));
  await pg.mouse.move(box[0] + 150, box[1] + 250);
  await pg.mouse.down();
  await pg.mouse.move(box[0] + 150, box[1] + 150, { steps: 6 });
  const n1 = await E('MAP.length');
  await pg.mouse.up();
  ok('press alone does not place (placement on tap/click)', n1 === n0);
  await pg.waitForTimeout(500);
  await shot('game_06_editor.png');
  await pg.click('#cget');
  const code = await E('codeIn.value');
  ok('Get code', code.startsWith('PK3:'));
  await pg.click('#etb [data-act="eclr"]');
  ok('Clear', (await E('MAP.length')) === 0);
  await pg.click('#etb [data-act="eplay"]');
  ok(
    'Play blocked without a gem',
    (await E('GS')) === 'edit' && (await E('cmsg.textContent')).includes('gem'),
  );
  await pg.fill('#code', 'PK3:T12,-5;M15,-16,60;G0,0;P5,9,90;B-8,3;Y-14,-14;C9,9;R-20,5;G10,10');
  await pg.click('#cset');
  ok('Load code', (await E('MAP.length')) === 9);
  await pg.fill('#code', 'nope');
  await pg.click('#cset');
  ok('broken code rejected', (await E('cmsg.textContent')).includes('broken'));
  await pg.click('#etb [data-act="edef"]');
  ok('Default', (await E('MAP.length')) === n0);
  await pg.click('#etb [data-act="eback"]');
  ok('Back to menu', (await E('GS')) === 'menu');
  await pg.click('#ov [data-act="edit"]');
  await pg.click('#etb [data-act="eplay"]');
  ok('Play from builder', (await E('GS')) === 'play');
  await pg.fill('#code', code);
  await pg.click('#cset');
  ok('load blocked mid-match', (await E('cmsg.textContent')).includes('Finish'));
  for (const g of [0, 1, 2]) {
    await E((g) => {
      SET.gfx = g;
      gfxApply();
    }, g);
    await pg.waitForTimeout(600);
    ok(`graphics preset ${g} renders`, (await E('GS')) === 'play');
  }
  await ctx.close();
} finally {
  await browser.close();
  server.close();
}
process.exitCode = rep.finish() ? 0 : 1;
