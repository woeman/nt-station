// Boot: fonts, the 3D world, the title screen, the month loop and saving.
import { World } from './world.js';
import { Game } from './sim.js';
import { UI } from './ui.js';
import { SEASON, STATION_NAME } from './data.js';
import { seasonLook, announce } from './country.js';
import { Sound } from './audio.js';
import { Observer } from './observe.js';
import { settings, apply as applySettings, settingsHtml } from './settings.js';
import { titleShot } from './title-scene.js';
import { radioLine, kitchenNote, showNote, hideNote } from './moments.js';
import { installTouch } from './touch.js';
import * as Saves from './saves.js';
import { installCaptions } from './captions.js';
import * as Art from './assets.js';
// The interface modules are imported whole and called defensively, so a missing export there can't stop the boot.
import * as Title from './title.js';
import * as Narr from './narrative.js';
import * as Tut from './tutorial.js';
import * as GuideM from './guide.js';
import * as Keys from './a11y.js';
import * as HowTo from './howto.js';
import * as Life from './portrait-life.js';
import './portraits.js';
import { OzUI } from './oz-ui.js'; // the look, the radio and the goal banner every OzBot game shares
import { GOAL, goalState, ambienceFor, stationRadio } from './oz-station.js';
import * as Link from './linked/bridge.js'; // does nothing unless the OzBot hub opened this page with ?linked=1

const { sheet, almanacHtml, newEnterpriseHtml, resetHtml, slotsHtml, pickSlotHtml, damagedHtml } = Title;

const $ = s => document.querySelector(s);
// The loading screen fills a bar as the boot steps finish, then fades once the station is built.
const loadStep = (p, text) => { const el = $('#loading'); if (!el) return; el.style.setProperty('--p', p); el.classList.add('steps'); const t = el.querySelector('span'); if (t && text) t.textContent = text; };
loadStep(0.3, 'Loading the station');
const QKEY = 'bullwaddy-quality';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* storage unavailable */ } },
};
applySettings();
OzUI.theme();

