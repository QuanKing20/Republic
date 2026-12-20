# Portrait quality pass — December 20, 2026

Branch: `freebuff/portrait-quality-1220`  
Base: PR #461 head `9b2d954c7b536f57abd108f98ad9130c85fb8052` (V8 source tree)  
Owner assignment: #65 comment "Freebuff 1 — portrait quality"  
Environment: Windows, Node v26.14.0, Chrome 159.0.8154.110, Playwright 1.65.2 (local).

## Result

Added 36 reviewed, distinct portrait identities (180 WebP files) to the curated painted library.
The catalog grows from 100 to 136 identities; all 100 existing entries and all 500 existing
WebP payloads are byte-for-byte unchanged. No runtime files, save format, SAVE_VER or historical
pins were changed.

- 36 additions: 23 women (`g=0`) and 13 men (`g=2`), covering skin tones 0–7, 15 with glasses,
  6 with facial hair, and varied hair, age and expression. All 180 new files are 640×800 WebP.
- All 36 were reviewed on five-stage strips (ages 28, 42, 57, 72, 85) for consistent identity,
  head-and-shoulders framing, painted art direction, age progression, and no visible watermark
  or signature. Metadata is in `new-identities.json`; the five-stage strips are in `sheets/`.
- Library audit: 136 identities, 680 files, 16,400,846 bytes, 680 unique payloads, 0 duplicate
  payloads, 0 orphans, 680/680 decoded in Chrome, 0 issues. Repeated-face screen at 0.82
  correlation: 0 pairs. (The screen is a heuristic; visual review is the acceptance basis.)
- Repeated-face / coverage fix during review: `cast159` was dropped and `cast109` adopted.
  `cast159` was visually distinct from `cast025` but shared a pose/silhouette (0.86 screen
  correlation), and the first 36 pool left one observed Texas gap unmatched; `cast109`
  resolves both.
- Rejected during visual review: `cast153` (signature mark), `cast219` (hair/necklace drift),
  `cast268` (profile pose), `cast186` (torso framing), `cast276` (weak aging), `cast132`
  (hood-like collar). Existing `unique05a-e` are 575–598×719–748 (valid, preserved, not
  rewritten). Unapproved #416 age-repair candidates were not activated.

## Coverage metrics

| Measure | Before | After |
|---|---:|---:|
| Catalog identities | 100 | 136 |
| Portrait files | 500 | 680 |
| #420 observed Texas gaps (4 samples × 26) covered by distinct compatible identities | 0 / 104 | 104 / 104 |
| Repeated-face screen pairs at 0.82 | — | 0 |
| Visible People cards painted + decoded (16 cases, 576 cards) | 576 / 576 | 576 / 576 |
| Save round-trip exact (16 cases) | 16 / 16 | 16 / 16 |
| Source-tree repeated files / shared face uses (576 cards, inherited base allocator) | 58 / 124 | 44 / 86 |

`capacity.json` matches each `#420` visible gap to a distinct new identity using the exact
`pfCompatible` rule (same presentation, skin array within one tone), separately per career
sample, using maximum bipartite matching. `#420` reported the emitted V8 library fully consumed
(147 assigned + 1 reserved player of 148) with 26 fallback images in each Texas Q0/Q1 sample;
the additions supply compatible, unused identities for every observed gap (26/26 each sample).

## Multi-state render and save check

`tools/qa/portraits/multistate.cjs` runs an actual browser session over the four age/party/seed
career cases from #420 in 8 state cases × Q0/Q1: OH D 7, OH R 19, TX R 43, TX D 55, CA D 17,
CA R 71, NE R 43, AL D 95. Every visible `.person-card` portrait is checked for painted source,
decode success, compatible catalog metadata, and fallback count. Save text is reloaded in a
fresh page and compared exactly. Both before (`multistate-before.json`) and after
(`multistate-after.json`): 576/576 painted and decoded, 0 fallback, 0 metadata incompatible,
16/16 exact save round-trips, 0 errors. Screenshots are in `before-after/`.

### Blocker and limitation (must be closed in the packaged build)

- The CH110/V8 emitted desktop ZIP (`Republic-CH110-Integrated-Desktop.zip`, SHA-256
  `54a98fc9d0cda8664cc2606662c913f29957abaf9ccaa091eaba2e61c6e63263`) is not present on this
  machine. Its CH102/pid75 unique-allocator overlay exists only inside that package, not in
  the root source tree, so the emitted desktop game could not be executed here.
- On the repo source tree, the base allocator (`src/pface.js`, `src/screens.js`) does not enforce
  uniqueness for the 36 visible People cards. Our additions reduce source collisions (58→44
  duplicate files, 124→86 shared face uses) but cannot eliminate them without runtime changes
  outside this task's file ownership. The `multistate` summary therefore separates
  `renderSavePass` (16/16) from `uniqueAllocationDisplayed` (false on source).
- Next package build must rerun `tools/qa/ch111/gate.py` and `tools/qa/portraits/multistate.cjs`
  against the emitted package to confirm the zero-duplicate allocator consumes the new
  identities and clears the 26 Texas fallbacks. This pass closes the asset/catalog capacity
  gap and proves matching coverage; it does not claim emitted-package verification.

## Evidence files

- `catalog-before.json` — exact 100-entry baseline catalog.
- `existing-assets.sha256` — SHA-256 of all 500 baseline WebP files.
- `new-identities.json` — source batch, descriptors, catalog tag, files and review status for
  all 36 additions.
- `demand-observed.json` — extracted `#420`/CH111 visible-gap demand rows (public test data).
- `audit.json` — file schema, decode, dimensions, unique payloads, coverage, repeated-face and
  age-continuity screens.
- `capacity.json` — maximum matching of observed gaps to distinct new identities.
- `multistate-before.json`, `multistate-after.json` — browser render/save results across
  16 cases.
- `sheets/contact-sheet-before-100.jpg`, `contact-sheet-new-36.jpg`,
  `contact-sheet-after-136.jpg` — contact sheets (age 57 stage).
- `sheets/age-strips-new-01.jpg` … `age-strips-new-06.jpg` — age strips for all 36 additions
  (28, 42, 57, 72, 85).
- `before-after/` — People screen screenshots before/after for TX R 43 Q0, OH D 7 Q1 and
  CA D 17 Q0.

## Reproduction

```bash
node --test tests/portrait-library-quality.test.js tests/portrait-matching.test.js tests/portrait-presentation-contract.test.js tests/paint.test.js
node tools/qa/portraits/audit.cjs --out docs/portrait-quality-1220/audit.json
node tools/qa/portraits/capacity.cjs --out docs/portrait-quality-1220/capacity.json
node tools/qa/portraits/multistate.cjs --root . --out docs/portrait-quality-1220/multistate-after.json --shots qa-report/portraits/multistate-shots --label after
```

Review sheet regeneration is described in `tools/qa/portraits/sheets.cjs` (`catalog` and
`strips` modes; local Chrome and Playwright). No paid services, downloads or generation were
used.
