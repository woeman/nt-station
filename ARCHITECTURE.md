# Architecture decisions

Bullwaddy Station began as a copy of Kurrajong Downs (a sheep and wheat farm in New South Wales) and was reworked into a Northern Territory cattle station on the Barkly Tableland. The layers and most of the decisions below came across with the copy. What changed: the rules (`sim.js`, `data.js`, `events.js`, `insure.js`) were rewritten for cattle and a monsoon climate, the 3D world was rebuilt as a station, story mode was removed, and saves moved to their own keys.

The rule throughout: **the simulation decides, the presentation shows.** Nothing in the presentation changes a number, a probability or the order of random draws.

## Layers

```
index.html            page skeleton (HUD, dock, drawer, modal, encounter, moment, title, observe bar)
css/kurrajong.css     the whole style system (the file kept its old name)

js/main.js            boot, title flow, month loop, saving, settings and observation wiring
js/sim.js             the station economy: the wet and the dry, grass, water, the herd, mustering, markets, the books
js/events.js          event definitions and their outcomes
js/insure.js, data.js insurance, constants and concepts

js/ui.js              HUD, dock, drawer records, actions
js/scenes.js          how events, claims, reports, moments, the welcome and the ending are presented
js/narrative.js       the cast, institutions, per-event staging and standing (S.story)
js/assets.js          artwork and sound registry, fallback chains and loading
js/title.js           title sheets: new enterprise, almanac, settings, reset progress
js/title-scene.js     the title shot: the 3D station at last light behind the menu
js/saves.js           three save slots and monthly autosaves, under bullwaddy- keys
js/settings.js        player settings, stored per browser
js/observe.js         observation mode: shots, auto tour, free camera
js/moments.js         the radio line at dusk and Tom's notes on the office desk
js/country.js         the month's look and weather mood, from the rain record
js/audio.js, audio-land.js   synthesised soundscape: wind, birds, cattle, bores, the helicopter, the road train
js/tutorial.js        the guided first months

js/world.js           the 3D station: paddocks, grass, trees, fences, the month's timelapse
js/gfx/layout.js      where everything is: paddock outlines, creek, road, airstrip, bores
js/gfx/station.js     bores, tanks and troughs, turkey nest, yards, airstrip, hangar, quarters, helicopter, road train
js/gfx/buildings.js   homestead, old quarters, workshop and the yard around them
js/gfx/fauna.js       the Brahman herd (one instanced mesh; mob size follows each paddock's stocking)
js/gfx/atmos.js       smoke, floodwater, dust haze, mist, camera flights
js/gfx/ground.js      terrain and ground shaders
```

## Decisions

**The world reads the game; it never writes to it.** `world.sync(game)` runs after every change. Grass colour and height come from each paddock's feed against a normal year's growth, its land condition and the month; burnt country from `fireT` and `burnT`; the number of bores drawn from `waters`; the size of each mob from `ae`. Investments appear when owned (solar pumps, trap yards, the helicopter and hangar, the road train, new quarters, laneway fencing). The outstation block is drawn only while it is owned or leased. The month's timelapse (`world.playMonth`) shows what the month's report says happened: musters, early burns, fires and the road train leaving with sale cattle.

**Monsoon climate.** A dry-season month with 3 mm of rain is normal, so nothing compares one month's rain with its average. `js/country.js` measures the last twelve months of rain against a normal year, the current wet against a usual wet, and the time of year.

**Saves.** Stations live in three slots (`bullwaddy-slot-1..3`, plus monthly autosaves `bullwaddy-auto-<slot>-<time>`, see `js/saves.js`). A save must carry `game: 'station'` and the current version to load, so a Kurrajong Downs save is never read as a station.

**No story mode.** `js/story.js`, `story-util.js`, `story-script.js` and `js/gfx/firescar.js` came across with the copy and are not imported by anything.

**The interface is called defensively from the boot.** `js/main.js` imports the interface modules whole and steps through the month's wrap-up (moment, report, claims, events) so that a missing or failing step is skipped and the month still finishes.

