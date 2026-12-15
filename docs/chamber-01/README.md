# CHAMBER 01 · Unified Chamber design system (isolated prototype)

Branch `claude/chamber-design-system-1215`, from #283 `aa78b7dc`. Desktop only. No production `src/`, `index.html`, shell or shared CSS is edited; no assets, GPU, APIs or spending added; no merge. Opening C and the V3 comparison are untouched.

**Play it:** open `chamber/index.html` by double-click. Switch with the **A / B / Original** pill beside the command bar, or **Alt+Shift+C**. Choice is stored under `republic.chamber01.mode` only; saves are never touched. `?chamber=a|b|original` also works. Regenerate the entry with `node tools/qa/chamber-01/build-entry.js`.

## Reference and lock
Reference is Opening C · Chamber (#266 `9c2b61e0`, `opening.css`): paper `#10151c`, panel `#1b2128`, ink `#fff4d9`, soft `#d3cabb`, line `#59554e`, accent `#f4cd85`, inverse `#261a10`, Georgia titles, Segoe UI/Arial controls, left-weighted cinematic gradient, hairline lists instead of boxed cards, reduced-motion-aware ambience. Pinned in `tests/chamber-01.test.js`.

## Contract for other lanes (FB2: Elections, Press/Poll Watch)
Scope every rule under `body.chm`. Use only these tokens (all `--ch-*`, defined in Part 1 of `chamber/chamber.css`):
- Colour: `paper, panel, ink, soft, mute, line, line-soft, well, raise, accent, inverse`; semantic `good, warn, bad, info`; parties `D, R, I`. One filled accent control per view; gold is for action, kickers and key figures, never fills of whole panels.
- Type: titles `--ch-serif` (A: uppercase, tracked, for the person only; section titles sentence case), controls and data `--ch-sans`, kicker `--ch-kick` (11px, tracked .16em, uppercase, accent).
- Spacing: 4/8/12/16/24/32/48 (`--ch-s1..s7`). Sections are ruled by a 1px line, not boxed. Radius 3px maximum.
- Components: ruled section (`.c` becomes top hairline), kicker + serif heading, ledger row (`.office-row`), figure grid (`.office-exec-grid`, `.office-standing-grid`), outlined secondary button / filled primary button, count badge.
- Art: one cinematic moment per screen at most, chosen by context (legislative-office, governor-office, president-office); working views carry no wallpaper. Never reuse one chamber image across screens. Mismatched plates (e.g. the Elections `campaign-hq.webp`) stay out until fit is shown on actual pixels.
- The shipped clarity layer styles cards at specificity (0,6,0): beat it with `body.chm .shell .view[data-screen] ...`, and use `!important` only for button fills.
- Only the Office screen is restyled structurally. Other screens inherit palette, type and chrome through re-pointed legacy variables; they are NOT claimed as Chamber-consistent, and owner approval is not inferred for them.

## The two Office treatments (real DOM, real handlers, real decision queue)
- **A · Institutional (immersive).** Cinematic office-specific hero with Opening C gradient and light, tracked uppercase serif name, italic role line; the first desk section (the decisions) carries an accent rule and larger serif headlines; quiet hairline rail.
- **B · Command desk (restrained editorial).** No wallpaper. Masthead with double rule, small portrait, name left and situation as a column quote right; hairline column rule between ledger and rail; numbered ledger rows, small-caps section heads, denser type.

## Evidence (this branch)
- Screens: `screens/` (45 JPEGs): original, A and B, legislator / governor / president, at 1280x720, 1440x900, 1920x1080, 2560x1440; 1440 full-length. Side-by-side: `gallery.html`. Reviewed by eye at 1280, 1440 and 2560.
- `checks.json` (`tools/qa/chamber-01/checks.cjs`): across A, B, Original x governor, legislator at 1440x900: switching modes leaves `saveText()` byte-identical (state and RNG purity), no horizontal overflow, first action button above the command bar, Advance a quarter works and the quarter advances, text/background contrast >= 4.5 for A and B (min 8.98; text over artwork excluded and checked by eye), render median 5.6-7.1 ms (Original 6-7.4), zero page errors.
- `node --test tests/chamber-01.test.js`: 5 pass.

## Limits
Desktop Chromium on Linux only; no native Windows, assistive-technology or GPU measurement. Contrast excludes text on the hero art. Other screens (Elections, Legislature, Executive, Press, People, Courts, overlays, election night) are not restyled; the full-suite and career gates were not rerun because no production file changed. The rubric (fit, balance, hierarchy, type, cohesion, decision visibility, contrast, interaction, performance) has been scored only by my own screenshot review; the owner's choice between A and B is still required.
