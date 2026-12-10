# EXECUTIVE-L-PRODUCTION-PARITY

**Lane 1 · branch `freebuff/u1-u2-152` · Candidate L pinned at `19174101fe83857dac30255a86d7ffe95a994fb4`**
Assignment: owner-approved institutional design architecture (PR #187) → complete the Executive pilot before
replacement. This pass keeps L exactly as approved, begins the isolated implementation of the Executive
functions L did not yet carry, and builds the executable parity gate that any future replacement must pass.

It does **not** merge, replace `src/screens.js`, spend, or touch the independent critic files.

## Candidates

| | What it is | Where |
|---|---|---|
| **L** | The approved candidate. Block pinned byte-for-byte (`sha256 653b7c8e…4d11d`, 9,357 bytes) and unchanged. | `prototypes/executive.js` `X.L` |
| **L2** | L's materials and composition, extended to every Executive interaction the shipped screen offers. Role-aware: a President's reading column with a sticky register, a Governor's two-sheet spread over a register band. | `X.L2`, `executive-l2.css` |
| **LO** | The observer dossier: what a legislator sees when the office is somebody else's. No parchment, no pen, no executive action. | `X.LO` |

L is still rendered from the same source and compared in every capture. This is not a universal template:
Legislature, Courts and News get their own compositions under the shared identity (PR #187, pilot step 2).

## Evidence

`evidence.json` carries the git blob of the direction source, the L2 stylesheet and `index.html`, the
SHA-256 of every image, the shipped-control inventory read from each fixture, and every interaction.

```
node tools/qa/art-director/parity.js              # exit 0, rejects []
node --test tests/art-director-parity.test.js     # 8/8
node --test tests/art-director*.test.js           # 79/79
node tools/qa/art-director/material.js            # exit 0, K→L unchanged (64.60/71.67/65.83/72.90%)
```

| Viewport | President, three matters | Governor, four matters | Observer |
|---|---|---|---|
| 1440 × 900 | [pres-L2-1440](pres-L2-1440.png) | [gov-L2-1440](gov-L2-1440.png) | [obs-LO-1440](obs-LO-1440.png) |
| 1920 × 1080 | [pres-L2-1920](pres-L2-1920.png) | [gov-L2-1920](gov-L2-1920.png) | [obs-LO-1920](obs-LO-1920.png) |
| cleared desk | [pres-clear-L2-1440](pres-clear-L2-1440.png) | [gov-clear-L2-1440](gov-clear-L2-1440.png) | — |
| immutable L | [pres-baseline-L-1440](pres-baseline-L-1440.png) · [1920](pres-baseline-L-1920.png) | | |

Pixel change against immutable L on the same state: **16.70%** at 1440 (the masthead now stacks its five
instruments instead of crowding the byline) and **2.29%** at 1920 (L's first viewport is kept; the new desk
work is below it). L's own K→L measurements are unchanged, which is the independent proof that L was not
edited: re-running `material.js` reproduced 64.60 / 71.67 / 65.83 / 72.90%.

## Production parity: what was added, and how it is proved

The runner reads the shipped `vX()` screen in each fixture and records every handler it actually offers
(59 controls for a President, 63 for a Governor, 15 for an observer). Fourteen handler families are required;
each is either present in the candidate or explained:

| Interaction | Shipped handler | In L2 | Exercised |
|---|---|---|---|
| Choose an option on a decision | `inboxAct(id,opt)` | yes | queue −1, clicked item resolved |
| Move an appropriation by 4% | `bSet(k,±1)` | shipped `budH()` | one area changed |
| Submit / renegotiate the budget | `bSubmit()` | shipped `budH()` | state moved to talks |
| Accept a chamber demand | `bAccept(i)` | shipped `budH()` | demand list −1 |
| Sign a bill | `setAct('x<id>',1)` | shipped `sigRowH` | `G.act` = 1 |
| Veto a bill | `setAct('x<id>',0)` | shipped `sigRowH` | `G.act` = 0 |
| Nominate a head | `xNom(nid,i)` | shipped `nomH` | picks −1 |
| Staff-nominate every vacancy | `xNomAll(l)` | shipped `nomH` | picks → 0 |
| Dismiss a head | `xFire(l,id)` | roster | head cleared |
| Issue an order | `xOrder(k,a)` | order desk | orders +1, slot −1 |
| Revoke an order | `xRevoke(id)` | shipped `ordsH` | active −1 |
| Open a dossier | `openPro(id)` | portraits | `PRO` set |
| Read the courts | `tab='Courts'` | register | tab changed |
| Work the legislature | `tab='Legislature'` | register | tab changed |

**15/15 interactions pass**, each comparing the model before and after a single real click. The shipped
rail's `revealWorkspaceSection(...)` jumps are *relocated*, not copied: L2 renders those desks in place, so
the runner requires the four target sections (`signature`/`cabinet`/`budget`/`orders`) to exist and requires
a desk jump to land its target in the reading position (it lands at the top of the viewport). The runner
records this difference explicitly instead of claiming the jump exists.

**Rendering is read-only.** `saveText()` is byte-identical before and after drawing L2 for President,
Governor and observer, and no person is created by a render. Every panel is the shipped desk or a direct
read of state; the only interactive local control is the surge-area select, which redraws the prototype
rather than the page.

## The three roles are not the same screen

| | President | Governor | Observer |
|---|---|---|---|
| Title | State of the administration | State of Ohio | Governor Gus Carver |
| Plate | president-office | governor-office | portrait, no plate |
| Register | sticky right rail, pins at 102 px | static band under the desk | none |
| Decision documents | one reading column | two sheets side by side ≥1560 px | none |
| Parchment sheets | 5 (3 memos + 2 bills) | 8 (4 memos + 4 bills) | **0** |
| Executive actions | 14 handler families | 14 | **0** |

The observer's standing paragraph — “You are not in the executive branch” — is asserted by the runner, not
just written. Its only controls are the legislature and the courts, which is the work that role can do.

## Edge states, saves and long runs (second pass)

`pres-edge` and `gov-edge` are produced by the model's own constructors, not painted:

| State | How it is made | What it proves |
|---|---|---|
| State–federal dispute | `mkOrder("F", …)` for an order that applies in the state, plus the decision exec.js posts for it | The memo's "Sue the federal government" click files a real case (`G.ct.cs` +1, claim `fed`, owned) and resolves the item |
| Emergency powers | `exDisaster(G.home, "Wildfire", 4)` — the model's own disaster entry | "Declare a state of emergency" sets `G.ex.em.S`, spends the reserve, and the emergency card appears on the desk |
| Conference report | the history `conference()` writes (`conference`, `conference vote` in both chambers) | the signature paper is headed *Conference report* and says both chambers settled a compromise |
| Backlog and court setback | an agency at staffing 38, backlog 3.4 (≈41 unresolved cases), `ov` 2, the values courts.js and exec.js write | the roster shows `41 unresolved cases · 2 court setbacks · staffing 38`, which the shipped cabinet tile also shows |

Budget negotiations, without any forced request: in **6 of 6 seeds** (11–61, 40 quarters each), pressing the desk's
Submit brought back a talks state with **3 named demands**; pressing Accept answered them through the real handler
and every one of the six budgets was enacted. No demand was seeded for these runs.

Saves: seven states (President, Governor, observer, both cleared desks, both edge states) reload **byte-identically**
(`saveText` before and after a load), still render identically, and keep `SAVE_VER` 11 — the desk adds no state.

Out of office: rendering L2 hands over to the observer dossier, with 0 executive handlers, the standing sentence and
the dossier's own stylesheet (`data-exp="LO"`).

Long runs: 24 quarters of play with the desk drawn every quarter. A career ends at its election (the desk becomes the
dossier and the save still round-trips); a second run puts the player back in the office each time, so the desk itself
is drawn for 24 quarters of a moving government — no unreadable roster line, no missing decision or quiet state.

## Register and roster readability (third pass, measured)

The queue is the only way to reach a decision that is below the fold, and it was cutting the names it exists to
carry: 12 px on one line with an ellipsis (`Washington’s order: Federal ho…`) and an 8.5 px uppercase due label.

| | Before | After | Contract |
|---|---|---|---|
| Queue title | 12 px, one line, ellipsis | **12.5 px, two lines**, complete name in `aria-label` | `titleSize >= 12.5`, 0 entries without their name |
| Due label | 8.5 px, `text-transform: uppercase` | **10 px, sentence case** (`in 2 quarters`) | `dueSize >= 10`, `dueUpper === false` |
| Cabinet measurements | absent | **10.5 px** row: budget, backlog, setbacks, staffing, morale | `seatNoteSize >= 10` |
| Clamped names | 3 of 3 in the edge state | 2 of 4, both with the full name in the label | `unnamed === 0` |

## Measured

| Contract | Result |
|---|---|
| Controls reachable and hit-tested at centre | **63 / 62 / 9**, 0 failures, both widths |
| Horizontal overflow | 0 px at 1440 and 1920 |
| WCAG AA text contrast | **0** low-contrast nodes in 10 state × width measurements |
| Unnamed controls / missing alt / missing handlers | 0 / 0 / 0 |
| Parchment surfaces vs documents | 5/5, 8/8, 0/0 |
| Metadata figures on the brief | 5, matching the shipped instrument strip |
| Page scrolls; nothing below the fold is unreachable | yes (6,709 / 6,174 / 891 px) |

## Defects found here, then fixed

1. **The baseline capture was unstyled.** The first run injected only `executive.css` and the L2 stylesheet,
   so “L” was raw markup and the pixel difference measured a missing file. Fixed by loading `executive-l.css`
   for the L render; the 2.29%/16.70% figures above are from the corrected run.
2. **The shipped signature row was invisible on parchment.** `view[data-screen="Executive"] .sig-title b`
   sets a cream ink for the game's dark report surface; on L2's paper six nodes fell to 1.04–1.66:1. The
   paper now re-inks the whole row at a specificity that beats the shipped rule — 0 low-contrast nodes.
3. **The masthead crowded its instruments at 1440.** The byline and the five figures met with 18 px between
   them. Below 1520 px the instruments move to their own ruled row under the title.
4. **The lower desks had no way in.** The shipped rail jumps to budget, orders and program; L2 rendered them
   inline but offered no route. The register now carries a “The desks” list that lands each one in the
   reading position.
5. Six probe defects were in the harness itself (a serialised-function probe, a frozen page clock that made
   an image decode wait forever, three selectors that hit the wrong control, and a `find()` that read a
   historical nomination instead of the live one). Each was fixed in the runner, never by weakening the
   assertion.

## Limitations (not hidden)

- **Prototype only.** `src/screens.js`, `src/govui.js` and the shipped CSS are untouched. Production
  integration is a separate change with the full suite and a playtest.
- **One administration per role** (`sd: 21`, Ohio). The President fixture is a mid-term takeover, so six
  departments start acting; that is the state's own behaviour, and it exercises nominations. The natural
  budget cadence is measured across six seeds instead.
- The ordinary budget fixture still seeds one demand when the tally produces no holdout, so the Accept control
  exists in the screenshot; the six-seed probe needs no seeding and is the evidence that negotiations arise.
- Federal emergency power is never granted in the current model: only a state emergency is ever written
  (`E.em.S`), so `emOn("F")` is always null. The desk renders the card for whichever level holds one; the
  federal card is unreachable because the model never sets it, which is recorded rather than worked around.
- The conference fixture reproduces the state `conference()` leaves behind (both chamber votes in the history)
  rather than replaying two chamber passage votes and a conference committee; the signature handlers and the
  presentation are real, the passage is not re-simulated.
- Confirmation votes on nominees are the legislature's interaction, not the executive's; they are out of
  scope for this desk.
- **Independent artistic acceptance is still HOLD.** Freebuff 2 reviews L; this lane does not self-certify
  it. `review.js`/`preference.js` were not touched.
- No merge, no spending, no mobile work, no owner-facing gallery.
