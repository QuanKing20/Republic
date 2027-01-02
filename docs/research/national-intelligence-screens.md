# National intelligence screens (Chamber 16): research and design note

Status: design research for presentation only. No institution is newly simulated; every figure shown is read from the existing model (`G.S`, `G.n`, `G.F`, `s.en`, `s.jx`, `G.al`). Facts below are marked **read** (opened and read) or **search summary**. They are design references, not rules of the game.

## Sources and what was applied
- Paradox, Victoria 3 dev diary 29 (user experience): pillars "right information at the right time", nested tooltips, colorblind modes. **Read via search summary only; the full page was not opened.** Applied: every chart carries per-quarter hover text; colors are never the only carrier (ranks, labels and values are printed).
- Philadelphia DA, "Data story: go with the flow" (Sankey visuals for incidents, arrests, charges, outcomes). **Read via search summary.** Applied: Justice shows offenses, arrests, convictions and prison as proportional bands by offense kind, with counts at each stage.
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
- Chamber 19: the Justice flow now contains only yearly counts (offenses, arrests, convictions, prison admissions). Convictions per kind are arrests times the state's conviction share, which sums exactly to the model's `cvA`; admissions per kind split the model's total `adm` by convictions weighted by each kind's sentencing share (the model keeps only the total), and the caption says the split is estimated. The prison population is a stock and is drawn separately (`nvStock`) against beds, with the yearly admissions and releases that move it. It is no longer a fourth stage of the flow.
- The household-strain list uses the model's hardship share, not a published poverty statistic.
- The timeline shows the last 48 quarters of the live record; archived landmarks beyond that appear only in the list.
- Chamber 19: History is now a pure read. The shipped helpers `alInit`, `alLeg`, `alLaws` and `alBlocs` create `G.al` (stamped with the quarter the player first opened the screen), a state's legislature record, an empty lawbook entry and a bloc cache. The new History uses read-only equivalents (`nvAl`, `nvAlState`, `nvBlocs`, `nvStateH`) and shows an empty state until the record exists; `tests/natview-hardening.test.js` compares the saved JSON before and after every navigation. The shipped `vHist0`/`alState` still mutate; they are untouched.

## Verification status
Automated: `tests/natview.test.js` (13 tests). Browser: `tools/qa/chamber-16/matrix.cjs` (60 frames per variant) and `a11y.cjs`. Hosted CI and screen readers not run.


## Chamber 19 verification
Pixel contrast (text rendered transparent, real background sampled): 120 frames (two variants x four desktop sizes x three roles x five screens), 12,500 text boxes, worst ratio 3.3:1 (a 3:1 graphic swatch), 0 findings. Interactions 9/9, keyboard and zoom 17/17. See `qa/chamber-19/REPORT.md`.
