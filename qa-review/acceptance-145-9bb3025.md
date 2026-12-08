# Independent technical acceptance — #145 `9bb3025` and Freebuff's `cbf08ba` (claude-qa, Dec 7)

Technical acceptance, not a GitHub approval (see `independent-review-options.md`: no one can currently give an approval GitHub counts). No merge, no `main` write, no settings change.

## A. #145 at `9bb302576a4db06dd8ad2749caec1bd5633a17fe` (= #141 `ff5dc4f` + my five-commit series + Claude 1 `8e8dcf3`)

| Check | Result |
|---|---|
| Delta against `ff5dc4f` | 25 files: my series (8 files), Claude 1's simulation work (src: `career, congress, hq, mind, office, screens, sim, world`), measured timing data. **No file under `assets/`** |
| Packaged game against the `ff5dc4f` package | 587 files; exactly the 8 `src` files above differ, every asset byte-identical (approved artwork preserved) |
| Hosted checks (read at completion) | Regression shards 1-4 pass, `quick`, `real-interface`, `visual-atlas`, `windows`, `inventory`, `test` all success; the remaining jobs are intentionally skipped on a PR |
| Offline boot (`file://`, network off), Chromium, Firefox, WebKit | 0 page errors, 0 broken images |
| Packaged-game acceptance (`tools/qa/package-acceptance.js`, new) | 10 of 10: zip structure, Node extraction into a path with a space and an umlaut, `unzip` extraction byte-identical, offline open in 3 browsers, save survives a full browser restart (1.44 M-character career identical), sha256 of the zip `9ec0ff68...` |
| Long-career storage (save, restart, full disk, damaged record) | 18 of 18 (3 browsers x localStorage/IndexedDB x 200/400/800 quarters) |
| Keyboard at 100% and 200% text | 834 stops each, 0 defects, 0 page errors |
| Migrated saves (six genuine v8, v9, v10 saves written at historical commits) | all load, play 40 quarters, re-save as v11 and reload identically; all 18 imports through the packaged build in 3 browsers succeed with 0 page errors |

What I did **not** run locally on `9bb3025`: the full regression (the four hosted shards ran it and passed; repeating it would duplicate active work).

### Correction to my own earlier reporting: the shard refit did not deliver what I predicted
I predicted a critical path of about 163 s from refitted durations. The hosted run on `9bb3025` took **173, 199, 216 and 320 s** (before the refit: 109, 150, 166 and 337 s on `ff5dc4f`). The slowest shard improved by about 5%, not 40%.
Cause: per-file durations ingested from hosted logs are not additive. Files run three at a time, so a file's recorded time grows when it shares the shard with other heavy files. The refit packed seven heavy files (qa-diag, the m14b family, productivity-ceiling, qa-advisor) into shard 1, whose recorded 489 s became 703 s measured.
A second fit from the new logs spreads them (4, 1, 5, 5 heavy files per shard; recorded work 522-527 s each; predicted 177 s): `qa-review/patches/test-times-for-9bb3025.json`. It is **unconfirmed until a hosted run**, and may need a third iteration; the lasting fix is to time files alone (`node tools/ci/shard.js measure --parallel=1`), which makes the sum additive. The owner's decision whether this is worth a CI run.

## B. Freebuff's pending integration `cbf08ba5a6ffb2e55f6a525586289318c85776bc` (`freebuff/integration-145-r2` = `9bb3025` + 3 commits; no PR, no hosted run exists for it)

Local, exact commit:

| Check | Result |
|---|---|
| Full regression | **1183 of 1183** (the hosted shards counted 1,172 top-level tests on `9bb3025`; the difference is Freebuff's new tests) |
| Delta | 22 files; `src/` limited to `career, hq, menu, screens, storyui, ui4.css`; no assets, no `SAVE_VER` change |
| Packaged game against `9bb3025` | only those six `src` files differ; assets identical |
| Simulation unchanged by the integration | same seed and 60 quarters: saved text identical **except** the new optional election-night record `G.en.shares/names/mine/myShare/myPoll` (5 fields, no RNG consumed; the rest of the save is byte-identical to `9bb3025`) |
| Old saves | six genuine v8-v10 saves load and play on; a record without the new fields renders (the official-result block simply does not appear) |
| New official-result block, adversarial | player named `<img src=x onerror=alert(1)>`: rendered as text (escaped), no raw tag; present after the night, absent without the record |
| Packaged-game acceptance | 10 of 10 |
| Keyboard, 100% and 200% text | 834 stops each, 0 defects, 0 page errors |

Observations for Freebuff (not blockers): the official-result block is shown only until the next campaign starts (it is keyed to the election year), so a player who has already begun the next race no longer sees the last result on Elections; whether that is intended should be a stated design choice.
Not checked by me on `cbf08ba`: the 1440 x 900 decision-fold clearance that #144 failed (Freebuff owns that gate and its report is in `QA/vertical-slice/`); the full hosted acceptance set, which needs a PR.

## C. Windows

The owner's real-Windows run of the isolated procedure on `9bb3025` passed (reported in #63). Its zip sha256 (`E8FD47FE...`) can never equal a Linux zip hash (timestamps differ); the right comparison is per file: run `tools/qa/package-acceptance.js` on both and use `--compare`, as `docs/WINDOWS-ACCEPTANCE.md` describes. Still not verified by anyone: SmartScreen, OneDrive paths, 125-150% scaling, and a manual wizard-to-save-reopen play-through on Windows (procedure in section D of that document).
