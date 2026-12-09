# Courts and Justice: published evidence

Committed screenshots of the two production screens, with before/after pairs at 1440×900 and 1920×1080, full-scroll
captures, functional evidence and image hashes. Open `index.html` by double-clicking it; every image is beside it.

| | Commit | Branch | Captured (UTC) | State hash |
| --- | --- | --- | --- | --- |
| Before | `76c15a6b` | detached at 76c15a6b | 2026-12-09T10:24:41.788Z | `455c9f7721b5924b` |
| After | `abb8760c880a32bf97c9a4b4b06c5e762ca8e9ec` | freebuff/round3-courts-justice | 2026-12-09T17:23:31.355Z | `34ade2580799e533` |

Reproduce:

```
node tools/qa/courts-justice/publish.js --label=after
node tools/qa/courts-justice/publish.js --label=before --root=.review/base --sha=76c15a6b
node tools/qa/courts-justice/publish.js --index
```

`manifest.json` in each directory lists every image with its SHA-256, dimensions, scroll height and the state hash.
