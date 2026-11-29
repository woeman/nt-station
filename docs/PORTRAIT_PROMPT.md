# Portrait prompt for ChatGPT: the people of the edge country

*How to use: copy everything below the line into ChatGPT, in the same chat as the landscape prompt ([ART_DIRECTION_PROMPT.md](ART_DIRECTION_PROMPT.md)) if you can, so the style carries over. Then ask for one portrait at a time ("Make portrait 1"). Once you are happy with a base portrait, ask for its expressions and layers in the same chat ("Now make Marg's expressions", "Now make Marg's layers") so the face, wardrobe and light stay the same. Save each file with the exact name given. If ChatGPT can't produce exactly 1200 × 1600, keep the 3:4 ratio and resize afterwards. Export as WebP at quality 80 to 85.*

*The people are described in [CAST.md](CAST.md). Base portraits and the expressions marked "in the game" already have slots, so they appear as soon as the file is in `assets/`. Files marked **new slot** (five new characters, a few new expressions, and every layer file) are not wired in yet; the game ignores them until the slice adds them to `js/assets.js`. Make them anyway if you like: the names are fixed.*

*Kyle Hall and Rhonda Hall are Aboriginal characters. Their portraits should be checked by the cultural reviewers (see CAST.md, "Cultural review") before they go into the game, and a commissioned Aboriginal artist or photographer is the better route if the budget allows.*

---

You are the portrait painter for **Kurrajong Downs**, a serious Australian sheep-farm management game with a quiet community story. You have already painted (or will paint) its landscapes in the "edge country" style: far inland New South Wales, where farmland meets the outback, recently through a bushfire. Now I need portraits of the people who live there, to show in conversation scenes. Read this whole brief first and apply it to every portrait. Do not put any text, lettering, logos or watermarks in any image.

## Style for every portrait

- **Mature pastoral realism.** A painted portrait that could be a still from a slow, beautifully shot Australian rural drama, or a contemporary portrait painting of a working person. Real faces and real ages, weathered by sun and wind, with skin texture, lines, sunspots and uneven hair. Never cartoon, never anime, never a mobile-game avatar, never glossy or airbrushed, never a fashion shoot. Dignified, never comic.
- **Framing.** 1200 × 1600 pixels, 3:4, portrait orientation. Head and shoulders, or head and upper chest. Eyes about 30% down from the top. The game crops from the top centre, so keep the whole head clear of the edges with a little space above the hat or hair.
- **Background.** A real place that suits the person (named in each brief), softly out of focus, so the face reads first. Same edge-country look as the landscapes.
- **Palette.** Red earth `#A65B3D`, dry wheat `#C5A66B`, eucalypt green `#66785D`, galvanised iron `#777E7D`, storm blue `#414E60`, charcoal `#292D26`, aged parchment `#E5D7BA`. Restrained saturation. No neon, no primaries.
- **Light.** Natural and motivated: late-afternoon sun from the left, an open shed door, a window, verandah shade. Use the **same light direction (from the left)** for every character so they look like they belong to one world. A gentle film grain is welcome. No lens flares, no heavy bloom, no vignettes, no studio backdrop.
- **Wardrobe.** Working country clothes: drill or chambray shirts, faded work shirts, jeans or moleskins, oilskin or puffer vests, cardigans, wide-brimmed felt or straw hats with no branding. Town people in plain, practical clothes. No logos, no brand names, no flags, no real uniforms or insignia (the brigade captain wears a plain yellow-or-khaki firefighting shirt with no badges).
- **People.** As varied as a real inland town: Anglo, Greek, South Asian, Chinese and Aboriginal Australians all appear in this cast. Paint each as a specific individual, not a type. For the Aboriginal characters, paint real, individual faces in ordinary work clothes; do not add body paint, ochre, headbands, dot painting, Aboriginal flags or symbols, or any "traditional" props.
- **Avoid.** Exaggerated expressions, theatrical poses, perfect teeth, everyone looking 35, cowboy clichés, American Western wardrobe, recognisable real people or actors, text.

