# ART-CRITIC-GENERALIZE-DEC9 — continuation checkpoint

Compact state for the next session. Read this before opening a new branch.

## Published state

- Branch `freebuff/art-critic-pilot`; PR [#184](https://github.com/QuanKing20/Republic/pull/184), **DO NOT MERGE**.
- Base `freebuff/art-director-reconciled` `225c26d2`. Scope: `tools/qa/art-critic/`, the typography adapter in
  `tools/qa/art-director/criteria.js`, and `tests/art-critic.test.js` plus `tests/decision-audit.test.js`.
- No merge, spending, mobile work or owner gallery.

## What is done

1. **Context-recovery companion installed.** PR #185 at `95dcb0421d1146e41297fe9f077713c58a08092d`, utility blob
   `62274eda2bac4d184cbae1ffef58142892e37366`, is installed at
   `%LOCALAPPDATA%\Republic\freebuff-improvement\agent-continuity.cjs` with its adoption document. The existing
   `tool.cjs` is unchanged (blob `39184d53...`). The six fixture tests pass at the pinned commit. A lane 2 checkpoint
   saved in this worktree resumed from `/tmp` with the same root, branch and HEAD. Receipt:
   `evidence/continuity-install.md`.
2. **Model-based decision detection.** `dom-evidence.js` builds expected rows from the workspace model
   (`officeWork().inbox` for Office; `openI().filter(k==="exec")` for Executive), not from rendered buttons. A wholly
   omitted decision is now a missing row, not N/A. The audit compares option identity, exact labels, body, "why"
   context and stale/extra rows. `decision-audit.js` holds the pure logic; `rubric.js` fails on missing/stale rows,
   renamed options and hidden body.
3. **Contradictory N/A refused.** Explicit `applicability.actions === false` with decision rows, or
   `applicability.reach === false` with controls or obscured controls, is `invalid` and blocks acceptance. It is not
   accepted as N/A.
4. **Per-control reachability.** Every visible `button`, `a[href]` and `[role=button]` is scrolled to the centre and
   hit-tested. If covered, the control is tested again at the scroll container's maximum. Closed `<details>` content
   and content clipped by a non-scrolling ancestor are not visible controls. A control covered at maximum scroll
   fails. Office now reports 31 visible controls (five platform chips are inside a closed details), K 17/16.
5. **Press capture corrected.** The benchmark used tab key `"Press"`; the real key is `"News"`, so `render()` fell
   back to Office. The old "Press" clean case was a second Office shot. The capture now uses `News`; the split and
   report follow it. This is a capture correction, not a threshold change.
6. **Recalibrated benchmark.** 27 cases: defects accepted **0/10**; strong **5/6**; repairs **9/10**; no-evidence
   control abstains. The two recorded false rejections are `news-clean` (`generic`, `variety`; the component inventory
   ignores the newspaper's section/article/aside structure) and `courts-focal-repaired` (`hierarchy`; removing the
   injected blocks leaves two measured type sizes). These are reported, not tuned away.
7. **Tests.** `node --test tests/art-critic.test.js tests/decision-audit.test.js` -> **38/38 pass**. The audit tests
   cover a wholly omitted decision, stale/wrong options, renamed labels, hidden body/why, stale rows, N/A with no
   rows, and covered-at-max reach.
8. **Direction K evaluated.** Freebuff 1's next design at `baf7cadd` was captured independently at 1440, 1920 and in
   the post-decision state. All three cases are **accept / eligible / clear**: 3 expected decisions, 6 options with
   exact labels and context, 0 missing/stale rows, 17/16 reachable controls, 14px body, 5 type steps, framed sheet,
   one portrait. At 1440 the third matter starts under the footer but the shell scrolls, so it is not a gate failure.
   Receipt: `evidence/candidate-k-review.md`. This is a prototype review, not owner approval or production
   integration.
9. **Candidate J remains rejected.** Re-captured: 1440 reject (actions, reach, surface, balance, duplicate-art,
   type-size), 1920 reject (actions, surface, duplicate-art, type-size), repaired control accept (1.00), 0 errors.

## Verification

- `node --test tests/art-critic.test.js tests/decision-audit.test.js` -> 38/38.
- `node tools/qa/art-critic/dom-evidence.js` -> 26 cases, 0 page errors; `calibrate.js` -> 0/10 defects accepted,
  5/6 strong, 9/10 repairs.
- `node tools/qa/art-critic/heldout-office.js` -> 2 cases, 0 errors, both accept.
- `node tools/qa/art-critic/candidate-k-evidence.js --game=<K worktree> --publish` -> 3 cases, 0 errors, all accept.
- `node tools/qa/art-critic/candidate-j-evidence.js --game=<game root> --publish` -> 3 cases, 0 errors.
- The benchmark uses the local 2026-12-08 alpha package. It is a regression/correction check, not a new release.

## Evidence

- `tools/qa/art-critic/evidence/candidate-j.json` / `.md` and three screenshots.
- `tools/qa/art-critic/evidence/candidate-k.json` / `.md` / review and three screenshots.
- `tools/qa/art-critic/evidence/heldout-office.json` / `.md` / review and two screenshots.
- `tools/qa/art-critic/evidence/continuity-install.md`.
- `tools/qa/art-critic/evidence/benchmark.json` / `.md`.
- `tools/qa/art-critic/prototype/` (exact Candidate J CSS/JS bytes).

## Lessons

- Infer expected decisions from the model, never from the buttons. A button-derived model cannot see a decision that
  was not rendered.
- A declared N/A is not evidence if positive rows or controls contradict it. Refuse the contradiction.
- Reach is per control: scroll, hit-test, then test at maximum scroll. Do not accept "an ancestor scrolls" as proof.
- A closed `<details>` is not a visible control surface; its summary is the control. Skip its children.
- Check the tab key, not the rail label. `Press` is `News`; a wrong key silently renders Office.
- Report false rejections instead of moving a threshold. News and the focal repair are known false rejections.
- Freeze thresholds before a held-out capture. The Office and K results did not change a criterion.

## Next safe step

Use the local companion at each meaningful checkpoint. Do not merge #184. If asked to continue, review the two known
false rejections with an independent reviewer before changing any artistic heuristic; keep the decision and reach
gates fixed. Direction K is a prototype; production integration is a separate change.
