// Builds dist/index.html and plays it with the CDN files served from node_modules,
// so the single-file build is checked without network access.
//   npm run test:dist
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { build, cdnUrls } from '../tools/build.mjs';
import { ROOT, batch, booted, launch, makeReport, startServer } from './helpers.mjs';

const rep = makeReport('dist');
const { ok } = rep;
const out = build();
ok('dist/index.html built', out.bytes > 50000, `${(out.bytes / 1024).toFixed(1)} KB`);
const html = readFileSync(out.file, 'utf8');
ok('dist has no local paths left', !/node_modules\/|src="js\/|href="css\//.test(html));
const cdn = cdnUrls();
const tablerDir = cdn.tabler.slice(0, cdn.tabler.lastIndexOf('/') + 1);
const external = [];
const { server, base } = await startServer();
const browser = await launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 420, height: 720 } });
  await ctx.route('**/*', async (route) => {
    const url = route.request().url();
    if (url.startsWith(base)) return route.continue();
    if (url === cdn.three)
      return route.fulfill({
        path: join(ROOT, 'node_modules/three/build/three.min.js'),
        contentType: 'text/javascript',
      });
    if (url.startsWith(tablerDir)) {
      const rel = url.slice(tablerDir.length).split('?')[0];
      return route.fulfill({ path: join(ROOT, 'node_modules/@tabler/icons-webfont/dist', rel) });
    }
    external.push(url);
    return route.abort();
  });
  const pg = await ctx.newPage();
  rep.watch(pg);
  await pg.goto(base + 'dist/');
  await pg.waitForFunction(booted, null, { timeout: 30000 });
  ok('dist boots to menu', (await pg.evaluate('GS')) === 'menu');
  await pg.evaluate('document.querySelector(\'#ov [data-act="play"]\').click()');
  await pg.evaluate('CD=0');
  await pg.evaluate(batch, 600);
  ok('dist plays a match', (await pg.evaluate('GS')) === 'play' && (await pg.evaluate('T')) < 115);
  ok('dist icons load', await pg.evaluate("document.fonts.check('16px tabler-icons')"));
  ok('no other external requests', external.length === 0, external);
  await ctx.close();
} finally {
  await browser.close();
  server.close();
}
process.exitCode = rep.finish() ? 0 : 1;