const q = store.get(QKEY);
const low = q ? q === 'low' : (matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 600);
try { await Promise.race([Promise.all(['700 32px "Cinzel"', '400 16px "Alegreya Sans"', '700 16px "Alegreya Sans"', '800 40px "Big Shoulders Stencil Display"', '800 40px "Big Shoulders Stencil"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]); } catch { /* fonts fall back */ }
loadStep(0.45, 'Building the station');

let world;
try { world = new World($('#scene'), { low }); }
catch (e) { $('#loading').innerHTML = '<b>' + STATION_NAME + '</b><span>This device could not start 3D graphics (WebGL). Try another browser.</span>'; throw e; }
// Reduce motion: the world reads world.reduced for flights, pans, walks and lightning; the camera stops gliding
// on after a drag, too. Colours: the paddock labels and records redraw in the colour-blind palette.
const motion = () => { world.reduced = settings.reduced(); world.controls.enableDamping = !world.reduced; };
motion();
settings.on(k => { if (k === 'motion') { motion(); if (titleOpen) liveTitle(); } if (k === 'colours' && !titleOpen) { ui.updateLabelText(); ui.tab && ui.render(); } });
const setOffset = () => { world.panelOffset = innerWidth > 820 && innerHeight > 500 ? 0.16 : innerHeight <= 500 && innerWidth > innerHeight ? 0.24 : 0; }; setOffset(); addEventListener('resize', setOffset);
try { Art.applyTextures?.(); } catch { /* textures are optional */ }

let game = Game.create(20270301, STATION_NAME);
const sound = new Sound(); const SKEY = 'bullwaddy-sound';
installTouch({ sound, wantSound: () => wantSound() });
window.__kdSound = sound; // for checking sound and music from the browser console
window.__kdWorld = world; // for checking the 3D world (scenery models: __kdWorld.modelsLoaded)
const wantSound = () => store.get(SKEY) !== 'off';
sound.setVolumes(settings.all());
settings.on(() => sound.setVolumes(settings.all()));
// The station being played lives in save slot `slot`. Saving is quiet; if the browser refuses it (storage full or
// blocked), say so once, because a station that isn't being saved shouldn't look as if it is.
let titleOpen = true, saveTimer = null, slot = null, saveWarned = false;
const saveFailed = () => { if (saveWarned) return; saveWarned = true; ui.toast("This browser isn't letting the game save, so progress may be lost if the page closes.", true); };
const save = () => { clearTimeout(saveTimer); if (titleOpen || !slot) return; if (Saves.save(slot, game.S)) saveWarned = false; else saveFailed(); };
const saveSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); if (Link.on && !titleOpen) Link.changed(game); };
const autosave = () => { if (!titleOpen && slot && !Saves.autosave(slot, game.S)) saveFailed(); };
// Closing the tab or switching away mid-month: write the station straight away rather than waiting on the timer.
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });

// The month's look and sound, from the rain record and the time of year (js/country.js). The Barkly's dry
// season months have almost no rain in an ordinary year, so nothing here compares one month with its average.
function applySeason(g, now = false) {
  const m = g.moy(), L = seasonLook(g.S, m), wx = window.__kdWeather = L.wx;
  world.setAridity(L.arid);
  world.setWeather(wx, now);
  world.setPhase?.(L.phase, now);
  world.setSeason(SEASON[m], L.green, L.dryness, L.cloud, m);
  world.sync(g);
  sound.setScene({ month: m, dry: L.dryness, arid: L.arid, drought: g.S.mods.drought > g.S.t, wind: Math.max(wx.wind, L.lastRain > 150 ? 0.9 : 0.4 + L.dryness * 0.4), dust: wx.dust, storm: wx.storm, heat: wx.heat });
  announce(g.S, m, L.arid);
}

function openSettings(after) {
  const s = sheet(settingsHtml({ quality: world.low ? 'low' : 'high', soundOn: sound.on || (titleOpen && wantSound()) }), {
    onClick(e, close, el) {
      const b = e.target.closest('[data-set]'); if (!b) return;
      const k = b.dataset.set, v = b.dataset.v;
      if (k === 'close') { close(); after && after(); return; }
      if (k === 'quality') { if ((v === 'low') !== world.low) { save(); store.set(QKEY, v); location.reload(); } return; }
      if (k === 'sound') { store.set(SKEY, v); if (v === 'on' && titleOpen) titleSound(); else if (v === 'on' && !sound.on) sound.start(); if (v === 'off' && sound.on) sound.stop(); syncSoundPill(); }
      else settings.set(k, k === 'scale' ? +v : k === 'contrast' || k === 'captions' ? v === 'true' : v);
      b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      sound.click(false);
    },
    onInput(e) { const r = e.target.closest('[data-setv]'); if (r) settings.set(r.dataset.setv, +r.value / 100); },
  });
  return s;
}
function openAlmanac() {
  let known = {};
  const c = Saves.current(); if (c) known = Saves.read(c).S?.concepts || {};
  if (!titleOpen) known = game.S.concepts || {};
  sheet(almanacHtml(known), { wide: true, onClick(e, close) { if (e.target.closest('[data-close]')) close(); } });
}

const hooks = {
  advance,
  changed: saveSoon,
  menu(v) {
    if (v === 'resume') ui.hideModal();
    else if (v === 'help') { ui.hideModal(); ui.help(); }
    else if (v === 'tutorial') { ui.hideModal(); if (game.S.tut && game.S.tut.on) coach.skip?.(); else coach.start?.(); }
    else if (v === 'end') ui.ending(game.appraisal(), () => {});
    else if (v === 'sound') { const on = sound.toggle(); store.set(SKEY, on ? 'on' : 'off'); ui.hideModal(); ui.toast(on ? 'Sound on' : 'Sound off'); }
    else if (v === 'quality') { save(); store.set(QKEY, world.low ? 'high' : 'low'); location.reload(); }
    else if (v === 'settings') { ui.hideModal(); openSettings(); }
    else if (v === 'observe') { ui.hideModal(); observer.enter(); }
    else if (v === 'almanac') { ui.hideModal(); ui.openTab('almanac'); }
    else if (v === 'title') { save(); ui.hideModal(); if (Link.on) Link.exit(game); else showTitle(); }
    else if (v === 'reset') { ui.hideModal(); resetProgress(slot); }
  },
};
const ui = new UI(game, world, hooks);
// The goal banner (js/oz-ui.js): always on screen, scored the way the bank will score the station at the end.
// Click it to fold the detail away; the choice is remembered. It follows every refresh of the interface.
const GKEY = 'bullwaddy-goal';
const goal = OzUI.goal($('#ozGoal'), GOAL);
goal.el.classList.toggle('is-collapsed', store.get(GKEY) ? store.get(GKEY) === 'closed' : innerHeight < 860);
goal.el.addEventListener('click', () => store.set(GKEY, goal.el.classList.contains('is-collapsed') ? 'closed' : 'open'));
goal.el.tabIndex = 0; goal.el.setAttribute('aria-label', 'Your goal. Press Enter to show or hide the detail.');
goal.el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); goal.el.click(); } });
function syncGoal() {
  try { const G = goalState(game); goal.set({ why: G.why, kicker: game.linked ? 'Your goal · Bullwaddy in the national economy' : GOAL.kicker }); goal.update(G); goal.el.dataset.status = G.status; window.__goal = G; }
  catch (e) { console.warn('goal', e); }
}
{ const refresh = ui.refresh.bind(ui); ui.refresh = (...a) => { const r = refresh(...a); syncGoal(); return r; }; }
// The radio. Standing alone it plays this game's own station; framed by the hub it is the hub's radio.
let radioMode = 'own';
stationRadio(OzUI, $('#ozRadio'), { Art, linked: Link.on }).then(r => { radioMode = r.mode; document.body.dataset.radio = r.mode; if (r.mode === 'own' && !wantSound()) sound.music.restQuietly(); }).catch(e => console.warn('radio', e));
// Weather under the radio: storm rain in a wet-season storm, steady rain when it only rains, fire when a paddock burns.
let ambNow = '';
addEventListener('pagehide', () => { try { OzUI.radio.ambience(null, 0); } catch { /* no radio */ } }); // the hub's radio outlives this page
setInterval(() => {
  const quiet = titleOpen || !wantSound() || radioMode === 'silent';
  const a = quiet ? { kind: null, level: 0 } : ambienceFor({ fire: world.atmos?.fire || 0, storm: world.wxA?.storm || 0, rain: Math.max(world.rain || 0, world.restRain || 0), monthStorm: !!world.monthStorm });
  const key = a.kind + ':' + Math.round(a.level * 8);
  if (key !== ambNow) { ambNow = key; try { OzUI.radio.ambience(a.kind, a.level); } catch { /* no radio */ } }
}, 500);
try { Life.install?.(); } catch (e) { console.warn('portraits', e); }
ui.sound = sound;
// The coach and the guide belong to the interface. If either can't start, the game still plays without it.
const noCoach = { start() {}, skip() {}, hide() {}, sync() {}, notify() {} };
let coach = noCoach, guide = null;
try { if (Tut.Coach) coach = new Tut.Coach(ui, world); } catch (e) { console.warn('coach', e); coach = noCoach; }
ui.coach = coach;
try { if (GuideM.Guide) guide = new GuideM.Guide(ui, coach); } catch (e) { console.warn('guide', e); }
ui.guide = guide;
const observer = new Observer(world, {
  canEnter: () => !titleOpen && !ui.busy && $('#modal').classList.contains('hidden') && !ui.encOpenNow?.() && !document.querySelector('.t-sheet'),
  onEnter: () => { ui.closeDrawer(); hideNote(); coach.hide?.(); sound.setFocus(true); },
  onExit: () => { sound.setFocus(false); coach.sync?.(true); },
});
ui.observer = observer;
installCaptions(sound);
try { Keys.installKeys?.({ world, ui, isTitle: () => titleOpen, howTo: () => ui.help(), menu: () => ui.menu() }); } catch (e) { console.warn('keys', e); }
world.onPick = id => { if (!titleOpen && !ui.busy && !observer.on && id) ui.selectPaddock(id); };
world.onFrame = () => { ui.placeLabels?.(); sound.setTod(world.tod); sound.setListener?.(world.camera.position.y - (world.controls.target.y || 0), !!world.walkState); };
world.onFlash = d => sound.lightning?.(d);
// Small moments out on the land: a dog barking at a mob, and the engine and horn of a passing vehicle.
world.onBark = (x, z) => { const c = world.camera.position; sound.bark?.(Math.min(1, Math.hypot(c.x - x, c.z - z) / 700), 0); sound.stir?.(x, z); };
// The ear for the station's placed sounds (js/audio-land.js): where you stand on a walk, otherwise mostly where the
// camera looks. Four times a second, with the windmill's speed, the helicopter and the road train when they are
// about; the mobs (where they are, how many, how many calves) every two seconds.
let earN = 0, heliOn = false, truckOn = false;
setInterval(() => {
  if (!sound.on) return;
  const c = world.camera.position, t = world.controls.target, w = !!world.walkState, k = w ? 0 : 0.75;
  sound.setEar(c.x + (t.x - c.x) * k, c.z + (t.z - c.z) * k, t.x - c.x, t.z - c.z);
  sound.setMill?.(2.2 + (world.U?.wind?.value ?? 0.7) * 2.4);
  const h = world.anim ? world.heliAt : null, tr = world.anim ? world.trainAt : null;
  if (h) { sound.heli?.(true, h[0], h[1]); heliOn = true; } else if (heliOn) { sound.heli?.(false); heliOn = false; }
  if (tr) { sound.truck?.(true, tr[0], tr[1]); truckOn = true; } else if (truckOn) { sound.truck?.(false); truckOn = false; }
  if (earN++ % 8) return;
  const mobs = new Map();
  for (const b of world.cattle || []) { let m = mobs.get(b.mob); if (!m) mobs.set(b.mob, m = { x: 0, z: 0, n: 0, c: 0 }); const [x, z] = world.cattlePos(b); m.x += x; m.z += z; m.n++; if (b.calf) m.c++; }
  sound.setMobs?.([...mobs.values()].map(m => ({ x: m.x / m.n, z: m.z / m.n, n: m.n, calves: m.c / m.n })));
}, 250);
// Wildlife calls from where the birds are: kookaburras carry furthest, galahs least. Panned by where they sit in view.
world.onWild = (kind, x, z, n) => {
  const c = world.camera.position, t = world.controls.target, fx = t.x - c.x, fz = t.z - c.z, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz) || 1, fl = Math.hypot(fx, fz) || 1;
  const reach = { kookaburra: 950, cockatoos: 850, galahs: 600 }[kind] || 700; if (d > reach * 1.6) return;
  sound.wild?.(kind, Math.min(1, d / reach), Math.max(-1, Math.min(1, ((dx * -fz + dz * fx) / (d * fl)) * 0.8)), n);
};
world.onToot = () => sound.toot?.(Math.min(1, world.camera.position.distanceTo(world.controls.target) / 900));
let engT = 0;
setInterval(() => { const p = world.passerAt; if (!p && !engT) return; engT = p ? 1 : 0; const c = world.camera.position, d = p ? Math.hypot(c.x - p[0], c.z - p[1]) : 1e9; sound.setEngine?.(p ? Math.min(1, p[2] / 12 + 0.25) * Math.max(0, 1 - d / 650) : 0); }, 250);

