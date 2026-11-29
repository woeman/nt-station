// Boot: fonts, the 3D world, the title screen, the month loop and saving.
import { World } from './world.js';
import { Game } from './sim.js';
import { UI } from './ui.js';
import { SEASON, RAIN_MEAN } from './data.js';
import { aridityOf, announce, weatherOf, wetShare } from './country.js';
import { Sound } from './audio.js';
import { Coach } from './tutorial.js';
import { Guide } from './guide.js';
import { Observer } from './observe.js';
import { settings, apply as applySettings, settingsHtml } from './settings.js';
import { sheet, almanacHtml, newEnterpriseHtml, resetHtml, slotsHtml, pickSlotHtml, damagedHtml } from './title.js';
import { LivingTitle } from './title-scene.js';
import { ensure as ensureStory, snapshot, reviewMonth } from './narrative.js';
import './portraits.js';
import { install as installLife } from './portrait-life.js';
import * as Art from './assets.js';
import { newStory, runStory, castStory, castClassic, installStory, upgradeSaga } from './story.js';
import { radioLine, kitchenNote, showNote, hideNote } from './moments.js';
import { scarLook } from './gfx/firescar.js';
import { PAD_GEO } from './gfx/layout.js';
import { installTouch } from './touch.js';
import * as Saves from './saves.js';
import { installKeys } from './a11y.js';
import { installCaptions } from './captions.js';
import { openHowTo } from './howto.js';
import * as Link from './linked/bridge.js'; // does nothing unless the OzBot hub opened this page with ?linked=1
installStory(UI);

const $ = s => document.querySelector(s);
// The loading screen fills a bar as the boot steps finish, then fades once the farm and the title painting are up.
const loadStep = (p, text) => { const el = $('#loading'); if (!el) return; el.style.setProperty('--p', p); el.classList.add('steps'); const t = el.querySelector('span'); if (t && text) t.textContent = text; };
loadStep(0.3, 'Loading the farm');
const QKEY = 'kurrajong-quality';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* storage unavailable */ } },
};
applySettings();
Saves.migrate();

