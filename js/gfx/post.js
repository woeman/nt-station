// Post-processing: the scene renders into its own multisampled target, which is copied out before bloom.
// (Drawing bloom back into a multisampled target loses the scene on GPUs that resolve render-to-texture implicitly.)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CopyShader } from 'three/addons/shaders/CopyShader.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

class MSAAScenePass extends Pass {
  constructor(scene, camera, samples) {
    super(); this.scene = scene; this.camera = camera; this.needsSwap = true;
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples });
    // The copy also scrubs any NaN or infinite pixel, which bloom would otherwise smear across the frame.
    this.mat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(CopyShader.uniforms), vertexShader: CopyShader.vertexShader, depthTest: false, depthWrite: false,
      fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0); gl_FragColor = vec4(min(c.rgb, vec3(48.0)), 1.0); }' });
    this.mat.uniforms.tDiffuse.value = this.rt.texture; this.quad = new FullScreenQuad(this.mat);
  }
  setSize(w, h) { this.rt.setSize(w, h); }
  render(renderer, writeBuffer) {
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer);
  }
}
export function makeComposer(renderer, scene, camera) {
  const c = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
  const scenePass = new MSAAScenePass(scene, camera, 4); c.addPass(scenePass);
  // Bloom only for genuinely bright things (sun on water, lit windows, embers), and gently.
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.12, 0.42, 0.97); c.addPass(bloom);
  c.addPass(new OutputPass());
  // A restrained photographic grade: slightly lowered saturation, a soft film shoulder, warm highlights and
  // cool shadows, fine grain. Atmosphere terms are driven by the world: heat shimmer at a summer midday,
  // a lifted and cooler image in mist, a warm dust veil in drought, an orange cast under bushfire smoke.
  const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uAmt: { value: 1 }, uSeed: { value: 0 }, uTime: { value: 0 }, uHeat: { value: 0 }, uMist: { value: 0 }, uDust: { value: 0 }, uSmoke: { value: 0 }, uArid: { value: 0.5 }, uStorm: { value: 0 }, uFlash: { value: 0 } }, vertexShader: CopyShader.vertexShader,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uAmt, uSeed, uTime, uHeat, uMist, uDust, uSmoke, uArid, uStorm, uFlash; varying vec2 vUv;
      void main(){
        vec2 uv = vUv;
        // Heat shimmer: a faint vertical wobble in a band about the horizon line.
        float band = smoothstep(0.38, 0.55, uv.y) * (1.0 - smoothstep(0.62, 0.78, uv.y));
        // Heat haze: a faint vertical wobble in a band about the horizon, with a slower roll through it in a hard summer.
        float roll = sin(uv.x * 23.0 + uTime * 0.9) * 0.5 + 0.5;
        uv.x += sin(uv.y * 520.0 + uTime * 6.0) * 0.00055 * uHeat * band * (0.7 + 0.6 * roll); uv.y += sin(uv.x * 380.0 + uTime * 4.3) * 0.0004 * uHeat * band + sin(uv.x * 61.0 - uTime * 1.7) * 0.0006 * max(0.0, uHeat - 0.6) * band;
        vec3 c = texture2D(tDiffuse, uv).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114));
        vec3 g = mix(vec3(l), c, 0.93 - uMist * 0.18 - uDust * 0.1);
        g = mix(g, g * g * (3.0 - 2.0 * g), 0.12);
        g += vec3(0.022, 0.012, -0.012) * smoothstep(0.5, 1.0, l) + vec3(-0.01, 0.0, 0.014) * (1.0 - smoothstep(0.0, 0.42, l));
        g = mix(g, vec3(0.82, 0.84, 0.84) * (0.6 + 0.4 * l) + g * 0.25, uMist * 0.22 * (1.0 - uv.y * 0.6));
        g = mix(g, g * vec3(1.05, 0.96, 0.84) + vec3(0.05, 0.035, 0.015), uDust * 0.45);
        g = mix(g, g * vec3(1.08, 0.9, 0.74) + vec3(0.03, 0.01, 0.0), uSmoke * 0.45);
        // The edge country: warmer, harder light in a dry run; cooler, softer and a touch greener in a wet one.
        float ad = max(0.0, uArid - 0.5) * 2.0, aw = max(0.0, 0.5 - uArid) * 2.0;
        g = mix(g, g * vec3(1.04, 0.99, 0.92), ad * 0.5); g = mix(g, g * g * (3.0 - 2.0 * g), ad * 0.08);
        g = mix(g, g * vec3(0.97, 1.01, 1.03), aw * 0.5); g = mix(g, vec3(dot(g, vec3(0.333))) * 0.15 + g * 0.85, aw * 0.25);
        // Heat: the far paddocks wash out a little into the glare.
        g = mix(g, g * 0.85 + vec3(0.11, 0.1, 0.085), uHeat * band * 0.18);
        // Storm light: cooler, harder, the top of the frame bruised.
        g = mix(g, g * vec3(0.94, 0.97, 1.02), uStorm * 0.4); g = mix(g, g * g * (3.0 - 2.0 * g), uStorm * 0.18);
        g *= 1.0 - uStorm * 0.16 * smoothstep(0.45, 1.0, vUv.y);
        // Lightning lights the whole frame for an instant, more strongly in the sky.
        g += vec3(0.72, 0.78, 0.95) * uFlash * 0.3 * (0.55 + 0.45 * vUv.y);
        vec2 q = vUv - 0.5; g *= 1.0 - dot(q, q) * 0.16;
        float gr = fract(sin(dot(gl_FragCoord.xy + uSeed, vec2(12.9898, 78.233))) * 43758.5453); g += (gr - 0.5) * 0.018;
        gl_FragColor = vec4(mix(c, clamp(g, 0.0, 1.0), uAmt), 1.0); }` });
  c.addPass(grade);
  // Edge smoothing, two ways. Four samples a pixel in the scene target is the sharp one, and on a laptop's
  // built-in graphics it is a third of the whole frame. The light one smooths the finished picture instead,
  // for well under a millisecond; lines a pixel wide (fence wire, power lines) come out a little softer.
  const fxaa = new ShaderPass(FXAAShader); fxaa.enabled = false; fxaa.setSize = (w, h) => fxaa.uniforms.resolution.value.set(1 / w, 1 / h); c.addPass(fxaa);
  const smoothing = (light) => { if (fxaa.enabled === light) return; fxaa.enabled = light; scenePass.rt.samples = light ? 0 : 4; scenePass.rt.dispose(); };
  return { composer: c, bloom, grade, smoothing };
}
