// Artwork registry. Every picture the game can show is named here by a stable key, mapped to a
// file under assets/, and given an ordered fallback chain. Nothing is requested until a screen needs it,
// nothing is shown until it has loaded, and a missing file falls back to the next key and finally to
// a drawn plate or monogram, so the game never shows a broken image.
//
// Keys:  character:<id>[:<expression>]   event:<id>[:<variant>]   env:<place>   season:<season>[:<state>]
//        branding:<name>   texture:<name>   icon:<name>   audio:<name>   layer:<id>:<blink|mouth-half|mouth-open>
// Files: assets/<dir>/<name>.webp, with .png as the alternative. A "-sm" copy (half size) is used on
//        small screens when assets/installed.json says it exists.
//
// See "Resolution" below for where files can come from (embedded in the page, listed, or probed).

export const CHARACTERS = {
  tom: { name: 'Tom', role: 'Farmhand', exprs: ['neutral', 'tired', 'hurt', 'pleased', 'worried'] },
  diane: { name: 'Diane Kowalski', role: 'Rural Bank manager', exprs: ['neutral', 'concerned', 'stern', 'pleased'] },
  sunil: { name: 'Sunil', role: 'Accountant', exprs: ['neutral', 'pleased', 'concerned'] },
  gus: { name: 'Gus Pappas', role: 'Neighbouring farmer', exprs: ['neutral', 'angry', 'friendly', 'worried'] },
  fiona: { name: 'Fiona', role: 'Wool broker', exprs: ['neutral', 'serious', 'pleased'] },
  craig: { name: 'Craig', role: 'Stock and station agent', exprs: ['neutral', 'pleased', 'serious'] },
  ray: { name: 'Ray', role: 'Harvest contractor', exprs: ['neutral', 'weary', 'pleased'] },
  mel: { name: 'Mel', role: 'Farm shop manager', exprs: ['neutral', 'excited', 'concerned'] },
  leanne: { name: 'Leanne Ho', role: 'Insurance broker', exprs: ['neutral', 'concerned', 'pleased'] },
  marg: { name: 'Marg Kelly', role: 'Neighbour', exprs: ['neutral', 'smiling', 'thoughtful', 'tired', 'stern'] },
  priya: { name: 'Priya', role: 'Agronomist', exprs: ['neutral'] },
  // Story mode's neighbours and townsfolk (docs/CAST.md).
  hannah: { name: 'Hannah Delaney', role: 'Young farmer down the creek (story mode)', exprs: ['neutral', 'worried', 'pleased'] },
  rhonda: { name: 'Rhonda Hall', role: 'School bus driver and hall secretary (story mode; cultural review before release)', exprs: ['neutral', 'laughing', 'stern'] },
  kyle: { name: 'Kyle Hall', role: 'Ranger on Bluebush Station (story mode; cultural review before release)', exprs: ['neutral', 'amused', 'serious'] },
  col: { name: 'Col Fraser', role: 'Bushfire brigade captain (story mode)', exprs: ['neutral', 'grim', 'approving'] },
  shaz: { name: 'Shaz Doherty', role: 'Publican of the Royal Hotel (story mode)', exprs: ['neutral', 'wry', 'concerned'] },
};
export const SEASONS = ['summer', 'autumn', 'winter', 'spring'];

