# Changelog


## Linked to OzBot (add-on)

- New folder `js/linked/`: the farm can run as part of the OzBot multi-simulator. The standalone game never loads it and plays exactly as before (the regression books are unchanged).
- `adapter.js`: a linked farm takes the cash rate, inflation, the dollar, wages, confidence, world prices, the season and shocks from the hub each month, in place of its own built-in national economy, and hands back a monthly business report. It has no last month.
- `autopilot.js`: a manager who runs the farm when nobody is playing it.
- `bridge.js`: when the hub opens the game page with `?linked=1`, the page skips the title, plays the farm the hub hands over and asks the hub before each month.
- `js/sim.js` gained two hooks with no change in behaviour (`monthRain`, and the end of the game read through `gameMonths`). `js/main.js` and `js/ui.js` gained a few linked-mode lines.
- `npm run build:linked` writes the rules as one module for the hub. `npm test` also runs `tests/linked-test.mjs`. `package-lock.json` is now committed, so `npm ci` works.

## A full playthrough of both story years (29 November 2026)

Played "Come Home" through both years in a browser, six ways (stay and take everything on; one more year, contract work, then sell; one more year then take the Sydney job; one more year then tell Hannah you are staying; sell to the neighbours; sell to the Melbourne fund), calling in on everyone in the District record every month, plus 300 random runs of the script. Fixed what jarred:

- **Openers:** a scene that sets itself ("Tom asks to see you after work...") no longer gets the person's stock opener first ("Tom nods. For Tom, that is a speech."). Gran no longer "drops by" her own kitchen.
- **The December fires:** when the wind turns a fire before it reaches a blocked or patched trail, nobody says the trail held: Col's face, his memory, the District record, Gran's note and the Christmas speech all tell it as luck. "Held again" only when it held before. The burn scene no longer says "with the trail open" when it is blocked.
- **Hannah and the neighbours:** selling to Gus and Hannah together now always keeps the Delaneys (it was possible for Hannah to buy the creek country and move to Dubbo in the same ending). Telling her you are staying counts on the staying path as well as the undecided one.
- **The crossing vote:** the share and the head count follow how many hands actually go up (five or six), instead of always "five properties" with three names.
- **Calling in:** Shaz has something to say after the Royal shuts (she said nothing at all). Tom only mentions Nick if Nick works with him; Gus's "Nick wants to go to Sydney" moves on after the Nick scene; Rhonda stops saying "the meeting's coming up" after the meeting; Hannah talks about Dubbo once she has decided to go; Gran's tea between the first summer and March follows what you decided.
- **Endings:** the leaving ending's last card says Craig lists the place in March (the scene before says it sells in April). "Your name comes up at the Royal" becomes the store when the Royal is shut. The Royal is "shut for months", not always "since winter". Gran has been mayor seven years by the second Christmas. Her last-card line no longer announces the stepping-down the ending has just shown.
- **Leaving at Christmas:** Gran no longer says "nobody's leaving" at the hall when you are. "Stands down as mayor, as she said she would" no longer refers to a line she says later.
- **The Carrow block:** buying or leasing it in story mode no longer says "Kelly's Block" (result text, loan name, lease heading, milestone).
- `tests/story-smoke.mjs` now also fails on a District visit with nothing to say, and on Hannah both buying and leaving. Classic mode's books are unchanged (`node tests/sim-regression.mjs` passes, with and without `--story`).

## A richer farm soundscape (29 November 2026)

- **Placed on the farm:** the windmill's pump rod squeals, knocks and gushes into the tank in time with the wheel; mobs bleat from the paddocks they're in (more at dawn and dusk, lambs in spring, more again in a drought, a ragged chorus when the dogs work them); gates chain, groan and clang (when a tractor goes into a paddock, when a mob is moved, and now and then about the yard); the farm ute's door, starter, idle and drive out along the track; a tractor at work during the month; field crickets that chirp faster on a warm night and fall silent in winter; the iron roof drumming in the rain, gutters running, and drips off the eaves after it stops; thunder that ducks the music when it's close.
- **The brigade:** when the fire event comes, the town siren wails from Yarran and a tanker goes up the road with its siren and diesel, Doppler and all.
- **Distance and mix:** every placed sound is heard from where the camera looks (or where you stand on a walk), panned and dulled with distance. Still night air and first light carry sound further; a blow swallows it. Birds go quiet in the midday heat, the sheep camp, and the night belongs to the insects.
- **Music transitions:** cues now crossfade. When the land swings dry or green mid-cue, the old cue gives way to one from the other family over about ten seconds; First Rain crossfades in when a drought breaks; every cue fades over its last six seconds instead of stopping dead; big sounds duck the score.
- Sound and Music sliders respected: land sounds on Ambience, the gate, ute, tractor and siren on Effects, music on Music. The new sounds have captions too (the mob, the ute, the brigade siren). New `js/audio-land.js` and `tools/sound-preview.html` (buttons to hear each sound). No game rules change; `npm test` passes.
## How to play, and accessibility (29 November 2026)

