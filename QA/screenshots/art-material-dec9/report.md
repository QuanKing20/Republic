# ART-MATERIAL-DEC9 — the Executive brief in mixed materials

**Lane 1 · branch `freebuff/u1-u2-152` · baseline K `baf7cadd` · screen: Executive**
Assignment: #65 comment 7567035147. Owner position recorded there: K “still looks great”, the light
background is **uncertain**, not rejected. This pass keeps K immutable and offers one coherent darker
alternative. It does **not** claim owner approval, independent artistic acceptance, production
integration, or a numeric preference score.

## Before / after (actual captures, same state, same handlers)

State A — six quarters, three matters waiting, one vacancy:

| | 1440 × 900 | 1920 × 1080 | full page |
|---|---|---|---|
| **K baseline** (cream sheet) | [before](state-A-baseline-K-1440.png) | [before](state-A-baseline-K-1920.png) | [full](state-A-baseline-K-1440-full.png) |
| **L alternative** (dark desk) | [after](state-A-candidate-L-1440.png) | [after](state-A-candidate-L-1920.png) | [full](state-A-candidate-L-1440-full.png) |

State B — the same administration after all three matters were decided through `inboxAct`:

| | 1440 × 900 | 1920 × 1080 | full page |
|---|---|---|---|
| **K baseline** | [before](state-B-K-1440.png) | [before](state-B-K-1920.png) | [full](state-B-K-1440-full.png) |
| **L alternative** | [after](state-B-L-1440.png) | [after](state-B-L-1920.png) | [full](state-B-L-1440-full.png) |

`evidence.json` carries the SHA-256 of every image, the git blob of the exact direction source, the L
stylesheet and `index.html`, and the interaction record.

## What L changes, and why

1. **Material hierarchy.** K is one continuous cream sheet with a dark mat. L makes the workspace itself
   dark (walnut board `#12100c`, rail `#0e0c09`, engraved instrument panels), and reserves parchment
   (`#f0e6d2`) for the only things that are actually documents: the three decision memoranda. The
   painted office plate stays, now 134 px with brass rules, and the type scale is tightened from K's
   5 measured steps to 3.
2. **Decision prioritization.** The queue is rendered in deadline order (stable by original order), the
   earliest matter carries a **Priority** flag and oxblood spine, the desk states “first due …”, and the
   sticky rail repeats the queue as jump links with each deadline. Queue identity, body, reasons and
   every option are unchanged.
3. **Composition and reading measure.** Each memorandum is a document: folio, title, deadline, body in a
   readable column, reasons in the margin. K's body copy ran 774 px wide; L is 476 px at 1440 (about 65
   characters) with a 232 px margin note. Actions sit directly under the text, so the first decision's
   options clear the bottom bar by **146 px** (683 vs 829).
4. **Context without losing actions.** The cabinet, performance bars, record and schedule live in a
   sticky 336 px rail (`top: 102px`, clearing the 94 px header). Every control remains a native button
   wired to the production handler; budget steps remain `bSet`.

Measured pixel change versus K on identical state: **64.60%** (A 1440), **71.67%** (A 1920), **65.83%**
(B 1440), **72.90%** (B 1920). Page height A is 2,234 px versus K's 1,995 px: the narrower measure and
the separate margin note add height, while the first viewport still carries the masthead and the whole
first decision with its actions. Length is reported, not scored.

## Verification actually run

`node tools/qa/art-director/material.js` → all contracts pass, exit 0.
`node --test tests/art-director-material.test.js` → **8/8**.

| Contract | Measured |
|---|---|
| All queued matters present, full body and reasons | 3/3; no text loss, no wrong option count |
| Every option dispatches its own `(id, option)` | **6/6** click; **6/6** K baseline unchanged |
| Labels and handlers match production `itemH` | `productionParity: true` |
| Keyboard activation | focused first option, **Enter** dispatched `(12, auto)` and resolved the item |
| Rendering purity | `saveText()` identical; queue 3→3; people unchanged |
| Real budget model | `bSet` 0 → +1 → 0 in states A and B |
| Deadline order | rendered `[12, 14, 15]` = sorted queue; 1 priority flag |
| Parchment-only-documents | 3 paper elements / **3 light surfaces**; board luminance 0.005; 3/3 dark instruments |
| Reach and occlusion | 20 controls A, 16 B, **0** failures; hit-tested at centre; 144 px trailing clearance |
| Sticky rail | position sticky, pins at **102 px**, stays in view while the desk scrolls |
| Queue jump | first jump lands its document at **114 px**, in the reading position |
| Type | body **14 px**, 3 steps (A) / 4 (B), display 40 px |
| Painted plate | 134 px, decoded, loaded; no duplicate portraits; President appears once in the shell |
| Accessibility at both widths/states | 0 low-contrast, unnamed, missing-alt, overflow or handler failures |
| Page errors | 0 |

## Defects found by looking, then fixed

- The first L capture left a large blank under two lines of body copy because actions were below the
  margin note; moving actions into the text column cut the first memo from 315 to 251 px.
- The first capture run reused 900 px height at 1920. Corrected to a real **1920 × 1080** viewport.
- The sticky rail initially pinned at `top: 0` under the 94 px header; the hit-test failed two queue
  links. It now pins at 102 px and passes.
- The empty desk still said “Decisions awaiting you”; it now reads “Decisions on your desk”, with
  “desk clear” beside it.
- Queue titles are truncated in the rail, so each link carries the full title as its `title` attribute.

## Limitations (not hidden)

- Prototype only. `src/screens.js` and the shipped Executive screen are untouched.
- Federal President only. Governor/state (`l="S"`, governor plate, state budget/orders) and observer
  (not in office) variants are not rendered by L. See `production-inventory.md`.
- Only the three state-A matters and the same administration's empty desk; no state with orders,
  litigation, probes or a signature queue is in this evidence set. One seed (`sd: 21`, Ohio).
- The rail scrolls internally at 1440 when the cabinet plus record exceed the viewport.
- **Independent artistic acceptance: HOLD.** No local vision model; Lane 2 must judge the images. This
  report is developer measurement plus visual inspection, not an independent verdict.
- No merge, spending, mobile work or owner gallery. K remains the baseline; L is a candidate.
