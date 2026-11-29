# Kurrajong Downs: art asset specification

This is the list of artwork and sound the game is ready to receive. Every item below is already wired in: drop a file with the right name into the right folder and it appears in the game, with nothing else to change. Until then the game uses a stand-in (the live 3D farm, a drawn plate, a monogram, or synthesised sound), so nothing ever shows as broken.

This file is generated from the manifest in `js/assets.js` by `node tools/gen-art-spec.mjs`. Edit the manifest, not this file.

208 items: 27 essential, 59 strong, 122 nice to have.

## How to deliver

1. Export each image as **WebP** (quality 80 to 85) at the size listed. PNG and JPEG also work; WebP is far smaller, which matters when art is embedded in the single-file game.
2. Name each file exactly as listed below: lower case, hyphens, no spaces (`characters/marg.webp`, not `Marg Kelly.png`). Expressions go in `characters/expressions/` as `<character>-<expression>.webp`.
3. Optionally add a half-size copy with `-sm` before the extension (for example `characters/diane-sm.webp`). Phones load it instead.
4. Put the files in the game's `assets/` folder and run `node tools/scan-assets.mjs`. It lists what is installed and **warns about any file whose name the game will not recognise**, with a suggestion for the right name.
5. To put the art inside the single-file game, run `node tools/embed-art.mjs "Kurrajong Downs.html"` (no install needed), or rebuild it with `npm install` then `node tools/build-standalone.mjs`.

### Where the game looks for art

- **Embedded in the page.** The single-file game carries its art inside itself, so it works anywhere: from disk, a USB stick, an email attachment or a hosted page.
- **Beside the page (optional).** A single file built with `--loose` also picks up files from an `assets/` folder next to it, so you can try new art without re-embedding. It is off by default so the exported file never goes looking for files that are not there.
- **In the development build** (`index.html` served from a local web server), files in `assets/` are found whether or not the scan has been run. Running it just makes loading quicker and the console quieter.

### Fallbacks

Nothing breaks while art is missing. A character's expression (for example `diane-stern`) falls back to that character's neutral portrait, then to a monogram frame with their initials. Scenes fall back from event art to an environment, to the season band, to the live 3D farm.

**Size budget for the single file:** keep the whole set under about 15 MB so it can still be published as a web page. At the listed sizes and WebP quality 80, a portrait is roughly 150 to 300 KB and a 16:9 scene 300 to 600 KB.

## Art direction for every image

**Australian pastoral realism in the edge country.** Kurrajong Downs sits where farming country gives way to the outback, far inland in New South Wales. The creek side is farmland: river red gums, creek flats, improved pasture, a couple of crop paddocks, the homestead and sheds. The north runs out into saltbush and bluebush plains, red sandhills, scattered mulga and a huge sky, with abandoned places: an empty neighbour's homestead, a stopped windmill, silvered yards. Think of a painted film still or a good regional photographer, not a mobile game.

- **Two faces of the same country.** The weather swings the place between farmland and outback, and the game follows it. Wet years: soft humid light, low contrast, green pasture spreading even into the saltbush, mist, a full dam. Dry years: a hard blue or bleached white sky, red ground showing through, heat shimmer, long hard shadows, dust. Images marked *wet twin* below are the same view as their partner, with an identical camera, horizon and buildings, so the game can cross-fade between them.
- **Palette.** Built from red earth `#A65B3D`, dry wheat `#C5A66B`, eucalypt green `#66785D`, galvanised iron `#777E7D`, storm blue `#414E60`, charcoal `#292D26` and aged parchment `#E5D7BA`. Restrained saturation. No primaries, no neon.
- **Light.** Natural and motivated: low gold sun, hard summer midday, grey winter morning, storm light. Gentle film grain is welcome. No lens flares, no heavy bloom, no vignettes.
- **Places.** Corrugated iron sheds, a weatherboard homestead with a bullnose verandah, galvanised tanks, a windmill, timber posts and wire, steel stockyards, concrete and steel silos, utes, earth dams, a drum mailbox, river red gums, grey box, kurrajongs and mulga, saltbush, red dirt roads, long flat horizons. The fire has been through recently: blackened trunks with green shoots, new posts beside charred ones.
- **People.** Working country people in work clothes (moleskins, drill shirts, wide-brimmed hats without branding, vests, boots). Real faces and real ages, weathered by sun. Varied backgrounds, as in any inland town. Dignified, never comic.
- **Avoid.** Cartoon outlines, chibi or mobile-game style, the red centre or famous landmarks, kangaroos on every surface, flag waving, real logos, real company or agency branding, recognisable real people, Aboriginal art styles or symbols used as decoration, and text in the image (the game sets all type itself).
- **Real organisations.** Where the game mentions a body like the Bureau of Meteorology or the Rural Fire Service, show the situation (a weather map on paper, a brigade tanker in generic livery), never their logos, uniforms with insignia or letterheads.

## Characters

Portraits are three-quarter or head-and-shoulders, 3:4, eyes about 30% down from the top, background a real setting that suits the person (softly out of focus). Keep framing, light direction and wardrobe the same across a character's expressions so they swap cleanly. The game crops from the top centre, so keep the head clear of the edges.

- **Tom**, farmhand (`tom`). Grew up on a place out past Yarran. Good with sheep, quiet with people, works until the job is done. Expressions: neutral, tired, hurt, pleased, worried.
- **Diane Kowalski**, rural bank manager (`diane`). Has run the Yarran branch through two droughts and a flood. Fair, careful, and she reads every page. Expressions: neutral, concerned, stern, pleased.
- **Sunil**, accountant (`sunil`). Does the books for half the district. Patient with questions, impatient with shoeboxes of receipts. Expressions: neutral, pleased, concerned.
- **Gus Pappas**, neighbouring farmer (`gus`). Grows wine grapes over the eastern boundary. Generous in a good year, loud in a bad one. Expressions: neutral, angry, friendly, worried.
- **Fiona**, wool broker (`fiona`). Has classed wool on every board in the valley. Knows the buyers in Melbourne by first name. Expressions: neutral, serious, pleased.
- **Craig**, stock and station agent (`craig`). Sells land, stock and gossip. Has a cane, a ute full of brochures and a long memory. Expressions: neutral, pleased, serious.
- **Ray**, harvest contractor (`ray`). Runs three headers from Griffith to the Victorian border. Sleeps in the cab in November. Expressions: neutral, weary, pleased.
- **Mel**, farm shop manager (`mel`). Came from a city bakery. Knows flour, knows customers, and is learning about wheat. Expressions: neutral, excited, concerned.
- **Leanne Ho**, insurance broker (`leanne`). Places cover for most farms in the district and has stood in a lot of burnt sheds. Expressions: neutral, concerned, pleased.
- **Marg Kelly**, neighbour (`marg`). Has run the block next door for forty-one years. Knows every paddock and most of the people. Expressions: neutral, smiling, thoughtful, tired, stern.
- **Priya**, agronomist (`priya`). Walks every paddock with a soil probe. Will tell you what you do not want to hear. Expressions: neutral.
- **Hannah Delaney**, young farmer down the creek (story mode) (`hannah`).  Expressions: neutral, worried, pleased.
- **Rhonda Hall**, school bus driver and hall secretary (story mode; cultural review before release) (`rhonda`).  Expressions: neutral, laughing, stern.
- **Kyle Hall**, ranger on bluebush station (story mode; cultural review before release) (`kyle`).  Expressions: neutral, amused, serious.
- **Col Fraser**, bushfire brigade captain (story mode) (`col`).  Expressions: neutral, grim, approving.
- **Shaz Doherty**, publican of the royal hotel (story mode) (`shaz`).  Expressions: neutral, wry, concerned.

