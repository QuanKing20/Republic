# Rare-state discovery lab (branch claude/rare-state-lab-1214, on #237 430f3f38)

Tools: `tools/qa/rare/` (`situations.js`, `persona.js`, `lab.js`, `run.js`, `analyze.js`, `build-archive.js`, `audit.js`). No game file and no political weight is changed; ELX/REPX stay off, nothing is added to production code.

## Research basis (read before building)
- Go-Explore (Ecoffet, Huizinga, Lehman, Stanley, Clune, *Nature* 590, 2021; https://arxiv.org/abs/2004.12919): remember promising states, return to one, then explore from it. Used here as a snapshot archive over `tools/qa/lab/fork.js` (exact in-realm rewind).
- MAP-Elites (Mouret and Clune 2015, https://arxiv.org/abs/1504.04909): keep one elite per cell of a behaviour grid. Used for the cell key in `situations.js: cell()` and for the persona-genome archive (`build-archive.js`).
- Procedural personas (Holmgard, Green, Liapis, Togelius, IEEE Trans. Games 11(4), 2019, https://arxiv.org/abs/1802.06881): parametrised archetypal players as synthetic playtesters. Used for `persona.js` (14 genes).
- Coverage-guided fuzzing and model-based testing: the idea of scoring a run by newly reached behaviour classes rather than by pass/fail. Here the "coverage" is a vocabulary of political situations ("tokens"), not code lines. (Model-based testing is used only in the sense of an explicit model of what situations exist; not verified against a specific source.)

## Design
- **Token**: short string describing a situation met in a career, read from game state after each quarter (office changes, elections by office and margin band, government configuration, approval, cash, laws, bill outcomes, story and inbox kinds, crises, courts). `@oN` suffix = while holding office N. The ruler is the same for every arm.
- **Rare**: a token seen in fewer than 5% of calibration careers of the *existing* bots (never seen counts as rare). Calibration islands (seeds 7000+) fix the catalog and weights; probe islands (52000+) were used to tune; holdout islands (91000+) were scored once.
- **Budget**: simulated quarters (calls of `tick`, every branch included). 360 per island and arm; island = state, party, start type, base seed.
- **Arms**: `bots` (existing strategies, distinct world seeds), `personas` (fresh procedural persona per career), `qd` (personas bred from a genome archive built on calibration), `engine` (snapshot archive: 4 worlds played by personas, then Go-Explore branching with mutated personas).
- **Archive and replay**: an entry is world config + a list of persona segments (genes, quarter range); replaying from scratch reproduces the state (test `tests/rare-lab.test.js`).

## Documented simplifications
- Situations are a hand-written vocabulary; coverage of it is not coverage of all gameplay.
- Bot personas only use the same interface functions as the player; no state is edited.
- Rare is defined relative to the existing bots, so a token the bots cannot reach is "rare" by construction; that is the point of the measure.

## Results (actual, target not met)
Commands: `node tools/qa/rare/run.js --set=calib --arms=bots --islands=24` (catalog and weights), `... --set=calib --arms=personas --keep=1` then `build-archive.js` (genome archive, 57 elites in 23 cells), `... --set=holdout --arms=bots,personas,qd,engine --islands=24 --budget=360 --weights=... --prior=... --keep=1`, `node tools/qa/rare/analyze.js`. Raw records are in `qa-report/rare/` (not tracked); summaries in `rare-state-evidence/`.

Holdout, 24 unseen islands (seeds 91000+), 8,640 simulated quarters per arm, rare = under 5% of 144 calibration bot careers (392 rare tokens in the catalog):

| arm | rare tokens per island | vs existing bots (95% bootstrap over islands) | rare tokens pooled | all tokens per island |
|---|---|---|---|---|
| existing bots | 32.8 | 1.00x | 308 | 224.7 |
| procedural personas | 43.0 | **1.31x** (0.93-2.02), better on 15/24 islands | 298 | 230.2 |
| personas seeded from the genome archive (`qd`) | 42.7 | **1.30x** (0.95-1.86), 16/24 | 315 | 236.2 |
| snapshot-branching engine | 32.8 | **1.00x** (0.63-1.58), 13/24 | 276 | 211.7 |

**The target of twice the rare-state coverage was not met.** The best arm reached 1.3x per island, and pooled across all islands the arms are equal within noise (0.9x to 1.02x). Earlier tuning on 8 probe islands showed 2.8x for personas and 2.1x for the engine; that did not hold on unseen islands (small-sample selection effect), which is why the holdout was scored once, after the configuration was frozen. Branching from snapshots (Go-Explore style) did not beat simply starting more careers with different personas at 360 quarters per island. Calibrating genomes on other islands did not add to fresh personas. Wall time per arm was 1,250-1,500 s (4 workers busy, so not a clean timing).

What did differ: existing bots never take the State Senate rung (0 of 144 calibration careers reached office 3), personas do; this is the main source of the persona gain. Wins in elections: bots 69.0% (873 races), personas 65.6%, engine 67.3%.

## Gameplay audit (60 careers: 36 persona, 24 bot; 12 probe islands)
Diagnostic sweeps (`tools/qa/diag`, every 12 quarters): 0 findings, 0 crashes. Counterfactual decision probes (fork, try each option, play 4 quarters): the first signature missed relationships held on members and reported 69% of decisions as inert; that was a flaw in the instrument, shown by a direct state diff (an endorsement changes the member's relationship from +5 to -1 and writes a memory). With relationships, group standing, deals and bill carriers in the signature (second run, 5 islands, 443 decisions) 29% remain inert at four quarters, nearly all in kinds that only open a conversation (`floor`, `obj`, `hear`, `carry`: "take it up" versus "let it ride") or acknowledge a court filing (`exec`), which is expected and not a defect on its own.

**Confirmed defect (fixed): declining "Supporters urge you to run again" did nothing.** After a defeat the game opens the next seat campaign automatically (`G.run="seat"`); the prompt's "no" only printed "You stayed out of it." and the campaign went on (reproduced with persona a52000 on OH seed 52000: declined at quarter 26, back in office at quarter 31). Fix: `src/office.js` run prompt now calls `setRun("none")` unless the player already holds the nomination. Test: `tests/rare-lab.test.js` (fails without the fix, 6/7 pass; passes with it).

Other measurements (not defects, no production change): State House races won 82-86%, U.S. House 47%, Senate 50-67%, governor 63-75%, president 0 of 6; low-effort personas win 44-50% of races against 81% for high-effort ones, so campaign effort matters; idle bot wins 14%. Only 13 of 60 careers reach federal office, 21 of 60 pass no law in 60 quarters, and careers spend a mean of 20.8 of 60 quarters out of office. About half of inbox and news text repeats after numbers and names are normalised (unique ratio 0.49; worst persona 0.41). Persona genes with the strongest association with outcomes: campaign effort with highest office (+0.40) and win rate (+0.35), filing rate with laws (+0.66); no single setting dominates every outcome. These are small samples and were not used to change any weight.

## Limits
- The token vocabulary is mine; coverage of it is not coverage of all gameplay, and "rare" is relative to the existing bots.
- Holdout compares 24 islands; the interval for personas includes 1.0x.
- The "audit" runs used probe seeds, not the holdout; sample sizes are small.
