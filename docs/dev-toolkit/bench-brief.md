# Briefing accuracy on an independent task set — f26cc9467 (Node v26.14.0)

Tasks: 24 commits by other authors. Task text = the commit subject; expected files = the src/ files that commit changed.

| System | Top-1 file | Recall@4 | All expected files in top 4 |
|---|---|---|---|
| text search | 8.3% | 29.9% | 29.9% |
| intel.js | 12.5% | 26.4% | 26.4% |
| depmap before phase 2 | 16.7% | 32.6% | 32.6% |
| depmap | 12.5% | 37.5% | 37.5% |
| depmap scoped | 12.5% | 37.5% | 37.5% |

Build: depmap 453.3 ms, scoped 789.5 ms. All 24 brief queries: 60.5 ms (depmap), 36.2 ms (scoped).
Heap: depmap ~11.5 MB, scoped adds ~47 MB (no forced GC).

## Per task

| Task | Expected | depmap top 4 | Hit |
|---|---|---|---|
| Constituents answer the record: letters name the player's law and offer  | src/help.js, src/office.js | src/office.js, src/congress.js, src/exdesk.js, src/legview.js | 50% |
| Show closed decisions on the Office desk and record the visible-evidence | src/screens.js | src/office.js, src/screens.js, src/exdesk.js, src/congress.js | 100% |
| Name the outcome when a story expires and vary repeated law headlines | src/almanac.js, src/energy.js, src/story.js | src/office.js, src/story.js, src/screens.js, src/congress.js | 33% |
| Election-consequence experiment switch (ELX) with holdout evidence | src/contest.js, src/office.js | src/office.js, src/career.js, src/candidacy.js, src/stories.js | 50% |
| Political strategy audit tool and credibility guard rail (promise record | src/alliance.js, src/office.js | src/legview.js, src/office.js, src/exdesk.js, src/career.js | 50% |
| Make the campaign screens tell the truth after a lost primary | src/candidacy.js, src/career.js | src/screens.js, src/congress.js, src/story.js, src/contest.js | 0% |
| Diagnostic: #201 plus justice baselines only | src/justice.js |  | 0% |
| Guard both career imports, preserve drafts and narrow offline build outp | src/menu.js, src/sim.js | src/career.js, src/sim.js, src/congress.js, src/contest.js | 50% |
| Close G1–3 and L1–4 with six citizen careers, deal and law gates, and re | src/legview.js | src/office.js, src/policy.js, src/courts.js, src/menu.js | 0% |
| Respect explicit seat votes, improve signature contrast and desktop refl | src/legview.js | src/beliefs.js, src/exec.js, src/congress.js, src/candidacy.js | 0% |
| Give a confirmed nominee one record again after a load | src/sim.js | src/exdesk.js, src/campaign.js, src/legview.js, src/office.js | 0% |
| Keep a saved game's district exactly as it was stored | src/campaign.js, src/congress.js, src/sim.js | src/menu.js, src/screens.js, src/crew.js, src/exec.js | 0% |
| Register the preview modules with the test harness | src/exdesk.js, src/exview.js | src/career.js, src/office.js, src/contest.js, src/campaign.js | 0% |
| Keep People trust information on the dossier button | src/screens.js | src/screens.js, src/office.js, src/career.js, src/ui.js | 100% |
| Saves: keep the player and the higher-office seat sharing every career o | src/sim.js | src/career.js, src/congress.js, src/office.js, src/screens.js | 0% |
| Combine securely reconciled visual sprint with career progression; omit  | src/candidacy.js, src/menu.js, src/screens.js | src/office.js, src/sim.js, src/world.js | 0% |
| Apply career progression patches 5–7/7; staged patch import | src/contest.js | src/career.js, src/sim.js, src/menu.js, src/world.js | 0% |
| Apply career progression patches 2–4/7 (intermediate, not release) | src/candidacy.js, src/contest.js, src/help.js | src/career.js, src/menu.js, src/sim.js, src/world.js | 0% |
| Apply career progression patch 1/7 to accepted staging (intermediate, no | src/career.js, src/contest.js | src/career.js, src/menu.js, src/sim.js, src/world.js | 50% |
| Fix missed filing opportunities in career QA and clarify ballot access | src/candidacy.js | src/career.js, src/office.js, src/congress.js, src/candidacy.js | 100% |
| Give the bar's shortened event line an accessible label and the tabs a n | src/ui.js | src/career.js, src/screens.js, src/office.js, src/candidacy.js | 0% |
| Fix the visual defects the objective audit measured on a3e304c | src/ui.js | src/office.js, src/career.js, src/congress.js, src/screens.js | 0% |
| Keep People portraits visible alongside coalition details | src/screens.js | src/screens.js, src/look.js, src/menu.js, src/energy.js | 100% |
| Limit compact Office header to returning officials | src/screens.js | src/screens.js, src/office.js, src/exview.js, src/storyui.js | 100% |
