# Courts and Justice: published evidence

Committed screenshots of the two production screens, with before/after pairs at 1440×900 and 1920×1080, full-scroll
captures, functional evidence and image hashes. Open `index.html` by double-clicking it; every image is beside it.

| | Commit | Branch | Captured (UTC) | State hash |
| --- | --- | --- | --- | --- |
| Before | `76c15a6b` | HEAD | 2026-12-09T10:20:07.606Z | `455c9f7721b5924b` |
| After | `5b03f4733f643fef7a95bda6dc69fd592f9c878c` | freebuff/round3-courts-justice (working tree) | 2026-12-09T10:19:56.596Z | `455c9f7721b5924b` |

Reproduce:

```
node tools/qa/courts-justice/publish.js --label=after
node tools/qa/courts-justice/publish.js --label=before --root=.review/base --sha=76c15a6b
node tools/qa/courts-justice/publish.js --index
```

`manifest.json` in each directory lists every image with its SHA-256, dimensions, scroll height and the state hash.
