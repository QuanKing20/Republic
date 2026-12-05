# NPC political decision architecture (research and design note)

Status: **design written 2026-12-04; slices 1 and 2 implemented in `src/mind.js`.** Facts marked *to verify* have not been read from a primary source.

## Goal
Every NPC politician (legislators, governors, members of Congress, officials in the pool) pursues a career of their own: they hold persistent goals, weigh options by utility, respect institutional limits, plan several steps ahead, and revise when events change their circumstances. The player meets these people as rivals, allies and competitors for the same offices; nothing is guaranteed to the player and no election requirement is lowered for them.

## What real careers look like (basis for the model)
- **Progressive ambition** (J. A. Schlesinger, *Ambition and Politics*, 1966): officeholders seek the next rung; the *discrete* (serve a term and leave), *static* (make a career of one office) and *progressive* (climb) types are all common. The model therefore gives each person a career *type* derived from stored traits, not a universal drive to climb.
- **Ladder structure.** In the United States most candidates for higher office come from a short list of lower offices (state legislature, local office, House for Senate, governor or Senator for President). The game's rungs are: state House, state Senate, U.S. House, U.S. Senate, governor, President. Fine detail of how often each step is taken is *to verify* (Congressional Research Service and Ballotpedia tables) before any tuning toward real rates.
- **Risk.** Running for a higher office from a sitting seat usually means giving up the seat (not always: only when the seat is not up in the same year). Challengers weigh the chance of winning against what is lost; quality challengers wait for open seats (Jacobson's strategic-politician theory, *to verify citation details*).
- **Constraints.** Age minimums, term limits, filing windows and ballot access are law (the game already models them in `eligible`, `govCap`, `calendar.js`). The decision layer never overrides them.

## Technique: utility AI with explainable terms
Reference practice: utility-based decision making as described by Dave Mark and Kevin Dill (GDC talks, "Improving AI Decision Modeling Through Utility Theory"; Mark, *Behavioral Mathematics for Game AI*), and the weighted, scripted-value agents of Paradox's *Crusader Kings III* (ambitions, character AI) and *Victoria 3* (interest groups) as publicly documented on their wikis. These were compared as design references only; no code or content is copied.

Each candidate option (run for an office, stay, retire, seek a committee chair, back a rival, trade a vote) gets a utility `U = Σ goal_weight × expected_gain × P(success) − risk_aversion × expected_loss − cost`, with every term named and stored so it can be shown ("why") and tested. This mirrors the vote model `V()` already used for legislators: explainable terms, no flat bonuses.

## Data (all optional fields, JSON-safe, no save version bump)
- `m.gl`: persistent goals `[{k,t,w,q0}]`, `k` in `office` (target rung), `chair` (committee), `policy` (issue), `survive`, `legacy`, `revenge` (a person). Created lazily at tick time from stored traits using `hn(m.id, salt)`; **never** from `rnd()` and never during rendering.
- `m.pl`: current plan, a short list of steps `{k:"run",t:rung,from:quarter}` produced by a bounded lookahead (depth 2 over the ladder) and discarded when circumstances change (defeat, scandal, vacancy, rival).
- Traits already stored: `amb` (ambition), `loy` (loyalty), `int` (integrity), `rsk` (risk appetite), ideology and beliefs (`posOf`).

## Integration points (first slice)
1. Who runs for governor, Senate and President: `hopefuls()` uses `mdWants(m,k)` (utility above a threshold) in place of `amb > .5` gates.
2. Retirement from a chamber seat: `mdRetire(m)` replaces the flat probability in `chamberRace`, depending on age, years in office, goals, scandal and ambition for other rungs.
3. Dossier: the person's stated ambition and current plan ("Wants to run for the U.S. Senate once the seat opens") appear in the People view; text is generated from the goal, never from random flavor.
Slice 2 (implemented): `mdRival(m)` picks a primary rival (same party, same state, same target rung) and `worldTick` feuds use it before falling back to the old random pairing; `mdTie(c,sp)` adds a named goal term to NPC favor-trading (rivals for one office give each other nothing, ambitious members court senior party colleagues, sponsors who can help a climb are worth backing). Both are pure reads.
Slice 3 (implemented, 2026-12-05): strategic challengers. `mdVuln(incumbent)` (scandal, national mood against the incumbent's party, a long tenure, and for the player the public's job approval) feeds a named utility term, "The incumbent looks beatable", in `mdUtil`; `mdChallenger(ch,p,inc)` returns the best experienced member of the rung below (state House for the state Senate; state House or Senate for the U.S. House; U.S. House or state Senate for the U.S. Senate) when their own utility is high enough, and `challenger()` and `buildContest()` use it before falling back to an unknown. Basis: Jacobson's strategic-politician theory (quality challengers run against weak incumbents and wait for open seats), *citation to verify*. A national-mood term (`A national mood that favors/against their party`) makes ambition answer the economy. A popular incumbent draws no experienced challenger; an unpopular one does (tests/mind.test.js). A legislator who wins the higher seat leaves the lower one.
Remaining: event reactions through `mdEvent` beyond defeat (scandal, vacancy, crises), executive agenda setting by NPC governors from their goals, coalition formation across caucuses.
Original plan: NPC-to-NPC negotiation and coalition formation inside `worldTick` (goals decide who trades with whom), reaction to events (scandal, defeat, vacancy, crises) through `mdEvent`, executive agenda setting by NPC governors from their goals.

## Performance and determinism rules
- Profile (2026-12-04, 40 quarters, `tests/harness.js`): about 85 ms per quarter overall; autosave serialization 23 %, the legislator vote model `V` 6 %, economy about 8 %. The decision layer has a budget of 10 ms per quarter: only people who face a decision this quarter are evaluated (election year for their chamber, vacancy, leadership race), and results are cached on the person for the quarter.
- No `rnd()` in the decision layer: tie-breaks use `hn(id, quarter)`. Existing seeds change only where a decision actually differs.
- Rendering never creates goals: `mdGoalsOf(m)` is pure and only reads; `mdTick()` writes.

## Verification status
Design: written. Implementation: first slice only (see `docs/COMPLETION.md`). Real-world base rates for step probabilities: to verify. Playtest: required before marking complete.