function setGameUI(show) {
  for (const id of ['#hud', '#dock', '#advance', '#ticker', '#observeBtn', '#labels']) $(id)?.classList.toggle('hidden', !show);
}
function savedSummary() { const c = Saves.current(); return c ? Saves.read(c).sum : null; }
function showTitle() {
  save(); titleOpen = true; document.body.classList.add('title-open'); slot = null; hideNote(true); ui.closeDrawer(); setGameUI(false); observer.exit(); ui.encClose?.(true);
  game = Game.create(20270301, STATION_NAME); ui.setGame(game);
  const sum = savedSummary(); refreshTitleMenu();
  $('#tName').textContent = STATION_NAME; world.setSign(STATION_NAME);
  $('#title').classList.remove('hidden');
  $('#qLabel').textContent = `Graphics: ${world.low ? 'low' : 'high'}`;
  liveTitle();
  titleSound();
  setTimeout(() => (sum ? $('#contBtn') : $('#newBtn'))?.focus({ preventScroll: true }), 50);
}
function refreshTitleMenu() {
  const sum = savedSummary(), all = Saves.list(), n = all.filter(s => s.S).length, any = all.some(s => s.S || s.autos.length || s.damaged);
  $('#contBtn').classList.toggle('hidden', !sum); $('#contSub').textContent = sum || '';
  $('#storyBtn')?.classList.add('hidden'); // story mode belonged to Kurrajong Downs; every station here is a classic game
  $('#loadBtn').classList.toggle('hidden', !any); $('#loadSub').textContent = `${n} of ${Saves.SLOTS} slots used`;
  $('#resetBtn').classList.toggle('hidden', !any);
}

