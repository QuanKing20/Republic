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

- `tests/office-command.test.js`: 24 tests covering the single count (desk, tab badge and chief of staff briefing), signature counting, render purity (no state mutation, no `rnd()`), role duties, executive numbers matching the model, the stale-vote and no-office casework guards, the single citizen path, honest unknown values, one page title, explained disabled controls, out-of-office story titles, the missing payroll panel, and the shell's office-money chips shown only to a sitting officeholder.
- `tools/qa/office-audit.js`: 85 enabled controls across the seven roles in the final run (the number depends on how many seeded decisions each quarter generates), 0 no-ops, 0 broken handlers, 0 disabled controls without a reason after the redesign (4 disabled controls state their reason); every dialog and drawer opened and closed (reports in `qa/screenshots/office/audit/after/`).
- `tools/qa/office-shots.js`: before and after screenshots at 1440×900, 390×844 and 140% text.
- `node tools/audit-m16.js`: no page errors, no text defects, no horizontal overflow.
- Rebased onto the independent focus-guard correction `5beb23ca`; the guard stays the last rule in `ui3.css` and `tests/a11y.test.js` passes on the rebased tree.
- Second pass fixed the defects a reader could see on the screen: four different counts of the same work became one
  (`officeWork` drives the desk, the tab badge and the briefing); simultaneous platform misses became one reminder
  naming every promise; a citizen is no longer told their staff will handle the rest; a former official gets no
  payroll panel and no “Have your office take their case” button, even on a letter that was already open when the seat was lost; out-of-office stories always show a headline; and
  the rail no longer repeats the top bar’s job approval, showing name recognition instead; the ribbon now renders office budget and staff only for a sitting officeholder, so a former official is never shown leftover office money as a current resource.
- Third pass fixed role truth the screenshots exposed: constituent letters opened before a lost seat no longer offer "Have your office take their case"; a sitting governor is not urged to run for the seat they hold; ethics, rivalry, leadership-fight, member vote requests and platform reminders carry the chamber or office they were addressed to and leave the desk when the player does; the desk no longer claims staff the office does not have; a group card takes its pledge from that group's own subject (the hospital alliance asks for healthcare, not infrastructure); a governor or president is credited for platform promises through the request channel and is offered "Send a proposal" rather than "Draft a bill"; and the group-bill card says "The …'s position on …" instead of the ungrammatical "wants you against". The controlled executive scenarios in the QA tools now grant the office budget a real swearing-in provides, so the evidence shows $40k for a governor and $60k for a president rather than $0.
- Not verified: a natural multi-year career played to the presidency through elections (the executive states were reached with labeled controlled scenarios, as permitted for this audit); no second-person visual verification yet.


## Completion pass: briefing, roles, keyboard (2026-12)

Sources for the institutional facts remain those cited above. This pass is about presentation and interaction, checked from the player's seat at 1440 px, 390 px and 140% text.

- **Identity header.** The office scene already in `assets/scenes/` sits behind the officeholder, with a left-to-right scrim so the name stays legible. Federal identity reads "Oval Office" and "President of the United States"; a governor gets "Governor's Mansion"; a member keeps their chamber and state. The top bar repeats only the short title, never the state for a president.
- **Briefing.** At most three paragraphs: the economy at the level the office answers for (national for the president, state otherwise), the chamber the office must move, and the player's own legislation. It never restates the desk count, the election date or "nothing needs a decision" — the header and desk already state those. A false claim that "mail is dominated by X" was removed; the salience list is not mail.
- **Attribution.** The briefing is signed by the source that actually exists: "from your chief of staff" only for a president or governor with staff, "from your legislative director" for a member with staff, and "from your own desk"/"from your own notes" otherwise.
- **Desk.** Notes are role-honest: a citizen is never told about staff, an officeholder without staff is told the decisions are theirs, and a staffed office says the staff handles the routine. Developing stories that are not decisions now appear with their real label ("Read briefing", "View investigation") instead of disappearing from the desk.
- **Press and history.** The press card only shows stories that name the player, their state or (for a president) national news, and is headed "In the papers" with its quarter. "Recently" drops unrelated state laws and court rulings, de-duplicates a milestone that also arrived as a digest line, and ignores entries older than eight quarters.
- **Keyboard contract.** `tools/qa/office-audit.js` now runs ten real keyboard checks per role: H opens the guide, M opens the menu, Escape closes both and the personal dossier, Tab reaches the role's controls with a visible focus ring, Enter operates a desk decision, Enter opens the platform disclosure, Space toggles a promise. The audit reports 70 checks and fails loudly on any of them.
- **Tests updated to the reviewed wording.** The old briefing-count assertion now asserts the opposite (no repeated count and no false "nothing waiting"); the staff note assertion follows the new honest copy; the citizen desk assertion checks the live count matches the desk badge.