const q = store.get(QKEY);
const low = q ? q === 'low' : (matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 600);
try { await Promise.race([Promise.all(['400 40px "Libre Caslon Display"', '400 16px "Source Serif 4"', '400 15px "Archivo"', '800 40px "Big Shoulders Stencil Display"', '800 40px "Big Shoulders Stencil"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]); } catch { /* fonts fall back */ }
loadStep(0.45, 'Building the farm');

let world;
try { world = new World($('#scene'), { low }); }
catch (e) { $('#loading').innerHTML = '<b>Kurrajong Downs</b><span>This device could not start 3D graphics (WebGL). Try another browser.</span>'; throw e; }
// Reduce motion: the world reads world.reduced for flights, pans, walks and lightning; the camera stops gliding
// on after a drag, too. Colours: the paddock labels and records redraw in the colour-blind palette.
const motion = () => { world.reduced = settings.reduced(); world.controls.enableDamping = !world.reduced; };
motion();
settings.on(k => { if (k === 'motion') { motion(); if (titleOpen) liveTitle(); } if (k === 'colours' && !titleOpen) { ui.updateLabelText(); ui.tab && ui.render(); } });
const setOffset = () => { world.panelOffset = innerWidth > 820 && innerHeight > 500 ? 0.16 : innerHeight <= 500 && innerWidth > innerHeight ? 0.24 : 0; }; setOffset(); addEventListener('resize', setOffset);
Art.applyTextures();

let game = Game.create(20270301, 'Kurrajong Downs');
const sound = new Sound(); const SKEY = 'kurrajong-sound';
installTouch({ sound, wantSound: () => wantSound() });
window.__kdSound = sound; // for checking sound and music from the browser console
window.__kdWorld = world; // for checking the 3D world (scenery models: __kdWorld.modelsLoaded)
const wantSound = () => store.get(SKEY) !== 'off';
sound.setVolumes(settings.all());
settings.on(() => sound.setVolumes(settings.all()));
// The farm being played lives in save slot `slot`. Saving is quiet; if the browser refuses it (storage full or
// blocked), say so once, because a farm that isn't being saved shouldn't look as if it is.
let titleOpen = true, saveTimer = null, slot = null, saveWarned = false;
const saveFailed = () => { if (saveWarned) return; saveWarned = true; ui.toast("This browser isn't letting the game save, so progress may be lost if the page closes.", true); };
const save = () => { clearTimeout(saveTimer); if (titleOpen || !slot) return; if (Saves.save(slot, game.S)) saveWarned = false; else saveFailed(); };
const saveSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); if (Link.on && !titleOpen) Link.changed(game); };
const autosave = () => { if (!titleOpen && slot && !Saves.autosave(slot, game.S)) saveFailed(); };
// Closing the tab or switching away mid-month: write the farm straight away rather than waiting on the timer.
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });

function applySeason(g, now = false) {
  const m = g.moy(), base = [0.22, 0.18, 0.25, 0.35, 0.48, 0.62, 0.72, 0.82, 0.88, 0.74, 0.5, 0.3][m];
  const r = g.S.climate.rain, r3 = r.slice(-3).reduce((a, b) => a + b, 0), m3 = [1, 2, 3].reduce((s, i) => s + RAIN_MEAN[(m - i + 12) % 12], 0);
  const ratio = r3 / m3, last = (r[r.length - 1] ?? RAIN_MEAN[m]) / RAIN_MEAN[(m + 11) % 12];
  const green = Math.max(0.05, Math.min(1, base * (0.55 + 0.45 * Math.min(1.6, ratio))));
  const dryness = Math.max(0, Math.min(0.8, 1 - ratio)) * ([11, 0, 1, 2].includes(m) ? 1 : 0.6);
  const arid = aridityOf(g.S, m);
  const wx = window.__kdWeather = weatherOf(g.S, m, arid);
  world.setAridity(arid);
  world.setWeather(wx, now);
  world.setSeason(SEASON[m], green, dryness, Math.min(1, last / 1.6), m);
  world.sync(g);
  // Story mode: the January fire's scar along the northern boundary, and its regrowth. Classic mode has none.
  world.setFireScar?.(g.S.saga ? scarLook(g.S.t - (g.S.saga.lastFire ?? -2), m) : null);
  sound.setScene({ month: m, dry: dryness, arid, drought: g.S.mods.drought > g.S.t, wind: Math.max(wx.wind, last > 1.6 ? 0.9 : 0.4 + dryness * 0.4), dust: wx.dust, storm: wx.storm, heat: wx.heat });
  announce(g.S, m, arid);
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
  if (!titleOpen) known = game.S.concepts;
  sheet(almanacHtml(known), { wide: true, onClick(e, close) { if (e.target.closest('[data-close]')) close(); } });
}

const hooks = {
  advance,
  changed: saveSoon,
  menu(v) {
    if (v === 'resume') ui.hideModal();
    else if (v === 'help') { ui.hideModal(); ui.help(); }
    else if (v === 'tutorial') { ui.hideModal(); if (game.S.tut && game.S.tut.on) coach.skip(); else coach.start(); }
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
installLife();
ui.sound = sound;
const coach = new Coach(ui, world); ui.coach = coach;
const guide = new Guide(ui, coach); ui.guide = guide;
const observer = new Observer(world, {
  canEnter: () => !titleOpen && !ui.busy && $('#modal').classList.contains('hidden') && !ui.encOpenNow() && !document.querySelector('.t-sheet'),
  onEnter: () => { ui.closeDrawer(); hideNote(); coach.hide?.(); sound.setFocus(true); },
  onExit: () => { sound.setFocus(false); coach.sync(true); },
});
ui.observer = observer;
installCaptions(sound);
installKeys({ world, ui, isTitle: () => titleOpen, howTo: () => ui.help(), menu: () => ui.menu() });
world.onPick = id => { if (!titleOpen && !ui.busy && !observer.on && id) ui.selectPaddock(id); };
world.onFrame = () => { ui.placeLabels(); sound.setTod(world.tod); sound.setListener?.(world.camera.position.y - (world.controls.target.y || 0), !!world.walkState); };
world.onFlash = d => sound.lightning?.(d);
// Small moments out on the land: a dog barking at the mob, and the engine and horn of a passing vehicle.
world.onBark = (x, z) => { const c = world.camera.position; sound.bark?.(Math.min(1, Math.hypot(c.x - x, c.z - z) / 700), 0); sound.stir?.(x, z); };
// The ear for the farm's placed sounds (js/audio-land.js): where you stand on a walk, otherwise mostly where the camera
// looks. Four times a second, with the windmill's speed; the mobs (where they are, how many, how many lambs) every two.
let earN = 0;
setInterval(() => {
  if (!sound.on) return;
  const c = world.camera.position, t = world.controls.target, w = !!world.walkState, k = w ? 0 : 0.75;
  sound.setEar(c.x + (t.x - c.x) * k, c.z + (t.z - c.z) * k, t.x - c.x, t.z - c.z);
  sound.setMill?.(2.2 + (world.U?.wind?.value ?? 0.7) * 2.4);
  if (earN++ % 8) return;
  const mobs = new Map();
  for (const sh of world.sheep || []) { let m = mobs.get(sh.mob); if (!m) mobs.set(sh.mob, m = { x: 0, z: 0, n: 0, l: 0 }); const [x, z] = world.sheepPos(sh); m.x += x; m.z += z; m.n++; if (sh.lamb) m.l++; }
  sound.setMobs?.([...mobs.values()].map(m => ({ x: m.x / m.n, z: m.z / m.n, n: m.n, lambs: m.l / m.n })));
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
  for (const id of ['#hud', '#dock', '#advance', '#ticker', '#observeBtn']) $(id).classList.toggle('hidden', !show);
  $('#labels').classList.toggle('hidden', !show);
}
function savedSummary() { const c = Saves.current(); return c ? Saves.read(c).sum : null; }
function showTitle() {
  save(); titleOpen = true; slot = null; hideNote(true); ui.closeDrawer(); setGameUI(false); observer.exit(); castClassic(); ui.encClose?.(true);
  game = Game.create(20270301, 'Kurrajong Downs'); ui.setGame(game); applySeason(game, true);
  const sum = savedSummary(); refreshTitleMenu();
  $('#tName').textContent = 'Kurrajong Downs'; world.setSign('Kurrajong Downs');
  $('#title').classList.remove('hidden');
  world.camera.position.set(300, 58, 330); world.controls.target.set(0, 0, 0); world.orbit = !world.reduced; world.setTime(17.4);
  $('#qLabel').textContent = `Graphics: ${world.low ? 'low' : 'high'}`;
  const tall = innerHeight > innerWidth * 1.15;
  if (!$('#tArt').classList.contains('has-art')) Art.fill($('#tArt'), tall ? ['branding:title-mobile', 'branding:title'] : ['branding:title'], { alt: '' });
  liveTitle();
  titleSound();
  setTimeout(() => (sum ? $('#contBtn') : $('#storyBtn')).focus({ preventScroll: true }), 50);
}
function refreshTitleMenu() {
  const sum = savedSummary(), all = Saves.list(), n = all.filter(s => s.S).length, any = all.some(s => s.S || s.autos.length || s.damaged);
  $('#contBtn').classList.toggle('hidden', !sum); $('#contSub').textContent = sum || '';
  $('#loadBtn').classList.toggle('hidden', !any); $('#loadSub').textContent = `${n} of ${Saves.SLOTS} slots used`;
  $('#resetBtn').classList.toggle('hidden', !any);
}

// The living title painting. Its mood follows the saved farm (dry or after rain), or a new farm's first autumn.
let living = null, livingInit = null;
function titleMood() {
  const c = Saves.current(); let S = c ? Saves.read(c).S : null;
  if (!S || !S.climate) S = game.S;
  const arid = aridityOf(S, (2 + S.t) % 12);
  return { wet: wetShare(arid), dust: Math.max(0, Math.min(1, arid * 1.4 - 0.25)) };
}
function liveTitle() {
  const want = titleOpen && !world.reduced;
  if (!want) { living?.stop(); $('#tArt').classList.remove('live'); world.hold = false; return; }
  const mood = titleMood();
  document.documentElement.style.setProperty('--kd-wet', mood.wet.toFixed(3));
  if (!livingInit) { living = new LivingTitle($('#tArt'), { low: world.low }); livingInit = living.init().catch(e => { console.warn('Living title', e); return false; }); }
  livingInit.then(ok => {
    if (!ok || !titleOpen || world.reduced) { if (!ok) world.hold = false; return; }
    living.setMood(mood); living.start();
    // The painting covers the farm, so the 3D world can rest until a game begins.
    world.hold = true;
  });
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

// Starting over. Each farm has its own slot, so deleting one leaves the others; settings are kept apart.
// From inside a farm, reset deletes that farm only. From the title it can clear every slot, and optionally settings.
const SETTING_KEYS = ['kurrajong-settings', 'kurrajong-cinematic', SKEY, QKEY];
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
      if (titleOpen) { refreshTitleMenu(); $('#storyBtn').focus({ preventScroll: true }); } else showTitle();
      ui.toast(only ? 'That farm has been deleted. Any other farms are still saved.' : 'Progress reset. The farm is waiting for you.');
    },
  });
}
// A new farm goes into the first empty slot. If all are full, the player picks which farm it replaces.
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
      else if (act === 'sure') { Saves.remove(n); close(); refreshTitleMenu(); liveTitle(); ui.toast('That farm has been deleted.'); if (Saves.any()) openSlots(); }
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
  // Keep the farm as it stands among the earlier months first, so going back can itself be undone.
  const cur = Saves.read(n).S; if (cur) Saves.autosave(n, cur);
  Saves.save(n, A);
  try { start(new Game(A), false, n); ui.toast(`Back to ${Saves.dateOf(A.t)}.`); } catch (err) { console.warn('Autosave could not be loaded', err); ui.toast('That earlier month could not be loaded.', true); }
}
function start(g, fresh, n) {
  if (wantSound()) sound.start();
  if (g.S.saga) { upgradeSaga(g.S); castStory(); } else castClassic();
  ensureStory(g.S);
  sound.music.stopTitle();
  game = g; titleOpen = false; slot = n; if (n) Saves.setLast(n); world.orbit = false; world.setTime(16.2);
  liveTitle(); syncSoundPill();
  $('#title').classList.add('hidden'); setGameUI(true);
  ui.setGame(game); applySeason(game, true);
  world.focusAnim = null; world.controls.target.set(0, 0, 10);
  world.camera.position.set(235, 140, 330);
  world.setSites?.(g.S.saga ? { trail: g.S.saga.trail === 'grant' ? 'blocked' : g.S.saga.trail, crossing: g.S.saga.crossing } : { trail: 'repaired', crossing: 'repaired' });
  save();
  // A fresh farm, or one brought over from the old single save, gets its first autosave straight away.
  if (n && (fresh || !Saves.read(n).autos.length)) autosave();
  hideNote(true);
  const begin = () => { if (fresh) coach.start(false); ui.flushConcepts(); coach.sync(true); const n = g.S.saga?.notes?.find(x => x.t === g.S.t); if (n && !fresh) showNote(n, sound); };
  if (g.S.saga && !g.S.saga.done.home) { ui.busy = true; setTimeout(() => runStory(game, ui, () => { ui.busy = false; ui.refresh(); save(); begin(); }), 900); }
  else begin();
}