// The title is the station itself at last light (js/title-scene.js). Its mood follows the saved station (green
// after a good wet, bleached late in a dry year), or a new station's first March.
function liveTitle() {
  if (!titleOpen) return;
  const c = Saves.current(); let S = c ? Saves.read(c).S : null;
  let g = game; if (S && S.climate) { try { g = new Game(JSON.parse(JSON.stringify(S))); } catch { g = game; } }
  applySeason(g, true);
  if (g !== game) world.setSign(g.S.farmName || STATION_NAME);
  titleShot(world, { tall: innerHeight > innerWidth * 1.15 });
}

// Title sound: the title theme and the land's ambience, once the browser allows sound (after a click or key).
function titleSound() {
  if (!titleOpen || !wantSound()) { syncSoundPill(); return; }
  sound.start(); sound.music.startTitle(); syncSoundPill();
}
const audioBlocked = () => sound.music.blocked || (sound.ctx && sound.ctx.state === 'suspended');
function unlockSound() { if (!titleOpen || !wantSound()) return; try { sound.ctx?.resume(); } catch { /* not yet */ } sound.music.unlock(); setTimeout(syncSoundPill, 300); }
addEventListener('pointerdown', unlockSound, true); addEventListener('keydown', unlockSound, true);
function syncSoundPill() {
  const b = $('#tSound'); if (!b) return;
  const on = wantSound(), wait = on && audioBlocked();
  b.setAttribute('aria-pressed', String(on));
  b.querySelector('span').textContent = !on ? 'Sound off' : wait ? 'Tap for sound' : 'Sound on';
  b.classList.toggle('wait', wait);
}
setInterval(() => { if (titleOpen) syncSoundPill(); }, 1500);

