# CAREER-PATH-1219 — multi-state career progression laboratory

Mission from #65 comment `7873751269`: finish CAREER-FIX hosted verification, then run a frozen multi-state career laboratory with real browser gameplay, paired ordinary vs reasonable legal campaign policies, exact save/load checks, honest election outcomes, a draft PR and evidence. No production merge or spending was performed.

## Result

- **CAREER-FIX hosted verification complete** on PR #392 head `0cddf1f3668faed4cb400635870d2a4b8f502d06`: `tests`, `qa`, `career-interface`, `windows-compatibility` (desktop-package + windows jobs), `repository-audit` and `visual-studio` all succeeded. Full record: `career-fix-hosted.json`. The previous head `85a7c1c7` had failed only `tests/save-gov-integrity.test.js` because stored governor save evidence pinned the old `src/sim.js` blob; regenerating with the existing `tools/qa/save/gov-integrity.js` fixed it without weakening the gate or editing source.
- **Lab panel**: 8 frozen runs = 4 paired seeds in CA, TX, OH and NC, both D and R, four profiles (teacher/40, owner/42, nurse/38, organizer/45), all starting State House in a safe district and targeting State Senate; 48 quarters per case (384 observed), 25-minute declared timebox per case (actual 152–170 seconds).
- **Clean execution**: 8/8 runs completed at quarter 48; 0 harness failures, 0 page errors, 0 console errors, 8/8 wizard starts verified from real UI clicks, 8/8 within declared timebox and quarter budget.
- **Honest natural outcomes** (no forced wins, no seed shopping, no fixture injected as a win): 41 primary wins / 4 primary losses; 38 on-ballot general wins / 3 on-ballot general losses / 4 eliminations before November; **7 natural new State Senate wins** (ordinary 3, reasonable 4), **4 natural re-entry wins** (State House re-entry including one NC special-election re-entry), natural State House and State Senate office coverage.
- **Real campaign policy comparison**: ordinary used only real campaign Fundraise clicks (345) within 2 scheduled slots/quarter and 0 paid buys. Reasonable-legal used 481 meaningful real campaign actions (281 paid field mobilizations, 29 record ad buys, 83 visible "would say yes" endorsement asks, 44 debate preps, 18 town halls with positive +4.5/+2.5 preview, 26 least-covered-bloc appearances) plus 159 fundraises, all within the same 2 scheduled slots and 2 paid buys per quarter. Zero budget violations. Reasonable-legal won State Senate earlier in OH (2034 vs 2038) and NC (2032 vs never, ending as former official), and had more laws in OH and NC (6 vs 4, 4 vs 2); CA and TX reached the same offices under both policies.
- **Lawful filing and authority**: 12 target State Senate registrations (petition in CA/OH/NC; fee in TX) and 7 re-entry registrations, all with actual campaign registration checks passed (real campaign exists/in race/filing flag/target seat); 16/16 new-office/leaving-office/re-entry authority checks passed, including State Senator state `off=3`, chamber `SS`, member in chamber, committees, Drafting chamber select `SS`, Chamber `SS` tab and intro options `SS`.
- **Exact save/load**: 8/8 mid-run checks through real UI slot 2 while in a live filed campaign, 46/46 post-outcome checks through real UI slot 3 after natural outcomes/office transitions, and 8/8 final checks through slot 3; every check compared exact `saveText()` SHA-256 and key fields before/after Load.
- **Consequences**: 45/45 election-night consequence checks passed and every player general result had captured rendered `.night` text; no "You keep your current office" contradiction on a lost higher-office race that ended the seat.
- **Blocked cases**: all 8 cases recorded at least one visible blocker (18 blocker records total: 8 readiness gaps such as 1 year in office / 1 law / 3 party colleagues, and 10 State Senate off-ballot calendar years). Prepared intent, petition work and fundraise clicks never counted as wins.
- **Replay**: fresh-browser CA pair replay (`ca-d-9401` ordinary + reasonable) matched every deterministic field, action sequence, outcome, rendered night text, authority check and save/load structural/state record. See `replay/replay.json`.
- **Receipts**: `receipts.json` pins exact hashes for the panel, raw runs, summary, screenshots, replay, scripts, hosted record and this test; `screenshots.json` lists all screenshot hashes/bytes.

## Exact artifact provenance and CH101 distinction

- Source: exact corrected #392 worktree, commit `0cddf1f3668faed4cb400635870d2a4b8f502d06` (branch `freebuff/career-filing-fix-1219`), loaded directly from this worktree's `index.html` and `src/*.js`.
- Source identity at run time: entry SHA-256 `3eeb5f701e14a953585da1529de67c0a4c7a23f4fc21cfb3533836cc1306235b`; normalized LF `src/*.js` tree SHA-256 `f38dfa132237000e75774963ac0be7b3d9d7a24f5e99cebeda84b6d7d00ab793` over 63 files; `src/sim.js` SHA-256 `51cc0a0b3d20f03b8e08f244a2da0b1646812f206d810500845aa47b137e5023`; `src/career.js` SHA-256 `3caaea24ca29fe4f3b64e45751446acf874e2819967e54cb42c046d49859570a`. All 8 raw runs recorded the same entry/tree/harness hashes.
- **CH101 comparison unavailable**: requested SHA `c0db3b221d2ae8f4ca5bcbf9212dae0289f29099ddb1735aefa274edd9ae7a39` returned GitHub API 422 (no commit found) and is not a local git object. Per the assignment comment, the lab used the exact corrected #392 source and labels it distinct from CH101 (`corrected-pr392-0cddf1f3-distinct-from-ch101`). No comparison, production or visual source file was edited or invented.

