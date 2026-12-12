# Cross-browser save integrity

Two candidates, measured separately on Chromium, Firefox and WebKit with one tool. This note records what the storage
paths do on each engine, what PR #110 already covers, and what is still not covered.

## Candidates

| Candidate | Branch | Revision | Storage files |
|---|---|---|---|
| #198 nominee save correction (accepted) | `freebuff/nominee-save-determinism` | `0e8b30e3` | `src/save-store.js` `07ecfb17…` |
| #200 Legislature candidate | `work/career-legislature-closure` | `df36477b` | `src/save-store.js` `07ecfb17…` |

The two trees ship the same `src/save-store.js`, `src/save-browser.js` and `src/save-worker.js` (identical blob hashes).
The nominee correction is only in #198: `relinkNominees()` is present there and absent from #200 and from #198's base.

## Method

`tools/qa/save/cross-browser-save.js` serves a candidate tree from `http://127.0.0.1` (Firefox and WebKit restrict
storage on `file://`) and drives the game's own functions (`sv`, `ld`, `mnLoad`, `saveText`, `slotText`, `SB`) with a
fresh browser profile per engine. It measures 22 cases in each engine, plus three identity cycles. A case that fails
because of a documented candidate gap is marked `known`; everything else counts as a failure.

Playwright 1.65.2, Chromium 159.0.8154.6, Firefox 159.0, WebKit 27.2. Evidence:
`QA/screenshots/save-integrity/cross-browser-save-nominee-198.json` and `…-legislature-200.json`.

## Results

| Engine | #198 passed | #198 known gaps | #200 passed | #200 known gaps |
|---|---|---|---|---|
| Chromium 159.0.8154.6 | 22 / 22 | 0 | 21 / 22 | 1 |
| Firefox 159.0 | 22 / 22 | 0 | 21 / 22 | 1 |
| WebKit 27.2 | 22 / 22 | 0 | 21 / 22 | 1 |

The one #200 gap is the same on all three engines: after a load, a confirmed nominee is two records.

```
1608: G.pool.1608 | G.ex.nom.0.cands.0
1611: G.pool.1611 | G.ex.nom.1.cands.0
```

It also appears in ordinary play: five save and load cycles in the #200 tree showed the duplicate set in 5 of 5 cycles,
with no nominee test involved. #198 shows 0 duplicates in the same cycles and both records shared with `G.pool` in all
three engines. This is the defect #198 corrects. It is not a defect #200 introduced; #200 branched before the
correction. Do not merge #200 into a line that lacks `relinkNominees()`, or the split ships.

## What each engine did

The same behaviour on all three engines unless a column says otherwise:

- `localStorage` is available; a career starts and saves through `sv` and through the **Save & load** panel (rail
  button, slot picker, Save, Load) with the saved text, quarter and Office screen intact.
- Five save/load cycles (play four quarters, save, play four more, load) return the exact save text every time.
- A format-10 save (the v11 field removed) and a format-9 save (v10, v11 fields removed) both load and migrate to
  v11 with the quarter and name intact.
- A packed legacy slot loads; damaged packed data is refused and the live career is untouched.
- An interrupted write (`QuotaExceededError` on the next `setItem`) returns false, raises the storage warning, keeps
  the previous slot byte for byte, and that slot still loads.
- A **real** full quota: 79 × 64 KiB of filler were accepted before the engine refused the next write (≈ 5.06 MiB in
  all three engines). The game refused the save with "Browser storage is full, so this save did not go through…", kept
  the previous slot, left the empty slot empty, and saved normally once the filler was removed.
- A 160-quarter career is 5,272,278 bytes (Chromium), 5,600,592 (Firefox) and 5,439,787 (WebKit) as plain JSON. The
  plain text does **not** fit the quota in any engine (`plainWouldFit: false`), the packed slot is 917,888 / 941,557 /
  927,940 bytes, decodes to the exact save, and survives a reload and **Continue**.
- IndexedDB (`?storage=idb`): the adapter is ready, reads a packed `localStorage` slot as `legacy`, writes three
  save/load cycles exactly (`source: "indexeddb"`), keeps the committed record when a write throws, and keeps the save
  across a reload.
- A database `open()` that never answers: the adapter times out, marks all four slots unreadable, refuses the save,
  and the default `localStorage` page in the same profile still saves.
- With `indexedDB` removed entirely: the opt-in path refuses cleanly and the default path still saves.

No page errors were raised in any of the 6 engine runs.

## Review of the existing tooling in PR #110

`claude/elegant-johnson-wlx0tc` at `87e02740` adds `cross-browser-storage.yml` with three jobs. What it covers, and
what a reader should not assume:

1. `idb` — runs `save-storage-ui.js --browser=<matrix>` and `--worker` on Chromium, Firefox and WebKit. This is real
   cross-engine coverage of the opt-in UI, the adapter's transaction checks and its worker path.
2. `career` — `cross-browser-career.js` on Chromium (`file` and `http`), Firefox (`http`) and WebKit (`http`): wizard,
   play, save, export, import into an empty profile, reload, corrupted slots and imports, newer-version refusals, and
   migrations. The strongest existing coverage.
3. `stress` — Chromium only. `save-store-browser.js` (adapter transactions, failed write, previous save preserved, a
   160-quarter load from IndexedDB) and `save-storage-active-stress.js` (four careers, up to ~10 MB each) never run on
   Firefox or WebKit. The workflow name is broader than this job.
4. `save-store-conflict.js` — the two-page revision-conflict test that `docs/research/storage-cross-tab-conflicts.md`
   says to run on all three engines — is not in #110's tree, so no workflow runs it there. It exists in both
   candidates. Concurrent tabs are therefore not covered by #110.
5. No job in #110 measures a full quota, an interrupted write, a damaged *packed* slot, a database that never opens,
   or a profile with no IndexedDB. Those are the cases this note adds.
6. PR #110 is open, `CONFLICTING` with `chatgpt/integrated-alpha`, and its own test plan still lists exact-head hosted
   checks as unchecked. Neither candidate contains it.

## Reproduce

```
NODE_PATH=<playwright node_modules> node tools/qa/save/cross-browser-save.js \
  --root=<candidate worktree> --label=<name> --browser=all --cycles=5 --quarters=160 \
  --json=QA/screenshots/save-integrity/cross-browser-save-<name>.json

node --test tests/save-cross-browser.test.js     # guards both records, then runs Chromium live
```

## Limits

- These are Playwright browser builds, not a player's installed browser. WebKit 27.2 is Playwright's WebKit, not
  Safari on macOS or iOS; Chromium and Firefox are current Playwright builds.
- One profile, one tab per case. Concurrent tabs are #110's `save-store-conflict.js` job, not this one.
- The worker path (`?saveworker=1`) is exercised by #110 on all three engines and is not repeated here.
- Quota figures are what this machine's engines accepted (79 × 64 KiB). Other platforms can report a different limit;
  the game's behaviour when refused is the measured result.
- Timing was not measured.
- Storage with a real site origin (`https://`) and browser quota prompts was not exercised; the origin is
  `http://127.0.0.1`.

- Timing is measured by `tools/qa/save/long-career.js`; see `consolidated-candidate-acceptance.md` for the frozen
  consolidated candidate (#204).