// Starting over. Each station has its own slot, so deleting one leaves the others; settings are kept apart.
// From inside a station, reset deletes that station only. From the title it can clear every slot, and optionally settings.
const SETTING_KEYS = ['bullwaddy-settings', 'bullwaddy-cinematic', 'bullwaddy-howto-page', SKEY, QKEY];
function resetProgress(only = null) {
  const sums = only ? [Saves.read(only).sum].filter(Boolean) : Saves.list().map(s => s.sum || s.autos[0]?.sum).filter(Boolean);
  sheet(resetHtml(sums, !!only), {
    onClick(e, close, el) {
      if (e.target.closest('[data-close]')) { close(); return; }
      if (!e.target.closest('[data-reset]')) return;
      const all = el.querySelector('#resetAll')?.checked;
      clearTimeout(saveTimer);
      if (only) { slot = null; Saves.remove(only); } else Saves.removeAll();
      close(); sound.click?.(false);
      if (all) { SETTING_KEYS.forEach(k => store.del(k)); location.reload(); return; }
      if (titleOpen) { refreshTitleMenu(); liveTitle(); $('#newBtn')?.focus({ preventScroll: true }); } else showTitle();
      ui.toast(only ? 'That station has been deleted. Any other stations are still saved.' : 'Progress reset. The station is waiting for you.');
    },
  });
}
// A new station goes into the first empty slot. If all are full, the player picks which station it replaces.
function withSlot(go) {
  const free = Saves.firstFree(); if (free) { go(free); return; }
  sheet(pickSlotHtml(Saves.list()), {
    onClick(e, close, el) {
      if (e.target.closest('[data-close]')) { close(); return; }
      const pick = e.target.closest('[data-pick]');
      if (pick) { el.querySelectorAll('[data-pick]').forEach(b => b.setAttribute('aria-pressed', String(b === pick))); const go2 = el.querySelector('[data-go]'); go2.disabled = false; go2.dataset.n = pick.dataset.pick; go2.textContent = `Replace ${pick.dataset.name}`; return; }
      const b = e.target.closest('[data-go]'); if (b && b.dataset.n) { const n = +b.dataset.n; close(); Saves.remove(n); go(n); }
    },
  });
}
// The load screen: every slot, with its earlier months. Deleting asks twice, in place.
function openSlots() {
  const s = sheet(slotsHtml(Saves.list(), Saves.current()), {
    wide: true,
    onClick(e, close, el) {
      if (e.target.closest('[data-close]')) { close(); return; }
      const b = e.target.closest('[data-slot]'); if (!b) return;
      const n = +b.dataset.slot, act = b.dataset.do;
      sound.click?.(false);
      if (act === 'play') { close(); loadSlot(n); }
      else if (act === 'restore') { close(); restoreAuto(n, b.dataset.key); }
      else if (act === 'earlier') { el.querySelector(`#earlier${n}`)?.classList.toggle('hidden'); b.setAttribute('aria-expanded', String(!el.querySelector(`#earlier${n}`)?.classList.contains('hidden'))); }
      else if (act === 'delete') { el.querySelector(`#del${n}`)?.classList.remove('hidden'); b.classList.add('hidden'); el.querySelector(`#del${n} [data-do=sure]`)?.focus(); }
      else if (act === 'keep') { el.querySelector(`#del${n}`)?.classList.add('hidden'); el.querySelector(`[data-slot="${n}"][data-do=delete]`)?.classList.remove('hidden'); }
      else if (act === 'sure') { Saves.remove(n); close(); refreshTitleMenu(); liveTitle(); ui.toast('That station has been deleted.'); if (Saves.any()) openSlots(); }
    },
  });
  return s;
}
function loadSlot(n) {
  const r = Saves.read(n);
  if (r.S) { try { start(new Game(r.S), false, n); return; } catch (err) { console.warn('Save could not be loaded', err); } }
  // The slot is damaged (or failed to start). Never delete it here: offer the newest autosave instead.
  const back = r.autos[0];
  sheet(damagedHtml(back), {
    onClick(e, close) {
      if (e.target.closest('[data-close]')) { close(); return; }
      if (e.target.closest('[data-go]') && back) { close(); restoreAuto(n, back.key); }
    },
  });
}
function restoreAuto(n, key) {
  const A = Saves.readAuto(key);
  if (!A) { ui.toast('That earlier month could not be read.', true); return; }
  // Keep the station as it stands among the earlier months first, so going back can itself be undone.
  const cur = Saves.read(n).S; if (cur) Saves.autosave(n, cur);
  Saves.save(n, A);
  try { start(new Game(A), false, n); ui.toast(`Back to ${Saves.dateOf(A.t)}.`); } catch (err) { console.warn('Autosave could not be loaded', err); ui.toast('That earlier month could not be loaded.', true); }
}
function start(g, fresh, n) {
  if (wantSound()) sound.start();
  try { Narr.ensure?.(g.S); } catch (e) { console.warn('narrative', e); }
  sound.music.stopTitle();
  game = g; titleOpen = false; document.body.classList.remove('title-open'); slot = n; if (n) Saves.setLast(n); world.orbit = false; world.hold = false; world.setTime(16.2);
  syncSoundPill();
  $('#title').classList.add('hidden'); setGameUI(true);
  ui.setGame(game); applySeason(game, true);
  world.setSign(g.S.farmName || STATION_NAME);
  world.focusAnim = null; world.controls.target.set(0, 0, 10);
  world.camera.position.set(235, 140, 330);
  save();
  // A fresh station gets its first autosave straight away.
  if (n && (fresh || !Saves.read(n).autos.length)) autosave();
  hideNote(true);
  if (fresh) coach.start?.(false);
  ui.flushConcepts?.(); coach.sync?.(true);
}

