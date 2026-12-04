// Music is the radio now (js/oz-ui.js, shared by every OzBot game), so there is one source of music and one
// place to turn it off: the radio widget. This class keeps the shape the sound code has always called
// (js/audio.js, js/touch.js, js/main.js), and passes what still makes sense on to the radio:
//   - a big sound out on the land (a close clap of thunder, the brigade siren) ducks the radio for a few seconds
//   - turning the game's sound off rests the radio too, and turning it back on brings it back if it was playing
//   - away from the tab on a phone, the radio rests
//   - when a drought breaks, the station's own radio plays First Rain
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
  // The page opened with the game's sound switched off: keep the radio quiet without changing what it remembers
  // (its on/off is stored for every OzBot game on this site), and bring it back when the sound is turned on.
  restQuietly() { const r = this.radio; if (!mine() || !r.on) return; this.rested = true; r.on = false; if (r.el) r.el.pause(); r._emit?.(); }
  startTitle() { this.titleMode = true; }
  stopTitle() { this.titleMode = false; }
  unlock() { try { this.radio.wake(); } catch { /* no radio */ } }
  pause() { const el = mine() && this.radio.el; if (el && !el.paused) { el.pause(); this.paused = true; } }
  resume() { const el = mine() && this.radio.el; if (el && this.paused) { el.play().catch(() => {}); } this.paused = false; }
  setScene() {}
  // A drought breaks: the station's radio plays First Rain (kept from the old scored cues, because it belongs to the land).
  rainBreak() { const r = this.radio, st = mine() && r.on ? r.station() : null, i = st ? st.tracks.findIndex(t => t.title === 'First Rain') : -1; if (i < 0) return; r.idx = i; r._play?.(); r._emit?.(); }
  duckFor(sec = 6) { clearTimeout(this.dipT); this.radio.duck(true); this.dipT = setTimeout(() => this.radio.duck(false), sec * 1000); }
  attach() {}
}
