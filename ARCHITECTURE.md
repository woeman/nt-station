# Architecture decisions

The overhaul adds a presentation layer around a simulation that already worked. The rule throughout: **the simulation decides, the presentation shows.** Nothing in the new code changes a number, a probability or the order of random draws.

## Layers

```
index.html            page skeleton (HUD, dock, drawer, modal, encounter, moment, title, observe bar)
css/kurrajong.css     the whole style system: tokens, instruments, documents, encounters, title, observe, responsive

js/main.js            boot, title flow, month loop, saving, settings and observation wiring
js/sim.js             the economy and agriculture (unchanged)
js/events.js          event definitions and their outcomes (unchanged)
js/insure.js, data.js insurance, constants and concepts (unchanged)

js/ui.js              HUD, dock, drawer records, actions (restyled; new Weather, News, People and Homestead sections)
js/scenes.js          how events, claims, reports, moments, the welcome and the ending are presented
js/narrative.js       the cast, institutions, per-event staging, standing and the farm's story (S.story)
js/assets.js          artwork and sound registry, fallback chains and loading
js/title.js           title sheets: new enterprise, almanac, settings, reset progress
js/title-scene.js     the living title painting (WebGL warps of the title art, birds, dust, light)
js/portrait-life.js   blinking, breathing, talking portraits in conversations (eye/mouth data in js/faces.js)
js/settings.js        player settings, stored per browser
js/observe.js         observation mode: shots, auto tour, free camera
js/audio.js           layered synthesised soundscape, replaceable by recordings
js/tutorial.js        Marg's guided first year (unchanged apart from her portrait frame)

js/world.js           the 3D farm (extended: seasonal resting light, scalds, burnt country, drought feed, flights)
js/gfx/atmos.js       smoke, floodwater, dust haze, dust devils, mist, camera flights, snapshots
js/gfx/post.js        post-processing, with the new restrained grade and atmosphere terms
js/gfx/ground.js      terrain and paddock shaders (paddocks gain scald and burn terms)
```

## Decisions

**Keep the simulation untouched.** `sim.js`, `events.js`, `insure.js` and `data.js` are byte-for-byte the originals except where noted below (none). Event choices still call `game.resolveEvent(id, index)` and claims still call `game.settleClaim(id, lodge)` with the same arguments. This is checked by `tests/sim-regression.mjs`, which plays five seeds to the end with scripted decisions and compares a hash of the whole saved state with the original build's.

**Narrative state lives beside the simulation, not in it.** Standing and the farm diary are stored in `S.story`, which the simulation never reads. They never draw from the game's random number generator (`S.rng`), so they cannot shift any later outcome. The regression test runs once with the story layer active and once without; both match the original books.

**Save compatibility.** Farms live in three save slots (`kurrajong-slot-1..3`, plus monthly autosaves `kurrajong-auto-<slot>-<time>`, see `js/saves.js`); the old single key (`kurrajong-save-v1`) is moved into slot 1 on first load. The version check (`S.v` of 1 or 2) is unchanged. Older saves have no `S.story`; it is created on load, with a first diary entry noting that earlier seasons went unrecorded, and milestones already passed are not replayed. Settings are stored separately (`kurrajong-settings`, `kurrajong-cinematic`), alongside the existing quality and sound keys.

**Staging is data.** `narrative.js` holds one `STAGE` entry per event: its tier (major encounter, minor encounter, routine dispatch), who speaks and with what expression, where the camera goes, which 3D scene effect to run, a "why it matters" line, the financial facts to show (computed from numbers the simulation already exposes), and the standing change for each choice. Adding art or tuning presentation never means touching event logic.

**Documents restyle by scope, not by rewriting markup.** The existing interface code uses CSS variables such as `--ink` and `--muted` inline. Inside paper surfaces those variables are redefined to paper inks, so hundreds of existing inline styles became correct on parchment without editing them. Each record sets `data-doc` on the drawer, which picks its paper and accent.