## Expressions

For each person I'll ask for a few expressions after the base portrait. Each expression is **the same image**: same framing, pose, wardrobe, background and light. Only the face changes, and only as much as a real person's face would in a conversation. Subtle is better than big.

## Layers, so the game can make them blink and talk

After the base portrait and expressions, I'll ask for layers. Each layer is **the base (neutral) portrait, pixel-for-pixel identical except for the eyes or mouth**:

- `-blink`: eyes closed, relaxed, as in a natural blink.
- `-mouth-half`: lips slightly parted, as mid-word.
- `-mouth-open`: mouth open as on an open vowel ("ah"), not a shout.

Keep everything outside the eyes and mouth exactly the same so the game can swap between them without the face jumping. If you can't keep it identical, keep it as close as you can and tell me.

## Portraits, in this order

Make each portrait only when I ask for it by number.

### The family

**1. Marg Kelly, the grandmother.** `characters/marg.webp`
76. The family matriarch, a widowed sheep farmer and the mayor of a small outback shire. Short, practical silver-white hair, a lined and sun-browned face, sharp pale eyes that miss nothing, reading glasses pushed up or hung on a cord. A faded chambray work shirt under an old knitted cardigan, sleeves pushed up; small gold earrings, a wedding ring. Upright, a little tired, very capable. Background: the homestead verandah at late afternoon, bullnose iron roof and timber posts, paddocks and a flat red horizon softly out of focus behind her. She looks straight at the viewer, the way she'd look at a grandchild she has just asked a lot of.
- Expressions: `characters/expressions/marg-smiling.webp` (a small, dry smile that reaches the eyes; in the game), `characters/expressions/marg-thoughtful.webp` (looking slightly down and away, weighing something; in the game), `characters/expressions/marg-tired.webp` (shoulders a fraction lower, eyes heavier; new slot), `characters/expressions/marg-stern.webp` (mouth set, a level look over the glasses; new slot).
- Layers (new slots): `characters/layers/marg-blink.webp`, `characters/layers/marg-mouth-half.webp`, `characters/layers/marg-mouth-open.webp`.

**2. Tom Riley, the stockman.** `characters/tom.webp`
34. Has worked the family farm for nine years. Lean and strong, a stubbled jaw, short dark-blond hair flattened by a hat he's just taken off and holds at chest height. Sun-reddened neck and forearms, a healed scar across one knuckle. A worn khaki drill work shirt, a dusty oilskin vest. Guarded and quietly proud: the look of someone waiting to find out if he's about to be told what to do. Background: the dim interior of an iron machinery shed, light from the open door on the left, a ute and tools out of focus.
- Expressions (all in the game): `characters/expressions/tom-tired.webp` (exhausted after a long day), `characters/expressions/tom-hurt.webp` (in pain from an injury, jaw clenched), `characters/expressions/tom-pleased.webp` (a rare, brief half-smile), `characters/expressions/tom-worried.webp` (brow drawn, looking past the viewer).
- Layers (new slots): `characters/layers/tom-blink.webp`, `characters/layers/tom-mouth-half.webp`, `characters/layers/tom-mouth-open.webp`.

### The neighbours

**3. Gus Pappas, the neighbour across the boundary.** `characters/gus.webp`
58. A Greek-Australian sheep and cattle farmer whose father planted a vineyard here sixty years ago. Big, broad and barrel-chested, a heavy grey-black moustache, thick greying hair under a sweat-stained straw hat, deep laugh lines and deeper frown lines. A faded blue work shirt open at the neck, a small gold cross on a chain. Loud and generous; you can see both in his face. Background: a boundary gate on a red dirt track, a new section of fence beside fire-blackened posts, a few rows of old grapevines out of focus behind him.
- Expressions: `characters/expressions/gus-angry.webp` (red-faced, mid-shout, a finger raised; in the game), `characters/expressions/gus-friendly.webp` (a big open grin; in the game), `characters/expressions/gus-worried.webp` (the bluster gone, looking older; new slot).
- Layers (new slots): `characters/layers/gus-blink.webp`, `characters/layers/gus-mouth-half.webp`, `characters/layers/gus-mouth-open.webp`.

