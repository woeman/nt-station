// Lightens a Meshy model for smooth play (used on 2026-12-04 for saltbush, boulders and red gum).
//   npm i --no-save @gltf-transform/core@4 @gltf-transform/functions@4 @gltf-transform/extensions@4 meshoptimizer sharp
//   node tools/lighten-model.mjs <in.glb> <out.glb> <target triangles> [sloppy|textured]
// Default and sloppy: bake the texture into vertex colours, merge UV seams, simplify (sloppy = by shape only, for
// shrubs made of loose shards). textured: keep the texture and simplify by shape (the red gum).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, prune, quantize } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
const [,, src, dst, target] = process.argv;
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(src);
if (process.argv[5] === 'textured') {
  // keep UVs and texture; collapse by shape (Meshy's UV seams stop the careful simplifier)
  await doc.transform(dequantize());
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const pos = p.getAttribute('POSITION').getArray(), I = new Uint32Array(p.getIndices().getArray());
    const [S] = MeshoptSimplifier.simplifySloppy(I, pos, 3, null, Math.round(+target * 3), 1);
    p.setIndices(doc.createAccessor().setType('SCALAR').setArray(pos.length / 3 > 65535 ? S : new Uint16Array(S)).setBuffer(doc.getRoot().listBuffers()[0]));
  }
  await doc.transform(prune(), quantize());
  await io.write(dst, doc); console.log(src.split('/').pop(), 'simplified, texture kept'); process.exit(0);
}
await doc.transform(dequantize());
const root = doc.getRoot();
let before = 0, after = 0;
for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) {
  const mat = p.getMaterial(), tex = mat && mat.getBaseColorTexture();
  const img = await sharp(Buffer.from(tex.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = img.info, px = img.data;
  const pos = p.getAttribute('POSITION').getArray(), uv = p.getAttribute('TEXCOORD_0').getArray();
  const I = p.getIndices().getArray(); before += I.length / 3;
  const n = pos.length / 3, q = 1e4, map = new Map(), remap = new Uint32Array(n), P = [], C = [], cnt = [];
  for (let i = 0; i < n; i++) {
    const key = Math.round(pos[i * 3] * q) + ',' + Math.round(pos[i * 3 + 1] * q) + ',' + Math.round(pos[i * 3 + 2] * q);
    let j = map.get(key); if (j === undefined) { j = P.length / 3; map.set(key, j); P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); C.push(0, 0, 0); cnt.push(0); }
    remap[i] = j;
    // average a 3x3 patch of texels around the UV so one vertex does not pick a speck
    let r = 0, g = 0, b = 0, k = 0; const u = uv[i * 2] - Math.floor(uv[i * 2]), v = uv[i * 2 + 1] - Math.floor(uv[i * 2 + 1]);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = Math.min(W - 1, Math.max(0, Math.round(u * (W - 1)) + dx)), y = Math.min(H - 1, Math.max(0, Math.round(v * (H - 1)) + dy)), o = (y * W + x) * 3; r += px[o]; g += px[o + 1]; b += px[o + 2]; k++; }
    C[j * 3] += r / k; C[j * 3 + 1] += g / k; C[j * 3 + 2] += b / k; cnt[j]++;
  }
  // texels are sRGB; glTF vertex colours are linear
  const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const Pf = new Float32Array(P), Cf = new Float32Array(C.length);
  for (let j = 0; j < cnt.length; j++) for (let c = 0; c < 3; c++) Cf[j * 3 + c] = lin(C[j * 3 + c] / cnt[j]);
  const I2 = new Uint32Array(I.length); for (let t = 0; t < I.length; t++) I2[t] = remap[I[t]];
  const [S] = process.argv[5] === "sloppy" ? MeshoptSimplifier.simplifySloppy(I2, Pf, 3, null, Math.round(+target * 3), 1) : MeshoptSimplifier.simplify(I2, Pf, 3, Math.round(+target * 3), 0.05, []);
  // compact
  const used = new Map(), P3 = [], C3 = [], I3 = new Uint32Array(S.length);
  for (let t = 0; t < S.length; t++) { let j = used.get(S[t]); if (j === undefined) { j = P3.length / 3; used.set(S[t], j); P3.push(Pf[S[t] * 3], Pf[S[t] * 3 + 1], Pf[S[t] * 3 + 2]); C3.push(Cf[S[t] * 3], Cf[S[t] * 3 + 1], Cf[S[t] * 3 + 2]); } I3[t] = j; }
  after += I3.length / 3;
  const buf = root.listBuffers()[0];
  p.setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(P3)).setBuffer(buf));
  p.setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setArray(new Float32Array(C3)).setBuffer(buf));
  for (const s of ['TEXCOORD_0', 'NORMAL', 'TANGENT']) p.setAttribute(s, null);
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(P3.length / 3 > 65535 ? I3 : new Uint16Array(I3)).setBuffer(buf));
  mat.setBaseColorTexture(null).setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null);
}
await doc.transform(prune());
await io.write(dst, doc);
console.log(src.split('/').pop(), before, '->', after);
