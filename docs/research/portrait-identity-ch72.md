# CH72: portrait identity and coverage (research note)

No external source is needed: this audits the game's own catalog. Facts below were read from `assets/portraits/index.js`, the 500 image files and live game runs (`docs/ch72/`).

## Findings
- Catalog: 100 identities x 5 age stages = 500 `.webp` files (`cast*`, `new*`, `unique*`). 52 are `g:0`, 48 are `g:2`. Skin-tone groups hold 2 to 15 identities each (smallest: `g:2 sk[2,3]` has 2, `g:0 sk[1,2]` and `g:2 sk[1,2]` have 4). Hair: 38 black, 58 brown, 2 red, 2 blond, 0 grey (grey comes from the age stage). 31 beards, 27 glasses. Image sizes vary (575x719 to 640x800).
- Exact duplicates: 0. Perceptual near-duplicates (dHash and aHash both <= 6 of 64 bits, same stage, different identity): 0. Closest pair: `cast112a`/`cast115a` (dHash 8, aHash 6). `tools/qa/ch72/library-audit.py`.
- Cause of "same face for different politicians": the default picks a face from a hash of the person's id among 1 to 6 near-equal matches and never checks whether another person already has it. Only prominent people (leaders, governor, President, justices, agency heads) are made unique (`pfAssign`). On the People tab of three careers 7 to 9 faces appear on two or more different people; across the roster the game can show (own state chambers, own federal delegation, leaders, executive, courts: 170 to 242 people) only 79 to 85 distinct faces appear (46 to 62 shared groups, one face on up to 9 people).
- A second cause: the chamber-leaders panel (`screens.js`) invented the id `name.length*7+3` for leaders without an id; that id belongs to a real person, so the leader inherited that person's face. Fixed in pilot mode (`pidSyn`, negative stable id).
- Capacity: 100 identities cannot give 170 to 242 distinct people unique faces, and the per-presentation, per-skin-tone limits make some groups exhaust sooner. This is a hard art-supply limit, not a code limit.

## Pilot rules (`src/pident.js`, opt-in)
1. A person's face is recorded in the existing optional `G.pf` map the first time they are drawn; afterwards it is only read. No save-version change; saves from before load unchanged.
2. Recording is a pure function of id, look and what is already recorded (id order within one screen). No `rnd()`, no people created; the only state it touches is `G.pf` (test-enforced).
3. The player's face (chosen `pid`, or the face the game derives for them) is reserved first.
4. Only identities that fit the person's presentation and skin tone (`pfCompatible`) are used. No free one: the person is recorded as a gap (`"-"`), drawn with the procedural painter and marked `pid-gap`. Nothing is borrowed from someone else.
5. Synthetic leaders (name only) get a stable negative id, never a real id.
6. Default off: the pilot code paths return before doing anything; `render()` output is unchanged (test-enforced).
Simplifications (deliberate): identities are never reclaimed from retired or dead people (a person who reappears must keep a face); first come, first served by when a person is first drawn, so the faces a career hands out depend on the screens the player opens.