// Artwork manifest: purpose, size, where it shows and how much it matters. ART_ASSET_SPEC.md is written from this.
// pr: 1 = biggest visual payoff, 3 = nice to have.
const M = {};
const add = (key, file, o) => { M[key] = { key, file, ...o }; };
for (const [id, c] of Object.entries(CHARACTERS)) {
  add(`character:${id}`, `characters/${id}`, { w: 1200, h: 1600, ratio: '3:4', pr: id === 'marg' || id === 'diane' || id === 'tom' || id === 'sunil' ? 1 : 2, use: `Portrait of ${c.name}, ${c.role.toLowerCase()}. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind.`, where: id === 'marg' ? 'Tutorial coach panel (120 × 160 on desktop), People record, Almanac' : 'Encounter overlay (large), People record (small), Almanac' });
  // Layers for the neutral portrait (js/portrait-life.js): identical apart from the eyes or mouth.
  for (const [l, d] of [['blink', 'eyes closed, as in a natural blink'], ['mouth-half', 'lips slightly parted, mid-word'], ['mouth-open', 'mouth open on an open vowel, not a shout']]) add(`layer:${id}:${l}`, `characters/layers/${id}-${l}`, { w: 1200, h: 1600, ratio: '3:4', pr: 3, use: `${c.name}, the base portrait pixel-for-pixel except ${d}.`, where: 'Blinking and talking in conversations (faked from the base portrait when missing)' });
  for (const e of c.exprs) if (e !== 'neutral') add(`character:${id}:${e}`, `characters/expressions/${id}-${e}`, { w: 1200, h: 1600, ratio: '3:4', pr: 3, use: `${c.name}, ${e} expression. Same framing, wardrobe and light as the base portrait.`, where: 'Encounter overlay when the scene calls for it' });
}
const EVT = {
  fire: ['Bushfire on the ridge at dusk: smoke column, orange light, water cart and firebreak.', 1],
  flood: ['Creek Flat under brown floodwater; fence line disappearing, grey sky, gums standing in water.', 1],
  drought: ['Drought: dry dam with cracked mud, bare red-brown paddock, sheep at a trough, bleached sky.', 1],
  'drought-breaks': ['First real rain after drought: dark storm front, rain curtains, wet iron roof, relief.', 1],
  injury: ['Sheep yards after an accident: drafting race, gate, dust, an empty hat on a rail. No injury shown.', 2],
  covenant: ['Rural Bank branch office: desk, loan file, window to the main street. Late afternoon.', 1],
  bankreview: ['Same bank office, a review meeting in progress: papers spread, ledger and calculator.', 3],
  fixrate: ['Bank office detail: rate sheet, pen, coffee cup.', 3],
  bumper: ['Bumper harvest: header unloading into a chaser bin, golden dust at sunset.', 1],
  'fert-spike': ['Fertiliser depot: bulka bags of urea, a price board chalked high.', 2],
  corridor: ['Grain terminal and ships at anchor, overcast.', 3],
  tariff: ['Barley stockpile under tarps at a receival site.', 3],
  strike: ['Export terminal at a standstill, ship queue offshore.', 3],
  locusts: ['Locust band crossing a dirt road at the edge of a green crop.', 2],
  drift: ['Boundary fence with a vineyard beyond; a boom spray parked on the farm side; scorched vine rows.', 2],
  lambdeal: ['Lamb carcasses in a chiller, a contract on a clipboard.', 3],
  mulesing: ['Woolshed board during shearing, fleece on the classing table.', 2],
  carbon: ['Soil core samples laid out on a ute tray in a pasture paddock.', 3],
  kelly: ["Kelly's Block: FOR SALE sign on the boundary fence, grey clay paddock, old farmhouse.", 1],
  investor: ['City office looking down on Sydney Harbour, a farm brochure on the table.', 3],
  contractor: ['Contract headers lined up on a road at dawn, waiting to move.', 2],
  trader: ['Grain trader at a laptop in a ute cab, silo bags behind.', 3],
  influencer: ['Stone-milled flour bags and sourdough loaves on the farm shop counter.', 2],
  rival: ['A cheap roadside store with plain-bag flour stacked high.', 3],
  incentive: ['Farm shop back office: Mel with a sales sheet.', 3],
  pricewar: ['Supermarket shelf of 99c plain flour.', 3],
  recession: ['Quiet country main street, closed shopfront.', 3],
  oil: ['Diesel bowser at the farm, a fuel docket.', 3],
  fxslump: ['Exchange rate board, AUD falling.', 3],
  writeoff: ["Accountant's office: tax return, depreciation schedule, budget papers.", 3],
  droughtloan: ['Kitchen table with loan papers, dusty paddock through the window.', 2],
  coldsnap: ['Ewe and newborn lamb in sleet behind a shelterbelt, grey winter morning.', 2],
  wageclaim: ['Machinery shed, Tom leaning on a ute, evening.', 2],
  outlook: ['Bureau of Meteorology style rainfall outlook map printed on paper. Do not copy the real Bureau branding.', 3],
  annual: ["Annual report cover: the homestead from the road, ledger on the verandah table.", 2],
  takeover: ['Corporate letter on a kitchen table, the farm visible through a screen door.', 3],
  claim: ['Insurance assessor with a clipboard at a damaged shed.', 2],
};
for (const [id, [use, pr]] of Object.entries(EVT)) add(`event:${id}`, `events/${id}`, { w: 2400, h: 1350, ratio: '16:9', pr, use, where: 'Encounter backdrop, full screen behind the dossier' });
const ENV = {
  'bank-office': ['Interior of a small country bank branch office, timber desk, filing cabinets, venetian blinds.', 1],
  'accountant-office': ["Small-town accountant's office above a main-street shop: files, a window, afternoon light.", 2],
  woolshed: ['Inside an old timber woolshed: board, pens, light through gaps in the iron.', 1],
  'machinery-shed': ['Open-fronted machinery shed: tractor, workbench, drums, dust in the light.', 2],
  verandah: ['Homestead verandah at dawn: posts, bullnose iron roof, a view over paddocks.', 1],
  kitchen: ['Farmhouse kitchen table: radio, tea, papers, window to the yard.', 2],
  saleyards: ['Regional saleyards: steel pens, catwalks, an agent with a cane.', 2],
  'wool-store': ['Wool store: bales stacked high, a broker sampling.', 3],
  'farm-shop': ['The farm shop: timber shelves, flour sacks, chalkboard.', 2],
  'main-street': ['Yarran main street: verandahed shops, a pub, utes angle-parked.', 2],
  ridge: ['The timbered ridge above the farm, seen across paddocks.', 3],
  'creek-flat': ['Creek Flat: river red gums along a creek line, cropping country.', 2],
  'dam-paddock': ['The house dam with windmill and trough.', 2],
  'boundary-fence': ['A boundary gate on a red dirt track between two properties: a neighbour\'s ute pulled up, new fence beside burnt posts, saltbush on one side, pasture on the other.', 2],
  'fire-trail': ['A burnt fire trail between two properties running into saltbush and mulga: a washed-out culvert, a fallen blackened tree across the track, green shoots on burnt trunks.', 1],
  'creek-crossing': ['The creek crossing on the district road: a concrete causeway undercut by floodwater, red gums, debris caught in the fence, a warning post leaning.', 1],
  'abandoned-homestead': ['A neighbour\'s homestead left empty: silvered weatherboards, a sagging verandah, a stopped windmill, a gate wired shut, one green pepper tree. Lonely, not sinister.', 1],
  hall: ['The district hall on the edge of town: weatherboard, a honour board through the open door, a tank stand, a few utes. Late afternoon.', 2],
};
for (const [id, [use, pr]] of Object.entries(ENV)) add(`env:${id}`, `environments/${id}`, { w: 2400, h: 1350, ratio: '16:9', pr, use, where: 'Encounter backdrop when there is no event image; month reports' });
// Story-mode ending paintings. They are scene backdrops like the ones above (so a node names them with env:), but
// they live in their own folder because each is painted for one page of the ending.
const END = {
  'verandah-farewell': ['The homestead verandah at last light on a summer evening: two old chairs, one mug on the rail, a ute packed with boxes at the gate, a flat red horizon. Bittersweet, not sad.', 1, 'Ending, when you leave the farm'],
};
for (const [id, [use, pr, where]] of Object.entries(END)) add(`env:${id}`, `endings/${id}`, { w: 2400, h: 1350, ratio: '16:9', pr, use, where });
const SEA = {
  summer: 'Summer: bleached stubble, heat haze, gums in hard light.', autumn: 'Autumn: freshly worked red-brown paddocks, low gold sun, dust behind a seeder.',
  winter: 'Winter: green crop, frost on the fence line, mist in the creek gully.', spring: 'Spring: canola in flower, green wheat, lambs, blue sky.',
};
// Dry/wet pairs: the same view painted in a dry run and a wet one. The game shows the dry painting and fades
// its wet twin over it as the edge country turns green (see js/country.js). A missing twin just means no fade.
const PAIRED = { 'branding:title': 1, 'branding:title-mobile': 3, 'env:verandah': 2, 'env:boundary-fence': 3, 'env:fire-trail': 2, 'env:creek-crossing': 2, 'env:abandoned-homestead': 3, 'env:dam-paddock': 3, 'env:creek-flat': 3, 'env:ridge': 3 };
export const wetTwin = key => (M[key + ':wet'] && !key.endsWith(':wet') ? key + ':wet' : null);
for (const s of SEASONS) {
  add(`season:${s}`, `seasons/${s}`, { w: 2400, h: 900, ratio: '8:3', pr: 1, use: SEA[s], where: 'Month report header band, annual report, title rotation' });
  add(`season:${s}:drought`, `seasons/${s}-drought`, { w: 2400, h: 900, ratio: '8:3', pr: 2, use: `${s[0].toUpperCase() + s.slice(1)} in drought: same view, bare ground, dust, a low dam.`, where: 'Month report header in drought' });
  add(`season:${s}:wet`, `seasons/${s}-wet`, { w: 2400, h: 900, ratio: '8:3', pr: 3, use: `${s[0].toUpperCase() + s.slice(1)} after big rain: puddles in the track, full dam, heavy cloud.`, where: 'Month report header after a wet month' });
}
add('branding:title', 'branding/title-panorama', { w: 3840, h: 2160, ratio: '16:9', pr: 1, use: 'Panoramic title painting of the farm at golden hour: homestead, sheds, silos, windmill, paddocks to a far range. Leave the lower-left third calm for the title type.', where: 'Title screen background (slow push-in)' });
add('branding:title-mobile', 'branding/title-portrait', { w: 1440, h: 2560, ratio: '9:16', pr: 2, use: 'Portrait crop of the title painting for phones.', where: 'Title screen on narrow screens' });
add('branding:almanac', 'branding/almanac-cover', { w: 1600, h: 2200, ratio: '8:11', pr: 3, use: "Cover of The Farmer's Almanac: cloth-bound book, embossed wheat sheaf.", where: 'Almanac sheet header' });
add('branding:ending', 'branding/ending', { w: 2400, h: 1350, ratio: '16:9', pr: 2, use: 'The farm at sunset from the ridge, years later.', where: 'Final appraisal' });
add('branding:ending-sold', 'branding/ending-sold', { w: 2400, h: 1350, ratio: '16:9', pr: 3, use: 'Corporate signboard at the farm gate after a sale.', where: 'Final appraisal when sold' });
add('branding:ending-receivership', 'branding/ending-receivership', { w: 2400, h: 1350, ratio: '16:9', pr: 3, use: 'Clearing sale: machinery in rows, a crowd, an auctioneer.', where: 'Final appraisal in receivership' });
for (const [key, p] of Object.entries(PAIRED)) { const e = M[key]; add(key + ':wet', e.file + '-wet', { w: e.w, h: e.h, ratio: e.ratio, pr: p, use: `Wet twin of ${e.file.split('/').pop()}: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam.`, where: `Fades over ${key} in wet years` }); }
const TEX = { paper: 'Aged parchment, tileable', ledger: 'Ledger paper with ruled columns, tileable', newsprint: 'Newsprint, tileable', manila: 'Manila folder card, tileable', survey: 'Survey map paper with faint grid, tileable' };
for (const [id, use] of Object.entries(TEX)) add(`texture:${id}`, `textures/${id}`, { w: 1024, h: 1024, ratio: '1:1', pr: 3, use: use + '. Low contrast so text stays readable.', where: 'Behind document panels', tile: true });
const AUD = {
  'wind-gums': 'Wind through eucalypts, loop 60 s+', magpies: 'Australian magpie carolling, sparse, loop', 'sheep-distant': 'Merino flock, distant, loop', 'machinery-distant': 'Tractor or header far off, loop',
  'rain-iron': 'Rain on a corrugated iron roof, loop', 'rain-heavy': 'Heavy rain and gusts, loop', thunder: 'Distant thunder rolls, 3 to 5 one-shots', gate: 'Steel farm gate opening and latching, one-shots',
  'diesel-idle': 'Diesel engine idle, loop', 'night-crickets': 'Summer night insects and frogs, loop', windmill: 'Windmill creak and pump rod, loop', 'radio-static': 'AM radio tuning and static, short', 'cockatoos': 'Sulphur-crested cockatoos, distant, one-shots', 'kookaburra': 'Kookaburra at dawn, one-shot',
};
for (const [id, use] of Object.entries(AUD)) add(`audio:${id}`, `audio/${id}`, { pr: id === 'wind-gums' || id === 'rain-iron' || id === 'magpies' ? 1 : 2, use, where: 'Ambient sound layers (synthesised stand-ins until supplied)', audio: true });
// Music: scored cues in two families that follow the land (see js/music.js). Streamed, never decoded whole.
const MUS = {
  title: ['Title theme: fingerpicked guitar, cello, sparse piano. Opens the first season.', 'wet'],
  seasons: ['Paddock Seasons: gentle pastoral loop for green, settled years.', 'wet'],
  'long-paddock': ['Long Paddock: dobro slide and baritone guitar, the edge between farm and outback.', 'dry'],
  'empty-country': ['Empty Country: desolate outback drone, slide guitar, low didgeridoo texture.', 'dry'],
  'first-rain': ['First Rain: one-shot release when a drought breaks.', 'sting'],
};
for (const [id, [use, family]] of Object.entries(MUS)) add(`music:${id}`, `audio/music/${id}`, { pr: 2, use, where: `Music (${family} family)`, audio: true, stream: true, family });
// Weather beds for the radio (js/oz-station.js): streamed loops under the music when it storms, rains or burns.
const AMB = { rain: ['rain-glass', 'Steady rain, loop'], storm: ['city-rain', 'Heavy storm rain, loop'], fire: ['fire', 'Fire crackle, loop'] };
for (const [id, [file, use]] of Object.entries(AMB)) add(`ambience:${id}`, `audio/ambience/${file}`, { pr: 2, use, where: 'Weather bed under the radio', audio: true, stream: true });
// Photo textures for the 3D station (js/gfx/phototex.js): ground, iron, timber and the plant cut-outs.
export const GFX = {
  'red-dirt': 'Red Barkly dirt (1024): roads, the yard, bare red country', 'gibber-gravel': 'Gibber stones: the stony rises and the edge country', 'cracked-clay': 'Cracked clay: dry creek beds, the dam floor, scalds',
  'banded-ironstone': 'Banded ironstone: breakaways and steep ground', 'galv-corrugated': 'Galvanised corrugated iron: roofs, sheds', 'red-corrugated': 'Rusted red corrugated iron: old sheds',
  'riveted-steel': 'Riveted steel: tanks and troughs', 'weathered-post': 'Weathered timber post: fence posts and yards', 'grey-timber': 'Grey timber boards: old quarters, the bridge',
  'rusted-drum': 'Rusted fuel drum', 'gum-bark-pale': 'Pale gum bark: trunks', spinifex: 'Spinifex hummock cut-out', 'dry-grass-tuft': 'Dry grass tuft cut-out',
};
for (const [id, use] of Object.entries(GFX)) add(`gfx:${id}`, `textures/${id}`, { w: id === 'red-dirt' ? 1024 : 512, h: id === 'red-dirt' ? 1024 : 512, ratio: '1:1', pr: 2, use, where: 'The 3D station', tile: true });
export const MANIFEST = M;

