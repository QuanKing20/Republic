# Desktop integration closure — exact-revision record

Status: isolated integration candidate, 2026-12-13. No gameplay, art or save-format change.

## Revisions

| Item | Revision |
| --- | --- |
| Frozen consolidation base (#223) | `b01b24f73536130d77ecc3d0721439c0e75cad25` (tag `freeze/223-b01b24f7`) |
| Accepted measurement successor (#225) | `37c3186b734736bfd1c904406ceefb6140f56f4f` (gameplay code `5d00ff17`) |
| Integration candidate | This commit on `freebuff/desktop-integration-candidate`, based on `37c3186b` |

`git diff 5d00ff17..37c3186b -- src assets index.html` is empty: #225 differs from its base only in
documentation and acceptance evidence. The candidate's application tree is byte-identical to `5d00ff17`;
the only source changes in the candidate are two QA instruments (below). `SAVE_VER` remains 11.

## Independent verification of #225 at `37c3186b`

Hosted checks on the exact head all pass:

| Workflow | Result | Run / job |
| --- | --- | --- |
| Regression shards 1–4 | pass (3m29s, 3m16s, 5m19s, 3m09s) | [49153291451](https://github.com/QuanKing20/Federalis/actions/runs/49153291451) |
| quick | pass (4m58s) | [49153291667](https://github.com/QuanKing20/Federalis/actions/runs/49153291667) |
| windows | pass (8m39s) | [49153291506](https://github.com/QuanKing20/Federalis/actions/runs/49153291506) |
| desktop-package | pass (1m26s) | [49153291506](https://github.com/QuanKing20/Federalis/actions/runs/49153291506) |
| inventory | pass (41s) | [49153291459](https://github.com/QuanKing20/Federalis/actions/runs/49153291459) |
| test | pass | [49153291451](https://github.com/QuanKing20/Federalis/actions/runs/49153291451) |

The deep, integrated, endurance and graphics jobs are deliberately skipped by the PR-label policy; they are not
failures and are replaced by the local gates below. The PR is draft, `mergeable/CLEAN`, and was already reviewed as
measurement-only.

## Candidate gates

Windows 10.0.26300, Node v26.14.0, Chromium 159.0.8154.6, Edge 159.0.4402.55. Logs are in
`qa-report/desktop-closure/` (ignored build evidence).

| Gate | Result |
| --- | --- |
| Full regression, `node --test tests/` | **1480 / 1480 pass**, 0 fail, 0 skipped (204.7 s) |
| Six mandatory careers, `tools/qa/gui/career-interface.js` | **`accepted: true`** — CA seed 12 modes 0/1/2: `legislative-slice-reached`, 4/4/4 agreements; OH seed 8 modes 0/1/2: `legislative-slice-reached`, 1/1/1 |
| Desktop acceptance, 1280×720, 1440×900, 1920×1080, 2560×1440 | **252 / 252 checks pass**, 0 failures |
| Keyboard and dialog accessibility, `tools/playtest-a11y.js` | 10 / 10: modal role, focus enters, 40 Tab and 40 Shift+Tab presses stay trapped, Escape closes, focus returns to the opener, no script errors |
| Interface design, five widths/text-zoom configurations | 75 screen/layout checks, 0 page errors |
| GUI sweep at 1440, 1024, 768 and 420 | 8 findings, **all low severity, 0 high or medium**; dialogs, tooltips, focus and misleading-number checks pass |
| `tools/audit-m16.js` at 1440, 900 and 420 | 0 errors, 0 defects, 0 overflow |
| Long-career suite, `tests/qa-longcareer.test.js` | **9 / 9 pass** |
| Long simulation, strategist OH D seed 42, 120 quarters | no crash, no findings, 15 sweeps, reload exact (`stateDiverges:false`) |
| Browser profile, 120 quarters | worst tab render 14.6 ms; cold load 33–57 ms; save 27 ms; 0 long tasks; packed save 836 Ki; quota check on packed bytes |
| Desktop render performance at 1440×900, 20 rounds | render p50 5.5–7.5 ms, p95 7.2–10 ms; frame p95 35.2–50.7 ms including image decode |

The 120-quarter profile prints one warning: uncompressed JSON grows 3,093 Ki code units per 100 quarters. It is not a
limit breach. Packed storage is 836 Ki after 120 quarters against a 4 MiB quota, every sampled save reloads exactly, and
the growth is retained history (people, laws, news), which is not pruned.

### Eight low GUI findings carried openly

They are typography/touch-target notes, not desktop blockers: 9.5–10 px uppercase labels on Stories, Courts, Justice
and Office; the 10 px main-menu chapter line at 420 px; and the 22 px age slider at 420 px. No high or medium finding
was suppressed to obtain a green run.

## Packaging

`node tools/package.js` on this tree:

- **588 files, 14,603,972 bytes**
- **SHA-256 `7c35d3d681abbc8231b08fa25b4edd2a0a3fb743fe2967d6163fe9cfa0ba7e52`**
- byte-identical to the frozen #223 archive, which is expected because packaging excludes `tools/` and no
  application file changed.

`node tools/qa/package-acceptance.js --build --os-extract --browsers=msedge,chromium` passes **10 / 10**: structural
check; Node extraction with per-file CRC into a path containing a space and `ü`; extraction with the operating
system's own tool and byte comparison; Edge and Chromium open the extracted `file://` build offline with no page,
console or request errors and no broken images; each browser starts a career, plays eight quarters, saves, closes,
reopens the same profile, loads, and reports quarter 8 with **1,449,937 saved characters identical**.

The archive contains only `Federalis/index.html`, `Federalis/HOW_TO_PLAY.txt`, `Federalis/src/` (63 JS, 8 CSS, 1 JSON)
and `Federalis/assets/` (517 files, 514 WebP). It contains no tests, QA material, screenshots, research, development
notes or embedded saves, so it is spoiler-free. Build output: `dist/Federalis.zip`; checksum: `Federalis.zip.sha256` in
this folder (also copied beside the archive).

## Instrument corrections (not gameplay)

Two stale verification instruments failed on the current interface. Both were corrected, then rerun; no CSS or game
code was changed to make them pass.

1. `tools/playtest-a11y.js` still expected the old wizard's immediate name field. The opening now begins with the
   portrait gallery. The test walks the live steps as a player does; every dialog-focus assertion is unchanged.
2. `tools/qa/gui/interface-design.js` measured only `.shell > .main`'s 16 px bottom padding and ignored the nested
   `main.view`'s 118 px. The actual clearance below content is 134 px for a 71.5 px fixed quarter bar, so the
   "command bar exceeds the reserved space" assertion was a false positive. The measure now sums both containers.

## Pull-request reconciliation

Retained: #223 (frozen consolidation), #225 (accepted measurement), and this candidate. Retired with evidence
pointers, not deleted: #207 (baseline folded into #225), #217 and #219 (hardening folded into #223), #220
(distribution folded into #223), #221 (gameplay rejected; measurement folded into #225). Left untouched: #224
(unqualified, Claude's lane), #218 (unapproved Courts visuals), #222 (security evidence only), #203 (save QA review
only).

## Limits

- No merge, public release, spending or mobile development was performed. Owner merge authority is retained.
- The candidate is stacked on #225, which is stacked on #223; the chain still needs owner-approved promotion.
- The eight low GUI notes and the retained-history growth warning are stated above rather than hidden.
- The package hash proves the application is unchanged; it does not independently re-approve the frozen base.

## How to play

1. Rebuild the archive with `node tools/package.js`, or use `dist/Federalis.zip` from this machine.
2. Verify it: `sha256sum -c Federalis.zip.sha256` beside the archive (expected `7c35d3d6…`).
3. Extract `Federalis.zip` anywhere, open the `Federalis` folder, and double-click `index.html`.
4. The game runs offline in a modern browser; careers save in that browser on this computer.
