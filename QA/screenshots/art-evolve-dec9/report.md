# ART-EVOLVE-DEC9 — Executive evolution cycle

Base: `d4cc5943` on `freebuff/u1-u2-152`. Owner feedback used: gallery-v7, favorites 2, 4, 7; artwork good on 2
and 7; layout good on 7; no finals; `rejectedAll = false`. The original export bytes are not on this machine; the
record cites the published export (#65, comment 7562998122) and every shortlisted render is verified against its
1440/1920 SHA-256 pairs before any component is used (`node tools/qa/art-director/feedback.js --owner=…` →
`pack-verified`).

## What was kept, and what changed

Kept (owner-approved): the painted portraits as the page's artwork (a large portrait plate, and a portrait for
every confirmed cabinet seat), and the paper ledger typography of direction G. Changed (composition): the
record spread became a two-column morning brief — decisions and the money on the left, the cabinet as a standing
portrait ribbon on the right — with the masthead led by the portrait instead of a page title.

**Before:** direction G, `Executive|4+|dense|two|masthead`, 1,490 px tall, 13 blocks, 4 column roots.
**After:** direction J, `Executive|2|dense|two|brief`, 836 px tall, 6 blocks, 2 column roots, a niche occupied by
none of the 70 existing local designs (10 cells).

## Correction rounds (visual findings, measured)

| Finding | Change | Result |
| --- | --- | --- |
| Third memo and the money strip fell behind the app's fixed bar | Two full memos plus a one-line third matter with its real action; money moved under the decisions | 1,014 → 836 px; all actions reachable, full-page capture provided |
| Seven identical “DO” plates for acting departments | Department docket codes (EDU, HLT, TRA, LAB, HOU, COM, JUS) | Each unled department is identifiable at a glance |
| Left column ended early, page stretched by a wide footer | Record and appropriations moved into the decision column, cabinet kept as its own column | Balanced columns; no dead paper under the desk |
| Confirmed portraits were not keyboard-reachable | Portrait plate is a labelled button (Enter/Space opens the profile) | 7 focusable controls, 0 unnamed |

## Objective gates at both widths

- 1440 and 1920: 0 unnamed controls, 0 text below WCAG AA, 0 missing alt text, 0 sideways overflow, no page errors.
- The budget control moves the real model: `G.ex.bud.req.edu` 0 → 1 through the game's own `bSet`.
- Pixel change against the approved direction G: **40.82%** at 1440, **48.74%** at 1920.
- Height reduced **44%** (1,490 → 836 px).

## Files

- `before-G-1440.png`, `before-G-1920.png` — owner-liked direction G, same state (OH/D/21, president, 6 quarters).
- `candidate-J-1440.png`, `candidate-J-1920.png` — the first screen at each width.
- `candidate-J-1440-full.png`, `candidate-J-1920-full.png` — the whole page (the game scrolls inside `main.view`,
  so a viewport capture alone would hide the money strip).
- `evidence.json` — measured structure, digests, accessibility, action check.

Reproduce:

```
node tools/qa/art-director/evolve.js --dir=G --tag=before
node tools/qa/art-director/evolve.js --dir=J --tag=final
node tools/qa/art-director/archive.js --bench
```

## Independent artistic acceptance: HOLD

No Lane 2 critic artifact exists for this head (ART-CRITIC-DEC9 unreported), and this machine has no runnable
vision model (Python 3.12/3.15 lack `torch`/`transformers`; the DINOv2 weights in the local Hugging Face cache
have no interpreter). The measured gates above are developer measurements, not an independent verdict. The
candidate has **not** been certified as artistically better; `critic-handoff.md` states what an independent critic
should judge and which evidence to read.
