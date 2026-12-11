# Art Director continuation checkpoint

**Latest assignment:** LEGISLATURE-M1-M2-POLISH · **Branch:** `freebuff/legislature-polish` (from `1ebde832`, the
accepted PR #189 candidates)
**Evidence:** `QA/screenshots/art-legislature/` · **Gate:** `node tools/qa/art-director/legislature-parity.js`
**Before/after:** `node tools/qa/art-director/legislature-polish.js` (reads `evidence-before.json` + `evidence.json`)

## Legislature pilot (this branch)

Two independent compositions of the shipped `vL()` screen. Neither is Executive L's desk; the approved L/L2 files
are byte-untouched and the evidence diffs `src/`, `index.html`, `assets/` and both Executive prototypes against
`8cb41169`.

- **M1 “The Division Floor”** (`prototypes/legislature-floor.css`): dark chamber, seating plan as the room, a
  four-count division board from the last recorded `b.rcl`, the numbers rail, order of business with a progression
  rail, committees, caucuses, recorded divisions, routine business.
- **M2 “The Order Paper”** (`prototypes/legislature-paper.css`): cream stock, numbered orders of the day, committee
  notices, members' notices, leadership, and a whip's margin with seats / majority / cloture / projection / slots,
  a compact division box and an engraved plan.
- Both call the game's own `hemi()` (seat clicks), `bCard()` (votes, hearings, amendments, campaign, signature ask,
  veto threat), `convoH()` (a live negotiation takes the page) and `stages()`. No new saved field, no `rnd()`, no
  person created while rendering; `LGRESET` restores deterministically for the runner.
- Out of office both become a **public gallery**: the docket, seating and record are readable; `setPcm`, `cauJoin`
  and `cauLeave` are absent.

**Verified on the committed tree**

```
node tools/qa/art-director/legislature-parity.js   # exit 0, rejects []
node --test tests/art-director-legislature.test.js # 11/11
```

`functionalGate` passes both candidates at both viewports; 0 missing gameplay handlers in 14 fixture × candidate
rows; 18/18 clicked interactions act on the model; 0 low-contrast text in 20 measurements; 0 unreachable controls;
0 px overflow; save round trip byte-identical (`SAVE_VER` 11); M1↔M2 differ 64.04% at 1440 and 69.18% at 1920.

**Traps learnt here**

- Production already owns a global `.lg` class (the chart legend, `display:flex`). A prototype root named `.lg` is
  laid out as one flex row. The roots are `.lgs lgs-M1` / `.lgs lgs-M2`.
