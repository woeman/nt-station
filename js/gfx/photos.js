// Where the photo textures go once they have loaded (js/gfx/phototex.js has the loading and the ground shader
// helpers). Chosen for the surface, sized to the real thing, and always multiplied into the colour the surface
// already had, so the season, the paint the player picked and the light all still show through:
//   ground     red dirt, gibber, cracked clay and banded ironstone in the terrain and paddock shaders (shared uniforms)
//   iron       galvanised corrugated on roofs, the shed and the tanks (its ridges line up with the ridged normal
//              map: 16 across 5.2 m); rusted red corrugated on the old quarters and the kennel
//   steel      riveted, rust-streaked plate over the station's plant (bores, tanks, yards, hangar), by world position
//   timber     weathered post on fence posts and yard posts, grey boards on the old quarters and the bridge
//   drums      one rusted drum for every drum in the yard (one material instead of one each)
//   gum bark   pale bark wrapped round every trunk, by world position
//   plants     spinifex hummocks and dry grass tufts as crossed cards: two draws for a few thousand plants
import * as THREE from 'three';
import { photo, loadGroundPhotos } from './phototex.js';
import { patch, rng } from './shaderlib.js';
import { PAD_GEO, CREEK, outbackAt, heightAt, bilin, distPoly, inAnyPad, nearRoad, inYard, inBuilding } from './layout.js';

// Two upright cards crossed at the stem, cut to the part of the picture the plant fills.
function cardGeo(w, h, u0, u1, v0, v1) {
  const pos = [], uv = [], nor = [];
  for (const a of [0, Math.PI / 2]) {
    const cx = Math.cos(a) * w / 2, cz = Math.sin(a) * w / 2;
    const P = [[-cx, 0, -cz, u0, v0], [cx, 0, cz, u1, v0], [cx, h, cz, u1, v1], [-cx, h, -cz, u0, v1]];
    for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(P[k][0], P[k][1], P[k][2]); uv.push(P[k][3], P[k][4]); nor.push(0, 1, 0); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
// The cards are lit like the ground they stand on (normals straight up), sway a little at the top, and take the
// season's colour: the photo gives the blades and their light and shade, the country gives the hue.
function cardMaterial(map, key, meanL, keep, gain = 1) {
  return patch(new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95, metalness: 0 }), {
    key, vHead: 'uniform float uTime, uWind; varying vec3 vIP;',
    vBegin: 'vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vIP = ip.xyz; float ph = uTime * 1.5 + ip.x * 0.13 + ip.z * 0.09; float bend = uv.y * uv.y; transformed.x += sin(ph) * 0.06 * uWind * bend; transformed.z += cos(ph * 0.8) * 0.04 * uWind * bend;',
    fHead: 'varying vec3 vIP; uniform vec3 uDry, uLush; uniform float uGreen, uCloud, uTime, uWetG;',
    fColor: `float g = clamp(uGreen + (fbm3(vIP.xz * 0.0035) - 0.5) * 0.6, 0.0, 1.0);
      vec3 hue = mix(uDry * vec3(1.1, 1.04, 0.9), uLush * vec3(0.95, 1.02, 0.9), g * ${keep < 0.5 ? '1.0' : '0.6'});
      float l = min(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) / ${meanL}, 1.7); diffuseColor.rgb = min(diffuseColor.rgb, vec3(${meanL} * 2.2)); // no sun-bleached blade may outshine the paddock: far off it would sparkle
      diffuseColor.rgb = mix(hue * l, diffuseColor.rgb * (dot(hue, vec3(0.3, 0.59, 0.11)) / ${meanL}), ${keep.toFixed(2)}) * vColor * ${gain.toFixed(2)} * (1.0 - uWetG * 0.12);
      float cs = fbm3(vIP.xz * 0.0016 + uTime * vec2(0.0045, 0.0018)); diffuseColor.rgb *= 1.0 - uCloud * 0.36 * smoothstep(0.42, 0.68, cs);`,
    fNormal: '#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif',
  });
}

