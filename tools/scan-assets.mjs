// Lists the artwork actually present under assets/ and writes assets/installed.json, and warns about
// files whose names the game will not recognise. Run after adding or removing art:
//   node tools/scan-assets.mjs            (listed files are tried first; unlisted ones are still looked for)
//   node tools/scan-assets.mjs --strict   (only listed files are used; cleanest console)
import fs from 'fs'; import path from 'path';
import { ASSETS, listFiles, check, printCheck } from './art-lib.mjs';
const files = listFiles(), res = check(files);
const out = { generated: new Date().toISOString(), probe: !process.argv.includes('--strict'), files: res.ok.map(o => o.file) };
fs.writeFileSync(path.join(ASSETS, 'installed.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`${out.files.length} asset file(s) listed in assets/installed.json${out.probe ? '' : ' (strict mode)'}.`);
printCheck(res);
