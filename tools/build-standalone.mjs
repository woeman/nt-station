// Builds the single-file game: every script, the stylesheet, Three.js and the artwork in assets/
// in one HTML file that runs from disk, a USB stick or a hosted page. Needs `npm install` once.
//   node tools/build-standalone.mjs                writes dist/Bullwaddy Station.html
//   node tools/build-standalone.mjs --no-audio     leaves recordings out (smaller file)
//   node tools/build-standalone.mjs --no-models    leaves the sculpted scenery models out (procedural shapes only)
//   node tools/build-standalone.mjs --loose        the file also looks for loose art in an assets/ folder
//                                                  beside it (handy while trying out new pictures)
// To add art to an existing single file without rebuilding, use tools/embed-art.mjs.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
import { ROOT, listFiles, check, printCheck, embedMap, inject } from './art-lib.mjs';
const require = createRequire(path.join(ROOT, 'package.json'));
let esbuild, threeDir;
try { esbuild = require('esbuild'); threeDir = path.join(path.dirname(require.resolve('three')), '..'); }
catch (e) { console.error(String(e.message).split('\n')[0]); console.error('Run `npm install` in the game folder first (it fetches esbuild and three 0.170.0).'); process.exit(1); }
const flags = process.argv.slice(2);
const plugin = { name: 'three', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(threeDir, 'build/three.module.js') }));
  b.onResolve({ filter: /^three\/addons\// }, a => ({ path: path.join(threeDir, 'examples/jsm', a.path.slice('three/addons/'.length)) }));
} };
const r = await esbuild.build({ entryPoints: [path.join(ROOT, 'js/main.js')], bundle: true, format: 'esm', minify: true, write: false, plugins: [plugin], target: 'es2022', legalComments: 'none', logLevel: 'warning' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'css/kurrajong.css'), 'utf8');
const swap = (from, to) => { if (!html.includes(from)) throw new Error('index.html changed shape: ' + from); html = html.replace(from, () => to); };
swap('<link rel="stylesheet" href="css/kurrajong.css">', `<style>\n${css}\n</style>`);
html = html.replace(/<script type="importmap">[^\n]*<\/script>\n?/, '');
swap('<script type="module" src="js/main.js"></script>', `<script type="module">\n${js}\n</script>`);
const res = check(listFiles()); printCheck(res);
const { map, bytes } = embedMap(res.ok.map(o => o.file), { audio: !flags.includes('--no-audio') });
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
const mb = n => (n / 1048576).toFixed(1) + ' MB';
let out = inject(html, map, { standalone: true, external: flags.includes('--loose') });
// Sculpted scenery models (assets/models/*.glb, see js/gfx/models.js) go in their own block.
const modelDir = path.join(ROOT, 'assets', 'models'), models = {};
if (!flags.includes('--no-models') && fs.existsSync(modelDir)) for (const f of fs.readdirSync(modelDir).filter(f => f.endsWith('.glb')).sort()) models[f.replace(/\.glb$/, '')] = fs.readFileSync(path.join(modelDir, f)).toString('base64');
if (Object.keys(models).length) out = out.replace('<script type="module">', () => `<script type="application/json" id="kd-models">${JSON.stringify(models)}</script>\n<script type="module">`);
console.log(`  ${Object.keys(models).length} scenery model(s) embedded: ${Object.keys(models).join(', ') || 'none'}`);
fs.writeFileSync(path.join(ROOT, 'dist', 'Bullwaddy Station.html'), out);
console.log(`dist/Bullwaddy Station.html: ${mb(Buffer.byteLength(out))} (${Object.keys(map).length} art file(s) embedded, ${mb(bytes)})`);
if (Buffer.byteLength(out) > 15.5 * 1048576) console.log('Note: over about 16 MB the file is too big to publish as a hosted page. Use smaller WebP files (quality 80 to 85).');