// ---------- Resolution ----------
// Three places a picture can come from, tried in this order:
//  1. Embedded: a <script type="application/json" id="kd-art"> block in the page mapping a file name
//     ("characters/marg.webp") to a data: URL. The standalone HTML carries its artwork this way, so it
//     works from a USB stick, an email attachment or a sandboxed web page. tools/embed-art.mjs fills it.
//  2. Listed: files named in assets/installed.json (written by tools/scan-assets.mjs) are tried first.
//  3. Probed: any other conventional file name under assets/ is tried too, unless the listing says
//     "probe": false (and is not empty), or this is a single-file build made without --loose. Dropped-in
//     art therefore appears without running the scan; the cost is a not-found entry in the browser's
//     network log for each picture that does not exist yet.
// A missing file is never an error: the chain moves on, and finally the drawn monogram stays.
const BUILD = globalThis.KD_BUILD || {};
const BASE = BUILD.standalone ? new URL('assets/', location.href).href : new URL('../assets/', import.meta.url).href;
const EMBED = (() => { try { const el = typeof document !== 'undefined' && document.getElementById('kd-art'); const j = el ? JSON.parse(el.textContent || '{}') : {}; return j && typeof j === 'object' ? j : {}; } catch { return {}; } })();
let installed = new Set(), probe = BUILD.external !== false;
const hit = new Map(), miss = new Set();
export const ready = (BUILD.external === false || (typeof location !== 'undefined' && location.protocol === 'file:'))
  ? Promise.resolve()
  : fetch(BASE + 'installed.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => { if (j) { installed = new Set(j.files || []); if (j.probe === false && installed.size) probe = false; } }).catch(() => {});
export function sources() { return { embedded: Object.keys(EMBED).length, listed: installed.size, probe, base: BASE }; }

// Pictures that came across from Kurrajong Downs and show the wrong country (wheat, sheep, a New South Wales
// valley). The files are still in assets/, but they are never shown: the live 3D station stands in instead.
// When station art replaces one of these files, take its name off this list. The build tools read the same list.
export const NOT_HERE = /^(branding\/title-panorama|seasons\/|events\/|endings\/|environments\/(woolshed|fire-trail|abandoned-homestead)|characters\/(col|fiona|gus|hannah|kyle|mel|ray|rhonda|shaz|sunil)\b)/;
const small = () => Math.min(innerWidth, innerHeight) < 700;
const have = f => f in EMBED || installed.has(f);
function candidates(entry) {
  const exts = entry.audio ? ['ogg', 'mp3'] : ['webp', 'png', 'jpg', 'jpeg'], all = [];
  for (const ext of exts) {
    if (!entry.audio && small() && have(`${entry.file}-sm.${ext}`)) all.push(`${entry.file}-sm.${ext}`);
    all.push(`${entry.file}.${ext}`);
  }
  // Embedded first, then listed, then (if probing) the rest in the usual preference order.
  for (let i = all.length - 1; i >= 0; i--) if (NOT_HERE.test(all[i])) all.splice(i, 1);
  const rank = f => f in EMBED ? 0 : installed.has(f) ? 1 : 2;
  // Pages opened straight from disk cannot fetch loose sound files, so only embedded sound is tried there.
  const fileAudio = entry.audio && typeof location !== 'undefined' && location.protocol === 'file:';
  return all.filter(f => rank(f) === 0 || (!fileAudio && (rank(f) < 2 || probe))).sort((x, y) => rank(x) - rank(y));
}
function loadImg(url) { return new Promise(res => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(true); i.onerror = () => res(false); i.src = url; }); }
function dataToBuffer(u) { try { const b = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; } catch { return null; } }
function loadAudio(url) { if (url.startsWith('data:')) return Promise.resolve(dataToBuffer(url)); return fetch(url).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null); }

