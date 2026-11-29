// Sound captions: the important sounds, written on screen as they play, for players who can't hear them.
// It wraps a few of Sound's methods (audio.js) so each one also posts a short line, with which side it came
// from when that's clear. Background texture (wind, cicadas, single magpies) isn't captioned; anything that
// tells you something about the station, the weather or a visitor is. Off unless turned on in Settings.
import { settings } from './settings.js';

const $ = s => document.querySelector(s);
const side = pan => pan < -0.35 ? ', to the left' : pan > 0.35 ? ', to the right' : '';
const far = d => d > 0.7 ? ' in the distance' : d < 0.3 ? ' close by' : '';

export function installCaptions(sound) {
  const box = document.createElement('div');
  box.id = 'sndcap'; box.setAttribute('aria-hidden', 'true'); // visual only: a screen reader would be drowned
  document.body.appendChild(box);
  const last = {};
  const show = (key, text, gap = 6000) => {
    if (!settings.get('captions') || !sound.on) return;
    const now = performance.now(); if (last[key] && now - last[key] < gap) return; last[key] = now;
    const line = document.createElement('div'); line.className = 'sc-l'; line.textContent = text;
    box.appendChild(line);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { line.classList.add('out'); setTimeout(() => line.remove(), 600); }, 4200);
  };
  const wrap = (name, fn) => { const orig = sound[name]; if (typeof orig !== 'function') return; sound[name] = function (...a) { try { fn(...a); } catch { /* caption only */ } return orig.apply(this, a); }; };

  wrap('thunder', (k = 1, d = 0.4) => show('thunder', d < 0.35 ? '[Thunder cracks overhead]' : d > 0.7 ? '[Thunder rumbles in the distance]' : '[Thunder rolls]', 5000));
  let rainK = 0;
  wrap('setRain', k => { if (k > 0.25 && rainK <= 0.25) show('rain', k > 0.7 ? '[Heavy rain drumming on the iron roof]' : '[Rain on the iron roof]', 1000); else if (k <= 0.05 && rainK > 0.25) show('rain', '[The rain eases off]', 1000); rainK = k; });
  wrap('kookaburra', (d = 0.5, p = 0, n = 1) => show('kooka', `[${n > 1 ? 'Kookaburras' : 'A kookaburra'} laughing${far(d)}${side(p)}]`, 15000));
  wrap('cockatoo', (d = 0.5, p = 0) => show('cocky', `[Cockatoos screeching${far(d)}${side(p)}]`, 15000));
  wrap('galahs', (d = 0.5, p = 0) => show('galah', `[Galahs chattering${far(d)}${side(p)}]`, 15000));
  wrap('crow', () => show('crow', '[A crow calls, long and falling]', 25000));
  wrap('owl', () => show('owl', '[A boobook owl: mopoke, mopoke]', 30000));
  wrap('bark', (d = 0.5, p = 0) => show('dog', `[Working dog barking${side(p)}]`, 8000));
  wrap('toot', () => show('toot', "[Two toots of a horn: someone's pulled up at the house]", 4000));
  wrap('gate', () => show('gate', '[A steel gate clangs shut]', 4000));
  wrap('wireless', sec => { if (sec) show('radio', '[The kitchen wireless: a voice through the static]', 8000); });
  wrap('radio', () => show('radio2', '[Radio static]', 6000));
  let mach = false;
  wrap('machinery', on => { if (on && !mach) show('mach', '[A diesel engine working out on the run]', 20000); mach = !!on; });
  let eng = 0;
  wrap('setEngine', (k, p = 0) => { if (k > 0.25 && eng <= 0.25) show('eng', `[A vehicle on the station road${side(p)}]`, 20000); eng = k; });
  wrap('low', (d = 0.5, p = 0, calf = false) => show('cattle', calf ? `[A calf bawling for its mother${side(p)}]` : `[Cattle lowing${far(d)}${side(p)}]`, 45000));
  wrap('stir', () => show('mob', '[The mob bellowing as they are mustered]', 20000));
  let chop = false;
  wrap('heli', (on, x, z) => { if (on && !chop) show('heli', '[A mustering helicopter working low over the paddock]', 20000); chop = !!on; });
  let rt = false;
  wrap('truck', on => { if (on && !rt) show('truck', '[A road train pulls out, working up through the gears]', 20000); rt = !!on; });
  wrap('uteRun', () => show('ute', '[The station ute starts up and heads off down the track]', 30000));
  wrap('brigade', () => show('siren', '[The fire siren wails from the homestead]', 30000));
  wrap('tanker', () => show('tanker', '[The fire unit heads out along the road]', 30000));
  wrap('swell', () => show('swell', '[Music swells]', 8000));
  wrap('cue', (kind, id) => { if (kind === 'major' && id === 'fire') show('fire', '[Fire: crackling, and the wind getting up]', 4000); });
  return { show };
}
