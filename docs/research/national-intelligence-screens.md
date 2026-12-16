# National intelligence screens (Chamber 16): research and design note

Status: design research for presentation only. No institution is newly simulated; every figure shown is read from the existing model (`G.S`, `G.n`, `G.F`, `s.en`, `s.jx`, `G.al`). Facts below are marked **read** (opened and read) or **to verify**.

## Sources and what was applied
- Paradox, Victoria 3 dev diary 29 (user experience): pillars "right information at the right time", nested tooltips, colorblind modes. **Read via search summary only; full page to verify.** Applied: every chart carries per-quarter hover text; colors are never the only carrier (ranks, labels and values are printed).
- Philadelphia DA, "Data story: go with the flow" (Sankey visuals for incidents, arrests, charges, outcomes). **Read via search summary; to verify.** Applied: Justice shows offenses, arrests, convictions and prison as proportional bands by offense kind, with counts at each stage.
- U.S. Bureau of Justice Statistics criminal justice flowchart (process, not proportional). **Listed, not read.** Applied only as the reminder that stages must be named in the order a case moves.
- Equal-area tile maps of the states (NPR-style grid) and small multiples with a shared time axis: **no source was opened in this session**; they are standard techniques used here from general knowledge, so treat the choice as a design judgment, not a cited finding.

## Findings that drove the redesign (from the baseline screenshots, see `qa/chamber-16/baseline/` in the PR evidence)
1. All five screens opened with the same wallpaper banner plus a six-card KPI row, so no screen looked like its subject and about 25% of the first view was decoration.
2. Statistics were duplicated (deficit and debt appeared as a KPI, a trend chart and a bar list; the Nation tab listed the same six values as cards and as a text block).
3. Charts for one economy were separate, unaligned, differently scaled boxes, so a recession could not be read across growth, jobs and rates.
4. The map could not be ranked: no way to see where a state stands on a measure without clicking nine states.

## Design decisions (A is the default preview, B is one deliberate alternative)
- **Nation.** Map first; the measure is chosen with chips, the dossier lists all nine measures for the selected state with rank and position between lowest and highest state; a ranked strip and highest/lowest lists make the map readable. B replaces the Albers map with an equal-area tile map, because large sparse states dominate the Albers picture while small dense ones (the places where most people live) vanish.
- **Economy.** One shared clock: growth (bars from zero), inflation (2% target line), unemployment and rates aligned on the same quarters, contractions shaded from real negative growth. Federal budget is one scaled revenue bar against one outlay bar, so the deficit is the visible gap.
- **Energy.** The header art is generated from installed capacity and projects (it is data, not wallpaper); generation mix and retail price are read together; projects are a timeline with permitting and construction phases; the fleet shows capacity against how much ran.
- **Justice.** Offenses-to-prison flow by offense kind, a 100-person pictogram for re-offending, and prisons against beds. The shipped state-comparison ticks are kept.
- **History.** A lane timeline (one lane per kind, dot size by weight, ring when the player is involved) over the existing searchable record; selecting a dot opens it with linked people and state. The career tab adds a milestone chain above the existing record.

## Simplifications and limits (documented, not hidden)
- Convictions in the Justice flow are arrests times the model's conviction share; the model has no per-category conviction count.
- Prison is a stock (people held now), the other stages are yearly flows; the caption says so.
- The household-strain list uses the model's hardship share, not a published poverty statistic.
- The timeline shows the last 48 quarters of the live record; archived landmarks beyond that appear only in the list.
- Selecting a state in History still calls `alState`, which (as in the shipped screen) creates that state's legislature record on first view. All other rendering is read-only (`tests/natview.test.js`).

## Verification status
Automated: `tests/natview.test.js` (13 tests). Browser: `tools/qa/chamber-16/matrix.cjs` (60 frames per variant) and `a11y.cjs`. Hosted CI and screen readers not run.
