// Weather moods over the farm, from js/country.js weatherOf(): a dust storm rolling in off the west (an ochre
// wall on the horizon, the light going brown and close), storm light (a slate sky with the low sun still on the
// paddocks, and lightning), and heat haze. They ease in over several seconds. Nothing here reads or writes the
// simulation; the lightning's timing uses Math.random, never the game's random numbers.
import * as THREE from 'three';

const C = (h) => new THREE.Color(h);
const DUST_TOP = C('#8a5d3c'), DUST_HOR = C('#c48a56'), DUST_FOG = C('#b47c4e'), DUST_SUN = C('#ff9f5e');
const STORM_TOP = C('#2c3440'), STORM_HOR = C('#6c727a'), STORM_FOG = C('#7b7f84'), STORM_SUN = C('#ffc27a');

export const WeatherMethods = {
  buildWeatherMoods() {
    this.wx = { dust: 0, storm: 0, heat: 0, wind: 0.4 };
    this.wxA = { dust: 0, storm: 0, heat: 0 }; this._wxApplied = { dust: 0, storm: 0 };
    this.flash = 0; this.flashK = 0; this.nextFlash = 5; this.monthStorm = false;
    // The dust front: a ragged ochre wall around the north-west horizon. It follows the camera, as the sky does.
    const geo = new THREE.CylinderGeometry(1300, 1300, 560, 80, 1, true, Math.PI * 0.72, Math.PI * 1.2);
    this.dustWallU = { uCol: { value: C('#b37a4a') }, uOp: { value: 0 }, uTime: this.U.time, uLight: { value: 1 } };
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: this.dustWallU,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uCol; uniform float uOp, uTime, uLight; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
        void main(){
          vec2 p = vec2(vUv.x * 40.0 - uTime * 0.06, vUv.y * 4.0 - uTime * 0.02);
          float b = n(p) * 0.55 + n(p * 2.3 + vec2(uTime * 0.04, 0.0)) * 0.3 + n(p * 5.7) * 0.15;
          float top = 0.22 + b * 0.5;
          float a = (1.0 - smoothstep(top - 0.2, top, vUv.y)) * smoothstep(0.0, 0.05, vUv.y);
          float edge = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
          vec3 c = uCol * (0.7 + 0.45 * b) * (0.82 + 0.25 * vUv.y) * uLight;
          gl_FragColor = vec4(c, a * edge * uOp); }`,
    });
    this.dustWall = new THREE.Mesh(geo, mat); this.dustWall.position.y = 230; this.dustWall.renderOrder = 4; this.dustWall.frustumCulled = false; this.dustWall.visible = false;
    this.scene.add(this.dustWall);
  },
  // The month's mood (from weatherOf). `now` skips the easing, for the title screen and loading a save.
  setWeather(w, now = false) {
    Object.assign(this.wx, { dust: w.dust || 0, storm: w.storm || 0, heat: w.heat || 0, wind: w.wind ?? 0.4 });
    if (now || this.reduced) { this.wxA.dust = this.wx.dust; this.wxA.storm = this.wx.storm; this.wxA.heat = this.wx.heat; if (!this.anim) this.setTime(this.tod); }
  },
  // Called from setTime, after the ordinary light: lean the sky, sun and fog towards dust or storm.
  applyWxLight(day) {
    const ds = this.wxA.dust, st = this.wxA.storm, U = this.skyU, lit = 0.25 + 0.75 * day;
    this._wxApplied.dust = ds; this._wxApplied.storm = st;
    if (ds < 0.004 && st < 0.004) return;
    if (st > 0.004) {
      // Storm light: the sky goes to slate while the sun, under the cloud edge, still lights the paddocks gold.
      U.top.value.lerp(STORM_TOP.clone().multiplyScalar(0.25 + 0.75 * day), st * 0.8);
      U.hor.value.lerp(STORM_HOR.clone().multiplyScalar(0.3 + 0.7 * day), st * 0.55);
      U.cover.value = Math.max(U.cover.value, 0.55 + st * 0.4);
      U.cloudDark.value.lerp(C('#3a3f48').multiplyScalar(0.15 + 0.85 * day), st * 0.85);
      U.cloudLit.value.lerp(C('#e8c89a').multiplyScalar(0.15 + 0.85 * day), st * 0.5);
      this.sun.color.lerp(STORM_SUN, st * 0.45); this.sun.intensity *= 1 + st * 0.12;
      U.sunCol.value.multiplyScalar(1 - st * 0.5);
      this.scene.fog.color.lerp(STORM_FOG.clone().multiplyScalar(0.2 + 0.8 * day), st * 0.5);
      this.hemi.intensity *= 1 - st * 0.3;
    }
    if (ds > 0.004) {
      // A dust storm: brown, close and dim, the sun a pale disc.
      U.top.value.lerp(DUST_TOP.clone().multiplyScalar(lit), ds * 0.75);
      U.hor.value.lerp(DUST_HOR.clone().multiplyScalar(lit), ds * 0.9);
      U.cover.value = Math.max(U.cover.value * (1 - ds * 0.5), 0.12);
      U.sunCol.value.multiplyScalar(1 - ds * 0.75); U.glow.value *= 1 - ds * 0.4;
      this.sun.color.lerp(DUST_SUN, ds * 0.55); this.sun.intensity *= 1 - ds * 0.62;
      this.scene.fog.color.lerp(DUST_FOG.clone().multiplyScalar(0.2 + 0.8 * day), ds * 0.88);
      this.scene.fog.near = THREE.MathUtils.lerp(this.scene.fog.near, 30, ds * 0.85);
      this.scene.fog.far = THREE.MathUtils.lerp(this.scene.fog.far, 640, ds * 0.8);
      this.hemi.groundColor.lerp(C('#8f5a3a').multiplyScalar(lit), ds * 0.5); this.hemi.color.lerp(C('#c8996a').multiplyScalar(lit), ds * 0.5);
      this.renderer.toneMappingExposure *= 1 + ds * 0.06;
    }
  },
  updateWeatherMoods(dt) {
    const A = this.wxA, W = this.wx, k = Math.min(1, dt * 0.22);
    A.dust += (W.dust - A.dust) * k; A.storm += (W.storm - A.storm) * k; A.heat += (W.heat - A.heat) * k;
    if (!this.anim && (Math.abs(A.dust - this._wxApplied.dust) > 0.015 || Math.abs(A.storm - this._wxApplied.storm) > 0.015)) this.setTime(this.tod);
    // The dust front sits on the horizon around the camera.
    const wall = this.dustWall; wall.visible = A.dust > 0.02;
    if (wall.visible) {
      wall.position.x = this.camera.position.x; wall.position.z = this.camera.position.z;
      const h = ((this.tod % 24) + 24) % 24, day = Math.max(0, Math.min(1, (h - 5.5) / 2)) * Math.max(0, Math.min(1, (20 - h) / 2));
      this.dustWallU.uOp.value = Math.min(0.9, A.dust * 1.1); this.dustWallU.uLight.value = 0.3 + 0.75 * day;
    }
    // Lightning: in storm light, and in a stormy month while it plays out. Soft, and never with reduced motion.
    const storm = Math.max(A.storm, this.monthStorm ? this.rain * 1.2 : 0);
    if (storm > 0.3 && !this.reduced && !this.walkState) {
      this.nextFlash -= dt;
      if (this.nextFlash <= 0) {
        this.nextFlash = 2.5 + Math.random() * 12 / storm;
        const dist = 0.25 + Math.random() * 0.75; this.flashK = (1.15 - dist) * Math.min(1, storm); this.flash = 1;
        this.flashTwice = Math.random() < 0.45;
        if (this.onFlash) this.onFlash(dist);
      }
    }
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * 5);
      if (this.flashTwice && this.flash < 0.45) { this.flash = 0.8; this.flashTwice = false; }
    }
    const f = this.flash * this.flashK;
    if (this._hemiBase !== undefined) this.hemi.intensity = this._hemiBase + f * 1.4;
    if (this.grade) this.grade.uniforms.uFlash.value = f;
    if (this.grade) this.grade.uniforms.uStorm.value = A.storm;
  },
};
