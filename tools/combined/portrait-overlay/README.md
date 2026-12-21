# Portrait overlay qualification on disposable V11 (Freebuff 1, #467)

Base: #464 `c97b5c53926e12f334dcd9aadc48505a3364ef96`

Branch: `freebuff/portrait-overlay-v11-1220`

Owned paths: `tools/combined/portrait-overlay/` only. No game source, historical catalog, existing asset, age change, default activation, merge or release.

## Input verified

- Owner's ZIP: `Republic-CH110-V11-Playtest.zip`, 18,597,365 bytes, SHA-256
  `42ed61df5948400361fcb4e48db66b1029560a50252429fac9d9de999b525f7c`.
- Extracted outside the repository. Baseline snapshot: 852 inventory files, hash
  `e5d676fbe57f67e441eb3174ce30c0a6ca5735ea2586697ff621ce22b7e57a0e`. Overlay package
  snapshot: 1034 files, hash `bf44927e6de61104a614693e3958d14479d29173ef9b4e594e0a1badd5b57e96`.
- Original V11 portrait catalog `assets/portraits/index.js` (100 identities, SHA-256
  `c723279d0314da7d3743e4a611382a5bc788c2844d160b34a317020074d33d72`) and all 500 baseline
  WebP payloads are byte-identical before and after applying the overlay. V11's existing CH57
  catalog (12 identities, 60 files), CH102 catalog (36 identities, 108 files) and `src/pid75.js`
  are also unchanged.

## What is staged

`overlay/` contains **only** the 36 reviewed additions from `0fce9ba4` (180 WebP files,
4,463,778 bytes) plus a separate `catalog.json`, runtime script and manifest:

- 23 women (`g=0`) and 13 men (`g=2`), skin tones 0–7, 15 with glasses, 6 with facial hair.
- All 180 new files are 640×800 WebP with unique payloads; source catalog check against
  `0fce9ba4` is recorded in `evidence/integrity.json` (`sourceCommitCatalogMatch: true`).
- `apply.py` refuses any package that is not exact V11 baseline bytes or was already patched.
  It writes only the 180 new WebPs, `assets/portraits/overlay-catalog.js`,
  `src/portrait-overlay.js`, one script tag in `index.html`, package inventory and the
  launcher inventory pin.
- The overlay is a post-build stage on a disposable copy only. It is not added to repository
  `assets/portraits/index.js`, is not active in the default checkout, changes no age metadata
  and activates no #416 candidate.

Runtime staging exposes the 36 identities before the first new-career sync and orders pending
gaps so the player's visible home chamber comes before the non-visible prominent tier. V11's
actual `pid75Sync`/`p75Best` allocator still chooses every face; existing recorded faces are
never changed. On load, overlay entries are present before `pid75Sync`, and existing saved
faces stay fixed. The overlay runtime consumes no randomness and writes no new save fields.

## Results (actual V11 package, actual `pid75=1`)

16 cases = 8 careers × Q0/Q1: OH D 7, OH R 19, TX R 43, TX D 55, CA D 17, CA R 71, NE R 43,
AL D 95. Receipts: `evidence/baseline-qualify.json`, `evidence/after-qualify.json`.

| Measure | V11 baseline | V11 + 36 overlay |
|---|---:|---:|
| Library identities when active | 148 (100 + CH57 12 + CH102 36) | 184 (+ overlay 36) |
| Cases with actual pid75 active | 16 / 16 | 16 / 16 |
| Visible rows checked | 1608 | 1608 |
| Painted + decoded visible rows | 1504 / 1608 | 1608 / 1608 |
| Visible procedural fallbacks | 104 | 0 |
| Texas R 43 Q0 / Q1 fallbacks | 26 / 26 | 0 / 0 |
| Texas D 55 Q0 / Q1 fallbacks | 26 / 26 | 0 / 0 |
| Repeated visible files (`duplicateFiles`) | 0 | 0 |
| Repeated roster identities (`sharedPeople`) | 0 | 0 |
| Metadata-incompatible assignments | 0 | 0 |
| Save round-trip exact text | 16 / 16 | 16 / 16 |
| Save records kept (`pf`, `pid`, `pf75`, `cat102`, q) | 16 / 16 | 16 / 16 |
| Overlay active in cases | 0 / 16 | 16 / 16 |
| Overlay assigned roster faces | 0 | 576 |
| Overlay faces used in visible rows | 0 | 406 |
| Roster-wide fallbacks (whole roster, not visible panel) | 9839 | 9523 |

- Repeated faces in the #420 panel are **0** before and after (`duplicateFiles=0`,
  `sharedPeople=0`); all 848 portrait WebPs in the overlay package (500 baseline + 60 CH57 +
  108 CH102 + 180 overlay) have unique payloads in `evidence/integrity.json`.