**Art is optional, everywhere.** Every picture is requested through a key and a fallback chain. Nothing is added to the page until it has loaded, so there are no broken images and no layout jumps. The live 3D farm is the default backdrop for encounters and the photograph in month reports, which keeps scenes grounded in the player's own farm until paintings arrive.

**Three sources of art, one lookup.** `js/assets.js` resolves a key to a file name (`characters/marg.webp`, then `.png`, `.jpg`, `.jpeg`) and looks in order at: art embedded in the page (a JSON block `#kd-art` mapping file names to data URLs, written by the build and embed tools); files listed in `assets/installed.json`; and, when probing is allowed, any other file of that name under `assets/`. The development build probes by default, so dropped-in art appears without a scan; an empty list never hides files. The single-file build uses only embedded art unless built with `--loose`, so the exported game never makes a request for a file that is not there. The build flags live in `window.KD_BUILD`.

**The single file is built, not hand-made.** `tools/build-standalone.mjs` bundles the modules and Three.js with esbuild, inlines the stylesheet and embeds the art. `tools/embed-art.mjs` replaces the art block in an existing single file without rebuilding, so new pictures need only Node, no install.

**One manifest feeds the spec.** `ART_ASSET_SPEC.md` is generated from the manifest in `js/assets.js`, so file names, sizes and priorities in the brief always match what the game looks for.

**Atmosphere follows state.** Drought dust, dust devils, bleached feed, scalds, burnt hills, the dam level and the creek are derived in `sync()` from simulation state on every refresh. Event effects (smoke, floodwater) are switched on by the encounter and eased in and out. Everything is a handful of point sprites or one mesh; no new render passes.

**Restraint in post-processing.** Bloom strength dropped from 0.28 to 0.12 with a higher threshold, saturation is slightly below neutral, the vignette is nearly gone, and grain is finer. The grade gained heat shimmer, mist, dust and smoke terms driven by the world.

**No build step to play or develop.** Still plain ES modules and Three.js 0.170 from a CDN via the import map. The only build is the optional single-file export, whose dependencies (esbuild, three) are dev-only in `package.json`.

**Performance.** The new effects are instanced points (at most about 900 in total on High, about 360 on Low) updated on the CPU, plus one water plane, so their cost is small next to the existing scene. The existing adaptive quality (pixel ratio, then bloom and shadow resolution) still applies. Low quality skips post-processing entirely, which also skips the grade terms. Reduce motion stops camera flights, the title orbit, slow pans and interface animation.

**Sculpted scenery models** (`js/gfx/models.js`). A few landmark shapes have realistic models made with Meshy (text to 3D), shrunk with gltf-transform to 512 px WebP textures and 16-bit vertices, so each is about 60 to 450 KB. The world is always built from the procedural shapes first; once a model loads it takes over that shape's instanced mesh, so every instance keeps its place, scale and animation. A missing, broken or switched-off model (`localStorage kurrajong-models=off`) leaves the procedural shape in place. The single-file build embeds `assets/models/*.glb` as a `#kd-models` block (skip with `--no-models`); the development build fetches them from `assets/models/`. The red gum model is a bare trunk; `crownTips` finds its branch tips and the game's own leaf cards (`leafCrown`) are hung there, so the foliage sways and follows the season. Models are presentation only.

## Extending

- **New art:** add the file under `assets/`, run `node tools/scan-assets.mjs` (it flags misnamed files), reload. For the single file, run `node tools/embed-art.mjs "Kurrajong Downs.html"`. To add a new slot, add it to the manifest in `js/assets.js` and run `node tools/gen-art-spec.mjs`.
- **New scenery model:** add `assets/models/<id>.glb`, an entry in `MODELS` (height, sink) and a target in `loadModels()` in `js/gfx/models.js`. Shrink it first: `npx @gltf-transform/cli resize in.glb a.glb --width 512 --height 512`, then `webp` and `quantize`.
- **New event:** add it to `events.js` as before. Optionally add a `STAGE` entry in `narrative.js`; without one it appears as a minor encounter.
- **New character:** add them to `CHARACTERS` in `assets.js` and `CAST` in `narrative.js`.
