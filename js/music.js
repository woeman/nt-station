// Music is the radio now (js/oz-ui.js, shared by every OzBot game), so there is one source of music and one
// place to turn it off: the radio widget. This class keeps the shape the sound code has always called
// (js/audio.js, js/touch.js, js/main.js), and passes what still makes sense on to the radio:
//   - a big sound out on the land (a close clap of thunder, the brigade siren) ducks the radio for a few seconds
//   - turning the game's sound off rests the radio too, and turning it back on brings it back if it was playing
//   - away from the tab on a phone, the radio rests
// When the OzBot hub frames this page the radio is the hub's own (OzUI.framedByHub), which carries on between
// screens, so nothing here starts, stops or re-tunes it; it is only ducked.
import { OzUI } from './oz-ui.js';

const mine = () => !OzUI.framedByHub; // this page owns the radio's power switch only when it stands alone

export class Music {
  constructor() { this.on = false; this.titleMode = false; this.paused = false; this.rested = null; this.blocked = false; }
  get radio() { return OzUI.radio; }
  get el() { return this.radio.el || null; }
  get id() { return this.radio.track()?.title || null; }
  // The settings sheet's music slider is the radio's volume.
  setVolumes(master, music) { if (mine() && typeof music === 'number' && Math.abs(music - (this._vol ?? -1)) > 0.001) { const first = this._vol === undefined; this._vol = music; if (!first) this.radio.setVolume(music); } }
  setFocus() {}
  start() { this.on = true; if (mine() && this.rested) { this.rested = null; this.radio.toggle(true); } }
  stop() { this.on = false; this.titleMode = false; if (mine() && this.radio.on) { this.rested = true; this.radio.toggle(false); } }
  startTitle() { this.titleMode = true; }
  stopTitle() { this.titleMode = false; }
  unlock() { try { this.radio.wake(); } catch { /* no radio */ } }
  pause() { const el = mine() && this.radio.el; if (el && !el.paused) { el.pause(); this.paused = true; } }
  resume() { const el = mine() && this.radio.el; if (el && this.paused) { el.play().catch(() => {}); } this.paused = false; }
  setScene() {}
  rainBreak() {}
  duckFor(sec = 6) { clearTimeout(this.dipT); this.radio.duck(true); this.dipT = setTimeout(() => this.radio.duck(false), sec * 1000); }
  attach() {}
}
