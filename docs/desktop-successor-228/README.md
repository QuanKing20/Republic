# Desktop successor: accepted co-sponsorship obligations and Courts corrections

Status: isolated successor on the verified desktop candidate, 2026-12-13. No merge, release or owner approval is implied.
`SAVE_VER` stays 11. Portraits, artwork and existing saves are untouched.

## Revisions

| Item | Revision |
| --- | --- |
| Verified desktop candidate (#227) | `d3a74d64ac741e4bf9cf41ed10519d45667d35ac` |
| Claude's recovery candidate (#228) | `be99989c51d27c0ea25522a9d062633f8eb6b976` |
| This successor | the commit that contains this file, branch `freebuff/desktop-successor-228` |

## What was taken from #228, and what was refused

Taken, after independent review: `src/world.js`, `src/office.js`, `src/alliance.js` (co-sponsorship ledger `G.ob`, optional saved field), `tests/cosponsor-obligations.test.js`, and the research note paragraph in
`docs/research/political-intelligence-baseline.md`. The six-career contract and the existing political-intelligence,
legislation-slice and productivity-ceiling tests pass on the successor with their fixtures unchanged.

Refused: #228's reversions of two stale QA instruments (`tools/playtest-a11y.js`,
`tools/qa/gui/interface-design.js`) and its removals of `DEVELOPMENT.md`, `docs/COMPLETION.md` and
`docs/desktop-integration-225/`. #228 is based on `37c3186b`, before those corrections and records; taking its tree
would have silently reverted them. Only the files named above were applied.

## Independent reproduction of the Courts failures

Run in a detached worktree at `be99989c`:

| Test | Base `d3a74d64` | #228 `be99989c` |
| --- | --- | --- |
| `courts-justice-workspaces.test.js` + `courts-orphan-nomination.test.js` | 21 / 21 pass | **3 fail**, not the two reported in #228 |

1. **Trial ruling (wrong assumption).** The test hard-coded `Closed: measure upheld by <judge>` for a single-judge
   ruling. On the new world the trial judge struck the measure (the model recorded `res:"struck"`), while the same
   record already accepts upheld, struck and partial in the branch above. Not a gameplay defect.
2. **Unanswered orphan, first case (quarter boundary).** The bench held 7 of 9 seats because **two justices retired in
   the final quarter** (both vacancies dated `q=208`). `ctBench()` cannot fill a retirement in the quarter it happens.
   No player nomination was waiting. Not a defect; the test required a full bench at a boundary the model does not promise.
3. **Answered orphan, second case (rejection, not stranding).** A vacancy opened at `q=207`; the nominee was rejected
   at `q=208` (`f=1`), so the seat was legitimately still empty in the next quarter. The test assumed every nomination
   is confirmed at once. Not a defect.

## A genuine defect found behind the third failure

Stepping the unanswered scenario past quarter 200 showed **seats 5 and 7 empty from `q=208` through `q=224`**
(`f` reached 5 rejections, still retrying). `ctNom` generated every NPC nominee from the chief's party and chose the
name closest to the chief, even when the confirming chamber was controlled by the other party. The rejection text
already told the player "senators are asking for a consensus pick", but no consensus pick could be generated. That
is a real long-run defect: a divided government can leave the Supreme Court permanently short.

**Correction (`src/courts.js`).** Only after the chamber has rejected **two** nominees (`v.f >= 2`), the third nominee is
a consensus pick from the confirming chamber's majority party at its median ideology, and the NPC chooses the candidate
with the best actual confirmation outlook instead of the one closest to the chief. First and second attempts are
byte-for-byte the old behaviour, which preserves both acceptance distributions:

- six mandatory careers: `accepted:true` (CA 12 modes 0-2: 4/4/4 agreements; OH 8 modes 0-2: 1/1/1);
- `tests/career-progression.test.js`: passes, including the governorship/presidency reach and replay checks;
- orphan scenario: the stranded seats fill by `q=214`, inside the six-quarter bound.

No new randomness is consumed by the choice; the fix changes which existing candidate is named and whether the seat
is filled, never the save shape.

## Test assertions corrected without weakening the guarantees

- The trial-ruling assertion now reads `c1.res`, maps it to the wording the screen must print, and still requires the
  judge's name and the absence of a fake `0–1` vote. A wrong outcome on screen or an unnamed author still fails.
- The orphan test now allows a final-quarter retirement and a rejected nominee, but still fails on: an orphaned pick,
  a vacancy older than the final quarter, a stale snapshot carried into the next quarter, a seat empty after six more
  quarters, or a vacancy that outlives its retry schedule. Six negative controls throw, including the old
  "stale bench passed as a departure" case.

## Eight interface findings corrected

Measured with `node tools/qa/qa.js gui --quick` before and after. All were low severity; no high or medium finding.

