// Atmosphere: smoke over a burning paddock, floodwater on Coolibah Creek, dry-season dust, willy-willies and
// the steam off the ground after wet-season rain, all driven by the simulation's state or by the scene an event
// is staging. Also camera flights and still snapshots of the station for reports.
import * as THREE from 'three';
import { WU, rng } from './shaderlib.js';
import { PAD_GEO, CREEK, heightAt, bilin, smooth, distPoly } from './layout.js';

// Soft round particles sized in world units, faded by distance.
function softPoints(n, colour, { additive = false, opacity = 1 } = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aTint', new THREE.BufferAttribute(new Float32Array(n), 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uCol: { value: new THREE.Color(colour) }, uCol2: { value: new THREE.Color(colour) }, uOp: { value: opacity }, uScale: { value: 600 }, uLight: { value: 1 } },
    vertexShader: `attribute float aSize, aAlpha, aTint; varying float vA, vT; uniform float uScale;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(512.0, aSize * uScale / max(1.0, -mv.z)); vA = aAlpha * (1.0 - smoothstep(1400.0, 2600.0, -mv.z)); vT = aTint; }`,
    fragmentShader: `uniform vec3 uCol, uCol2; uniform float uOp, uLight; varying float vA, vT;
      void main(){ vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0; if (d > 1.0) discard; float a = (1.0 - d) * (1.0 - d) * vA * uOp; gl_FragColor = vec4(mix(uCol, uCol2, vT) * uLight, a); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.visible = false; p.renderOrder = 5;
  return p;
}

export const AtmosMethods = {
  buildAtmos() {
    const r = this.atmosRng = rng(4242);
    this.atmos = { fire: 0, flood: 0, dust: 0, devil: 0, mist: 0, scene: null };
    // Smoke from a paddock fire: a leaning column that spreads as it rises, lit orange from below.
    const SN = this.low ? 120 : 260; this.smoke = softPoints(SN, '#6b655d', { opacity: 0.82 }); this.smoke.material.uniforms.uCol2.value.set('#c8703a');
    this.smokeP = Array.from({ length: SN }, () => ({ age: r() * 1, life: 0.6 + r() * 0.5, seed: r() }));
    this.ember = softPoints(this.low ? 30 : 70, '#ff8a3c', { additive: true, opacity: 0.9 }); this.emberP = Array.from({ length: this.ember.geometry.attributes.position.count }, () => ({ x: (r() - 0.5) * 110, z: (r() - 0.5) * 90, s: 1.6 + r() * 3.2, f: r() * 6 }));
    this.scene.add(this.smoke, this.ember);
    this.fireAt = new THREE.Vector3(-120, heightAt(-120, -110) + 6, -110); this.monthFire = 0;
    // Floodwater across Coolibah Creek: one sheet at a fixed level, so higher ground stands out of it naturally.
    const fc = PAD_GEO.coolibah; let lo = 1e9, sum = 0, k = 0; for (let u = 0; u <= 1; u += 0.1) for (let v = 0; v <= 1; v += 0.1) { const [x, z] = bilin(fc, u, v), h = heightAt(x, z); lo = Math.min(lo, h); sum += h; k++; }
    const fg = new THREE.PlaneGeometry(260, 230, 1, 1); fg.rotateX(-Math.PI / 2);
    this.floodMat = this.waterMat.clone(); this.floodMat.uniforms = { ...this.waterMat.uniforms, uDeep: { value: new THREE.Color('#5f4f37') }, uMud: { value: new THREE.Color('#7c6647') } };
    this.flood = new THREE.Mesh(fg, this.floodMat); this.flood.position.set(-150, sum / k - 0.2, 20); this.flood.visible = false; this.floodY = sum / k + 2.8; this.scene.add(this.flood);
    // Drought dust: a sparse, slow haze low over the paddocks.
    const DN = this.low ? 90 : 220; this.haze = softPoints(DN, '#c7a57a', { opacity: 0.22 }); this.haze.material.uniforms.uCol2.value.set('#a8805a');
    this.hazeP = Array.from({ length: DN }, () => ({ x: (r() - 0.5) * 620, z: (r() - 0.5) * 560, y: 2 + r() * 16, s: 40 + r() * 70, v: 0.6 + r() * 0.8, t: r() }));
    this.scene.add(this.haze);
    // A willy-willy: a twisting column of dust that wanders across the red country in the hot months.
    const VN = this.low ? 50 : 120; this.devil = softPoints(VN, '#c9a67c', { opacity: 0.5 }); this.devilP = Array.from({ length: VN }, (_, i) => ({ h: i / VN, a: r() * 6.28, s: 3 + r() * 5 })); this.devilPos = new THREE.Vector3(120, 0, -110); this.scene.add(this.devil);
    // Steam and low mist along the creek line on a wet-season morning, and under heavy rain.
    const MN = this.low ? 70 : 170; this.mist = softPoints(MN, '#dfe3e2', { opacity: 0.35 }); this.mist.material.uniforms.uCol2.value.set('#c9ced0');
    this.mistP = []; let tries = 0;
    while (this.mistP.length < MN && tries++ < 4000) { const i = Math.floor(r() * (CREEK.length - 1)), f = r(), [ax, az] = CREEK[i], [bx, bz] = CREEK[i + 1]; const x = ax + (bx - ax) * f + (r() - 0.5) * 140, z = az + (bz - az) * f + (r() - 0.5) * 140; const d = distPoly(x, z, CREEK); if (d > 110 || Math.abs(x) > 600 || Math.abs(z) > 600) continue; this.mistP.push({ x, z, y: heightAt(x, z) + 1.5 + r() * 3, s: 34 + r() * 50, d, ph: r() * 6.28 }); }
    this.scene.add(this.mist);
    this.restTod = 16.2;
  },
  pointScale() { const h = this.renderer.domElement.clientHeight || innerHeight; return h * 0.5 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov) * 0.5); },

  // The event being staged, or null.
  setScene(name) { this.atmos.scene = name || null; },

  // State-driven atmosphere from the station: a failed wet, country still smoking, floodwater and the build-up's heat.
  syncAtmos(S) {
    const t = S.t, m = (2 + t) % 12;
    const rain = S.climate.rain || [], last = rain.length ? rain[rain.length - 1] : 0, wet = [11, 0, 1, 2, 3].includes(m);
    // A paddock that burnt last month still smokes a little. Coolibah Creek goes under after a very big month of rain.
    const smoking = S.paddocks.find(p => (p.owned || p.leased) && t - (p.fireT ?? -99) === 1 && this.pads[p.id]);
    if (smoking && !this.anim) { const c = this.pads[smoking.id].center; this.fireAt.set(c.x - 30, c.y + 4, c.z); }
    this.state = { drought: S.mods.drought > t, burntFresh: !!smoking, flood: wet && last > 190 ? Math.min(1, 0.45 + (last - 190) / 160) : 0, dam: S.climate.dam, month: m, summer: [9, 10, 11, 0].includes(m), steam: wet && last > 60 };
  },
  updateAtmos(dt, T) {
    const A = this.atmos, st = this.state || {}, sc = A.scene, h = ((this.tod % 24) + 24) % 24, day = smooth(6, 8, h) * (1 - smooth(18, 20, h));
    const ease = (k, to, rate) => k + (to - k) * Math.min(1, dt * rate);
    A.fire = ease(A.fire, sc === 'fire' ? 1 : this.monthFire > 0.02 ? this.monthFire : st.burntFresh ? 0.16 : 0, this.monthFire > 0.02 ? 2.2 : 0.9);
    A.flood = ease(A.flood, sc === 'flood' ? 1 : st.flood || 0, 0.7);
    const ds = this.wxA ? this.wxA.dust : 0, heat = this.wxA ? this.wxA.heat : 0;
    A.dust = ease(A.dust, (st.drought ? 0.9 : 0) + this.dryness * 0.5 + (sc === 'drought' ? 0.6 : 0) + ds * 1.6, 0.6);
    A.devil = ease(A.devil, (st.drought || this.dryness > 0.45 || heat > 0.55) && (st.summer || heat > 0.4) && day > 0.5 && ds < 0.3 ? 1 : 0, 0.5);
    A.mist = ease(A.mist, st.steam && h > 5.5 && h < 8.5 ? 0.7 : this.rain > 0.4 ? 0.45 : 0, 0.5);
    const scale = this.pointScale(), sun = 0.25 + 0.75 * day;
    for (const p of [this.smoke, this.ember, this.haze, this.devil, this.mist]) p.material.uniforms.uScale.value = scale;
    // Smoke
    this.smoke.visible = A.fire > 0.01; this.ember.visible = A.fire > 0.3 && (h > 17 || h < 7 || sc === 'fire');
    if (this.smoke.visible) {
      const pa = this.smoke.geometry.attributes, F = this.fireAt, wind = 26 + 10 * Math.sin(T * 0.1);
      this.smokeP.forEach((q, i) => {
        q.age += dt * 0.055 / q.life; if (q.age > 1) { q.age -= 1; q.seed = this.atmosRng(); }
        const a = q.age, rise = a * 210 + a * a * 60, spread = 40 + a * 160;
        // A fire front across a paddock, its smoke leaning hard downwind and spreading as it climbs.
        const x = F.x + (q.seed - 0.5) * 120 * (0.55 + a) + a * wind * 7 + a * a * wind * 11, z = F.z + Math.sin(q.seed * 40) * spread * 0.5 + a * 90, y = F.y + rise * (0.85 + 0.3 * Math.sin(q.seed * 17));
        pa.position.setXYZ(i, x, y, z); pa.aSize.setX(i, 26 + a * 150); pa.aAlpha.setX(i, A.fire * Math.min(1, a * 8) * Math.pow(1 - a, 0.7) * 0.85); pa.aTint.setX(i, Math.max(0, 1 - a * 7) * 0.8);
      });
      pa.position.needsUpdate = pa.aSize.needsUpdate = pa.aAlpha.needsUpdate = pa.aTint.needsUpdate = true;
      this.smoke.material.uniforms.uLight.value = 0.45 + 0.55 * sun;
      const ea = this.ember.geometry.attributes;
      this.emberP.forEach((q, i) => { const f = 0.5 + 0.5 * Math.sin(T * (3 + q.f) + q.f * 9); ea.position.setXYZ(i, F.x + q.x, heightAt(F.x + q.x, F.z + q.z) + 2 + f * 3, F.z + q.z); ea.aSize.setX(i, q.s * (0.6 + 0.6 * f)); ea.aAlpha.setX(i, A.fire * (0.35 + 0.65 * f)); });
      ea.position.needsUpdate = ea.aSize.needsUpdate = ea.aAlpha.needsUpdate = true;
    }
    // Flood
    this.flood.visible = A.flood > 0.01;
    if (this.flood.visible) this.flood.position.y = this.floodY - 3 + A.flood * 3;
    // Dust haze
    this.haze.visible = A.dust > 0.05;
    if (this.haze.visible) {
      const pa = this.haze.geometry.attributes, w = (6 + 6 * this.U.wind.value) * (1 + ds * 5), lift = 1 + ds * 2.5, grow = 1 + ds * 0.9;
      this.haze.material.uniforms.uOp.value = 0.22 + ds * 0.38;
      this.hazeP.forEach((q, i) => { q.x += dt * w * q.v; if (q.x > 320) q.x -= 640; const y = heightAt(q.x, q.z) + q.y * lift; pa.position.setXYZ(i, q.x, y, q.z); pa.aSize.setX(i, q.s * grow); pa.aAlpha.setX(i, Math.min(1.6, A.dust) * (0.5 + 0.5 * Math.sin(T * 0.2 + q.t * 9))); pa.aTint.setX(i, q.t); });
      pa.position.needsUpdate = pa.aSize.needsUpdate = pa.aAlpha.needsUpdate = pa.aTint.needsUpdate = true;
      this.haze.material.uniforms.uLight.value = 0.35 + 0.75 * sun;
    }
    // Dust devil
    this.devil.visible = A.devil > 0.02;
    if (this.devil.visible) {
      const D = this.devilPos; D.x = 120 + Math.sin(T * 0.017) * 70; D.z = -110 + Math.sin(T * 0.023 + 1) * 50; const base = heightAt(D.x, D.z);
      const pa = this.devil.geometry.attributes;
      this.devilP.forEach((q, i) => { q.a += dt * (3.2 - q.h * 1.6); const rad = 1.5 + q.h * q.h * 14, y = base + q.h * 46; pa.position.setXYZ(i, D.x + Math.cos(q.a) * rad + q.h * 6, y, D.z + Math.sin(q.a) * rad); pa.aSize.setX(i, q.s + q.h * 8); pa.aAlpha.setX(i, A.devil * (1 - q.h) * 0.55 * (0.6 + 0.4 * Math.sin(T * 0.4))); });
      pa.position.needsUpdate = pa.aSize.needsUpdate = pa.aAlpha.needsUpdate = true;
    }
    // Mist
    this.mist.visible = A.mist > 0.03;
    if (this.mist.visible) {
      const pa = this.mist.geometry.attributes;
      this.mistP.forEach((q, i) => { pa.position.setXYZ(i, q.x + Math.sin(T * 0.05 + q.ph) * 6, q.y, q.z); pa.aSize.setX(i, q.s); pa.aAlpha.setX(i, A.mist * (1 - q.d / 110) * (0.6 + 0.4 * Math.sin(T * 0.1 + q.ph))); pa.aTint.setX(i, q.ph / 6.28); });
      pa.position.needsUpdate = pa.aSize.needsUpdate = pa.aAlpha.needsUpdate = pa.aTint.needsUpdate = true;
      this.mist.material.uniforms.uLight.value = 0.3 + 0.75 * sun;
    }
    // The grade: heat shimmer at summer midday, a lifted, cooler image in mist, warm haze in dust, orange cast under smoke.
    if (this.grade) {
      const G = this.grade.uniforms, noon = smooth(10, 13, h) * (1 - smooth(15.5, 18, h));
      const noon2 = smooth(9.5, 12.5, h) * (1 - smooth(16, 18.5, h));
      G.uHeat.value = ease(G.uHeat.value, this.rain > 0.05 ? 0 : Math.max(st.summer ? (0.4 + this.dryness) * noon : 0, heat * 1.7 * noon2), 0.5);
      G.uMist.value = A.mist * 0.6; G.uDust.value = Math.min(1, A.dust * 0.7 + ds * 0.5); G.uSmoke.value = A.fire * (sc === 'fire' ? 1 : 0.3); G.uTime.value = T;
    }
  },

  // ---------- Camera ----------
  flyTo(pos, target, dur = 2, { slow = false } = {}) {
    const p1 = new THREE.Vector3(...[].concat(pos.x !== undefined ? [pos.x, pos.y, pos.z] : pos)), t1 = new THREE.Vector3(...[].concat(target.x !== undefined ? [target.x, target.y, target.z] : target));
    this.focusAnim = null; this.orbit = false;
    if (this.reduced) dur = 0; // Reduce motion: cut, never fly
    if (!dur) { this.camera.position.copy(p1); this.controls.target.copy(t1); this.flyAnim = null; this.drift = slow; return; }
    this.flyAnim = { t: 0, dur, p0: this.camera.position.clone(), t0: this.controls.target.clone(), p1, t1, slow };
  },
  updateFly(dt) {
    const F = this.flyAnim; if (!F) { if (this.observe && this.drift && !this.reduced) { const a = dt * 0.012, p = this.camera.position.clone().sub(this.controls.target); p.applyAxisAngle(new THREE.Vector3(0, 1, 0), a); this.camera.position.copy(this.controls.target).add(p); } return; }
    F.t = Math.min(1, F.t + dt / F.dur); const e = F.t < 0.5 ? 4 * F.t ** 3 : 1 - Math.pow(-2 * F.t + 2, 3) / 2;
    // Lift the camera through the middle of a long flight so it arcs rather than skims.
    const lift = Math.sin(F.t * Math.PI) * Math.min(80, F.p0.distanceTo(F.p1) * 0.12);
    this.camera.position.lerpVectors(F.p0, F.p1, e).y += lift; this.controls.target.lerpVectors(F.t0, F.t1, e);
    if (F.t >= 1) { this.flyAnim = null; this.drift = F.slow; }
  },

  // A still of the station as it is now, centre-cropped to w × h, for reports.
  snapshot(w = 1200, h = 360) {
    try {
      if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
      const src = this.renderer.domElement, sw = src.width, sh = src.height, ar = w / h;
      let cw = sw, ch = sw / ar; if (ch > sh) { ch = sh; cw = sh * ar; }
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(src, (sw - cw) / 2, (sh - ch) * 0.42, cw, ch, 0, 0, w, h);
      const url = c.toDataURL('image/jpeg', 0.82);
      return url.length > 2000 ? url : null;
    } catch { return null; }
  },
};