- Two stylesheets coexisting recolour each other through shared component classes (`.lg-note`, `.lg-tile`, …). Every
  shared component selector is scoped `.lgs-M1 …` / `.lgs-M2 …`; unscoped rules look right in one candidate and
  wrong in the other (the paper's margin division turned navy until `.lg-div` was scoped).
- `document.querySelector("[data-lg]")` matches `<body>` first (the prototype writes it too); read `.lgs[data-ch]`.
- Painted portraits inside a collapsed `<details>` stay `naturalWidth 0`; `checkVisibility()` separates "not painted"
  from "broken". `decode()` can hang on a loading `file://` webp, so the measure races it and accepts intrinsic size.
- Every shipped handler calls `render()` and wipes a mounted candidate. Re-mount before reading the DOM after a
  click; read the model when the probe only needs the model.
- `HM` (the plan filter) is an `onchange`, not an `onclick`, so it never appears in an `[onclick]` inventory: the
  relocated-family list is CHV and `G.foc` only, and the runner says so.
- Fixtures need schedule slots: `G.cap` is reset by the quarter tick, so it is set after the ticks or `cauJoin`
  silently refuses and the interaction looks broken.

## Polish pass (Dec 10, `freebuff/legislature-polish`)

Owner feedback: "decent … def needs more work". The independent review's five M1 and five M2 recommendations were
turned into measured goals, not opinions. `legislature-parity.js` now records the first screen (section offsets, the
fold, the smallest painted type, seat-preference fields, column fill, gallery composition, meeting caption) and gates
the polish run on it; `LEG_BASELINE=1` writes the accepted candidates' numbers as `evidence-before.json`.

- M1's agenda moved from 920px to 377px at 1440 (1169 → 381 at 1920) by standing the docket beside the room; the
  plan ends at 752px/886px, inside the first screen. The numbers panel moved beside the division; the gallery became
  its own page; "Campaign" moved beside "Open".
- M2's furniture floor rose 8.5 → 9.5px; seat preferences are labelled fields with a drawn chevron; the orders column
  is finished with chamber business (50.5% → 75.7% filled); a meeting is captioned and the masthead steps back.
- `legislature-polish.js` recomputes 27 rows from both evidence files and exits 1 when a goal did not move; a test
  feeds it a deliberately worse candidate and requires the failure.

**Traps learnt here**

- Two stylesheets coexist, so an unscoped `.lg-verdict` or `.lg-meeting-cap` in one sheet recolours the other's
  element (dark red caption on the dark floor measured 2.2:1). Scope every shared component to `.lgs-M1` / `.lgs-M2`.
- `.lgs-M1 .lg-div` and `.lg1-recordrow .lg-div` have equal specificity; the later rule wins. Use three classes when
  resetting a component inside a new wrapper.
- The fold is `main.clientHeight`, not the window: measure section offsets against `main.view`'s top.
- A table cell's `small` inherits `display:block` from the shared table rule, which breaks "29 / 50" onto two lines;
  override it to `inline` in the projection cell.
- The chamber-business projection calls `whip()` per bill and is the main render cost; compute it once per quarter in
  any production integration.
- On a Windows checkout with `core.autocrlf=true`, the pre-existing Executive contracts (`art-director-parity`,
  `-material`, `-refine`) fail: `directions.js` finds a block by searching for `\n  };` and CRLF never matches. The
  same four fail on `1ebde832`; hosted Linux shards pass. Read the failure before attributing it to a change.

**Next**

1. Independent visual acceptance of M1/M2 at `freebuff/legislature-polish` (Freebuff 2's lane); this lane does not
   self-certify, and the owner's "needs more work" is not an approval.
2. Then, and only then, an opt-in integration candidate for the Legislature tab (adapter pattern from Executive L2)
   with the full suite and a Playwright playtest.
3. Repeat the inventory + contract pattern for Courts and News; each gets its own composition, never L recoloured.

---

# Executive checkpoint (previous assignment)

**Assignment:** EXECUTIVE-L-PRODUCTION-PARITY (Lane 1) · **Branch:** `freebuff/u1-u2-152`
**Immutable candidate:** L at `19174101fe83857dac30255a86d7ffe95a994fb4` (block `sha256 653b7c8e…4d11d`)
**Evidence:** `QA/screenshots/art-executive-parity/` · **Gate:** `node tools/qa/art-director/parity.js`

## Where this stands

Owner approved the institutional design direction in PR #187 and stated he loves Candidate L. **L is not edited.**
`X.L` is byte-identical and a test pins its block hash; re-running the K→L material gate reproduces its old pixel
numbers exactly, which is the independent proof.

Direction **L2** extends L, without changing it, to the whole shipped Executive desk:

- decision options (`inboxAct`), budget step / submit / renegotiate / accept (`bSet`, `bSubmit`, `bAccept`),
  sign and veto (`setAct`), nominations (`xNom`, `xNomAll`), dismissal (`xFire`), orders (`xOrder`, `xRevoke`),
  program (`progH`), oversight (`probesH`), emergency card, dossier (`openPro`), courts and legislature.
- The shipped rail's `revealWorkspaceSection(...)` jumps are **relocated**: L2 renders those desks inline and the
  register's “The desks” list lands them in the reading position.
- Role-aware composition: President = L's reading column + sticky register; Governor = two-sheet spread over a
  register band, titled for the state; observer (**LO**) = slate dossier, no parchment, no executive action.

## Verified

```
node tools/qa/art-director/parity.js            # exit 0, rejects []
node --test tests/art-director-parity.test.js   # 8/8
node --test tests/art-director*.test.js         # 79/79
node tools/qa/art-director/material.js          # exit 0, K→L 64.60/71.67/65.83/72.90%
```

Measured: 15/15 interactions act on the model; 14 handler families required and present; 63/62/9 controls
reachable and hit-tested with 0 failures; 0 overflow; 0 WCAG AA text failures in 10 measurements; parchment
5/5, 8/8, 0/0 documents; rendering read-only for all three roles; L→L2 pixel change 16.70% at 1440 and 2.29% at
1920 (L's first viewport preserved).

## Edge coverage (second pass)

- Roster: `budget ±x% · N unresolved cases · court setbacks · staffing · morale`, from `a.bud/bk/ov/stf/mor`.
- Conference report: folio + provenance line, decided by the bill's own `hist` (`conference vote`).
- `L2` renders `LO` when `exLv()` is null (body wears `data-exp="LO"`).
- Fixtures `pres-edge` (federal order + dispute decision + conference history) and `gov-edge` (exDisaster + an
  understaffed agency with a setback), captured at both widths.
- Probes: 6 seeds × 40 quarters of natural Submit→talks→Accept; save round-trip and render stability for 7 states;
  authorization; 24-quarter career end and 24-quarter re-appointed desk run.
- Trap: every shipped handler calls `render()`, which replaces the mounted desk. Re-mount `EXPROTO.render(dir)`
  before reading anything from the page after a click.

## Integration preflight (third pass)

- Candidate: `integration-adapter.js` wraps `window.render` once; mounts L2 only while `EXL2.on` and `tab` is
  Executive; sets `--exl2-top` from the measured header; restores focus by handler/label across remounts
  (`[onclick], a[href], button, select`).
- Judged by `tools/qa/institutional-design/contract.js`, **vendored verbatim** from PR #187
  (`chatgpt/institutional-design-contract`), including `functionalGate`.
- `node tools/qa/art-director/integration.js` → `QA/screenshots/art-executive-integration/` (production/l2 at both
  widths, `evidence.json`, `report.md`). `tests/art-director-integration.test.js` 7/7.
- Evidence traps learnt here: SVG portraits report `naturalWidth 0` (test `decode()`/`complete`); a cropped portrait
  is not clipped text; the election can end the career mid-transcript (record the hand-over, then re-appoint).
- After changing `executive.js` or `executive-l2.css`, re-run `material.js` and `parity.js` before the tests: both
  evidence files pin the source blobs.

## Open

1. **Independent artistic acceptance: HOLD.** Freebuff 2 judges L. This lane does not self-certify it.
2. **Production integration not attempted.** `src/screens.js` untouched. `production-inventory.md` lists what L2
   closes and the remaining gaps (`a.bk`/`a.ov`, conference-report signature, governor's dispute card).
3. Fixtures: one seed (21, Ohio) per role; a mid-term presidential takeover (six acting heads); budget demand
   seeded with `bSubmit`'s own object shape when the tally produced no holdout.
4. No emergency-in-force or open-case fixture in this set.

## Next session

1. Read new #65/#184/#187 reviews; apply named corrections to L2 only (never to L) and re-run `parity.js`.
2. When Lane 2 accepts, open a separate integration change for `src/screens.js`: shared semantic tokens from PR
   #187, then L2's composition in the shipped renderer, with the full suite and a Playwright playtest.
3. Legislature, Courts and News get their **own** compositions (never L recoloured); use `directions.js` and the
   inventory-derived parity pattern from this pass.
4. Record the checkpoint with the installed tool (`checkpoint --lane 1 --id executive-l-parity`).

## Notes

- `qa-report/` is gitignored; committed evidence is under `QA/screenshots/art-executive-parity/`.
- `parity.js` injects `executive.css`, `executive-l.css` **and** `executive-l2.css`. The L stylesheet is required
  for the baseline capture; without it the comparison measures a missing file (this happened once).
- `tests/art-director-material.test.js` pins the whole prototype blob, so touching `executive.js` requires
  re-running `material.js`. It was re-run and reproduced every K→L number.
- Do not put production actions in L to “fix” parity: L is the baseline. Extend L2.