**Narrative state lives beside the simulation, not in it.** Standing and the station diary are stored in `S.story`, which the simulation never reads. They never draw from the game's random number generator (`S.rng`), so they cannot shift any later outcome.

**Settings are stored apart from saves** (`bullwaddy-settings`, `bullwaddy-cinematic`, `bullwaddy-quality`, `bullwaddy-sound`), so deleting a station keeps them.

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

**One look, one radio, one goal across OzBot.** `js/oz-ui.js` is the hub's shared kit, copied in unchanged (the hub's `tools/sync-ui.sh` refreshes it). `OzUI.theme()` injects the shared tokens first; the last section of `css/kurrajong.css` re-points the station's seven foundation colours and its type at those tokens, so every panel, record and dialog follows without its rules being rewritten. The station keeps a Top End accent of its own (`--dust`). `js/oz-station.js` holds the station's side: `goalState()` scores the goal with the same `appraisal()` the ending uses and warns from the same thresholds `solvency()` enforces (equity under 50% and 35%, the overdraft limit, feed adequacy); `seasonChip()` names the season and the sky from the rain record. All of it only reads the game (`tests/polish.test.mjs` checks that).

**The radio is the only music.** `js/music.js` used to play scored cues itself; it is now a thin shim over `OzUI.radio` with the same methods the sound code calls. Standing alone, the station configures one station ("Top End Country") from `assets/audio/music` and the weather beds from `assets/audio/ambience`. Framed by the hub on the same site (`OzUI.framedByHub`), the radio object is the hub's own: this page starts and stops nothing, its widget controls the hub's radio, and music carries on between screens. Opened by a hub on another site (`?linked=1` without access to the parent), the page stays silent and shows no widget. Weather drives `OzUI.radio.ambience()`: fire while a paddock burns, storm rain in a wet-season storm, rain when it only rains.

**The Top End's year is drawn from the rain record.** `phaseOf()` in `js/country.js` turns the month and the last months of rain into seven numbers: towering cumulus, humidity, rain shafts, wet ground, flood, burning smoke and how golden the hayed-off grass is. The sky shader (`js/gfx/sky.js`) draws the towers, the rain curtains under them, the smoke columns and their brown layer, and the humid haze, all inside the one sky dome (no extra draw calls). The ground shaders darken wet soil, fill ruts and low spots with puddles and crack the creek bed when it is dry. A wet-season storm month keeps a thin rain falling between months. A failed wet shows as cloud with no rain shafts and dry ground.

**Photo textures are multiplied in, never painted over.** `js/gfx/phototex.js` loads the photos in `assets/textures` (listed as `gfx:<name>` in `js/assets.js`, so the builds and the single file carry them like any other picture). The ground shaders take a photo's grain and some of its hue and keep the brightness and colour the season already gave the ground, so the country still turns green and gold. Each ground photo is sampled at two sizes, the second turned, and its mipmaps fade to its mean colour with distance, so repeats do not line up. Photos are optional like all art: the world is built with the painted stand-ins and each photo takes over when it loads. Where a photo can replace geometry it does: spinifex hummocks (about 900 triangles each) and a third of the tussocks became crossed cards of 4 triangles.

## Extending

- **New art:** add the file under `assets/`, run `node tools/scan-assets.mjs` (it flags misnamed files), reload. For the single file, run `node tools/embed-art.mjs "dist/Bullwaddy Station.html"`. To add a new slot, add it to the manifest in `js/assets.js` and run `node tools/gen-art-spec.mjs`.
- **New scenery model:** add `assets/models/<id>.glb`, an entry in `MODELS` (height, sink) and a target in `loadModels()` in `js/gfx/models.js`. Shrink it first: `npx @gltf-transform/cli resize in.glb a.glb --width 512 --height 512`, then `webp` and `quantize`.
- **New event:** add it to `events.js` as before. Optionally add a `STAGE` entry in `narrative.js`; without one it appears as a minor encounter.
- **New character:** add them to `CHARACTERS` in `assets.js` and `CAST` in `narrative.js`.
