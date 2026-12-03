# Development log

## Done (Milestone 0: foundation)
- Original game backed up in `legacy/`.
- Split single 36 KB HTML file into `src/` modules + `style.css`; still runs offline from `index.html`.
- Automated tests (`npm test`, Node 18+, no dependencies) + free GitHub Actions CI.
- Fixed: HTML injection via player name / bill text; stale bill projection after loading a save; bill title cut at decimals (e.g. "$2.50").

## Done (Milestone 1: bill parser v2) — `src/parser.js`
- Multiple independent provisions per bill (sentences, `;`, "and", commas); several taxes in one sentence ("cut income and sales tax by 1 point") — fixes the old tax-parsing bug.
- Number reading: decimals, thousands commas, $/million/billion/trillion/k, per-person amounts, "by N percent" (relative) vs "N points" (absolute), "to N" levels, small number words.
- Validation (rejected with a reason, never silently clamped): tax ranges (inc 0–20, sales 0–12, corp 0–15, prop 0–4, max ±10 pts/bill), minimum wage $7.25–$30 (max ±$15), regulation ±5, spending ≤3× original level and cuts ≤ current funding, no negatives, max 12 provisions, 2000 chars. Checked cumulatively across the bill.
- Funding: "funded by …" provisions (tagged), "from the reserve"; warnings for unfunded costs or funding shortfalls; net cost shown in analysis.
- Eligibility: means-testing, income cutoffs ("earning under $30,000"); group restrictions (seniors, veterans…) produce a visible warning that they are not modeled.
- Effective dates per provision: "in 2 years", "after 6 months", "starting 2029", "effective Q3 2028", "next year", "immediately", or a trailing date sentence. Delayed provisions enter the 2-year projection and the law queue at the right quarter.
- Unsupported items (tax brackets/credits, capital gains/other taxes, wage indexing, other policy areas) are listed as "Rejected" with reasons.
- Keyword matching now uses word boundaries (no more "current" → rent).
- Save format v2 (`{v,G,R}`) with a migration chain; v1 saves still load; damaged or newer-version saves are refused without losing the running game.
- 19 automated tests (`tests/parser.test.js` added).

## Known issues
- Parser is keyword/regex based: no custom provision types, brackets, credits, exemptions, or group-specific eligibility yet; eligibility groups only warn.
- Means-testing only affects welfare. Per-provision dates share the single bill vote.
- Saves live in browser localStorage only (export/import is Milestone 2).
- Only a state legislature exists; President/Governor roles have limited powers.
- UI is plain; no real map graphics.

## Milestones
1. ~~Parser v2~~ (done).
2. Export/import save files; custom provision types (open-ended legislation).
3. Congress & Senate, committees, filibuster.
4. Courts (judicial review), agencies, executive orders.
5. Independent politicians v2: parties, factions, careers, scandals, primaries.
6. Interconnected economy v2: federal budget, debt, trade, sectors.
7. Detailed elections: primaries, campaigns, polling, districts/redistricting.
8. Modern graphics: SVG/canvas US map, charts, animations, themes.
