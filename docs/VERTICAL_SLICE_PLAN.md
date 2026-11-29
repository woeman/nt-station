# Community story vertical slice: where things stand and what to build

*Planning document, 28 November 2026. Nothing here is built yet. It compares the game in this repository with the creative direction in [STORY_DIRECTION.md](STORY_DIRECTION.md) and proposes one small playable slice to test that direction.*

## Summary

The farm-management half of the story direction already exists and is strong: a five-year, month-by-month simulation with sheep, paddocks, staff, a bank, markets, insurance claims, and bushfire, flood and drought. The game also already has a cast, illustrated encounter scenes, per-character standing and a farm diary.

What is missing is everything that makes it a *community* story: there is no grandmother, no district (no neighbouring farms, services or shared infrastructure as things with their own state), no conversations longer than one choice, no memory of promises, no story walks and no music.

The biggest obstacle is not code. It is two existing decisions: the setting (the game is built as Riverina mixed farming, not the deep outback), and the standing rule that the economy is never changed. The slice needs Will to settle both, plus a handful of story decisions, before building starts.

## What exists today, against the direction

| Story direction asks for | What the game has now | Gap |
|---|---|---|
| Sheep farm as the main activity | A 1,350 ha **mixed** farm: Merino flock plus wheat, barley, canola and sorghum, a header, silos and an optional farm shop (`js/sim.js`, `js/data.js`) | Cropping does not fit deep outback station country (see decision 1) |
| Top-down view as home base | A 3D farm with an orbit camera at an angle (`js/world.js`), plus an observation mode with a low free camera | A higher, more top-down default angle is a small change |
| Return after a major bushfire | The player "takes over" a farm with a mortgage; no backstory. Bushfire exists as an event, with burnt country shown in 3D for four months afterwards | Need an opening that starts in the burnt aftermath (the burnt state already renders) |
| Grandmother, mayor and organiser | None. **Marg Kelly** is the next-door neighbour of 41 years who coaches the first year (`js/tutorial.js`) | Marg is the natural candidate (decision 3) |
| A doubtful neighbour with a distinct need | **Gus Pappas**, vineyard over the eastern boundary, with an existing spray-drift dispute | A vineyard does not fit the outback; rework Gus or write someone new (decision 4) |
| Behavioural economics: free-riding, reciprocity, reputation | The **locust** event is already a free-rider dilemma ("let the neighbours pay"). Drift is an externality. A hidden district reputation number (`S.rep`) nudges staff morale and shop sales | No neighbour acts on their own; no shared project has to reach enough support |
| No single "goodness" score | Per-character standing from −6 to +6 (`S.story.rel`) changes greetings only, never outcomes, plus the single `S.rep` | Trust needs to come from remembered actions and change concrete outcomes |
| Illustrated close-up conversations | Encounter scenes: portrait frame, expression, "why it matters" line, facts, choices, over the live 3D farm (`js/scenes.js`, staging data in `js/narrative.js`) | Conversations are one question with 2–3 answers; no multi-step dialogue, no conditions on what the player did |
| Living portraits (breathing, blinking, mouth poses) | Portrait slots with expressions, waiting for art; monogram frames until then (`ART_ASSET_SPEC.md`) | Needs layered art and a small animation layer |
| Short first-person story walks | None. The terrain, creek, roads, trees, smoke, mist and dust already exist and can be walked by a low camera | Guided walk with a path, stops to inspect and a companion |
| District map or status view | None (the News and People records are the closest) | A simple district panel |
| Disasters and insurance as human questions | Strong: property, livestock, liability and flood cover, excesses, exclusions, claims dossiers, firebreaks vs relying on the brigade | Mostly there; the slice adds a shared mitigation choice |
| Music | None, on purpose (`js/audio.js`: "No music: the land is the score"). Synthesised ambience with slots for recordings | Add a music layer (see Music below) |

## The proposed slice

One autumn after a fire, about four in-game months, playable from a "Story" option on the title screen. Classic mode stays as it is.

