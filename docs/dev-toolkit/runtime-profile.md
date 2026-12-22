# Runtime profile of actual gameplay (2026-12-14)

Measured on one machine (Windows, Node v26.14.0, 16 cores, 15.4 GB RAM; Chromium from Playwright) while a natural
career was played through the game's own functions. The instruments are `tools/dev/profile-gameplay.js` (Node
harness: tick, retained heap, save and load, every screen), `tools/dev/profile-browser.js` (the same quarter in
Chromium, so layout and the real `localStorage` write are included) and `tools/dev/bench-autosave.js` (packing
stages and match-chain limits on a real 60-year save). Raw output: `qa-report/runtime/` (git-ignored).

Career: `ascender` strategy, Ohio, Democrat, seed 9001, 240 quarters (60 years).

## What a long career costs — Node harness

| Quarter | Retained heap | Saved state | Packed save | Pack | Load | Tick p50 | Tick p95 | All screens built |
|---|---|---|---|---|---|---|---|---|
| 40 | 49.9 MB | 3,211 KB | 604 KB | 209 ms | 28.5 ms | 31.0 ms | 63.8 ms | 12.2 ms |
| 80 | 65.6 MB | 4,434 KB | 826 KB | 288 ms | 31.3 ms | 33.5 ms | 79.4 ms | 13.0 ms |
| 160 | 78.7 MB | 5,520 KB | 964 KB | 372 ms | 38.6 ms | 16.2 ms | 62.6 ms | 10.5 ms |
| 240 | 93.7 MB | 6,886 KB | 1,131 KB | 431 ms | 47.8 ms | 15.4 ms | 72.8 ms | 13.3 ms |

The tick windows are not a growth curve: the quarters before 40 and 80 contain elections, which are the expensive
quarters. Comfortably a quarter does not get slower as the career lengthens. Packing and loading do: both are
proportional to the size of the world that has to be kept.

## What the player's browser pays — Chromium, same seed

| Quarter | JS heap | Tick p50 | `saveText()` | Autosave (save + pack + write) | Stored save | All screens built |
|---|---|---|---|---|---|---|
| 50 | 23.4 MB | 17.5 ms | 17.7 ms | 79.7 ms | 677 KB | 64.7 ms |
| 100 | 23.4 MB | 9.8 ms | 24.9 ms | 98.5 ms | 824 KB | 64.4 ms |
| 200 | 23.4 MB | 7.5 ms | 34.6 ms | 148.9 ms | 1,004 KB | 71.1 ms |

At 50 years the heap after a forced collection is flat, a quarter takes single-digit milliseconds, and the autosave
that runs once per advance costs about 0.15 s. Per screen at that point: Legislature 12.5 ms, Laws 8.6 ms, Elections
7.7 ms, People 7.3 ms, Energy 4.4 ms, State 4.0 ms, Justice 3.8 ms, Stories 3.6 ms, Courts 3.5 ms, Office 3.1 ms,
Economy 2.9 ms, History 2.9 ms, Executive 2.5 ms, News 2.3 ms, Draft 2.0 ms. No screen grows with age: the cost is
its own content.

## Where the saved state goes

Between quarter 40 and quarter 240 (JSON size of each top-level part of `G`): pool +2,525 KB, states +576 KB,
`al` (history and lawbook) +295 KB, archived bills +157 KB, contests +148 KB, snapshots +69 KB.

The pool at quarter 240 holds 3,358 people: 199 in office (77 KB), 1,939 long retired and already shrunk by
`prunePool` (1,233 KB), 1,281 retired but kept whole because they reached a higher office or carry a strong memory
(895 KB). Its largest fields on the shrunk records are the voting record (388 KB, capped at 120 roll calls per person
by `world.js`), the career log (192 KB, capped at 3 entries when shrunk) and the live objective (133 KB).

That distribution, plus the rule that a person keeps one id for life and is never deleted, is why the save grows
linearly with the number of politicians the world has produced. Nothing in the profile is unbounded: inbox 60, news
70, digest 40, obligations 80, history 60 per state, bills archived, memories 100 per person with the weakest dropped.

## Changes that were evaluated and rejected

- **A cheaper match chain in the packer.** The same 6.57 MB save packs in 401 ms at chain 12, 383 ms at 4, 381 ms at
  2 and 369 ms at 1, and the packed save grows from 1,132 KB to 1,566 KB. The best case saves 8% of the packing time
  for 38% more bytes and no faster load: not adopted. `pkLz` is 84% of the packing time, so the parameter is not where
  the time is.
- **Trimming retired people's voting records and objectives.** Between 2% and 7% of a 60-year save, and it would
  shorten the record the profile drawer shows for a former official. Not shipped: the collections are already capped.
- **Skipping the layout the render wrapper forces.** `snap()` (1.4-4.9 ms) costs more than building the screen
  (`render0()` 0.7-4.1 ms) because reading the scroll positions forces one layout before the page is replaced, and
  `restore()`/`hdrPad()` cost 0.14 ms or less. It is the price of keeping scroll and focus across a re-render, not
  waste inside the call.

## What was shipped instead

`tests/runtime-budget.test.js` turns the deterministic part of this profile into a guard: after 15 years of natural
play the saved state must stay between 2 and 4.8 MB, the packed autosave under 1.1 MB, the pool between 300 and 900
people, memories under 650 for the whole roster, and every self-trimming queue (inbox 60, news 70, digest 40,
obligations 80, state history 60, finished bills 80, archived bills 400, stories 80) inside its documented bound.
Those numbers are measured, not guessed, and they fail on the shape of a leak (double storage, a queue that stops
trimming, a per-quarter duplication) without failing on a slow runner: the only time bound is a 60 s ceiling for 60
quarters, against about 3 s on this machine.

## Limits

- One career, one seed, one machine, one browser build. A different strategy writes more or fewer bills; the
  structure of the growth is what the numbers describe, not the exact kilobytes.
- The Node harness builds screens against a fake DOM: its render numbers are the game's own HTML work, not layout or
  paint. The Chromium row is measured in the browser and includes both.
- `performance.memory` (used for the browser heap) is coarse and quantized; the flat 23.4 MB is a real ceiling in this
  range, not a precise measurement.
- The IndexedDB and worker autosave previews (`?storage=idb`, `?saveworker=1`) are not what ships and were not
  measured here; the default `localStorage` path was.
- No Playwright browser gate was re-run for this note: the browser profile is itself the browser evidence.