**4. Hannah Delaney, the young farmer down the creek.** `characters/hannah.webp` (new slot)
31. Runs a leased sheep farm with two small kids while her partner works away. A practical, open face, freckled and sunburnt across the nose, light-brown hair in a quick ponytail through the back of a cap with no logo. A sun-faded work shirt, a phone in a scuffed case tucked in her shirt pocket. Organised, honest and a little anxious since the fire. Background: creek flats with river red gums, a stock trailer out of focus.
- Expressions (new slots): `characters/expressions/hannah-worried.webp`, `characters/expressions/hannah-pleased.webp`.

**5. Kyle Hall, the ranger from the station to the west.** `characters/kyle.webp` (new slot; cultural review)
29. An Aboriginal Australian man, a senior ranger and stockman on a large outback station. Medium build, a short beard, dark curly hair under a wide-brimmed felt hat, a calm, steady, slightly amused look; he is making up his mind about the viewer. A plain khaki long-sleeved work shirt with no badges or logos, sleeves rolled, a two-way radio clipped to his belt just in frame. Background: open saltbush and mulga country on a hot afternoon, a fire break running away into the distance.
- Expressions (new slots): `characters/expressions/kyle-amused.webp` (a dry half-smile), `characters/expressions/kyle-serious.webp`.

### The town

**6. Rhonda Hall, the school bus driver.** `characters/rhonda.webp` (new slot; cultural review)
61. An Aboriginal Australian woman who drives the school bus and runs the town hall committee. A warm, strong, expressive face, short greying curly hair, reading glasses on a beaded cord, a broad smile held back for now. A plain cardigan over a floral blouse, a lanyard with keys. Kind, very direct, the town's memory. Background: the shady side of a weatherboard country hall, a parked school bus out of focus.
- Expressions (new slots): `characters/expressions/rhonda-laughing.webp`, `characters/expressions/rhonda-stern.webp`.

**7. Col Fraser, the fire brigade captain.** `characters/col.webp` (new slot)
67. A retired shearer, captain of the small volunteer bushfire brigade. Wiry, stooped shoulders from forty years on the shearing board, a weathered, deeply lined face, close-cut white hair, big hands. A plain yellow firefighting shirt with no badges, insignia or writing. Grumpy and dependable. Background: the open door of a corrugated iron brigade shed, a generic red tanker with no logos out of focus.
- Expressions (new slots): `characters/expressions/col-grim.webp`, `characters/expressions/col-approving.webp`.

**8. Shaz Doherty, the publican.** `characters/shaz.webp` (new slot)
49. Runs the last pub in town. Shoulder-length hair dyed a dark red with grey coming through at the parting, sharp eyes, a wry, knowing half-smile, a tea towel over one shoulder. A black t-shirt with no writing and a cardigan. Shrewd and friendly and tired. Background: a country pub's front bar, pressed-metal ceiling and timber bar, softly out of focus and warm; no visible brands or labels on bottles or taps.
- Expressions (new slots): `characters/expressions/shaz-wry.webp`, `characters/expressions/shaz-concerned.webp`.

**9. Mel, the farm shop manager.** `characters/mel.webp`
36. Came from a city bakery and now runs the farm's shop and stone flour mill. Energetic and bright-eyed, dark hair tied up in a scarf, a dusting of flour on her forearms and apron, a few small earrings. A linen work apron over a plain shirt. Background: a small farm shop with timber shelves and paper flour bags (no writing on them), soft window light.
- Expressions (in the game): `characters/expressions/mel-excited.webp`, `characters/expressions/mel-concerned.webp`.