1. **Coming home.** Open on the burnt farm. A conversation with the grandmother on the verandah sets up who the player is, why they came back and the promise.
2. **Manage the season.** Normal months: stock, feed, repairs and cash, with fire damage to work through. A few small chances to show what kind of neighbour you are (for example: return a borrowed trailer, help at a neighbour's crutching, pay your half of a boundary fence, or don't).
3. **A district problem.** The shared fire trail (or creek crossing) between the player's place and the neighbour's was wrecked in the fire. Without it, next summer's fire response and the mail and fuel run are worse for both farms.
4. **The conversation.** The doubtful neighbour, in a multi-step conversation. What they say and what they will agree to depends on what the player actually did in step 2, not on picking flattering lines.
5. **The walk.** A short first-person walk along the damaged trail with the neighbour: four or five stops to inspect (a washed-out culvert, a burnt bridge, a fallen tree, a gate). Each stop shows something and lets the neighbour say something.
6. **The shared decision.** For example: split the repair and do it properly; pay for it all yourself (the neighbour free-rides, and may be grateful or may resent being shown up); patch it cheaply; or ask the grandmother to push the shire for a grant (cheaper, slower, and spends her influence).
7. **The result.** Shown in three places: the farm (costs, access, fire risk next summer), the neighbour (whether they share labour or equipment at shearing, how they greet you), and the district panel (trail state, brigade readiness). Ideally the slice ends on a hot, windy day in early summer where the choice visibly matters.

## What to build

Rough size: **S** is under half a day of work, **M** about a day, **L** two days or more. Writing and art are separate from code.

| Piece | What it involves | Size |
|---|---|---|
| Story scenario | A separate scenario that starts post-fire, with its own starting state and its own save slot. Classic mode and its regression test untouched | M |
| Remembered actions and promises | `S.story.flags`: small named facts ("returned the trailer", "promised Gran") that conversations and outcomes can read | S |
| Conversation engine | Data-driven multi-step dialogue with conditions on flags, standing and farm state, built into the existing encounter scene | M |
| District state and panel | `S.district`: a few shared things (the trail, the brigade, the store) with condition and support; a simple illustrated panel in the drawer | M |
| Story walk | Guided low camera on a path over the existing terrain, walk and look controls, stops with prompts, companion lines, trail damage dressed into the 3D world, sound | L |
| Consequences in the economy | The trail's state changes fire risk and costs; the neighbour's goodwill gives labour or equipment. Needs decision 2 | S code, M tests |
| Higher camera angle | A more top-down default angle in the farm view, orbit kept | S |
| Living portraits | Blink, breathe and mouth poses from layered portrait art | S code once art exists |
| Music layer | A music channel in `js/audio.js` with title, season and story cues, ducked under events; Suno-made tracks | S code |
| Writing | Grandmother opening, neighbour conversation, walk lines, decision outcomes | From ChatGPT and Will |
| Tests | Story-mode run-through test; classic regression must still pass | S |

All in, roughly **four to six working sessions** for code, playable with monogram portraits and painted-plate backgrounds until art arrives. If the deep-outback setting goes ahead fully (decision 1), add a separate pass to recolour the 3D world and swap vegetation, which is **L** on its own.

## The edge country (setting decision)

The property sits on the line where farmland meets the outback. The creek side is farmland (red gums, creek flats, improved pasture, a couple of crop paddocks, the homestead and sheds). The western side runs out into saltbush, red sandhills and mulga, with abandoned places: a neighbour's empty homestead, a stopped windmill, a closed hall. The fire has been through recently.

Because some cropping stays on the creek flats, the existing simulation can mostly stay as it is. Gus's vineyard is the one piece that no longer fits.

**One dial drives the mood.** A single "dryness" value, derived from rainfall, soil moisture, the dam and the drought state the sim already tracks, blends the whole presentation between two looks:

| | Wet years: farmland | Dry years: outback |
|---|---|---|
| Ground | Green pasture spreading even into the saltbush | Red earth showing through, bleached grass |
| Sky and light | Soft, humid, low contrast, cloud shadows | White or hard blue sky, long hard shadows, heat shimmer |
| Air | Mist in the creek, clear distance | Dust haze, willy-willies |
| Life | Birds, fat sheep spread out | Stock at the trough, an eagle overhead, empty horizon |
| Music | Warm pastoral cues | Sparse outback cues, drones, more silence |
| Paintings | The "wet" version of each paired image | The "dry" version |

