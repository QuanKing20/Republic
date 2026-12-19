# CH73 — Package Gate and Chamber Keyboard (internal comparison candidate)

Branch: `freebuff/ch73-package-gate-keyboard-1219`
Base: #360 CH71 `8a1966860a54d6123f6b14f7053307e36a4493be`
Status: **INTERNAL COMPARISON CANDIDATE — NOT AN APPROVED RELEASE. No production merge, default change or release approval.**

## What changed

- **General CI package gate contract** (`.github/workflows/test.yml`, `tools/qa/ch73/ci-package-gate.js`, `tools/qa/ch73/gate-lib.js`):
  - Only the regression shard whose file list contains `tests/chamber-ch71-combined.test.js` or `tests/chamber-ch73.test.js` runs `node tools/qa/ch73/ci-package-gate.js --prepare`. Other shards print that they skip the package build. No assertions were skipped, weakened or mocked.
  - The gate first unshallows a shallow checkout explicitly (`ensureAncestry`, bounded fail-closed fetch) so the build chain's `merge-base --is-ancestor` pin checks have real ancestry; a full clone is a no-op. It then runs `tools/qa/ch73/pin-preflight.js --fetch`. Preflight checks base CH71 `8a196686…`, all previous pins, all 59 build-chain commit pins in `build-commits.json` (including diff pins `b6bdc241…` and `f8247bdd…`, so shallow checkouts never fail inside `comparison-v8_4/build.py`), and all 117 pinned blobs with `GIT_NO_LAZY_FETCH=1`, bounded non-interactive batch fetches and hash checks. Missing pins fail closed with INFRA/SOURCE classes.
  - The gate then builds the genuine chain `CH65 -> CH68 -> CH71 -> CH73` and creates the real CH71 and CH73 ZIP packages. `--check` validates the recorded package receipts against the real ZIP SHA-256 and byte size.
  - `tests/chamber-ch71-combined.test.js` now explicitly fetches the exact CH68 base pin fail-closed via `requirePin(..., {fetch:true})` instead of crashing on a raw `git diff` in a shallow checkout. Its ZIP assertion remains mandatory.
  - Negative tests (`tests/chamber-ch73.test.js`) prove: a shallow clone missing the base commit rejects without fetch and acquires it with exact fetch; a bogus pin fails INFRA; a nonexistent or corrupt package ZIP fails closed.
- **Package-only Chamber keyboard overlay** (`tools/qa/ch73/chamber-ch73.js`, `chamber-ch73.css`, built at `dist/ChamberV849`):
  - Loads after CH70 and before CH61-R1/CH65-R1. All pinned CH71/CH70/CH68/CH67 source bytes and earlier overlays are unchanged; production `src/`, `index.html` and assets are untouched.
  - The seating plan has one roving tab stop (`tabindex="0"` on one seat, `-1` on all others), arrow keys and Home/End move seat focus, and original Enter/Space/click handlers still open the member profile. Accessible labels, `aria-posinset` and `aria-setsize` are set. No button or select action is replaced.
  - `tools/qa/ch73/LAUNCH.html` keeps all 26 CH71 modes and the all-off default; no autoselection.
  - Package-only compact desk CSS for CH70 Chamber A at `max-width: 1500px` keeps all six live legislator actions in the first view at 1280×720 while the full seating plan is visible.
- **Dedicated workflow** `.github/workflows/ch73-package-gate-keyboard.yml`: fail-closed preflight, builds CH65→CH68→CH71→CH73, creates CH71 and CH73 ZIPs, uploads artifacts, runs `--check`, and runs the focused 14-file suite.

## Verified locally (author-collected, Windows Chromium)