function skipOnce() { world.skip(); }
function runEvents(list, done) { if (!list.length) return done(); const id = list.shift(); ui.event(id, () => runEvents(list, done)); }
function advance(force) {
  if (ui.busy || game.S.over || titleOpen || observer.on) return;
  if (force !== true) { const due = ui.tasks().filter(t => t.due); if (due.length) { ui.confirmFinish(due, () => advance(true)); return; } }
  // A farm linked to the OzBot hub asks the hub first: it sends the economy for the month, or says a decision is owed on the map.
  if (Link.on && !Link.cleared(game)) { Link.requestMonth(game, ui).then(ok => { if (ok) advance(true); }); return; }
  coach.notify('advance'); coach.hide(); hideNote();
  ui.busy = true; $('#advance').disabled = true; ui.closeDrawer(); ui.hideLabels = true;
  const before = snapshot(game);
  const R = game.advance();
  const story = reviewMonth(game, R, before);
  const rainTxt = `${R.weather.rain} mm of rain${R.weather.frost ? ', and a frost' : ''}${R.weather.hail ? ', and hail' : ''}`;
  $('#capM').textContent = ui.monthName(R.m); $('#capT').textContent = rainTxt; $('#capS').textContent = `${SEASON[R.m]} ${game.year(R.t)}`; $('#caption').classList.remove('hidden');
  // The wireless in the kitchen, as the light goes.
  const capR = $('#capR'); capR.classList.remove('on'); capR.textContent = '';
  let radioT = 0;
  if (!world.reduced) { try { capR.textContent = radioLine(game, R); } catch (e) { console.warn('radio', e); } radioT = setTimeout(() => { capR.classList.add('on'); sound.wireless?.(5.5); }, 700); }
  world.onRain = k => sound.setRain(k);
  // A job in a paddock: the gate opened for the tractor, then the diesel at work out there.
  world.onJob = j => { $('#capT').textContent = `${j.kind === 'harvest' ? 'Harvesting' : 'Sowing'} ${game.meta(j.id).name}`; const g = PAD_GEO[j.id], [x, z] = g ? [g.reduce((a, p) => a + p[0], 0) / g.length, g.reduce((a, p) => a + p[1], 0) / g.length] : [undefined, undefined]; if (x !== undefined) sound.gateAt?.(x, z); sound.machinery?.(true, x, z, 1.8); };
  $('#scene').addEventListener('pointerdown', skipOnce, { once: true });
  sound.monthStart?.(R);
  world.playMonth(R, game, () => {
    sound.setRain(0); sound.machinery?.(false); clearTimeout(radioT); capR.classList.remove('on'); sound.wireless?.(0);
    $('#caption').classList.add('hidden'); $('#scene').removeEventListener('pointerdown', skipOnce);
    applySeason(game); ui.hideLabels = false; ui.refresh();
    ui.moment(story.moment, () => ui.report(R, () => ui.runClaims(() => runEvents(R.events.slice(), () => runStory(game, ui, () => {
      ui.busy = false;
      if (game.S.saga && !game.S.over) { try { showNote(kitchenNote(game, R), sound); } catch (e) { console.warn('note', e); } }
      ui.refresh(); save(); autosave(); if (Link.on) Link.monthDone(game, R);
      ui.flushConcepts(); coach.sync(true);
      if (game.S.over) ui.ending(game.appraisal(), () => {});
    })))));
  });
}

