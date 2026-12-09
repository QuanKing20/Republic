# Courts and Justice: published evidence

Committed screenshots of the two production screens, with before/after pairs at 1440×900 and 1920×1080, full-scroll
captures, functional evidence and image hashes. Open `index.html` by double-clicking it; every image is beside it.

| | Commit | Branch | Captured (UTC) | State hash |
| --- | --- | --- | --- | --- |
| Before | `76c15a6b` | detached at 76c15a6b | 2026-12-09T10:24:41.788Z | `455c9f7721b5924b` |
| After | `0f814d91e82feb284fb00fec25a8c3e9f5564dc4` | freebuff/round3-courts-justice | 2026-12-09T17:45:45.687Z | `f746c7546a09fd6a` |

Reproduce:

```
node tools/qa/courts-justice/publish.js --label=after
node tools/qa/courts-justice/publish.js --label=before --root=.review/base --sha=76c15a6b
node tools/qa/courts-justice/publish.js --index
```

`manifest.json` in each directory lists every image with its SHA-256, dimensions, scroll height and the state hash.
Semantic check: the shared projection of the after state equals the before full state 455c9f7721b5924b. Full hashes: after f746c7546a09, before 455c9f7721b5. The difference is the filed conviction rate recorded in the after history rows; this is one seeded setup, not byte-identical serialization.