async function resolveOne(key) {
  if (hit.has(key)) return hit.get(key);
  if (miss.has(key)) return null;
  const e = M[key]; if (!e) { miss.add(key); return null; }
  await ready;
  for (const f of candidates(e)) {
    const url = EMBED[f] || BASE + f, ok = e.audio ? await loadAudio(url) : await loadImg(url);
    if (ok) { const v = e.audio ? ok : url; hit.set(key, v); return v; }
  }
  miss.add(key); return null;
}
// Resolve the first key in the chain that has a real file.
export async function resolve(keys) { for (const k of [].concat(keys).filter(Boolean)) { const u = await resolveOne(k); if (u) return { key: k, url: u }; } return null; }
// Music streams through a media element, so it needs a playable address rather than decoded bytes.
// Unlike sound layers, loose music files also work when the page is opened straight from disk.
export async function streamUrls(key) {
  const e = M[key]; if (!e) return []; await ready;
  const out = [];
  for (const ext of ['mp3', 'ogg']) { const f = `${e.file}.${ext}`; if (f in EMBED) out.push(EMBED[f]); else if (installed.has(f) || probe) out.push(BASE + f); }
  return out;
}
export function known(key) { return hit.get(key) || null; }

// Build the fallback chain for common needs.
export function chainCharacter(id, expr) { return [expr && expr !== 'neutral' ? `character:${id}:${expr}` : null, `character:${id}`]; }
export function chainScene({ event, variant, env, season, state }) {
  return [event && variant ? `event:${event}:${variant}` : null, event ? `event:${event}` : null, env ? `env:${env}` : null, season && state ? `season:${season}:${state}` : null, season ? `season:${season}` : null];
}

