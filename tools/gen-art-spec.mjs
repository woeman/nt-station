// Writes ART_ASSET_SPEC.md from the artwork manifest in js/assets.js, so the spec and the game never disagree.
//   node tools/gen-art-spec.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
globalThis.innerWidth = 1440; globalThis.innerHeight = 900;
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { MANIFEST, CHARACTERS } = await import(path.join(root, 'js/assets.js'));
const { CAST } = await import(path.join(root, 'js/narrative.js'));
const E = Object.values(MANIFEST);
const pr = p => ({ 1: 'P1 essential', 2: 'P2 strong', 3: 'P3 nice to have' })[p];
const table = (rows, img = true) => `| Key | File (assets/…) | ${img ? 'Size, aspect' : 'Format'} | Priority | Shows in | Brief |\n|---|---|---|---|---|---|\n` + rows.map(e => `| \`${e.key}\` | \`${e.file}.${e.stream ? 'mp3' : e.audio ? 'ogg' : 'webp'}\` | ${img ? `${e.w} × ${e.h}, ${e.ratio}` : (e.stream ? 'MP3 (OGG accepted), 44.1 kHz' : 'OGG Vorbis (MP3 accepted), 44.1 kHz')} | ${pr(e.pr)} | ${e.where} | ${e.use.replace(/\|/g, '/')} |`).join('\n');
const group = pre => E.filter(e => e.key.startsWith(pre)).sort((a, b) => a.pr - b.pr || a.key.localeCompare(b.key));
const people = Object.entries(CHARACTERS).map(([id, c]) => `- **${c.name}**, ${c.role.toLowerCase()} (\`${id}\`). ${CAST[id]?.blurb || ''} Expressions: ${c.exprs.join(', ')}.`).join('\n');
const count = p => E.filter(e => e.pr === p).length;