| Key | File (assets/…) | Size, aspect | Priority | Shows in | Brief |
|---|---|---|---|---|---|
| `character:diane` | `characters/diane.webp` | 1200 × 1600, 3:4 | P1 essential | Encounter overlay (large), People record (small), Almanac | Portrait of Diane Kowalski, rural bank manager. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:marg` | `characters/marg.webp` | 1200 × 1600, 3:4 | P1 essential | Tutorial coach panel (120 × 160 on desktop), People record, Almanac | Portrait of Marg Kelly, neighbour. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:sunil` | `characters/sunil.webp` | 1200 × 1600, 3:4 | P1 essential | Encounter overlay (large), People record (small), Almanac | Portrait of Sunil, accountant. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:tom` | `characters/tom.webp` | 1200 × 1600, 3:4 | P1 essential | Encounter overlay (large), People record (small), Almanac | Portrait of Tom, farmhand. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:col` | `characters/col.webp` | 1200 × 1600, 3:4 | P2 strong | Encounter overlay (large), People record (small), Almanac | Portrait of Col Fraser, bushfire brigade captain (story mode). Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:craig` | `characters/craig.webp` | 1200 × 1600, 3:4 | P2 strong | Encounter overlay (large), People record (small), Almanac | Portrait of Craig, stock and station agent. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:fiona` | `characters/fiona.webp` | 1200 × 1600, 3:4 | P2 strong | Encounter overlay (large), People record (small), Almanac | Portrait of Fiona, wool broker. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:gus` | `characters/gus.webp` | 1200 × 1600, 3:4 | P2 strong | Encounter overlay (large), People record (small), Almanac | Portrait of Gus Pappas, neighbouring farmer. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:hannah` | `characters/hannah.webp` | 1200 × 1600, 3:4 | P2 strong | Encounter overlay (large), People record (small), Almanac | Portrait of Hannah Delaney, young farmer down the creek (story mode). Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:kyle` | `characters/kyle.webp` | 1200 × 1600, 3:4 | P2 strong | Encounter overlay (large), People record (small), Almanac | Portrait of Kyle Hall, ranger on bluebush station (story mode; cultural review before release). Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:leanne` | `characters/leanne.webp` | 1200 × 1600, 3:4 | P2 strong | Encounter overlay (large), People record (small), Almanac | Portrait of Leanne Ho, insurance broker. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:mel` | `characters/mel.webp` | 1200 × 1600, 3:4 | P2 strong | Encounter overlay (large), People record (small), Almanac | Portrait of Mel, farm shop manager. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:priya` | `characters/priya.webp` | 1200 × 1600, 3:4 | P2 strong | Encounter overlay (large), People record (small), Almanac | Portrait of Priya, agronomist. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:ray` | `characters/ray.webp` | 1200 × 1600, 3:4 | P2 strong | Encounter overlay (large), People record (small), Almanac | Portrait of Ray, harvest contractor. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:rhonda` | `characters/rhonda.webp` | 1200 × 1600, 3:4 | P2 strong | Encounter overlay (large), People record (small), Almanac | Portrait of Rhonda Hall, school bus driver and hall secretary (story mode; cultural review before release). Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:shaz` | `characters/shaz.webp` | 1200 × 1600, 3:4 | P2 strong | Encounter overlay (large), People record (small), Almanac | Portrait of Shaz Doherty, publican of the royal hotel (story mode). Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| `character:col:approving` | `characters/expressions/col-approving.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Col Fraser, approving expression. Same framing, wardrobe and light as the base portrait. |
| `character:col:grim` | `characters/expressions/col-grim.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Col Fraser, grim expression. Same framing, wardrobe and light as the base portrait. |
| `character:craig:pleased` | `characters/expressions/craig-pleased.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Craig, pleased expression. Same framing, wardrobe and light as the base portrait. |
| `character:craig:serious` | `characters/expressions/craig-serious.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Craig, serious expression. Same framing, wardrobe and light as the base portrait. |
| `character:diane:concerned` | `characters/expressions/diane-concerned.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Diane Kowalski, concerned expression. Same framing, wardrobe and light as the base portrait. |
| `character:diane:pleased` | `characters/expressions/diane-pleased.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Diane Kowalski, pleased expression. Same framing, wardrobe and light as the base portrait. |
| `character:diane:stern` | `characters/expressions/diane-stern.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Diane Kowalski, stern expression. Same framing, wardrobe and light as the base portrait. |
| `character:fiona:pleased` | `characters/expressions/fiona-pleased.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Fiona, pleased expression. Same framing, wardrobe and light as the base portrait. |
| `character:fiona:serious` | `characters/expressions/fiona-serious.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Fiona, serious expression. Same framing, wardrobe and light as the base portrait. |
| `character:gus:angry` | `characters/expressions/gus-angry.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Gus Pappas, angry expression. Same framing, wardrobe and light as the base portrait. |
| `character:gus:friendly` | `characters/expressions/gus-friendly.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Gus Pappas, friendly expression. Same framing, wardrobe and light as the base portrait. |
| `character:gus:worried` | `characters/expressions/gus-worried.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Gus Pappas, worried expression. Same framing, wardrobe and light as the base portrait. |
| `character:hannah:pleased` | `characters/expressions/hannah-pleased.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Hannah Delaney, pleased expression. Same framing, wardrobe and light as the base portrait. |
| `character:hannah:worried` | `characters/expressions/hannah-worried.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Hannah Delaney, worried expression. Same framing, wardrobe and light as the base portrait. |
| `character:kyle:amused` | `characters/expressions/kyle-amused.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Kyle Hall, amused expression. Same framing, wardrobe and light as the base portrait. |
| `character:kyle:serious` | `characters/expressions/kyle-serious.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Kyle Hall, serious expression. Same framing, wardrobe and light as the base portrait. |
| `character:leanne:concerned` | `characters/expressions/leanne-concerned.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Leanne Ho, concerned expression. Same framing, wardrobe and light as the base portrait. |
| `character:leanne:pleased` | `characters/expressions/leanne-pleased.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Leanne Ho, pleased expression. Same framing, wardrobe and light as the base portrait. |
| `character:marg:smiling` | `characters/expressions/marg-smiling.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Marg Kelly, smiling expression. Same framing, wardrobe and light as the base portrait. |
| `character:marg:stern` | `characters/expressions/marg-stern.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Marg Kelly, stern expression. Same framing, wardrobe and light as the base portrait. |
| `character:marg:thoughtful` | `characters/expressions/marg-thoughtful.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Marg Kelly, thoughtful expression. Same framing, wardrobe and light as the base portrait. |
| `character:marg:tired` | `characters/expressions/marg-tired.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Marg Kelly, tired expression. Same framing, wardrobe and light as the base portrait. |
| `character:mel:concerned` | `characters/expressions/mel-concerned.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Mel, concerned expression. Same framing, wardrobe and light as the base portrait. |
| `character:mel:excited` | `characters/expressions/mel-excited.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Mel, excited expression. Same framing, wardrobe and light as the base portrait. |
| `character:ray:pleased` | `characters/expressions/ray-pleased.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Ray, pleased expression. Same framing, wardrobe and light as the base portrait. |
| `character:ray:weary` | `characters/expressions/ray-weary.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Ray, weary expression. Same framing, wardrobe and light as the base portrait. |
| `character:rhonda:laughing` | `characters/expressions/rhonda-laughing.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Rhonda Hall, laughing expression. Same framing, wardrobe and light as the base portrait. |
| `character:rhonda:stern` | `characters/expressions/rhonda-stern.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Rhonda Hall, stern expression. Same framing, wardrobe and light as the base portrait. |
| `character:shaz:concerned` | `characters/expressions/shaz-concerned.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Shaz Doherty, concerned expression. Same framing, wardrobe and light as the base portrait. |
| `character:shaz:wry` | `characters/expressions/shaz-wry.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Shaz Doherty, wry expression. Same framing, wardrobe and light as the base portrait. |
| `character:sunil:concerned` | `characters/expressions/sunil-concerned.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Sunil, concerned expression. Same framing, wardrobe and light as the base portrait. |
| `character:sunil:pleased` | `characters/expressions/sunil-pleased.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Sunil, pleased expression. Same framing, wardrobe and light as the base portrait. |
| `character:tom:hurt` | `characters/expressions/tom-hurt.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Tom, hurt expression. Same framing, wardrobe and light as the base portrait. |
| `character:tom:pleased` | `characters/expressions/tom-pleased.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Tom, pleased expression. Same framing, wardrobe and light as the base portrait. |
| `character:tom:tired` | `characters/expressions/tom-tired.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Tom, tired expression. Same framing, wardrobe and light as the base portrait. |
| `character:tom:worried` | `characters/expressions/tom-worried.webp` | 1200 × 1600, 3:4 | P3 nice to have | Encounter overlay when the scene calls for it | Tom, worried expression. Same framing, wardrobe and light as the base portrait. |

## Event scenes

Full-screen backdrops behind the decision dossier. The right-hand 45% is covered by the document on wide screens, so put the subject left of centre and keep the right side calm. 16:9.