Command: `NODE_PATH=... node tools/qa/ch73/verify.cjs` → exit 0:
- `docs/ch73/verify.json`: **0 failures**, 12 size rows, 6 keyboard rows, 14 screenshots in `docs/ch73/shots/`.
- Launcher: 26 modes, default `Game/index.html`, four CH70 alternatives and provisional full play preserved; clicking provisional-full opens Chamber B + History A with `window.CH73` loaded.
- Default/off text parity vs CH71 V848: **12/12** (Legislature/History × dense/sparse/citizen × seeds 5/11).
- Chamber metrics for original / CH70 A / CH70 B at 1280×720, 1440×900, 1920×1080, 2560×1600:
  - CH70 A and B: **99/99 seats in view**, hemicycle fully in view, **6/6 live legislator actions in view** at all four sizes, 0 overflow, 0 clipped, exactly one roving seat tab stop.
  - Original: 99 seats / 6 live actions total; unchanged default layout (full seating is not above the fold in the original production design; 5/6 live actions in view at 1280/1440, as before).
- Real Tab navigation: member finder reached in **34 tabs (A), 38 (B), 40 (original)** at both 1280×720 and 1440×900, down from **135** in CH71. Filter and first roving seat are reached; 0 unnamed controls and 0 missing focus rings.
- Roving seat keyboard: ArrowRight/ArrowLeft moves and returns; Home/End go to first/last seat; **Enter, Space and real click** all open the member profile (3/3 true).
- **6/6 live controls reached by real Tab** at each variant/size. Keyboard Enter on the first chamber-business button yields the same `HM` and state hash across original/A/B: `b8|1546957:-947568467:1966160333` (**action parity true**).
- Zoom approximation (body zoom 1.25 and 0.8) at 1440×900 on Chamber B: 0 overflow / 0 clipped; overlay marker removed outside Legislature; 0 page console errors.
- Screenshots inspected: `chamber-A-1280x720.jpg` (all six live actions visible with full seating), `keyboard-seat-focus-A-1440x900.jpg` (focus ring on player seat), `chamber-B-1440x900.jpg`.

Focused suite (14 files): **133 tests, 133 pass, 0 fail, 0 skipped** (`PATH` needs Python for inherited CH63 tests). Includes new `tests/chamber-ch73.test.js`.

## Package

- `dist/Republic-CH73-Package-Gate-Keyboard-1219.zip`
- Local: **18,856,735 bytes**, SHA-256 `c781ac8d53ed7d734903332594140fc3f63dc897ec83faf855afda992c811307`
- 733 entries, **730 files verified on fresh extraction**, bad 0, nested ZIP 0, modes 26.
- `docs/ch73/package.json` and `docs/ch73/manifest.json` are the local receipts. Hosted artifact hash may differ only in inherited platform-generated manifest/sums files (same known pattern as CH68/CH71); adopt the hosted artifact receipt when available.
- CH84 correction (isolated packaging): the original local Windows hash `c781ac8d…` came from CRLF checkout hashing of `comparison-v8_4_2..5` inputs and case-insensitive path ordering. The canonical LF/POSIX package is **18,856,735 bytes**, SHA-256 `02f51942d46f196ccc5335596faf6e5bffaf28e4b28fe770bd1c1e183cd0d382` (identical to the hosted artifact); `docs/ch73/package.json` now records the canonical hash. See `docs/ch84/`.

## Hosted receipts

Pending for this branch head. Exact-head results will be recorded on draft PR and #63/#65 comments.

## Known limits and unclosed items

- Desktop Chromium only; no mobile, Firefox, Safari or human screen-reader check. Zoom is a body-zoom approximation, not native browser zoom.
- Original all-off layout is intentionally unchanged (long page; full seating not above the fold; 5/6 live actions in view at 1280/1440). Full seating above the fold and 6/6 live actions are verified for CH70 A/B at all four sizes.
- Keyboard finder count is now 34–40 tabs because 26–31 app/top-bar controls precede the Chamber seating panel; only the 99-seat list was collapsed into one roving stop. Further reduction would need a skip link or app-level focus order not in this package.
- CH69/CH74 inherited failures (`career-coverage`, `career-holdout`, productivity/real-interface) were not touched, waived or assessed as part of CH73. CH72/CH75 portrait work not touched.
- Package-only change; no production merge or release approval.
