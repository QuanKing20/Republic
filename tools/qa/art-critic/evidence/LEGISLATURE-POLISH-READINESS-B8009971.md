# Legislature polish: independent review and readiness at `b8009971`

PR #193, head `b8009971be4504b0b65f541a7a1515ab74b67c5a`, base `1ebde8320d69b0f9a232e5fb174948ad8271f074`
(the accepted candidates of PR #189). Reviewed on 2026-12-11 from two pristine worktrees.

My runner is `tools/qa/art-critic/legislature-polish-review.js`. It boots its own fixtures in Pennsylvania, mounts
both directions into the shipped shell, measures the DOM, drives real pointer and keyboard events, and wraps `whip`,
`rnd` and `saveText`. The author's `legislature-polish.js` and its evidence file are not used. The author's own gates
were run afterwards, separately, and they pass.

Prototype sources measured (sha256):

| file | bytes | sha256 |
|---|---|---|
| `legislature.js` | 26,827 | `2533b228ea031a77ba640da1c1cba0636dc49e9720026004be130632b3b537a0` |
| `legislature-floor.css` | 21,333 | `03f515d352791566ec6152d38262ba3658251fe88a7266d4e2a068fbe6caffbc` |
| `legislature-paper.css` | 18,876 | `04e4704a2060099032d72bdd6d44d495f53a402583ae4b77a3052382d0ddd3b6` |

Protected trees are untouched: `git diff --name-only 1ebde832 b8009971 -- src index.html assets` is empty, and so is
the diff for the Executive L/L2 prototypes.

## Verdict

**Ready for opt-in production integration, with four conditions.** Not ready to merge as it stands, and nothing is
merged or activated here.

1. **The M1 room does not fit the first screen in a large chamber at 1440×900.** The drawing ends at 843px in an
   829px pane (Pennsylvania House, 203 seats; the U.S. House, 435 seats, measures the same). The author's 752px comes
   from a 99-seat Ohio fixture. Cap the plan's height or scale the hemicycle to the pane.
2. **Stack the polish on the save-integrity revision.** This base predates PR #191. My district save review on
   `b8009971` reproduces the defect exactly: record 20/24, legacy 44/49, random numbers 2/8 (transitions 42/42,
   identity 3/3, long-term 4/4). A load rewrites the player's district and forks the world at the first quarter.
3. **Compute the chamber-business projection once per quarter.** `whip()` is called six times per render and costs
   8–13 ms of a 35–41 ms render.
4. **Take the Windows line-ending fix** (PR #194, draft) or the Executive contracts fail on a normal Windows checkout.

## The 27 goals, recomputed from my own captures

26 of 27 met. The full table is in `LEGISLATURE-POLISH-REVIEW-B8009971.md`; the rows that matter:

| measurement | before | after |
|---|---|---|
| M1 order of business starts at (1440 / 1920) | 1014 / 1263px | **471 / 475px** |
| M1 seating drawing ends at (1440 / 1920) | 922 / 1171px | **843 / 977px** (1440 is 14px below the 829px fold) |
| M2 seating drawing ends at (1440 / 1920) | 947 / 961px | **531 / 546px** |
| M2 smallest type | 8.5px | **9.5px** |
| M2 orders column filled (1440 / 1920) | 51% / 50% | **81% / 81%** |
| M1 public gallery is its own composition | no | **yes** |
| Live meeting captioned (M1 / M2) | none | **«Live meeting in the chamber» / «Record of meeting»** |
| Masthead in a meeting (M1 / M2) | 100% / 100% of resting | **40% / 59%** |
| Text runs below AA | 0 | **0** |
| Clicked controls that act on the model | 14/18 | **18/18** |

Two rows are counted as met although the number moved the wrong way: M2's docket starts 16px lower at both widths
(338→354, 342→358). It is still on the first screen, but the polish did not improve it.

## My own before/after screenshots

Same fixtures, same states, 21 captures per revision at 1440×900 and 1920×1080. Share of each frame that changed
(8/255 per channel):

| capture | changed | capture | changed |
|---|---|---|---|
| rep M1 @1440 / @1920 | 28.6% / 32.0% | rep M2 @1440 / @1920 | 17.2% / 15.5% |
| U.S. Senate M1 @1440 / @1920 | 28.5% / 33.3% | U.S. Senate M2 @1440 / @1920 | 16.8% / 15.4% |
| gallery M1 @1440 / @1920 | 33.5% / 32.8% | gallery M2 @1440 / @1920 | 16.5% / 15.0% |
| meeting M1 / M2 @1440 | 39.7% / 21.9% | chair, senator, U.S. House | 27.7–28.6% / 16.8–17.1% |

The floor changes its composition; the paper keeps its layout and changes its furniture, fields and lower half. That
matches the author's 37.9% / 18.3% closely enough to confirm the claim, on different fixtures.

**Both identities are preserved.** M1 and M2 still differ over 62.9% of the 1440 frame and 68.1% at 1920 (63.2% /
68.5% before). Neither has drifted toward the other or toward the Executive reading column.

## Artistic quality and usability, from the pictures

**M1 «The Division Floor»** now reads as a room with a working desk in it. The masthead steps back, the division and
the arithmetic share one row, and the member's own orders stand beside the seating instead of under it. The
carried/not-carried verdict with the chamber's arithmetic beside it is the strongest single addition. Remaining
weaknesses:

- The seating drawing still ends 14px below the fold at 1440 in a 203- or 435-seat chamber; the well label is cut.
- The chamber-business table's projected vote is 9.5px with a tiny «/ 50»; it is the least legible thing on the page.
- The «Campaign» and «Open» pair now reads as two controls, but «Campaign» still sits inside the order header where
  the stage rail begins, so it can still be read as a stage.

**M2 «The Order Paper»** keeps the stronger institutional identity and is now the more finished sheet. The labelled
seat fields, the chamber-business section and the filled orders column fix the three things the first review named.
Remaining weaknesses:

- The chamber plan in the margin is now small: 435 seats become ~4px dots, and the «99 seats» well is a light box
  that reads as a sticker on the paper.
- «Colour the chamber by» is still a raw white native select on the cream sheet — the same defect the seat fields
  just lost.
- The legend wraps under the figure and crowds the «The numbers» heading.
- In a meeting the sheet still shows «ORDER PAPER» above the record; the caption helps, the masthead does not step
  back as far as M1's.

## Gameplay, roles and state

- **18/18 controls act on the model** by real pointer or keyboard: chamber tab, colour filter (ArrowDown+Enter),
  open and close a bill, campaign, draft, committee seat (keyboard), caucus join, meeting, gallery.
- **The numbers on the page are the model's numbers.** Seat counts and schedule slots match in all 32 captures at both
  revisions; the division tiles, majority and projection are read from the same bills.
- **Role authorization.** Out of office, both designs show the visitors' gallery with no member control. A Governor
  (out of the legislature) gets the gallery. **A President is offered «Draft a bill»** on both designs while the page
  says there is no seat: the member header is drawn for an office that holds no seat. A state senator reading the
  state Senate keeps seat requests and caucus join, which is correct.
- **Rendering is read-only.** `saveText()` is identical before and after a mount, no person or bill is created, the
  quarter does not move, and the save round-trips byte-identically (`SAVE_VER` 11).
- **The presentation does not touch the simulation.** Twelve quarters played with the page drawn each quarter produce
  a byte-identical save to twelve quarters played with no page drawn, on both designs, and the plain run is stable
  across two repeats.
- 0 page errors in 42 captures.

## Cost

Median of seven renders of the same state, render + mount, on this Windows machine:

| | before | after |
|---|---|---|
| shipped Legislature | 26.4 ms | 18.6 ms |
| M1 | 37.2 ms | **38.0 ms** |
| M2 | 40.3 ms | **34.8 ms** |
| `whip()` calls per render | 1 | **6** |
| time inside `whip()` | 2.5 ms | **13.1 / 8.6 ms** |
| `rnd()` draws during a render | 0 | **0** |

The chamber-business table is the cost: five extra `whip()` calls per render. The absolute medians move by several
milliseconds between runs (M1 measured 34.8, 40.6 and 38.0 ms after the polish in three runs; the shipped screen
moved 17.0–27.2 ms in the same sessions), so treat the milliseconds as indicative and the `whip()` count as exact.
A production integration should compute the projections once per quarter and read them from the model.

## Windows line-ending compatibility

Confirmed, and corrected on an isolated tooling branch. On a checkout with `core.autocrlf=true` (the default on
Windows), `tests/art-director-parity.test.js`, `-material` and `-refine` fail four tests on unchanged files:
`directions.js` and the two tests' own `block()` helper find a direction with `text.indexOf("\n  };\n")`, and CRLF
never matches. The block hash then also differs from the committed LF blob.

Fix on `freebuff/crlf-tooling` at `e3eea6bf` (PR #194, draft): read the prototype as LF in `directions.js` and in the
two tests. Contracts, thresholds and pinned hashes are unchanged; on an LF checkout the read is identical. Result in
the same Windows worktree: 28/28 pass (was 4 failures), and `art-director-criteria` + `art-critic` 8/8. No `src/`,
`index.html`, `assets/` or prototype file is touched.

## What the author's own gates say

Run by me on the same worktree, after my review:

- `node tools/qa/art-director/legislature-parity.js` — exit 0, `rejects []`
- `node tools/qa/art-director/legislature-polish.js` — exit 0, 27/27 rows, 14 improved
- `node --test tests/art-director-legislature.test.js` — 13/13

Their gate and mine agree on 26 of 27 goals. The disagreement is the M1 seating row, and it is a fixture difference:
their Ohio House has 99 seats and a shorter record row; my Pennsylvania House has 203 and a taller one.

## Readiness

| question | answer |
|---|---|
| Is the polish real? | Yes. 26/27 goals met on independent fixtures; 15–40% of each frame changed; both identities kept. |
| Is it usable? | Yes, with the M1 plan height fixed and the M2 margin select skinned. |
| Does it change the game? | No. Read-only render, byte-identical save, identical twelve-quarter career. |
| Does it cost too much? | It costs 6 ms on M1 and ~0 on M2, all in six `whip()` calls. Acceptable for an opt-in preview; fix before default. |
| Can it ship on this base? | No. The base predates the district save fix; stack it on `511fb2d2` first. |
| Is it activated? | No. Nothing is merged, and no setting is added by this PR. |

## Evidence

- `legislature-polish-review-b8009971.json` — every capture, measurement, interaction, role probe, cost sample,
  save comparison and image hash, for both revisions.
- `LEGISLATURE-POLISH-REVIEW-B8009971.md` — the generated receipt with the 27-row table.
- `qa-report/art-critic/legislature-polish/1ebde832/*.png` and `.../b8009971/*.png` — my 21 before and 21 after
  captures, regenerated locally.
- Run: `NODE_PATH=<playwright> node tools/qa/art-critic/legislature-polish-review.js --before=<base worktree>
  --after=<head worktree>`.
