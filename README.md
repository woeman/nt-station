# Kurrajong Downs

*The land gives. The land takes.*

Kurrajong Downs is a browser game about running a sheep and cropping farm in the Yarran Valley, New South Wales. You plant paddocks, run a Merino flock, sell into moving commodity markets, keep the books, insure against drought, fire and flood, and live with what the seasons and the economy bring. It plays month by month on a 3D farm, with a cast of locals, a district newspaper, a diary of the farm's story and Marg's guided first year for new players.

## Play it

- **Online:** https://woeman.github.io/kurrajong-downs/ (rebuilt automatically from `main` by `.github/workflows/pages.yml`). This is the fast-loading web version: a small page that opens in a few seconds, with pictures sized for the screen and music and models fetched only when needed.
- **Single file, online:** https://woeman.github.io/kurrajong-downs/Kurrajong-Downs.html (the whole game in one ~30 MB page; save it to play offline)
- **Also online:** https://claude.ai/artifact/Dxbjzu3zmASRqgnc26morW (a copy, updated by hand)
- **From this repository, no install:** download [`dist/Kurrajong Downs.html`](dist/Kurrajong%20Downs.html) and double-click it. It is the whole game in one file and opens in any modern browser (Chrome, Edge, Firefox or Safari). It needs an internet connection the first time for fonts.

Your game saves itself in the browser you play in.

New to it? Press **How to Play** on the title screen (or **H** in the game) for Gran's notes on the basics and every key. **Settings** has text size up to 140%, a colour-blind safe palette (paddock states also have their own shapes), on-screen captions for important sounds, higher contrast and Reduce motion. The whole game can be played from the keyboard.

## Run the development version

The editable version is `index.html` with the code in `js/` and `css/`. Browsers won't load its modules straight from disk, so serve the folder with any small local web server, for example:

```sh
python3 -m http.server 8000
# or: npx serve .
```

Then open http://localhost:8000. There is no build step; Three.js is loaded from a CDN.

## Optional tools (need Node.js)

```sh
npm install          # only needed for the build
npm test             # plays five seeded games and checks the books match the baseline
npm run build:web    # the fast-loading web version in _site/ (what GitHub Pages serves)
npm run build:linked # the farm's rules as one module for the OzBot hub (dist/kd-linked.mjs)
npm run scan         # lists artwork in assets/ and warns about misnamed files
npm run build        # rebuilds dist/Kurrajong Downs.html with everything in assets/ embedded
npm run spec         # regenerates ART_ASSET_SPEC.md from the artwork manifest
node tools/embed-art.mjs "dist/Kurrajong Downs.html"   # adds art to the single file without npm install
```

## Art and sound

Commissioned art is arriving in batches (batch 01: Marg, Gus, the seasons and the title; batch 02: Tom, Hannah, Kyle, Rhonda, Col and Shaz). People without a portrait yet show a painted stand-in (`js/portraits.js`), event scenes play over the live 3D farm, and the soundscape is synthesised in code (`js/audio.js`). The 3D farm itself is generated in code (`js/gfx/`).

To add art, name the files as listed in [ART_ASSET_SPEC.md](ART_ASSET_SPEC.md), drop them into the matching folder under `assets/`, run `npm run scan`, then `npm run build`. Credit any sound recordings in `assets/audio/CREDITS.txt`.

## What's where

| Path | What it is |
|---|---|
| `index.html`, `css/`, `js/` | The game. `js/sim.js`, `events.js`, `insure.js` and `data.js` are the economy and simulation; the rest is presentation. |
| `dist/Kurrajong Downs.html` | Single-file build that runs from disk. |
| `assets/` | Folders for artwork and recordings (empty for now). |
| `js/linked/` | Add-on that links the farm to the OzBot hub: economy in, monthly report out, an autopilot, and the page bridge used with `?linked=1`. Not loaded by the standalone game. |
| `tests/` | Simulation regression test and its baseline. |
| `tools/` | Asset scanner, art embedder, single-file builder, spec generator. |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the code is laid out and why. |
| [ART_ASSET_SPEC.md](ART_ASSET_SPEC.md) | Every picture and sound the game can use, with sizes and names. |
| [REMAINING_VISUALS.md](REMAINING_VISUALS.md) | Visual work still to do, including optional 3D models. |
| [CHANGELOG.md](CHANGELOG.md) | What changed in each version. |
| [TESTING.md](TESTING.md) | What was tested and what is still untested. |
| [docs/STORY_DIRECTION.md](docs/STORY_DIRECTION.md) | Creative direction for the community story (concept, not built). |
| [docs/VERTICAL_SLICE_PLAN.md](docs/VERTICAL_SLICE_PLAN.md) | What exists against that direction, the first playable slice, and open decisions. |
