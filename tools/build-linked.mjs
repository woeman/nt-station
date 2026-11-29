// Builds the linked farm's simulation (js/linked/adapter.js: the game's rules, the hub adapter and the
// autopilot, with no screen code) as one ES module for the OzBot hub to load.
//   node tools/build-linked.mjs [--out <file>]     writes dist/kd-linked.mjs
// The hub keeps a copy as vendor/kd-linked.mjs. Needs `npm install` once (esbuild).
import path from 'path'; import { createRequire } from 'module';
import { ROOT } from './art-lib.mjs';
const esbuild = createRequire(path.join(ROOT, 'package.json'))('esbuild');
const args = process.argv.slice(2), oi = args.indexOf('--out');
const out = path.resolve(ROOT, oi >= 0 ? args[oi + 1] : 'dist/kd-linked.mjs');
await esbuild.build({ entryPoints: [path.join(ROOT, 'js/linked/adapter.js')], bundle: true, format: 'esm', outfile: out, target: 'es2022', legalComments: 'none', logLevel: 'info',
  banner: { js: '// Kurrajong Downs, linked simulation. Built from woeman/kurrajong-downs by tools/build-linked.mjs. Do not edit here.' } });