function skipOnce() { world.skip(); }
// Each step of the month's wrap-up belongs to the interface. A step that is missing or throws is skipped, so
// the month always finishes and the Advance button always comes back.
const step = (name, args, next) => { let gone = false; const go = () => { if (gone) return; gone = true; next(); }; try { if (typeof ui[name] === 'function') ui[name](...args, go); else go(); } catch (e) { console.warn(name, e); go(); } };
function runEvents(list, done) { if (!list.length) return done(); const id = list.shift(); step('event', [id], () => runEvents(list, done)); }
const padName = id => { try { return game.meta(id).name; } catch { return 'the paddock'; } };
function advance(force) {
  if (ui.busy || game.S.over || titleOpen || observer.on) return;
  if (force !== true) { let due = []; try { due = (ui.tasks?.() || []).filter(t => t.due || (t.ask && !ui.asked[t.ask])); } catch { due = []; } if (due.length && ui.confirmFinish) { ui.confirmFinish(due, () => advance(true)); return; } }
  // A station linked to the OzBot hub asks the hub first: it sends the economy for the month, or says a decision is owed on the map.
  if (Link.on && !Link.cleared(game)) { Link.requestMonth(game, ui).then(ok => { if (ok) advance(true); }); return; }
  coach.notify?.('advance'); coach.hide?.(); hideNote();
  ui.busy = true; $('#advance').disabled = true; ui.closeDrawer(); ui.hideLabels = true;
  let before = null; try { before = Narr.snapshot?.(game); } catch { before = null; }
  const R = game.advance();
  let story = {}; try { story = Narr.reviewMonth?.(game, R, before) || {}; } catch (e) { console.warn('review', e); }
  const mm = Math.round(R.weather.rain), rainTxt = mm < 1 ? 'No rain' : `${mm} mm of rain${R.weather.storm ? ', and storms' : ''}`;
  const monthName = ui.monthName ? ui.monthName(R.m) : game.longLabel(R.t).split(' ')[0];
  $('#capM').textContent = monthName; $('#capT').textContent = rainTxt; $('#capS').textContent = `${SEASON[R.m]} ${game.year(R.t)}`; $('#caption').classList.remove('hidden');
  // The radio in the kitchen, as the light goes.
  const capR = $('#capR'); capR.classList.remove('on'); capR.textContent = '';
  let radioT = 0;
  if (!world.reduced) { try { capR.textContent = radioLine(game, R); } catch (e) { console.warn('radio', e); } radioT = setTimeout(() => { capR.classList.add('on'); sound.wireless?.(5.5); }, 700); }
  world.onRain = k => sound.setRain(k);
  // The month's work out on the run: a muster, a burn or a fire in a paddock, and the road train leaving with the sale cattle.
  world.onJob = j => {
    const c = j.id && world.pads[j.id] ? world.pads[j.id].center : null;
    if (j.kind === 'muster') { $('#capT').textContent = `Mustering ${padName(j.id)}`; if (c) setTimeout(() => sound.stir?.(c.x, c.z), 1200); }
    else if (j.kind === 'burn') $('#capT').textContent = `Early burn in ${padName(j.id)}`;
    else if (j.kind === 'fire') { $('#capT').textContent = `Fire in ${padName(j.id)}`; sound.cue?.('major', 'fire'); }
    else if (j.kind === 'truck') { $('#capT').textContent = `${Math.round(j.head || 0).toLocaleString('en-AU')} head on the road train`; sound.gateAt?.(30, 12); }
  };
  $('#scene').addEventListener('pointerdown', skipOnce, { once: true });
  sound.monthStart?.(R);
  world.playMonth(R, game, () => {
    sound.setRain(0); sound.machinery?.(false); sound.heli?.(false); sound.truck?.(false); clearTimeout(radioT); capR.classList.remove('on'); sound.wireless?.(0);
    $('#caption').classList.add('hidden'); $('#scene').removeEventListener('pointerdown', skipOnce);
    applySeason(game); ui.hideLabels = false; ui.refresh();
    step('moment', [story.moment], () => step('report', [R], () => step('runClaims', [], () => runEvents((R.events || []).slice(), () => {
      ui.busy = false; $('#advance').disabled = false;
      if (!game.S.over) { try { showNote(kitchenNote(game, R), sound); } catch (e) { console.warn('note', e); } }
      ui.refresh(); save(); autosave(); if (Link.on) { Link.monthDone(game, R); Link.preview(() => game, () => ui.refresh()); }
      ui.flushConcepts?.(); coach.sync?.(true);
      // Something a card asked to open afterwards (the annual report), now that the screen is free again.
      const then = ui.whenFree; ui.whenFree = null;
      if (game.S.over) ui.ending(game.appraisal(), () => {});
      else if (then) { try { then(); } catch (e) { console.warn('after the month', e); } }
    }))));
  });
}