const md = `# Kurrajong Downs: art asset specification

This is the list of artwork and sound the game is ready to receive. Every item below is already wired in: drop a file with the right name into the right folder and it appears in the game, with nothing else to change. Until then the game uses a stand-in (the live 3D farm, a drawn plate, a monogram, or synthesised sound), so nothing ever shows as broken.

This file is generated from the manifest in \`js/assets.js\` by \`node tools/gen-art-spec.mjs\`. Edit the manifest, not this file.

${E.length} items: ${count(1)} essential, ${count(2)} strong, ${count(3)} nice to have.

## How to deliver

1. Export each image as **WebP** (quality 80 to 85) at the size listed. PNG and JPEG also work; WebP is far smaller, which matters when art is embedded in the single-file game.
2. Name each file exactly as listed below: lower case, hyphens, no spaces (\`characters/marg.webp\`, not \`Marg Kelly.png\`). Expressions go in \`characters/expressions/\` as \`<character>-<expression>.webp\`.
3. Optionally add a half-size copy with \`-sm\` before the extension (for example \`characters/diane-sm.webp\`). Phones load it instead.
4. Put the files in the game's \`assets/\` folder and run \`node tools/scan-assets.mjs\`. It lists what is installed and **warns about any file whose name the game will not recognise**, with a suggestion for the right name.
5. To put the art inside the single-file game, run \`node tools/embed-art.mjs "Kurrajong Downs.html"\` (no install needed), or rebuild it with \`npm install\` then \`node tools/build-standalone.mjs\`.

### Where the game looks for art

- **Embedded in the page.** The single-file game carries its art inside itself, so it works anywhere: from disk, a USB stick, an email attachment or a hosted page.
- **Beside the page (optional).** A single file built with \`--loose\` also picks up files from an \`assets/\` folder next to it, so you can try new art without re-embedding. It is off by default so the exported file never goes looking for files that are not there.
- **In the development build** (\`index.html\` served from a local web server), files in \`assets/\` are found whether or not the scan has been run. Running it just makes loading quicker and the console quieter.

### Fallbacks

Nothing breaks while art is missing. A character's expression (for example \`diane-stern\`) falls back to that character's neutral portrait, then to a monogram frame with their initials. Scenes fall back from event art to an environment, to the season band, to the live 3D farm.

**Size budget for the single file:** keep the whole set under about 15 MB so it can still be published as a web page. At the listed sizes and WebP quality 80, a portrait is roughly 150 to 300 KB and a 16:9 scene 300 to 600 KB.

## Art direction for every image

**Australian pastoral realism in the edge country.** Kurrajong Downs sits where farming country gives way to the outback, far inland in New South Wales. The creek side is farmland: river red gums, creek flats, improved pasture, a couple of crop paddocks, the homestead and sheds. The north runs out into saltbush and bluebush plains, red sandhills, scattered mulga and a huge sky, with abandoned places: an empty neighbour's homestead, a stopped windmill, silvered yards. Think of a painted film still or a good regional photographer, not a mobile game.

- **Two faces of the same country.** The weather swings the place between farmland and outback, and the game follows it. Wet years: soft humid light, low contrast, green pasture spreading even into the saltbush, mist, a full dam. Dry years: a hard blue or bleached white sky, red ground showing through, heat shimmer, long hard shadows, dust. Images marked *wet twin* below are the same view as their partner, with an identical camera, horizon and buildings, so the game can cross-fade between them.
- **Palette.** Built from red earth \`#A65B3D\`, dry wheat \`#C5A66B\`, eucalypt green \`#66785D\`, galvanised iron \`#777E7D\`, storm blue \`#414E60\`, charcoal \`#292D26\` and aged parchment \`#E5D7BA\`. Restrained saturation. No primaries, no neon.
- **Light.** Natural and motivated: low gold sun, hard summer midday, grey winter morning, storm light. Gentle film grain is welcome. No lens flares, no heavy bloom, no vignettes.
- **Places.** Corrugated iron sheds, a weatherboard homestead with a bullnose verandah, galvanised tanks, a windmill, timber posts and wire, steel stockyards, concrete and steel silos, utes, earth dams, a drum mailbox, river red gums, grey box, kurrajongs and mulga, saltbush, red dirt roads, long flat horizons. The fire has been through recently: blackened trunks with green shoots, new posts beside charred ones.
- **People.** Working country people in work clothes (moleskins, drill shirts, wide-brimmed hats without branding, vests, boots). Real faces and real ages, weathered by sun. Varied backgrounds, as in any inland town. Dignified, never comic.
- **Avoid.** Cartoon outlines, chibi or mobile-game style, the red centre or famous landmarks, kangaroos on every surface, flag waving, real logos, real company or agency branding, recognisable real people, Aboriginal art styles or symbols used as decoration, and text in the image (the game sets all type itself).
- **Real organisations.** Where the game mentions a body like the Bureau of Meteorology or the Rural Fire Service, show the situation (a weather map on paper, a brigade tanker in generic livery), never their logos, uniforms with insignia or letterheads.

## Characters

Portraits are three-quarter or head-and-shoulders, 3:4, eyes about 30% down from the top, background a real setting that suits the person (softly out of focus). Keep framing, light direction and wardrobe the same across a character's expressions so they swap cleanly. The game crops from the top centre, so keep the head clear of the edges.

${people}

${table(group('character:'))}

## Event scenes

Full-screen backdrops behind the decision dossier. The right-hand 45% is covered by the document on wide screens, so put the subject left of centre and keep the right side calm. 16:9.

${table(group('event:'))}

## Environments

Fallback backdrops when an event has no scene of its own (for example any conversation in the bank office). 16:9, same composition rule as event scenes.

${table(group('env:'))}

## Seasons

Wide bands across the top of the month report. 8:3, horizon in the lower third, no strong subject on the far left or right. Each season has a drought and a wet variant; the game picks one from the simulation's state.

${table(group('season:'))}

## Branding

The title painting is the single most important image. Leave the lower-left third quiet: the title type sits there.

${table(group('branding:'))}

## Paper textures

Tileable, seamless, very low contrast (the text on top must stay readable at small sizes). Warm, not grey.

${table(group('texture:'))}

## Sound

Recorded or licensed loops replace the synthesised stand-ins layer by layer. Loops must be seamless, at least 60 seconds where noted, recorded in inland NSW or similar country if possible, with no voices, music, traffic or aircraft. **Only use recordings you have the right to use** (your own, commissioned, or licensed for games, such as CC0); credit them in \`assets/audio/CREDITS.txt\`. Keep levels quiet: about −23 LUFS integrated for ambience loops.

${table(group('audio:'), false)}

## Music

Scored cues, instrumental only, in two families that follow the land: **wet** (green, settled years) and **dry** (outback, drought). \`js/music.js\` picks a cue from the family that matches the season's dryness, leaves long silences between cues, and cross-fades when the land swings the other way. The **sting** plays once when a drought breaks. MP3 is preferred because every browser plays it. Master to about −23 LUFS integrated; the Music slider sits under the ambience. Credit each cue in \`assets/audio/CREDITS.txt\`.

${table(group('music:'), false)}

## Icons

The interface uses a hand-drawn line icon set built into the code (stroke 1.4 px on a 24 px grid). Replacement icons are optional. If supplied, deliver SVG with a single stroke colour of \`currentColor\`, 24 × 24, to \`assets/icons/\` named after the record: paddocks, flock, weather, markets, finance, insurance, ledger, people, business, homestead, news, almanac.

## Three-dimensional models (for a later pass)

The farm is built from code-generated geometry. If 3D artwork is commissioned later, see REMAINING_VISUALS.md for the list (homestead, sheds, silos, machinery, Merinos) and the format (glTF 2.0, under 20k triangles each, metres, Y up, PBR materials, no embedded lights).
`;
const order = [...E].sort((a, b) => a.pr - b.pr || !!a.audio - !!b.audio || a.key.localeCompare(b.key));
const full = md + `
## Complete manifest, in priority order

Every file the game will look for, one line each, for checking off a delivery. The order is the suggested order of work.

| # | File (assets/…) | Size | Aspect | Priority | Description |
|---|---|---|---|---|---|
${order.map((e, i) => `| ${i + 1} | \`${e.file}.${e.stream ? 'mp3' : e.audio ? 'ogg' : 'webp'}\` | ${e.audio ? (e.stream ? 'music' : 'audio') : `${e.w} × ${e.h}`} | ${e.audio ? '' : e.ratio} | ${pr(e.pr)} | ${e.use.replace(/\|/g, '/')} |`).join('\n')}
`;
fs.writeFileSync(path.join(root, 'ART_ASSET_SPEC.md'), full);
console.log(`ART_ASSET_SPEC.md written: ${E.length} items.`);