- **Gran's notes (How to play):** eight short pages in Gran's voice: the goal, how a month goes, paddocks, sheep, money, the district, the seasons and getting around (with every key). Opens from a new **How to Play** button on the title screen, from the menu, and with **H** in the game. Story mode gets Gran's version, classic mode gets Marg's (same farm, five-year goal and the rating). It replaces the old single help card.
- **Text size:** Settings > Reading now runs Small, Standard, Large, Larger and Largest (up to 140%). The old Interface size setting never actually changed anything (a `font` shorthand in the stylesheet reset the page's base size); that's fixed, and Standard looks exactly as before.
- **Colour-blind safe:** every paddock state has its own shape as well as its colour (wheat a circle, barley a triangle, canola a diamond, sorghum a square, hollow while it's being sown, grass for pasture, stalks for stubble, a ring for fallow, a dashed box for the neighbour's). The shapes are on the floating labels, the paddock register and the survey map, with a key under the map. A new **Colours: Colour-blind safe** setting swaps the paddock colours for Okabe and Ito's palette, and money and warnings from green and red to blue and orange.
- **Keyboard:** focus stays inside an open card or sheet and goes back where it was when it closes. Opening a record from the keyboard puts focus in it, and Esc returns to its button. Arrow keys move along the dock. With nothing focused, the arrow keys turn and tilt the farm and + and − zoom. P opens Paddocks, S Sheep, H the notes and M the menu. Space on a button you reached with Tab now presses that button instead of finishing the month (Space still finishes the month after a mouse click, as before).
- **Sound captions (new setting, off by default):** thunder, rain starting and easing, kookaburras, cockatoos, galahs, crows, the owl, working dogs, a car pulling up, a vehicle on the road, the gate, the kitchen wireless, the tractor, sheep and fire, written low on screen with which side they came from. They show with the sound on, even at zero volume.
- **Reduce motion now covers everything that moves the camera:** camera flights cut instead of flying (including observation mode and event shots), the glide to a paddock is instant, observation mode's slow drift stops, the camera no longer coasts after a drag, and first-person walks jump from stop to stop with no head bob. Lightning, the living title, portrait animation and transitions were already covered.
- New `js/howto.js`, `js/a11y.js` and `js/captions.js`. Presentation and input only: `npm test` passes and the books are unchanged.

## Verandah farewell ending painting (29 November 2026)

- New `assets/endings/verandah-farewell.webp`: the homestead verandah at last light, two chairs, one mug on the rail, a packed ute at the gate. It is the backdrop for the "what becomes of the place" page of the story ending when you leave, or sell to the fund and go back to Sydney (that page showed the creek crossing or the boundary gate before). Staying keeps the dawn verandah, and selling to the neighbours keeps the boundary gate.
- Ending paintings go in a new `assets/endings/` folder and are named with `env:` like any other backdrop. The other two ending paintings and the bank, saleyards, pub and harvest pictures will follow when they're painted. Art and wiring only; the books are unchanged.

## Plays well on phones and tablets (29 November 2026)

- **Phones held upright:** the top bar is name and date, then the gauges and menu, then the goal strip, with the to-do list folded. Gran's panel sits under the bar and the records sheet fits under her while she's talking, so neither covers the other. The goal strip's label no longer squashes its text (on every screen size: it shared a class name with the to-do rows).
- **Phones on their side:** a new short-screen layout. Gran small at bottom left, records down the right-hand side, conversations with the portrait beside the paper, and the title menu beside the name.
- **Touch:** one finger turns the farm, two pinch and slide. A tap opens a paddock but a pinch or a wobble no longer does. Every control is at least 44 pixels, hover effects don't stick after a tap, chart readings show on a tap, fields don't zoom the page on iPhone, and Gran says tap instead of click.
- **Sound:** wakes on the first tap anywhere in the game (not only the title), comes back after a call or the lock screen, and rests while the game is in the background. On iPhone and iPad the music volume and fades now work (iOS ignores an audio element's volume, so music goes through the game's own mixer there).
- **Graphics:** tablets start a little lighter than a desktop. Phones and tablets keep checking the frame rate and step down (resolution, bloom and shadows, then the post-processing, then lower resolution). They keep the procedural saltbush and boulders, which are planted in the hundreds: on a phone that cuts the triangles drawn each frame from about 5.6 million to 3.2 million. The red gums, roos and emus keep their sculpted models.
- New `js/touch.js`. Presentation and input only; `npm test` passes and the books are unchanged.

## Repainted title pair, seasons and verandah (29 November 2026)

Will's repainted versions of art-direction images 1 to 7 replace the earlier ones (art only, plus the living title's regions):

- **Title panorama and its after-rain twin:** a new composition. The homestead and sheep are on the right under the creek gums, the windmill, silo and woolshed are in the middle, and the abandoned cottage is on the left, with the sunset low on the left. The twin is pixel-aligned with the dry painting. `js/title-scene.js` has the gums, windmill, creek shimmer, horizon and sun placed for the new layout. The foreground rocks, the gate and the fence posts are kept still, and phones frame the homestead.
- **Seasons:** four distinct scenes, where before there was one scene repainted. Summer has sheep at the trough by the windmill. Autumn has a seeder with dust and a willy-willy. Winter has a frosted fence line with mist on the creek. Spring has lambs and canola.
- **Verandah:** repainted at last light, with the two chairs, one mug on the rail and a tank stand.

## Save slots and autosave (29 November 2026)

