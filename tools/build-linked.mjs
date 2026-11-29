// Builds the linked station's simulation (js/linked/adapter.js: the game's rules, the hub adapter and the
// autopilot, with no screen code) as one ES module for the OzBot hub to load.
//   node tools/build-linked.mjs [--out <file>]     writes dist/station-linked.mjs
// The hub keeps a copy as vendor/station-linked.mjs. Needs `npm install` once (esbuild).
import path from 'path'; import { createRequire } from 'module';
import { ROOT } from './art-lib.mjs';
const esbuild = createRequire(path.join(ROOT, 'package.json'))('esbuild');
const args = process.argv.slice(2), oi = args.indexOf('--out');
const out = path.resolve(ROOT, oi >= 0 ? args[oi + 1] : 'dist/station-linked.mjs');
await esbuild.build({ entryPoints: [path.join(ROOT, 'js/linked/adapter.js')], bundle: true, format: 'esm', outfile: out, target: 'es2022', legalComments: 'none', logLevel: 'info',
  banner: { js: '// Bullwaddy Station, linked simulation. Built from woeman/nt-station by tools/build-linked.mjs. Do not edit here.' } });
