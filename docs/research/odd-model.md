# The simulation described as an agent-based model (ODD)

This note follows the Overview, Design concepts and Details protocol (Grimm et al.; the *JASSS* discussion at
<https://www.jasss.org/23/2/7.html>) so that the political world can be inspected and compared with other models
rather than only played. Every statement below names the code that implements it; where the code and the description
differ, the code is the truth and the difference is a defect.

## 1. Purpose

Republic models a representative democracy as a set of persistent people pursuing careers inside real institutions:
a legislature with committees and floors, executives with agencies, courts with justices, and an economy that their
decisions act on. The purpose of the model is emergent political storytelling with understandable causes: a law
fails because a chair would not schedule it and the member never pressed; a career ends because a scandal moved a
primary; a party loses a chamber because the national mood turned against the White House.

The model is also used for automated playtesting: the same agents, driven by scripted strategies, measure whether the
game is winnable, productive and stable over decades.

## 2. Entities, state variables and scales

| Entity | Code | State that persists | Scale |
|---|---|---|---|
| Player | `G.me` | identity, beliefs (`pos`), record (`acc`, `vr`), schedule (`G.cap`), money (`G.cash`), memories, relations, office (`G.off`) | one person, quarters for life |
| Legislator | a member object in `G.leg`, `G.sen`, `G.USH`, `G.USS` | `ideo`, `amb`, `loy`, `int`, `rsk`, `yrs`, `cash`, `dl` (district lean, + = Democratic), `cat` (issue), `mem` (memories), `car` (career log), `vr`/`vs` (votes), `gl` (durable goals), `bot` (obstruction record) | 50 states; four chambers plus 50 state senates |
| Party leader | `G.ld[ch]` | `lead`, `min`, majority party, seats | per chamber |
| Committee | `G.cm[ch]` | chair, ranking member, membership | per chamber |
| Executive | `G.gov`, `G.prs` | identity, party, ideology, term counters, appointments | 50 governors, one President |
| Agency | `G.ex.ag` | leader, budget, staff, performance | federal and state |
| Justice | `G.ct.j` | philosophy, appointment, tenure | one court |
| Bill | `G.bills`, `G.done`, `G.arch` | sponsor, provisions `p`, per-chamber versions `ver`, stage, history, roll calls, commitments `cmt`, discharge `dp` | per chamber, quarter resolution |
| State | `G.S[st]` | unemployment, pay, poverty, housing, reserves, laws, justice, energy, economy cohorts | 50 states, quarterly |
| Nation | `G.n`, `G.F`, `G.fed` | mood, unemployment, president's party, federal ledger, independent central bank | one nation, quarterly |
| Story cast | `G.sx`, pool `G.pool` | people narrated by `stories.js`, always real ids | per story |

People keep one id for life (`retire` moves them to `G.pool`; nobody is deleted), so sponsors, votes and relationships
stay resolvable for decades.

## 3. Process overview and scheduling

One quarter (`tick`, `src/sim.js`) runs, in order:

1. `natStep` — national economy and mood.
2. For each state: disasters, scheduled law provisions (`sched`), state economy (`stepS`), history.
3. `agg` — national aggregation; `fedPolitics`, `fedStep`, `natAgg` — federal budget and Fed.
4. `procTick` (`src/congress.js`) — the legislative quarter: floor managers whip carried bills (`carryWhip`), discharge
   petitions collect signatures (`dischargeStep`), leaders schedule each chamber, committees report or stall, floor votes
   happen, conference committees reconcile, the executive signs or vetoes; then twins are merged and dead bills archived.
5. `officeTick` — the player's desk, hearings, deals, stories.
6. `econEvents`, `worldTick` (`src/world.js`) — NPC-to-NPC politics: bills are introduced (`lbills`), sponsors and
   creditors collect favors, the opposition whips the player, feuds form, caucuses read bills.
7. `exTick`, `ctTick`, `sxTick` — executive, courts, stories.
8. `campTick` — the player's campaign, then chamber elections in election quarters (`elect`), then `lbills` and the
   schedule reset (`G.cap`).

Randomness has three streams: the seeded world `rnd()`; hash-derived choices `hs`/`hn` that consume nothing (so adding a
feature does not shift other seeds); and the story stream `sxRng`. Reading functions (`V`, `termsOf`, `mdUtil`,
`incHold`, `natTide`, `willRun`, `frLine`) never draw from any of them.

## 4. Design concepts

**Objectives.** Each politician has goals derived from stored traits, never from a script (`mdGoals`, `src/mind.js`):
office (`amb`), a committee chair, a policy area, survival, legacy, and durable goals left by events (`gl`, e.g. a
comeback after a defeat).

**Decision-making.** Every decision is an explainable sum of named terms.
- Votes: `V(m,b)` in `src/office.js` — beliefs, district, party, caucus, relationship, memories, deals, faction.
- Candidacy: `mdUtil(m,k,ctx)` — appetite, goal, chance of winning (from district lean, incumbency, money, scandal),
  national mood, the cost of giving up a seat, experience, caution.
- Elections: `termsOf(C)` in `src/contest.js` — name recognition, favorability, advertising, ground game, local
  presence, endorsements, local issues, national tide, incumbent's record, experience, late deciders, turnout.
- Primary: `pScore`/`pTerms` — party standing, recognition, favorability, advertising, organization, endorsements,
  holding the seat (`incHold`), the player's record, momentum.

**Adaptation.** Members learn from failure (`learnFrom`, `m.try`), refile narrower, change strategy, and after a defeat
retain a comeback goal. Incumbents adjust to scandals; leaders lose their jobs for bottling bills (`m.bot`).

**Interaction.** Favors (`G.fav`), vote commitments (`b.cmt`), whipping, caucus stances (`b.cau`), feuds (`G.fd`),
alliances, endorsements, deals (`G.dl`), committee bargaining, discharge petitions, conference committees.

**Collectives.** Caucuses, parties, committees and leadership are aggregations with their own state; a caucus chair's
reading of a bill enters every member's vote as one named term.

**Stochasticity.** Seeded and reproducible; hash functions for per-person variation that must not disturb the stream;
election-night noise in polls only (`pollOf`).

**Observation.** The interface reads the model through pure functions and renders no new state.

## 5. Initialization

`newGame(cfg)` builds the districts (`distBuild`), the player's own district from the setup option (`safe`, `comp`,
`up`), the four chambers, the executive, the courts, the economy cohorts and the story world. Inputs: state, party,
seed, starting office or citizen, ideology, background, platform, district type.