- **Three save slots.** Keep up to three farms at once, story or classic in any mix (`js/saves.js`). A new farm goes into the first empty slot; when all three are full, the game asks which farm makes way and names it on the button.
- **Load a Farm** on the title opens the load screen: each slot shows the farm, the month and the year, with Play, Earlier months and Delete (which asks again in place). Continue Your Farm still picks up the farm played last.
- **Monthly autosave.** The start of every month is kept for each farm, the last three of them, so a bad month or a crash mid-month can be undone from Earlier months. Going back first keeps the farm as it stood, so that can be undone too.
- **Never lose a farm without warning.** The farm is written straight away when the tab is closed or hidden. A save that can't be read is no longer deleted: the game offers its newest earlier month instead. If the browser's storage is full, older autosaves make room so the farm itself still saves, and if saving fails anyway the game says so.
- **Reset is per farm.** In the game menu, Delete this farm removes only that farm and its earlier months. Reset Progress on the title still clears every farm, with settings kept unless the box is ticked.
- **Old saves carry over.** The single save (`kurrajong-save-v1`) moves into slot 1 on first load, and the old key is removed only once slot 1 reads back identically.
- `npm test` now also runs `tests/saves-test.mjs` (migration, slots, the autosave history, deleting, damaged saves and full storage). The books are unchanged.

## Gran's tired and stern portraits (29 November 2026)

- `characters/expressions/marg-tired.webp` and `marg-stern.webp` from Will's ChatGPT batch, in the slots the harder scenes already ask for (succession papers, the Sydney job, the folder at the second summer, signing the listing, packing the house, the year-end card).
- `js/faces.js` regenerated with `tools/face-landmarks.py`, so both new looks blink and talk, and so do the eight portraits added since the last run (Craig, Diane, Fiona, Leanne, Mel, Priya, Ray, Sunil).

## Proper endings for the story (29 November 2026)

- **A closing scene before the last year-end card** (`C.ending` in `js/story-script.js`), four pages long:
  1. **Christmas at the hall.** Who turns up, and how, depends on the district: the Delaneys staying or saying goodbye, the Royal's glasses either way, Mel's bread if the store is open, the Bluebush crew thanked by name if you asked them in, Gus with the shiraz or by the door, and the December fire.
  2. **What becomes of the place.** If you stayed: the new year on the verandah, your name on the papers, Gran standing down and Rhonda putting you forward, and whether Tom stays. If you left at the second summer: the drive out past the crossing, and a family from Orange. If you sold to the neighbours: Gus's ewes on Top Hill and Hannah's fences on the creek flats. If you sold to the fund: carbon rows on the hill and the last trucks for the sheep.
  3. **Years later.** The district pulls through, holds on or thins out, depending on how many shared things held: the trail, the crossing, the Royal, the store, the bank, the Delaneys and the brigade (`districtFate`).
  4. **A last word from Gran**, on the verandah or on the phone to Sydney.
- Conversations can now change the painting behind them, the place and the title partway through (`env`, `place` and `title` on a node).
- `npm test` passes. The smoke test now checks that every ending (stay, leaving, sold to the neighbours, sold to the fund) is reached with each district outcome (pulling through, holding on, thinning out). The books are unchanged and classic mode is untouched.

## Mel's portrait: the whole cast has faces (29 November 2026)

- New portrait of Mel, the farm shop manager (portrait 9 in `docs/PORTRAIT_PROMPT.md`): hair tied up in a scarf, flour on her arms and linen apron, the shop's timber shelves and stone mill behind her.
- All sixteen people now have a commissioned portrait. The painted stand-ins in `js/portraits.js` stay in the code for anyone added to the cast later.

## A hand-drawn map of the farm in the Paddocks record (29 November 2026)

The Paddocks record now opens on a surveyor's plan of the farm instead of a plain list. It is drawn in code (`js/farm-map.js`, an SVG built from the same geography as the 3D farm in `js/gfx/layout.js`), so it needs no art files. Presentation only: the simulation is unchanged.

- **What is on it:** every paddock with its fence line in pen, Kurrajong Creek with red gums along it, the homestead, sheds and silos, the dam, the windmill and bore, the farm tracks, the road to Yarran, the boundary track (the ridge fire trail in story mode) and the saltbush country past the northern boundary. A compass and a title cartouche finish it. The lines wobble a little, the same way every time, so it reads as hand-drawn.
- **It is live:** each paddock is hatched by what is in it (drill rows in the crop's colour that deepen as it grows, tufts for pasture, straw for stubble, dots for fallow, grey for the neighbour's block) and carries its name, hectares, status and a soil-health bar. The dam fills and drains with the dam level, and the creek narrows in a dry spell. In story mode the burnt hill paddocks are charred, the fire trail shows where it is blocked, and the Carrow Road crossing is marked damaged until it is repaired.
- **Click a paddock** (or Tab to it and press Enter) to open it, as before. The old list is still there under **Register of paddocks**.

## Portraits 10 to 16 (29 November 2026)

- New portraits from ChatGPT, painted to their briefs in `docs/PORTRAIT_PROMPT.md`: Diane Kowalski (bank manager), Sunil (accountant), Leanne Ho (insurance broker), Fiona (wool broker), Craig (stock and station agent), Ray (contractor) and Priya (agronomist). Neutral portraits only; expressions fall back to the base portrait.
- Mel (portrait 9) is the only person still on a painted stand-in.

## A burnt fire trail, Gran's harder looks, and a second year that follows your choice (29 November 2026)