let pendingName = 'Kurrajong Downs';
function newEnterprise() {
  sheet(newEnterpriseHtml(pendingName), {
    onClick(e, close) {
      if (e.target.closest('[data-close]')) { close(); return; }
      if (e.target.closest('[data-start]')) { close(); const name = ($('#nameIn')?.value || pendingName).trim() || 'Kurrajong Downs'; withSlot(n => start(Game.create((Date.now() ^ (Math.random() * 1e9)) & 0x7fffffff, name), true, n)); }
    },
    onInput(e) { if (e.target.id === 'nameIn') { const v = e.target.value.trim() || 'Kurrajong Downs'; pendingName = v; $('#tName').textContent = v; game.S.farmName = v; world.setSign(v); } },
  }).el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nameIn') { e.preventDefault(); e.currentTarget.querySelector('[data-start]').click(); } });
}
function continueFarm() { const c = Saves.current(); if (c) loadSlot(c); else openSlots(); }
$('#newBtn').onclick = newEnterprise;
$('#storyBtn').onclick = () => withSlot(n => start(newStory('Kurrajong Downs'), true, n));
$('#loadBtn').onclick = openSlots;
$('#resetBtn').onclick = () => resetProgress();
$('#tSound').onclick = () => { const on = !wantSound(); store.set(SKEY, on ? 'on' : 'off'); if (on) { titleSound(); unlockSound(); } else sound.stop(); syncSoundPill(); };
$('#contBtn').onclick = continueFarm;
$('#almBtn').onclick = openAlmanac;
$('#howBtn').onclick = () => openHowTo(sheet, { story: true, at: 0 });
$('#setBtn').onclick = () => openSettings(() => { $('#qLabel').textContent = `Graphics: ${world.low ? 'low' : 'high'}`; });
ui.openSettings = openSettings;

loadStep(0.7, 'Building the farm');
showTitle();
await Promise.race([world.ready, new Promise(r => setTimeout(r, 15000))]);
// Give the title painting a moment to arrive (it usually has: it starts loading with the page), so the screen
// opens on the painting rather than a blank sky. Never wait more than a few seconds for it.
loadStep(0.9, 'Lighting the evening');
await new Promise(res => { const t0 = Date.now(), look = () => ($('#tArt').classList.contains('has-art') || Date.now() - t0 > 4000) ? res() : setTimeout(look, 80); look(); });
// Opened by the OzBot hub: skip the title and play the farm the hub hands over.
if (Link.on) { loadStep(0.95, 'Fetching your farm from the map'); start(await Link.fetchFarm(), false, null); }
loadStep(1);
{ const el = $('#loading'); el.classList.add('done'); setTimeout(() => el.remove(), 600); }
dispatchEvent(new Event('kd:loaded'));
window.__game = () => game; window.__ui = ui; window.__world = world; window.__observer = observer;
