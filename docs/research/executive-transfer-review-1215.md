# Independent Executive design and transfer review, 2026-12-15

Branch `claude/executive-transfer-review-1215`, from #263 release `5685250e132dd8b98d6ec16c6dc2ff556f64780a`. Review only: no production file, test, workflow, asset, save shape or other agent's branch changed. `PCX` stays off. No simulation was run, hosted CI was not awaited, and no person judged the screens as paintings (these are measured captures read by a reviewer).

Reviewed: #262 `freebuff/executive-design-repair-1215` released at `c708db7f2f979141ed3c2b14ba308b4144cda87d` (base #259 `6856d2a7`). Context: ledgers #63 and #65, #263, and the earlier review `docs/research/desktop-patch-review-1215.md` (branch `claude/desktop-patch-review-1215`, released `c991c78e`), which is reused here, not redone.

## Verdict

**Accept the #262 source delta (6 files under `src/`) as a design repair. Do not transfer it as the `src/`-only patch: it needs the 22 refreshed opt-in evidence files, and two guards are missing.** The Executive design requirements are intact. The three findings below are test, evidence and shell-chrome gaps, not defects in the repaired screen.

| Question | Result |
|---|---|
| Does `desktop-polish-integration.patch` apply to #263 `5685250e`? | Yes, cleanly (`git apply --check`). The six resulting files are byte-identical to #262's (`cmp`). #263 changed only `src/office.js`, so there is no overlap. |
| Is the graphical evidence from this source? | Yes. `src/`, `tools/` and `tests/` do not differ between the evidence-producing commit `2ac2297` and the release `c708db7f`. Evidence timestamps follow the source commit. |
| Design lock (unchanged files) | `tests/executive-design-preservation.test.js` 5/5. `tools/qa/executive-design/browser-lock.js` 6/6 renders, run here on `c708db7f` (gov/pres at 1280, 1440, 1920). |
| Design requirements | Hero 150 px, one painted plate in the hero (`img.scene-paint`, `governor-office`/`president-office`), "At your desk" kicker, office title, four-card brief below the hero. Governor/president banner is a 118 px text masthead with no plate. Legislator banner and hero are two distinct plates (unchanged code path). |
| Other focused tests on #263 + transfer patch | a11y 7/7, sprint-visual 19/19, design-preservation 5/5. |

## Findings

**F1 (medium, transfer). The `src/`-only patch fails the opt-in evidence tests.** On `5685250e` plus `desktop-polish-integration.patch`: `executive-optin` 10 pass / 1 fail ("src/menu.js is not the file this evidence measured"), `executive-optin-resilience` 10 / 1. With `QA/screenshots/art-executive-optin/` (22 files) taken from `c708db7f`: 11/11 and 11/11. The hash pin works as designed; the patch only omits the evidence. Transfer must carry that directory (or re-run the two runners on the final head). No assertion should be edited.

**F2 (medium, guard gap). The design lock cannot see the duplicate-plate regression this repair fixed.** Mutant: in the patched tree, `banner()` for governor/president changed back from `"executive"` to `"ceremony"` (the painted-banner path). `browser-lock.js` still reports 6/6. The lock checks the hero and brief only; it never counts plates or checks the banner. The "one room, one picture" rule is therefore protected only by the repair's own `measure.json`, which is not a test. Correction (tests only): in `browser-lock.js` assert that `main.view` holds exactly one `img.scene-paint` inside `.xhero` and none inside the Executive `header.scene` for gov/pres, with a negative control.

**F3 (low, pre-existing shell, not caused by #262). Zoom leaves a slit of content.** Horizontal reflow is fine at every width (no sideways scroll, no overflow elements, 0 page errors, down to 320 CSS px = 400 % zoom of 1280). Vertically, the shell does not give the Executive screen room: the dossier ribbon is sticky (104 px at 100 %, 144 px at 200 %) and the Advance bar is fixed (about 70 px). Visible content height of `div.main` is 616 px at 100 %, about 150 px at 200 % (640x360 viewport) and 88 px at 400 % (320x180). Content stays reachable by scrolling `div.main`, and the hero, masthead and brief render correctly when scrolled to (captures below). #262 does not change shell CSS, so this is not a regression; it is the main remaining desktop-accessibility risk for the Executive screen and for every other screen.

Observations (no action needed): the plate is `object-fit: cover` and decorative (`alt=""`), correct for a painting whose meaning is in the adjacent text. Natural size 830x465. At 2560 and wider the hero grows to 200 to 210 px and the plate stays 830 px wide scaled to about 1106 to 1162 px (1.33 to 1.4x), so it is soft; the left half of the hero is a dark gradient with text, which reads as intended in the capture. The layout is capped at 2503 px content width, so 3440 and 3840 screens show identical widths and wider side margins, with no stretching or overflow. Text sizes and colors: kickers 11 px, body 12 to 14 px, light on dark (`rgb(214,205,180)` to `rgb(244,233,212)`); contrast was not measured against the painted gradient pixels, only the text colors were read. `prefers-reduced-motion` was not exercised because no hero animation exists.

## Wide and zoom measurements (this review, `c708db7f`)

Governor and president, viewport widths 1280, 640, 427, 320, 2560, 3440, 3840. Every row: `docW == viewport`, no overflowing element, 0 page errors, hero 150 px (200 to 210 px at 2560 and above), plate inside the hero, masthead 118 px (144 px at 320 as the title wraps), brief below the hero. Script: `QA/screenshots/executive-transfer-review-1215/measure-zoom-wide.js`; slit measurements: `measure-chrome-slit.js`. Captures (reduced JPEGs): `gov-3440x1440-hero.jpg`, `pres-2560x1440.jpg`, `pres-zoom200-640x360.jpg`, `gov-zoom200-scrolled.jpg`, `gov-zoom400-scrolled.jpg`.

## Security-test risks carried from the earlier review (re-checked on `5685250e`)

`tests/visual-studio.test.js` and `tools/qa/art-director/visual-studio.js` are unchanged since `8fcfdfaf`; `bench-brief.js` has the one encoding edit that review accepted. Still uncovered (no test asserts them): skipping the `indexedDB` replacement, skipping the `caches` replacement, `allow-same-origin` added to the studio iframe (`grep allow-same-origin tests` finds nothing), and the bench-brief encoding. Latent: `scenePage` still builds the page with `String.replace(regex, string)` (`$&` expansion). Corrections are W1 to W4 in the earlier review, all tests-only apart from the function replacer; the FB1 final-candidate lane owns them. #260 is not approved here (written by a Claude thread of this project).

## Remaining integration risks

1. #262 is based on #259, not #263. Take its `src/` delta plus the opt-in evidence (F1); `DEVELOPMENT.md` and `docs/CHECKPOINT.*` are append-only and will conflict, so keep both sides in time order.
2. Press, Elections and People changes in the same delta (one navigation row, cycle card under the name, relationship bar text) have no lock of their own; only the rendered captures and a11y/sprint-visual tests cover them. Add them to the lock or accept them as visually reviewed only.
3. Hosted `executive-design-lock` on #262 (run 49550374910) passes, per ledger #65; it shares F2's blind spot.
4. Human visual judgement and a real-desktop playtest remain separate and undone.

## Method and limits

Mutation scratch tree was a `git worktree` outside the repository at `5685250e` plus the patch, discarded afterwards. Workloads were bounded: one lock run on `c708db7f`, one mutated lock run, five focused test files, and a few dozen headless page loads. Browser: bundled Chromium (Playwright) on Linux; no Windows or high-DPI display was used.
