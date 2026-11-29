// Embeds the artwork in assets/ into a standalone Bullwaddy Station HTML file, so the single file carries
// its pictures (and, unless --no-audio, its sound). No dependencies; Node 18+.
//   node tools/embed-art.mjs "Bullwaddy Station.html"                 (writes the file in place)
//   node tools/embed-art.mjs in.html out.html [--no-audio] [--loose]
// --loose: the file also looks for loose art in an assets/ folder beside it (handy while trying out pictures).
import fs from 'fs';
import { listFiles, check, printCheck, embedMap, inject } from './art-lib.mjs';
const args = process.argv.slice(2), flags = args.filter(a => a.startsWith('--')), [inp, outp = inp] = args.filter(a => !a.startsWith('--'));
if (!inp) { console.log('Usage: node tools/embed-art.mjs <standalone.html> [out.html] [--no-audio] [--loose]'); process.exit(1); }
const res = check(listFiles()); printCheck(res);
const { map, bytes } = embedMap(res.ok.map(o => o.file), { audio: !flags.includes('--no-audio') });
const html = inject(fs.readFileSync(inp, 'utf8'), map, { standalone: true, external: flags.includes('--loose') });
fs.writeFileSync(outp, html);
const mb = n => (n / 1048576).toFixed(1) + ' MB';
console.log(`Embedded ${Object.keys(map).length} file(s), ${mb(bytes)} of art; ${outp} is now ${mb(Buffer.byteLength(html))}.`);
if (Buffer.byteLength(html) > 15.5 * 1048576) console.log('Note: over about 16 MB the file is too big to publish as a hosted page. Use smaller WebP files (quality 80 to 85).');