- **The fire trail looks burnt.** In story mode the country along the northern boundary now shows the January fire: black and ash-grey ground with orange scorched earth, trees with their crowns burnt off and their bark blackened, grass, saltbush and shrubs burnt to stubs, standing dead trunks, ash beds where logs burnt out, black stumps, and the boundary fence's wire slack and sagging between the charcoal posts. The scar reaches past the Pappas shed to the north and only a little way south of the trail, with ragged edges and a few unburnt islands (`scarAt` in `js/gfx/layout.js`; `js/gfx/firescar.js`).
- **And it grows back.** Month by month the black fades, green shoots come through the ash with the autumn break, the burnt gums put out tufts of epicormic leaf, and the tussocks return (a little browner in summer). If the December fire crosses the trail, it all burns again. Classic mode shows none of it.
- **Gran's tired and stern expressions are wired in.** Conversations can now change a face part-way through (`expr` on a node), so Gran looks stern when you tell her there's no hurry over the succession papers, take the Sydney job, or leave both the trail and the crossing at the district meeting, and tired when she signs the listing or packs the house. Until the new portraits arrive she falls back to her neutral picture. The ChatGPT prompt for the two portraits is in the project files (`kurrajong-portraits/MARG_TIRED_STERN_PROMPT.md`).
- **The second year follows the next-summer choice.**
  - *Stay:* as before (Gran's committee, the Carrow place, Tom's share, the bank, the store, Hannah, the burn, Nick), plus a new October scene, **Sunil's papers**: Gran signs the place over to you in a family company, and you can write Tom's share in (keeping the promise from "What Pat said").
  - *One more year:* the question stays open. Tom says he can't plan around a maybe. **Sydney rings** in June: turn the job down for good, take contract work two days a week (about $2,400 a month, and the brigade feels it), or take the job from February. Hannah asks you straight, and you can answer her before you answer Gran. At the second summer **the folder comes out again** (Gran stern this time) unless you've already decided.
  - *Sell:* no longer ends the story at the first year-end. The second year is **the last year**: Craig's listing (offer it to the neighbours first, or the open market), **what happens to Tom** (write him into the sale, a bonus and a reference, or "talk to the new owners"), **the offers** in August (Gus and Hannah together, if they trust you, or Meridian, a Melbourne fund), and **packing the house** with Gran. Who buys changes whether the Delaneys stay.
  - The year-end card, Gran's lines, her chats, her kitchen notes and the District record follow the path. Old saves keep what happened; a save that sold at next summer picks the story up again for the last year.
- Also fixed: a player who asked for one more year got the first year's line from Gran on the two-years card.
- Classic mode's rules and the simulation are untouched: `npm test` passes (identical books for all seeds; all 116 story scenes reachable; every second-year path reached).

## Portraits that blink, breathe and talk (29 November 2026)

- **People in conversations now look alive.** The big portrait in a conversation, and Gran's face on her coach card, blink every few seconds (now and then twice), breathe with a very slight rise and sway, and part their lips in a speaking rhythm while their own lines are on the page. A line takes about as long to "say" as to read.
- It is all faked from the single painted portrait (`js/portrait-life.js`): the skin above each lid is drawn down over the eye, and the lower lip and chin slide a fraction with a soft dark gap between the lips. `tools/face-landmarks.py` finds the eyes and mouth in every portrait with MediaPipe and writes `js/faces.js`. Run it again after adding or replacing a portrait; a portrait it doesn't know just breathes.
- **Real layers win.** When `characters/layers/<id>-blink`, `-mouth-half` and `-mouth-open` exist (the layer files in `docs/PORTRAIT_PROMPT.md`, now slots `layer:<id>:<name>` in `js/assets.js`), they are used for the neutral portrait instead of the fake.
- Reduce motion turns it all off. Presentation only.

## Edge-country paintings: images 02 to 15 (29 November 2026)

Ten new ChatGPT paintings from `docs/ART_DIRECTION_PROMPT.md` are in the game (art and wiring only; the story text and the simulation are unchanged).

- **After-rain title (image 02):** `branding/title-panorama-wet.webp`, pixel-aligned with the dry title panorama. The living title fades into it when the saved farm is having a wet run. The old rain-shaft effect is gone (this painting has a clearing storm, not falling rain), the dam ripple covers the full wet dam, and the sunset glow is softer in the wet.
- **Conversation places:** `environments/verandah.webp` (Gran), `woolshed.webp` (Fiona), `boundary-fence.webp` (Gus).
- **Story moments:** `events/fire.webp`, `drought.webp`, `drought-breaks.webp`, `flood.webp`. They fill the existing event backdrops and the drought and first-rain moments.
- **Fire trail and abandoned homestead:** `environments/fire-trail.webp` sits behind Col's and Kyle's scenes and the summer fire card. `environments/abandoned-homestead.webp` is now the backdrop of the year-two "Carrow place" conversation (`env: 'abandoned-homestead'` on `C.carrow`).

## A living title screen, title music and an easy reset (29 November 2026)

