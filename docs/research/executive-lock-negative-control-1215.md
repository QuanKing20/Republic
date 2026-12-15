# Executive design lock: duplicate-artwork guard, 2026-12-15

Branch `claude/executive-lock-negative-control-1215`, from #262 release `c708db7f2f979141ed3c2b14ba308b4144cda87d`. Changed: `tools/qa/executive-design/browser-lock.js` only (test tooling) plus this note and evidence. No production file, design requirement, existing assertion, workflow or Freebuff branch changed. Closes F2 of `executive-transfer-review-1215.md`.

## What the lock now enforces
- **Governor and president:** exactly one `img.scene-paint` on the Executive view, inside `.xhero`; none in the banner (`header.scene`). A text masthead above the painted hero is the accepted design.
- **Legislator (new case, 3 sizes):** the banner has one plate, the hero has one plate, and they are different files (chamber/legislative room vs the executive's room). Distinct artwork stays legal.
- **Negative controls in every render:** a copy of the hero plate injected into the banner must be flagged (executive), and the hero's file written onto the legislator banner must be flagged ("same file").

## Proof
- Correct source `c708db7f`: **9/9 renders pass** (`lock-correct-9-of-9.txt`), `executive-design-preservation` 5/5.
- Real defect reintroduced in a scratch worktree (`banner()` for governor/president changed from `"executive"` back to painted `"ceremony"`): **6/6 gov and pres renders FAIL** with "Executive screen has 2 painted plates (governor-office.webp, governor-office.webp), expected exactly 1; banner repeats a painted plate", legislator renders still pass, exit 1 (`mutant-duplicate-banner.txt`). The unchanged lock passed this same mutant (F2).

## Transfer
`lock-plate-guard.patch` applies to #262, #263 or later heads (it touches only `browser-lock.js`, unchanged by both). `git apply QA/screenshots/executive-lock-negative-control-1215/lock-plate-guard.patch`.

## Desktop zoom accessibility: for future implementation (not done here)
Measured in `executive-transfer-review-1215.md` (F3): no horizontal overflow from 320 to 3840 CSS px, but the sticky dossier ribbon (104 px at 100 %, 144 px at 200 %) and the fixed Advance bar (about 70 px) leave about 150 px of content at 200 % zoom and 88 px at 400 % on a 1280x720 window (WCAG 2.2 SC 1.4.10 Reflow and SC 1.4.4 resize text). Suggested work, each needing its own test:
1. Below about 700 px of viewport height, make the ribbon non-sticky (it already is at 427 px width) and let the stat strip collapse behind a disclosure.
2. Make the Advance bar static (end of content) or one compact row when height is under 500 px.
3. Keep `.rail` as an icon strip under 480 px; consider moving it to the bottom as a row.
4. Add a rendered lock: at 640x360 and 320x180 the main scroller must show at least 40 % of viewport height, hero and brief reachable by scrolling, no overlap with fixed bars.
5. Plate softness on wide screens (830 px source shown up to 1162 px): pick a higher-resolution approved plate when one exists; do not stretch further.
6. Measure text contrast over the painted gradient pixels, not only text colors.