let pendingName = STATION_NAME;
function newEnterprise() {
  sheet(newEnterpriseHtml(pendingName), {
    onClick(e, close) {
      if (e.target.closest('[data-close]')) { close(); return; }
      if (e.target.closest('[data-start]')) { close(); const name = ($('#nameIn')?.value || pendingName).trim() || STATION_NAME; withSlot(n => start(Game.create((Date.now() ^ (Math.random() * 1e9)) & 0x7fffffff, name), true, n)); }
    },
    onInput(e) { if (e.target.id === 'nameIn') { const v = e.target.value.trim() || STATION_NAME; pendingName = v; $('#tName').textContent = v; game.S.farmName = v; world.setSign(v); } },
  }).el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nameIn') { e.preventDefault(); e.currentTarget.querySelector('[data-start]').click(); } });
}
function continueFarm() { const c = Saves.current(); if (c) loadSlot(c); else openSlots(); }
$('#newBtn').onclick = newEnterprise;
$('#loadBtn').onclick = openSlots;
$('#resetBtn').onclick = () => resetProgress();
$('#tSound').onclick = () => { const on = !wantSound(); store.set(SKEY, on ? 'on' : 'off'); if (on) { titleSound(); unlockSound(); } else sound.stop(); syncSoundPill(); };
$('#contBtn').onclick = continueFarm;
$('#almBtn').onclick = openAlmanac;
$('#howBtn').onclick = () => { try { HowTo.openHowTo?.(sheet, { at: 0 }); } catch (e) { console.warn('how to', e); } };
$('#setBtn').onclick = () => openSettings(() => { $('#qLabel').textContent = `Graphics: ${world.low ? 'low' : 'high'}`; });
ui.openSettings = openSettings;

loadStep(0.7, 'Building the station');
showTitle();
await Promise.race([world.ready, new Promise(r => setTimeout(r, 15000))]);
loadStep(0.9, 'Lighting the evening');
// Opened by the OzBot hub: skip the title and play the station the hub hands over.
if (Link.on) { loadStep(0.95, 'Fetching your station from the map'); start(await Link.fetchFarm(), false, null); Link.preview(() => game, () => ui.refresh()); }
loadStep(1);
{ const el = $('#loading'); el.classList.add('done'); setTimeout(() => el.remove(), 600); }
dispatchEvent(new Event('kd:loaded'));
window.__game = () => game; window.__applySeason = now => applySeason(game, now); window.__ui = ui; window.__world = world; window.__observer = observer;
