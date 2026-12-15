# Executive lock: negative-control correction, 2026-12-15

Branch `claude/executive-lock-control-fix-1215`, from `63e21a38ce7bcf044184b09eb3028349485c415b`. Changed: `tools/qa/executive-design/browser-lock.js` only, plus this note and evidence. No production file, design requirement or Freebuff branch changed.

## The defect in my previous control
In `63e21a38` the duplicate-plate control ran after the original missing-hero control had already deleted `.xhero`. The injection then found no hero to copy, did nothing, and the checker's "expected exactly 1" message (zero plates) satisfied the loose regex `/banner repeats|expected exactly 1/`. The control passed without ever injecting a duplicate. The same no-op pattern existed for the legislator control.

## Correction
- One `control()` helper: the injection must report that it changed the page (otherwise "nothing was tested" is a failure), the checker must then reject it, and with a defect-specific message: `banner repeats a painted plate`, `hero (.xhero) is missing or hidden`, or `paint the same file`. A bare plate count no longer qualifies.
- Order: duplicate-banner control first (needs the hero), then the page is re-rendered and verified correct, then the original missing-hero control (kept, now also requiring its injection to apply).
- A self-test runs a no-op injection and requires the helper to report it as untested, in every gov, pres and legislator render.
- Legislator screens must hold exactly two painted plates (one banner, one hero) and they must be different files.

## Verification (evidence in `QA/screenshots/executive-lock-control-fix-1215/`)
- Correct source: 9/9 renders pass; `executive-design-preservation` 5/5 (`lock-correct-9-of-9.txt`).
- Production mutant (banner back to painted `"ceremony"`): 6/6 gov/pres fail with the duplicate-specific message; legislator unaffected (`production-mutant.txt`). The mutant also trips the "returned to correct state" guard because the duplicate persists after re-render, which is correct.
- Lock mutants (`mutation-proof.txt`): duplicate injection no-op, banner check disabled, hero-missing message changed, hero removal no-op, legislator injection no-op with the two-plate rule removed. Each fails the lock with the intended message (M5 combines two mutations; the other four are single).
- Transfer: `lock-control-fix.patch` is the delta from `63e21a38`; for a tree that has only #262, apply `QA/screenshots/executive-lock-negative-control-1215/lock-plate-guard.patch` first. Both touch only `browser-lock.js`.
