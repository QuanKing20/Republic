# Desktop gameplay quality and career depth audit (2026-12-13)

Status: work in progress on `freebuff/desktop-successor-228`, continuing from #229 at `e6448746`.
No merge, release, spending or mobile work. `SAVE_VER` stays 11 and no saved shape changed.

## Scope and method

The audit plays the real game through the interface's own functions (the `tools/qa/play` bots, no state
edits except the labelled controlled scenarios) and reads the same screens a person reads. It covers the
state legislature, the U.S. House and Senate, governor, president, the citizen/organizer path, elections,
the campaign, the inbox and the ladder. Everything ran on the CPU; no GPU job was started.

| Probe | Command | What it answers |
| --- | --- | --- |
| Career matrix | `node tools/career-bench.js run --strategies=climber,networker,statesman,cautious,strategist --seeds=6 --q=120 --workers=4 --races=1` | 30 natural careers: offices reached, wins and losses, ladder blockers, per-race polls, exceptions |
| Screen probes | `node --test tests/election-lost-primary.test.js` and the ad-hoc career probes recorded below | what the Elections, Office and campaign screens say in each campaign phase |
| Queue and repetition | a quarter-by-quarter read of `G.inbox` over 120 quarters, three careers | open decisions, stale decisions, repeated text |
| Poll calibration | the same matrix, joined to each race's election-night share | whether the published lead converts into a win |
| Long career | `node tools/qa/gui/profile.js --q=160` | save growth, load, per-tab render, long tasks |
| Contract and holdout | `node tools/qa/gui/career-interface.js`; `node --test tests/career-holdout.test.js` | the accepted six-career contract and five held-back careers |

## Defect 1 — a lost primary was still shown as a live candidacy (fixed)

**Reproduction.** Natural career `networker VT D 161`, 2034 governor race. Stop at the quarter after the
primary (`out:"primary"`, `ph:"gen"`). Before the fix the Elections tab read:

> On the ballot: Governor — You filed for the 2034 election. Filing is behind you; the campaign below
> decides the result. … Withdraw from the race

The detail pane said "You are a declared candidate", the office card invited ballot access, and the
office grid offered "Withdraw from the race" and a "Not seeking re-election" card that would have
recorded a sit-out decision about the *next* election. The player was not on the November ballot; the
campaign object simply lives until the general election does.

**Why it matters.** It is false information at the moment a player most needs the truth, it offers a
withdrawal that withdraws nothing, and one of the offered decisions writes a real state field
(`G.me.nr`) for an election the player never decided to skip.

**Correction (`src/candidacy.js`).**
- `filedH` renders a "Not on the November ballot" card that names the party nominee, says the player
  keeps the office they hold, and offers only "Explore another office".
- `detailH` has a campaign-over branch before every filing branch. It never shows "You are a declared
  candidate" or a declaration button for a race that is over.
- `candCard` tags the office "Not on the ballot", stops offering signatures or a fee, and reports the
  primary result. `data-availability` says `off-cycle`.
- `cdView` hides the withdrawal and sit-out cards while a campaign is over, and its footer says the race
  is over instead of "Your filed campaign is still running".

The live-campaign path is unchanged and is asserted separately so the fix cannot pass by hiding the
normal case.

**Regression:** `tests/election-lost-primary.test.js` (7 tests): the false claim and the withdrawal card
are gone, the live campaign still reads as a candidacy, the losing office is not confused with another
office, the nominee's name is escaped, and the grid records no sit-out.

## Defect 2 — payroll charged for staff the interface refused to release (fixed)

**Reproduction.** In the same lost-primary state, hire a campaign manager before the primary, then lose
it. `campTick` keeps calling `hqPay` until November, but `hqHire` refused every change with "Staff
changes require an active campaign." The player paid a salary each quarter and could not stop it.

**Correction (`src/career.js`).** Releasing staff no longer needs a live race (it costs nothing and is
not campaign activity); only hiring does, and the refusal now says so. Payroll still runs until the
race resolves, as before, so the rule that staff cost money is preserved.

**Regression:** the same test file asserts the salary is charged, a new hire is refused, the release
works, and no salary is charged after it.

## Instrument defect — a poll of someone else's race was read as the player's (fixed)

The first matrix produced 18 apparent "sure-thing losses": races where the player led the last poll by
55–84% and lost. Replaying the worst case (`climber VT D 159`, U.S. House 2028, poll 84.3%) showed the
player had lost the primary: `pre.mine` was absent, so the general-election poll of the two nominees was
labelled as the player's own share. The same pattern explained all 18.

