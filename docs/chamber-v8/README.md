# Republic · CHAMBER 18 — V8 source-integrity correction checkpoint

**Status: correction checkpoint. No production merge, owner acceptance, production security clearance, release approval or spending.** Branch `freebuff/chamber-v8-1217` starts from exact V7 `e1c3474e8ccd2aa9b0cd01934afe8762ad8e9f5b` (#303). This checkpoint fixes the hosted V7 source-integrity failure and verifies the pinned sources on LF and CRLF checkouts. The CH19 national-screen dependency (`claude/chamber-national-hardening-1217`, #301 successor) was not published or qualified at this revision, so no national-screen files or unqualified design work are included and no full V8 integration package is claimed.

## Hosted failure reproduced

- Hosted job `153876801930` (regression shard 3/4, run `49925909848`) failed `tests/chamber-v7.test.js` on Ubuntu: `src/lg-paper.css` actual SHA-256 `9dcf9d89188e8bf2842ddeb09a91a1f749507f115b504a554a3d5a7f88cd2bf7` vs expected `2d27f4c604940b63024746e73be5d66fd724beb7c1686424957f036b493acc2e`.
- Root cause: the test hashed raw working-tree bytes. The Git blobs for all seven pinned files are LF. On Windows with `core.autocrlf=true` and no `-text` attributes, the working tree was CRLF (`2d27f...`); an Ubuntu checkout is LF (`9dcf...`). The test loop stopped at the first entry, hiding the same raw-hash mismatch for the other six files.
- Reproduced locally by exporting the uncorrected V7 head `e1c3474e8` with `core.autocrlf=false`: `tests/chamber-v7.test.js` failed with the exact hosted actual and expected hashes.

## Pinned sources verified

All seven `HEAD` Git blobs match their pinned upstream commits; the hashes were not replaced to make the test pass.

| File | Upstream pin | Git blob SHA-1 | Canonical LF SHA-256 | Recorded CRLF SHA-256 |
| --- | --- | --- | --- | --- |
| `src/lg-paper.css` | #297 `7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f` | `ee705e6763b66f6f673aae4f8ccdbb8dc9825470` | `9dcf9d89188e8bf2842ddeb09a91a1f749507f115b504a554a3d5a7f88cd2bf7` | `2d27f4c604940b63024746e73be5d66fd724beb7c1686424957f036b493acc2e` |
| `src/ui.js` | #297 `7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f` | `0c707343d42d803b1136753f834c301c2b128dc6` | `b675aec7032612cf0b556a493f6968b900bec7fa08ca6c45f999a2a70a2dbaeb` | `d4ed21fa9f949ad6f000f437e4a52345a3d00f0b00e84991dd49c566be07bd1a` |
| `src/screens.js` | #297 `7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f` | `d589777379c81e39f206f773bd8db9aa3818bc75` | `c89215dd86cd4c43880884f9f4c1d68ebdcfe6fd40daf14ab6f21c0fac21f26a` | `dc67acf92ddd7118c19c06346605e026f6b86725653dddc4a5e33300552301f3` |
| `src/ui3.css` | #297 `7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f` | `e6da8334a4e7436e0e31caef174cea99c1d345da` | `a08bdfa3930a4dff1cfe7a7c272b9ebd56f97ab98ba83a2a3800344e6637be4c` | `e5e65cb2c71791fe5b374eb2a42ebebaf3f90103b9e830859a03c015ee6d2bd1` |
| `src/ui4.css` | #297 `7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f` | `0fa74b0462ba21bdcb3f03c09f532a3953f41b5b` | `94d7482873eb666377c89adec5b0005a7b1c648ec6a883cb8c3d10d4664b5c3b` | `252c2f3f5f8809d4f9f93408bb339b9164dc0fa893588d8d27560b562883cbc4` |
| `src/menu.js` | #293 `b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461` | `cf7a56bdec857bf7676827ad7040f4100f76d4a5` | `9b8c248a37e6af19445a84ba1c5eebfc7ef25b0e24316a1e0d1202ac9a9f129c` | `71f68e0c2870d1cfeb18ba0cd8d40ef5faf8d1e643eaa3044aa369cd124b2291` |
| `index.html` | V7 `e1c3474e8ccd2aa9b0cd01934afe8762ad8e9f5b` (same blob as V6 `a7886c0`) | `c0800264b9199abf23cf48f900d8cb5afd57118a` | `5f6b8d061deaafc5d0d6210e15a1717cfe9dcc642154466827e2d4b983fd6825` | `b3445d744090c1cb7cabdd0154eea70ce7ee46ee49695c24bdd14f95d27fff2f` |

The check confirms `git rev-parse HEAD:<path>` equals the pinned commit blob for each file. Machine-readable pins are in `tools/qa/source-integrity.json`.

## Fix (commit `9763f9d2ccf2667450a6cf47f4347a4d80287f68`)

- `.gitattributes` now marks the seven pinned sources `-text`, so fresh Windows and Linux checkouts preserve the exact LF Git blob. This follows the existing pinned-transfer convention for the V5/V6 tooling files.
- `tools/qa/source-integrity.js` and `tools/qa/source-integrity.json` define the canonical source as the exact LF blob: accept LF or a complete CRLF translation; reject mixed line endings, lone CR, invalid UTF-8, changed content and wrong Git blob pins. Each entry pins SHA-256 of the LF bytes, the Git blob SHA-1, the recorded CRLF hash and the verified upstream commit.
- `tests/chamber-v7.test.js` now validates every pinned source through that guard. `tests/chamber-v8.test.js` adds LF/CRLF agreement, upstream-pin checks, `-text` attribute checks and negative controls for all seven files. No expected canonical hash was invented from the failure; the old expected values are kept only as the recorded Windows CRLF hashes.

## Verification (local Windows, Node v26.14.0, Git 2.56.1)

| Check | Result |
| --- | --- |
| Focused suite: `chamber-v7`, `chamber-v8`, `shell-1216-unit`, `chamber-foundation`, `chamber-v6` | 30 pass, 0 fail |
| LF export of fix commit (`git archive HEAD`) | `src/lg-paper.css` SHA-256 `9dcf...`; 8/8 pass |
| CRLF simulation of the seven pinned sources | raw SHA-256 `2d27...` for `lg-paper.css`; 8/8 pass |
| Corrupted copy (`src/lg-paper.css` appended with a comment) | 6 pass, 2 fail with explicit canonical SHA-256 and Git blob mismatch |
| Fresh Windows clone (`core.autocrlf=true`) | checked out `w/lf attr/-text`; `lg-paper.css` SHA-256 `9dcf...`; 8/8 pass |
| Fresh Linux-style clone (`core.autocrlf=false`) | checked out `w/lf attr/-text`; `lg-paper.css` SHA-256 `9dcf...`; 8/8 pass |
| `node tools/ci/shard.js verify --of=4` | 230 files, each in exactly one shard |

Evidence details are in `docs/chamber-v8/source-integrity-evidence.json`.

### Hosted PR #305 results (head `2b0f1f5b508263bb41ef36eeebf754868af2402f`, tests run `49992446972`)

- Ubuntu Linux regression: shard 1/4 passed (includes all four V8 guard tests, ok 63-66), shard 2/4 passed and shard 4/4 passed. Shard 3/4 had 384 pass and 1 fail: the pre-existing frozen `tests/career-holdout.test.js:43` Node 22 failure (`passive and noisy play is not ejected from every office (1 of 5 hold one)`). The hosted `test` gate is red only from that known holdout; it was not weakened.
- The hosted V7 source-integrity failure is gone: `tests/chamber-v7.test.js` passed on Ubuntu (shard 3 log `ok 46 - V7 integrates the exact qualified shell and career-navigation sources without touching V6/V5 tooling`; the `src/lg-paper.css` assertion passed with the LF checkout).
- Windows compatibility passed (5m35s), quick QA passed (5m2s), desktop-package passed (2m44s), Studio/page/storage/server passed, in-game fault report passed and inventory passed.
- Hosted `test` gate remains red only on the disclosed frozen holdout; no production merge or V8 package is claimed.

## Preserved

- V7 ZIP untouched: `D:/Documents/Republic/Republic-worktrees/chamber-v7/dist/Republic-Chamber-V7-1216.zip`, 36,438,747 bytes, SHA-256 `d305422001d81d1b487deb33238fe8b411adc9c209200272d04c15aa09afb24e`, manifest revision `05e6089ce4b47c0442fee91643a3963030562df1`.
- V6 ZIP untouched: 35,054,547 bytes, SHA-256 `726c993b3e82187da0e0c7522a1a104a77a92eec35647bb21ee0c3deebfa74e2`.
- V5 ZIP untouched: 31,500,938 bytes, SHA-256 `09393b0c926ff5ff1a6d39668e21f4ea7cf04f99a236e6bff639368458dc7881`.
- Opening C lock, previous preview namespaces (`republic.compare11` through `compare05`), saves (`SAVE_VER` 11), portraits and gameplay are unchanged. #295 and #299 experimental rulesets remain excluded. No production merge, spending or mobile work.

## CH19 dependency and prepared integration scope

- At publication, `claude/chamber-national-hardening-1217` still pointed at #301 head `a0b8577ee60a0455a6e707a6938f8d9ae90d0b80` with no hardening commits and no published release or scoped patch.
- #301 scope inspected for the future transfer: adds `src/natview.js`, `src/natview.css`, settings `ST.nat` (0/1/2), `?nat=1|2`, small hooks in `src/menu.js`, `src/ui.js`, `index.html`, `tests/harness.js`, `tests/natview.test.js`, `tools/qa/chamber-16/{matrix,a11y}.cjs` and `docs/research/national-intelligence-screens.md`. It does not replace the V7 shell.
- Open issues recorded by the coordinator and #301 author that CH19 must close before transfer: Economy growth axis and latest-value labels overlap bars; tall plots hide the shared time axis; Justice visually mixes yearly flows and prison stock and needs explicit denominators; map labels/legend sit tight near the fixed command bar; small property/drug final labels are hard to see; History state filter calls `alState` and creates a legislature record on first view; contrast was checked only by eye; hosted CI was not run.
- When CH19 publishes its review and scoped patch, integrate only the qualified exact blobs/deltas, preserve V7 shell/UI/menu/index and Opening C, then compare combined screenshots, real interactions, data labels, actual pixel contrast at four desktop sizes plus 200% zoom, save/state/RNG purity, performance and security, rerun the original evidence runners and hosted regression/career/Windows, and produce one single-extraction V8 ZIP. No unqualified inclusion is made here.