| Selector / control | Before | After |
| --- | --- | --- |
| Stories `.story-label` | 10 px | 11 px |
| Courts `.court-strip-copy .command-kicker` | 10 px | 11 px |
| Courts `.cs-stat small` | 9.5 px | 11 px |
| Justice `.justice-kpis .kp small` | 9.5 px | 11 px |
| Main menu `.title-chapters` at 420 px | 10 px | 11 px |
| Office `.shell .dossier-label` at 420 px | 10 px | 11 px |
| Office dossier ribbon at 420 px | 206.5 px tall (limit 205) after the label change | row gap 4→2 px; 205 px or less, atlas passes |
| Election night `.broadcast-brand` at 420 px (surfaced by the rerun) | 10 px | 11 px |
| Wizard `#ng-age` slider at 420 px | 270×22 px | 32 px hit area |

Rerun: **0 graphical findings** at 1280 and 420, with dialogs, tooltips, focus and misleading-number checks passing.

## Retained history and long-career storage

The 120-quarter profile warned on reconstructed JSON, but the browser stores the packed text. Corrected the metric in
`tools/qa/gui/profile.js`: it now reports both sizes and warns only when **packed** growth exceeds the 12 Ki/quarter
limit. No history is pruned.

Measured on OH/D/42, quarter 1 → 120:

| Measure | Result |
| --- | --- |
| Packed growth | 424 Ki per 100 quarters (limit 1,200) |
| Peak localStorage | 1,453,888 code units (≈2.9 MB UTF-16 against a 4 MiB conservative limit) |
| Uncompressed JSON growth | 3,268 KB per 100 quarters, retained on purpose |
| Anatomy | `pool` (people), `S` (50 states' laws), `done` (bills), `al` (almanac) — the majority |
| Exact autosave restores | 7 / 7 |
| Long tasks | 0 |
| Cold load of the final save | 45, 37, 33 ms |
| Worst tab render | 13.5 ms |

No limit was broken. Pruning people, state lawbooks or the almanac would break the "one id for life" and history
guarantees; the packed format keeps the real quota far from the measured career.

## Durable checkpoints

`tools/checkpoint.js` records branch, HEAD, dirty files and a note in `docs/CHECKPOINT.json` and `docs/CHECKPOINT.md`,
then commits that record. `--all` includes tracked work, `--push` publishes the branch, `--status` shows the current
state, and `--recover` prints a read-only worktree/branch/checkpoint map with the unsafe commands to avoid. It never
merges, rebases, resets or force-pushes, and refuses a detached HEAD or a blank note. `tests/checkpoint.test.js`
proves the status is real, recovery changes nothing, and a blank checkpoint is refused.

## Gates on this tree

| Gate | Result |
| --- | --- |
| Full regression, `node --test tests/` | **1487 / 1487 pass**, 0 fail, 0 skipped |
| Desktop acceptance, 1280×720, 1440×900, 1920×1080, 2560×1440 | **252 / 252 checks pass**, 0 failures |
| `tools/audit-m16.js` | 0 errors, 0 defects, 0 overflow |
| Six mandatory careers, `tools/qa/gui/career-interface.js` | **`accepted:true`** (CA 4/4/4, OH 1/1/1) |
| GUI sweep, `qa.js gui --quick` | **0 findings** |
| Advisor prompt and tests | 18 / 18; prompt 1,764 characters (limit 1,800) |
| Orphan nomination + career progression | 15 / 15 |
| 120-quarter browser profile | no limit broken (table above) |
| Courts/Cosponsor focused files | 24 / 24 |

## Packaged build

`node tools/package.js` on this tree: **588 files, 14,606,329 bytes**, `sha256 139f7e7b980beb4d8f82f019ceba77e51185e201a567bf716fb1a93c84c1dbbf`.
The archive keeps the spoiler-free layout (only `index.html`, `HOW_TO_PLAY.txt`, `src/` and `assets/`). The byte count and
hash differ from the #227 archive because gameplay and CSS changed, as expected.

`node tools/qa/package-acceptance.js --zip=dist/Federalis.zip --os-extract --browsers=msedge,chromium`:
**9 / 9 steps pass** — readable ZIP with the recorded hash; portable structure with every referenced file; Node
extraction with per-file CRC into a path containing a space and `ü`; the operating system's own extraction compared
byte for byte; Edge and Chromium open offline with no page, console or request errors; each starts a career, plays
eight quarters, saves, closes, reopens the same profile, loads it, and reports **quarter 8 with 1,451,192 characters
identical**.

Hosted workflow results are added to the pull-request record for the exact pushed commit; local Windows gates are not CI.

## Limits

- No merge, public release, spending or mobile work. Owner merge authority is retained.
- The successor is stacked on #227, which is stacked on #225/#223. It must not be promoted without owner approval.
- The co-sponsorship ledger is a real gameplay change from #228; its own six-career, slice and productivity evidence
  was reproduced here before integration.
- Hosted workflow results apply only to the exact pushed commit; local Windows gates are not CI.
