// Builds dist/index.html: one self-contained HTML file you can upload anywhere
// (itch.io, Netlify, GitHub Pages, a Claude artifact). CSS and game scripts are
// inlined; three.js and the icon font come from public CDNs, pinned to the
// versions in package.json.
//   npm run build
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const pkgVersion = (name) => JSON.parse(read(`node_modules/${name}/package.json`)).version;

export function cdnUrls() {
  const three = pkgVersion('three'); // e.g. 0.128.0 -> r128
  const tabler = pkgVersion('@tabler/icons-webfont');
  return {
    three: `https://cdnjs.cloudflare.com/ajax/libs/three.js/r${three.split('.')[1]}/three.min.js`,
    tabler: `https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@${tabler}/dist/tabler-icons.min.css`,
  };
}

export function build() {
  const cdn = cdnUrls();
  let html = read('index.html');
  let n = 0;
  const swap = (re, fn) => {
    html = html.replace(re, (...m) => {
      n++;
      return fn(...m);
    });
  };
  swap(/^\s*<!-- build:cdn[^>]*-->\n/m, () => '');
  swap(
    /<link rel="stylesheet" href="node_modules\/@tabler\/icons-webfont\/dist\/tabler-icons\.min\.css" \/>/,
    () => `<link rel="stylesheet" href="${cdn.tabler}" />`,
  );
  swap(
    /<script src="node_modules\/three\/build\/three\.min\.js"><\/script>/,
    () => `<script src="${cdn.three}"></script>`,
  );
  swap(
    /<link rel="stylesheet" href="(css\/[\w.-]+\.css)" \/>/g,
    (_, p) => `<style>\n${read(p).trim()}\n    </style>`,
  );
  swap(
    /<script src="(js\/[\w.-]+\.js)"><\/script>/g,
    (_, p) =>
      `<script>\n${read(p)
        .replace(/<\/script/gi, '<\\/script')
        .trim()}\n    </script>`,
  );
  if (/node_modules\/|src="js\/|href="css\//.test(html))
    throw new Error('build: a local path was left in dist/index.html');
  mkdirSync(join(ROOT, 'dist'), { recursive: true });
  writeFileSync(join(ROOT, 'dist/index.html'), html);
  return {
    file: join(ROOT, 'dist/index.html'),
    bytes: Buffer.byteLength(html),
    replacements: n,
    cdn,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const r = build();
  console.log(`Built ${r.file} (${(r.bytes / 1024).toFixed(1)} KB)`);
  console.log(`  three.js: ${r.cdn.three}`);
  console.log(`  icons:    ${r.cdn.tabler}`);
}
