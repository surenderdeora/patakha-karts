// Page-level tests: phone/landscape/desktop sizing, saving settings + layout + map in
// localStorage, broken saves, Claude artifact hot-reload state, dark theme, icons,
// and the messages shown when three.js or WebGL is missing.
//   npm run test:page
import { join } from 'node:path';
import { SHOTS, booted, launch, makeReport, startServer } from './helpers.mjs';

const rep = makeReport('page');
const { ok } = rep;
const KEY = 'patakha-karts-v1';
const { server, base } = await startServer();
const browser = await launch();
const ready = (pg) => pg.waitForFunction(booted, null, { timeout: 30000 });
try {
  // 1. Phone portrait: sizing, then settings/layout/map survive a reload.
  let ctx = await browser.newContext({
    viewport: { width: 390, height: 700 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  let pg = await ctx.newPage();
  rep.watch(pg, 'phone');
  let E = (x, a) => pg.evaluate(x, a);
  await pg.goto(base);
  await ready(pg);
  ok('boots to menu on phone', (await E('GS')) === 'menu');
  const g = await E(
    '(()=>{const r=W.getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()',
  );
  ok('game fills phone width and height', g[2] === 390 && g[3] >= 600 && g[3] <= 620, g);
  ok(
    'page has no vertical scroll',
    await E('document.documentElement.scrollHeight<=innerHeight+1'),
    await E('[document.documentElement.scrollHeight,innerHeight]'),
  );
  ok(
    'touch device defaults (Smooth graphics)',
    (await E('SET.gfx')) === 1 && (await E('mob')) === true,
  );
  const fov = await E('fvA(62)');
  ok('portrait fov widened', fov > 62 && fov < 80, fov.toFixed(1));
  await pg.waitForTimeout(1000);
  await pg.screenshot({ path: join(SHOTS, 'page_01_phone_menu.png') });
  await pg.tap('#ov [data-act="set"]');
  await pg.tap('#sp [data-tab="Controls"]');
  await pg.tap('#sp [data-k="ctrl"][data-i="2"]');
  ok('control style set to joystick via UI', (await E('SET.ctrl')) === 'joy');
  await pg.tap('#sp [data-k="lefty"]');
  ok('lefty on', (await E('SET.lefty')) === 1);
  await pg.tap('#sp [data-tab="Sound"]');
  await E(() => slPut(sp.querySelector('[data-s="music"]'), 0.2));
  ok('music slider set', Math.abs((await E('SET.music')) - 0.2) < 1e-9);
  await pg.tap('#sp [data-act="done"]');
  ok('back to menu', (await E('GS')) === 'menu');
  await E('layOpen()');
  await pg.waitForTimeout(150);
  const r = await E(
    '(()=>{const e=BTN.F.getBoundingClientRect();return [e.left+e.width/2,e.top+e.height/2]})()',
  );
  await pg.mouse.move(r[0], r[1]);
  await pg.mouse.down();
  await pg.mouse.move(r[0] - 60, r[1] - 120, { steps: 6 });
  await pg.mouse.up();
  const fx = await E('LAY.joy.F');
  ok('dragged fire button', fx.y < 0.75, fx);
  await pg.tap('#lt [data-act="ldn"]');
  const code = 'PK3:G0,0;G10,10;T5,-20;R-12,8;B3,3;P0,17,180';
  await pg.fill('#code', code);
  await pg.click('#cset');
  ok('custom map loaded', (await E('MAP.length')) === 6, await E('cmsg.textContent'));
  await pg.waitForTimeout(600);
  const saved = await E((k) => localStorage.getItem(k), KEY);
  ok('state saved to localStorage', !!saved && saved.includes('"joy"') && saved.includes(code));
  await pg.reload();
  await ready(pg);
  ok(
    'after reload: control style kept',
    (await E('SET.ctrl')) === 'joy' && (await E('SET.lefty')) === 1,
  );
  ok('after reload: music kept', Math.abs((await E('SET.music')) - 0.2) < 1e-9);
  ok(
    'after reload: fire button spot kept',
    JSON.stringify(await E('LAY.joy.F')) === JSON.stringify(fx),
    await E('LAY.joy.F'),
  );
  ok('after reload: map kept', (await E('enc()')) === code, await E('enc()'));
  ok('after reload: joystick controls built', await E('!!BTN.J'));
  await pg.tap('#ov [data-act="play"]');
  await pg.waitForTimeout(3600);
  ok('match starts on phone', (await E('GS')) === 'play');
  await pg.screenshot({ path: join(SHOTS, 'page_02_phone_play.png') });
  // Buttons never leave the screen, even when dragged to a corner.
  await E('LAY.joy.F.x=.97;LAY.joy.F.y=.97;LAY.joy.J.x=.03;mkCtl()');
  const inside = await E(() =>
    ['F', 'N', 'J'].every((id) => {
      const e = BTN[id].getBoundingClientRect(),
        w = W.getBoundingClientRect();
      return (
        e.left >= w.left - 0.5 &&
        e.top >= w.top - 0.5 &&
        e.right <= w.right + 0.5 &&
        e.bottom <= w.bottom + 0.5
      );
    }),
  );
  ok('control buttons stay fully on screen', inside);
  // Bad saved data falls back safely. BOOT=0 stops the page saving over it on unload.
  await E((k) => {
    BOOT = 0;
    localStorage.setItem(
      k,
      JSON.stringify({
        set: { bots: 99, ctrl: 'hack', music: 'x', diff: 2, time: 180 },
        lay: { joy: { F: { x: 5, y: 0.5, s: 70, o: 1 } } },
        map: 'PK3:Z1,1',
      }),
    );
  }, KEY);
  await pg.reload();
  await ready(pg);
  ok('bad save: bots clamped to 7', (await E('SET.bots')) === 7);
  ok(
    'bad save: bad values ignored, good ones kept',
    (await E('SET.ctrl')) === 'auto' &&
      (await E('SET.music')) === 0.45 &&
      (await E('SET.diff')) === 2 &&
      (await E('SET.time')) === 180,
  );
  ok('bad save: bad layout ignored', (await E('LAY.joy.F.x')) !== 5);
  ok('bad save: bad map -> default map', (await E('MAP.length')) === (await E('defMap().length')));
  await E((k) => {
    BOOT = 0;
    localStorage.setItem(k, '{oops');
  }, KEY);
  await pg.reload();
  await ready(pg);
  ok(
    'broken JSON: boots with defaults',
    (await E('SET.bots')) === 4 && (await E('SET.ctrl')) === 'auto',
  );
  await ctx.close();

  // 2. Claude artifact hot reload: state comes back from claude.hot data, snapshot gives plain JSON.
  ctx = await browser.newContext({ viewport: { width: 400, height: 700 } });
  await ctx.addInitScript(`window.claude={hot:{data:{set:{ctrl:'btn',bots:2},lay:{btn:{F:{x:.5,y:.4,s:90,o:.6}}},map:'PK3:G0,0;T9,9',code:'PK3:G1,1'},
    ready(cb){setTimeout(()=>cb(this.data),80)},snapshot(fn){window.__snap=fn}}}`);
  pg = await ctx.newPage();
  rep.watch(pg, 'hot');
  E = (x, a) => pg.evaluate(x, a);
  await pg.goto(base);
  await ready(pg);
  ok('hot data: settings restored', (await E('SET.ctrl')) === 'btn' && (await E('SET.bots')) === 2);
  ok(
    'hot data: layout restored',
    JSON.stringify(await E('LAY.btn.F')) === JSON.stringify({ x: 0.5, y: 0.4, s: 90, o: 0.6 }),
  );
  ok(
    'hot data: map + code field restored',
    (await E('enc()')) === 'PK3:G0,0;T9,9' && (await E('codeIn.value')) === 'PK3:G1,1',
  );
  const snap = await E('JSON.stringify(window.__snap())');
  ok('snapshot is plain JSON with state', snap.includes('"btn"') && snap.includes('PK3:G0,0;T9,9'));
  await ctx.close();

  // 3. Other screen sizes.
  for (const [w, h, mob, name] of [
    [360, 640, true, 'page_03_small_phone'],
    [844, 390, true, 'page_04_landscape'],
    [1280, 800, false, 'page_05_desktop'],
  ]) {
    ctx = await browser.newContext({
      viewport: { width: w, height: h },
      isMobile: mob,
      hasTouch: mob,
    });
    pg = await ctx.newPage();
    rep.watch(pg, name);
    await pg.goto(base);
    await ready(pg);
    await pg.waitForTimeout(1200);
    await pg.screenshot({ path: join(SHOTS, name + '_menu.png') });
    const gh = await pg.evaluate('W.getBoundingClientRect().height');
    if (name === 'page_04_landscape') ok('landscape: game uses the full height', gh === h, gh);
    await pg.evaluate('document.querySelector(\'#ov [data-act="play"]\').click()');
    await pg.waitForTimeout(4000);
    ok(name + ' plays', (await pg.evaluate('GS')) === 'play');
    const gap = await pg.evaluate(
      '(()=>{const f=BTN.F.getBoundingClientRect(),n=BTN.N.getBoundingClientRect();return f.top-n.bottom})()',
    );
    ok(name + ': nitro and fire buttons do not overlap', gap >= 0, Math.round(gap));
    await pg.screenshot({ path: join(SHOTS, name + '_play.png') });
    await ctx.close();
  }

  // 4. Icons on every screen, dark theme.
  ctx = await browser.newContext({ viewport: { width: 760, height: 640 }, colorScheme: 'dark' });
  pg = await ctx.newPage();
  rep.watch(pg, 'dark');
  E = (x, a) => pg.evaluate(x, a);
  await pg.goto(base);
  await ready(pg);
  const seen = new Map();
  const grab = async () => {
    const list = await E(() =>
      [...document.querySelectorAll('.ti')].map((e) => {
        const c = [...e.classList].find((x) => x.startsWith('ti-'));
        const v = getComputedStyle(e, '::before').content;
        return [c, v !== 'none' && v !== 'normal' && v.length >= 3];
      }),
    );
    for (const [c, good] of list) seen.set(c, (seen.get(c) ?? true) && good);
  };
  await grab();
  for (const st of ['auto', 'btn', 'joy']) {
    await E((s) => {
      SET.ctrl = s;
      mkCtl();
      setOv();
    }, st);
    await pg.click('#ov [data-act="help"]');
    await grab();
    await pg.click('#ov [data-act="help"]');
  }
  await E("SET.ctrl='auto';mkCtl();setOv()");
  await pg.click('#ov [data-act="set"]');
  for (const t of ['Sound', 'Graphics', 'Controls', 'Game']) {
    await pg.click(`#sp [data-tab="${t}"]`);
    await grab();
  }
  await pg.click('#sp [data-act="done"]');
  await pg.click('#ov [data-act="edit"]');
  await grab();
  await pg.click('#etb [data-act="eback"]');
  await E('layOpen()');
  await grab();
  await pg.click('#lt [data-act="ldn"]');
  await pg.click('#ov [data-act="play"]');
  await pg.waitForTimeout(300);
  for (const w of await E('WP')) {
    await E((w) => {
      K[0].wp = w;
      uf();
    }, w);
    await grab();
  }
  await E('pause()');
  await grab();
  await E('resume();end()');
  await pg.waitForTimeout(300);
  await grab();
  const broken = [...seen].filter(([, good]) => !good).map(([c]) => c);
  ok(
    `all ${seen.size} icons used on screen render`,
    seen.size >= 20 && broken.length === 0,
    broken,
  );
  ok('icon font loads', await E("document.fonts.check('16px tabler-icons')"));
  await E('quit()');
  await pg.fill('#code', '');
  await pg.click('#cget');
  await pg.waitForTimeout(800);
  let bgc = await E('getComputedStyle(document.body).backgroundColor');
  ok('dark theme page colours', bgc === 'rgb(22, 14, 27)', bgc);
  await pg.screenshot({ path: join(SHOTS, 'page_06_dark.png') });
  await E("document.documentElement.dataset.theme='light'");
  bgc = await E('getComputedStyle(document.body).backgroundColor');
  ok('data-theme=light overrides the system theme', bgc === 'rgb(247, 223, 209)', bgc);
  await ctx.close();

  // 5. Failures show a message instead of a blank box.
  ctx = await browser.newContext({ viewport: { width: 400, height: 700 } });
  pg = await ctx.newPage();
  await pg.route('**/three.min.js', (route) => route.abort());
  await pg.goto(base);
  await pg.waitForTimeout(800);
  ok(
    'no three.js -> message',
    (await pg.evaluate("document.getElementById('boot').textContent")).includes('Could not load'),
  );
  await ctx.close();
  ctx = await browser.newContext({ viewport: { width: 400, height: 700 } });
  await ctx.addInitScript('HTMLCanvasElement.prototype.getContext=function(){return null}');
  pg = await ctx.newPage();
  await pg.goto(base);
  await pg.waitForTimeout(800);
  ok(
    'no WebGL -> message',
    (await pg.evaluate("document.getElementById('boot').textContent")).includes('could not start'),
  );
  await ctx.close();
} finally {
  await browser.close();
  server.close();
}
process.exitCode = rep.finish() ? 0 : 1;