| Key | File (assets/…) | Size, aspect | Priority | Shows in | Brief |
|---|---|---|---|---|---|
| `event:bumper` | `events/bumper.webp` | 2400 × 1350, 16:9 | P1 essential | Encounter backdrop, full screen behind the dossier | Bumper harvest: header unloading into a chaser bin, golden dust at sunset. |
| `event:covenant` | `events/covenant.webp` | 2400 × 1350, 16:9 | P1 essential | Encounter backdrop, full screen behind the dossier | Rural Bank branch office: desk, loan file, window to the main street. Late afternoon. |
| `event:drought` | `events/drought.webp` | 2400 × 1350, 16:9 | P1 essential | Encounter backdrop, full screen behind the dossier | Drought: dry dam with cracked mud, bare red-brown paddock, sheep at a trough, bleached sky. |
| `event:drought-breaks` | `events/drought-breaks.webp` | 2400 × 1350, 16:9 | P1 essential | Encounter backdrop, full screen behind the dossier | First real rain after drought: dark storm front, rain curtains, wet iron roof, relief. |
| `event:fire` | `events/fire.webp` | 2400 × 1350, 16:9 | P1 essential | Encounter backdrop, full screen behind the dossier | Bushfire on the ridge at dusk: smoke column, orange light, water cart and firebreak. |
| `event:flood` | `events/flood.webp` | 2400 × 1350, 16:9 | P1 essential | Encounter backdrop, full screen behind the dossier | Creek Flat under brown floodwater; fence line disappearing, grey sky, gums standing in water. |
| `event:kelly` | `events/kelly.webp` | 2400 × 1350, 16:9 | P1 essential | Encounter backdrop, full screen behind the dossier | Kelly's Block: FOR SALE sign on the boundary fence, grey clay paddock, old farmhouse. |
| `event:annual` | `events/annual.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop, full screen behind the dossier | Annual report cover: the homestead from the road, ledger on the verandah table. |
| `event:claim` | `events/claim.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop, full screen behind the dossier | Insurance assessor with a clipboard at a damaged shed. |
| `event:coldsnap` | `events/coldsnap.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop, full screen behind the dossier | Ewe and newborn lamb in sleet behind a shelterbelt, grey winter morning. |
| `event:contractor` | `events/contractor.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop, full screen behind the dossier | Contract headers lined up on a road at dawn, waiting to move. |
| `event:drift` | `events/drift.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop, full screen behind the dossier | Boundary fence with a vineyard beyond; a boom spray parked on the farm side; scorched vine rows. |
| `event:droughtloan` | `events/droughtloan.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop, full screen behind the dossier | Kitchen table with loan papers, dusty paddock through the window. |
| `event:fert-spike` | `events/fert-spike.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop, full screen behind the dossier | Fertiliser depot: bulka bags of urea, a price board chalked high. |
| `event:influencer` | `events/influencer.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop, full screen behind the dossier | Stone-milled flour bags and sourdough loaves on the farm shop counter. |
| `event:injury` | `events/injury.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop, full screen behind the dossier | Sheep yards after an accident: drafting race, gate, dust, an empty hat on a rail. No injury shown. |
| `event:locusts` | `events/locusts.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop, full screen behind the dossier | Locust band crossing a dirt road at the edge of a green crop. |
| `event:mulesing` | `events/mulesing.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop, full screen behind the dossier | Woolshed board during shearing, fleece on the classing table. |
| `event:wageclaim` | `events/wageclaim.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop, full screen behind the dossier | Machinery shed, Tom leaning on a ute, evening. |
| `event:bankreview` | `events/bankreview.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Same bank office, a review meeting in progress: papers spread, ledger and calculator. |
| `event:carbon` | `events/carbon.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Soil core samples laid out on a ute tray in a pasture paddock. |
| `event:corridor` | `events/corridor.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Grain terminal and ships at anchor, overcast. |
| `event:fixrate` | `events/fixrate.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Bank office detail: rate sheet, pen, coffee cup. |
| `event:fxslump` | `events/fxslump.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Exchange rate board, AUD falling. |
| `event:incentive` | `events/incentive.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Farm shop back office: Mel with a sales sheet. |
| `event:investor` | `events/investor.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | City office looking down on Sydney Harbour, a farm brochure on the table. |
| `event:lambdeal` | `events/lambdeal.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Lamb carcasses in a chiller, a contract on a clipboard. |
| `event:oil` | `events/oil.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Diesel bowser at the farm, a fuel docket. |
| `event:outlook` | `events/outlook.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Bureau of Meteorology style rainfall outlook map printed on paper. Do not copy the real Bureau branding. |
| `event:pricewar` | `events/pricewar.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Supermarket shelf of 99c plain flour. |
| `event:recession` | `events/recession.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Quiet country main street, closed shopfront. |
| `event:rival` | `events/rival.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | A cheap roadside store with plain-bag flour stacked high. |
| `event:strike` | `events/strike.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Export terminal at a standstill, ship queue offshore. |
| `event:takeover` | `events/takeover.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Corporate letter on a kitchen table, the farm visible through a screen door. |
| `event:tariff` | `events/tariff.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Barley stockpile under tarps at a receival site. |
| `event:trader` | `events/trader.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Grain trader at a laptop in a ute cab, silo bags behind. |
| `event:writeoff` | `events/writeoff.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop, full screen behind the dossier | Accountant's office: tax return, depreciation schedule, budget papers. |

## Environments

Fallback backdrops when an event has no scene of its own (for example any conversation in the bank office). 16:9, same composition rule as event scenes.

