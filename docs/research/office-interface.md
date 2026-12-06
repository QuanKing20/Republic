# Office screen: research for a political command center

Status: researched and applied to the Office screen only (baseline `d5310a8417311c6ebf131e735bb4c2b78d4dde5a`).
Sources are public; measurements come from this repository's audit tools.

## Sources

- Jakob Nielsen, [Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/) (Nielsen Norman Group, 2006). Advanced or rarely used material belongs on a secondary layer; the first screen should carry the frequent decisions.
- Raluca Budiu, [Memory Recognition and Recall in User Interfaces](https://www.nngroup.com/articles/recognition-and-recall/) (NN/g, 2024). Showing the current state next to the action removes the need to remember earlier screens.
- [10 Usability Heuristics Applied to Video Games](https://www.nngroup.com/articles/usability-heuristics-applied-video-games) (NN/g, 2019), especially consistency, recognition over recall, minimalist design and visible system status.
- [Dashboards: Making Charts and Graphs Easier to Understand](https://www.nngroup.com/articles/dashboards-preattentive) (NN/g, 2017). A dashboard is for at-a-glance facts, not exploration; do not put two answers to the same question on it.
- [Xbox Accessibility Guidelines](https://learn.microsoft.com/en-us/xbox/accessibility/guidelines) v3.2: XAG 101 text display (PC minimum 18 px; support scaling to 200% without loss of content, function or meaning), XAG 102 contrast, XAG 103 cues beyond color, XAG 112 UI navigation, XAG 113 focus handling, XAG 114 UI context.
- [Playwright actionability](https://playwright.dev/docs/actionability). A control used in an audit must be visible, stable, enabled, able to receive events and not inert; a successful click is not evidence that the feature works.

## What the audit found at the baseline

The Office screen was driven in Chromium as a player would drive it: seven roles (private citizen, community organizer, state representative, state senator, governor, president, former officeholder), every enabled control clicked, the game state compared before and after, and each dialog, drawer, disabled control and quarter advance checked. Reports: `qa/screenshots/office/audit/before/report.json` and the screenshots in `qa/screenshots/office/before/`.

- **No dead handlers and no no-op controls on Office.** 162 enabled controls were probed; every one produced a state change, a navigation, a dialog or a visible selection. The owner's report of buttons that do nothing is not reproducible on this screen; the real defect was that many controls led to the same place or answered a question already answered elsewhere.
- **Four competing accounts of the same work.** In one governor state the hero said "1 decision on your desk", the story panel listed two, the inbox panel said "Nothing needs you right now", and the executive strip said "1 decision on your desk". The player cannot tell which number is true.
- **Executive offices inherited a legislator's desk.** The governor and president saw "Your bills", "Your platform", "Capitol buzz" and a hire-staff panel, while the actual executive duties (agencies, nominations, orders, the budget, court challenges) were summarized in one thin strip. Nothing on the desk pointed to them.
- **A former official was shown a job approval and a 50% "word" score** with no promises made, and a stale "office budget" figure.
- **A governor could be offered a floor vote.** A vote request created while the player sat in a chamber survived a change of office; the Office offered Yea, Nay and Present, and `inboxAct` recorded a vote for a chamber the player no longer sat in.
- **Two citizen task lists** ("Career briefing" and "Your path to the ballot") repeated the same steps, and buttons repeated the row title word for word.
- **Density, not information.** Three headers stacked before the first decision, a 300 px decorative hero, a cream-colored inbox card among navy panels, and a right rail whose first card repeated the hero's next-event line that the command bar also shows.

## Rules applied

1. One authoritative count (`officeWork().total`) of inbox decisions, story decisions and bills awaiting a signature. The header, the desk badge and the tab count use it; no second count is rendered.
2. One decision desk. Inbox items, breaking and deciding stories, and signature requests share the panel and the count.
3. Duties follow the office held: legislation for members, agencies/orders/cases for governors and presidents, a comeback panel for former officials, a single path to the ballot for citizens and organizers.
4. Status is stated once. The command bar already shows the next event, so the Office does not repeat it; a hero sentence carries time in office and the next election instead.
5. Unknown is shown as unknown: "—" and "no promises made yet" instead of a default 50%, and no job-approval label for someone holding no office.
6. Progressive disclosure for editing surfaces: the platform editor and long guidance collapse; the decisions stay open.
7. Every disabled control states why in its title, and every player's own portrait opens their dossier.
8. Panels use the existing graphite, silver, slate and brass language (no new palette). Text uses the `--ts` scale so the 85–140% text setting still applies.

## Deliberate simplifications

- The Office does not attempt to be the Executive, Legislature, Laws or Press screens; it summarizes and links. Depth stays in the screen that owns the system.
- Executive priorities are summarized by agency performance, vacancies, active orders and open cases, not by a full cabinet table. The table remains in the Executive tab.
- Native `confirm()` remains for destructive executive actions (existing behavior, not changed in this pass).

## Verification status

- `tests/office-command.test.js`: 10 tests covering the single count, signature counting, render purity (no state mutation, no `rnd()`), role duties, executive numbers matching the model, the stale-vote guard, the single citizen path, honest unknown values, one page title and explained disabled controls.
- `tools/qa/office-audit.js`: 127 enabled controls across the seven roles, 0 no-ops, 0 broken handlers, 0 disabled controls without a reason after the redesign; every dialog and drawer opened and closed (reports in `qa/screenshots/office/audit/after/`).
- `tools/qa/office-shots.js`: before and after screenshots at 1440×900, 390×844 and 140% text.
- `node tools/audit-m16.js`: no page errors, no text defects, no horizontal overflow.
- Not verified: a natural multi-year career played to the presidency through elections (the executive states were reached with labeled controlled scenarios, as permitted for this audit); simultaneous platform-slip stories still repeat the same explanatory paragraph, which is a story-copy issue in the Stories system rather than a layout defect.