- The overlay clears all 104 baseline visible fallbacks (104 → 0). TX R 43 and TX D 55 each
  clear all 26 gaps in both quarters with actual V11 `pid75Sync`. Visible chamber priority
  keeps the player's 149 chamber rows complete; non-visible prominent/roster tiers use the
  remaining identities.
- Both gates run fail-closed with negative controls
  (`evidence/baseline-verdict.json`, `evidence/after-verdict.json`):
  baseline `complete:true, coverageClear:false`, 12/12 negative controls rejected;
  overlay `complete:true, coverageClear:true`, 14/14 negative controls rejected
  (`expectOverlay` adds overlay/library controls). No gate was weakened and no substitute
  faces were reused.
- Roster-wide fallbacks remain (9523 across the 16 observations, about 595 per case) because
  the library has 184 identities against an approximately 800-person roster. The #420 visible
  panel is fully painted; whole-world identity capacity is still a separate art-supply gap.

## Owner review

- `evidence/contact-sheet-new-36.jpg` — all 36 staged identities at stage c (age 57).
- `evidence/age-strips-new-01.jpg` … `age-strips-new-06.jpg` — five stages per identity
  (28, 42, 57, 72, 85) for consistent identity and age progression.
- `evidence/shots/after-TX-R-Q0.png`, `after-TX-R-Q1.png`, `after-OH-D-Q0.png`,
  `after-OH-D-Q1.png`, `after-CA-D-Q0.png`, `after-CA-D-Q1.png` — People screen from the
  disposable overlay package.
- `evidence/apply-receipt.json`, `evidence/integrity.json` — preserved hashes and package
  inventory receipt.

The staged files are the same reviewed additions from #467; contact sheets were regenerated
from the staged overlay assets. No age changes or default activation are proposed here.

## Reproduce

Use a disposable V11 extraction outside the repository and a local Playwright + Chrome
environment (no network, generation or paid service needed):

```bash
cp -a <extracted-v11> <disposable-overlay-package>
python tools/combined/portrait-overlay/apply.py <disposable-overlay-package> \
  --receipt tools/combined/portrait-overlay/evidence/apply-receipt.json
node tools/combined/portrait-overlay/qualify.cjs --root <extracted-v11> \
  --out tools/combined/portrait-overlay/evidence/baseline-qualify.json \
  --label before --archive <Republic-CH110-V11-Playtest.zip> --port 47996
node tools/combined/portrait-overlay/qualify.cjs --root <disposable-overlay-package> \
  --out tools/combined/portrait-overlay/evidence/after-qualify.json \
  --label after --archive <Republic-CH110-V11-Playtest.zip> --port 47997 \
  --shots tools/combined/portrait-overlay/evidence/shots
node tools/combined/portrait-overlay/gate.cjs \
  tools/combined/portrait-overlay/evidence/baseline-qualify.json \
  --out tools/combined/portrait-overlay/evidence/baseline-verdict.json
node tools/combined/portrait-overlay/gate.cjs \
  tools/combined/portrait-overlay/evidence/after-qualify.json --expect-overlay \
  --out tools/combined/portrait-overlay/evidence/after-verdict.json
python tools/combined/portrait-overlay/audit.py <disposable-overlay-package> \
  --out tools/combined/portrait-overlay/evidence/integrity.json
node tools/combined/portrait-overlay/sheets.cjs tools/combined/portrait-overlay/evidence
PORTRAIT_OVERLAY_PACKAGE=<disposable-overlay-package> \
  node --test tools/combined/portrait-overlay/test.cjs
node --test tests/chamber-ch61-consolidated.test.js \
  tests/portrait-matching.test.js tests/portrait-presentation-contract.test.js
```

`gate.cjs` exits nonzero for the unchanged baseline receipt while `coverageClear` is false;
the overlay receipt exits 0 with `coverageClear:true`. `test.cjs` can run without the package
variable for static checks (4/4 passes with the package variable). CH61 and matching tests
pass 19/19 on this branch; the historical catalog is untouched.

## Limits / notes

- The #420 visible panel is clear. Whole-roster fallbacks remain because the total library is
  184 identities; no gate or quota was lowered and no face is reused.
- New careers use the combined supplemental priority order described above; existing saved
  faces are preserved and every save round-trip is exact. Historical catalog and all 500
  baseline payloads remain byte-identical.
- The overlay modifies only a disposable V11 copy. Native Windows `START-REPUBLIC.cmd`
  launch and owner acceptance remain for the coordinator after review.
- No merge, release, production/default activation or paid resource was used.