Verification at the head recorded below: full `npm test` green, Office audit 0 no-op / 0 broken / 0 unexplained disabled, 70/70 keyboard checks, screenshots for all seven roles at desktop, mobile and 140%.

## Completion pass 2: relationships, casework and staff capacity (2026-12)

The remaining gap was context a player could act on without leaving the Office: who in the chamber decides whether a bill moves, what the office has actually done for the people who wrote to it, and what a staffer buys. All three now read the existing model; none adds a bonus.

- **The people who matter** names the floor leader, the strongest working relationship and the rival, with the real relationship label and the last recorded memory. The leader's line changes with the office held: a member's bills wait on the leader's calendar; an executive's requests live or die on the same agenda. Names open the existing dossier.
- **Casework** counts only residents who actually wrote (unique `con` items in the inbox), split into helped (mood ≥ 1), disappointed (≤ −1) and waiting. It states the most common issue. No invented approval effect: answering still works through `inboxAct` and `remember`.
- **Staff and budget** now states the capacities the model grants (`slotMax()`, `fileMax()`) and the payroll runway in quarters (`G.bud` ÷ salaries), alongside hire and dismissal. The note names the chief of staff and district office only when staff exist, matching `briefSource()`.

Verification: 27 Office tests; `office-audit` 70/70 keyboard checks with no no-op, broken or unexplained disabled controls; seven roles captured at 1440×900, 390×844 and 140% text. A natural browser career (`tools/qa/gui/career-interface.js`, now allowed 40 quarters) went from private citizen to State Representative in Q4 2032 through real controls, then rendered the Office with the member header and duties; its filed bill later died, which is recorded as the remaining coverage gap rather than presented as success.

## Baseline and capture method (owner-approved 67240ab)

The Office work is now rebased directly onto the owner-approved playable build `67240abd2971ce456d756acb3076a8af7ba3c000`, not the earlier interface-preview lineage. Nothing from the old preview branch is carried.

`tools/qa/office-shots.js` was rewritten for the required verification matrix: pinned world seed `21` and portrait index `-40`, `document.fonts.ready`, an explicit decode of every visible image, a two-frame settle, and captures at 2560×1440, 1920×1080, 1440×900, 390×844, 320×844, 140% and 200% text for all seven roles. Each capture records image count, undecoded images (`naturalWidth`/`complete`), horizontal overflow, the portrait's computed size, the first ballot action's position against the fixed quarter bar, and whether the last control can be scrolled clear of that bar. The run fails on any of them. Current run: 49 captures, 0 defects, 0 page errors. This directly answers the blank-portrait concern from #132: the president capture counts its images and reports none broken.

## Release review: portrait prominence and the first ballot action (2026-12)

Reviewing PR #134 on the painted baseline showed two readable defects in this branch, both caused by later styles overruling earlier ones.

- **The portrait was shrunk by a late override.** The identity rule sized the portrait 112–148px, but a later "Office identity header" block set `96×118px` and, under 600px, `64×80px`. The portrait is now `clamp(120px, 12vw, 172px)` on desktop (172px at 1440 and above, the #134 reference measurement) and `clamp(78px, 24vw, 108px)` on phones (93.6px at 390), with `auto` grid columns so the larger image cannot collide with the name. The last stylesheet rule for the portrait can no longer reduce it, and a test reads every such rule and fails any that drops below the 74px floor used at 320px.
- **The first ballot action sat below the fold on a phone.** For a private citizen or organizer the Office rendered the decision desk first, so "Collect ballot signatures" began around y=730 at 390×844 with the quarter bar at y=769. The ballot path now precedes the desk for someone who holds no office; its own explanatory sentence and stacked totals move into one line below 600px, and below 360px the duplicated dateline and head sentence give way. The first action now ends at y=653 (390px) and y=661 (320px), clear of the bar in both cases.
- **Ribbon labels were 10px and did not scale.** The dossier labels and detail lines are now 11px and scale with the text setting; at 140% and 200% the metric grid drops to three (or two) columns so `NAME RECOGNITION` breaks at a space rather than mid-word. The volunteer figure is rounded to two decimals (`7.04`, not `7.0394129`).
- **The guard was measuring the wrong element.** `office-shots.js` used `.bar`, which after render is class `cmd`, so the obstruction count was always zero. It now selects `#bar`, measures the portrait and the first enabled ballot action against it, and scrolls to the document end to prove the last control clears the bar. On `67240ab` the same script reports 49 defects (portrait 70–86px, action below the bar on every phone and at 140%); on this candidate it reports 0.

The visual language of #134 is adopted only where it corrects a real defect: a larger painted portrait and a phone-sized path to the ballot. Its shared caption rules were not merged, because this build already carries the Office's own painted header and the seven role layouts that were reviewed here.
