# Kurrajong Downs — Story and Experience Design Handoff

**Status:** Working creative direction from a design discussion on 28 November 2026. This is a concept handoff, not a claim that the proposed features are already implemented or a final production specification.

## Core pitch

A top-down outback sheep-farm management game about keeping a family farm alive and helping a disaster-prone rural district find a future. The player returns to the family property after a major bushfire. Their grandmother, a respected local mayor and community organiser, is still holding the town together, but needs help carrying the work forward.

The player’s choices on the farm affect neighbours and local services. The district’s condition also feeds back into the farm’s costs, access to labour, supplies, transport, services, recovery and ability to withstand the next shock.

**Player promise:** Keep the family farm going. Earn the community’s trust. Help the district prepare for what comes next.

## Story direction

- The protagonist returns to run the family sheep farm after a major bushfire, initially intending to stabilise it.
- Family ties and a promise to the grandmother give the player a personal reason to stay. Decided 29 November 2026: the promise is "Give it until next summer. If you still want to sell, I'll sign whatever you put in front of me." (see CAST.md).
- The grandmother remains capable, sharp and respected. She is not a helpless obstacle. She has knowledge, relationships and authority, but the accumulated demands of the district exceed what one person can manage.
- The protagonist gradually takes on community responsibility and earns the trust of neighbours through reliable actions, fair dealing and surviving difficult seasons alongside them.
- Use bushfire, drought and flood as meaningful pressures and turning points. Avoid making disasters constant spectacle. The emotional centre is people rebuilding, adapting and deciding what is worth preserving.
- The player should be able to honour the family legacy in different ways. Keeping the farm unchanged should not be the only morally respectable outcome.

## Game structure

Keep farm management as the main activity and the top-down view as the player’s home base. Add two complementary ways to experience the story:

1. **Farm and district management:** Run sheep, pasture, workers, equipment, repairs, cash flow and farm priorities. A district map or status view shows neighbouring farms, local services and shared infrastructure.
2. **Character conversations:** Shift to an illustrated close-up when speaking with the grandmother or a neighbour. Use deliberate pacing, expressive portraits and choices shaped by the relationship and the character’s circumstances.
3. **Short first-person story walks:** At key moments, let the player walk a small, authored route to inspect a place or complete a practical task—such as checking a damaged creek crossing or fire trail with a neighbour. These are focused story scenes, not a second open-world game.

A season can move between these views: manage the farm, notice a district problem, talk with the people involved, inspect the place, make a decision, then see the consequences in the farm and community.

## Neighbours and behavioural economics

Neighbours are independent people with different needs and priorities. The player can influence them but does not directly control them. Their response should reflect what the player has done as well as what they say.

Useful behavioural and social dynamics include:

- trust and reputation built through keeping or breaking promises;
- reciprocity and willingness to share help;
- social norms and people copying a respected local example;
- free-riding when people wait for someone else to pay for a shared benefit;
- different risk tolerance and responses to recent losses;
- resentment if a shared plan appears to favour the player’s farm.

Avoid reducing the community to one “goodness” or friendship score. Show effects in concrete outcomes: whether a shared project gets enough support, whether a local service remains viable, whether neighbours share equipment or labour, and whether people coordinate during an emergency.

Conversation choices should not be a simple “pick the flattering line to fill a meter” system. Give characters a few memorable traits, concerns and remembered events. Their trust may change because the player followed through, acted fairly or failed them—not only because of dialogue selections.

## Disasters, risk and insurance

Disaster preparation, recovery and insurance can connect the farm, the district and the character story. Players may need to understand what is covered, what costs remain out of pocket, whether mitigation is worth paying for, and whether a shared resilience project is worthwhile.

Present insurance through understandable human questions: “Can we afford to rebuild?” and “What can we do to reduce the next loss?” Insurance should be one tool among preparation, adaptation, savings and community cooperation, not a guarantee that removes risk. Any specific policy rules or real-world insurance claims should be researched before implementation.

## Character scenes and visual treatment

The desired approach is a living illustrated scene that grows from the game’s established artwork:

- On the farm map, a character can appear as a small figure near their property. Selecting or approaching them transitions into a more detailed conversation scene.
- Use subtle animation: breathing, blinking, small head movement, a few mouth poses, and occasional hand or body gestures tied to the dialogue.
- Add modest background movement such as wind in grass or leaves, dust, rain, shifting light or a slow fan.
- Keep conversations responsive through authored dialogue and game state. Characters can remember a small number of important choices and promises.
- Higgsfield or similar generated video may be used selectively for pre-rendered greetings, emotional reactions or major story moments. Use a reusable idle and a small set of prepared reactions; do not depend on live video generation during normal play. Keep longer interactive conversations in a form the game can branch and control.
- First-person scenes should be short, authored and purposeful. Their atmosphere can come from composition, sound, lighting and writing; they do not need the scale of a full first-person adventure game.

## Cultural representation

Aboriginal characters can absolutely belong in this setting. Develop each as a specific person with a grounded relationship to place, family and community rather than using Aboriginality as a generic visual style. For a character whose identity and story draw on a real Aboriginal community, seek appropriate Aboriginal input and cultural review, and avoid inventing restricted cultural material.

## Recommended first playable slice

Test the full idea in one small sequence before expanding scope:

- one playable sheep farm and one season of management;
- the grandmother as a mentor and community leader;
- one doubtful neighbouring farmer with a distinct need and personality;
- one conversation whose choices reflect prior actions;
- a short walk to inspect a damaged fire trail or crossing;
- one shared repair or resilience decision;
- a visible result for the farm, the neighbour and the district.

A broader campaign could later span five years and include several neighbours, a cooperative or local committee, and changing hazards. First prove that the farm and community layers reinforce each other.

## Decisions still open

This discussion established a working direction, not every detail. Decided since (see CAST.md): the protagonist is Marg's grandchild, ten years in Sydney, home after the fire; the promise is a one-year trial until next summer. Still to decide: the grandmother’s formal role and transition of responsibility; the district’s geography and name; the neighbours and their livelihoods; the frequency and sequence of disasters; the insurance mechanics; and the technical scope of first-person scenes and generated-video use.

## Handoff for implementation

Treat this file as creative direction for future planning. When development resumes, first inspect the existing game, code, artwork and documentation. Preserve established strengths and architecture where possible. Recommend a contained vertical slice before proposing a large rewrite or expanding the feature set.
