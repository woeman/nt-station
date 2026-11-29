// Story walks: a short, authored first-person route over the real 3D farm. The camera walks at eye height
// from stop to stop, pauses to look at what matters there, and the story layer shows what is seen and said.
// The player can look around by dragging; nothing else of the farm view is interactive while walking.
import * as THREE from 'three';
import { heightAt, lerp, smooth } from './layout.js';

const EYE = 1.7, PACE = 3.4; // metres above ground, metres a second

export const WalkMethods = {
  // path: [[x, z], ...]; stops: [{ at: index into path, look: [x, z, y?] }]; onStop(i, last) is called at each stop
  // and must call the returned resume() to walk on. Resolves when the walk is over and the camera is back.
  walkStart(path, stops, onStop) {
    return new Promise(done => {
      const pts = path.map(([x, z]) => new THREE.Vector3(x, heightAt(x, z) + EYE, z));
      const seg = []; let L = 0; for (let i = 0; i < pts.length - 1; i++) { const d = pts[i].distanceTo(pts[i + 1]); seg.push([L, d]); L += d; }
      const stopAt = stops.map(s => ({ ...s, d: s.at >= pts.length - 1 ? L : seg[s.at][0] }));
      this.walkState = {
        pts, seg, L, stops: stopAt, next: 0, d: 0, pause: null, onStop, done,
        saved: { pos: this.camera.position.clone(), target: this.controls.target.clone(), fov: this.camera.fov, tod: this.tod, hold: this.holdTime },
        yaw: 0, pitch: 0, lookYaw: 0, lookPitch: 0, look: null, fade: 0,
      };
      this.controls.enabled = false; this.holdTime = true;
      this.camera.fov = 52; this.camera.updateProjectionMatrix();
      document.body.classList.add('walking');
      this.bindWalkLook();
      this.placeWalk(0, 0);
    });
  },
  walkEnd() {
    const W = this.walkState; if (!W) return;
    this.walkState = null; this.unbindWalkLook();
    document.body.classList.remove('walking');
    this.camera.fov = W.saved.fov; this.camera.updateProjectionMatrix();
    this.camera.position.copy(W.saved.pos); this.controls.target.copy(W.saved.target); this.controls.enabled = true; this.holdTime = W.saved.hold;
    this.controls.update(); W.done();
  },
  bindWalkLook() {
    const cv = this.renderer.domElement, W = this.walkState; let down = null;
    this._wl = {
      d: e => { down = [e.clientX, e.clientY, W.lookYaw, W.lookPitch]; },
      m: e => { if (!down) return; W.lookYaw = down[2] - (e.clientX - down[0]) * 0.004; W.lookPitch = Math.max(-0.5, Math.min(0.45, down[3] - (e.clientY - down[1]) * 0.003)); },
      u: () => { down = null; },
    };
    cv.addEventListener('pointerdown', this._wl.d); addEventListener('pointermove', this._wl.m); addEventListener('pointerup', this._wl.u);
  },
  unbindWalkLook() { if (!this._wl) return; const cv = this.renderer.domElement; cv.removeEventListener('pointerdown', this._wl.d); removeEventListener('pointermove', this._wl.m); removeEventListener('pointerup', this._wl.u); this._wl = null; },
  // Skip the walking between stops: jump to just short of the next stop (or the end), so the player is not
  // made to wait. Does nothing while paused at a stop.
  walkHurry() {
    const W = this.walkState; if (!W || W.pause !== null) return;
    const stop = W.stops[W.next], goal = stop ? stop.d : W.L;
    W.d = Math.max(W.d, goal - 0.05);
  },
  // Position along the path at distance d, and the heading there.
  walkAt(d) {
    const W = this.walkState; let i = W.seg.findIndex(([s, l]) => d <= s + l); if (i < 0) i = W.seg.length - 1;
    const [s, l] = W.seg[i], t = l ? Math.min(1, (d - s) / l) : 0, p = W.pts[i].clone().lerp(W.pts[i + 1], t);
    p.y = heightAt(p.x, p.z) + EYE + (this.reduced ? 0 : Math.sin(d * 1.9) * 0.03);
    const a = W.pts[i], b = W.pts[i + 1]; return { p, heading: Math.atan2(b.x - a.x, b.z - a.z) };
  },
  placeWalk(d, dt) {
    const W = this.walkState, { p, heading } = this.walkAt(d);
    let yaw = heading, pitch = -0.04;
    if (W.look) { const [lx, lz, ly] = W.look; const ty = ly === -1 ? heightAt(lx, lz) - 0.6 : (ly ?? heightAt(lx, lz) + 0.6); yaw = Math.atan2(lx - p.x, lz - p.z); pitch = Math.atan2(ty - p.y, Math.hypot(lx - p.x, lz - p.z)); }
    // Turn smoothly toward where we're walking or looking.
    const k = dt && !this.reduced ? Math.min(1, dt * 2.2) : 1; let dy = yaw - W.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); W.yaw += dy * k; W.pitch += (pitch - W.pitch) * k;
    const Y = W.yaw + W.lookYaw, P = W.pitch + W.lookPitch;
    this.camera.position.copy(p);
    const f = new THREE.Vector3(Math.sin(Y) * Math.cos(P), Math.sin(P), Math.cos(Y) * Math.cos(P));
    this.controls.target.copy(p).add(f.multiplyScalar(8)); this.camera.lookAt(this.controls.target);
  },
  updateWalk(dt) {
    const W = this.walkState; if (!W) return;
    if (W.pause === null) {
      const stop = W.stops[W.next], goal = stop ? stop.d : W.L;
      const left = goal - W.d, v = PACE * smooth(0, 6, left + 0.5) + 0.2;
      // Reduce motion: no walking through the landscape; cut straight to the next stop.
      W.d = this.reduced ? goal : Math.min(goal, W.d + v * dt);
      if (W.d >= goal - 0.01) {
        if (!stop) { this.walkEnd(); return; }
        W.pause = W.next; W.look = stop.look || null; W.lookYaw *= 0.3;
        const last = W.next === W.stops.length - 1;
        W.onStop(W.next, last, () => { W.next++; W.pause = null; W.look = null; W.lookYaw = 0; W.lookPitch = 0; if (last && W.d >= W.L - 0.01) this.walkEnd(); });
      }
    }
    this.placeWalk(W.d, dt);
  },
};