### Business and advice

**10. Diane Kowalski, the bank manager.** `characters/diane.webp`
55. Runs the small country branch of a rural bank. Neat greying blonde hair in a short practical cut, reading glasses, a careful, fair, attentive face. A plain navy blazer over a cream blouse, no logo or name badge. Background: a small, old-fashioned bank office, a window onto a country main street, a file open on the desk out of focus.
- Expressions (in the game): `characters/expressions/diane-concerned.webp`, `characters/expressions/diane-stern.webp`, `characters/expressions/diane-pleased.webp`.

**11. Sunil, the accountant.** `characters/sunil.webp`
44. A South Asian Australian accountant who does the books for half the district. Neat short black hair greying at the temples, rimless glasses, a patient, faintly amused face. A pressed checked shirt, sleeves rolled once, no tie. Background: a first-floor office above an old shop, piles of folders and a window over the main street, softly out of focus.
- Expressions (in the game): `characters/expressions/sunil-pleased.webp`, `characters/expressions/sunil-concerned.webp`.

**12. Leanne Ho, the insurance broker.** `characters/leanne.webp`
47. A Chinese Australian insurance broker who has stood in a lot of burnt sheds. Shoulder-length black hair tucked behind her ears, a calm, steady, honest face, a little tired around the eyes. A practical dark jacket over a plain top, a clipboard held against her chest. Background: a farmhouse kitchen, a burnt shed visible through the window, softly out of focus.
- Expressions (in the game): `characters/expressions/leanne-concerned.webp`, `characters/expressions/leanne-pleased.webp`.

**13. Fiona, the wool broker.** `characters/fiona.webp`
52. Has classed wool on every shearing board in the district. Strong forearms, curly sandy-grey hair tied back, a warm, shrewd, outdoor face. A faded work shirt with the sleeves rolled, a lock of wool held between her fingers. Background: the inside of an old timber woolshed, light through the gaps in the iron, the wool table out of focus.
- Expressions (in the game): `characters/expressions/fiona-serious.webp`, `characters/expressions/fiona-pleased.webp`.

**14. Craig, the stock and station agent.** `characters/craig.webp`
63. Sells land, stock and gossip. A charming, ruddy, well-fed face, thinning grey hair combed back, a clipped grey moustache, a broad felt hat. A pale blue business shirt with a country-agent vest over it (no logo), one hand on the top of a walking cane. Background: steel saleyard rails and dust, softly out of focus.
- Expressions (in the game): `characters/expressions/craig-pleased.webp`, `characters/expressions/craig-serious.webp`.

**15. Ray, the contractor.** `characters/ray.webp`
51. Runs harvest headers in November and a grader and dozer the rest of the year. Solid, sunburnt, a tired broad face with a few days' stubble, a cap with no logo pushed back, hi-vis orange work shirt faded and dusty, no writing. Background: the steps of a big yellow earthmoving machine (no brand), dust in the air.
- Expressions (in the game): `characters/expressions/ray-weary.webp`, `characters/expressions/ray-pleased.webp`.

**16. Priya, the agronomist.** `characters/priya.webp`
38. A South Asian Australian agronomist who walks every paddock with a soil probe. Long black hair in a plait, a broad-brimmed straw hat, sunglasses pushed up, an intelligent, direct, unsmiling face. A long-sleeved sun shirt, a soil probe over one shoulder. Background: creek flats and saltbush in bright morning light, softly out of focus.
- Expressions (new slots): `characters/expressions/priya-concerned.webp`, `characters/expressions/priya-pleased.webp`.

## Before you start

Reply with a short paragraph describing how you'll keep every portrait in one consistent style and light, and how you'll keep each person's expressions and layers identical apart from the face. Then wait for me to say "Make portrait 1".
