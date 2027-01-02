# Grammar and style sources for the desktop preview sweep

Date: 2026-12-25
Scope: player-facing text in `desktop-preview/`. This note records the public style sources for the grammar rules applied in the 1225 grammar sweep and how each rule was verified.

## Sources and findings

| Topic | Rule applied | Source | Verification |
| --- | --- | --- | --- |
| Percentage points | Write "points" (or "point" for 1), not "pts" or "pp": "1.3 points", "1 point". | UK Office for National Statistics content style guide, [Percentages](https://service-manual.ons.gov.uk/content/numbers/percentages): use "percentage points" for differences between percentages; singular only for one point. | Source read 2026-12-25: ONS says "points" is plural except exactly 1 and defines the term; it says nothing about "pts" or "pp", so dropping those abbreviations is the project's choice (STYLE.md). |
| Percentage sign | Use "%" with a numeral in tight figures and tables. | Chicago Manual of Style, [FAQ: percent sign](https://www.chicagomanualofstyle.org/qanda/data/faq/topics/Abbreviations/faq0097.html); GPO Style Manual 2016, Chapter 12. | Consulted for existing "%" formatting; no new rule needed. |
| "healthcare" | **Not adopted.** The branch proposed "health care" (two words) citing an AP guideline copied by a university; that source is out of date. The AP Stylebook changed to one word in 2026 ("healthcare"); the game keeps "healthcare". | STAT, [AP style change: health care, one word or two?](https://www.statnews.com/2026/04/28/ap-style-change-health-care-one-word-or-two/), read 2026-12-25. | Source read; no text changed. |
| True minus sign | Use U+2212 MINUS SIGN (−) for negative numbers in text, labels, tables and charts, not a hyphen-minus (-). | Unicode Consortium, [Mathematical Operators code chart](https://www.unicode.org/charts/PDF/U2200.pdf), U+2212; GPO Style Manual 2016, Chapter 12 (minus signs and number ranges; ranges use an en dash). | Extended the shared `sg` helper (built on `msign`); signed values and table cells use "−". |
| No negative zero | Round signed figures before adding a sign. A value that rounds to zero is shown as "0.0" (or "0"), with no "+" or "−". | Arithmetic/formatting rule; consistent with GPO Style Manual 2016, Chapter 12, rule to round before final display. | Unit tests in `tests/grammar-helpers.test.js` and UI scan. |
| Years in prose | "1 year", "5 years", "a year"; not "yr", "yrs" or "/yr" in player-facing prose. Keep standard unit symbols such as MW, GW and ¢/kWh. | GPO Style Manual 2016, Chapter 9 Abbreviations and Chapter 12 Numerals (spell out years in text); project `docs/STYLE.md` ("Abbreviate only when standard"). | Fixed member directory and staff text; chart/Trend labels use "a year" or "points". |
| e.g. / i.e. | Use a comma after "e.g." and "i.e." in running text ("e.g., cut, cap, repeal"). | Chicago Manual of Style, [FAQ: e.g. and i.e.](https://www.chicagomanualofstyle.org/qanda/data/faq/topics/Abbreviations/faq0047.html) (CMOS 17th ed.: put a comma before and after); GPO Style Manual 2016, Chapter 8 Punctuation. | Chicago's FAQ page is behind a login and could not be opened. Secondary sources read 2026-12-25 agree that American style puts a comma after "e.g." and "i.e." (Chicago 16th ed. 6.43 as cited by them); British style (Oxford) omits it. Applied as an American-English convention; the Manual itself is not free to read. |
| Serial comma | Use a comma before the conjunction in a series of three or more. | GPO Style Manual 2016, Chapter 8 Punctuation; project `docs/STYLE.md`. | Existing copy still has candidates without the comma. This sweep did not rewrite running lists; see Open items. |

## What changed

- Added `sg(x, digits)` (signed fixed-point built on `msign`: rounds first, true minus, no signed zero) in `desktop-preview/src/util.js`.
- Replaced abbreviated "pts"/"pt"/"pp" in player text with "point"/"points"; rewrote percentage-point footnotes and chart units.
- Replaced hyphen-minus negatives in generated numbers, tables, budget lines and election forecasts with "−".
- Changed member/service-year text from "yr"/"yrs" to "year"/"years"; changed "/yr" prose labels to "a year" and expanded compact table units.
- Fixed sentence fragments that started with a lowercase relation label ("Their view of you: ...") in the Office desk and story cards.
- Added a comma after "e.g." in parser and drafting suggestion text.
- Updated tests for the changed wording and added `sg` tests, wider generated-text rules and a browser UI grammar scan (`tests/ui-grammar.test.js`).

## Verification status

- Static scan of string literals in `desktop-preview/src/*.js`: remaining hits are template/interpolation false positives, HTML/CSS markup and hidden search keywords; reviewed manually.
- Browser scan (Playwright): 12 career roles (OH/TX/WY legislator, OH/TX governor, OH president, state senate, U.S. House, U.S. Senate, out of office, CA citizen, OH organizer), all tabs, overlays, guide, encyclopedia and new-career wizard: 8,152 unique rendered strings (8,476 normalized lines), 0 findings for the applied rules (plus one count-agreement fix found in the U.S. House role). The committed browser test covers the main roles and guide/encyclopedia.
- Focused unit tests: see the PR's check results.

## Open items

- Serial comma: the rendered scan still finds ~158 lines with a two-item-style ", X and Y" list where the project style guide asks for a serial comma. Many are nested pairs or verb phrases; this needs a copy-editing pass, not a mechanical replacement.
- Title capitalization ("the President", "the Governor") is intentionally unchanged: it conflicts between `docs/STYLE.md` and existing usage/GPO conventions and is outside this grammar sweep.
- The legacy root `src/` build (used by the older Node harness tests) was not changed; this sweep targets `desktop-preview/`, the current desktop candidate.