`tools/career-bench.js` now records `mine` on every poll and `res` (the player's election-night share)
on every race, so a probe can tell a lost primary from a lost general election, and can measure poll
error directly. `held` (offices held at once) and `cash` are recorded in every snapshot for the holdout.

A second instrument error appeared once `mine` was set. Twelve races still showed a 20–52 point gap between
the last poll and the result. Replaying `climber WA D 198`, governor 2044 (poll 71.9, result 19.3) showed the
player had lost the primary and petitioned onto the ballot as an **independent**: `G.en.names.I` was the player
and the result shares were D 60.6 / R 20.1 / I 19.3. The game's own campaign card already reads the
three-way share for an independent (`hq.js`: `C.ind ? p.V.I*100 : …`), and Poll Watch lists the independent
with `V.I`; only the benchmark kept reading the two-party Democratic share. It now records `ind` and uses the
independent's share, so an independent's poll is compared with the independent's result. No UI change was
needed for this one, and the replay is the evidence.

## Playtesting gap — the federal career filed nothing (fixed, no game change)

The `congress` career (a U.S. House member from the first quarter) reached 40 quarters with **16 draft attempts
and 0 filed bills**. The strategy prefixed every draft with "Federal.", which is not a parsed provision; the draft
desk correctly answered "This draft has rejected provisions" and refused to file. The game behaved as designed,
but the audit had no federal filer, so a federal legislative regression could not be seen.

`tools/qa/play/strategies.js` now drafts plain provisions; the chamber comes from the office held (`introOpts`),
not from the text. A focused test drives the federal play for eight quarters and requires at least one bill filed
in Congress with no exception.

## Measured, no defect found

### Ladder and office distribution (30 careers, 120 quarters)

| Office held at quarter 120 | Careers |
| --- | --- |
| State House | 14 |
| U.S. House | 7 |
| U.S. Senate | 3 |
| Governor | 2 |
| President | 2 |
| State Senate | 2 |

Wins over the same 30 careers: 236 State House, 20 U.S. House, 6 State Senate, 5 U.S. Senate,
11 governorships, 3 presidencies. There were 0 crashes and 0 unhandled exceptions.

The binding obstacle from the funnel (share of rung-quarters): State Senate 63% waiting for the election
window, 31% missing petition signatures; U.S. House 32% nothing blocking, 26% window, 24% filing fee;
Governor 58% window, 15% viability, 15% fee. A career that stalls is waiting for a calendar or a legal
gate it can see, not hitting a hidden wall.

### Polls and results (15 careers, 167 races, 151 usable player polls)

The last published poll before the election is compared with the player's election-night share:

| Final poll | Races | Won | Mean absolute error |
| --- | --- | --- | --- |
| below 45% | 24 | 0 (0%) | 1.9 |
| 45–50% | 18 | 4 (22%) | 1.6 |
| 50–55% | 31 | 28 (90%) | 2.0 |
| 55–60% | 29 | 29 (100%) | 1.5 |
| 60% and above | 49 | 49 (100%) | 2.4 |

Mean absolute error **1.94 points**, p90 3.9, worst 14.6 (a governor race that moved in the last quarter).
**No race was lost after leading the final poll by 8 points or more.** A candidate below 50 in the last poll
lost every time. The poll is a real estimate with a margin of error, and the result does not contradict it.

The two instrument errors above explain every apparent contradiction the first two runs reported; no vote
model was changed.

### Inbox and repetition

Three 120-quarter careers (strategist OH/D, networker CA/R, grassroots OH/D): at most 8 open decisions
at once, at most 8 in one quarter, 0 items older than eight quarters, and an average of 0.1–1.3 open
items per quarter. The inbox is not flooding and stale asks are not accumulating.

### Long career (`tools/qa/gui/profile.js --q=160`, OH/D/42, headless Chromium from `file://`)

| Measure | Result | Limit |
| --- | --- | --- |
| Quarter wait, p50 / p95 / worst | 181 / 269 / 356 ms | p95 1,000 ms |
| Simulation tick, mean / p95 | 22 / 72 ms | — |
| Autosave, mean | 153 ms (80% of the wait; 89 ms in quarters 1–40, 162 ms in 81–120) | — |
| Render, mean / worst tab | 8.2 / 41.5 ms | 400 ms |
| Packed save growth | 324 Ki code units per 100 quarters | 1,200 |
| Peak storage | 1,453,888 code units (≈2.9 MB UTF-16) | 4 MiB conservative |
| Exact autosave restores | 9 / 9 | 9 / 9 |
| Cold load of the final save | 140 / 72 / 62 ms | 3,000 ms |
| Long tasks | 2 (worst 112 ms) | — |
| Findings / warnings | 0 / 0 | 0 |

The season grows because retained history grows, as designed; the packed format keeps the store far from the
quota. The autosave, not the simulation, is what a player waits for, and it is the part that grows. No limit was
broken at 160 quarters. The 200-quarter point was not profiled in this pass and is listed as open evidence.

## New gates

- `tests/career-holdout.test.js` — five held-back careers (seeds 301–305, OH/TX/NE/KY/VT, including
  `cautious`, `chaos` and `idle`). It asserts: no exception, never two offices at once, campaign funds
  never negative, every election-night record is a win or a loss, the displayed age stays real, the
  ladder was measured, the world still elects people, and passive or noisy play is not ejected from
  every office. One test proves the one-office check reads real state (seating a second chamber raises
  it to 2), and one proves a held-back seed replays exactly.
- The accepted six-career contract is unchanged and still returns `accepted:true` (CA 4/4/4, OH 1/1/1).

## Gates on `5b6de4d3323b40d79492595e76e19aecbae1e984`

| Gate | Result |
| --- | --- |
| Full regression (`node --test "tests/*.test.js"`) | **1499 / 1499 pass**, 0 fail, 0 cancelled, 0 skipped |
| Six-career contract (`node tools/qa/gui/career-interface.js`) | **`accepted:true`** (CA 4/4/4, OH 1/1/1), revision `5b6de4d3…` |
| New tests | 12 (8 screen, 4 holdout) over the previous 1487 |
| 160-quarter profile | 0 findings, 0 warnings, no limit broken |
| Save version | 11, unchanged |

Hosted checks on this exact commit are recorded on PR #229 and in the ledgers. Local Windows results are
not CI.

## Limits

- The matrix is 30–24 careers per run, not an exhaustive search. It covers five strategies and ten
  states; it does not establish every seed.
- The controlled governor/president scenarios are deliberately minimal players; their losses are
  gameplay outcomes, not defects, and the audit does not use them as balance evidence.
- Poll calibration is measured, not tuned; this audit changes no vote model.
- Courts, justice, energy and the economy were read and exercised by the existing instrumented suites
  and the long profiles, not re-derived.
- No GPU workload was run; the owner's hardware qualification is untouched.