The change is gradual, so a run of dry months lets the outback walk in across the property and a wet season pulls the farmland back out. The drought breaking is the big swing, with its own music cue. The world already derives drought dust, bleached feed and the dam level from the sim (`js/world.js` `sync()`), so this extends existing code. Size: **M** for the 3D palette, sky and fog blend, **S** for the music and painting cross-fades.

Follow-ups: update the art direction text in the `js/assets.js` manifest (it still says "not outback desert") and regenerate `ART_ASSET_SPEC.md`; add slots for the new paired and story images listed in [ART_DIRECTION_PROMPT.md](ART_DIRECTION_PROMPT.md).

## Story mode (what is in the game now)

Start it from the title screen with **Come Home**. Classic mode ("Start a New Enterprise") is unchanged: the regression test still shows identical books, and every piece of text story mode changes is put back when you play classic.

The script lives in `js/story-script.js` (people, conversations, walks, what happens when, and the story's economy), and `js/story.js` plays it. `node tests/story-smoke.mjs` plays the whole story a few hundred times with random choices and checks that every scene can be reached and nothing breaks.

**The people** (from [CAST.md](CAST.md)): Marg Kelly (your grandmother, the mayor), Tom Riley, Gus Pappas, Hannah Delaney, Rhonda Hall, Kyle Hall, Col Fraser and Shaz Doherty, with Diane and Mel in the second year. Kyle and Rhonda are flagged for cultural review in CAST.md. Their lines stay with their work, family and history in the district.

**Year one**
- **March:** coming home, Gran's promise ("Give it until next summer. If you still want to sell, I'll sign whatever you put in front of me."), and meeting Tom.
- **April:** Gus's sheep come through the burnt fence.
- **May:** Shaz and the Royal, and Gus's stock trailer.
- **June:** the ridge fire trail with Col and Gus, including the walk along it. You can also drive out to Bluebush and ask Kyle about the western end before anyone plans it.
- **July:** the Carrow Road crossing with Hannah and Rhonda, including the walk down to it, and crutching at the Pappas place.
- **August:** the district meeting.
- **September:** Tuesday night at the brigade.
- **October:** the hall working bee.
- **December:** a fire, then next summer on the verandah: Gran brings out the agent's papers and the player stays, asks for one more year, or sells. Selling ends the story there.

**Year two**
- **March:** Gran asks you to take on the fire recovery committee.
- **April:** the Carrow place needs looking after.
- **May:** Tom asks about the share your grandfather promised him, and Diane tells you the bank branch is under review.
- **June:** Shaz and Mel want to reopen the store.
- **July:** Hannah's option to buy.
- **August:** a hazard-reduction burn on the ridge with Col and Kyle.
- **September:** Gus's son Nick.
- **October:** the bank's decision.
- **November:** Hannah's decision.
- **December:** a second fire, then the end of the story.

**What people remember.** CAST.md's remembered actions are tracked: `returned_trailer`, `kept_trailer`, `paid_fence_half`, `crutched_for_gus`, `asked_tom`, `overrode_tom`, `brigade_training`, `working_bee`, `promised_marg`, `asked_kyle_properly`, `paid_crossing_share`, `paid_all_trail` and `used_marg_influence`. Later scenes, and other people, bring them up.

**What changes with what you did**
- **The fire trail** is a two-party problem. Gus splits it only if you helped him and did not bill him. If you asked Kyle properly, the station grades the western end and the bill drops from $28,000 to $22,000.
- **The crossing** is a many-party problem. The number of the six properties that put in, and so your share, depends on your standing.
- **The second fire** depends on the trail, the brigade, the burn, and whether Gus and the Bluebush crew turn up.
- **The bank** stays only if enough of the district is still banking and trading in town.
- **Hannah** stays only if the crossing is fixed and the place works for her family.

**What story mode changes in the books.** Each of these goes through the normal ledger:
- the fire clean-up
- repairs, shares and the burn
- freight while the crossing is out
- the Royal, and the cost of post and meals from Wirraway if it closes
- the brigade's time, and the committee's
- Tom's share
- agistment on the Carrow place
- your share of the store's takings
- Gus's repayment and his shearing swap
- banking trips to Dubbo
- fire claims

In story mode, the land that comes up for sale is renamed the Carrow block. The text changes, but the mechanics are classic's.

All dialogue is a working draft for the commissioned script to replace. Portraits for the new people are listed in ART_ASSET_SPEC.md, and they show as monograms until the art arrives.

## Decisions only Will can make

1. **Setting: decided 28 November 2026.** A balance between farmland and outback, with weather and lighting swinging between the two. See "The edge country" above.
2. **Decided 28 November 2026: story mode may change the economy;** classic mode's books stay identical. *Original question:* **May the story mode change the numbers?** Until now the rule has been that the economy is never changed. The direction needs the district to feed back into the farm's costs and risks. *Suggestion:* keep classic mode byte-identical (its test keeps passing) and let story mode have its own rules and its own tests.
3. **Decided: Marg is the grandmother.** *Original question:* **Is Marg the grandmother?** She already has the voice, the 41 years and the coaching role. Making her the grandmother and mayor means the "Kelly's Block is for sale" event has to be rewritten, since it sells her land to you. *Suggestion:* yes.
4. **Decided: several neighbours and townsfolk** the player can interact with, one of them the doubtful neighbour. *Original question:* **Who is the doubtful neighbour?** Rework Gus (vineyard to pastoralist, keep his temper and generosity) or write someone new. If the neighbour is Aboriginal, the direction's cultural representation note applies: a specific person, with Aboriginal input and review if they draw on a real community.
5. **Decided: both** a fire trail and a creek crossing. *Original question:* **Fire trail or creek crossing** for the walk and the shared repair. The fire trail ties the opening (fire) to the ending (next summer).
6. **Decided 29 November 2026: Marg's promise** is "Give it until next summer. If you still want to sell, I'll sign whatever you put in front of me." **The player's backstory** is CAST.md's suggested version, with Sydney as the city. See CAST.md.
7. **Keep the commerce teaching?** The game currently also teaches business concepts through the Almanac (marginal analysis, covenants, insurance). The direction does not mention it. *Suggestion:* keep it as a quiet layer.
8. **Music at all?** The current design has none on purpose. A sparse score would change the feel; it can be switched off in settings.

## What to ask ChatGPT for next

Ask for these as separate, fairly short documents so they can drop straight into the game's data:

1. **The grandmother:** name, formal role (mayor of which shire, or something smaller), age, voice and turns of phrase, three traits, what she is carrying that she cannot carry alone, and three versions of the promise to choose from.
2. **The protagonist:** relationship to her, where they have been, why they came back, and what they first intend to do with the farm.
3. **The neighbour:** name, livelihood, what the fire cost them, how much risk they will take, what they remember about the family, and three concrete things that would earn or lose their trust.
4. **The district:** a fictional name, the geography (given decision 1), and the three or four services that are at risk (store, school bus, fire brigade, airstrip, pub, clinic).
5. **The slice script:** the opening verandah conversation; the neighbour conversation as a branching tree where each branch names the condition it depends on (for example "if the player returned the trailer"); the walk as four or five stops with what is seen and said; the shared decision with its options and what each does to the farm, the neighbour and the district.
6. **Portrait briefs** for the grandmother and the neighbour in the same style as `ART_ASSET_SPEC.md`, asking for layered art (separate eyes and mouth) so they can blink and talk.

## Music

The Suno connector is working on Will's account (Pro plan). The game has ambience slots but no music, so adding it needs a small music channel in `js/audio.js` and a few named slots in the manifest. Likely cues: a title theme, a quiet bed for each season, a drought bed, a sting for the fire and the drought breaking, and one cue for the story walk. For a lonely, abandoned feel: sparse fingerpicked or slide guitar, wind, a lot of space, low drones.

On didgeridoo: the instrument (yidaki, among other names) belongs to particular Aboriginal peoples of northern Australia, and some communities have protocols about who plays it and how. A generated imitation of it, used as "outback flavour", is the kind of generic use the direction's cultural note warns against, and it is not traditional to inland sheep country. If Will wants it, the better route is to commission or license a recording from a First Nations player and credit them. Generated tracks can carry the Australian feel through other means.

Generated music must be licensed for the game's use; check Suno's terms for the plan before release, and record each track in `assets/audio/CREDITS.txt`.