| Key | File (assets/…) | Size, aspect | Priority | Shows in | Brief |
|---|---|---|---|---|---|
| `env:abandoned-homestead` | `environments/abandoned-homestead.webp` | 2400 × 1350, 16:9 | P1 essential | Encounter backdrop when there is no event image; month reports | A neighbour's homestead left empty: silvered weatherboards, a sagging verandah, a stopped windmill, a gate wired shut, one green pepper tree. Lonely, not sinister. |
| `env:bank-office` | `environments/bank-office.webp` | 2400 × 1350, 16:9 | P1 essential | Encounter backdrop when there is no event image; month reports | Interior of a small country bank branch office, timber desk, filing cabinets, venetian blinds. |
| `env:creek-crossing` | `environments/creek-crossing.webp` | 2400 × 1350, 16:9 | P1 essential | Encounter backdrop when there is no event image; month reports | The creek crossing on the district road: a concrete causeway undercut by floodwater, red gums, debris caught in the fence, a warning post leaning. |
| `env:fire-trail` | `environments/fire-trail.webp` | 2400 × 1350, 16:9 | P1 essential | Encounter backdrop when there is no event image; month reports | A burnt fire trail between two properties running into saltbush and mulga: a washed-out culvert, a fallen blackened tree across the track, green shoots on burnt trunks. |
| `env:verandah` | `environments/verandah.webp` | 2400 × 1350, 16:9 | P1 essential | Encounter backdrop when there is no event image; month reports | Homestead verandah at dawn: posts, bullnose iron roof, a view over paddocks. |
| `env:verandah-farewell` | `endings/verandah-farewell.webp` | 2400 × 1350, 16:9 | P1 essential | Ending, when you leave the farm | The homestead verandah at last light on a summer evening: two old chairs, one mug on the rail, a ute packed with boxes at the gate, a flat red horizon. Bittersweet, not sad. |
| `env:woolshed` | `environments/woolshed.webp` | 2400 × 1350, 16:9 | P1 essential | Encounter backdrop when there is no event image; month reports | Inside an old timber woolshed: board, pens, light through gaps in the iron. |
| `env:accountant-office` | `environments/accountant-office.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop when there is no event image; month reports | Small-town accountant's office above a main-street shop: files, a window, afternoon light. |
| `env:boundary-fence` | `environments/boundary-fence.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop when there is no event image; month reports | A boundary gate on a red dirt track between two properties: a neighbour's ute pulled up, new fence beside burnt posts, saltbush on one side, pasture on the other. |
| `env:creek-crossing:wet` | `environments/creek-crossing-wet.webp` | 2400 × 1350, 16:9 | P2 strong | Fades over env:creek-crossing in wet years | Wet twin of creek-crossing: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| `env:creek-flat` | `environments/creek-flat.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop when there is no event image; month reports | Creek Flat: river red gums along a creek line, cropping country. |
| `env:dam-paddock` | `environments/dam-paddock.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop when there is no event image; month reports | The house dam with windmill and trough. |
| `env:farm-shop` | `environments/farm-shop.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop when there is no event image; month reports | The farm shop: timber shelves, flour sacks, chalkboard. |
| `env:fire-trail:wet` | `environments/fire-trail-wet.webp` | 2400 × 1350, 16:9 | P2 strong | Fades over env:fire-trail in wet years | Wet twin of fire-trail: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| `env:hall` | `environments/hall.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop when there is no event image; month reports | The district hall on the edge of town: weatherboard, a honour board through the open door, a tank stand, a few utes. Late afternoon. |
| `env:kitchen` | `environments/kitchen.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop when there is no event image; month reports | Farmhouse kitchen table: radio, tea, papers, window to the yard. |
| `env:machinery-shed` | `environments/machinery-shed.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop when there is no event image; month reports | Open-fronted machinery shed: tractor, workbench, drums, dust in the light. |
| `env:main-street` | `environments/main-street.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop when there is no event image; month reports | Yarran main street: verandahed shops, a pub, utes angle-parked. |
| `env:saleyards` | `environments/saleyards.webp` | 2400 × 1350, 16:9 | P2 strong | Encounter backdrop when there is no event image; month reports | Regional saleyards: steel pens, catwalks, an agent with a cane. |
| `env:verandah:wet` | `environments/verandah-wet.webp` | 2400 × 1350, 16:9 | P2 strong | Fades over env:verandah in wet years | Wet twin of verandah: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| `env:abandoned-homestead:wet` | `environments/abandoned-homestead-wet.webp` | 2400 × 1350, 16:9 | P3 nice to have | Fades over env:abandoned-homestead in wet years | Wet twin of abandoned-homestead: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| `env:boundary-fence:wet` | `environments/boundary-fence-wet.webp` | 2400 × 1350, 16:9 | P3 nice to have | Fades over env:boundary-fence in wet years | Wet twin of boundary-fence: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| `env:creek-flat:wet` | `environments/creek-flat-wet.webp` | 2400 × 1350, 16:9 | P3 nice to have | Fades over env:creek-flat in wet years | Wet twin of creek-flat: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| `env:dam-paddock:wet` | `environments/dam-paddock-wet.webp` | 2400 × 1350, 16:9 | P3 nice to have | Fades over env:dam-paddock in wet years | Wet twin of dam-paddock: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| `env:ridge` | `environments/ridge.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop when there is no event image; month reports | The timbered ridge above the farm, seen across paddocks. |
| `env:ridge:wet` | `environments/ridge-wet.webp` | 2400 × 1350, 16:9 | P3 nice to have | Fades over env:ridge in wet years | Wet twin of ridge: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| `env:wool-store` | `environments/wool-store.webp` | 2400 × 1350, 16:9 | P3 nice to have | Encounter backdrop when there is no event image; month reports | Wool store: bales stacked high, a broker sampling. |

## Seasons

Wide bands across the top of the month report. 8:3, horizon in the lower third, no strong subject on the far left or right. Each season has a drought and a wet variant; the game picks one from the simulation's state.

| Key | File (assets/…) | Size, aspect | Priority | Shows in | Brief |
|---|---|---|---|---|---|
| `season:autumn` | `seasons/autumn.webp` | 2400 × 900, 8:3 | P1 essential | Month report header band, annual report, title rotation | Autumn: freshly worked red-brown paddocks, low gold sun, dust behind a seeder. |
| `season:spring` | `seasons/spring.webp` | 2400 × 900, 8:3 | P1 essential | Month report header band, annual report, title rotation | Spring: canola in flower, green wheat, lambs, blue sky. |
| `season:summer` | `seasons/summer.webp` | 2400 × 900, 8:3 | P1 essential | Month report header band, annual report, title rotation | Summer: bleached stubble, heat haze, gums in hard light. |
| `season:winter` | `seasons/winter.webp` | 2400 × 900, 8:3 | P1 essential | Month report header band, annual report, title rotation | Winter: green crop, frost on the fence line, mist in the creek gully. |
| `season:autumn:drought` | `seasons/autumn-drought.webp` | 2400 × 900, 8:3 | P2 strong | Month report header in drought | Autumn in drought: same view, bare ground, dust, a low dam. |
| `season:spring:drought` | `seasons/spring-drought.webp` | 2400 × 900, 8:3 | P2 strong | Month report header in drought | Spring in drought: same view, bare ground, dust, a low dam. |
| `season:summer:drought` | `seasons/summer-drought.webp` | 2400 × 900, 8:3 | P2 strong | Month report header in drought | Summer in drought: same view, bare ground, dust, a low dam. |
| `season:winter:drought` | `seasons/winter-drought.webp` | 2400 × 900, 8:3 | P2 strong | Month report header in drought | Winter in drought: same view, bare ground, dust, a low dam. |
| `season:autumn:wet` | `seasons/autumn-wet.webp` | 2400 × 900, 8:3 | P3 nice to have | Month report header after a wet month | Autumn after big rain: puddles in the track, full dam, heavy cloud. |
| `season:spring:wet` | `seasons/spring-wet.webp` | 2400 × 900, 8:3 | P3 nice to have | Month report header after a wet month | Spring after big rain: puddles in the track, full dam, heavy cloud. |
| `season:summer:wet` | `seasons/summer-wet.webp` | 2400 × 900, 8:3 | P3 nice to have | Month report header after a wet month | Summer after big rain: puddles in the track, full dam, heavy cloud. |
| `season:winter:wet` | `seasons/winter-wet.webp` | 2400 × 900, 8:3 | P3 nice to have | Month report header after a wet month | Winter after big rain: puddles in the track, full dam, heavy cloud. |

## Branding

The title painting is the single most important image. Leave the lower-left third quiet: the title type sits there.

| Key | File (assets/…) | Size, aspect | Priority | Shows in | Brief |
|---|---|---|---|---|---|
| `branding:title` | `branding/title-panorama.webp` | 3840 × 2160, 16:9 | P1 essential | Title screen background (slow push-in) | Panoramic title painting of the farm at golden hour: homestead, sheds, silos, windmill, paddocks to a far range. Leave the lower-left third calm for the title type. |
| `branding:title:wet` | `branding/title-panorama-wet.webp` | 3840 × 2160, 16:9 | P1 essential | Fades over branding:title in wet years | Wet twin of title-panorama: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| `branding:ending` | `branding/ending.webp` | 2400 × 1350, 16:9 | P2 strong | Final appraisal | The farm at sunset from the ridge, years later. |
| `branding:title-mobile` | `branding/title-portrait.webp` | 1440 × 2560, 9:16 | P2 strong | Title screen on narrow screens | Portrait crop of the title painting for phones. |
| `branding:almanac` | `branding/almanac-cover.webp` | 1600 × 2200, 8:11 | P3 nice to have | Almanac sheet header | Cover of The Farmer's Almanac: cloth-bound book, embossed wheat sheaf. |
| `branding:ending-receivership` | `branding/ending-receivership.webp` | 2400 × 1350, 16:9 | P3 nice to have | Final appraisal in receivership | Clearing sale: machinery in rows, a crowd, an auctioneer. |
| `branding:ending-sold` | `branding/ending-sold.webp` | 2400 × 1350, 16:9 | P3 nice to have | Final appraisal when sold | Corporate signboard at the farm gate after a sale. |
| `branding:title-mobile:wet` | `branding/title-portrait-wet.webp` | 1440 × 2560, 9:16 | P3 nice to have | Fades over branding:title-mobile in wet years | Wet twin of title-portrait: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |

## Paper textures

Tileable, seamless, very low contrast (the text on top must stay readable at small sizes). Warm, not grey.

| Key | File (assets/…) | Size, aspect | Priority | Shows in | Brief |
|---|---|---|---|---|---|
| `texture:ledger` | `textures/ledger.webp` | 1024 × 1024, 1:1 | P3 nice to have | Behind document panels | Ledger paper with ruled columns, tileable. Low contrast so text stays readable. |
| `texture:manila` | `textures/manila.webp` | 1024 × 1024, 1:1 | P3 nice to have | Behind document panels | Manila folder card, tileable. Low contrast so text stays readable. |
| `texture:newsprint` | `textures/newsprint.webp` | 1024 × 1024, 1:1 | P3 nice to have | Behind document panels | Newsprint, tileable. Low contrast so text stays readable. |
| `texture:paper` | `textures/paper.webp` | 1024 × 1024, 1:1 | P3 nice to have | Behind document panels | Aged parchment, tileable. Low contrast so text stays readable. |
| `texture:survey` | `textures/survey.webp` | 1024 × 1024, 1:1 | P3 nice to have | Behind document panels | Survey map paper with faint grid, tileable. Low contrast so text stays readable. |

