# Republic development roadmap — 2026-12-05

**Planning baseline, not a promised release date.** Owner approval remains required for all merges and release decisions. Dates assume continued developer availability, existing free/paid-included tools and independent verification. Do not claim readiness from test counts alone. Update this file after each milestone acceptance or material schedule change.

## Snapshot

Advanced playable alpha. Main has an extensive simulation; six PRs open at the snapshot. Latest career-hub stack #57 (5bcfea6) reports 765 passing tests; hosted regression, quick QA, portrait preview and Windows compatibility succeeded. It is draft, not merged. #51 (6a0f04b) reports 204 Chromium quarters, IndexedDB saves and 200-quarter reload equivalence. #50 includes 100 provisional identities / 500 images from 300 generated identities / 1,500 images; 200 identities held for curation. Historical longest CI shard 1,020s to 113s (docs/QA-LAB.md); not game engine speed.

**Release blocker:** full QA on #52 d87e6b3 [run 47496686155](https://github.com/QuanKing20/Republic/actions/runs/47496686155) failed: 105 findings, 87 new, 18 known, 79 high/18 medium/8 low. These are flags, not 105 proven distinct bugs. Newer #54 addresses detector issues; must reproduce on combined code. Relationship strategy exception "i is not defined", image failures and modal coverage flags require targeted triage.

## Milestones

| ID | Target | Milestone | Exit gate |
|---|---|---|---|
| M1 | 2026-12-19 | Integrated playable alpha | Reconcile #50/#51/#52/#54/#57 on a combined branch; resolve confirmed high player-impact failures; regression + full GUI/simulation QA; save and art integrity; owner review. |
| M2 | 2027-01-09 | Career and government integrity | Natural citizen/organizer/legislator careers, multiple seeds/parties/states, attempted presidency; controlled rare offices labeled; correct elections/authority/committee transitions. |
| M3 | 2027-01-30 | Living political world | Independent NPC coalitions, meaningful law attribution, economy/services, executive/court effects and varied stories; causal evidence, no misleading outcomes. |
| M4 | 2027-02-13 | Professional design and interaction | Career hub and role-specific office command centers; coherent dossier art; semantic control coverage; keyboard, 420/768/1440 review and readable feedback. |
| M5 | 2027-02-27 | Closed beta | Integrated gameplay, 400-quarter soak, representative career/state matrix, balance and external feedback if available; no known P0/P1 release blockers. |
| M6 | 2027-03-27 | Release candidate | Feature freeze; profile UI/tick/save; accessibility, licensing/provenance, clean offline packaging and verified migrations. |
| M7 | 2027-04-24 | Conditional 1.0 target | Owner approves after RC corrections, full regression and no outstanding critical/high release blockers; documented limitations, release notes and recovery instructions. |

Planning ranges: M1 Dec 12–19; M2 Jan 2–16; M3 Jan 23–Feb 13; M4 Feb 6–27; M5 Feb 20–Mar 13; M6 Mar 20–Apr 10; M7 Apr 10–May 22 or later if gates fail. M2–M4 overlap after M1; beta depends on all three; RC depends on beta. No quality gate sacrificed to hit dates.

## System review baseline

Subjective planning estimates, not measured completion: implementation ~76%, independent verification ~56%, visual/interaction polish ~50%. Weighted readiness ~62% (40/35/25 weights; relative priority weights by subsystem). Release gate status overrides any index. Recalculate only from concrete evidence; do not treat the index as a probability or percent of code.

- Core careers/elections/legislation are strongest; verify natural progression and state-specific accuracy.
- NPC and economic depth, courts, executive play, story variation need stronger integration and causality.
- Main menu and portrait-first dossier now present on #57. Actual 1440px screenshots inspected: oversized Save game text, duplicate save snapshots labeled "Other careers", dense starting-choice cards and premature default political labels in first portrait step need refinement. Keep approved editorial direction.
- Saves, full browser QA, missing image/fallback verification, semantic interaction coverage and release packaging are critical gates.

## Immediate execution (M1)

Claude 1: finish combined menu/save/candidacy branch; coordinate stacked ancestry, fix genuine simulation and interface defects, not just test warnings. Claude 2: integrate #54 QA independently, group flags by root cause, reproduce relationship exception, distinguish modal/asset detector artifacts from real defects, migrate older name-first scripts and rerun combined full suite. ChatGPT: independently review art/preview and UI, correct portrait pipeline if actual image failures, track milestones/PR evidence, profile high-value bottlenecks. Freebuff is optional and unbenchmarked; if owner installs it, use isolated worktree and one performance task, not duplicate work.

Merge order is an integration decision, not blindly merging every PR: #57 contains #51 and #52; #52 depends on #50. #54 is independent. #56 documentation-only. Keep owner merge approval, preserve saves, assets and old reports.

## Operating cadence

After significant builds: record exact revision, verified results, screenshot/trace links, coverage gaps, release blockers, next implementation commands and owner action. Weekly: update milestone dates/acceptance, risks and system maturity. Before accepting a milestone: independent natural playthroughs, separately labeled controlled scenarios, full graphical review and no unresolved release blockers. No extra paid services or automatic merges.

Sources: [completion tracker](https://github.com/QuanKing20/Republic/blob/main/docs/COMPLETION.md), [QA lab](https://github.com/QuanKing20/Republic/blob/main/docs/QA-LAB.md), [#50](https://github.com/QuanKing20/Republic/pull/50), [#51](https://github.com/QuanKing20/Republic/pull/51), [#52](https://github.com/QuanKing20/Republic/pull/52), [#54](https://github.com/QuanKing20/Republic/pull/54), [#57](https://github.com/QuanKing20/Republic/pull/57), [local report](https://github.com/QuanKing20/Republic/blob/qa-local-reports/latest.json).
