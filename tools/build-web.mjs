// Builds the fast-loading web version of the game for GitHub Pages: a small page and one bundled script,
// with the artwork, music and scenery models as separate files that load only when the game needs them.
// The single-file game (tools/build-standalone.mjs) carries everything inside one ~30 MB page, which is
// right for a USB stick or an email but slow as a link. This build opens in a second or two instead.
//   node tools/build-web.mjs                 writes _site/ (index.html, game.<hash>.js, assets/)
//   node tools/build-web.mjs --out <dir>     writes somewhere else
// Pictures are resized for screens and re-encoded (WebP), with a smaller "-sm" copy that phones pick up.
// The originals in assets/ are never changed, and the single-file game keeps using them at full size.
// Music and models are copied as they are: music streams when a cue plays, models arrive after the farm
// is on screen. Needs `npm install` once (esbuild, three, sharp). Presentation only: no game rules change.
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { createRequire } from 'module';
import { ROOT, ASSETS, listFiles, check, printCheck, IMG } from './art-lib.mjs';
const require = createRequire(path.join(ROOT, 'package.json'));
let esbuild, sharp, threeDir;
try { esbuild = require('esbuild'); sharp = require('sharp'); threeDir = path.join(path.dirname(require.resolve('three')), '..'); }
catch (e) { console.error(String(e.message).split('\n')[0]); console.error('Run `npm install` in the game folder first (it fetches esbuild, three 0.170.0 and sharp).'); process.exit(1); }
const args = process.argv.slice(2), oi = args.indexOf('--out');
const OUT = path.resolve(ROOT, oi >= 0 ? args[oi + 1] : '_site');
const mb = n => (n / 1048576).toFixed(1) + ' MB';

// ---------- Script and page ----------
const plugin = { name: 'three', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(threeDir, 'build/three.module.js') }));
  b.onResolve({ filter: /^three\/addons\// }, a => ({ path: path.join(threeDir, 'examples/jsm', a.path.slice('three/addons/'.length)) }));
} };
const r = await esbuild.build({ entryPoints: [path.join(ROOT, 'js/main.js')], bundle: true, format: 'esm', minify: true, write: false, plugins: [plugin], target: 'es2022', legalComments: 'none', logLevel: 'warning' });
const js = r.outputFiles[0].text;
const jsName = `game.${crypto.createHash('sha1').update(js).digest('hex').slice(0, 10)}.js`;
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, jsName), js);

let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'css/kurrajong.css'), 'utf8');
const swap = (from, to) => { if (!html.includes(from)) throw new Error('index.html changed shape: ' + from); html = html.replace(from, () => to); };
// The stylesheet goes inline so the loading screen is styled from the first paint.
swap('<link rel="stylesheet" href="css/kurrajong.css">', `<style>\n${css}\n</style>`);
html = html.replace(/<script type="importmap">[^\n]*<\/script>\n?/, '');
// Start fetching the title painting while the script downloads (phones get the smaller copy, as js/assets.js picks it).
const big = '(min-width: 700px) and (min-height: 700px)', small = '(max-width: 699.98px), (max-height: 699.98px)';
const preload = (f, media) => `<link rel="preload" as="image" type="image/webp" fetchpriority="high" href="assets/${f}" media="${media}">`;
swap('</head>', `${preload('branding/title-panorama.webp', big)}\n${preload('branding/title-panorama-sm.webp', small)}\n</head>`);
swap('<script type="module" src="js/main.js"></script>', `<script>window.KD_BUILD=${JSON.stringify({ standalone: true, external: true, web: true })}</script>\n<script type="module" src="${jsName}"></script>`);
fs.writeFileSync(path.join(OUT, 'index.html'), html);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

// ---------- Pictures ----------
// Longest side to keep, by folder: big enough for a sharp picture on a large screen, no bigger.
const SIZES = {
  branding: { w: 2880, sm: 1600, q: 82 }, // the title painting; the living title draws it at most 2880 wide
  characters: { w: 900, sm: 600, q: 80 }, // portraits (3:4); shown at most about 600 px tall
  environments: { w: 1920, sm: 1280, q: 80 },
  events: { w: 1920, sm: 1280, q: 80 },
  seasons: { w: 1920, sm: 1280, q: 80 },
  _: { w: 1920, sm: 1280, q: 80 },
};
const res = check(listFiles()); printCheck(res);
const listed = []; let before = 0, after = 0;
const put = (rel, buf) => { const p = path.join(OUT, 'assets', rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, buf); listed.push(rel); after += buf.length; };
for (const { file } of res.ok) {
  const src = path.join(ASSETS, file), orig = fs.readFileSync(src); before += orig.length;
  if (!IMG.test(file) || /-sm\.[a-z]+$/i.test(file)) { put(file, orig); continue; }
  const s = SIZES[file.split('/')[0]] || SIZES._;
  const meta = await sharp(orig).metadata();
  const enc = w => sharp(orig).resize({ width: Math.min(w, meta.width), withoutEnlargement: true }).webp({ quality: s.q, effort: 5, smartSubsample: true }).toBuffer();
  // Keep the original when re-encoding would not make it smaller (already web-sized art).
  const out = file.replace(/\.[a-z]+$/i, '.webp'), main = await enc(s.w);
  put(out, main.length < orig.length || !/\.webp$/i.test(file) ? main : orig);
  const smFile = out.replace(/\.webp$/, '-sm.webp');
  if (meta.width > s.sm && !res.ok.some(o => o.file === smFile)) put(smFile, await enc(s.sm));
}
// Scenery models: already shrunk to web size (see assets/models/CREDITS.txt).
const modelDir = path.join(ASSETS, 'models');
if (fs.existsSync(modelDir)) for (const f of fs.readdirSync(modelDir).filter(f => f.endsWith('.glb'))) { const b = fs.readFileSync(path.join(modelDir, f)); before += b.length; put('models/' + f, b); }
// The listing tells js/assets.js exactly what exists, so it never probes for missing art (no 404s on a slow line).
fs.writeFileSync(path.join(OUT, 'assets', 'installed.json'), JSON.stringify({ generated: new Date().toISOString(), probe: false, files: listed.filter(f => !f.startsWith('models/')).sort() }, null, 1));

const first = Buffer.byteLength(html) + js.length;
console.log(`${path.relative(ROOT, OUT) || '.'}/: page + script ${mb(first)}; art, music and models ${mb(before)} -> ${mb(after)} (${listed.length} files, each loaded only when needed)`);
