# TECH-UI — Chamber-led desktop design foundation (draft, NOT acceptance, not installed)

Branch `claude/tech-ui-foundation-1219`, exact base #381 CH93 `20100e39d126af02fb5c05ac8da997a203446b38`. Paths: `tools/qa/tech-ui/**`, `docs/tech-ui/**` only. No production source, default, save, art, CH87/CH93 file, spending or merge.

## What exists
| File | Purpose |
| --- | --- |
| `tools/qa/tech-ui/tu.css` | Isolated contract, everything under `.tu`. `@layer tu.reset, tu.tokens, tu.base, tu.components, tu.states, tu.pilot`. Tokens: the approved warm Chamber palette from `comparison-v8/chamber-foundation.css` (no new colours), 12 px type floor and scale, 4 px spacing, four portrait frame sizes (32x38, 52x62, 84x101 = first size above the painter's lite threshold, 144x173), 32 px control target, 3 px brass focus ring. Components: panel (size container), banner (height follows content), buttons/chips/tabs, figures, table, portrait frame and roster row, decision card, chart, empty/loading/error states. Container queries size panels, not the viewport. |
| `tools/qa/tech-ui/gallery.html` | Interactive local gallery: 6 content states (normal, long content, empty, loading, error, portrait-gap failure demo), live contrast table, roving-tabindex tabs. All text is labelled sample text; no game data, no art presented as a person. |
| `verify.cjs` | 4 desktop sizes (1280x720, 1440x900, 1920x1080, 2560x1600) x 6 states x 100% and 200% browser zoom = 48 cases, each with a full-page screenshot, plus keyboard (Tab order, skip link, visible 3 px focus, in-view, no trap, arrow/Home/End tabs, Space), reduced motion. Measures overflow, text under 12 px, contrast of every text node (gradient backgrounds use the worst stop), clipping, unnamed controls, targets under 32 px, portrait frame size, portrait gaps. |
| `gate.py` | Completeness gate, fails closed: exact 48-case matrix, decodable non-blank screenshots at the right width, all 10 required components per case, 12 measured token pairs at least 4.5:1, keyboard block complete, no page errors, portrait gap detected in the failure demo and absent everywhere else. |
| `gate-tests.py`, `mutation-tests.cjs` | 18 gate controls (incl. empty receipt, zero rows, dropped case, deleted/blank screenshot) and 10 CSS mutations (tiny text, low contrast, overflow, small target, clipping, no focus ring, wrong portrait size, portrait gap, unnamed control) that must each fail the verifier for the right reason. |
| `pilot-executive.css`, `pilot-executive.cjs`, `legacy-fixed-header.css` | Pilot 1, Executive subtitle clipping. |

## Results (`docs/tech-ui/evidence/`)
- Gallery: 48/48 cases with zero failures, keyboard passes, 0 page errors; `gate.py` pass; gate controls 18/18; mutations 10/10 detected (control run clean).
- A real defect the verifier found in my own first draft: numerics in the table wrapped mid-number ("1,23 / 4,56"); fixed with `nowrap` on numeric cells before the final run.
- Pilot 1 on the repository's real game (OH seed 7, Executive tab, 4 widths): game and R state byte-identical before and after each injected stylesheet (G/R parity), no clipping, content never overlaps the header, no page errors.

## Honest limits
- **The Executive clipping is not reproduced on this base.** The CH92 ZIP (with the CH79 overlay stack) was not available, and `data-ch79` CSS is not in the repository. On the repo's own game the header is 166 px and nothing clips. `legacy-fixed-header.css` is my reproduction of only the constraint CH93 measured (84 px header, absolutely positioned caption): it clips 3.64 px at 2560 and 0 at 1280/1440/1920 (CH93 measured 1.95 / 3.94 px at 1440+ on the real overlay). With the pilot layer it is 0 px at all four widths. This is reproduction evidence, not exact-package evidence: re-run `pilot-executive.cjs`-style injection against the CH92 package before relying on it.
- On the plain game the pilot shortens the hero header (166 to 114-161 px, content-height) because it removes the fixed-height hero. That is a design change for owner review, not a free fix.
- Second pilot not done: every other candidate screen is claimed (Courts and Justice #383, People/portraits #374 #376 #377, Office #376, Economy/Energy #364) or cannot be compared without the overlay stack. Documented instead of duplicating.
- The gallery proves the contract is internally consistent and measurable. It is not a game screen, not art acceptance, and not owner approval. No existing procedural-portrait gap is excused: the gate treats any portrait gap as failure.
- Layered `!important` outranks unlayered `!important`; that is why the pilot works without a specificity race, but it also means later pilots can silently beat legacy overlays, so each must be scoped to one screen as this one is.

## Reproduce
```
node tools/qa/tech-ui/verify.cjs OUT          # 48 cases + keyboard
python3 tools/qa/tech-ui/gate.py OUT/receipt.json
python3 tools/qa/tech-ui/gate-tests.py OUT/receipt.json gate-tests.json
node tools/qa/tech-ui/mutation-tests.cjs OUTM
node tools/qa/tech-ui/pilot-executive.cjs OUTP
```
Open `tools/qa/tech-ui/gallery.html` directly in a browser (works from file://; `?state=long` etc. preselects a state). Needs Playwright with Chromium and Pillow; nothing paid.
