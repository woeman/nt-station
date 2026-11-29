# Remaining visual improvements

What would lift the game further but needs outside artwork, 3D modelling or recorded sound. Everything in the first section is already wired in and only needs files; see ART_ASSET_SPEC.md for exact names and sizes.

## 1. Commissioned 2D art (wired in, waiting for files)

In order of payoff:

1. **Title panorama** (`branding:title`). The single biggest change to first impressions. Until it exists the title shows the live farm at dusk.
2. **Character portraits** for Diane, Tom, Sunil and Marg first, then Leanne, Craig, Gus, Fiona, Ray and Mel. Encounters currently show a monogram frame; real faces will make standing and dialogue land.
3. **Four season bands** (`season:*`). Month reports currently use a photograph of the 3D farm, which is good but not painterly.
4. **Major event scenes**: bushfire, flood, drought, the drought breaking, bank office, bumper harvest, Kelly's Block. Encounters currently play over the live farm.
5. **Environments** (bank office, woolshed, verandah, saleyards and so on) as fallbacks for conversations.
6. Expressions, drought and wet season variants, endings, paper textures, almanac cover.

## 2. Sound (wired in, waiting for files)

Synthesised layers work today, but recordings will sound far more like the Riverina. Priority: wind in gums, rain on corrugated iron, magpies, then distant sheep, thunder, gate, windmill, night insects, kookaburra, cockatoos, diesel, radio static. Use only recordings you own or have licensed.

## 3. 3D modelling (needs a modelling pass and loader work)

The farm is built from code-generated low-poly geometry. It reads well from the usual camera height but shows its construction up close in observation mode. These would benefit most from proper models (glTF 2.0, metres, Y up, PBR, under 20k triangles each, with a 1k to 2k texture set):

- **Homestead**: weatherboard walls, bullnose verandah, iron roof with ridge capping, chimney, tank stand, steps.
- **Machinery shed and woolshed**: corrugated iron with rust streaks, open bays, timber frame.
- **Silos**: the steel silo complex and the older concrete silos.
- **Machinery**: a 4WD tractor, air seeder, header and chaser bin, a dual-cab ute. All with weathering, generic livery and no brand marks.
- **Merino sheep**: a single animated model (graze, walk, lie) to replace the current instanced shape; plus a kelpie.
- **Eucalypts**: billboard or card-based river red gum, grey box and kurrajong with proper leaf textures, for close views.
- **Windmill**: Southern Cross-style mill with tail fin (without the brand).

Loading glTF would add Three's `GLTFLoader` and a small model registry like `assets.js`, with the current procedural geometry as the fallback. That is a contained piece of work but was out of scope here because there are no models to load yet.

## 4. Rendering work that would help (no outside art needed, but larger than this pass)

- Terrain detail textures (tileable soil, gravel, grass albedo and normal maps) to replace procedural noise up close.
- Wind-driven grass and crop motion with per-paddock gust waves.
- Volumetric-looking clouds with shadows that sweep across paddocks (a cloud shadow term exists; real cloud shapes do not).
- Sheep walking to water in drought and kangaroos moving into paddocks at dusk in a dry year.
- Animated machinery details (wheel rotation, exhaust, header unloading).
- A stockyard and woolshed interior for close shots in shearing season.
- Water caustics and a cracked-mud texture on the dam floor as it dries.

## 5. Interface art

- Optional replacement icon set as SVG (see the spec).
- ~~A hand-drawn survey map of the farm for the Paddocks record~~ (done: `js/farm-map.js`).
- A letterpress wordmark for the title and the farm gate sign.