export const PhotoMethods = {
  async applyPhotos() {
    const got = { ground: await loadGroundPhotos() };
    const M = this.M || {}, put = (mat, tex, { color, gain } = {}) => { if (!mat || !tex) return false; mat.map = tex; if (color !== undefined) mat.color.set(color); if (gain && mat.userData.gain) mat.userData.gain.value = gain; mat.needsUpdate = true; return true; };
    const R = 1 / 5.2;
    const [galv, galvH, red, post, grey, bridge, drum] = await Promise.all([
      photo('galv-corrugated', { repeat: [R, R] }), photo('galv-corrugated', { repeat: [R, R], rotate: Math.PI / 2 }), photo('red-corrugated', { repeat: [R, R] }),
      photo('weathered-post', { repeat: [0.3, 1] }), photo('grey-timber', { repeat: [1 / 1.6, 1 / 1.6] }), photo('grey-timber', { repeat: [2, 4] }), photo('rusted-drum', { repeat: [1 / 1.9, 1 / 0.88] }),
    ]);
    got.iron = [put(M.roof, galv, { gain: 1.9 }), put(M.zinc, galv, { gain: 1.9 }), put(M.zincOld, galv, { gain: 1.6 }), put(M.tank, galvH, { gain: 1.9 }), put(M.roofRust, red, { color: '#f2e6e0', gain: 1.35 })].filter(Boolean).length;
    got.timber = [put(M.post, post, { color: '#fff3e2' }), put(M.grey, grey, { color: '#f2ece2' }), put(this.bridgeMat, bridge, { color: '#e6dccd' })].filter(Boolean).length;
    got.drum = put(M.drum, drum, { color: '#ffffff' }) ? 1 : 0;
    const [spin, tuft] = await Promise.all([photo('spinifex', { plant: true }), photo('dry-grass-tuft', { plant: true })]);
    got.cards = this.buildCards(spin, tuft);
    this.photoCount = got; return got;
  },

  // Spinifex on the desert and red-soil country and out past the northern fence; dry grass tufts where a third of
  // the modelled tussocks used to stand (4 triangles each instead of 72). If a picture is missing, the modelled
  // tussocks are built after all.
  buildCards(spin, tuft) {
    const low = this.low, r = rng(5150), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const place = (geo, mat, list) => {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach(([x, z, sc, b = 1], i) => { q.setFromAxisAngle(up, r() * 6.283); m4.compose(v.set(x, heightAt(x, z) - 0.04, z), q, s.set(sc, sc * (0.85 + r() * 0.3), sc)); im.setMatrixAt(i, m4); im.setColorAt(i, col.setScalar(b)); });
      im.castShadow = false; im.receiveShadow = true; im.computeBoundingSphere(); this.scene.add(im); return im;
    };
    const out = { spinifex: 0, tufts: 0 };
    const T = this.cover && this.cover.tuft;
    if (T && tuft) { this.tuftCards = place(cardGeo(1.25, 1.2, 0.04, 0.96, 0.03, 0.97), cardMaterial(tuft, 'tuftcard', '0.156', 0.3), T.list.map(([x, z, sc, , , b]) => [x, z, sc * 1.05, b])); this.tuftCards.userData.scar = 'grass'; out.tufts = T.list.length; }
    else if (T) T.model();
    if (spin) {
      const spots = [], free = (x, z) => !nearRoad(x, z, 5) && !inYard(x, z, 0.4) && !inBuilding(x, z, 2) && distPoly(x, z, CREEK) > 14;
      // Inside the spinifex and red-soil paddocks (cattle leave it alone, so it stands whatever the feed).
      for (const [id, n] of [['desert', low ? 260 : 620], ['jumpup', low ? 90 : 220], ['turkey', low ? 70 : 170]]) { const c = PAD_GEO[id]; if (!c) continue; for (let i = 0; i < n; i++) { const [x, z] = bilin(c, 0.02 + r() * 0.96, 0.02 + r() * 0.96); if (free(x, z)) spots.push([x, z, 1.1 + r() * 1.3, 0.8 + r() * 0.35]); } }
      // And out in the edge country, thickening to the north.
      for (let i = 0, n = low ? 500 : 1400, tries = 0; i < n && tries < n * 8; tries++) { const x = (r() - 0.5) * 1500, z = -150 - r() * 760, ob = outbackAt(x, z); if (ob < 0.25 || r() > ob * 1.1 || inAnyPad(x, z, -2) || !free(x, z)) continue; spots.push([x, z, 1.2 + r() * 1.6, 0.8 + r() * 0.35]); i++; }
      if (this.spinModel && this.spinModel.isObject3D) this.spinModel.visible = false; // the cards stand where the modelled hummocks stood
      this.spinCards = place(cardGeo(1.5, 1.0, 0.05, 0.97, 0.1, 0.74), cardMaterial(spin, 'spincard', '0.216', 0.78, 0.62), spots); out.spinifex = spots.length;
    }
    return out;
  },
};
