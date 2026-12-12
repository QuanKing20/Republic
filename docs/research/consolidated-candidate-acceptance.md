# Consolidated candidate: cross-browser save acceptance and long careers

Acceptance measurement of the frozen consolidated candidate (PR #204) on Chromium, Firefox and WebKit, on the
default `localStorage` path and on the opt-in IndexedDB path (`?storage=idb`), at 200 and 400 quarters of play.

## Target

| Item | Value |
|---|---|
| Candidate | PR #204, `claude/project-thread-vwdema` |
| Revision measured | `7bcdea6c06f2eafc04cd1d395e71b2c377547e8b` |
| Base | `chatgpt/integrated-alpha` `f933a28c` |
| Tree state | clean (`target.dirty` is `false` in every record) |
| Storage files | `src/save-store.js` `ff3e23bb`, `src/save-browser.js` `5fe6643e`, `src/save-worker.js` `4e6845d6` |
| Nominee correction | present: `relinkNominees` is defined in `src/sim.js` |

The candidate was not changed for this measurement. The tools below live on `freebuff/cross-browser-save-integrity`
(PR #203) and read the candidate through `--root=<worktree>`.

## Tools

- `tools/qa/save/cross-browser-save.js` — the 22-case suite from PR #203, extended with `--mode=local|idb|both`, a
  district identity case, and five IndexedDB mirror cases: nominee identity, district identity, a long career, a full
  quota and a damaged record on the adapter path.
- `tools/qa/save/long-career.js` — new. Plays a career to 200 and 400 quarters and measures the save on both paths:
  size (plain, packed, as stored), save time, load time, cold load after a page reload, quarter cost, render cost,
  career state size, object count and, on Chromium, the JavaScript heap.

Both tools serve the tree over `http://127.0.0.1` and use the game's own functions (`sv`, `ld`, `mnLoad`, `saveText`,
`loadText`, `SB`). Each record names the revision, the file hashes, the engine version and the Playwright version.

## Results: the case suite

Every engine ran 28 cases per career length: 15 on `localStorage` (the 22-case suite minus its eight adapter cases,
plus the district case) and 13 on IndexedDB. The 22 original cases are all among the 28.

| Engine | Version | 200 quarters, localStorage | 200 quarters, IndexedDB | 400 quarters, localStorage | 400 quarters, IndexedDB |
|---|---|---|---|---|---|
| Chromium | 159.0.8154.6 | 15 / 15 | 13 / 13 | 15 / 15 | 13 / 13 |
| Firefox | 159.0 | 15 / 15 | 13 / 13 | 15 / 15 | 13 / 13 |
| WebKit | 27.2 | 15 / 15 | 13 / 13 | 15 / 15 | 13 / 13 |

28 / 28 in each engine at both lengths, with no known gaps, no page errors and no console errors.

What the cases confirm on all three engines and both paths:

- **Nominee identity.** A confirmed executive nominee and a confirmed justice are one record after a load; the pool
  record and the nomination share the object. Three save/load cycles, no duplicates found by the deep walk.
- **District identity.** The stored district is byte-identical after a load, and a second save is identical to the
  first. This holds on `localStorage` and on IndexedDB.
- **Legacy saves.** A format-10 save, a format-9 save and a packed legacy slot all load and migrate to v11. On the
  adapter path a legacy `localStorage` slot is read as `source: "legacy"` and is not deleted.
- **Quota.** A real full quota (79 × 64 KiB accepted, ≈ 5.06 MiB) refuses the save, keeps the previous slot, leaves
  the empty slot empty, warns the player, and saves again once the filler is removed.
- **Interrupted writes.** A `QuotaExceededError` on the next `setItem`, and a failing `put` on IndexedDB, both return
  a failed save, preserve the previous committed save byte for byte, and that save still loads.
- **Damaged saves.** A truncated packed slot and an IndexedDB record that is not a save are both refused with the
  live career untouched.
- **Storage that is not there.** A database open that never answers fails the save, not the game, and marks all four
  slots unreadable instead of loading older data. With no `indexedDB` at all, the opt-in path refuses and the default
  path still saves.
- **Repeated cycles.** Five save/load cycles on `localStorage` and three on IndexedDB return the exact save text.

## Results: long careers

Same tree, same engines, measured by `tools/qa/save/long-career.js`. Times are milliseconds on this machine.

### 200 quarters

| Engine | Path | Plain save | As stored | Save | Load | Cold load | Tick / quarter |
|---|---|---|---|---|---|---|---|
| Chromium | localStorage | 5,773,327 B | 981,677 B (packed) | 146 | 55 | 280 | 20.2 |
| Chromium | IndexedDB | 5,773,327 B | 5,773,327 B | 77 | 45 | 214 | 15.4 |
| Firefox | localStorage | 6,047,763 B | 1,000,756 B (packed) | 202 | 112 | 384 | 16.9 |
| Firefox | IndexedDB | 6,047,763 B | 6,047,763 B | 120 | 89 | 418 | 22.0 |
| WebKit | localStorage | 5,942,594 B | 995,064 B (packed) | 146 | 81 | 424 | 20.4 |
| WebKit | IndexedDB | 5,942,594 B | 5,942,594 B | 173 | 90 | 418 | 22.5 |

### 400 quarters

| Engine | Path | Plain save | As stored | Save | Load | Cold load | Tick / quarter |
|---|---|---|---|---|---|---|---|
| Chromium | localStorage | 7,967,504 B | 1,267,341 B (packed) | 202 | 45 | 215 | 11.5 |
| Chromium | IndexedDB | 7,967,504 B | 7,967,504 B | 96 | 39 | 269 | 9.3 |
| Firefox | localStorage | 8,358,857 B | 1,310,137 B (packed) | 215 | 158 | 518 | 12.5 |
| Firefox | IndexedDB | 8,358,857 B | 8,358,857 B | 279 | 177 | 503 | 19.1 |
| WebKit | localStorage | 8,239,370 B | 1,297,741 B (packed) | 148 | 97 | 478 | 10.9 |
| WebKit | IndexedDB | 8,239,370 B | 8,239,370 B | 273 | 114 | 516 | 16.1 |

Every sample saved, loaded back the exact text, and came back with the same quarter after a real page reload.

- **A career of 200 quarters no longer fits as plain JSON.** The plain save is 5.8–6.0 MB against a quota of about
  5.06 MiB, so the default path stores it packed: about 0.98–1.0 MB, roughly 5.9× smaller. At 400 quarters the plain
  save is 8.0–8.4 MB and the packed save is 1.27–1.32 MB. The packed fallback is what makes long careers possible on
  `localStorage`.
- **IndexedDB stores the plain save.** The record is the exact text (5.8–8.4 MB) with a revision number, so the load
  needs no unpack step. Saves are faster on the default path in IndexedDB terms only in that there is no packing cost;
  the write itself is asynchronous and waits for the transaction.
- **Quarter cost does not blow up.** A quarter costs 9–23 ms at 200 and 9–19 ms at 400 quarters, so the simulation
  does not slow down as the career grows. The numbers vary more between runs than between career lengths.
- **Memory.** On Chromium the JavaScript heap after a forced collection is 31.7 MB at 200 quarters and 38.3 MB at
  400 quarters on `localStorage` (43.3 MB and 54.2 MB on IndexedDB, whose page also holds the larger records). The
  career state itself is 5.9 MB at 200 and 8.1 MB at 400 quarters, with 134,000 and 180,000 objects.
- **Render cost** of the Office screen is 3–17 ms at both lengths.

## Evidence

`QA/screenshots/save-integrity/`:

- `cross-browser-save-consolidated-204.json` — 200-quarter suite, three engines, both paths.
- `cross-browser-save-consolidated-204-q400.json` — 400-quarter suite, three engines, both paths.
- `long-career-consolidated-204.json` — 200 and 400 quarters, three engines, both paths.

All three name revision `7bcdea6c06f2eafc04cd1d395e71b2c377547e8b` and a clean tree. `tests/save-cross-browser.test.js`
guards them (schema, revision, three engines, the 22 required cases, both paths, both lengths) and runs the suite
again on Chromium, on both paths, against the current tree.

## Reproduce

```
NODE_PATH=<playwright node_modules> node tools/qa/save/cross-browser-save.js \
  --root=<candidate worktree> --label=consolidated-204 --browser=all --mode=both --cycles=5 --quarters=200 \
  --json=QA/screenshots/save-integrity/cross-browser-save-consolidated-204.json

NODE_PATH=<playwright node_modules> node tools/qa/save/cross-browser-save.js \
  --root=<candidate worktree> --label=consolidated-204-q400 --browser=all --mode=both --cycles=3 --quarters=400 \
  --json=QA/screenshots/save-integrity/cross-browser-save-consolidated-204-q400.json

NODE_PATH=<playwright node_modules> node tools/qa/save/long-career.js \
  --root=<candidate worktree> --label=consolidated-204 --browser=all --quarters=200,400 --mode=both \
  --json=QA/screenshots/save-integrity/long-career-consolidated-204.json

node --test tests/save-cross-browser.test.js
```

Whole matrix on this machine: about 110 s for the 200-quarter suite, 297 s for the 400-quarter suite and 72 s for the
long-career measurements.

## Limits

- These are Playwright engines: Chromium 159.0.8154.6, Firefox 159.0, WebKit 27.2. WebKit is Playwright's WebKit, not
  Safari on macOS or iOS. No installed desktop browser and no mobile browser was used.
- One profile and one tab per case. Two tabs writing one slot is PR #110's conflict job and is not repeated here.
- The IndexedDB quota case raises the engine's own `QuotaExceededError` at the `put`. A real IndexedDB quota is a
  share of the disk and cannot be filled in a test run, so the "full quota" case on that path is marked
  `simulated: true`. The `localStorage` quota case is a real fill.
- The heap figure exists only on Chromium. Firefox and WebKit expose no heap to Playwright, so their records carry
  `heapBytes: null` plus the serialized career size and the object count.
- Times are absolute figures from this machine, not a comparison between builds. No timing comparison is claimed
  between the candidates.
- Careers are grown with `tick()` and no rendering, so the numbers are storage and simulation costs, not a played
  session. The suite drives the real Save & load panel once per engine; the other cases call the game's own
  save and load functions.
- The worker path (`?saveworker=1`) is covered by PR #110 on all three engines and is not repeated here.
- The origin is `http://127.0.0.1`; a real `https://` origin and its quota prompts were not exercised.