- **The title painting is alive.** The ChatGPT title panorama now moves: clouds drift and billow, the gum canopies sway, gusts run through the grass and saltbush, the windmill turns, cloud shadows slide over the paddocks, the low sun brightens and dims as cloud crosses it, and the dam shimmers. A loose flock of birds crosses now and then, a hawk circles over the gums, and dust motes drift in the low light. It is the real painting, warped gently by a small shader (`js/title-scene.js`), not new art.
- **A new title painting.** Will's new title panorama (image 01) replaces the old one: the homestead, windmill, silo and yards in open red country, an abandoned cottage on the left, creek gums on the right. The old after-rain twin was framed for the old painting, so it is out until the matching wet twin (image 02) arrives; until then the title stays dry. The menu now has a soft dark scrim behind it, so it reads over the brighter painting (the old title gradient had been sitting under the picture).
- **The title follows your farm's mood.** With a saved farm, the title shows its country: dusty in a drought; once the wet twin is in, the after-rain painting (with rain shafts falling) in a wet run. A new player sees the first autumn.
- **Title music.** The Suno title theme ("Title A", already in the game) now plays on the title screen, comes round again after a short rest, and fades out when a farm begins (the land then gets about a minute before the in-game score). Browsers hold back sound until the first click or key press, so a **Sound on / Tap for sound** button sits in the top corner. The Music slider and the Sound setting apply: Music at zero or Sound off means a silent title.
- **Reset progress.** A **Reset Progress** item on the title (shown when there is a save), and **Reset progress** in the in-game menu, delete the saved farm after a confirm step. Story and classic share the one save slot, so this covers both. A tick box also puts settings, graphics and sound back to their defaults.
- **No silent overwrites.** Starting Come Home or a new enterprise while a farm is saved now asks first, because the new farm takes the save slot.
- On phones the title frames the homestead, windmill and silos. With reduced motion, or without WebGL, the still painting stays as before. While the moving painting is up, the 3D farm behind it stops drawing, so the title costs less than before.
- Classic mode's rules and the simulation are untouched (`npm test` passes).

## Newcomer playtest fixes for story mode (29 November 2026)

Played the first five months of Come Home as a stranger in a real browser, then fixed what got in the way.

- **Title:** Come Home is now the highlighted choice for a first visit, and its line reads "Story mode. Start here" (the old line ran past the menu and said one year; the story is two).
- **Header:** story mode says "your first year home" or "your second year home" instead of classic mode's "60 months to go". Same in the pause menu.
- **Gran's coach card** showed "Neighbour" under her portrait in story mode. It now shows her story role.
- **Records no longer slam shut.** When Gran asked you to open Insurance, District or Sheep, the next step closed the panel straight away, so you never saw it. It now stays open until you close it or finish the month.
- **The overdraft.** Following Gran's April sowing put the farm about $190k into the overdraft with no word from anyone. In May Gran now says why, and that it is normal.
- **Red Gum after the sorghum.** Once Red Gum came off it sat bare and turned up as Due, while Gran said nothing needed doing. In May (and June, the last sowing month) she now points it out: sow it, sow it to pasture, or leave it.
- **Walks can be skipped ahead.** A Skip ahead button (or Space) jumps to the next stop on the fire trail and crossing walks.
- **Month playback** says "Click or tap to skip ahead" after a moment.
- **Scene openers that contradicted the scene** are gone: "Marg drops by" on her own verandah, "Kyle hears you out" before you have arrived, "Hannah rings" just after walking the crossing with her (Hannah then says "most people just ring"), and Gus "talking before the engine stops" in a scene where he never speaks. Conversations can now set their own opener (`open: false` or a line).
- **Small story fixes:** Gus no longer "drives off without waving" when he counts you a friend; his crutching line no longer repeats the "Nick's insufferable" joke from April; backing the crossing repair says it is a promise, not a payment; Gran no longer promises the sorghum "next month" when it can take two.
- Classic mode's rules and the simulation are untouched: `npm test` passes (identical books for all seeds, all 85 story scenes reachable).

## Red gums that hold up close, and saltbush (29 November 2026)

- **River red gums, round two.** The near creek gums are now a gnarled Meshy trunk and limbs (a bare tree, bark-textured, 11,500 triangles, 390 KB) wearing the game's own drooping eucalypt leaf cards, hung at the model's branch tips (`crownTips` in `js/gfx/models.js`, `leafCrown` in `js/gfx/trees.js`). The leaves sway in the wind, cast dappled shadows and follow the season like every other gum, which the solid canopy of the first try could not.
- **Saltbush** is in: a dense rounded Meshy bush, cut from 260,000 triangles to 2,700 with Meshy's remesh, softly shaded and tinted with the dryness dial. It replaces both procedural saltbush shapes out in the edge country.
- Same fallback as before: without the models the procedural shapes stay. The simulation is untouched.
## Gran's promise and the Sydney backstory (29 November 2026)

- **Story mode: Gran's promise is written in.** On the verandah in the first March, Gran puts the agent's listing papers on the rail and makes her offer: "Give it until next summer. If you still want to sell, I'll sign whatever you put in front of me." The player answers in one of three spirits (a real go, the farm first, or "teach me how you hold it together"), and all three accept the year.
- **New scene: Next summer.** After the first December's fire, Gran brings the folder back out. Your old Sydney office has rung to offer the job back, and how many people in the district would miss you depends on how you've treated them. Choose to tear up the papers and stay, ask for one more year, or put the papers in front of her. If you sell, she signs, as she promised, and the story ends with the year-end card. Year two and the finale reflect which way you went.
- **The player's backstory is settled** (Marg's grandchild, partly raised in Sydney after their parents split, ten years in a sensible Sydney job, last home for Pat's funeral four years ago). It shows in Gran's opening, a new choice to tell Gus's son Nick what Sydney is really like, Gran's chat in spring, and six new kitchen notes.
- Docs: `docs/CAST.md`, `docs/VERTICAL_SLICE_PLAN.md` and `docs/STORY_DIRECTION.md` record both picks as decided. Classic mode is unchanged, and the books regression passes for all seeds.

## Small moments on the farm (29 November 2026)

