# Legislature integration blockers: fixed and measured at `1926d740`

Follow-up to the independent review of PR #193 (`LEGISLATURE-POLISH-READINESS-B8009971.md`). This pass fixes the four
blockers the review named, on one isolated branch, and publishes before/after evidence for both compositions.

| item | revision |
|---|---|
| pilot branch `freebuff/legislature-integration`, code | `1926d740ec4ae7658d9b17dcde77bf20ac3af7b5` |
| pilot branch head (adds regenerated receipts only) | `304bf807` |
| before: the reviewed polish head | `b8009971be4504b0b65f541a7a1515ab74b67c5a` |
| Windows compatibility correction, taken whole | `e3eea6bf` (PR #194) |
| corrected save system, taken as its three source files | `9639505b` (PR #191) |
| integration candidate: pilot + save correction | `999787d7` on `freebuff/legislature-with-save` |

No production file changed on the pilot branch. The integration candidate exists only so the two trees can be
measured together; it is not a pilot commit and it is not a merge.

## What changed

1. **Seating at 1440.** The M1 card printed its seat count and filter twice: an inner caption and the planbar. The
   inner caption is gone at 1500px and below, the drawing is 512px wide and centred, and the card's own padding is
   tighter. The room now ends above the pane at 50, 100, 203 and 435 seats.
2. **The pen follows the seat, not the office.** The drafting shortcut, the "Your schedule" figure and the "slots left"
   line were offered to any office. A President and a Governor were shown a member's pen while the page said they hold
   no seat. All three now need a lawmaking seat.
3. **One projection per bill.** The figures panel and the chamber-business table projected the same live bill twice in
   every render. A render now memoises each distinct bill's projection; the numbers drawn are unchanged.
4. **The Windows correction.** `e3eea6bf` reads the Executive prototype as LF before hashing blocks, so
   `core.autocrlf=true` no longer fails four contracts. Taken whole, tests included.

## The 27 goals, recomputed on my own captures

| candidate | width | measurement | before | after | goal |
|---|---|---|---|---|---|
| M1 | 1440 | seating plan ends at | 843px | **776px** (pane 829) | met |
| M1 | 1440 | order of business starts at | 471px | 463px | met |
| M1 | 1440 | smallest type | 9.5px | 9.5px | met |
| M1 | 1440 | text runs below AA | 0 | 0 | met |
| M1 | 1920 | seating plan ends at | 977px | 977px | met |
| M2 | 1440 | seating plan ends at | 531px | 531px | met |
| M2 | 1440 | orders column filled | 81% | 81% | met |
| both | 1440 | clicked controls that act on the model | 18/18 | 18/18 | met |
| both | both | captures with a clipped block or an AA failure | 0 | 0 | met |

**27/27 goals met; no row moved the wrong way.** The other 18 rows (masthead in a meeting, gallery, captions, type at
1920, contrast at 1920) are unchanged and are listed in `legislature-polish-review-integration.json`.

Seating, every chamber my fixtures reached, at 1440 in a 829px pane:

| chamber | seats | before | after |
|---|---|---|---|
| State Senate | 50 | 857px | **791px** |
| U.S. Senate | 100 | 885px | **819px** |
| State House | 203 | 843px | **776px** |
| U.S. House | 435 | 843px | **776px** |

## The pen and the office

| role | office | before | after |
|---|---|---|---|
| President | 2 | **«Draft a bill» offered**, page says no seat | no drafting, no schedule, "you hold no seat on this chamber" |
| Governor | 1 | **«Draft a bill» offered**, page says no seat | no drafting, no schedule |
| State Senator reading the House | 3 | seat request, caucus, drafting (for their own chamber) | unchanged |
| Out of office | −1 | public gallery, no member control | unchanged |

Correction to the first review: its probe labelled its Governor fixture "President" and its President fixture
"Governor". Both offices offered the pen, so the finding stood; the labels were swapped. Both are now seated the way the
game seats them, and both are clean.

## Cost

| measure | before | after |
|---|---|---|
| `whip()` calls per M1 render | 6 | **5** |
| `whip()` calls per M2 render | 6 | **5** |
| time inside `whip()` per M1 render | 6.3 ms | 5.7 ms |
| time inside `whip()` per M2 render | 7.4 ms | 6.2 ms |
| median render + mount, M1 | 28.4 ms | 27.4 ms |
| median render + mount, M2 | 30.4 ms | 32.1 ms |
| median render, shipped screen (untouched) | 16.8 ms | 17.6 ms |

The call count is deterministic and falls by one per render. The timings are a median of seven on this Windows machine;
they moved by 2 to 7 ms between two runs of the same code, so **I do not claim a speedup**. The saving is one full
chamber scan of `vote()` per render, which is the duplicate the review found.

## Simulation state

| probe | result |
|---|---|
| render, then `saveText()` byte-identical (M1 / M2) | yes / yes |
| `loadText(saveText())` then save again byte-identical | yes |
| people, bills, quarter unchanged by a render | yes |
| `rnd()` draws during a render | 0 |
| 12 quarters with the page drawn = 12 quarters without | yes (armed and re-checked) |
| save version | 11 |

## Identity

| measure | before | after |
|---|---|---|
| M1 vs M2 at 1440 | 62.93% of the frame differs | 62.93% |
| M1 vs M2 at 1920 | 68.14% | 68.14% |
| M2 at 1440, M1 at 1920 | — | byte-identical to the accepted captures |
| frames that changed at all | — | M1 at 1440, 12.9–14.0%; the M2 public gallery at 1920, 1.0% |
| every other capture (M2 member pages, both 1920 layouts, the gallery in M1) | — | **0.00%**, byte-identical files |

The visible change is the seating card's height at 1440. The one other frame is the M2 public gallery at 1920, where the
figures lose the "Your schedule" row: a citizen has no schedule, and the gallery was printing one.

Screenshots (before/after pairs, my own fixtures, full page):

- `legislature-integration/b8009971-rep-71-M1-1440.png` · `legislature-integration/1926d740-rep-71-M1-1440.png`
- `legislature-integration/b8009971-rep-71-M2-1440.png` · `legislature-integration/1926d740-rep-71-M2-1440.png`
- `legislature-integration/b8009971-rep-71-M1-1920.png` · `legislature-integration/1926d740-rep-71-M1-1920.png`
- `legislature-integration/b8009971-obs-188-M1-1440.png` · `legislature-integration/1926d740-obs-188-M1-1440.png`
- `legislature-integration/b8009971-meet-154-M1-1440.png` · `legislature-integration/1926d740-meet-154-M1-1440.png`

## Windows compatibility

The four failures came from one line: `text.indexOf("\n  };\n")` never matches a CRLF checkout. `e3eea6bf` normalises
the prototype read in `directions.js` and in the two tests' local block helpers. On this branch, with
`core.autocrlf=true`:

| suite | result |
|---|---|
| `tests/art-director-material.test.js` | 8/8 |
| `tests/art-director-refine.test.js` | 6/6 |
| `tests/art-director-criteria.test.js` | 8/8 |
| `tests/art-director-legislature.test.js` | 13/13 |

The author's own instrument was re-run on this head: `legislature-parity.js` finished with `rejects: []`, and
`legislature-polish.js` reports `failed: []` over its 27 rows. Its receipts are regenerated in the same commit.

## The corrected save system

The pilot changes no production file, so it applies to the corrected save system without a conflict. To prove it, the
same save review was run on both trees:

| gate | pilot alone (`304bf807`) | with the save correction (`999787d7`) |
|---|---|---|
| record | 20/24 | **24/24** |
| legacy | 44/49 | **49/49** |
| rng | 2/8 | **8/8** |
| transitions | 42/42 | 42/42 |
| identity | 3/3 | 3/3 |
| longterm | 4/4 | 4/4 |
| cycling | 1/3 (pre-existing) | 1/3 (pre-existing) |

Rebuild the candidate from the pilot head with the three files that commit `9639505b` changes:

```
git switch -c legislature-with-save 304bf807
git show 9639505b -- src/campaign.js src/congress.js src/sim.js | git apply -3
```

Two gates need updating before a production merge: the pilot's `art-director-legislature` contract requires every
production file to match the evidence's base blobs, and the save correction changes three of them. Run
`LEG_BASELINE=1` and then the parity runner on the combined tree, or relax that one assertion to the save-corrected
base. I did neither, because that decision belongs to the owner.

## Remaining weaknesses

- At 1440 the colour control sits a few pixels below the pane (its top is at 806px in a 829px pane at 203 seats, and
  it is below the fold at 100 seats). The plan itself is fully visible; the control needs a short scroll, or the
  keyboard, which the review drives and passes.
- At 435 seats one mark is about 2px and its click target about 5px. That is the game's own hemicycle, unchanged; the
  prototype inherits it and does not make it worse.
- The 50/100/203/435 measurements are Pennsylvania fixtures; other states were not sampled here.
- The median render time is too noisy to claim improvement; only the duplicate call is a fact.
- A 40-quarter reload still diverges in an executive nominee's bookkeeping on both trees. It is not district, stream or
  world data, and it predates this work.

## Boundaries kept

No merge, no production file on the pilot branch, no spending, no mobile work, no touch to the Executive candidates.
The Executive prototypes and `src/` are byte-identical to `b8009971` on the pilot branch.