## Sound

Recorded or licensed loops replace the synthesised stand-ins layer by layer. Loops must be seamless, at least 60 seconds where noted, recorded in inland NSW or similar country if possible, with no voices, music, traffic or aircraft. **Only use recordings you have the right to use** (your own, commissioned, or licensed for games, such as CC0); credit them in `assets/audio/CREDITS.txt`. Keep levels quiet: about −23 LUFS integrated for ambience loops.

| Key | File (assets/…) | Format | Priority | Shows in | Brief |
|---|---|---|---|---|---|
| `audio:magpies` | `audio/magpies.ogg` | OGG Vorbis (MP3 accepted), 44.1 kHz | P1 essential | Ambient sound layers (synthesised stand-ins until supplied) | Australian magpie carolling, sparse, loop |
| `audio:rain-iron` | `audio/rain-iron.ogg` | OGG Vorbis (MP3 accepted), 44.1 kHz | P1 essential | Ambient sound layers (synthesised stand-ins until supplied) | Rain on a corrugated iron roof, loop |
| `audio:wind-gums` | `audio/wind-gums.ogg` | OGG Vorbis (MP3 accepted), 44.1 kHz | P1 essential | Ambient sound layers (synthesised stand-ins until supplied) | Wind through eucalypts, loop 60 s+ |
| `audio:cockatoos` | `audio/cockatoos.ogg` | OGG Vorbis (MP3 accepted), 44.1 kHz | P2 strong | Ambient sound layers (synthesised stand-ins until supplied) | Sulphur-crested cockatoos, distant, one-shots |
| `audio:diesel-idle` | `audio/diesel-idle.ogg` | OGG Vorbis (MP3 accepted), 44.1 kHz | P2 strong | Ambient sound layers (synthesised stand-ins until supplied) | Diesel engine idle, loop |
| `audio:gate` | `audio/gate.ogg` | OGG Vorbis (MP3 accepted), 44.1 kHz | P2 strong | Ambient sound layers (synthesised stand-ins until supplied) | Steel farm gate opening and latching, one-shots |
| `audio:kookaburra` | `audio/kookaburra.ogg` | OGG Vorbis (MP3 accepted), 44.1 kHz | P2 strong | Ambient sound layers (synthesised stand-ins until supplied) | Kookaburra at dawn, one-shot |
| `audio:machinery-distant` | `audio/machinery-distant.ogg` | OGG Vorbis (MP3 accepted), 44.1 kHz | P2 strong | Ambient sound layers (synthesised stand-ins until supplied) | Tractor or header far off, loop |
| `audio:night-crickets` | `audio/night-crickets.ogg` | OGG Vorbis (MP3 accepted), 44.1 kHz | P2 strong | Ambient sound layers (synthesised stand-ins until supplied) | Summer night insects and frogs, loop |
| `audio:radio-static` | `audio/radio-static.ogg` | OGG Vorbis (MP3 accepted), 44.1 kHz | P2 strong | Ambient sound layers (synthesised stand-ins until supplied) | AM radio tuning and static, short |
| `audio:rain-heavy` | `audio/rain-heavy.ogg` | OGG Vorbis (MP3 accepted), 44.1 kHz | P2 strong | Ambient sound layers (synthesised stand-ins until supplied) | Heavy rain and gusts, loop |
| `audio:sheep-distant` | `audio/sheep-distant.ogg` | OGG Vorbis (MP3 accepted), 44.1 kHz | P2 strong | Ambient sound layers (synthesised stand-ins until supplied) | Merino flock, distant, loop |
| `audio:thunder` | `audio/thunder.ogg` | OGG Vorbis (MP3 accepted), 44.1 kHz | P2 strong | Ambient sound layers (synthesised stand-ins until supplied) | Distant thunder rolls, 3 to 5 one-shots |
| `audio:windmill` | `audio/windmill.ogg` | OGG Vorbis (MP3 accepted), 44.1 kHz | P2 strong | Ambient sound layers (synthesised stand-ins until supplied) | Windmill creak and pump rod, loop |

## Music

Scored cues, instrumental only, in two families that follow the land: **wet** (green, settled years) and **dry** (outback, drought). `js/music.js` picks a cue from the family that matches the season's dryness, leaves long silences between cues, and cross-fades when the land swings the other way. The **sting** plays once when a drought breaks. MP3 is preferred because every browser plays it. Master to about −23 LUFS integrated; the Music slider sits under the ambience. Credit each cue in `assets/audio/CREDITS.txt`.

| Key | File (assets/…) | Format | Priority | Shows in | Brief |
|---|---|---|---|---|---|
| `music:empty-country` | `audio/music/empty-country.mp3` | MP3 (OGG accepted), 44.1 kHz | P2 strong | Music (dry family) | Empty Country: desolate outback drone, slide guitar, low didgeridoo texture. |
| `music:first-rain` | `audio/music/first-rain.mp3` | MP3 (OGG accepted), 44.1 kHz | P2 strong | Music (sting family) | First Rain: one-shot release when a drought breaks. |
| `music:long-paddock` | `audio/music/long-paddock.mp3` | MP3 (OGG accepted), 44.1 kHz | P2 strong | Music (dry family) | Long Paddock: dobro slide and baritone guitar, the edge between farm and outback. |
| `music:seasons` | `audio/music/seasons.mp3` | MP3 (OGG accepted), 44.1 kHz | P2 strong | Music (wet family) | Paddock Seasons: gentle pastoral loop for green, settled years. |
| `music:title` | `audio/music/title.mp3` | MP3 (OGG accepted), 44.1 kHz | P2 strong | Music (wet family) | Title theme: fingerpicked guitar, cello, sparse piano. Opens the first season. |

## Icons

The interface uses a hand-drawn line icon set built into the code (stroke 1.4 px on a 24 px grid). Replacement icons are optional. If supplied, deliver SVG with a single stroke colour of `currentColor`, 24 × 24, to `assets/icons/` named after the record: paddocks, flock, weather, markets, finance, insurance, ledger, people, business, homestead, news, almanac.

## Three-dimensional models (for a later pass)

The farm is built from code-generated geometry. If 3D artwork is commissioned later, see REMAINING_VISUALS.md for the list (homestead, sheds, silos, machinery, Merinos) and the format (glTF 2.0, under 20k triangles each, metres, Y up, PBR materials, no embedded lights).

## Complete manifest, in priority order

Every file the game will look for, one line each, for checking off a delivery. The order is the suggested order of work.

