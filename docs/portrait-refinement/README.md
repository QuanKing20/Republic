# Portrait refinement: frozen audit and reviewed candidate

This audit has one immutable runtime source: PR #574 commit `1273a42582c2ce146fef4530e7f6c9be4e93ab25`. Runtime inventory SHA-256 is `b165536c936d53c81f87ec287c711758885f5f1719cfaf1f5530ed8c15078dcc`.

There are **230 identities, 1,610 distinct portrait files, and 1,807 inventoried runtime files**. The portrait payloads total 53,036,254 bytes according to the complete Git tree. The catalog comprises 146 primary entries, 12 CH57 entries, 36 CH102 entries, and 36 overlay entries. All 230 identities have explicit chronological mappings in the actual `pface.js` source.

## Final scoped status — December 22, 2026

All ten repaired stages pass their independent native and inspected actual-game reviews, including the real People roster and clicked NPC dossiers. The focused NPC probe produced **80 individually reviewed before/after screenshots**, 80 geometry checks and 42 assignment/RNG/state checks, with **zero page/HTTP errors**. The latest local tooling suite passed **88/88 tests**, without failures or skips; its [exact output](evidence/roster-probe/final-tool-tests.txt) is retained separately from the older 87-test checkpoint.

The dedicated portrait qualification succeeded on **Windows and Ubuntu 24** in [run 51069331327](https://github.com/QuanKing20/Republic/actions/runs/51069331327), at implementation commit `9bd67b6a7ea712e3363f1790b247291a285ccb23`. This establishes the scoped technical result for that implementation. It does not certify the whole game, approve every family, or authorize production merge. Creation-time manifest statuses and hashes remain unchanged; this dated status is supported by the later review records. See [REPORT.md](REPORT.md) for coverage, findings and remaining work.

Both downloaded hosted archives match GitHub's published SHA-256 digests. The actual retained test output records 88 passes and zero failures or skips on each operating system. See [the hosted record](evidence/hosted/run-51069331327.json) and [the extracted receipt manifest](evidence/hosted/extracted-receipts.json). Their technical success does not replace the independent image reviews.

## Current candidate changes

The active candidate now replaces **ten existing intermediate-age paintings**: `new09g`, `new23g`, `cast047g`, `cast049g`, `cast095g`, `cast175g`, `cast195g`, `cast261g`, `cast263g`, and `cast267g`. These were independently confirmed continuity defects after viewing the actual native images and chronological neighbors. They are repairs of existing identities; no new identity or catalog entry is added.

Nine repairs correspond to 35–44. **cast261g corresponds to 45–54**, using the real `fabgcde` chronology and b/c references. The remaining nine use `fagbcde` and a/b references. `repairs.json` binds every original, candidate, native PNG, reference and age mapping to exact hashes.

All ten originals are retained byte-for-byte under `originals/`; final encoded candidates are under `candidates/`; raw native generated PNGs are under `source-pngs/`. All candidates are 1122 × 1402 native generated pixels, exported as WebP quality 90 without cropping or resampling. Only the ten runtime art payloads, current inventory hashes and the launcher's current inventory pin change. The complete 1,813-file runtime path set and all 1,797 unlisted inventoried payloads remain identical to #574. Allocation, gameplay, saved IDs, chronological mapping and historical pins are preserved.

**Native approval, actual-game approval and final family approval remain separate.** The audit screens all 230 frozen families, while the repair receipts apply to ten exact changed stages. A passing replacement does not automatically approve the other six stages or the entire family. Original contact flags remain in the baseline report; repaired candidates receive their own evidence instead of rewriting that history.

The dedicated `portrait-refinement-qualification.yml` checks the immutable baseline, evidence tooling, allowed byte changes and real desktop browser/save behavior on Ubuntu and Windows. It is a technical qualification, not a production merge gate or blanket artistic certification. Existing historical workflows and acceptance rules are not relaxed.

### Screenshot readiness is checked in the captured pixels

A real regression in the review tooling was reproduced: an unchanged 75+ tile could remain visually blank in a screenshot even though the image reported valid natural dimensions and had completed decoding. The first capture and exact runner remain archived. The updated screenshot gate samples each expected portrait rectangle in the captured PNG, rejects flat/unpainted regions, records rejected attempts, and waits only for normal compositor frames within a bounded deadline. It does not change the game’s CSS, image sources or artwork.

A targeted recapture checked all 20 before/after creator states and all 140 expected timeline portraits. The original blank screenshot is a negative control; the complete screenshot is a positive control. Nonblank pixels establish capture readiness only, not anatomy, identity or artistic quality. Independent visual review remains required.

### Real NPC roster coverage

The completed probe uses actual unfiltered People rows and the pinned dossiers opened by clicking them. Reviewers inspected all 40 captures at 1280 × 900 / 100% game and text, and independently all 40 at 1440 × 1000 / 125% game and 120% text. Every target portrait remained readable, correctly sourced and framed. The [roster evidence](evidence/roster-probe/README.md) binds the successful receipt, independent reviews, source images, screenshot hashes and preservation result.

All ten identities were naturally allocated in one deterministic world. Five already selected the changed stage; five required explicitly labeled disposable age fixtures. The [save diff](evidence/roster-probe/fixture-delta.json) proves exactly five `birthYear` edits and no other decoded changes. Both arms imported identical bytes; all 747 effective NPC portrait assignments, portrait maps and RNG state remained unchanged. No production save or portrait allocation was edited.

One separate UI advisory remains: at enlarged game/text settings, scrolled sticky roster column labels partly overlap the fixed top HUD in both baseline and candidate. The art changes do not introduce or fix it. Adjusting that sticky offset and checking the same scrolled states is a separate UI task; the ten repaired-stage approvals do not imply otherwise.

### Stable identity protection for future imports

`candidate-qa/portrait-refinement/identity-preflight.cjs` compares two explicit runtime trees. It rejects reused or removed identity IDs, changed identity metadata, altered chronology and unapproved existing artwork changes. New unique families are permitted; an exact stage-repair allowlist cannot authorize changing a person’s identity metadata. The real conflicting `studio2041` metadata pair is a regression fixture. The guard is read-only and does not rename, migrate or merge either branch.

```sh
node candidate-qa/portrait-refinement/identity-preflight.cjs ../republic-portrait-baseline-574/desktop-preview desktop-preview --repairs docs/portrait-refinement/repairs.json
```

The #574 source is an immutable art baseline, not a claim that its entire historical build passed every gameplay or layout gate. Later #579 fixed report-layout failures independently. This refinement branch must be integrated with the current qualified branch under the existing gates; its inventory must never overwrite a newer branch’s unrelated additions.

### Current branch reconciliation

The read-only [#582 integration review](evidence/integration-pr582-39ba0da-review.md) is pinned to `39ba0da30a26cf18e365663e73168a0de055b36a`. It already contains the exact new09g/new23g repairs, but its revised chronology moves seven other repaired g stages from 35–44 to 45–54. Keep the reviewed order when importing those replacements or obtain new age-specific approval; a clean Git merge is insufficient. Its general crop at 56 pixels or less also requires fresh compact-view evidence. The established studio2041 identity is preserved in #582; do not misattribute #576's collision to that branch.

The separately pinned [studio4101 native review](evidence/delta-native-review-studio4101.md) adds seven inspected paintings to the prior 21-image concurrent-family review. Tight crown headroom and enlarged rendering remain game-review advisories. These deltas do not change the 230-family frozen audit denominator or grant whole-catalog approval.

The [separate studio2040g replacement review](evidence/delta-native-review-studio2040g-pr582.md) checks the exact #582 replacement rather than reusing approval of the old original. Both retain the cheek mole. No native blocker was observed; actual-game/crop acceptance remains separate.

### Reproduce the candidate verification

From the candidate repository root, retain a detached #574 worktree as described below, then run:

```sh
PORTRAIT_AUDIT_SOURCE_ROOT=../republic-portrait-baseline-574/desktop-preview node --test candidate-qa/portrait-refinement/*.test.cjs
node candidate-qa/portrait-refinement/verify-candidate.cjs --source-root . --baseline-root ../republic-portrait-baseline-574/desktop-preview --receipt candidate-preservation.json
node candidate-qa/portrait-refinement/browser.cjs desktop-preview ../republic-portrait-baseline-574/desktop-preview portrait-game-evidence
node candidate-qa/portrait-refinement/roster-browser.cjs desktop-preview ../republic-portrait-baseline-574/desktop-preview portrait-roster-evidence
node candidate-qa/portrait-refinement/compare.cjs .
node candidate-qa/portrait-refinement/render-evidence.cjs . portrait-visual-evidence
```

The browser scripts use Playwright 1.57.0 and its Chromium 143.0.7499.4. An existing matching browser can be selected with `CHROMIUM_EXECUTABLE`; `NODE_PATH` can point to a temporary Playwright installation. Browser output directories must be new to preserve prior receipts. Runtime data is isolated in temporary browser contexts. Test-created original saves are retained in the receipt bundle; those fixtures demonstrate their specific compatibility, not universal coverage of every historical user save.

`compare.html` shows every repaired family in its actual seven-stage order. The renderer produces a portable, self-contained HTML gallery and before/after image without changing any artwork pixels. `verify-candidate.md` beside the verifier documents the exact preservation gates.

## What the frozen export does

- Exports the original source for an independent, reproducible comparison.
- Copies the entire original desktop runtime and the six staged correction proposals into one review artifact. It makes no artwork or runtime changes.
- Generates a seven-age gallery, source-bound manifest, and review records that begin **unreviewed**.
- Requires review of each painting and the complete seven-image sequence. A held stage or criterion blocks its whole identity, even if numeric scores or the family verdict say otherwise.
- Keeps technical checks and artistic verdicts separate. Byte verification, successful decoding, and a green CI run cannot approve the artwork.

The frozen artifact workflow runs only when its packager or workflow changes on `chatgpt/portrait-refinement-1222`; later art and report changes do not repeatedly export an identical baseline. It checks out that branch for tooling, then creates a detached worktree at the immutable source commit. It uses the existing GitHub Actions service, Node.js built-ins, and byte-preserving file copies. There is no model invocation, image generation, deployment, or production merge.

## Review the images

Download `republic-portrait-source-1273a425`, extract it, and open `index.html` in a desktop browser. The gallery shows four identities per page; every row shows seven images in the game's actual age order. Search by identity. Click a painting to see its original native file. The complete runtime under `desktop-preview/` can be launched with its original inventory-verifying launcher using the artifact's README command.

Age bands are **18–24, 25–34, 35–44, 45–54, 55–64, 65–74, and 75+**. Filename suffixes are production identifiers, not age numbers: `unique05` uses `fagbcde`, for example. Do not alphabetize stages or derive seven-stage coverage from old catalog `n`/`b` metadata.

Inspect all seven portraits together for identity continuity, plausible aging, anatomy, framing, style and lighting, and background consistency. Inspect each image at native resolution, then its actual desktop footprints in People, the profile, Elections, and the creator. A contact sheet is an overview; it cannot settle tiny marks, eyes, glasses, compression artifacts, or small-size readability by itself. Greying and wrinkles are evidence to interpret, not a universal age formula.

Record an exact file, age band, SHA-256, reviewer, timestamp, evidence location, criteria, and actionable note for every decision. Complete the family's separate sequence review once all seven stage reviews exist. Accepted records without evidence or criteria are rejected by the validator.

Each stage also requires independent `views.contact`, `views.native`, and `views.game` records, with statuses `unreviewed`, `held`, `rejected`, or `accepted` and evidence references. Native acceptance records source dimensions. Game acceptance records the actual route, runtime asset path, and viewport or rendered image dimensions; record browser zoom and device pixel ratio as well. Contact-only screening can flag or hold an image, but cannot grant final artistic acceptance. Every stage needs all three view statuses accepted before a whole-family approval is effective. The report counts contact-screened, native-reviewed, game-reviewed, accepted, and held stages separately. These fields prevent coverage levels from being conflated; the validator cannot prove that the reviewer actually viewed the stated evidence.

## Commands

Run from the repository root, using the frozen desktop runtime:

```sh
node --test candidate-qa/portrait-refinement/verify.test.cjs
node candidate-qa/portrait-refinement/verify.cjs desktop-preview docs/portrait-refinement/manifest-574.json
node candidate-qa/portrait-refinement/init-reviews.cjs desktop-preview docs/portrait-refinement/manifest-574.json portrait-reviews.json
node candidate-qa/portrait-refinement/verify.cjs desktop-preview docs/portrait-refinement/manifest-574.json portrait-reviews.json
```

If the active branch has already integrated repairs, retain the original export separately and select its immutable desktop directory for the regression fixture:

```sh
PORTRAIT_AUDIT_SOURCE_ROOT=/absolute/path/to/frozen-export/desktop-preview node --test candidate-qa/portrait-refinement/verify.test.cjs
node candidate-qa/portrait-refinement/verify.cjs /absolute/path/to/frozen-export/desktop-preview docs/portrait-refinement/manifest-574.json
```

Reviewers with the Git repository can create that separate frozen source directory explicitly:

```sh
git worktree add --detach ../republic-portrait-baseline-574 1273a42582c2ce146fef4530e7f6c9be4e93ab25
PORTRAIT_AUDIT_SOURCE_ROOT=../republic-portrait-baseline-574/desktop-preview node --test candidate-qa/portrait-refinement/verify.test.cjs
```

The directory override does not relax the source, catalog, or inventory hashes. Testing against a changed active runtime is intentionally rejected; review that runtime's changes as an explicitly bound delta instead of altering the historical #574 pin.

The initializer refuses to overwrite an existing review file. The final command reports counts while reviews are incomplete. For a strict artistic gate, append `--require-approved`; it exits with status 2 if any family remains unreviewed or held. Successful artistic validation still grants no integration or merge approval: runtime integrity, save preservation, browser testing, independent review, and the existing acceptance gates remain necessary.

`manifest-574.json` was derived from exact Git blobs without local image downloads. Its technical status explicitly says metadata-only. The hosted export rechecks every original runtime file against its pinned inventory before copying; the resulting artifact manifest says byte-verified, with browser decode still pending. This is deliberate evidence labeling, not an artistic score.

## Existing evidence and unresolved work

The current CH129 stage-verdict file hash-matches 74 active images: 59 pass, nine advisory, and six held. That is evidence coverage of that particular file, not proof the other images have never been seen. It is not a complete 1,610-image acceptance register.

All six held original stages remain present in frozen #574: `studio2035g`, `studio2036g`, `studio2037e`, `studio2037g`, `studio2038g`, and `studio2039g`. Their proposed replacements are separate from runtime. `staged-corrections.json` records their original PR commits, exact candidate paths and SHA-256 values, original and reference hashes, and provenance. The original manifests are byte-identical at frozen #574 to PRs #551, #553, and #554. The export copies the proposal directories without activating them.

The prior PR #572 claim about `studio2040g` is disputed by the coordinator's later native-resolution examination. Do not copy its mole-missing/age-reversal hold into a new verdict without checking the original image and neighboring stages directly. Retain the historical evidence and record any correction with the new evidence. This tooling assigns no verdict to it.

The concurrent `studio2043` (#575), `studio2044` (#579) and `studio2142` (#576) families are reviewed as separately pinned deltas. Their 21 native images do not silently enlarge the frozen 230-family denominator. The conflicting `studio2041` identity metadata across these branches remains an integration concern; this lane does not overwrite or unify it.

Historical `tools/combined/portrait-studio/integration-483/audit_assets.py` assumes `abcde` and old catalog stage metadata. It is unsuitable for the current seven-stage set. `tools/portrait-qc/qc.py` and `sheet.py` provide candidate metrics and chronology-aware comparisons, but numeric heuristics are supporting evidence only. These historical files and their pins are preserved unchanged.

## Test coverage and limits

The regression tests use real frozen catalog metadata and synthetic review records. They cover missing stages, mislabeled age bands, alphabetical suffix substitution, stale image/source/sibling hashes, duplicate reviews, held criteria, whole-family holds, absent sequence reviews, and the separation between technical and artistic status. Test fixture acceptances are never saved as project artwork approvals.

The review validator checks the consistency and completeness of recorded evidence. It cannot prove that a named reviewer actually viewed an image, and it does not replace independent visual inspection. The static gallery currently supplies pagination, search, true age order, and native-file links; it does not automatically decide artistic quality.