// Fill a container with the first available picture; the fallback already inside stays until the image has loaded.
export function fill(el, keys, { alt = '', pos } = {}) {
  if (!el) return;
  resolve(keys).then(r => {
    if (!r || !el.isConnected) return;
    const img = new Image(); img.alt = alt; img.decoding = 'async'; img.src = r.url; if (pos) img.style.objectPosition = pos;
    img.onload = () => {
      if (!el.isConnected) return; el.querySelectorAll(':scope > img').forEach(x => x.remove()); el.appendChild(img); el.classList.add('has-art'); el.dataset.art = r.key;
      const twin = wetTwin(r.key);
      if (twin) resolve(twin).then(t => { if (!t || !el.isConnected) return; const w = new Image(); w.alt = ''; w.decoding = 'async'; w.className = 'kd-twin'; w.src = t.url; if (pos) w.style.objectPosition = pos; w.onload = () => { if (el.isConnected && img.isConnected) el.appendChild(w); }; });
    };
  });
}
// Fill every [data-art-keys] element under root.
export function hydrate(root = document) {
  root.querySelectorAll('[data-art-keys]').forEach(el => { if (el.dataset.hydrated) return; el.dataset.hydrated = '1'; fill(el, el.dataset.artKeys.split('|'), { alt: el.dataset.alt || '', pos: el.dataset.pos }); });
}

// Paper textures: when installed, swap them in behind documents.
export function applyTextures() {
  const map = { paper: '--tex-paper', ledger: '--tex-ledger', newsprint: '--tex-newsprint', manila: '--tex-manila', survey: '--tex-survey' };
  for (const [id, v] of Object.entries(map)) resolve(`texture:${id}`).then(r => { if (r) document.documentElement.style.setProperty(v, `url("${r.url}")`); });
}

// For checking artwork from the browser console: __kdArt.sources(), await __kdArt.resolve('character:marg').
if (typeof window !== 'undefined') window.__kdArt = { sources, resolve: k => resolve(k), chainCharacter };
