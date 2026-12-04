# Testing summary

## What was checked

**Simulation unchanged.** `js/sim.js`, `js/events.js`, `js/insure.js` and `js/data.js` are byte-identical to the original build (checked with `cmp`).

**Same books, same outcomes.** `node tests/sim-regression.mjs` plays five seeded games to the end with scripted decisions and compares a hash of the whole saved state with the original build's (`tests/sim-baseline.json`). Result: **PASS for all five seeds**, both with the new story layer active (`--story`) and without it. The story layer produced 32 to 46 diary entries per game without moving a single number.

**Old saves.** A save made by the original build (month 22, no `S.story`) loads, gets a story created on the fly, does not replay "first harvest", and plays on through a month end with its report.

**Full flow in a browser.** Headless Chromium (software WebGL) ran: title screen, Start a New Enterprise, Sunil's welcome, Marg's tutorial, several month ends with moments, reports, claims and event encounters (choices picked by keyboard and mouse), settings, the almanac, observation mode shots, and the ending. No page errors or console errors were raised.

**Screens reviewed by eye** at 1280×800 and 390×844 (phone): title, farm HUD, every record (Finance, Paddocks, Flock, Market, Weather, News, People, Homestead, Insurance), each encounter tier, the Rural Wire dispatch, month report, claim dossier, moments, the ending, and the 3D atmospheres (drought dust and dust devils, creek mist, bushfire smoke and burnt hills, flood over Creek Flat, seasonal light at dawn, midday, dusk and night).

**Artwork loading (28 November 2026).** Tested on the exported single file itself, opened from disk in Chromium, as well as the development build. Test cards (plain labelled rectangles, not shipped) stood in for all eleven portraits, one expression, an event scene, a season band and the title painting.

| Build | Eleven portraits | Expression fallback | Title, coach, People, encounter | Stray requests |
|---|---|---|---|---|
| Single file, art embedded | 11 of 11 | `diane-stern` used when present; `diane-concerned` → neutral; `tom-hurt` → neutral | all show the art; Marg's coach portrait 120 × 160 | none |
| Single file, no art | monograms | → initials | monograms, live farm | none |
| Single file built `--loose`, art in `assets/` beside it | 11 of 11 | as above | all show the art | one not-found per missing picture (expected) |
| Development build, `installed.json` empty and strict (the state that hid all art before) | 11 of 11 | as above | all show the art | one not-found per missing picture (expected) |

`tools/scan-assets.mjs` flagged a deliberately misnamed `Marg Kelly.PNG` and suggested `characters/marg.webp`. A second bug turned up and was fixed: a loaded portrait or scene was painted underneath its monogram or painted-plate fallback, so even working art would have stayed invisible.

## OzBot polish (4 December 2026)

`npm test` runs `tests/polish.test.mjs` with the rest: the goal banner reads the bank's rating and never writes to the game; its status turns to warning, trouble and loss at the thresholds the simulation enforces; the season chip covers all five parts of the Top End year; the season's sky (`phaseOf`) answers the rain record (a normal wet, a very big month, a failed wet, the early dry, the dry, the build-up); the weather bed picks fire, storm or rain; and every photo texture, weather bed and radio track named in the code exists in `assets/`.

Checked in headless Chromium (software WebGL, 1440 x 900): the title, the HUD with the goal banner, radio and season chip, a record and a dialog, and the station in March, May, August, November and January from the default view, from the yard and looking at the horizon. The radio was checked standing alone (its own station plays after the first click, weather beds set) and inside a parent page that owns a hub radio (the widget shows the hub's station and this page configures nothing). No page errors.

Draw calls and triangles for one frame of the default view in March, with shadows and all models loaded: 752 calls and 8.75 million triangles before; 736 calls and 7.32 million after. Textures on the graphics card went from 34 to 47 (one 1024 px and twelve 512 px photos).

## Unresolved or untested

- **Real GPU performance is untested.** All browser runs used software rendering, which is far slower than any real machine. The new effects are small (under 900 point sprites and one water plane), and adaptive quality still applies, but frame rates on a real laptop or phone have not been measured.
- **Placeholder art and sound.** Portraits are monogram frames, event scenes play over the live farm, and the soundscape is synthesised until files from `ART_ASSET_SPEC.md` are supplied.
- **Art embedding is tested with test cards only.** Real commissioned files have not been through it yet. A large set could push the single file past about 16 MB, the limit for publishing it as a web page; the embed tool warns when that happens.
- **Low quality skips the grade.** On the Low setting post-processing is off, so heat shimmer, mist, dust and smoke tints in the grade are not shown (the particles still are).
- **Paddock label overlap.** On some camera angles a paddock's floating label can sit behind the dock at the bottom of the screen.
- **Marg's portrait** is a monogram frame until `characters/marg.webp` is supplied. She appears in the tutorial coach panel, People and the Almanac; no event is fronted by her, so she has no encounter scene.
- **Smoke and floodwater** were tuned from screenshots only; they may want a final pass on a real screen.
- **Audio** was checked for errors and scheduling only; headless runs cannot listen to the mix.
