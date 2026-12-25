// Shared helpers for the browser tests (plain Node scripts using the Playwright library).
// Browser: Playwright's Chromium (`npx playwright install chromium`), or set CHROME_PATH
// to use an installed Chrome, e.g. CHROME_PATH="/usr/bin/google-chrome".
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { ROOT, serve } from '../tools/serve.mjs';

export { ROOT };
export const SHOTS = join(ROOT, 'tests', 'shots');
mkdirSync(SHOTS, { recursive: true });

// Software WebGL so the tests also run on machines/CI without a GPU.
const ARGS = [
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
  '--autoplay-policy=no-user-gesture-required',
];

export async function launch() {
  return chromium.launch({
    headless: process.env.HEADED ? false : true,
    executablePath: process.env.CHROME_PATH || undefined,
    args: ARGS,
  });
}

export async function startServer() {
  const server = await serve({ port: 0 });
  return { server, base: `http://127.0.0.1:${server.address().port}/` };
}

const NOISE = [
  'GPU stall',
  'software WebGL',
  'GroupMarkerNotSet',
  'Automatic fallback',
  'favicon.ico',
];

export function makeReport(title) {
  const results = [];
  const errors = [];
  return {
    ok(name, cond, info) {
      results.push({ name, pass: !!cond });
      const extra =
        info === undefined ? '' : '  ' + (typeof info === 'string' ? info : JSON.stringify(info));
      console.log((cond ? 'PASS ' : 'FAIL ') + name + extra);
    },
    watch(page, tag = '') {
      const pre = tag ? tag + ' ' : '';
      page.on('pageerror', (e) => errors.push(pre + 'pageerror: ' + e.message));
      page.on('console', (m) => {
        if (m.text().startsWith('Failed to load resource')) return; // reported with its URL below
        if (m.type() === 'error' || m.type() === 'warning')
          errors.push(pre + 'console.' + m.type() + ': ' + m.text());
      });
      page.on('response', (r) => {
        if (r.status() >= 400) errors.push(pre + 'HTTP ' + r.status() + ' ' + r.url());
      });
    },
    finish() {
      const real = errors.filter((e) => !NOISE.some((n) => e.includes(n)));
      const failed = results.filter((r) => !r.pass);
      console.log(`\n${title}: console/page errors: ${real.length}`);
      real.slice(0, 30).forEach((e) => console.log('   ' + e));
      console.log(`${title}: ${results.length - failed.length} passed, ${failed.length} failed`);
      failed.forEach((f) => console.log('   FAILED: ' + f.name));
      return failed.length === 0 && real.length === 0;
    },
  };
}

// Runs n game frames synchronously (16.7 ms each) without drawing, so tests are fast
// and do not depend on the real frame rate.
export function batch(n) {
  const rafO = window.requestAnimationFrame;
  const rO = R.render;
  window.requestAnimationFrame = () => 0;
  R.render = () => {};
  let t = performance.now() + 5000;
  try {
    for (let i = 0; i < n; i++) {
      t += 16.7;
      loop(t);
    }
  } finally {
    window.requestAnimationFrame = rafO;
    R.render = rO;
  }
  return GS;
}

export const booted = () =>
  typeof GS !== 'undefined' && GS === 'menu' && !document.getElementById('boot');
