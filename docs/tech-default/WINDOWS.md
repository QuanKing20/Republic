# Windows qualification — actual repository source

Status: **passed** on Windows with one confirmed rendering defect corrected. Base draft #417 exact commit `daa4bcb7b93affac420232c5171cd850128482c2`; branch `freebuff/runtime-default-windows-1219`. No production merge, no global IndexedDB default, no arithmetic default, no visual or portrait redesign, and no inherited pins changed.

## Environment

- Windows `win32`, release `10.0.26300`, x64, 16 CPUs.
- Node `v26.14.0`; Playwright `1.65.2`.
- Installed Windows Chrome `159.0.8154.110` at `C:/Program Files/Google/Chrome/Application/chrome.exe` (headless, disposable profiles in `os.tmpdir`; no owner saves used).
- Browser flags: `--disable-gpu --force-color-profile=srgb --font-render-hinting=none --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows`.
- Frozen clock `2026-12-19T14:00:00Z`; natural careers from `docs/tech-next/natural-walk.json` (OH state legislator, CA citizen/organizer).
- Evidence written by `tools/qa/tech-default/windows-qualify.cjs` to `windows.json`; result `ok: true`, created `2026-12-20T00:01:20.039Z`.

## Confirmed defect and fix

**Retained shell kept the previous tab's scroll position.** On `?tfui=1`, the reused shell preserved `.shell > .main.scrollTop` across a tab change. The original renderer replaces the shell and therefore opens the new tab at the top.

Reproduction on actual Windows Chrome, 1440×900:

| Flow | Standard renderer | Retained `?tfui=1` before fix |
|---|---|---|
| Scrolled People to 220, then clicked Office | `0` | `220` |

Fix in `src/ui.js` (`tfShell`, retained patch path):

```js
oldView.outerHTML=view;
// The original renderer replaces the shell on a tab change, so the scroll container starts at the top. A reused shell must match that, while same-tab renders keep the restored scroll position.
if(tab!==LT)main.scrollTop=0;
```

Regression test added in `tests/tech-default-source.test.js`: `retained shell scroll matches original markup: reset on tab change, kept on same-tab render`. Focused run: **9/9 pass** (`node --test tests/tech-default-source.test.js`).

Hashes:

- `src/ui.js` before: `4dd42cd1eeb21149745c5eef6179a212b01bcff190ab21f559d7d13c4d64e429`
- `src/ui.js` after: `8ad725b3fbb4de4cda0a3347f081c19125e8d990d935d2eca5869e665d827ca2`
- `tests/tech-default-source.test.js` after: `bde0a15d567a648d814cd482b5542acd1bb6414226aa3616480d3a3d8bfcbd25`
- `tools/qa/tech-default/windows-qualify.cjs`: `00f93caccc0ce147a897da9b0914d20f52b542a21e0bea771268df8ada04a3c8`
- `docs/tech-default/windows.json`: `e7267d465adfbf8d6ca34ba9c8dda0f05b484b17c215bb715d3fdc4f4b045122`

The result JSON records `baseCommit` `daa4bcb7…` and the post-fix source hashes above; the branch commit containing that exact tree is reported in the pull request and ledger comments.

## Renderer evidence

- **96/96 tab pairs exact** across two natural careers (OH, CA) × three desktop sizes (1280×720, 1440×900, 1920×1080) × 16 tabs (Office, Stories, People, Elections, Legislature, Draft, Laws, Executive, Courts, Justice, State, Economy, Energy, News, History, Office).
- Each pair compared PNG SHA-256, `#app` and `#bar` HTML, focus element, view/main scroll, normalized saved state, drawer presence, page horizontal overflow and broken images. Zero mismatches, zero overflow, zero broken loaded images.
- **6/6 keyboard checks exact**: rail focus + Enter, Tab focus target, Main menu Enter, Resume Enter.
- **Scroll checks exact**: opening/closing the Save drawer preserves People scroll `220` at 1280 and 1440; tab change resets scroll to `0` on both renderers at 1440.
- **1440 interactions exact** (OH and CA): Save drawer, Help drawer, typed Draft text, People search typing at scroll `320` (updated in place), Main menu, Resume. Both renderers matched pixel, DOM, focus, scroll and state.
- Sample exact pairs: `CA-1440x900-State` PNG SHA `71540a5ec913fbaa092f1ceaca90c05dae7b06638fdf52805ce4fdc7fdadbf9c` (standard = optimized); `OH-1440x900-Legislature` PNG SHA `8e9db482fc42a7f6283aed45e799dbc6bd168541542f0677b32d3610cc44f3db` (standard = optimized).

