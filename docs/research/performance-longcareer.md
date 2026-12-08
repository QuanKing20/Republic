# A 200-quarter career: heap, save size and quarter time

**Status:** measured on the candidate-entry tree (alpha `fa3bf1b` plus the entry change). No optimization was
implemented from this note; it corrects a measurement and records where the time goes.

## Method

`tools/qa/lab/longcareer.js` plays a natural career through the game's own entry points, saves after every quarter and
reloads the saved text, sampling every 20 or 40 quarters. Two careers were run to 200 quarters (OH/D/1 and TX/R/9,
`climber` strategy, node harness, forced GC before each heap reading):

```
node -e "const L=require('./tools/qa/lab/longcareer.js');console.log(L.table(L.growth({st:'OH',pt:'D',sd:1},{q:200,every:20,strategy:'climber'})))"
```

## Results

| Quarter | Save JSON | Packed (what the browser stores) | Heap | Quarter time | Pool |
|---|---|---|---|---|---|
| 40 | 2,895 KB | 551 KB | 53 MB | 138 ms | 512 |
| 80 | 4,177 KB | 750 KB | 84 MB | 252 ms | 999 |
| 120 | 5,271 KB | 850 KB | 103 MB | 319 ms | 1,498 |
| 160 | 6,468 KB | 964 KB | 123 MB | 381 ms | 2,029 |
| 200 | 7,497 KB | 1,067 KB | 144 MB | 441 ms | 2,538 |

- **No heap leak.** Heap rises with the size of the live state and falls when GC runs (a second career peaked at
  249 MB and fell back to 168 MB without a reload). It is bounded by the state, not by retained listeners or caches.
- **Storage is not a problem.** The reconstructed JSON crosses 5 MB at quarter 120, but the browser stores the packed
  text: 1.07 MB at quarter 200. The previous report's "reaches 5 MB at quarter 120" measured the wrong string; the
  tool now reports both and applies the quota to the packed figure (`packedQuota`).
- **Quarter time grows 3.2-4.8x** from quarter 40 to 200. The save anatomy at quarter 200 names the drivers: state
  model 2.7 MB, the retired-people pool 2.6 MB (2,538 people), the law archive 365 KB and enacted bills 225 KB. The
  pool is the largest part that keeps growing; people are never deleted, by design.
- **GPU is not involved.** The simulation is JavaScript on the CPU; `nvidia-smi` showed 0-3% utilisation during the
  runs. There is no GPU path to optimize here.

## What would help, in order of evidence

1. **Incremental or deferred pool detail.** `prunePool` already shrinks long-retired people; a larger share of the
   pool is now old enough to shrink. The pool is the largest growing component of both save and quarter time.
2. **Save incrementally** rather than re-serialising the whole state every quarter. Packing makes storage cheap but
   does not reduce the CPU cost of serialising 7.5 MB.
3. **Lazy almanac history.** The archive is bounded, so this is smaller than the pool, but it is serialised every
   autosave.

None of these is claimed as done. The measurements above are the baseline a change should be compared against.

## Verification

- `tests/qa-longcareer.test.js`: the growth anatomy, reload of every sampled save, packed quota and the controlled
  storage-full path all pass (9/9).
- The table above reproduces from the command shown; the packed figure is read back from the storage slot, not
  estimated from the JSON.
