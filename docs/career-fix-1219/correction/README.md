# CAREER-FIX-1219 correction — election-night consequence accuracy and evidence integrity

Assignment recovered from #65 comment `7873186055` (independent review `7873124049`). The correction had not been started when recovered: the branch was clean at `6eb923d95767e19cb0cb2c3b489c706ae08683e0` and PR #392 showed only the previous commit. Completed TECH-QD work was not redone. No production merge or spending occurred.

## 1. Evidence-integrity regression: cause

Hosted run `50527632866` failed shard 4 at `tests/career-fix-1219-evidence.test.js:27`: recorded `srcTreeSha256` `930b348134589a4c61d47d80fd2b6a49ec97ea34ac4c8fea604a735007ee403a` versus checked-out `4324f67762e7b853e791ea190963284679664b488d6fdcbb9a4e955fc54ca560`.

The cause was a line-ending measurement bug, not a different source tree:

- The original harness hashed raw Windows worktree bytes for the 63 `src/*.js` files. `core.autocrlf=true` gave CRLF on 59 files and mixed line endings in `src/career.js`; that is the `930b…` pin.
- Linux CI checks out the same tracked files with LF and hashes `4324…`.
- Per-file investigation: 63/63 historical `src/*.js` files normalize to LF equal to their Git blob contents at `6eb923d9`. `src/` has 73 tracked entries (63 JS files plus 10 CSS files excluded by the JS gate). The worktree had no untracked files at inspection (4139 tracked files total). Inventory and every per-file raw and LF hash are in `provenance.json`.
- The CI test merge `9c6404306842621e84a1f71db50d01b0eccb2b2a` (merge of `6eb923d9` into `c42c7868`) has a `src/` tree identical to branch head `6eb923d9`; `git diff refs/tmp/pr392-merge HEAD -- src` is empty.

The original evidence under `docs/career-fix-1219/{raw,shots,summary.json,summary.csv,receipts.json,screenshot-manifest.json,README.md}` is retained unchanged as historical provenance. It is not replaced. The integrity gate is kept and strengthened: `srcTreeSha256` is now an explicit LF-normalized per-file identity (`sha256` of sorted `name:sha256(LF bytes)` lines), and each run also records the raw worktree hash. Current correction evidence is in this `correction/` directory and is tied to the new exact source.

## 2. Election-night consequence fix

Confirmed defect: a loss with a simultaneously expiring held seat set `off=-1` / `Former official` but the election-night consequence still said `You keep your current office.` All four accepted State Senate filers in the historical panel showed this contradiction.

Fix (no election result, RNG, threshold, seat-rule or save-schema change):

- `src/career.js`: `consq(C, r, ended)` now states the simultaneous term expiration when the held seat ended: `Your current office was also on the ballot in this election, so your term ends and you leave office.` It then keeps the existing next-campaign sentence. Unexpired-seat losses still say `You keep your current office.`
- `src/sim.js`: after the final held-seat resolution and before run reset, `elect()` recomputes the displayed consequence from the existing `C0`/`C0.res` when the player's race is on the election night (`if(C0&&C0.res&&G.en&&G.en.mine) G.en.cons=consq(...)`). The result, `G.off`, RNG and save fields are untouched.

Real `elect()` unit assertions (`tests/career-fix-1219.test.js`, 8/8 pass) cover:

- expiring primary loss (`OH/R`, `houseUp=true`, `off=-1`, explicit term-expiration text, no keep-office text);
- unexpired primary loss (`ND/D`, `houseUp=false`, `off=0`, `You keep your current office.`);
- expiring general loss (`OH/R`, `houseUp=true`, `off=-1`, explicit term-expiration text);
- unexpired general loss (`ND/R`, `houseUp=false`, `off=0`, keep-office text);
- win (`FL/R`, `off=3`, `State Senator`, sworn-in text, no keep/term-expiration text);
- no contest / withdrawal (`FL/R` sit-out, no player race, empty player consequence, no false keep-office text).

## 3. Frozen real-browser panel rerun

The frozen panel (`docs/career-fix-1219/panel.json`, SHA-256 `510ebb023147ce6c25cbbf2610f14b565dc5b6d8ad213e8258f4fe7c6ad114bf`) was rerun against the new exact source. The harness now captures both state text (`en.cons`) and rendered election-night result text (`uiText`, from the real `.night` DOM) and asserts the result is not contradictory.

- Exact source: 63 `src/*.js` files; LF-normalized `srcTreeSha256` `f38dfa132237000e75774963ac0be7b3d9d7a24f5e99cebeda84b6d7d00ab793`; Windows raw hash `f7f149bd8dac29c132f46135a73a892f4cdf9b3792e0171f044a772f2837cfd5`.
- `career.js` LF SHA-256 `3caaea24ca29fe4f3b64e45751446acf874e2819967e54cb42c046d49859570a`; `sim.js` LF SHA-256 `51cc0a0b3d20f03b8e08f244a2da0b1646812f206d810500845aa47b137e5023`; entry `index.html` SHA-256 `3eeb5f701e14a953585da1529de67c0a4c7a23f4fc21cfb3533836cc1306235b`.
- Parent #386 advance `8e74eee5bbdb0724d6b9d1da9e50d03e669fe145` was compare-inspected: 88 changed files are TECH-QD QA/evidence only, with no `src/` or `index.html` change. It was not integrated or rebased; the panel base pin `c42c7868c9008968498d17ef0e697bd3565adfd9` stays distinct.
- Six frozen cases completed: 0 failures, 0 page errors, 0 console errors.
- Legitimate target-seat registrations: 4/4 (`fl-r-9103`, `oh-r-9105`, `mn-d-9105`, `nv-d-9105`); target-seat matches: 4/4; mismatch: 0.
- TX/D remained a natural blocked filing (852/1000 signatures) with no campaign created. NE/D no-Senate control refused with unchanged state.
- Save & Load pairs: 10/10 exact (`saveText` hash, fields, registration): 4 post-registration, 4 post-outcome, 1 post-natural-block, 1 no-seat control.
- Natural outcomes: 4 registered cases, 4 election nights, 4 primary losses, all 4 ended `Former official` (`off=-1`); 0 higher-office wins.
- Consequence accuracy: 4/4 explicit simultaneous term-expiration state texts; 4/4 rendered election-night UI texts contain the same statement; 0/4 contradictions in state text or rendered UI.

### Honest limits

- All four accepted filers still lose the primary under the frozen policy and leave office with their expiring House seat. No natural higher-office win occurred in this panel, so win progression is verified by the real `elect()` unit fixture, not by a forced win.
- Original historical raw runs still contain the old `You keep your current office.` defect; they are preserved as historical provenance and are not counted as current-candidate evidence.
- The corrected consequence is a text recomputation only; no election result, RNG, threshold, seat rule or save schema changed.

## Reproduce

From `C:/Users/dquan/Projects/Republic-career-fix` (branch `freebuff/career-filing-fix-1219`):

```bash
node --test tests/career-fix-1219.test.js tests/career-fix-1219-evidence.test.js
NODE_PATH="C:/Users/dquan/Projects/Republic/node_modules" node tools/qa/career-fix/career-fix.cjs --case=<id>
node tools/qa/career-fix/summarize.cjs
node tools/qa/career-fix/receipts.cjs
```

The harness writes correction raw runs to `docs/career-fix-1219/correction/raw/<case>.json` and screenshots to `docs/career-fix-1219/correction/shots/<case>/`. `summary.json`, `summary.csv`, `receipts.json` and `screenshot-manifest.json` are generated in `docs/career-fix-1219/correction/`. Original evidence paths are not written by these tools.