- **New: working dogs.** Tom's two kelpies, Bess and Nugget, lie by the kennel in the yard. Every minute or two they go out to one of the mobs, swing wide round it, bunch it and ease it along, barking now and then, then trot home and flop down again. The sheep bunch and move while they are worked. Both modes. (`js/gfx/moments.js`, plus a few lines in `updateSheep`.)
- **New: something on the road.** Now and then a neighbour's ute comes up the road from the south, with a plume of dust in dry weather and none when it's wet, and you hear its engine as it gets close. While the Carrow Road crossing is open it carries on west over the creek; in story mode, while the crossing is undercut, the neighbour calls in at the house instead, toots and turns back. Once the crossing is fixed, Rhonda's school bus sometimes goes through too.
- **New: the wireless at dusk.** As each month's timelapse runs from evening into night, one item from the evening bulletin appears under the month's name ("On the wireless"), over a faint synthesised announcer's voice through a small speaker: the weather and fire danger, the Bureau's outlook, saleyard and wool prices, the month's news, and (in story mode) Yarran's notices: the crossing, brigade training, the Royal's raffle, Gran's committee. Skipped with reduce motion.
- **New (story mode): Gran's notes on the kitchen table.** After most months a handwritten note from Gran is pinned at the side of the farm until you click it away or finish the next month. It follows what is going on: rain in the gauge, frost, dust, a heatwave, the trail and the crossing, the Royal, the store, the bank, Hannah, Gus, the anniversary of the fire, and the year going round. There is no note in a month when she talks to you herself. The last four are kept in the District tab under "On the kitchen table". Handwriting font: Caveat (Google Fonts, falls back to the system's script font).
- None of this changes the game: no money, standing or random draws. `tests/story-smoke.mjs` now checks that the wireless and the notes leave the saved state untouched, and `node tests/sim-regression.mjs --story` still passes.

## Kyle and Rhonda repainted (29 November 2026)