| # | File (assets/…) | Size | Aspect | Priority | Description |
|---|---|---|---|---|---|
| 1 | `branding/title-panorama.webp` | 3840 × 2160 | 16:9 | P1 essential | Panoramic title painting of the farm at golden hour: homestead, sheds, silos, windmill, paddocks to a far range. Leave the lower-left third calm for the title type. |
| 2 | `branding/title-panorama-wet.webp` | 3840 × 2160 | 16:9 | P1 essential | Wet twin of title-panorama: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| 3 | `characters/diane.webp` | 1200 × 1600 | 3:4 | P1 essential | Portrait of Diane Kowalski, rural bank manager. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 4 | `characters/marg.webp` | 1200 × 1600 | 3:4 | P1 essential | Portrait of Marg Kelly, neighbour. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 5 | `characters/sunil.webp` | 1200 × 1600 | 3:4 | P1 essential | Portrait of Sunil, accountant. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 6 | `characters/tom.webp` | 1200 × 1600 | 3:4 | P1 essential | Portrait of Tom, farmhand. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 7 | `environments/abandoned-homestead.webp` | 2400 × 1350 | 16:9 | P1 essential | A neighbour's homestead left empty: silvered weatherboards, a sagging verandah, a stopped windmill, a gate wired shut, one green pepper tree. Lonely, not sinister. |
| 8 | `environments/bank-office.webp` | 2400 × 1350 | 16:9 | P1 essential | Interior of a small country bank branch office, timber desk, filing cabinets, venetian blinds. |
| 9 | `environments/creek-crossing.webp` | 2400 × 1350 | 16:9 | P1 essential | The creek crossing on the district road: a concrete causeway undercut by floodwater, red gums, debris caught in the fence, a warning post leaning. |
| 10 | `environments/fire-trail.webp` | 2400 × 1350 | 16:9 | P1 essential | A burnt fire trail between two properties running into saltbush and mulga: a washed-out culvert, a fallen blackened tree across the track, green shoots on burnt trunks. |
| 11 | `environments/verandah.webp` | 2400 × 1350 | 16:9 | P1 essential | Homestead verandah at dawn: posts, bullnose iron roof, a view over paddocks. |
| 12 | `endings/verandah-farewell.webp` | 2400 × 1350 | 16:9 | P1 essential | The homestead verandah at last light on a summer evening: two old chairs, one mug on the rail, a ute packed with boxes at the gate, a flat red horizon. Bittersweet, not sad. |
| 13 | `environments/woolshed.webp` | 2400 × 1350 | 16:9 | P1 essential | Inside an old timber woolshed: board, pens, light through gaps in the iron. |
| 14 | `events/bumper.webp` | 2400 × 1350 | 16:9 | P1 essential | Bumper harvest: header unloading into a chaser bin, golden dust at sunset. |
| 15 | `events/covenant.webp` | 2400 × 1350 | 16:9 | P1 essential | Rural Bank branch office: desk, loan file, window to the main street. Late afternoon. |
| 16 | `events/drought.webp` | 2400 × 1350 | 16:9 | P1 essential | Drought: dry dam with cracked mud, bare red-brown paddock, sheep at a trough, bleached sky. |
| 17 | `events/drought-breaks.webp` | 2400 × 1350 | 16:9 | P1 essential | First real rain after drought: dark storm front, rain curtains, wet iron roof, relief. |
| 18 | `events/fire.webp` | 2400 × 1350 | 16:9 | P1 essential | Bushfire on the ridge at dusk: smoke column, orange light, water cart and firebreak. |
| 19 | `events/flood.webp` | 2400 × 1350 | 16:9 | P1 essential | Creek Flat under brown floodwater; fence line disappearing, grey sky, gums standing in water. |
| 20 | `events/kelly.webp` | 2400 × 1350 | 16:9 | P1 essential | Kelly's Block: FOR SALE sign on the boundary fence, grey clay paddock, old farmhouse. |
| 21 | `seasons/autumn.webp` | 2400 × 900 | 8:3 | P1 essential | Autumn: freshly worked red-brown paddocks, low gold sun, dust behind a seeder. |
| 22 | `seasons/spring.webp` | 2400 × 900 | 8:3 | P1 essential | Spring: canola in flower, green wheat, lambs, blue sky. |
| 23 | `seasons/summer.webp` | 2400 × 900 | 8:3 | P1 essential | Summer: bleached stubble, heat haze, gums in hard light. |
| 24 | `seasons/winter.webp` | 2400 × 900 | 8:3 | P1 essential | Winter: green crop, frost on the fence line, mist in the creek gully. |
| 25 | `audio/magpies.ogg` | audio |  | P1 essential | Australian magpie carolling, sparse, loop |
| 26 | `audio/rain-iron.ogg` | audio |  | P1 essential | Rain on a corrugated iron roof, loop |
| 27 | `audio/wind-gums.ogg` | audio |  | P1 essential | Wind through eucalypts, loop 60 s+ |
| 28 | `branding/ending.webp` | 2400 × 1350 | 16:9 | P2 strong | The farm at sunset from the ridge, years later. |
| 29 | `branding/title-portrait.webp` | 1440 × 2560 | 9:16 | P2 strong | Portrait crop of the title painting for phones. |
| 30 | `characters/col.webp` | 1200 × 1600 | 3:4 | P2 strong | Portrait of Col Fraser, bushfire brigade captain (story mode). Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 31 | `characters/craig.webp` | 1200 × 1600 | 3:4 | P2 strong | Portrait of Craig, stock and station agent. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 32 | `characters/fiona.webp` | 1200 × 1600 | 3:4 | P2 strong | Portrait of Fiona, wool broker. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 33 | `characters/gus.webp` | 1200 × 1600 | 3:4 | P2 strong | Portrait of Gus Pappas, neighbouring farmer. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 34 | `characters/hannah.webp` | 1200 × 1600 | 3:4 | P2 strong | Portrait of Hannah Delaney, young farmer down the creek (story mode). Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 35 | `characters/kyle.webp` | 1200 × 1600 | 3:4 | P2 strong | Portrait of Kyle Hall, ranger on bluebush station (story mode; cultural review before release). Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 36 | `characters/leanne.webp` | 1200 × 1600 | 3:4 | P2 strong | Portrait of Leanne Ho, insurance broker. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 37 | `characters/mel.webp` | 1200 × 1600 | 3:4 | P2 strong | Portrait of Mel, farm shop manager. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 38 | `characters/priya.webp` | 1200 × 1600 | 3:4 | P2 strong | Portrait of Priya, agronomist. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 39 | `characters/ray.webp` | 1200 × 1600 | 3:4 | P2 strong | Portrait of Ray, harvest contractor. Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 40 | `characters/rhonda.webp` | 1200 × 1600 | 3:4 | P2 strong | Portrait of Rhonda Hall, school bus driver and hall secretary (story mode; cultural review before release). Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 41 | `characters/shaz.webp` | 1200 × 1600 | 3:4 | P2 strong | Portrait of Shaz Doherty, publican of the royal hotel (story mode). Head and shoulders, 3:4, eyes about 30% from the top, softly focused real setting behind. |
| 42 | `environments/accountant-office.webp` | 2400 × 1350 | 16:9 | P2 strong | Small-town accountant's office above a main-street shop: files, a window, afternoon light. |
| 43 | `environments/boundary-fence.webp` | 2400 × 1350 | 16:9 | P2 strong | A boundary gate on a red dirt track between two properties: a neighbour's ute pulled up, new fence beside burnt posts, saltbush on one side, pasture on the other. |
| 44 | `environments/creek-crossing-wet.webp` | 2400 × 1350 | 16:9 | P2 strong | Wet twin of creek-crossing: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| 45 | `environments/creek-flat.webp` | 2400 × 1350 | 16:9 | P2 strong | Creek Flat: river red gums along a creek line, cropping country. |
| 46 | `environments/dam-paddock.webp` | 2400 × 1350 | 16:9 | P2 strong | The house dam with windmill and trough. |
| 47 | `environments/farm-shop.webp` | 2400 × 1350 | 16:9 | P2 strong | The farm shop: timber shelves, flour sacks, chalkboard. |
| 48 | `environments/fire-trail-wet.webp` | 2400 × 1350 | 16:9 | P2 strong | Wet twin of fire-trail: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| 49 | `environments/hall.webp` | 2400 × 1350 | 16:9 | P2 strong | The district hall on the edge of town: weatherboard, a honour board through the open door, a tank stand, a few utes. Late afternoon. |
| 50 | `environments/kitchen.webp` | 2400 × 1350 | 16:9 | P2 strong | Farmhouse kitchen table: radio, tea, papers, window to the yard. |
| 51 | `environments/machinery-shed.webp` | 2400 × 1350 | 16:9 | P2 strong | Open-fronted machinery shed: tractor, workbench, drums, dust in the light. |
| 52 | `environments/main-street.webp` | 2400 × 1350 | 16:9 | P2 strong | Yarran main street: verandahed shops, a pub, utes angle-parked. |
| 53 | `environments/saleyards.webp` | 2400 × 1350 | 16:9 | P2 strong | Regional saleyards: steel pens, catwalks, an agent with a cane. |
| 54 | `environments/verandah-wet.webp` | 2400 × 1350 | 16:9 | P2 strong | Wet twin of verandah: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| 55 | `events/annual.webp` | 2400 × 1350 | 16:9 | P2 strong | Annual report cover: the homestead from the road, ledger on the verandah table. |
| 56 | `events/claim.webp` | 2400 × 1350 | 16:9 | P2 strong | Insurance assessor with a clipboard at a damaged shed. |
| 57 | `events/coldsnap.webp` | 2400 × 1350 | 16:9 | P2 strong | Ewe and newborn lamb in sleet behind a shelterbelt, grey winter morning. |
| 58 | `events/contractor.webp` | 2400 × 1350 | 16:9 | P2 strong | Contract headers lined up on a road at dawn, waiting to move. |
| 59 | `events/drift.webp` | 2400 × 1350 | 16:9 | P2 strong | Boundary fence with a vineyard beyond; a boom spray parked on the farm side; scorched vine rows. |
| 60 | `events/droughtloan.webp` | 2400 × 1350 | 16:9 | P2 strong | Kitchen table with loan papers, dusty paddock through the window. |
| 61 | `events/fert-spike.webp` | 2400 × 1350 | 16:9 | P2 strong | Fertiliser depot: bulka bags of urea, a price board chalked high. |
| 62 | `events/influencer.webp` | 2400 × 1350 | 16:9 | P2 strong | Stone-milled flour bags and sourdough loaves on the farm shop counter. |
| 63 | `events/injury.webp` | 2400 × 1350 | 16:9 | P2 strong | Sheep yards after an accident: drafting race, gate, dust, an empty hat on a rail. No injury shown. |
| 64 | `events/locusts.webp` | 2400 × 1350 | 16:9 | P2 strong | Locust band crossing a dirt road at the edge of a green crop. |
| 65 | `events/mulesing.webp` | 2400 × 1350 | 16:9 | P2 strong | Woolshed board during shearing, fleece on the classing table. |
| 66 | `events/wageclaim.webp` | 2400 × 1350 | 16:9 | P2 strong | Machinery shed, Tom leaning on a ute, evening. |
| 67 | `seasons/autumn-drought.webp` | 2400 × 900 | 8:3 | P2 strong | Autumn in drought: same view, bare ground, dust, a low dam. |
| 68 | `seasons/spring-drought.webp` | 2400 × 900 | 8:3 | P2 strong | Spring in drought: same view, bare ground, dust, a low dam. |
| 69 | `seasons/summer-drought.webp` | 2400 × 900 | 8:3 | P2 strong | Summer in drought: same view, bare ground, dust, a low dam. |
| 70 | `seasons/winter-drought.webp` | 2400 × 900 | 8:3 | P2 strong | Winter in drought: same view, bare ground, dust, a low dam. |
| 71 | `audio/cockatoos.ogg` | audio |  | P2 strong | Sulphur-crested cockatoos, distant, one-shots |
| 72 | `audio/diesel-idle.ogg` | audio |  | P2 strong | Diesel engine idle, loop |
| 73 | `audio/gate.ogg` | audio |  | P2 strong | Steel farm gate opening and latching, one-shots |
| 74 | `audio/kookaburra.ogg` | audio |  | P2 strong | Kookaburra at dawn, one-shot |
| 75 | `audio/machinery-distant.ogg` | audio |  | P2 strong | Tractor or header far off, loop |
| 76 | `audio/night-crickets.ogg` | audio |  | P2 strong | Summer night insects and frogs, loop |
| 77 | `audio/radio-static.ogg` | audio |  | P2 strong | AM radio tuning and static, short |
| 78 | `audio/rain-heavy.ogg` | audio |  | P2 strong | Heavy rain and gusts, loop |
| 79 | `audio/sheep-distant.ogg` | audio |  | P2 strong | Merino flock, distant, loop |
| 80 | `audio/thunder.ogg` | audio |  | P2 strong | Distant thunder rolls, 3 to 5 one-shots |
| 81 | `audio/windmill.ogg` | audio |  | P2 strong | Windmill creak and pump rod, loop |
| 82 | `audio/music/empty-country.mp3` | music |  | P2 strong | Empty Country: desolate outback drone, slide guitar, low didgeridoo texture. |
| 83 | `audio/music/first-rain.mp3` | music |  | P2 strong | First Rain: one-shot release when a drought breaks. |
| 84 | `audio/music/long-paddock.mp3` | music |  | P2 strong | Long Paddock: dobro slide and baritone guitar, the edge between farm and outback. |
| 85 | `audio/music/seasons.mp3` | music |  | P2 strong | Paddock Seasons: gentle pastoral loop for green, settled years. |
| 86 | `audio/music/title.mp3` | music |  | P2 strong | Title theme: fingerpicked guitar, cello, sparse piano. Opens the first season. |
| 87 | `branding/almanac-cover.webp` | 1600 × 2200 | 8:11 | P3 nice to have | Cover of The Farmer's Almanac: cloth-bound book, embossed wheat sheaf. |
| 88 | `branding/ending-receivership.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Clearing sale: machinery in rows, a crowd, an auctioneer. |
| 89 | `branding/ending-sold.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Corporate signboard at the farm gate after a sale. |
| 90 | `branding/title-portrait-wet.webp` | 1440 × 2560 | 9:16 | P3 nice to have | Wet twin of title-portrait: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| 91 | `characters/expressions/col-approving.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Col Fraser, approving expression. Same framing, wardrobe and light as the base portrait. |
| 92 | `characters/expressions/col-grim.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Col Fraser, grim expression. Same framing, wardrobe and light as the base portrait. |
| 93 | `characters/expressions/craig-pleased.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Craig, pleased expression. Same framing, wardrobe and light as the base portrait. |
| 94 | `characters/expressions/craig-serious.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Craig, serious expression. Same framing, wardrobe and light as the base portrait. |
| 95 | `characters/expressions/diane-concerned.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Diane Kowalski, concerned expression. Same framing, wardrobe and light as the base portrait. |
| 96 | `characters/expressions/diane-pleased.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Diane Kowalski, pleased expression. Same framing, wardrobe and light as the base portrait. |
| 97 | `characters/expressions/diane-stern.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Diane Kowalski, stern expression. Same framing, wardrobe and light as the base portrait. |
| 98 | `characters/expressions/fiona-pleased.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Fiona, pleased expression. Same framing, wardrobe and light as the base portrait. |
| 99 | `characters/expressions/fiona-serious.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Fiona, serious expression. Same framing, wardrobe and light as the base portrait. |
| 100 | `characters/expressions/gus-angry.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Gus Pappas, angry expression. Same framing, wardrobe and light as the base portrait. |
| 101 | `characters/expressions/gus-friendly.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Gus Pappas, friendly expression. Same framing, wardrobe and light as the base portrait. |
| 102 | `characters/expressions/gus-worried.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Gus Pappas, worried expression. Same framing, wardrobe and light as the base portrait. |
| 103 | `characters/expressions/hannah-pleased.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Hannah Delaney, pleased expression. Same framing, wardrobe and light as the base portrait. |
| 104 | `characters/expressions/hannah-worried.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Hannah Delaney, worried expression. Same framing, wardrobe and light as the base portrait. |
| 105 | `characters/expressions/kyle-amused.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Kyle Hall, amused expression. Same framing, wardrobe and light as the base portrait. |
| 106 | `characters/expressions/kyle-serious.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Kyle Hall, serious expression. Same framing, wardrobe and light as the base portrait. |
| 107 | `characters/expressions/leanne-concerned.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Leanne Ho, concerned expression. Same framing, wardrobe and light as the base portrait. |
| 108 | `characters/expressions/leanne-pleased.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Leanne Ho, pleased expression. Same framing, wardrobe and light as the base portrait. |
| 109 | `characters/expressions/marg-smiling.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Marg Kelly, smiling expression. Same framing, wardrobe and light as the base portrait. |
| 110 | `characters/expressions/marg-stern.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Marg Kelly, stern expression. Same framing, wardrobe and light as the base portrait. |
| 111 | `characters/expressions/marg-thoughtful.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Marg Kelly, thoughtful expression. Same framing, wardrobe and light as the base portrait. |
| 112 | `characters/expressions/marg-tired.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Marg Kelly, tired expression. Same framing, wardrobe and light as the base portrait. |
| 113 | `characters/expressions/mel-concerned.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Mel, concerned expression. Same framing, wardrobe and light as the base portrait. |
| 114 | `characters/expressions/mel-excited.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Mel, excited expression. Same framing, wardrobe and light as the base portrait. |
| 115 | `characters/expressions/ray-pleased.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Ray, pleased expression. Same framing, wardrobe and light as the base portrait. |
| 116 | `characters/expressions/ray-weary.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Ray, weary expression. Same framing, wardrobe and light as the base portrait. |
| 117 | `characters/expressions/rhonda-laughing.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Rhonda Hall, laughing expression. Same framing, wardrobe and light as the base portrait. |
| 118 | `characters/expressions/rhonda-stern.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Rhonda Hall, stern expression. Same framing, wardrobe and light as the base portrait. |
| 119 | `characters/expressions/shaz-concerned.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Shaz Doherty, concerned expression. Same framing, wardrobe and light as the base portrait. |
| 120 | `characters/expressions/shaz-wry.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Shaz Doherty, wry expression. Same framing, wardrobe and light as the base portrait. |
| 121 | `characters/expressions/sunil-concerned.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Sunil, concerned expression. Same framing, wardrobe and light as the base portrait. |
| 122 | `characters/expressions/sunil-pleased.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Sunil, pleased expression. Same framing, wardrobe and light as the base portrait. |
| 123 | `characters/expressions/tom-hurt.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Tom, hurt expression. Same framing, wardrobe and light as the base portrait. |
| 124 | `characters/expressions/tom-pleased.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Tom, pleased expression. Same framing, wardrobe and light as the base portrait. |
| 125 | `characters/expressions/tom-tired.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Tom, tired expression. Same framing, wardrobe and light as the base portrait. |
| 126 | `characters/expressions/tom-worried.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Tom, worried expression. Same framing, wardrobe and light as the base portrait. |
| 127 | `environments/abandoned-homestead-wet.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Wet twin of abandoned-homestead: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| 128 | `environments/boundary-fence-wet.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Wet twin of boundary-fence: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| 129 | `environments/creek-flat-wet.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Wet twin of creek-flat: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| 130 | `environments/dam-paddock-wet.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Wet twin of dam-paddock: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| 131 | `environments/ridge.webp` | 2400 × 1350 | 16:9 | P3 nice to have | The timbered ridge above the farm, seen across paddocks. |
| 132 | `environments/ridge-wet.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Wet twin of ridge: exactly the same viewpoint, composition and buildings, after good rain. Green flush, soft humid light, full dam. |
| 133 | `environments/wool-store.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Wool store: bales stacked high, a broker sampling. |
| 134 | `events/bankreview.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Same bank office, a review meeting in progress: papers spread, ledger and calculator. |
| 135 | `events/carbon.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Soil core samples laid out on a ute tray in a pasture paddock. |
| 136 | `events/corridor.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Grain terminal and ships at anchor, overcast. |
| 137 | `events/fixrate.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Bank office detail: rate sheet, pen, coffee cup. |
| 138 | `events/fxslump.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Exchange rate board, AUD falling. |
| 139 | `events/incentive.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Farm shop back office: Mel with a sales sheet. |
| 140 | `events/investor.webp` | 2400 × 1350 | 16:9 | P3 nice to have | City office looking down on Sydney Harbour, a farm brochure on the table. |
| 141 | `events/lambdeal.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Lamb carcasses in a chiller, a contract on a clipboard. |
| 142 | `events/oil.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Diesel bowser at the farm, a fuel docket. |
| 143 | `events/outlook.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Bureau of Meteorology style rainfall outlook map printed on paper. Do not copy the real Bureau branding. |
| 144 | `events/pricewar.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Supermarket shelf of 99c plain flour. |
| 145 | `events/recession.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Quiet country main street, closed shopfront. |
| 146 | `events/rival.webp` | 2400 × 1350 | 16:9 | P3 nice to have | A cheap roadside store with plain-bag flour stacked high. |
| 147 | `events/strike.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Export terminal at a standstill, ship queue offshore. |
| 148 | `events/takeover.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Corporate letter on a kitchen table, the farm visible through a screen door. |
| 149 | `events/tariff.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Barley stockpile under tarps at a receival site. |
| 150 | `events/trader.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Grain trader at a laptop in a ute cab, silo bags behind. |
| 151 | `events/writeoff.webp` | 2400 × 1350 | 16:9 | P3 nice to have | Accountant's office: tax return, depreciation schedule, budget papers. |
| 152 | `characters/layers/col-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Col Fraser, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 153 | `characters/layers/col-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Col Fraser, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 154 | `characters/layers/col-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Col Fraser, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 155 | `characters/layers/craig-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Craig, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 156 | `characters/layers/craig-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Craig, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 157 | `characters/layers/craig-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Craig, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 158 | `characters/layers/diane-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Diane Kowalski, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 159 | `characters/layers/diane-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Diane Kowalski, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 160 | `characters/layers/diane-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Diane Kowalski, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 161 | `characters/layers/fiona-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Fiona, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 162 | `characters/layers/fiona-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Fiona, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 163 | `characters/layers/fiona-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Fiona, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 164 | `characters/layers/gus-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Gus Pappas, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 165 | `characters/layers/gus-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Gus Pappas, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 166 | `characters/layers/gus-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Gus Pappas, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 167 | `characters/layers/hannah-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Hannah Delaney, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 168 | `characters/layers/hannah-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Hannah Delaney, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 169 | `characters/layers/hannah-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Hannah Delaney, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 170 | `characters/layers/kyle-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Kyle Hall, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 171 | `characters/layers/kyle-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Kyle Hall, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 172 | `characters/layers/kyle-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Kyle Hall, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 173 | `characters/layers/leanne-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Leanne Ho, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 174 | `characters/layers/leanne-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Leanne Ho, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 175 | `characters/layers/leanne-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Leanne Ho, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 176 | `characters/layers/marg-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Marg Kelly, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 177 | `characters/layers/marg-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Marg Kelly, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 178 | `characters/layers/marg-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Marg Kelly, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 179 | `characters/layers/mel-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Mel, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 180 | `characters/layers/mel-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Mel, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 181 | `characters/layers/mel-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Mel, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 182 | `characters/layers/priya-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Priya, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 183 | `characters/layers/priya-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Priya, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 184 | `characters/layers/priya-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Priya, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 185 | `characters/layers/ray-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Ray, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 186 | `characters/layers/ray-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Ray, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 187 | `characters/layers/ray-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Ray, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 188 | `characters/layers/rhonda-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Rhonda Hall, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 189 | `characters/layers/rhonda-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Rhonda Hall, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 190 | `characters/layers/rhonda-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Rhonda Hall, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 191 | `characters/layers/shaz-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Shaz Doherty, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 192 | `characters/layers/shaz-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Shaz Doherty, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 193 | `characters/layers/shaz-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Shaz Doherty, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 194 | `characters/layers/sunil-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Sunil, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 195 | `characters/layers/sunil-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Sunil, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 196 | `characters/layers/sunil-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Sunil, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 197 | `characters/layers/tom-blink.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Tom, the base portrait pixel-for-pixel except eyes closed, as in a natural blink. |
| 198 | `characters/layers/tom-mouth-half.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Tom, the base portrait pixel-for-pixel except lips slightly parted, mid-word. |
| 199 | `characters/layers/tom-mouth-open.webp` | 1200 × 1600 | 3:4 | P3 nice to have | Tom, the base portrait pixel-for-pixel except mouth open on an open vowel, not a shout. |
| 200 | `seasons/autumn-wet.webp` | 2400 × 900 | 8:3 | P3 nice to have | Autumn after big rain: puddles in the track, full dam, heavy cloud. |
| 201 | `seasons/spring-wet.webp` | 2400 × 900 | 8:3 | P3 nice to have | Spring after big rain: puddles in the track, full dam, heavy cloud. |
| 202 | `seasons/summer-wet.webp` | 2400 × 900 | 8:3 | P3 nice to have | Summer after big rain: puddles in the track, full dam, heavy cloud. |
| 203 | `seasons/winter-wet.webp` | 2400 × 900 | 8:3 | P3 nice to have | Winter after big rain: puddles in the track, full dam, heavy cloud. |
| 204 | `textures/ledger.webp` | 1024 × 1024 | 1:1 | P3 nice to have | Ledger paper with ruled columns, tileable. Low contrast so text stays readable. |
| 205 | `textures/manila.webp` | 1024 × 1024 | 1:1 | P3 nice to have | Manila folder card, tileable. Low contrast so text stays readable. |
| 206 | `textures/newsprint.webp` | 1024 × 1024 | 1:1 | P3 nice to have | Newsprint, tileable. Low contrast so text stays readable. |
| 207 | `textures/paper.webp` | 1024 × 1024 | 1:1 | P3 nice to have | Aged parchment, tileable. Low contrast so text stays readable. |
| 208 | `textures/survey.webp` | 1024 × 1024 | 1:1 | P3 nice to have | Survey map paper with faint grid, tileable. Low contrast so text stays readable. |
