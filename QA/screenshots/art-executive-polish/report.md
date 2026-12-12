# Executive desk (preview) — the combined-candidate polish

The L2 desk accepted on the combined candidate (`b52bbe90`) was readable but not yet a page a head of government
would want open. This pass rebuilds its composition; it does not change the simulation, the opt-in, or the shipped
Executive screen.

Runner: `node tools/qa/art-director/executive-parity.js` (baseline: `EX_TREE=.visual/base-exec EX_BASELINE=1`, on a
worktree at `b52bbe90`) · Comparison: `node tools/qa/art-director/executive-polish.js` · Tests:
`node --test tests/executive-polish.test.js`.
Evidence: `evidence-before.json`, `evidence.json`, `polish.json`, `polish.md` in this folder. Captures: `before-*.png`
and `*.png`, same fixture, same seed, same widths.

## What was wrong, measured on the candidate

| Symptom | Candidate |
|---|---|
| A 134px banner, a second title block that repeated the office line, then a section head before the first decision | first option **644px** down at 1440, **557px** at 1920 |
| One option row above the fold at 1440 (both offices) | options in fold **1** (President), **1** (Governor) |
| Two headings per section, and "The pen" printed over two different instruments | 7 kickers, `the pen` ×2 |
| The Governor's memos went two-up above 1560 while the consequence panel kept its 232px column | memo body **151px** wide at 1920 — 23 estimated characters per line |
| Two signature sheets stacked full width, each with a pool of blank paper under Sign/Veto | 1-up at 1920 |
| The observer's dossier was a flat slate with no institution around it | no band, no room |
| The page itself | 5,461–5,569px tall |

## What changed

1. **One masthead instead of a banner and a second title block.** The painted room carries the paper's name, the
   holder, the office and the date; a single ruled strip under it carries the office line and the five instruments.
   The band went from 134px to 96px and the whole preamble from ~300px to ~190px, so the first decision's options
   are on the first screen in both offices and at both widths.
2. **A section head is a number on the rule, then the section's own name** (and its count on the right). The kicker
   above every title is gone — seven lines, and with them the second "The pen". The rail's index is generated from
   the same list as the sections, so it cannot skip one (it now reaches 07 · Your legislative program).
3. **The Governor's paper is the same width as the President's** (1240px), and the memo's measure is a document's
   measure (34em, 72–74 estimated characters). The two-column memo stack that squeezed a Governor's body to 151px
   is gone; the Governor keeps a different paper instead — a state letterhead over the governor's room and a
   two-column cabinet at wide screens.
4. **The pen is a spread** at 1500px and above: two bills side by side, each with its consequences beneath it,
   instead of two full-width sheets separated by blank paper.
5. **The queue, the record and the cabinet** were tightened: queue entries keep their full names, cabinet rows are
   two-up from 1300px with the department's measurements under its name (an unchanged budget is no longer printed as
   "+0%" on every row), and the order desk's surge card no longer prints its title twice or spans a select across
   the panel.
6. **Atmosphere without new assets.** A lamp glow on the plate, a paper grain and a fold shadow on memoranda and
   bills, brass rules on paper (including the shipped consequence panel's accent rule), a deeper mat and shadow, and
   a painted room behind the observer's masthead with an "Observed" stamp.
7. **Nothing invented.** No option, count, name or consequence was added or recommended: the desk renders the
   model's own options (measured: buttons = model options), and the review added no "suggested decision".

## Measured

| Role @ width | First option y | Option rows in fold | Matters named in fold | Column height | Measure (est. chars) | Document width |
|---|---|---|---|---|---|---|
| President 1440 | 644 → **472** (−26.7%) | 1 → **2** | 2 → 2 | 5461 → **4421** (−19.0%) | 72 | 1162 → 1164 |
| President 1920 | 557 → **413** (−25.9%) | 2 → 2 | 2 → **3** | 5308 → **4105** (−22.7%) | 74 | 1218 → 1220 |
| Governor 1440 | 642 → **478** (−25.5%) | 1 → **2** | 2 → **3** | 5512 → **4449** (−19.3%) | 72 | 1162 → 1164 |
| Governor 1920 | 685 → **419** (−38.8%) | 2 → **3** | 3 → **4** | 5569 → **4117** (−26.1%) | 74 | 1298 → 1220 |
| Observer 1440 | — | — | — | 895 → 1002 (its new 84px band and the court panel) | — | — |
| Observer 1920 | — | — | — | 1009 → 1009 (one screen) | — | — |

108 of 108 comparison goals pass, including: every option row above the fold, the 25% first-option goal, the 12%
height goal, the document measure between 55 and 85 characters, no repeated section name or label, no duplicate
labels, the same number of decisions and options as the candidate, 0 text nodes below AA, 0 sideways overflow, 0
unnamed controls, 0 missing handlers, and both offices' documents at the same width. All 6 view captures differ from
the candidate's (capture volume +14.3%). `tests/executive-polish.test.js` (11 tests) reads these numbers and runs a
negative control which must fail when the same evidence is compared with itself.

## Verification on the polished files

The preview's own gates were re-run on this revision, not carried over:

- `node tools/qa/art-director/integration-optin.js` — rejects `[]`, errors `[]`: shipped screen by default, the switch
  persists to `rpsSet` and mounts by real pointer, President/Governor/observer at both widths, desk acts through
  `bSet`/`setAct`/`inboxAct`/queue link/Courts, focus and column scroll restored across a re-render, quarter advance,
  office → out of office → office, save reloaded and re-saved byte-identically (1,233,490 characters), switch off
  restores the shipped screen and clears `--exl2-top`.
- `node tools/qa/art-director/optin-resilience.js` — rejects `[]`: 5/5 injected failures restored the shipped page,
  27/27 matrix (seeds 21/7/55 × OH/TX/NE × three roles), contrast over painted plates 0 below AA, keyboard reaches
  the desk controls, legislation signed and vetoed through the real path, saves 1,095,942 characters and a save after
  a law enacted 1,173,885 characters round-tripping identically.
- `node --test tests/executive-optin.test.js tests/executive-optin-resilience.test.js tests/executive-polish.test.js`
  — 33/33.

## Remaining weaknesses

1. The preview still draws the Executive tab only; the rest of the game is the shipped screens.
2. One seed and one state per role in the comparison; the resilience runner supplies the seed/state matrix for the
   interaction and contrast gates, not for these composition numbers.
3. The estimate of characters per line is a rectangle divided by a font-size factor, not a count of glyphs; it is
   used only to keep the measure in a document range.
4. The observer's dossier shows the state administration only; a federal observer is still not separately designed.
5. Contrast is measured from the rendered rectangles by the existing probe; the paper grain is a background gradient
   under the same ink, so it does not change the sampled ink/plate pair.
6. Independent acceptance of this polish is still Freebuff 2's; nothing is merged and the setting still defaults off.