- New portraits of Kyle Hall and Rhonda Hall that follow their briefs in `docs/PORTRAIT_PROMPT.md`: both Aboriginal Australian, with a family likeness (Kyle is Rhonda's nephew); Kyle in a felt hat with a belt radio on a saltbush fire break, Rhonda in a cardigan over a floral blouse with her glasses on a beaded cord, at the hall with the school bus behind. Cultural review is still wanted before release, as `docs/CAST.md` notes.

## Faces for the cast: art batches 01 and 02 (29 November 2026)

- **New: art batch 01 from ChatGPT is installed.** Marg's portrait with her smiling and thoughtful expressions, Gus's portrait, the four season bands (month report headers) and the title painting with its after-rain twin. The after-rain painting is saved as `assets/branding/title-panorama-wet.webp`, the name the game already looks for, so it fades in over the dry title as the country greens.
- **New: art batch 02:** portraits of Tom, Hannah, Kyle, Rhonda, Col and Shaz (neutral only; their expressions fall back to the base portrait).
- **New: painted stand-in portraits** (`js/portraits.js`) for the people who don't have a commissioned portrait yet: Diane, Mel, Sunil, Fiona, Craig, Ray, Leanne and Priya. Each is a soft, out-of-focus painted figure in their setting from `docs/PORTRAIT_PROMPT.md` (hat, hair, clothes, light from the left), kept deliberately low in detail so it reads as a placeholder next to the real paintings. They replace the initials.
- **Swapping in real art needs no code:** save `assets/characters/<id>.webp` and the painting covers the stand-in. Add the id to `HAS_ART` in `js/portraits.js` afterwards to skip the stand-in entirely.
- Rhonda and Kyle's stand-ins are generic and low-detail on purpose; their commissioned portraits still want the cultural review noted in `docs/CAST.md`.
- The simulation is untouched: `node tests/sim-regression.mjs --story` passes.

## Sculpted scenery models from Meshy (28 November 2026)

- **New:** realistic models made with Meshy (text to 3D, realistic style) replace four procedural shapes: the **kangaroos** (a red kangaroo, standing tall, dusted down from Meshy's bright orange), the **emus**, a third of the **granite tor boulders** (a weathered pile with iron staining and lichen) and the **near river red gums** along the creek (a broad spreading canopy on a pale trunk). Far trees stay procedural to keep the frame rate.
- Each model is shrunk for the web (512 px WebP texture, 16-bit vertices): 150 to 450 KB each, about 1 MB in all, 1.3 MB in the single file.
- The procedural shapes are built first and stay as the fallback: if a model is missing or fails, nothing changes. `localStorage kurrajong-models=off` switches them off for comparison; `node tools/build-standalone.mjs --no-models` leaves them out of the single file.
- Rock still reddens and the gum canopy still follows the season and the dryness dial.
- Saltbush was tried three times and dropped: each take read as crumpled foil next to the procedural bushes.
- The simulation is untouched: `node tests/sim-regression.mjs --story` passes.

## Easier to play, more country, and weather you can feel (28 November 2026)

- **New: a play link.** `.github/workflows/pages.yml` builds the single-file game on every push to `main` and publishes it to GitHub Pages at https://woeman.github.io/kurrajong-downs/. The build first runs the books regression, so a change that alters the simulation never goes live.
- **New: the goal strip.** One line under the date always says what to do now (the tutorial step, else anything Due, else the next thing worth a look, else "Finish the month"). Click the line to be taken there. **What now?** has Gran (Marg in classic) explain it and offer "Show me". When the month is ready to finish, the Finish the month button breathes gently. Classic and story mode both get it; it only reads the game.
- **Story mode's first year is gentler.** Gran now gives one job at a time (18 steps instead of 44): look around, click Red Gum, finish March; sow Creek Flat, then the rest; glance at insurance before it renews; meet the district; check the sheep at lambing; watch the harvest. The finance lessons stay in classic mode's tutorial, the Almanac and the tips. The coach is headed "Gran" in story mode. Story saves part-way through the old tutorial pick up the gentle one at the current month.
- **New weather moods** (`js/country.js` `weatherOf`, `js/gfx/weather.js`), read from the rainfall record, the dryness dial and the month:
  - **Dust storms** in dry, windy months: an ochre front on the western horizon, the light going brown and close, thick fast dust over the paddocks, the sun a pale disc. Whether a dry month brings one is a hash of the game's seed and month, so it is the same every time and draws nothing from the game's random numbers.
  - **Storm light** after a big wet month in the warm season: a slate sky with the low sun still on the paddocks, and soft lightning. Lightning also flickers during stormy months as they play out. No flashes with reduced motion.
  - **Heat haze** on hot dry summer days: a stronger, rolling shimmer about the horizon and a little glare washing out the far paddocks.
  - The date line says "Dust on the wind" or "Storms about" when they are.
- **Richer sound** (`js/audio.js`): every call from the land is placed at a distance, so far sounds are quieter, duller and wetter (a soft open-air reverb), and wind and dust mask them. Zooming out moves the listener up and away, with more wind; walks bring everything close. Wind gusts move across the stereo field and sing in the fence wire in a real blow. New layers: a dust storm's roar and sand hiss, cicadas swelling through hot days, crows in dry country, frogs on the creek after rain, and thunder that follows lightning after the time sound takes to cross the distance (a close strike cracks, a far one grumbles). Birds keep their heads down in a dust storm.
- **More country** (`js/gfx/scenery.js`): granite tors of great rounded boulders on the hills (some stacked), red breakaway rock and a gibber of small stones out in the edge country, two rings of blue ranges on the horizon that take their colour from the air (they vanish into a dust storm), tussock grass and wattle understorey out to the hills, fallen timber in the woodland, nearly twice the remnant woodland and denser red gums along the creek, four more kangaroo mobs, and emus: two mobs out past the boundary and two more that walk in towards the farm when the country dries out. Rock reddens and the grass bleaches as the dryness dial rises. Low graphics keeps the lighter counts.
- The simulation is untouched: `sim.js`, `events.js`, `insure.js` and `data.js` are unchanged and `node tests/sim-regression.mjs --story` passes.

## Music (28 November 2026)

- **New:** a sparse scored layer (`js/music.js`) with five instrumental cues made in Suno, in `assets/audio/music/`. Cues come in two families that follow the land: **wet** (title theme, Paddock Seasons) for green, settled seasons and **dry** (Long Paddock, Empty Country) for outback and drought. The family follows the same dryness and drought state that drive the 3D look.
- One cue plays, then the land has the floor again for one to five minutes (longer silences in dry years). If the season swings the other way mid-cue, the cue fades out and the other family takes over. When a drought breaks, **First Rain** plays once over the moment.
- The title theme opens the first season. Music ducks under story scenes.
- **New setting:** a Music volume slider (default 50%). Zero turns music off. The Sound on/off switch silences music too.
- Music streams through a media element, so the cues are never decoded whole into memory, and loose files also play when the page is opened from disk. MP3 for every browser; OGG is accepted too.
- The simulation is untouched (`node tests/sim-regression.mjs --story` passes).
- The single-file build embeds the music (96 kbps MP3, about 10 MB), so `dist/Kurrajong Downs.html` is now 13.8 MB, under the 16 MB limit for a hosted page. Build with `--no-audio` to leave sound out.
- `window.__kdSound` in the browser console gives access to the sound and music for checking.

## Artwork loading fix (28 November 2026)

- **Fixed:** artwork could never appear. The asset list shipped empty in strict mode, and the single-file build hard-wired an empty list, so every correctly named file was filtered out before it was tried. An empty or missing list now means "look for the files", and listed files are simply tried first.
- **New:** artwork can be embedded in the single-file game. `tools/build-standalone.mjs` (after `npm install`) builds `dist/Kurrajong Downs.html` with everything in `assets/` inside it; `tools/embed-art.mjs` adds art to an existing single file with no install. The file works from disk, a USB stick or a hosted page. Built with `--loose`, it also picks up files from an `assets/` folder beside it.
- **New:** `tools/scan-assets.mjs` warns about files the game will not recognise and suggests the right name (`Marg Kelly.PNG` → `characters/marg.webp`), and reports how many of the eleven portraits are present.
- Expressions fall back to the neutral portrait, then to the monogram (now tested in the exported file).
- Marg's tutorial portrait is 120 × 160 on desktop (96 × 128 on short screens, unchanged on phones).
- ART_ASSET_SPEC.md: delivery steps for embedding, a size budget, and a complete manifest in priority order.
- In the browser console, `__kdArt.sources()` shows where art is coming from and `await __kdArt.resolve('character:marg')` checks a single picture.

## Artistic and immersive overhaul

The economy, agriculture, accounting, insurance, macroeconomics, events, concepts and characters are unchanged. The simulation produces identical books to the previous build for every tested seed (see TESTING.md), and existing saves load and carry on.

### Look and feel
- New visual identity, "Australian pastoral realism", built on the seven-colour palette: red earth, dry wheat, eucalypt green, galvanised iron, storm blue, charcoal and aged parchment.
- Two material families. Instruments (HUD, dock, labels) are charcoal plates with fine hairlines laid over the farm. Documents (every record, report and decision) are paper.
- Editorial typography: Libre Caslon Display for titles, Source Serif 4 for reading, Archivo for interface labels, Courier Prime for policy wording. Tabular figures throughout.
- Small radii, no rounded "mobile" cards, no emoji. A new single-weight line icon set.
- Paddock labels are survey pegs; the selected paddock outline is parchment instead of pink.

### Records with their own identity
- Paddocks: survey paper with a faint grid. Sheep: stock register. Markets: commodity bulletin on newsprint. Finance: bank account papers. Insurance: manila policy dossier, with typed risk entries and stamped cover status. Ledger: ruled ledger paper with a red margin. People: personnel cards with portraits. News and Almanac: as below.
- New **Weather** record: last month and six-month rainfall against average, the house dam, a 24-month rainfall chart, the Bureau outlook as probability bars, and stored soil moisture by paddock.
- New **News** record: *The Yarran Valley Advocate*, with a commodity price strip, a lead story and dated columns from the district.
- Charts redrawn for paper: earth-red series, charcoal markers, pencil-weight rules.
- The dam level is now a gauge in the HUD; the date line shows the sky (dry month, wet month, drought declared).

### Encounters
- Major events are staged as scenes: the camera flies to where it is happening, letterbox bars come in, the person speaking appears large with name, role and organisation, and the decision is a dossier: what happened, who is involved, why it matters, the financial facts, the choices and their consequences, and the concepts in play. The original event text, odds and outcomes are unchanged.
- Institutions (Bureau, RFS, Local Land Services, Coreway and others) speak through letterheads, not faces.
- Routine market and policy news arrives as a page of *The Rural Wire*; Bureau outlooks as a bulletin with probability bars.
- Insurance claims are Leanne Ho's claim file: cover verdict stamp, assessed loss, excess, payout and premium impact.
- Outcomes are shown in the same dossier before the scene closes, and the camera returns to where you were.
- Settings: Cinematic events Full or Restrained. Keys 1 to 4 choose an option.
- Moments: the drought being declared and the rain that breaks it are given a full-screen pause, with thunder and rain on the iron.

### Relationships and the farm's story
- Each person in the district remembers how you treated them (for example paying Tom's physio, disputing Gus's drift claim, buying Kelly's Block). Standing changes how they greet you and is shown in People; it never touches prices, odds or outcomes.
- The farm keeps a diary: droughts, big wets, first harvest, new buildings, land deals, setbacks and major decisions, shown in Homestead and summarised in the final appraisal.

### Title and menus
- New title screen: KURRAJONG DOWNS, An Australian Agricultural Simulation, "The land gives. The land takes." Menu: Continue Your Farm (with the saved farm and date), Start a New Enterprise (name the farm), The Farmer's Almanac (all concepts and who's who), Settings. Ready for a panoramic title painting; until then the live farm orbits at dusk.
- Settings: graphics quality, cinematic events, reduce motion (system, on, off), interface size, higher contrast, sound on or off, and separate master, ambience, effects and interface volumes.
- The in-game menu adds Observe, Settings and Return to the title screen.

### The farm in 3D
- Restrained photographic grade: lower saturation, a soft film shoulder, lighter vignette, finer grain, much gentler bloom.
- Dustier skies and haze.
- Each season rests at its own hour: hard summer afternoons, gold autumn evenings, misty winter mornings, fresh spring mornings. The month timelapse runs a full day from there.
- Atmosphere tied to the simulation: drought dust haze, summer dust devils on bare country, bleached feed in drought, low mist along the creek on winter mornings, heat shimmer at a summer midday, tired soil showing as scalds and sheep pads, burnt hills after a fire that green again over the following months.
- Staged effects: a smoke column and ember line on the ridge during the bushfire, floodwater spreading across Creek Flat during the flood.
- Camera flights that arc rather than skim, and the sun's shadows follow the camera.

### Observation mode
- Press C (or Observe) to hide the interface. Eleven composed shots (the run, homestead, sheds and silos, paddocks, the flock, the creek line, the dam, weather, sunrise, sunset, night), an auto tour, a free camera with slow drift, and Esc or C to return instantly to where you were.

### Sound
- Three buses (ambience, effects, interface) under a master, each with its own volume.
- New synthesised layers: wind with gusts in the leaves, magpie carolling, kookaburras at dawn, distant cockatoos, Merinos, the windmill, night insects in the warm months, rain with metallic ticks on iron, thunder, distant diesel during sowing and harvest, an AM radio blip for bulletins, paper and a stamp for the interface, and a low swell under major scenes. No music.
- Recorded loops replace their synthesised layer automatically when installed (see ART_ASSET_SPEC.md).

### Artwork pipeline
- `js/assets.js`: a registry of 122 named artwork and sound slots with fallback chains (expression → base portrait → monogram; event → environment → season → live farm), WebP with PNG and JPEG alternatives, half-size phone variants, loading only on demand and showing nothing until loaded.
- `assets/` folder structure, `assets/installed.json`, `tools/scan-assets.mjs` and `tools/gen-art-spec.mjs`. (Embedding and the loading fix: see the section above.)
- Month reports and the final appraisal show a photograph of the farm as it is that month until seasonal paintings are installed.

### Retired
- The pink selection colour, the gold-on-green dashboard look, the stencil title, rounded app-style cards, the drawn cartoon portrait of Marg (she now uses the shared portrait frame).
