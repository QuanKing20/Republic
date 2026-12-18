# CH57-R1 — portability, holdout evidence and People copy/height follow-up

Continues draft PR #344 on branch `freebuff/chamber-portrait-catalog-pilot-1217`, from the previous CH57 head `eff8951cb30e467da37b6c4274436b4e772dffc8` (exact #340 base `19db7c22c7e88b038b233197378abb31356a45cb`). Default-off candidate only. No new portraits were generated. No production merge, release or owner approval is claimed.

## 1. Hosted hash failure — root cause and fix

Run 50292371322, regression shard 2 job 155125474915 failed `tests/chamber-ch57-portrait-catalog.test.js:43`:

- expected `c723279d0314da7d3743e4a611382a5bc788c2844d160b34a317020074d33d72`
- actual `845beb2399ca42eee0d10f0328d21b75a615e47661ce73e1c447e2e4c81a597a`

Proof of the cause:

- Git blob at base and candidate head: `git rev-parse 19db7c22c...:assets/portraits/index.js` = `git rev-parse HEAD:assets/portraits/index.js` = `b5e5644bc160a566507ff4a023098c6ec392d836` (identical committed bytes, LF).
- Committed LF bytes SHA-256 (`git show ... | sha256sum`): `c723279d...` (the test's expected pin).
- Windows working-tree file is checked out CRLF (`core.autocrlf=true`, no `-text` rule for this path). Hashing working-tree bytes gave `845beb23...` (the actual value). Linux CI checked out LF and hashed `c723279d...`.

Fix (does not touch the base index or production files):

- Added `tools/qa/ch57/catalog-hash.cjs`. Canonical identity = UTF-8 decode → normalize `\r\n` to `\n` → SHA-256. The result is `c723279d...` on both LF and CRLF checkouts. It also computes the git blob SHA-1 (`b5e5644b...`) over the same canonical bytes.
- `tools/qa/ch57/build-catalog.cjs` now records:
  - `baseIndexSha256`: `c723279d0314da7d3743e4a611382a5bc788c2844d160b34a317020074d33d72` (canonical LF, equals committed blob bytes);
  - `baseIndexGitBlob`: `b5e5644bc160a566507ff4a023098c6ec392d836` (committed blob id);
  - `baseIndexHashMode`: `canonical-lf`;
  - `baseIndexSha256LegacyCrlf`: `845beb2399ca42eee0d10f0328d21b75a615e47661ce73e1c447e2e4c81a597a` (historical Windows working-tree pin retained, not overwritten).
- Extended `tests/chamber-ch57-portrait-catalog.test.js`:
  - canonical SHA-256 equals `c723279d...` regardless of LF/CRLF checkout;
  - git blob id equals `b5e5644b...`;
  - legacy CRLF pin is exactly the CRLF variant of the same bytes;
  - synthetic LF and CRLF inputs hash identically;
  - a tampered index (changed id) changes both canonical SHA-256 and git blob id and is rejected;
  - frozen v1 catalog, recorded picks/faces, 100 base ids and existing saves are unchanged.
- The frozen v1 catalog is untouched; catalog v2 stays opt-in only; save version stays 11; `G.catV` remains optional. No old pins were removed.

## 2. Inherited career holdout failure (no simulation edits)

`tests/career-holdout.test.js:43` (`passive and noisy play is not ejected from every office`, requires `holding >= 2`) was reproduced against both the exact #340 base worktree and the CH57 candidate with identical commands, seeds and machine (Windows 11, Git Bash). Full receipts: `docs/ch57-r1/holdout.json`.

| Node | Base `19db7c22c` | Candidate `eff8951cb` | Result |
| --- | --- | --- | --- |
| `v22.23.5` (hosted CI version; `npx -y node@22.23.5 --test tests/career-holdout.test.js`) | fail 1 / pass 3, exit 1, `1 of 5 hold one` | fail 1 / pass 3, exit 1, `1 of 5 hold one` | identical failure |
| `v26.14.0` (`node --test tests/career-holdout.test.js`) | pass 4 / fail 0, exit 0 | pass 4 / fail 0, exit 0 | identical pass |

Per-career probe at Q64 (same script against both trees):

| Career | Node 22.23.5 base = candidate | Node 26.14.0 base = candidate |
| --- | --- | --- |
| cautious/OH/D/301 | held 0, won 4, lost 1, elections 5, age 52 | held 1, won 8, lost 0, elections 8, age 62 |
| chaos/TX/R/302 | held 0, won 4, lost 4, elections 8, age 52 | held 1, won 3, lost 4, elections 7, age 46 |
| idle/NE/D/303 | held 0, won 2, lost 6, elections 8, age 46 | held 0, won 1, lost 7, elections 8, age 42 |
| statesman/KY/R/304 | held 0, won 6, lost 3, elections 9, age 61 | held 1, won 7, lost 1, elections 8, age 61 |
| grassroots/VT/D/305 | held 1, won 5, lost 1, elections 6, age 50 | held 1, won 5, lost 1, elections 6, age 52 |

- **Finding:** inherited and Node-version dependent, not introduced by CH57. On each Node version base and candidate are identical per career. The difference is between Node 22.23.5 and Node 26.14.0 (holding 1/5 vs 4/5). No simulation files changed in CH57 (`19db7c22c..eff8951cb` touches tests, docs, tools and QA assets only). No simulation mechanics or test thresholds were changed in this portrait lane.
- Evidence is posted to the political correctness lane in #63, #65 and #344 for separate investigation.

## 3. Candidate-only People follow-up: less copy, less vertical space

Same portrait identities, same stable chamber plan, same optional catalog and same save compatibility. Only overlay presentation changed (`tools/qa/ch57/chamber-ch57-people.js/.css`).

- **Copy reduced without losing counts/meaning:**
  - Status is now one short line: `Showing 98 of 98 colleagues · N match filters` (was `Showing ... chamber colleagues. Select a colleague to pin their dossier.`). Filters still show the match count.
  - Plan note is one compact line beside the count: `38 of 98 show initials · reserved faces; chamber: 60 painted / 38 initials` (was two sentences repeating the full chamber plan). It stays visible in every layout, filter, cluster and selection; the full explanation is the note's tooltip (`title`), and `ch57-status` keeps `role="status"`.
  - Hero meta box is a single line: `Leadership desk · State House · 98 colleagues · 60 painted / 38 initials` (catalog opt-in adds `· v2 +12`).
  - Summary relationship note is `Trust: friendly ≥15, wary ≤−15.` with the original sentence kept as its tooltip; the distribution bar and percentage labels are unchanged.
  - Empty dossier is `Select a colleague to pin their dossier here.` (was a long paragraph). Whole-chamber hint sentence removed (the group list is adjacent). No-caucus note shortened to `No caucuses yet; they form as members share concerns.` Catalog bar shortened.
- **Vertical space reduced:**
  - A/C hero 82 → 72 px; B hero 108 → 96 px; h2 size slightly reduced; smaller top/bottom gaps.
  - Toolbar padding, gaps and control heights reduced (30 px controls, 28 px tabs); summary band padding/gaps reduced; panel padding 11/12 → 8/10 px, grid gap 11 → 8 px, panel headings tighter.
  - Roster header is a single compact row; majority and leadership groups tighter; cards/rows/table/dossier spacing trimmed; C table viewport raised from `100vh - 300px` to `100vh - 270px`.
  - At 1440×900 A shows 3 card rows instead of 2.5; C shows 6 table rows instead of 5; 2560×1600 A shows 6 card rows.
- **Preserved:** 12 identities / 60 stages, v1 freeze, v2 opt-in, 100 base identities, recorded `G.pf`/`app.pid`, stable unfiltered plan, initials fallback in roster and dossier, B real committee/caucus groups, axe 0, keyboard/search/filter/dossier/Former behavior, default-off pixel equality.

### Same-size before/after and review material

- `before/` and `after/`: identical 1440×900 JPEG captures for sparse OH42 and rich net22 in A/B/C (same seed/fixture, same size). `before/` is from the previous head `eff8951cb`; `after/` is the new capture.
- `before-after-sparse-1440.jpg`, `before-after-rich-1440.jpg`: side-by-side contact sheets (before left, after right).
- `age-sheets/pilot-01..04.jpg`: independent-reviewable five-stage age sheets for all 12 identities (28/42/57/72/85), same as `docs/ch57/sheets/`.
- `coverage.json`: portrait coverage for the 12-seed panel (1,386 members: 762 painted owners, 624 initials = 45.0%; per-seed counts and new-ID uses). No new portraits were generated; earlier author review uncertainties remain (see `docs/ch57/README.md`).

## Verification (this revision)

- `node --test tests/chamber-ch57-portrait-catalog.test.js`: 6/6 pass (includes new canonical hash, git blob, LF/CRLF and tampered-index checks).
- `tools/qa/ch57/install.cjs dist/ChamberV84/Game` → candidate overlay JS SHA-256 `80ae6fc45a1eb5dce0bf865c4ac0ee3e0659c4fa72f12e92e29a428e1bd70413`; CSS `0a76cd6bcc20f79a3939270cd428eaa2a51cb4b2dfe21a920c650497364daba3`; catalog JS embeds canonical hash fields.
- `NODE_PATH=... node tools/qa/ch57/audit.cjs`: `pass:true`, 0 failures (12-seed plan invariant, 48/48 dossier checks, default-off pixels equal, axe 0, save preservation, catalog v1 freeze and v2 save/load/8-quarter checks).
- `NODE_PATH=... node tools/qa/ch57/capture.cjs`: 32 matched 4-size captures + 9 extras, 0 errors/overflow/clipped; contact sheets regenerated.
- Career holdout receipts above (`docs/ch57-r1/holdout.json`); no simulation change.
- Node 22 and Node 26 focused CH57 test? The portrait test is platform-independent; the hash test exercises both LF and CRLF. Hosted re-run of the exact new head is pending at publication time.

## Limitations

- Hosted CI for the new head must confirm the Linux regression shards; local evidence is author-collected Windows only.
- Inherited career holdout failure remains on Node 22.23.5 (political correctness lane); no fix was attempted here.
- Independent artwork review, owner catalog acceptance and the 45% initials ratio remain open; no new art was generated in R1.
- Framing limitation from CH57 remains: conservative no-crop resize because active OpenCV 5.1 lacks `CascadeClassifier`; all 60 frames were reviewed by eye earlier.
- No production merge, release, ZIP or paid resources.
