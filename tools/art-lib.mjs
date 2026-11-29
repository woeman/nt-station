// Shared helpers for the art tools: find artwork under assets/, check names against the manifest,
// and embed artwork into a standalone HTML file. Node 18+, no dependencies.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
globalThis.innerWidth ??= 1440; globalThis.innerHeight ??= 900;
export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ASSETS = path.join(ROOT, 'assets');
const { MANIFEST, NOT_HERE } = await import(new URL('../js/assets.js', import.meta.url).href);
export { MANIFEST };
export const IMG = /\.(webp|png|jpe?g)$/i, AUD = /\.(ogg|mp3)$/i;
const MIME = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', ogg: 'audio/ogg', mp3: 'audio/mpeg' };

export function listFiles(root = ASSETS) {
  const out = [];
  (function walk(d) { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (IMG.test(e.name) || AUD.test(e.name)) out.push(path.relative(root, p).split(path.sep).join('/')); } })(root);
  // Pictures left over from Kurrajong Downs that the station never shows are left out of every build.
  return out.filter(f => !(NOT_HERE && NOT_HERE.test(f))).sort();
}
// Which manifest entry a file belongs to, or null. Accepts the -sm small variant.
export function entryFor(file) {
  const base = file.replace(/\.[a-z0-9]+$/i, '').replace(/-sm$/, '');
  return Object.values(MANIFEST).find(e => e.file === base) || null;
}
// A friendly guess at what a misnamed file was meant to be ("Marg Kelly.PNG" -> characters/marg.webp).
export function suggest(file) {
  const norm = s => s.toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '');
  const n = norm(path.basename(file)), dir = file.split('/')[0]; let best = null, bestScore = 0;
  for (const e of Object.values(MANIFEST)) {
    const k = norm(path.basename(e.file)); if (!(n === k || (k.length >= 3 && n.includes(k)))) continue;
    const score = k.length + (n === k ? 50 : 0) + (e.file.startsWith(dir + '/') ? 100 : 0);
    if (score > bestScore) { best = e; bestScore = score; }
  }
  return best;
}
export function check(files) {
  const ok = [], bad = [];
  for (const f of files) {
    const e = entryFor(f), lowerExt = /\.(webp|png|jpe?g|ogg|mp3)$/.test(f);
    if (e && lowerExt && (!!e.audio === AUD.test(f))) ok.push({ file: f, key: e.key }); else bad.push({ file: f, hint: suggest(f) });
  }
  return { ok, bad };
}
export function printCheck({ ok, bad }) {
  for (const b of bad) console.log(`  not recognised: assets/${b.file}${b.hint ? `  (did you mean assets/${b.hint.file}.webp?)` : ''}`);
  const chars = Object.values(MANIFEST).filter(e => /^character:[a-z]+$/.test(e.key));
  const have = new Set(ok.map(o => o.key));
  console.log(`  ${ok.length} recognised file(s); character portraits present: ${chars.filter(c => have.has(c.key)).length} of ${chars.length}`);
}
// Build the embedded art map { "characters/marg.webp": "data:image/webp;base64,..." }.
export function embedMap(files, { audio = true } = {}) {
  const map = {}; let bytes = 0;
  for (const f of files) {
    if (!audio && AUD.test(f)) continue;
    const ext = f.split('.').pop().toLowerCase(), buf = fs.readFileSync(path.join(ASSETS, f));
    map[f] = `data:${MIME[ext]};base64,${buf.toString('base64')}`; bytes += buf.length;
  }
  return { map, bytes };
}
// Put the art map and build flags into a page. Works on a fresh build or an existing standalone file.
export function inject(html, map, build) {
  const json = JSON.stringify(map).replace(/</g, '\\u003c');
  const block = `<script type="application/json" id="kd-art">${json}</script>`;
  const flags = `<script>window.KD_BUILD=${JSON.stringify(build)}</script>`;
  html = html.replace(/<script type="application\/json" id="kd-art">[\s\S]*?<\/script>/, () => block);
  html = html.replace(/<script>window\.KD_BUILD=[^<]*<\/script>/, () => flags);
  if (!html.includes('id="kd-art"')) html = html.replace('<script type="module">', () => block + '\n' + flags + '\n<script type="module">');
  if (!html.includes('id="kd-art"')) throw new Error('Could not find the game script in this HTML file.');
  return html;
}