## 6. Input

The player's actions: bills (`fileBill`), votes, meetings, deals, campaign activities, executive actions, court
appointments, story choices. No external data is read at run time.

## 7. Submodels

Economy (`economy.js`, `econ.js`, `macro.js`, `fiscal.js`), justice (`justice.js`), energy (`energy.js`), elections
(`contest.js`, `career.js`, `candidacy.js`), legislature (`congress.js`), executive (`exec.js`), courts (`courts.js`),
stories (`story.js`, `stories.js`), press and NPC politics (`world.js`), NPC decision-making (`mind.js`).

## 8. Measurable outcomes and how they are measured

| Outcome | Probe |
|---|---|
| Legislative funnel by chamber and death cause | `tools/qa/lab/congress-funnel.js` |
| NPC autonomy, laws, deals, feuds, caucuses | `tools/qa/lab/npc-audit.js` |
| Career progression under strategies | `tools/qa/lab/career-audit.js` |
| First race offered to a citizen; seat turnover | `tools/qa/lab/electoral-audit.js` |
| Election-night and long-run invariants | `tools/soak.js` |
| Save growth, reload equivalence, storage limits | `tools/qa/lab/longcareer.js`, `reload.js` |
| Player-seat browser playthrough | `tools/qa/play/career-browser.js` |

## 9. Parameter choices compared

| Parameter | Choice A | Choice B | What was measured |
|---|---|---|---|
| Incumbency in a primary | constant `+0.5` | `0.5 − 0.45 × mdVuln` | the same seeds: a scandal-hit incumbent is now beatable, a clean one is not (`tests/electoral-competition.test.js`) |
| Seat offered to a newcomer | nearest district lean, holder ignored | own open seat first (`recruitSeat`) | 0 → 12 open seats in 12 samples; 4/15 → 11/14 citizen-start elections won |
| Discharge | silent 60% rule at six quarters | Rule XV petition | NPC use measured over 48 idle quarters (`tests/discharge-petition.test.js`) |
| Whip timing | at the floor vote | at the start of the procedural quarter | 101 → 105 laws, House 24 → 32 (`docs/research/political-intelligence.md`) |
| Calendar gate | permanent press flag | press window of two quarters | a bill pressed once in 2028 is not \"live\" in 2032 |

## 10. Validation and limits

Determinism is tested (`same seed gives identical games`), saves are round-tripped and compared as JSON, and every
behaviour change carries a test that can fail. The limits that remain are listed in `docs/COMPLETION.md`: NPC-to-NPC
chamber elections do not yet use the full contest model, several institutions are simplified (readings, discharge-day
calendar, item vetoes, state legislative calendars), and long-run behaviour is validated at 30–50 years on a sample of
seeds rather than exhaustively.
