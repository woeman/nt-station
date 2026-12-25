// Sky dome: gradient, sun and halo, painted cumulus lit by the sun, a moon at night.
import * as THREE from 'three';
import { NOISE, NZ } from './shaderlib.js';

export function makeSky() {
  const u = {
    top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() },
    glow: { value: 1 }, time: { value: 0 }, cover: { value: 0.3 }, cloudLit: { value: new THREE.Color('#fff4e2') }, cloudDark: { value: new THREE.Color('#8d8f99') },
    towers: { value: 0 }, shafts: { value: 0 }, burn: { value: 0 }, humid: { value: 0 }, hazeCol: { value: new THREE.Color('#d9dcd6') }, smokeCol: { value: new THREE.Color('#8a7767') },
    night: { value: 0 }, moonDir: { value: new THREE.Vector3(-0.4, 0.5, 0.6).normalize() }, uNz: NZ,
  };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }',
    fragmentShader: '#include <common>\n' + NOISE + `
      uniform vec3 top, hor, sunCol, sunDir, cloudLit, cloudDark, moonDir; uniform float glow, time, cover, night, towers, shafts, burn, humid; uniform vec3 hazeCol, smokeCol; varying vec3 vD;
      // The Top End's seasons, written on the horizon (js/country.js phaseOf):
      //   towers  the build-up and the wet: cumulus standing up off the plain, lit on the sun's side, dark underneath
      //   shafts  grey curtains of rain under the biggest of them
      //   burn    the early dry: smoke from grass fires leaning downwind, and a brown layer where it flattens out
      //   humid   a milky haze on the horizon when the air is full of water
      float towerTop(float az, out float cell) {
        float a = az * 3.4 + time * 0.0016;
        cell = vnoise(vec2(a, 3.7)) * 0.6 + vnoise(vec2(a * 2.9 + 5.0, 9.1)) * 0.4;
        return towers * (0.025 + 0.27 * smoothstep(0.36, 0.84, cell));
      }
      void main(){
        vec3 d = normalize(vD); float h = d.y;
        float hh = max(h, -0.05);
        vec3 c = mix(hor, top, pow(smoothstep(-0.03, 0.55, hh), 0.5));
        c += hor * 0.18 * exp(-abs(h) * 18.0);
        vec3 sd = normalize(sunDir); float s = max(dot(d, sd), 0.0);
        c += sunCol * (pow(s, 1400.0) * 9.0 + pow(s, 22.0) * 0.32 * glow + pow(s, 4.0) * 0.14 * glow);
        float m = max(dot(d, normalize(moonDir)), 0.0);
        c += vec3(0.86, 0.9, 1.0) * (smoothstep(0.9993, 0.9996, m) * 1.4 + pow(m, 60.0) * 0.05) * night;
        if (h > 0.0) {
          vec2 uv = d.xz / (h + 0.09) * 1.4 + time * vec2(0.0035, 0.0012);
          float n = fbm(uv * 0.9), n2 = fbm(uv * 3.1 + 7.0), n3 = vnoise(uv * 9.0);
          float edge = 0.76 - cover * 0.32;
          float dens = smoothstep(edge, edge + 0.22, n * 0.78 + n2 * 0.32);
          float wisps = smoothstep(0.62, 0.9, fbm(uv * vec2(0.6, 2.4) + 3.0)) * 0.35 * (1.0 - cover);
          float fade = smoothstep(0.0, 0.2, h);
          float hl = length(d.xz), sl = length(sd.xz); float toward = (hl > 1e-3 && sl > 1e-3) ? pow(max(dot(d.xz / hl, sd.xz / sl), 0.0), 3.0) : 0.0;
          float shade = clamp(0.38 + (n2 - 0.45) * 1.3 + n3 * 0.12, 0.0, 1.0);
          vec3 cc = mix(cloudDark, cloudLit, shade);
          cc += sunCol * (toward * 0.55 + pow(s, 8.0) * 0.8) * (1.0 - dens * 0.5) * glow * 0.5;
          c = mix(c, cc, clamp(dens * 0.95 + wisps, 0.0, 1.0) * fade);
        }
        float az = atan(d.z, d.x);
        if (towers > 0.01 && h > -0.02) {
          float cell, top = towerTop(az, cell);
          float billow = (vnoise(vec2(az * 24.0 + time * 0.004, h * 30.0)) - 0.5) * 0.085 + (vnoise(vec2(az * 66.0, h * 80.0 - time * 0.006)) - 0.5) * 0.03;
          float m2 = 1.0 - smoothstep(top - 0.03, top, h + billow * (0.6 + 4.0 * top));
          float up = clamp(h / max(top, 0.02), 0.0, 1.0);
          float sideLit = pow(max(dot(d.xz / max(length(d.xz), 1e-3), sd.xz / max(length(sd.xz), 1e-3)), 0.0), 2.0);
          float puff = vnoise(vec2(az * 30.0, h * 40.0 + 2.0));
          vec3 tc = mix(cloudDark * 0.7, cloudLit * 1.1, clamp(up * up * 0.8 + 0.42 * (puff - 0.35) + 0.25 * sideLit, 0.0, 1.0));
          tc += sunCol * sideLit * up * 0.22 * glow;
          tc = mix(tc, hor, (1.0 - up) * 0.35);
          c = mix(c, tc, m2 * 0.96 * smoothstep(-0.02, 0.012, h));
          float streak = vnoise(vec2(az * 90.0 + h * 26.0, 1.3)) * 0.6 + 0.4;
          float sh = shafts * smoothstep(0.55, 0.8, cell) * (1.0 - smoothstep(0.0, max(top * 0.55, 0.03), h)) * smoothstep(-0.02, 0.0, h);
          c = mix(c, cloudDark * vec3(0.78, 0.83, 0.92), sh * streak * 0.8);
        }
        if (burn > 0.01 && h > -0.02) {
          float sm = 0.0;
          for (int i = 0; i < 3; i++) {
            float fi = float(i), a0 = -2.2 + fi * 1.9 + sin(fi * 7.3) * 0.5;
            float dx = az - a0; dx = dx - 6.2831853 * floor(dx / 6.2831853 + 0.5);
            float lean = dx - h * (1.6 + 0.5 * fi), w = 0.012 + h * (0.55 + 0.2 * fi);
            float curl = vnoise(vec2(dx * 40.0 - time * 0.02, h * 45.0 - time * 0.035 + fi * 3.0));
            sm += exp(-(lean * lean) / (w * w)) * (1.0 - smoothstep(0.08, 0.3 - fi * 0.04, h)) * (0.7 + 0.6 * curl) * (1.0 + 1.2 * exp(-h * 30.0));
          }
          float layer = exp(-pow((h - 0.085) / 0.04, 2.0)) * (0.55 + 0.45 * vnoise(vec2(az * 6.0 + time * 0.003, 4.0)));
          float sa = clamp(sm * 0.85 + layer * 0.5, 0.0, 1.0) * burn * smoothstep(-0.02, 0.01, h);
          c = mix(c, smokeCol + sunCol * 0.05 * glow, sa * 0.85);
        }
        c = mix(c, hazeCol, humid * 0.75 * exp(-max(h, 0.0) * 7.0));
        gl_FragColor = vec4(clamp(c, 0.0, 40.0), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), mat);
  mesh.frustumCulled = false; mesh.renderOrder = -1;
  return { mesh, u };
}
