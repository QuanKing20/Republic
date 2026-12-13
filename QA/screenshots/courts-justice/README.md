# Courts and Justice: published evidence

Committed screenshots of the two production screens, with before/after pairs at 1440×900 and 1920×1080, full-scroll
captures, functional evidence and image hashes. Open `index.html` by double-clicking it; every image is beside it.

| | Commit | Branch | Captured (UTC) | State hash |
| --- | --- | --- | --- | --- |
| Before | `not captured` |  |  | `` |
| After | `d2b168cd34495f20136c7c0ce43daed307419965` | freebuff/successor-204-205-215 (working tree) | 2026-12-13T15:20:12.464Z | `8e85c47c3d9b08d2` |

Reproduce:

```
node tools/qa/courts-justice/publish.js --label=after
node tools/qa/courts-justice/publish.js --label=before --root=.review/base --sha=<base>
node tools/qa/courts-justice/publish.js --index
```

`manifest.json` in each directory lists every image with its SHA-256, dimensions, scroll height and the state hash.
