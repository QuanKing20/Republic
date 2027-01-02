# Desktop consolidation and playtest readiness (Freebuff lane, 2026-12-13)

Base: PR **#237** at `d3eab075` on `freebuff/desktop-experience-233`. Behavioural source
**`1c311c5bb`**; visible-outcome panel **`c4b821938`**; pinned evidence re-measured at
**`310625249`**. `SAVE_VER` stays 11; every added field was already optional.

No merge, release, spending, mobile or artwork work. The experimental electoral weighting stays
off (`ELX=0`). #236's NPC record experiment is not integrated.

## 1. #234 corrections integrated

The source, tests and tools of #234 (`a291a54f`, plus the badge assertion in `c55651257`) were
reviewed and applied. The lane's regenerated artwork captures were **not** taken, so Freebuff 2's
evidence and the current QA set are untouched.

- A metadata write failure after a committed save now drops the stale derived label; the next
  `slotMeta()` reads the committed payload (`src/sim.js`).
- A quota refusal keeps the pending import and states the failure before replacement
  (`src/menu.js`, `src/recovery-233.test.js`).
- Dialogs use `div.drawer` with `role="dialog"`; the page behind is inert; focus stays inside the
  election broadcast when the last report replaces its controls (`src/menu.js`, `src/ui.js`).
- Election-night regions are presentational, the winner heading has an id, and Continue is
  described by it (`src/hq.js`).
- OFFN takes an explicit game for slot labels (`src/congress.js`), so a loaded save cannot label
  itself with the live career's office.
- Tools that look for drawers (`tools/qa/gui/gui.js`, `office-audit`, `local-vision-playtest`,
  `playtest-a11y`) were updated with the markup.

Focused tests: `tests/a11y.test.js`, `tests/office-command.test.js`,
`tests/recovery-233.test.js` — 41/41 pass with the #235 ownership tests.

## 2. #235 single-writer pilot

`tools/branch-owner.js`, `docs/branch-owner.md`, the checkpoint changes and
`tests/branch-owner.test.js` are integrated. The pilot on the real lane found a true property of
the guard: this workspace is a **shallow clone**, and the guard refuses to claim a branch without
full first-parent history ("Ownership requires full branch history"). That is the documented
requirement, and it fails closed. The claim → verify → checkpoint → release sequence was therefore
exercised in the guard's own disposable full-history fixtures, including a simultaneous two-clone
race, handoff, malformed history, staged data, detached HEAD, stale remote and unknown session:
12/12 pass. `git fetch --unshallow` is the prerequisite for using it on this machine. The protocol
is cooperative: it refuses a second writer, a moved remote, a staged tree and a missing receipt,
and it never force-pushes. It changes no GitHub permission.

## 3. Story expiries a player can read

The audit had 37 story expiries over 336 quarters, all with text but often only "You let it pass."
Each now names the file and the world's own default result, for example
*You let the moment pass on “Harrow Mills reviews 900 jobs”. The company cut 120 jobs.* A file
closed by events reads *“Harrow Mills …” closed: Aftermath: Ohio unemployment 5.1%…* The
acted-then-expired case says the player acted and the rest of the deadline passed
(`src/story.js`). Three regression tests cover the default, the closed file and the headline forms.

**Where the player reads it.** The investigation found that a closed decision left the desk and
its `res` text was never rendered again; only some outcomes reached the digest. The Office
**Recently** panel now lists the latest closed decisions with their real outcome, so an expired
story or request has a visible answer. A fourth regression test covers it (`officeRecentH`).

## 4. Remaining repetitive news grammar

The largest repeat was 25 × `Ohio: <bill title>` from state law signings. It now rotates four
headline forms by lawbook id (no random draw, nothing saved). Plant construction and
commissioning rotate three forms each. Measured on the same eight careers and 336 quarters:

| Headline | Before | After |
|---|---|---|
| `<state>: <bill title>` | 25 | 0 |
| `New law in <state>: <bill title>` | 0 | 8 |
| `<state> enacts <bill title>` | 0 | 7 |
| `# in review: Ohio` (annual, by design) | 10 | 10 |
| `<name> retires` (distinct people) | 10 | 10 |

The annual review and retirement lines are one event each and remain. No other headline form
appears more than 9 times across the eight careers.

## 5. Preserved from #237

Promises judged by recorded roll calls, per-kind decision outcomes, the advance-time digest,
interest-group voices, court/congress/executive headline rotation and the History **Your word**
card are unchanged. Their tests still pass in the full suite.

## 6. Gates at `1c311c5bb`

| Gate | Result |
|---|---|
| Focused regression (a11y, office command, recovery, ownership) | 41/41 |
| Story/energy/experience regression | 58/58 |
| Full suite (`node --test tests/*.test.js`) | **1,566 / 1,566**, 0 fail |
| `audit-m16` | 0 errors, 0 defects, 0 overflow |
| 200-quarter endurance | **pass** (bounded store, byte-identical reload) |
| Desktop acceptance (1920×1080 and 2560×1440) | **128 / 128** checks, 0 failures |
| Six-career interface (`ELX=0`) | **`accepted:true`** (CA 4/4/4, OH 1/1/1) |
| Offline package acceptance | **PASS 8/8**, Chromium restart identical |
| Playable ZIP | 588 files, 14,613,890 bytes, `sha256 c2eb0382f263ffc1a1f5801f5d04e66968c4b01a5034edde6338d28f7545acab` |
| Save recovery, old package → new package | **pass**: upgrade round-trip identical (1,108,836 characters), restart, damaged import retained, quota rejected with prior save intact, broadcast focus through all 6 reports |
| Exact-blob evidence tests | 32/32 after re-measuring `evidence.json`, `resilience.json`, `gov.json` |
| Experience audit | 8 careers, 336 quarters, 0 errors, 0 unstated expiries |
| Visible outcomes | `.office-recent` read at 1440px in Chromium: the closed Water Bond vote and its real roll-call outcome are shown; 0 page errors |

## 7. Playable build and owner launcher

`node tools/package.js` writes `dist/Federalis/` and `dist/Federalis.zip` with only `index.html`,
`src` and `assets`. **`Play Federalis.cmd`** at the repository root rebuilds the package when Node
is present and opens it in the default browser; it says what to install when Node is missing. The
package holds no tests, tools, QA material or developer notes.

## 8. Limits

- Story expiries are verified through the engine and the text a player reads, not by a human
  session with the story screen open.
- The audit aggregates eight scripted careers; it is not human play.
- #236 is inert and was not measured further here.
- Owner review of `ELX` and of the consolidated candidate is still pending.
