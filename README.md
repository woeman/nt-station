# Bullwaddy Station

*One wet a year. The rest is up to you.*

Bullwaddy Station is a browser game about running a cattle station on the Barkly Tableland in the Northern Territory. You manage about 8,400 square kilometres and 24,000 head of Brahman cattle for six years: matching cattle to grass after each wet season, putting in bores so the grass can be reached, mustering in two rounds through the dry, choosing between the Darwin boats, Queensland store sales and the meatworks, borrowing, insuring, hiring a crew, and living with the weather and the markets. It plays month by month on a 3D station and is written for first-year economics students.

It began as a copy of Kurrajong Downs, a sheep and wheat farm game set in New South Wales. The engine, interface and tools came across; the rules, the country, the cast and the 3D world were rewritten for the north. There is no story mode: every game is a classic six-year run. Saves from Kurrajong Downs do not load here (this game keeps its own saves under `bullwaddy-` keys in the browser).

## Play it

- **From this repository, no install:** build the single file (`npm install`, then `npm run build`) and open `dist/Bullwaddy Station.html` in any modern browser. It needs an internet connection the first time for fonts.
- **Online:** `.github/workflows/pages.yml` runs the tests, builds the fast-loading web version and publishes it to GitHub Pages on every push to `main`, with the single file beside it as `Bullwaddy-Station.html`.

Your game saves itself in the browser you play in, in up to three slots.

The banner under the station's name is the goal: grow the station, keep the herd alive through the dry and keep the bank onside. Its bar is the bank's rating so far (the same sum the final appraisal uses). The chip beside the date gives the season, the sky and last month's rain. The radio in the corner is the only music: "Top End Country" when the station stands alone, the hub's radio when OzBot frames it.

Press **How to Play** on the title screen (or **H** in the game) for the basics and every key. **Settings** has text size, a colour-blind safe palette, on-screen captions for important sounds, higher contrast and Reduce motion. The whole game can be played from the keyboard.

## Run the development version

The editable version is `index.html` with the code in `js/` and `css/`. Browsers won't load its modules straight from disk, so serve the folder with any small local web server:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. There is no build step; Three.js is loaded from a CDN.

## Optional tools (need Node.js)

```sh
npm install          # only needed for the builds
npm test             # runs tests/*.test.mjs with Node's test runner
npm run build        # dist/Bullwaddy Station.html: the whole game in one file
npm run build:web    # the fast-loading web version in _site/ (what GitHub Pages serves); --out <dir> writes elsewhere
npm run build:linked # the station's rules as one module for the OzBot hub (dist/station-linked.mjs)
npm run scan         # lists artwork in assets/ and warns about misnamed files
```

## What's where

| Path | What it is |
|---|---|
| `index.html`, `css/`, `js/` | The game. `js/sim.js`, `events.js`, `insure.js` and `data.js` are the economy and simulation; the rest is presentation. |
| `js/world.js`, `js/gfx/` | The 3D station, generated in code: paddocks, cattle, bores, yards, homestead, airstrip, weather. |
| `js/oz-ui.js`, `js/oz-station.js` | The look, radio and goal banner shared with the rest of OzBot (`oz-ui.js` is a copy of the hub's `hub/theme/oz-ui.js`; do not edit it here), and the station's use of them: its goal, its season chip, its one radio station and the weather under it. |
| `js/gfx/phototex.js`, `js/gfx/photos.js`, `assets/textures/` | Photo textures on the 3D station: ground, iron, steel, timber, drums, bark and plant cut-outs. |
| `js/country.js` | How the country looks this month, read from the rain record (monsoon climate: the last twelve months of rain against a normal year). |
| `js/linked/` | Add-on that links the station to the OzBot hub: economy in, monthly report out, and the page bridge used with `?linked=1`. |
| `tests/` | Tests for the simulation, saves and the hub link. |
| `tools/` | Single-file builder, web builder, asset scanner and art embedder. |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the code is laid out and why. |

## Left over from Kurrajong Downs

Some files came across with the copy and are not used by this game: `js/story.js`, `js/story-util.js`, `js/story-script.js` and `js/gfx/firescar.js` (story mode), the artwork in `assets/` that shows the New South Wales farm, and the older documents (`ART_ASSET_SPEC.md`, `REMAINING_VISUALS.md`, `CHANGELOG.md`, `TESTING.md`, `docs/`), which still describe Kurrajong Downs.
