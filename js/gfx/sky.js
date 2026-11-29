// Sky dome: gradient, sun and halo, painted cumulus lit by the sun, a moon at night.
import * as THREE from 'three';
import { NOISE } from './shaderlib.js';

export function makeSky() {
  const u = {
    top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() },
    glow: { value: 1 }, time: { value: 0 }, cover: { value: 0.3 }, cloudLit: { value: new THREE.Color('#fff4e2') }, cloudDark: { value: new THREE.Color('#8d8f99') },
    night: { value: 0 }, moonDir: { value: new THREE.Vector3(-0.4, 0.5, 0.6).normalize() },
  };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }',
    fragmentShader: '#include <common>\n' + NOISE + `
      uniform vec3 top, hor, sunCol, sunDir, cloudLit, cloudDark, moonDir; uniform float glow, time, cover, night; varying vec3 vD;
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
        gl_FragColor = vec4(clamp(c, 0.0, 40.0), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), mat);
  mesh.frustumCulled = false; mesh.renderOrder = -1;
  return { mesh, u };
}