## Save, persistence and migration evidence

All storage cases use disposable browser profiles and pass:

- **Legacy `file://` actual source**: created career, advanced 2 quarters, saved manual slot 1, exported `1,020,576` bytes; live text and export identical, SHA-256 `4af2610597050a89a190aec28745977f7ed87ebf0e6f7ecfd57bc17609a5a85b`; `SB.enabled === false` on ordinary `file://` (no global IDB).
- **Hosted `?storage=idb` default worker**: fresh profile imported the legacy export; automatic revision 1 was identical to live imported text, worker id 1 active, toast confirmed autosave; advanced to Q3, Save and quit, close/reopen, Continue loaded the exact expected quarter and text.
- **Explicit `saveworker=0` rollback**: import stored revision 1 exactly, reload Continue exact, stored text matches worker run; no Worker object created.
- **Same-origin legacy preserved**: hosted `?storage=idb` loaded legacy slot 1 from localStorage without changing legacy keys/values on open, load or first save; IDB revision 1 saved exact text.
- **Two-tab conflicts**: stale confirmation from tab B failed without overwriting tab A's slot 2; prompt kept live career, refreshed metadata and offered only the remaining free slot (slot 3), never stale slot 2; occupied replacement prompt offers no save slot; orphan legacy label `rpm2` blocks that slot without IDB write.
- **Three-deep queue block**: with three saves pending, a fourth save click and `n` quarter-advance key were blocked with the pending notice and unchanged state; after release the queue wrote `[1,2,3]`, stored revision 3 matched live state exactly (Q3).
- **Worker failure recovery**: committed revision 1 and Q1 remained stored while failed Q2 save reported error; retry succeeded with revision 2.
- **Synthetic quota failure on import**: live imported career stayed open with error/toast and no IDB record; restoring storage and retry saved revision 1 exact.
- **v10 → v11 migration**: v10 export (no `G.cau`) imported, migrated to v11 with `cau` array, auto-saved revision 1 exact, reopen Continue exact.
- **Legacy origin unchanged**: file profile localStorage keys/values identical after all import/export work.

## Arithmetic / background processing evidence

- Default mode reported `off` (no arithmetic default).
- Actual OH career, 20 real quarters each in `off`, `hybrid`, `partition`, `scalar`: **0 full normalized state differences** across all 20 quarter hashes in each mode; no page errors.
- `hybrid` and `partition`: 22,049 hits, 51,859 misses, max `6391` entries (bounded below 8,192), 45,468 evictions; `scalar` cache entries `0`.

## Limitations

- Runtime is installed Windows Chrome in headless mode on disposable profiles; this is automated actual-browser evidence, not a manual human playthrough.
- Quota exhaustion is synthetic (injected write failure), and worker failure is simulated; real disk exhaustion, browser process crash and OS power loss were not measured.
- Performance benchmarking was not repeated here; prior Linux package performance results in `README.md` remain prior evidence only.
- Run was produced at the exact base commit with the fixed `src/ui.js` tree above; the branch commit and hosted checks are recorded in #63/#65 and the pull request.

## Reproduction

```sh
node --test tests/tech-default-source.test.js
node tools/qa/tech-default/windows-qualify.cjs
```

Writes `docs/tech-default/windows.json` and exact-pair sample screenshots in `docs/tech-default/windows-shots/`.