## Frozen panel and policies

Panel: `panel.json` (frozen before final runs; timestamp SHA-256 recorded in every raw run and in `receipts.json`).

| Pair | State / party / profile | Seed | Ordinary | Reasonable-legal |
|---|---|---|---:|---|
| `ca-d-9401` | CA / D / teacher, age 40, `[edu,hlt]` | 9401 | 0 meaningful, 5W/1L primary, 5W/0L gen (1 elim), first SS 2036, re-entry 1, 2 laws, final State Senator | 119 meaningful (71 field, 5 ads, 3 town halls, 12 debate prep, 20 asks, 8 appearances), first SS 2036, re-entry 1, 2 laws, final State Senator |
| `tx-r-9402` | TX / R / owner, age 42, `[inf,tax]` | 9402 | 0 meaningful, 5W/0L primary, 5W/0L gen, first SS 2034 (fee filing), 0 re-entry, 6 laws, final State Senator | 114 meaningful (67 field, 8 ads, 3 town halls, 10 debate prep, 21 asks, 5 appearances), first SS 2034, 6 laws, final State Senator |
| `oh-r-9403` | OH / R / nurse, age 38, `[hlt,edu]` | 9403 | 0 meaningful, 5W/1L primary, 5W/0L gen (1 elim), first SS 2038 after re-entry, 4 laws, final State Senator | 113 meaningful (65 field, 8 ads, 4 town halls, 10 debate prep, 19 asks, 7 appearances), first SS 2034, 6 laws, final State Senator |
| `nc-d-9404` | NC / D / organizer, age 45, `[wel,jobs]` | 9404 | 0 meaningful, 5W/1L primary, 2W/3L gen (1 elim), never State Senate, special-election re-entry 1, 2 laws, final Former official | 135 meaningful (78 field, 8 ads, 8 town halls, 12 debate prep, 23 asks, 6 appearances), first SS 2032, 4 laws, final State Senator |

Both policies use the same 2 campaign schedule slots/quarter and max 2 paid buys/quarter. Ordinary: campaign/office Fundraise only during campaigns. Reasonable-legal: fundraise when cash is low; real paid field (`fieldBuy(0)`) when visible ground <55 and cash allows; real record ads (`adBuy('rec',0)`) when visible recognition <60 and cash allows; real endorsement asks only when the visible row says "would say yes"; real debate prep up to 2; real town hall only when the visible preview shows +4.5/+2.5; real appearance choosing the least-covered visible bloc. Both share the same non-campaign agenda (inbox answers, bounded working relationships, bill drafting/work through real controls, bounded story decisions, one real `nq(1)` quarter advance).

## Files

- `panel.json` — frozen panel, policies, provenance, CH101-unavailable note.
- `raw/<case>.json` — complete raw run evidence (actions, budgets, snapshots, filings, registrations, target checks, outcomes, rendered night text, consequences, transitions, authority checks, save/load records, blockers, quarter records).
- `summary.json`, `summary.csv` — aggregated results, denominators, paired comparisons and per-run table.
- `replay/replay.json`, `replay/raw/`, `replay/shots/` — fresh-browser CA pair replay and parity receipt.
- `shots/<case>/` — primary screenshots for every case; `screenshots.json` — hash/byte manifest for primary + replay shots.
- `career-fix-hosted.json` — exact hosted workflow IDs/conclusions on PR #392 head `0cddf1f3`.
- `receipts.json` — exact provenance hashes, hosted proof, budget/results/replay/screenshot manifests and receipt notes for #63/#65.
- `../../tools/qa/career-path/career-path.cjs` — real-browser harness (wizard + UI clicks + read-only state reads; no `G`/`R` writes, fixture injection, forced outcomes or clock changes).
- `../../tools/qa/career-path/summarize.cjs`, `replay.cjs`, `receipts.cjs` — summarizer, replay comparator and receipt/screenshot manifest builders.
- `../../tests/career-path-harness.test.js` — evidence validation test.

## Run and verify

From the repository worktree root with Playwright available via `NODE_PATH`:

```bash
NODE_PATH="<node_modules containing playwright>" node tools/qa/career-path/career-path.cjs --case=ca-d-9401-ordinary
node tools/qa/career-path/summarize.cjs
NODE_PATH="<node_modules containing playwright>" node tools/qa/career-path/replay.cjs --pair=ca-d-9401
node tools/qa/career-path/receipts.cjs
node --test tests/career-path-harness.test.js
```

To create a fresh browser replay without overwriting primary raw, `replay.cjs` writes only under `replay/` by default. Text evidence hashes are LF-normalized so the same pinned values hold on LF and CRLF checkouts; PNG screenshot hashes are raw bytes. Do not edit `panel.json` or re-run only selected fixed cases after freezing; the raw run hashes in `summary.json`, `receipts.json` and the test pin this exact evidence.

## Scope and limits

Changed only `tools/qa/career-path/**`, `docs/career-path/**` and `tests/career-path-harness.test.js` on `freebuff/career-path-lab-1219` based on exact `0cddf1f3`. No CH101 visual convergence, TECH-ART, TECH-SAVE, production source, comparison file, merge or external spending was touched. Election results are the game's own natural results under lawful clicks; pairing shows what the two legal campaign policies produced on the frozen seeds, not a guarantee that campaign spending always wins. The NC ordinary run included a natural special-election re-entry triggered through a real inbox choice; it is reported as a re-entry win, not as a State Senate win. Cross-run raw `saveText()` hashes differ because the real wizard appearance object is seeded from page-load time; within every run, save and load produced identical `saveText()` hashes and key fields, and all deterministic gameplay/outcome fields matched replay.
