// Player settings: stored per browser, applied to the page, the sound and the scene.
const KEY = 'bullwaddy-settings', CINE = 'bullwaddy-cinematic';
const DEF = { master: 0.8, music: 0.5, ambience: 0.8, effects: 0.8, ui: 0.6, motion: 'system', cinematic: 'full', scale: 1, contrast: false, colours: 'standard', captions: false };
let cur = { ...DEF };
try { Object.assign(cur, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* defaults */ }
try { const c = localStorage.getItem(CINE); if (c) cur.cinematic = c; } catch { /* defaults */ }
const subs = new Set();
export const settings = {
  get: k => cur[k], all: () => ({ ...cur }),
  set(k, v) { cur[k] = v; try { localStorage.setItem(KEY, JSON.stringify(cur)); if (k === 'cinematic') localStorage.setItem(CINE, v); } catch { /* not saved */ } apply(); subs.forEach(f => f(k, v)); },
  on(f) { subs.add(f); },
  reduced() { return cur.motion === 'on' || (cur.motion === 'system' && matchMedia('(prefers-reduced-motion: reduce)').matches); },
};
export function apply() {
  document.documentElement.style.setProperty('--ui-scale', cur.scale);
  document.body.classList.toggle('reduce-motion', settings.reduced());
  document.body.classList.toggle('high-contrast', !!cur.contrast);
  document.body.classList.toggle('cb', cur.colours === 'cb');
  document.body.classList.toggle('captions', !!cur.captions);
  document.body.classList.toggle('text-big', cur.scale > 1.15);
}

// The settings sheet, shared by the title screen and the in-game menu.
export function settingsHtml({ quality, soundOn }) {
  const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-set="${k}" data-v="${v}" aria-pressed="${String(cur[k]) === String(v)}">${l}</button>`).join('')}</div>`;
  const vol = (k, l, s) => `<div class="set-row"><div class="k"><b>${l}</b><span>${s}</span></div><input type="range" min="0" max="100" step="5" value="${Math.round(cur[k] * 100)}" data-setv="${k}" aria-label="${l}"></div>`;
  return `<div class="from">Settings</div><h1>Settings</h1>
    <h3>Picture</h3>
    <div class="set-row"><div class="k"><b>Graphics quality</b><span>Low suits older laptops and phones. Changing it reloads the scene.</span></div><div class="seg"><button data-set="quality" data-v="high" aria-pressed="${quality === 'high'}">High</button><button data-set="quality" data-v="low" aria-pressed="${quality === 'low'}">Low</button></div></div>
    <div class="set-row"><div class="k"><b>Cinematic events</b><span>Full flies the camera to the scene, with letterboxing. Restrained keeps it still.</span></div>${seg('cinematic', [['full', 'Full'], ['restrained', 'Restrained']])}</div>
    <div class="set-row"><div class="k"><b>Reduce motion</b><span>Stops camera flights, slow pans, the drifting title, lightning flashes and animated transitions. Walks jump from stop to stop.</span></div>${seg('motion', [['system', 'System'], ['on', 'On'], ['off', 'Off']])}</div>
    <h3>Reading</h3>
    <div class="set-row"><div class="k"><b>Text size</b><span>Scales all text and the panels around it.</span></div>${seg('scale', [[0.9, 'Small'], [1, 'Standard'], [1.12, 'Large'], [1.25, 'Larger'], [1.4, 'Largest']])}</div>
    <div class="set-row"><div class="k"><b>Higher contrast</b><span>Darker panels and stronger secondary text.</span></div>${seg('contrast', [[false, 'Off'], [true, 'On']])}</div>
    <div class="set-row"><div class="k"><b>Colours</b><span>Colour-blind safe swaps the paddock, money and warning colours for ones that stay distinct. Every paddock state also has its own shape.</span></div>${seg('colours', [['standard', 'Standard'], ['cb', 'Colour-blind safe']])}</div>
    <div class="set-row"><div class="k"><b>Sound captions</b><span>Writes important sounds on screen: thunder, rain, dogs, visitors, birds. Works with the sound on, even at zero volume.</span></div>${seg('captions', [[false, 'Off'], [true, 'On']])}</div>
    <h3>Sound</h3>
    <div class="set-row"><div class="k"><b>Sound</b><span>Wind in the gums, birds, rain on the iron.</span></div><div class="seg"><button data-set="sound" data-v="on" aria-pressed="${soundOn}">On</button><button data-set="sound" data-v="off" aria-pressed="${!soundOn}">Off</button></div></div>
    ${vol('master', 'Master volume', 'Everything at once')}${vol('music', 'Radio volume', 'The radio on screen has the same dial, and its own off switch')}${vol('ambience', 'Ambience', 'Wind, birds, cattle, rain, nights')}${vol('effects', 'Effects', 'Machinery, gates, thunder')}${vol('ui', 'Interface', 'Paper, clicks and stamps')}
    <div class="btns" style="margin-top:18px"><button class="btn primary" data-set="close">Done</button></div>`;
}
