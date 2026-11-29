# Kurrajong Downs: the district and its people

*Story bible, 28 November 2026. A proposal for the story mode, written from [STORY_DIRECTION.md](STORY_DIRECTION.md), the [vertical slice plan](VERTICAL_SLICE_PLAN.md) and the cast already in the game (`js/narrative.js`, `js/assets.js`). Nothing here is built yet. Names, ages and backstories are suggestions for Will to change freely; the portrait prompt in [PORTRAIT_PROMPT.md](PORTRAIT_PROMPT.md) follows whatever this file says.*

Decisions this file builds on (Will, 28 November): Marg Kelly is the grandmother, a mayor and community organiser. The setting is the edge country, where farmland meets the outback. The slice has both a fire trail and a creek crossing. Story mode may change the economy; classic mode's numbers stay identical. All ten existing characters stay, reworked where the new setting needs it, and several new neighbours and townsfolk join them.

## Contents

1. [How to read a character entry](#how-to-read-a-character-entry)
2. [The district](#the-district)
3. [The family](#the-family): Marg Kelly, the player, Tom Riley
4. [The neighbours](#the-neighbours): Gus Pappas, Hannah Delaney, Kyle Hall, the Carrow place
5. [The town](#the-town): Rhonda Hall, Col Fraser, Shaz Doherty, Mel
6. [Business and advice](#business-and-advice): Diane Kowalski, Sunil, Leanne Ho, Fiona, Craig, Ray, Priya
7. [Who knows whom](#who-knows-whom)
8. [Remembered actions](#remembered-actions): the flags conversations can read
9. [Cultural review](#cultural-review)
10. [Changes this implies for the existing game](#changes-this-implies-for-the-existing-game)
11. [Still open](#still-open)

## How to read a character entry

Every character has the same parts, so the conversation writer and the code can rely on them.

- **Role and livelihood:** what they do, and how they make (or fail to make) a living.
- **Traits:** three, each one visible in what they do, not only in how they talk.
- **Concerns:** what keeps them up at night right now, after the fire.
- **What they remember:** events from before the game starts that colour how they treat the player, plus the actions during play they will not forget (see [Remembered actions](#remembered-actions)).
- **Trust, reciprocity and free-riding:** how this particular person responds when the player keeps or breaks promises, returns a favour or doesn't, and pays for a shared thing or waits for someone else to. People differ, and that difference is the point.
- **What they can do for you, or to you:** the concrete outcome their trust changes. Standing should show up here, not in a meter.
- **Voice and sample lines:** how they sound, with a few lines the writer can use or match.

Characters marked **new** do not yet exist in the game and need a slot in `js/narrative.js` and `js/assets.js`. Characters marked **cultural review** draw on Aboriginal identity and must be checked before release (see [Cultural review](#cultural-review)).

## The district

**Yarran Shire**, far inland New South Wales, on the line where farming country runs out into the outback. The game already calls it the Yarran Valley; that name stays for the creek country, and "the edge country" is what locals call the property line where the farmland stops.

- **Yarran**, the town, 25 minutes east by gravel and bitumen. About 400 people, down from over a thousand in the 1980s. A main street with the Royal Hotel, the Rural Bank branch, Sunil's office above the old saddlery, a general store that shut last year (its fuel bowser still stands), the community hall, a school with thirteen students, a clinic open two days a week, the brigade shed and a dirt airstrip.
- **Kurrajong Creek** runs north to south through the district. Red gums, creek flats, the best country. The eastern farms sit along it.
- **The ridge** on the north side of Kurrajong Downs: stony, timbered with box and cypress pine, where fires come from.
- **The western plains**: saltbush, bluebush, red sandhills, mulga and belah, running out past the Carrow place to Bluebush Station and the horizon.

**The fire.** Last summer's fire (the "January fire" in conversation) came down off the ridge on a north-westerly, burnt through Kurrajong Downs and the Pappas place, took two sheds and a lot of fence, and was stopped at the creek by the brigade and a change in the wind. Nobody died. The district is eight months into recovery when the game opens.

**Shared things that can fail.** These are the district's state (`S.district` in the slice plan). Each one is a cast member's concern.

| Shared thing | Who cares most | What happens if it fails |
|---|---|---|
| **The ridge fire trail**, along the northern boundary between Kurrajong Downs and the Pappas place, up to the scrub | Gus, Col, Kyle | Next summer the tanker cannot get between the fire and the two farms; higher fire risk and loss for both |
| **Carrow Road crossing** over Kurrajong Creek, a concrete causeway with culverts, damaged by the flash flood after the fire | Rhonda, Hannah, everyone | School bus, mail and fuel run detour 40 minutes; the school is closer to closing |
| **The Yarran brigade** | Col | Fewer trained volunteers, slower response, worse insurance terms |
| **The Rural Bank branch** | Diane | Under review for closure; farmers would bank by phone with someone in Dubbo who has never seen their place |
| **The school** | Rhonda, Hannah | Below ten students the department reviews it; young families leave |
| **The Royal Hotel** | Shaz | The only place left where the district meets; news, trust and favours travel through it |
| **The general store** | Mel, Shaz | Already shut. Reopening it is a possible story arc |

The fire trail is a **two-party** problem: the player and Gus, reciprocity and resentment. The crossing is a **many-party** problem: everyone benefits, everyone is tempted to wait for the shire. Having both in the slice lets the game show both kinds of free-riding.

## The family

### Marg Kelly (`marg`), grandmother, Mayor of Yarran Shire

**Age** 76. **Lives** at the Kurrajong Downs homestead, where she has lived since she married into the place in 1971.

**Role and livelihood.** Owns Kurrajong Downs with the family trust. Mayor of Yarran Shire for the second term running (councillors elected her; it pays a small allowance and costs her most of her week). Chairs the fire recovery committee, sits on the hospital auxiliary and the hall committee, and knows the phone number of everyone who matters in Dubbo and Sydney. Her husband, **Pat Kelly**, died four years ago. Since then Tom has run the stock and Marg has run everything else, and it has been too much.

**Traits.**
- *Sharp and unsentimental about money.* She can read a balance sheet faster than the bank can and will not pretend a bad year is a good one.
- *Generous with time, stingy with praise.* She will drive two hours to sit with a widow, then tell you your fences are a disgrace.
- *A long memory, used fairly.* She remembers every favour and every slight in the district, and she uses that memory to broker deals, not to hold grudges. Mostly.

**Concerns.** That the district is quietly dying and she is the only thing holding the pieces together. That she cannot keep doing it (a bad hip, night driving, the funerals). That the family will sell up after she is gone. That she brought the player home with a promise she had no right to ask for.

**What she remembers.** Every fire, drought and flood since 1971. Who helped in the 2019 fire and who sat it out. That Gus's father, Nick Pappas, lent Pat a pump in the millennium drought and Pat never really paid it back. That the Carrows walked off owing the district money and goodwill.

**Trust, reciprocity and free-riding.**
- *Trust:* She trusts the player by default, because they are family, and that is exactly why breaking a promise to her costs more than breaking one to anyone else. She does not shout. She stops asking you for things.
- *Reciprocity:* She keeps a ledger in her head, for the family as well as for you. She will push you to pay back old family debts (the pump, the fence) even when the other side has forgotten them.
- *Free-riding:* She has no patience for it in principle, and a lot of patience for it in practice. She knows who cannot afford to pay their share, and will quietly cover for them, but she will not cover for you.

**What she can do for you, or to you.** Spend her influence: push the shire for a recovery grant (cheaper and slower, and each time she does it she has less left for the next fight). Broker a deal with a neighbour who will not talk to you. Introduce you to people who would otherwise ignore the new face. If she has lost faith in you, she stops doing these things and the district notices.

**The promise. Decided by Will, 29 November 2026:** "Give it until next summer. If you still want to sell, I'll sign whatever you put in front of me."

It is a one-year trial, and selling stays a real option. She makes it on the verandah in the first March, with the agent's listing papers in a folder on the rail. The player answers it in one of three spirits (a real go, the farm first, or "teach me"), and every answer accepts the year. After the first December she brings the folder back out, and the player chooses: tear up the papers and stay, ask for one more year, or put the papers in front of her. If they sell, she signs, and the second year becomes a last year: the listing, Tom's future, the offers (the neighbours or a Melbourne fund) and Gran packing up the house. If they ask for one more year, the question stays open through the second year (Sydney rings in June, Hannah and Tom need an answer) and the folder comes out again at the second summer. If they stay, Gran hands over the recovery committee in March and the place itself in October.

(The two versions not chosen, kept for reference: "Don't let this place go the way of the Carrows. I don't mean the farm. I mean the district." and "When I'm gone, someone has to answer the phone. I'd like it to be you.")

**Voice.** Dry, quick, precise. Short sentences. Never swears, never needs to. Calls the player "love" only when something is wrong.

**Sample lines.**
- "The bank wants a plan, the shire wants a plan, the insurer wants a plan. Nobody wants to pay for the plan."
- "Gus will shout at you. Let him. Then ask him what he needs, and listen to the second answer, not the first."
- "Your grandfather would've fixed that trail himself and told nobody. That's why nobody ever helped him."
- *(if the player broke a promise to her):* "No, that's fine. I'll ring Col myself."
- *(if the player has carried the district through a hard season):* "They rang you first. Not me. You noticed that?"

**Expressions.** neutral, smiling, thoughtful (already in the game); tired, stern (**new**: the slots are wired into the harder scenes and fall back to her neutral portrait until the art arrives; the ChatGPT prompt is in the project files as `MARG_TIRED_STERN_PROMPT.md`).

### The player (no portrait)

**Decided by Will, 29 November 2026**, as suggested, with Sydney as the city.

The player is Marg's grandchild, named by the player. They grew up partly on the place and partly in Sydney after their parents split, with school holidays on the farm. They have spent the last ten years in Sydney in a sensible job. They came home for Pat's funeral four years ago and not since. They came back after the fire because Marg rang and asked, which she has never done before. They intend to stabilise the farm, sort out the insurance and probably sell. The story is whether they change their mind, and what "honouring the family" turns out to mean.

Where it shows in story mode: Marg's opening ("You've still got the city on you"), the old Sydney office ringing the house at next summer with the job held open, Gus asking the player to talk to Nick about his Sydney job offer, and Gran's notes (the Sydney number on the phone, the order of service from the funeral, the Sydney mail put away with Pat's things if they stay).

### Tom Riley (`tom`), farmhand and stockman

**Age** 34. **Lives** in the workers' cottage on Kurrajong Downs.

**Role and livelihood.** Has worked Kurrajong Downs for nine years, first for Pat and then, in practice, for nobody. Runs the stock, the shearing, the fences and the bore runs. Paid award plus a bit, plus the cottage. Grew up on a place out past Yarran that his family lost in the millennium drought.

**Traits.**
- *Quietly competent.* Good with sheep, dogs and machinery, careful in a fire. Does the job before he is asked.
- *Proud and guarded.* Hates being thanked in public and hates being overlooked more.
- *Loyal to the place more than the family.* His loyalty was to Pat and to the land; the player has to earn it.

**Concerns.** That the grandchild has come home to sell the place out from under him. That after nine years he will be told what to do by someone who does not know which bore is which. His back. Whether there is any future for someone like him in the district.

**What he remembers.** That he held the place together through the January fire while the family was elsewhere: he moved the ewes to the creek flats, saved the woolshed and lost the machinery shed. That Pat promised him "a share one day" and never wrote it down.

**Trust, reciprocity and free-riding.**
- *Trust:* Starts low and guarded. Rises when the player asks his advice and then actually uses it, or credits him to others. Drops sharply if the player takes his work as their own or makes decisions about the stock without him.
- *Reciprocity:* Works long hours without being asked and expects the same respect back in pay, time off and honesty. The existing wage-claim event is his test of the player.
- *Free-riding:* Has no patience for neighbours who take help and never return it, and says so, sometimes in front of the neighbour.

**What he can do for you, or to you.** Higher morale and fewer injuries; his network of casual shearers and crutchers (labour at short notice); judgement in a fire. If he leaves, the player has no stockman for a season and the district hears why.

**Voice.** Few words, plain, no small talk. Calls Marg "Mrs Kelly" in front of people and "Marg" when he is upset.

**Sample lines.**
- "Mob in the Ridge paddock want shifting before Thursday. Or I can, if you'd rather."
- "Pat used to say the creek'd stop a fire. Pat never saw that one."
- "I'm not asking for a favour. I'm asking what the plan is."
- *(trust high):* "Gus's boy rang. Wants a hand crutching Saturday. Said I'd ask you, seeing it's your call now."

**Expressions.** neutral, tired, hurt, pleased, worried (already in the game).

## The neighbours

### Gus Pappas (`gus`), the doubtful neighbour, east and north across the boundary

*Rework: Gus no longer runs a vineyard. The edge country cannot carry one, and the grapes are the past he cannot let go of.*

**Age** 58. **Lives** on the Pappas place, 1,900 ha along the creek and up onto the ridge, with his wife **Eleni** (off-screen) and his son **Nick**, 24, who wants to leave.

**Role and livelihood.** Sheep and goats on the ridge country, a few cattle on the creek flats. His father Nick (the elder) came from Greece in 1962 and planted wine grapes on the creek flats on an irrigation licence; Gus sold most of the water in the millennium drought and pulled out most of the vines. Four rows of his father's old shiraz vines remain beside the house. He makes wine from them for the family, and spray drift onto those vines is what the existing drift event is about.

**Traits.**
- *Loud and generous.* Shouts first, gives his last tank of diesel later. Both are real.
- *Proud of what his family built, bitter about what it lost.* Feels the district has always treated the Pappases as newcomers after sixty years.
- *A gambler.* Takes risks most farmers would not, because playing safe did not save the vineyard.

**Concerns.** The fire took his shearing shed, 400 sheep and nine kilometres of fence. He is underinsured (see Leanne). His son wants to go to the city. He suspects the Kellys will sell up to a corporate buyer, and the trail between the two places is the first test of whether they will stay and pull their weight.

**What he remembers.** That his father lent Pat Kelly a pump in the millennium drought and it came back broken. That the Kellys never paid their half of the boundary fence in 2009. That Marg spoke up for his father at a council meeting in 1988 when nobody else would. All three, at different moments.

**Trust, reciprocity and free-riding.**
- *Trust:* Starts doubtful, wary of a city grandchild. Earned by deeds he can see from his side of the fence (the boundary fence paid for, the trailer returned, the player turning up to crutch). Spoken promises mean little to him until one is kept.
- *Reciprocity:* Strong, almost aggressive. Do him a favour and he will overpay you within the month. Fail to return one and he will tell the pub.
- *Free-riding:* He is the most likely free-rider in the district, and knows it. On the fire trail, if the player offers to pay for all of it, Gus will let them, then either be quietly grateful or resent being shown up, depending on whether the player made a show of it. If the player waits for Gus to pay, Gus waits too.

**What he can do for you, or to you.** Share labour and his old dozer at shearing and fire time. Split the fire trail repair. Back the player at the recovery committee or speak against them. Sue over spray drift (already in the game).

**Voice.** Big, warm, profane in a mild way ("bloody"), jokes when nervous. Calls the player "Kelly", though that is not their surname, which is the point.

**Sample lines.**
- "Your grandfather and me never agreed on anything except the weather, and we were both wrong about that."
- "You want to split the trail? Good. Your half starts at the gate. Mine starts when I see yours done."
- "You came Saturday. Nick said you would, I said you wouldn't. He's insufferable now."
- *(player paid for all of it without asking):* "So I owe you. Great. That's how it is now, is it?"
- *(trust low):* "Tell Marg I said hello. Tell her I'm not coming to the meeting."

**Expressions.** neutral, angry, friendly (already in the game); worried (**new**).

### Hannah Delaney (`hannah`) **new**, young farmer, south down the creek

**Age** 31. **Lives** on a leased 900 ha block south of Kurrajong Downs on the creek, with her partner **Matt** (works away in the mines, two weeks on, one off) and two kids, Ruby (8) and Jack (5), who are two of the thirteen at Yarran school.

**Role and livelihood.** Ewes and a bit of cropping on the creek flats, on a five-year lease with an option to buy. Grew up on a farm near Dubbo, studied agriculture, came to Yarran four years ago because land was cheap. Matt's wages keep them going.

**Traits.**
- *Organised and modern.* Spreadsheets, apps, soil tests; reads everything Priya sends.
- *Risk-averse since the fire.* The fire came within a kilometre of her house with the kids inside; she now plans for the worst case first.
- *Honest to the point of awkwardness.* Says what other people are thinking at meetings.

**Concerns.** Whether to take up the option to buy, or get out before the next fire. The crossing: without it the school bus runs 40 minutes longer, and if the school closes they leave. Being the only young family left.

**What she remembers.** Who came to check on her during the fire (Col, Rhonda, not the Kellys). That Marg wrote a reference for her lease.

**Trust, reciprocity and free-riding.**
- *Trust:* Judges by reliability and paperwork. Will trust the player who turns up on time and does what they wrote down.
- *Reciprocity:* Pays her share promptly and expects others to; will not chase anyone, but stops cooperating with someone who does not pay.
- *Free-riding:* The person most hurt by it on the crossing (she cannot afford to cover the shortfall) and the one most likely to name it in public.

**What she can do for you, or to you.** Organise a joint submission for a crossing grant. Share casual labour and a stock trailer. Her family staying or leaving changes the school and the district's future; she is the clearest sign of whether the district has one.

**Voice.** Quick, plain, a bit nervous; asks direct questions.

**Sample lines.**
- "I've done the numbers on the crossing. If six of us put in, it's eleven grand each. If three of us do, it doesn't happen."
- "I'm not being dramatic. I'm telling you what forty minutes on a bus does to a five-year-old."
- "If you're selling, just tell me. I'd rather know now."

**Expressions.** neutral, worried, pleased.

### Kyle Hall (`kyle`) **new**, **cultural review**, ranger on Bluebush Station to the west

**Age** 29. **Lives** on Bluebush Station, 45 minutes west on the plains.

**Role and livelihood.** Senior ranger and stockman on Bluebush Station, 30,000 ha of saltbush, mulga and sandhill country that an Aboriginal corporation bought back in 2015 and now runs for cattle, conservation and its people. He manages the fire breaks, the bores, feral animal control and a small cattle herd, and leads a team of four younger rangers. His family has lived in the district for generations; his aunt is Rhonda Hall.

**Traits.**
- *Patient and practical.* Thinks in fuel loads, wind and seasons, and in years rather than months.
- *Reserved with newcomers.* Friendly, but makes up his mind slowly. The player is a stranger, and a Kelly.
- *Funny, in a dry way, once he knows you.*

**Concerns.** The station's fire breaks join the ridge fire trail; if the trail between Kurrajong Downs and the Pappas place stays broken, a fire on the ridge can run west into Bluebush too. Being asked to come and fix other people's problems at short notice. His rangers' funding, which runs out in two years.

**What he remembers.** That the Bluebush crew came to the January fire and were thanked by the shire but not by the families whose fences they saved. That the station has asked the shire for years to grade the western end of the trail.

**Trust, reciprocity and free-riding.**
- *Trust:* Earned by turning up and by asking rather than telling. Lost by treating the station's crew as free labour.
- *Reciprocity:* Fair and exact. Help given is help returned. He will not be the one who always gives.
- *Free-riding:* The district has free-ridden on the station's fire work for years. If the player names that and pays toward the station's end of the trail, he notices.

**What he can do for you, or to you.** Bring his crew to the trail repair or to a fire. Advise on fuel loads and timing of hazard reduction (on the practical side only; see below). A long-term partner for the district's fire plan.

**Writing note.** Kyle's connection to Country, and any cultural knowledge about fire or land, is his and his community's to share, not the game's to invent. On screen he talks about the practical side (fuel, wind, breaks, timing, the station's work). If the player asks about the cultural side he can say, warmly, that that is not his to share with someone he has just met, or that the station's Elders would be the people to ask. This is truthful to how many people would respond, and it keeps the game from inventing restricted material. Do not write ceremonies, sacred sites, language words, Dreaming stories or totems for him.

**Voice.** Relaxed, measured, says less than he knows.

**Sample lines.**
- "Fire doesn't care whose fence it is. It goes where the fuel is."
- "We've asked the shire about that end of the trail since I was a junior ranger. Happy to talk, though."
- "That's a question for the old people, not me. But I'll tell you about the fuel."
- *(trust high):* "Saturday good for you? I'll bring the boys. You bring the lunch."

**Expressions.** neutral, amused, serious.

### The Carrow place (no portrait)

The neighbouring block to the north-west, 1,100 ha, empty since the Carrows walked off in the millennium drought: silvered weatherboards, a sagging verandah, a stopped windmill, a gate tied shut with wire, a pepper tree still green. **Neil Carrow** lives in Dubbo now and appears only as a voice on the phone or a letter through Craig. In story mode this block replaces "Kelly's Block" as the land that comes up for sale (see [Changes](#changes-this-implies-for-the-existing-game)). It is the district's warning of what it could become, and the player's question is whether buying it is ambition or rescue.

## The town

### Rhonda Hall (`rhonda`) **new**, **cultural review**, school bus driver and hall secretary

**Age** 61. **Lives** in Yarran, in the house she grew up in.

**Role and livelihood.** Drives the school bus on the Carrow Road run (it crosses the creek) and does the cleaning at the clinic. Secretary of the hall committee. Before that she was a shearers' cook on stations across the west for twenty years, including Kurrajong Downs in Pat's time. Aboriginal woman whose family has been in the Yarran district for generations; Kyle is her nephew.

**Traits.**
- *Warm and very direct.* Teases people she likes, which is most people.
- *A keeper of the district's memory.* She knows every family, every story, who married whom, who left and why.
- *Unbudgeable when she decides something is right.*

**Concerns.** The crossing (her bus, the kids). The school's numbers. The hall roof. Young Aboriginal people from town leaving for Dubbo because there is no work. Being asked to sit on every committee because she is the only Aboriginal woman people in the district think to ask.

**What she remembers.** Cooking for Pat's shearing teams. That Marg sat with her when her mother died. That the district never thanked the Bluebush crew. Who checked on Hannah in the fire.

**Trust, reciprocity and free-riding.**
- *Trust:* Generous by default, and she remembers family. She will trust the player because of Marg, but not forever.
- *Reciprocity:* She does a lot for nothing, and the district relies on that. If the player notices and returns it (fixes the hall roof, turns up to a working bee), she remembers.
- *Free-riding:* She calls it out with humour first, then without.

**What she can do for you, or to you.** Spread word through the district, fast. Get people to the hall for a meeting. Tell the player what is really going on.

**Writing note.** As with Kyle, keep her Aboriginal identity part of who she is, her family and her history in the district, not a theme the game explains or a source of invented cultural material.

**Voice.** Quick, funny, a bit of a storyteller, kind.

**Sample lines.**
- "I've been driving that bus over that crossing for nineteen years. It's never been this bad and nobody's come to look at it."
- "Your grandfather ate like a shearer and paid like a squatter. Your grandmother made up for both."
- "Meeting's Thursday. I've told everyone you're coming, so you'd better."

**Expressions.** neutral, laughing, stern.

### Col Fraser (`col`) **new**, captain of the Yarran volunteer bushfire brigade

**Age** 67. **Lives** in Yarran.

**Role and livelihood.** Retired shearer, now captain of the volunteer brigade for the eleventh year. The brigade has one tanker, a shed, eleven members on paper and five who turn up. Lives on the pension and odd jobs.

**Traits.**
- *Calm in a crisis, grumpy the rest of the time.*
- *Methodical.* Training nights, checklists, fuel loads walked every spring.
- *Blunt about who turns up and who doesn't.*

**Concerns.** The ridge trail (the tanker cannot get through). Members getting old. Nobody under fifty joins. The next summer.

**What he remembers.** Every fire since 1974. That on the night of the January fire he held the line at the creek with four people. Who did not answer the phone.

**Trust, reciprocity and free-riding.**
- *Trust:* Earned by turning up to training (a remembered action) and by doing your fuel reduction on time.
- *Reciprocity:* "Everyone wants the truck. Nobody wants to come to Tuesday training." The player joining the brigade is the clearest reciprocity in the game.
- *Free-riding:* He sees the whole district as free-riding on five volunteers, and he is not wrong.

**What he can do for you, or to you.** Faster and better brigade response to a fire on your place. A good word to the insurer. His readiness is a district number.

**Voice.** Gravel, short, dry. Never says please on the fire ground.

**Sample lines.**
- "Tanker can't get past the Pappas gate. If it goes up on the ridge again I'm not sending anyone down a track with no way out."
- "Training's Tuesday, seven o'clock, brigade shed. Bring boots."
- "I don't care whose fault the trail is. I care whose job it is."

**Expressions.** neutral, grim, approving.

### Shaz Doherty (`shaz`) **new**, publican of the Royal Hotel

**Age** 49. **Lives** above the pub.

**Role and livelihood.** Runs the Royal, the last pub in Yarran, with no staff in winter. Bought it nine years ago with her divorce settlement. The pub does meals, rooms for contractors and shearers, and is the district's meeting place. Also took over the post office counter when the store shut.

**Traits.**
- *Shrewd.* Knows the district's mood before anyone, and what each person drinks when it is bad.
- *Fiercely practical.* Fixed her own cool room.
- *Discreet when it matters, a gossip when it doesn't.*

**Concerns.** Thin winters. The bank closing (people won't come to town at all). Her lease of the post office counter. Being taken for granted as the district's living room.

**What she remembers.** Who drank alone after the fire. Who ran a tab and never paid it. That Gus paid everyone's tab the night after the fire.

**Trust, reciprocity and free-riding.**
- *Trust:* Neutral at first. Everyone gets one free pass with Shaz.
- *Reciprocity:* Commercial and personal at once: the player who books the pub for a committee dinner, or puts the shearers up at the Royal, gets the news first.
- *Free-riding:* Watches it happen at the bar and keeps score.

**What she can do for you, or to you.** News (early warning of an event, a buyer, a falling-out). A place to hold the meeting. What the district thinks of the player, told honestly.

**Voice.** Sharp, friendly, a bit tired. Calls everyone "darl".

**Sample lines.**
- "Gus was in last night. Said a lot. Most of it about you, darl."
- "If the bank goes, I'm next. Nobody drives forty k for a schooner."
- "You want the hall or you want the dining room? Dining room's got heating."

**Expressions.** neutral, wry, concerned.

### Mel (`mel`), farm shop manager

*Rework: Mel stays as the farm shop manager. Story mode gives her a stake in the town.*

**Age** 36. **Lives** in a rented cottage in Yarran.

**Role and livelihood.** Runs the farm shop and the stone mill (already in the game). Came from a city bakery in Adelaide after a burnout; knows flour and customers, is learning about wheat and the district.

**Traits.** *Energetic, full of plans.* *An outsider and says so.* *Good with people who don't usually like newcomers.*

**Concerns.** In story mode: the empty general store on the main street, which she wants to reopen as a store and bakery with Shaz's backing. Whether that is mad.

**What she remembers.** Who came to the shop's first open day. Who told her it would never work.

**Trust, reciprocity and free-riding.** Trusts quickly and is hurt quickly. Reciprocates with enthusiasm. Doesn't notice free-riding until someone points it out, then is furious.

**What she can do for you, or to you.** Shop sales (already in the game). In story mode, the store reopening is a possible district outcome, if the player backs her.

**Voice.** Fast, bright, a bit breathless, swears when excited.

**Sample lines.**
- "If we reopened the store, the bus kids could get a pie. That's not nothing!"
- "I'm a city girl. I know. I still think it would work."

**Expressions.** neutral, excited, concerned (already in the game).

## Business and advice

These characters already exist and mostly work as they are. In story mode they also each carry a piece of the district's fate.

### Diane Kowalski (`diane`), Rural Bank manager, Yarran branch

**Age** 55. Has run the Yarran branch through two droughts and a flood. Fair, careful, and she reads every page.

**New in story mode.** The branch is under review for closure. Diane's head office wants the farm loans managed from Dubbo. She is fighting it, quietly, with numbers: how many customers, how much lending, how few arrears. The player's farm is one of those numbers.

**Traits.** *Exact.* *Kind in private, formal in the office.* *Will not lie for anyone, including herself.*

**Trust, reciprocity and free-riding.** Trust is the farm's record: covenants met, honesty about bad news early. She remembers who rang her before they missed a payment and who let her find out. She is outside the free-riding games, but she will tell the player plainly that a shared project is a risk the bank can see.

**What she can do for you, or to you.** Lending (already in the game). If the branch closes, story mode could make lending slower and stricter.

**Sample lines.**
- "Tell me the bad news first. I'll find it anyway."
- "Head office counts accounts. I count people. We'll see who wins."

**Expressions.** neutral, concerned, stern, pleased (already in the game).

### Sunil (`sunil`), accountant, Main Street, Yarran

**Age** 44. Does the books for half the district, Gus and Hannah included. Patient with questions, impatient with shoeboxes of receipts.

**New in story mode.** Volunteer treasurer of the recovery committee. Every grant needs a budget, an acquittal and a lot of patience, and Sunil is the only one who can do them. He has more grant paperwork than paying work. He sees exactly who has paid into shared projects and who hasn't, and is too professional to say.

**Traits.** *Patient.* *Allergic to vagueness.* *Quietly devoted to the town that took his family in.* (His parents ran the Yarran newsagency in the 1990s.)

**Trust, reciprocity and free-riding.** Trusts paperwork. Will help a lot more than he is paid to for someone who keeps their books in order. Knows the numbers on free-riding better than anyone, and will show the player them if asked the right way.

**Sample lines.**
- "The grant's $80,000. The paperwork is worth about $79,000."
- "I can't tell you who hasn't paid. I can tell you the total's short by a third."

**Expressions.** neutral, pleased, concerned (already in the game).

### Leanne Ho (`leanne`), insurance broker

**Age** 47. Places cover for most farms in the district and has stood in a lot of burnt sheds.

**New in story mode.** After the January fire she knows exactly who was underinsured (Gus, badly) and who had no cover at all. She is the human face of "Can we afford to rebuild?" and "What can we do to reduce the next loss?" She can tell the player what a working fire trail and brigade do to premiums, which ties the shared project to the farm's costs.

**Traits.** *Calm.* *Honest about what the policy does not cover.* *Tired of telling families bad news.*

**Trust, reciprocity and free-riding.** Professional: she trusts records and mitigation. But she remembers who listened to her advice before the fire.

**Sample lines.**
- "The policy pays for a shed. It doesn't pay for a district."
- "A working trail and a brigade within fifteen minutes. Insurers read that as money."

**Expressions.** neutral, concerned, pleased (already in the game).

### Fiona (`fiona`), wool broker

**Age** 52. Has classed wool on every board in the valley. Knows the buyers in Melbourne by first name.

**New in story mode.** Travels the whole district and carries news between properties. She is the one who notices when someone stops shearing (a sign they are leaving) and who tells the player which neighbour is struggling.

**Traits.** *Practical.* *Warm.* *Reads a fleece and a person the same way.*

**Sample lines.**
- "Gus is shearing late this year. That's not like him. Shed's gone, and so's his confidence."
- "Your grandfather's wool was always clean. Don't you go embarrassing him."

**Expressions.** neutral, serious, pleased (already in the game).

### Craig (`craig`), stock and station agent

**Age** 63. Sells land, stock and gossip. Has a cane, a ute full of brochures and a long memory.

**New in story mode.** Handling the Carrow place sale for Neil Carrow, and has two corporate buyers sniffing around the district after the fire. He thinks the district is finished and says so cheerfully. The player can prove him wrong or sell to him.

**Traits.** *Charming.* *Commercial to the bone.* *Fond of the district in a way he would never admit.*

**Trust, reciprocity and free-riding.** He trades in information, so he trusts no one and everyone. He watches free-riding as a market signal ("when the neighbours stop chipping in, the land's for sale in three years").

**Sample lines.**
- "Corporates have been through. They like the water and they hate the people. No offence."
- "Carrow wants it gone before Christmas. Price is fair. For Carrow."

**Expressions.** neutral, pleased, serious (already in the game).

### Ray (`ray`), contractor

*Rework: in the edge country there is less crop to harvest. Ray still runs headers in November, and the rest of the year he runs a grader, a dozer and a water cart.*

**Age** 51. Runs Ray Contract Harvesting and Earthmoving from Yarran. Sleeps in the cab in November.

**New in story mode.** Ray is who quotes and does the fire trail and crossing repairs. His price depends on how many people book him together (one mobilisation instead of three), which turns the shared decision into a real number. He is also booked out until autumn by the shire, unless someone pays to jump the queue.

**Traits.** *Hard-working.* *Fair on price, strict on terms.* *Will not start a job until the money is agreed.*

**Trust, reciprocity and free-riding.** A businessman: pay on time and you are first in the queue next season. He has been stiffed before by a joint job where one party did not pay, and so wants every party signed up before he starts.

**Sample lines.**
- "One float out, one float home, three jobs in between. That's how you get it cheap."
- "I don't start till I know who's paying. Last time I did a joint job I got paid by one of them."

**Expressions.** neutral, weary, pleased (already in the game).

### Priya (`priya`), agronomist

**Age** 38. Walks every paddock with a soil probe. Will tell you what you do not want to hear.

**New in story mode.** Her advice shifts from cropping toward ground cover, saltbush, grazing pressure and recovery after fire. She pushes adaptation: keep the saltbush, rest burnt country, don't crop the western paddocks. She is the voice for "keeping the farm unchanged is not the only respectable outcome".

**Traits.** *Rigorous.* *Impatient with tradition for its own sake.* *Cares about soil more than about being liked.*

**Sample lines.**
- "Your grandfather cleared that saltbush in 1982. It's been blowing away ever since."
- "Rest the burnt paddocks one season. You'll hate me in March and thank me in spring."

**Expressions.** neutral (already in the game); concerned, pleased (**new**).

## Who knows whom

The relationships the writer can lean on. A conversation with one person can bring up any of these.

- **Marg and Gus:** fond enemies. She spoke for his father in 1988; Pat broke his father's pump in the drought. Each respects the other more than they admit.
- **Marg and Rhonda:** old friends. Rhonda cooked for Pat's shearers; Marg sat with her when her mother died.
- **Tom and Gus's son Nick:** mates. They crutch together, drink together, and Nick is Tom's way of knowing what Gus thinks.
- **Rhonda and Kyle:** aunt and nephew. She bosses him; he lets her.
- **Kyle and Col:** the station crew and the brigade work fires together and argue about the trail.
- **Hannah and Rhonda:** Rhonda drives Hannah's kids every day and checked on her in the fire.
- **Shaz and Mel:** business partners in waiting, over the store.
- **Sunil:** does the books for Gus, Hannah, the pub, the brigade and the recovery committee. Knows everything, says nothing.
- **Craig and everyone:** has sold land or stock to all of them.

## Remembered actions

A short list of named facts (`S.story.flags` in the slice plan) that conversations and outcomes can read. Each one is something the player did, not something they said. The characters that care about each are listed so the writer knows who mentions it.

| Flag | What the player did | Who remembers |
|---|---|---|
| `returned_trailer` | Returned Gus's stock trailer on time and clean | Gus, Tom |
| `kept_trailer` | Kept it past the date, or returned it damaged | Gus, Shaz (he told the pub) |
| `paid_fence_half` | Paid half of the burnt boundary fence with Gus | Gus, Marg |
| `crutched_for_gus` | Turned up to help at Gus's crutching | Gus, Tom, Nick |
| `asked_tom` | Asked Tom's advice on the stock and followed it | Tom |
| `overrode_tom` | Made a stock decision against Tom without telling him | Tom, Marg |
| `brigade_training` | Turned up to brigade training | Col, Kyle, Leanne |
| `working_bee` | Went to the hall working bee | Rhonda, Marg, Shaz |
| `promised_marg` | Made the promise to Marg | Marg |
| `broke_promise_marg` | Did something that breaks it (listed for sale, missed the meeting she asked for) | Marg, Rhonda |
| `kept_promise_marg` | Gave it until next summer and stayed, or asked for one more year | Marg, Tom |
| `sold_up` | Put the papers in front of her at next summer; the story ends with the sale | Marg, Tom |
| `asked_kyle_properly` | Asked Kyle and the station before planning their end of the trail | Kyle, Rhonda |
| `paid_crossing_share` | Paid the agreed share of the crossing | Hannah, Sunil, Rhonda |
| `paid_all_trail` | Paid for the whole fire trail | Gus (grateful or resentful), Marg, Col |
| `used_marg_influence` | Asked Marg to push the shire for a grant | Marg, Gus, Hannah |

Remembered events from before the game (the pump, the 2009 fence, the January fire) are fixed backstory, not flags.

## Cultural review

Two characters, **Kyle Hall** and **Rhonda Hall**, are Aboriginal people written as specific individuals with ordinary lives, work, family and concerns in the district. Bluebush Station is a fictional property owned by an Aboriginal corporation. Before any of this ships:

1. **Get Aboriginal input and review.** Ideally from people with a connection to inland New South Wales, paid for their time. The reviewers should be able to change names, roles, histories and lines, or remove a character.
2. **No invented cultural material.** The game does not name a nation or language group, use language words, depict ceremony, sacred sites, Dreaming stories, totems or cultural burning practice, or use Aboriginal art styles as decoration. If the reviewers want any of these included, they should come from and be approved by the relevant community.
3. **Avoid stereotype.** Neither character exists to teach the player a lesson, to be rescued or to embody "the land". Each has their own wants, humour and flaws, and can disagree with other Aboriginal characters.
4. **Portraits.** The portrait prompt describes them only as Aboriginal Australians with real, individual faces, in ordinary work clothes. Generated portraits of real communities can go badly wrong; the reviewers should see the images before they go in, and a commissioned Aboriginal artist or photographer is the better route if budget allows.
5. **The yidaki note in the slice plan's Music section applies here too.**

## Changes this implies for the existing game

For the slice thread or a later thread. Text only unless marked; none of this changes classic mode's numbers.

- `js/narrative.js` `CAST`: Marg's role becomes "Grandmother, Mayor of Yarran Shire" and her org "Kurrajong Downs"; Gus's org becomes "The Pappas place" and his blurb loses the vineyard; Ray's role becomes "Contractor"; Tom gets the surname Riley. Add `hannah`, `kyle`, `rhonda`, `col` and `shaz`.
- `js/assets.js` `CHARACTERS`: add the five new characters and the new expressions (Marg tired and stern, Gus worried, Priya concerned and pleased), then regenerate `ART_ASSET_SPEC.md`.
- `js/tutorial.js`: Marg's opening ("I've run the block next door for forty-one years") needs a grandmother version. Classic mode can take it too; it is text only.
- `js/events.js` `kelly` event ("Kelly's Block is for sale"): in story mode, the land for sale is the Carrow place. The mechanics, paddock and numbers can stay the same; the title, body and diary text change. Whether classic mode also renames it is up to Will (it is text only).
- The drift event still works: Gus's four rows of his father's old vines are what the drift hits.

## Still open

- Whether Marg is mayor (a shire) or something smaller (chair of the recovery committee only).
- Whether Hannah, Kyle, Rhonda, Col and Shaz all appear in the slice, or only some. *Suggestion:* the slice needs Marg, Tom and Gus in full; Col, Hannah and Rhonda in one scene each around the crossing and the trail; Kyle and Shaz can wait for the campaign.
- Ages, names and ethnic backgrounds are all suggestions. The district should look like a real inland town, which is more varied than most games show.
