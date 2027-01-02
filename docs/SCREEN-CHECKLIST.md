# Screen checklist

This file is made by `node tools/qa/screens/checklist.js` from `docs/screens/checklist.json`. Change the JSON, not this file.

**Done: 218 of 218 screens.** Photographed and scored: 218. Known but not photographed yet: 0. The game is not finished while any screen is open.

Scores: 4 polished, 3 good, 2 usable but weak, 1 poor, 0 broken. The score is for the worse of 1440x900 and 1280x720. "First" is the score before any work. "Final" comes from a fresh reviewer who did not do the work. A screen is done only with an after picture and a final score of 3 or more, also when its first score was already 3.

Now: 0 screens score below 1, 0 from 1 to 1.5, 0 from 2 to 2.5, 218 at 3 or more.

Pictures were taken through the real launcher. The new-career steps were clicked through by a script pressing the shipped buttons. The other careers were started by a script and moved forward with the game's own advance button; governor, president and U.S. senator were also put in office by the script. No whole career has been played by hand for this list yet. The Portrait to Review steps of a new career are being reworked in another piece of work and are only scored here.

## Next three



## Start

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Title, no saved career | [before](screens/before/start-title-new.webp) · [after](screens/after/start-title-new.webp) | 3.5 | 3.5 | Left over: in the four ready-made life cards at the bottom, the line under the name breaks after a dangling dot ("Republican · 56 ·" then the state alone on the next line); only the fourth card fits on one line at 1440. | done |
| Title, with a saved career | [before](screens/before/start-title-career.webp) · [after](screens/after/start-title-career.webp) | 3.5 | 3.5 | Left over: the bottom third of the screen (below the three menu rows, right of the portrait) is empty dark space at both sizes. | done |
| Settings | [before](screens/before/start-settings.webp) · [after](screens/after/start-settings.webp) | 2.5 | 3 | Left over: wording under the title and in "Fit large screens" is technical for a desktop game ("Saved in this browser", "wider than 1920 pixels"). | done |
| Settings, "Other page layouts" open | [before](screens/before/start-settings-layouts.webp) · [after](screens/after/start-settings-layouts.webp) | 2 | 3 | Layout choices are named by what they do. | done |
| Load career, nothing saved | [before](screens/before/start-load-empty.webp) · [after](screens/after/start-load-empty.webp) | 2.5 | 3 | Left over: the "Back" button at top left is not lined up with anything — it sits left of both the Federalis logo above it and the content column below. | done |
| Load career, with saves | [before](screens/before/start-load-slots.webp) · [after](screens/after/start-load-slots.webp) | 2.5 | 3 | Left over: the Autosave row offers a "Save here" button like the manual slots (the in-game save panel gives autosave only "Load"), so it looks as if the player can overwrite the autosave. | done |
| Load career, a file that cannot be read | [before](screens/before/start-import-error.webp) · [after](screens/after/start-import-error.webp) | 1 | 3 | The error now stands at the top in a red box: which file, that the open career is safe, what to choose, and a button for it. Save times show the hour. Left over: in a low window the last slot is cut. | done |
| Question before loading over a running career | [before](screens/before/start-confirm-load.webp) · [after](screens/after/start-confirm-load.webp) | 2.5 | 3 | Left over: the box "You are about to open" does not say which slot or save date is being opened, and the button says only "Load that save without saving". | done |
| Question before starting over a running career | [before](screens/before/start-confirm-replace.webp) · [after](screens/after/start-confirm-replace.webp) | 2.5 | 3 | Left over: the option that discards progress ("Begin a new career without saving") has the same quiet style as "Export" and "Cancel", so nothing warns the player. | done |
| New career, reuse your last character or start fresh | [before](screens/before/start-new-choice.webp) · [after](screens/after/start-new-choice.webp) | 3.5 | 3 | Left over: at 1440 there is a large empty band in the middle of the page between the "Create a new character" button and the row of life cards. | done |
| "Saving your career" waiting screen | [before](screens/before/start-busy.webp) · [after](screens/after/start-busy.webp) | 1.5 | 3.5 | The room behind, your poster, one plain sentence and a bar that moves. Left over: the build number still shows in the corner. | done |
| Goodbye screen | [before](screens/before/start-goodbye.webp) · [after](screens/after/start-goodbye.webp) | 2 | 3.5 | Shows who you were and that the career is kept. | done |
| Designs window (Alt+G) | [before](screens/before/start-designs.webp) · [after](screens/after/start-designs.webp) | 0.5 | 3 | Rewritten in plain words, every choice explained, all choices kept. Left over: no small pictures of each choice, and nothing shows which quick choice is active. | done |
| Delete a kept career | none · [after](screens/after/unseen-31.webp) | – | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Save failed, or no room left | none · [after](screens/after/unseen-32.webp) | – | 3.5 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |

## New career

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Step 1, Portrait | [before](screens/before/create-1-portrait.webp) · [after](screens/after/create-1-portrait.webp) | 3.5 | 3 | Rebuilt and scored in the setup steps thread (draft PR 1128). | done |
| Step 2, Identity | [before](screens/before/create-2-identity.webp) · [after](screens/after/create-2-identity.webp) | 3.5 | 3 | Rebuilt and scored in the setup steps thread (draft PR 1128). | done |
| Step 3, Politics | [before](screens/before/create-3-politics.webp) · [after](screens/after/create-3-politics.webp) | 3 | 3 | Rebuilt and scored in the setup steps thread (draft PR 1128). | done |
| Step 4, Background | [before](screens/before/create-4-background.webp) · [after](screens/after/create-4-background.webp) | 2.5 | 3 | Rebuilt and scored in the setup steps thread (draft PR 1128). | done |
| Step 5, Home state | [before](screens/before/create-5-state.webp) · [after](screens/after/create-5-state.webp) | 2.5 | 3 | Rebuilt and scored in the setup steps thread (draft PR 1128). Left over: small northeastern states are hard to click on the map; the list covers it. | done |
| Step 6, Review | [before](screens/before/create-6-review.webp) · [after](screens/after/create-6-review.webp) | 3 | 3 | Rebuilt and scored in the setup steps thread (draft PR 1128). | done |
| First day in office | [before](screens/before/arrival-first-day.webp) · [after](screens/after/arrival-first-day.webp) | 2.5 | 3 | Left over: too many highlighted things compete at once — three gold buttons in the briefing, a gold "Hire a staffer" card below, and the green "Advance a quarter" — so step 1 ("File your platform") does not stand out as the first thing to do | done |

## Laws

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| First quarter, no laws yet | [before](screens/before/empty-laws.webp) · [after](screens/after/empty-laws.webp) | 2 | 3 | The bill count is right and the label list is folded away. | done |
| Citizen | [before](screens/before/laws-citizen.webp) · [after](screens/after/laws-citizen.webp) | 2 | 3 | Plain empty state, then bills on the way and rules in force. | done |
| Legislator | [before](screens/before/laws-legislator.webp) · [after](screens/after/laws-legislator.webp) | 2 | 3 | Plain empty state first, then bills on the way and rules in force. | done |
| President | [before](screens/before/laws-president.webp) · [after](screens/after/laws-president.webp) | 1.5 | 3 | Now about the United States, with the bills before Congress. | done |
| After one term | [before](screens/before/laws-later.webp) · [after](screens/after/laws-later.webp) | 3 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Year 4 | [before](screens/before/laws-year4.webp) · [after](screens/after/laws-year4.webp) | 2.5 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |

## History

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| First quarter, nothing recorded yet | [before](screens/before/empty-history.webp) · [after](screens/after/empty-history.webp) | 3 | 3 | Left over: the two cream cards at top right ("What you promised", "What comes next") are half empty, with a blank lower half. | done |
| Citizen | [before](screens/before/history-citizen.webp) · [after](screens/after/history-citizen.webp) | 2 | 3 | A private citizen is offered Draft a bill. | done |
| Legislator | [before](screens/before/history-legislator.webp) · [after](screens/after/history-legislator.webp) | 3 | 3 | Two paper cards are half blank. | done |
| Governor | [before](screens/before/history-governor.webp) · [after](screens/after/history-governor.webp) | 3 | 3 | Two paper cards are half blank. | done |
| President | [before](screens/before/history-president.webp) · [after](screens/after/history-president.webp) | 3 | 3 | Says "the legislature" to a President. | done |
| Former official | [before](screens/before/history-former.webp) · [after](screens/after/history-former.webp) | 2.5 | 3 | A former official is offered Draft a bill. | done |
| After one term | [before](screens/before/history-after-term.webp) · [after](screens/after/history-after-term.webp) | 2.5 | 3 | The action buttons sit far below the text. | done |
| Year 4 | [before](screens/before/history-year4.webp) · [after](screens/after/history-year4.webp) | 2.5 | 3 | One chart label is a three-line block. | done |
| The world | [before](screens/before/history-world.webp) · [after](screens/after/history-world.webp) | 2 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/graphics-round32.md) | done |

## Drafting

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| First quarter | [before](screens/before/empty-draft.webp) · [after](screens/after/empty-draft.webp) | 2 | 3 | Three ready bills with faces and one button each. | done |
| Citizen (practice desk) | [before](screens/before/draft-citizen.webp) · [after](screens/after/draft-citizen.webp) | 2.5 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Legislator | [before](screens/before/draft-legislator.webp) · [after](screens/after/draft-legislator.webp) | 2.5 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Governor | [before](screens/before/draft-governor.webp) · [after](screens/after/draft-governor.webp) | 2 | 3 | Three ready bills with real vote counts. | done |
| President | [before](screens/before/draft-president.webp) · [after](screens/after/draft-president.webp) | 2 | 3 | Three ready bills with real vote counts in Congress. | done |
| After "Use this bill" | [before](screens/before/draft-loaded.webp) · [after](screens/after/draft-loaded.webp) | 1.5 | 3 | The bill opens in view with one gold button for the next step. | done |
| Analysis | [before](screens/before/draft-analysis.webp) · [after](screens/after/draft-analysis.webp) | 2 | 3 | Price, vote count and the next button come first. | done |
| Final check before filing | [before](screens/before/draft-filing-sheet.webp) · [after](screens/after/draft-filing-sheet.webp) | 2 | 3.5 | The last check opens at the top with the filing button in view. | done |
| Text the desk cannot use | [before](screens/before/draft-rejected-text.webp) · [after](screens/after/draft-rejected-text.webp) | 2 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Empty page | [before](screens/before/draft-blank.webp) · [after](screens/after/draft-blank.webp) | 2.5 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |

## Guide

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| First page | [before](screens/before/guide-index.webp) · [after](screens/after/guide-index.webp) | 3 | 3.5 | Left over: at 1280 the left list is cut at "Economy and public policy" with a fade, hiding "Screen by screen" and "Reference". | done |
| Opened from a screen | [before](screens/before/guide-for-screen.webp) · [after](screens/after/guide-for-screen.webp) | 2.5 | 3 | Left over: at 1440 slivers of the game behind show at the handbook's left edge (a cut-off piece of the portrait/top bar at top left, a gold fragment at bottom left). | done |
| A long topic | [before](screens/before/guide-long-topic.webp) · [after](screens/after/guide-long-topic.webp) | 2.5 | 3 | Left over: at 1440 the lower part of the cream page under the two navigation buttons is empty, and with every step closed the page reads as a bare list of headings. | done |
| Search with a result | [before](screens/before/guide-search.webp) · [after](screens/after/guide-search.webp) | 2 | 3 | The hit is marked in the list and in the topic. | done |
| Search with no result | [before](screens/before/guide-search-empty.webp) · [after](screens/after/guide-search-empty.webp) | 2.5 | 3 | Left over: after a failed search the right side still shows an unrelated article ("Walkthrough: passing your first law"), which looks like a search result. | done |

## Election night

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| State race, before the first votes | [before](screens/before/night-opening.webp) · [after](screens/after/night-opening.webp) | 2 | 3 | Faces, one bar, buttons in view. | done |
| State race, half counted | [before](screens/before/night-midway.webp) · [after](screens/after/night-midway.webp) | 2 | 3 | Faces, one bar, buttons in view. | done |
| State race, won | [before](screens/before/night-result.webp) · [after](screens/after/night-result.webp) | 3 | 3 | Winner, shares and what comes next. | done |
| State race, lost | [before](screens/before/night-result-lost.webp) · [after](screens/after/night-result-lost.webp) | 3.5 | 3.5 | Left over: the explanation paragraph under "Final margin" is a dense run of numbers, and it says "5.4 points behind the poll" when the figures shown (46.3% and 40.8%) differ by 5.5. | done |
| Presidential race, start | [before](screens/before/night-president-opening.webp) · [after](screens/after/night-president-opening.webp) | 2 | 3 | Every listed call adds up to the totals. | done |
| Presidential race, half counted | [before](screens/before/night-president-midway.webp) · [after](screens/after/night-president-midway.webp) | 2 | 3 | The race to 270 reads at a glance. | done |
| Presidential race, result | [before](screens/before/night-president-result.webp) · [after](screens/after/night-president-result.webp) | 2 | 3 | Electoral votes, closest states and what comes next. | done |
| Primary night | none · [after](screens/after/unseen-04.webp) | – | 3.5 | Winning a primary now has its own card. | done |
| Winning the presidency | none · [after](screens/after/unseen-05.webp) | – | 3.5 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |

## Pop-ups

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Warning before you advance with open requests | [before](screens/before/pop-advance-warning.webp) · [after](screens/after/pop-advance-warning.webp) | 2 | 3 | Names the matters and says plainly what happens to each. | done |
| Your own file, as a citizen | [before](screens/before/pop-citizen-dossier.webp) · [after](screens/after/pop-citizen-dossier.webp) | 1.5 | 3 | Says who you are, what you believe, what you promised and what to do next; nobody who never held a seat is called elected. Left over: party and wing are said twice at the top. | done |
| Your own file, as a legislator | [before](screens/before/pop-own-dossier.webp) · [after](screens/after/pop-own-dossier.webp) | 2 | 3 | Left over: at 1440 the bottom third of the panel is empty after "No recorded floor votes yet." | done |
| A colleague's file | [before](screens/before/pop-colleague-dossier.webp) · [after](screens/after/pop-colleague-dossier.webp) | 3 | 3 | Left over: the same fact is said twice in a row — "You have not dealt with Ada Mahoney yet" in one box and "Ada has not dealt with you" as the big line in the next. | done |
| File of someone in another office | [before](screens/before/pop-other-dossier.webp) · [after](screens/after/pop-other-dossier.webp) | 2.5 | 3 | Left over: same repetition — "You have not dealt with Imani Mbeki yet" then "Imani has not dealt with you" directly below. | done |
| Big moment: defeat | [before](screens/before/pop-moment-defeat.webp) · [after](screens/after/pop-moment-defeat.webp) | 2.5 | 3.5 | Left over: the painting in the header band is so dark that it reads as a murky smudge rather than a scene. | done |
| Big moment: a law signed | [before](screens/before/pop-moment-law.webp) · [after](screens/after/pop-moment-law.webp) | 3.5 | 3.5 | Left over: the body is thin for a career milestone — "What changes" and "Who helped" are one short line each. | done |
| Short notice in the corner | [before](screens/before/pop-notice.webp) · [after](screens/after/pop-notice.webp) | 3 | 3 | Left over: at 1280 the three answer choices for the request are entirely below the fold; at 1440 they are cut off mid-card. | done |
| Quarter report | [before](screens/before/pop-quarter-report.webp) · [after](screens/after/pop-quarter-report.webp) | 3 | 3.5 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Quarter report after losing | [before](screens/before/pop-quarter-report-loss.webp) · [after](screens/after/pop-quarter-report-loss.webp) | 2.5 | 3 | Left over: two of the three "What mattered" rows start with the same phrase "You let the moment pass:" followed by a capital letter mid-sentence. | done |
| Save & load panel | [before](screens/before/pop-save-load.webp) · [after](screens/after/pop-save-load.webp) | 3 | 3 | Left over: the "Load" button on the autosave row is dark on dark and easy to miss. | done |
| Big moment: sworn in | none · [after](screens/after/unseen-06.webp) | – | 3.5 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Big moment: your bill passes a chamber | none · [after](screens/after/unseen-07.webp) | – | 3.5 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Big moment: vetoed | none · [after](screens/after/unseen-08.webp) | – | 3.5 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Big moment: removed from office | none · [after](screens/after/unseen-09.webp) | – | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Big moment: losing a primary | none · [after](screens/after/unseen-10.webp) | – | 3.5 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Big moment: term limit reached | none · [after](screens/after/unseen-11.webp) | – | 3.5 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Big moment: a project finished | none · [after](screens/after/unseen-12.webp) | – | 3.5 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Receipt after a decision | none · [after](screens/after/unseen-13.webp) | – | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Help bubble when you point at something | none · [after](screens/after/unseen-14.webp) | – | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| File of a judge | none · [after](screens/after/unseen-15.webp) | – | 3 | Judge file rebuilt; passed on the joined full version. Report batch20. | done |
| File of a department head | none · [after](screens/after/unseen-16.webp) | – | 3 | Department head file rebuilt; passed on the joined full version. Report batch20. | done |
| A bill's history | none · [after](screens/after/unseen-17.webp) | – | 3 | Clear once the wording matched the facts. | done |

## Office

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Citizen | [before](screens/before/office-citizen.webp) · [after](screens/after/office-citizen.webp) | 2.5 | 3 | The platform box can be blank. | done |
| Community organizer | [before](screens/before/office-organizer.webp) · [after](screens/after/office-organizer.webp) | 2.5 | 3 | "No one runs it yet" appears four times. | done |
| Legislator, first quarter | [before](screens/before/office-first-quarter.webp) · [after](screens/after/office-first-quarter.webp) | 3 | 3 | The fourth card drops alone onto a second row at 1280 | done |
| Legislator, first year | [before](screens/before/office-legislator.webp) · [after](screens/after/office-legislator.webp) | 2.5 | 3 | The left list is long | done |
| Legislator, year 4 | [before](screens/before/office-year4.webp) · [after](screens/after/office-year4.webp) | 3 | 3 | Header is crowded at 1280 | done |
| U.S. senator | [before](screens/before/office-senator.webp) · [after](screens/after/office-senator.webp) | 2.5 | 3 | The answers start at the fold at 1280 | done |
| Governor | [before](screens/before/office-governor.webp) · [after](screens/after/office-governor.webp) | 2.5 | 3 | One clear decision, briefing below (graphics thread, d8719d46d). | done |
| Governor, a bill to sign | [before](screens/before/office-governor-bill-waiting.webp) · [after](screens/after/office-governor-bill-waiting.webp) | 2.5 | 3 | The bill opens as a signing sheet with votes, Sign and Veto (graphics thread, d8719d46d). | done |
| Governor, a busy quarter | [before](screens/before/office-governor-later.webp) · [after](screens/after/office-governor-later.webp) | 2.5 | 3 | Graphics commit fc4e5687b. Report batch23. | done |
| President | [before](screens/before/office-president.webp) · [after](screens/after/office-president.webp) | 2.5 | 3 | Graphics commit ef2349428. Report batch24. | done |
| President, a bill to sign | [before](screens/before/office-president-bill-waiting.webp) · [after](screens/after/office-president-bill-waiting.webp) | 2.5 | 3 | Graphics commit fc4e5687b. Report batch23. | done |
| President, a busy quarter | [before](screens/before/office-president-later.webp) · [after](screens/after/office-president-later.webp) | 2.5 | 3 | One matter leads, two plain answers (graphics thread, d8719d46d). | done |
| Former official | [before](screens/before/office-former.webp) · [after](screens/after/office-former.webp) | 2.5 | 3 | The locked run card does not look locked | done |
| A request told in confidence | none · [after](screens/after/unseen-18.webp) | – | 3 | A private talk fits whole at 1440 and 1280. | done |
| A roll call you must vote on | none · [after](screens/after/unseen-19.webp) | – | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |

## Stories

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Citizen | [before](screens/before/stories-citizen.webp) · [after](screens/after/stories-citizen.webp) | 2.5 | 3 | Citizen stories: decision first. | done |
| Community organizer | [before](screens/before/stories-organizer.webp) · [after](screens/after/stories-organizer.webp) | 2 | 3 | Blank right half beside two options | done |
| Legislator | [before](screens/before/stories-legislator.webp) · [after](screens/after/stories-legislator.webp) | 2 | 3 | Empty hole under a locked option | done |
| Right after a choice | [before](screens/before/stories-after-choice.webp) · [after](screens/after/stories-after-choice.webp) | 3 | 3 | The next card starts right at the fold | done |
| Legislator, year 4 | [before](screens/before/stories-year4.webp) · [after](screens/after/stories-year4.webp) | 2.5 | 3 | Second card is cut by the fold at 1280 | done |
| U.S. senator | [before](screens/before/stories-senator.webp) · [after](screens/after/stories-senator.webp) | 2.5 | 3 | Empty hole under a locked option | done |
| Governor | [before](screens/before/stories-governor.webp) · [after](screens/after/stories-governor.webp) | 2 | 3 | Option boxes have uneven heights | done |
| President | [before](screens/before/stories-president.webp) · [after](screens/after/stories-president.webp) | 2.5 | 3 | Cost tags differ between options | done |
| Former official | [before](screens/before/stories-former.webp) · [after](screens/after/stories-former.webp) | 2.5 | 3 | Decision first, each answer marked Choose; counts agree. | done |

## Executive

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Seen by a citizen | [before](screens/before/executive-citizen.webp) · [after](screens/after/executive-citizen.webp) | 3 | 3 | Party badges wrap unevenly at 1280 | done |
| Seen by a legislator | [before](screens/before/executive-legislator.webp) · [after](screens/after/executive-legislator.webp) | 3 | 3 | Party badges wrap unevenly at 1280 | done |
| Governor | [before](screens/before/executive-governor.webp) · [after](screens/after/executive-governor.webp) | 2.5 | 3 | One open decision fills the window at 1280 | done |
| Governor, bills to sign | [before](screens/before/executive-governor-bill-waiting.webp) · [after](screens/after/executive-governor-bill-waiting.webp) | 3 | 3.5 | The sponsor shows initials instead of a portrait | done |
| Governor, every section open | [before](screens/before/executive-governor-all-open.webp) · [after](screens/after/executive-governor-all-open.webp) | 2.5 | 3 | Some dollar figures lack commas. | done |
| President | [before](screens/before/executive-president.webp) · [after](screens/after/executive-president.webp) | 2.5 | 3 | Option cards differ in height. | done |
| President, bills to sign | [before](screens/before/executive-president-bill-waiting.webp) · [after](screens/after/executive-president-bill-waiting.webp) | 3 | 3 | The next section is cut by the bottom bar at 1280 | done |
| President, every section open | [before](screens/before/executive-president-all-open.webp) · [after](screens/after/executive-president-all-open.webp) | 2 | 3 | "A balanced proposal" sits above a deficit figure. | done |
| Choosing a department head | none · [after](screens/after/unseen-25.webp) | – | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Budget sent, passed or refused | none · [after](screens/after/unseen-26.webp) | – | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| A crisis | none · [after](screens/after/unseen-27.webp) | – | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Impeachment | none · [after](screens/after/unseen-28.webp) | – | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |

## People

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Citizen | [before](screens/before/people-citizen.webp) · [after](screens/after/people-citizen.webp) | 2 | 3 | The relationship column says "No dealings yet" on every row. | done |
| Legislator | [before](screens/before/people-legislator.webp) · [after](screens/after/people-legislator.webp) | 2.5 | 3 | Only about four rows show at 1280 | done |
| President | [before](screens/before/people-president.webp) · [after](screens/after/people-president.webp) | 1.5 | 3 | Relationship words wrap at 1280. | done |
| State Senate list | [before](screens/before/people-senate.webp) · [after](screens/after/people-senate.webp) | 2 | 3 | The relationship column says "No dealings yet" on every row. | done |
| Former officials and candidates | [before](screens/before/people-former.webp) · [after](screens/after/people-former.webp) | 2 | 3 | People you know first, with one true line each; the rest folded and searchable (graphics thread, d8719d46d). | done |
| Search with no match | [before](screens/before/people-no-match.webp) · [after](screens/after/people-no-match.webp) | 2.5 | 3 | Large blank area beside the empty result | done |
| Year 4 | [before](screens/before/people-year4.webp) · [after](screens/after/people-year4.webp) | 1.5 | 3 | Most rows read Neutral 0. | done |

## Elections

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Citizen | [before](screens/before/elections-citizen.webp) · [after](screens/after/elections-citizen.webp) | 2 | 3 | The countdown gives no exact date | done |
| Community organizer | [before](screens/before/elections-organizer.webp) · [after](screens/after/elections-organizer.webp) | 2 | 3 | The countdown gives no exact date | done |
| Legislator | [before](screens/before/elections-legislator.webp) · [after](screens/after/elections-legislator.webp) | 2.5 | 3 | The primary countdown is shown twice | done |
| Primary campaign | [before](screens/before/elections-primary.webp) · [after](screens/after/elections-primary.webp) | 2.5 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| General election campaign | [before](screens/before/elections-general.webp) · [after](screens/after/elections-general.webp) | 2.5 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| After election night | [before](screens/before/elections-after-night.webp) · [after](screens/after/elections-after-night.webp) | 3 | 3 | The last result is named and next steps are plain. | done |
| Exploring another office | [before](screens/before/elections-other-office.webp) · [after](screens/after/elections-other-office.webp) | 2 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Withdraw question | [before](screens/before/elections-withdraw.webp) · [after](screens/after/elections-withdraw.webp) | 1.5 | 3 | The card under the question repeats part of it | done |
| U.S. senator | [before](screens/before/elections-senator.webp) · [after](screens/after/elections-senator.webp) | 2 | 3 | The primary countdown is shown twice | done |
| Governor | [before](screens/before/elections-governor.webp) · [after](screens/after/elections-governor.webp) | 2 | 3 | Most of the office table is below the fold at 1280 | done |
| President | [before](screens/before/elections-president.webp) · [after](screens/after/elections-president.webp) | 2 | 3 | The campaign trail starts at the fold | done |
| Former official | [before](screens/before/elections-former.webp) · [after](screens/after/elections-former.webp) | 2 | 3 | Your last race and what you can do next stand together. | done |
| Question before you declare for an office | none · [after](screens/after/unseen-01.webp) | – | 3 | Primary and rare campaign states read clearly. | done |
| Petition drive in progress | none · [after](screens/after/unseen-02.webp) | – | 3.5 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Runoff or special election | none · [after](screens/after/unseen-03.webp) | – | 3 | Passed on the joined full version (branch screens-on-full): answers in view at 1280x720, list keeps its heading. Report batch22. | done |

## Chamber

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Citizen | [before](screens/before/legislature-citizen.webp) · [after](screens/after/legislature-citizen.webp) | 3 | 3 | Left over: 'Routine business' says it is open for voting to someone who cannot vote. | done |
| Community organizer | [before](screens/before/legislature-organizer.webp) · [after](screens/after/legislature-organizer.webp) | 3 | 3 | Left over: 'Routine business' says it is open for voting to someone who cannot vote. | done |
| Legislator | [before](screens/before/legislature-legislator.webp) · [after](screens/after/legislature-legislator.webp) | 3 | 3 | A Speaker can also chair a committee. | done |
| Legislator, year 4 | [before](screens/before/legislature-year4.webp) · [after](screens/after/legislature-year4.webp) | 2.5 | 3 | A Speaker can also chair a committee. | done |
| U.S. senator | [before](screens/before/legislature-senator.webp) · [after](screens/after/legislature-senator.webp) | 3 | 3 | The Vice President shows initials. | done |
| Governor | [before](screens/before/legislature-governor.webp) · [after](screens/after/legislature-governor.webp) | 3 | 3 | Little to do here for a governor until a bill arrives. | done |
| President | [before](screens/before/legislature-president.webp) · [after](screens/after/legislature-president.webp) | 2.5 | 3 | Left over: 435 seats are very small to click; the Speaker is also listed as a committee chair. | done |
| State Senate | [before](screens/before/chamber-senate.webp) · [after](screens/after/chamber-senate.webp) | 3 | 3 | Some chairs show initials. | done |
| U.S. House | [before](screens/before/chamber-us-house.webp) · [after](screens/after/chamber-us-house.webp) | 2.5 | 3 | Left over: two bills share a title; the header counts 7 bills and the list shows 5. | done |
| Seats colored by likely vote | [before](screens/before/chamber-whip-count.webp) · [after](screens/after/chamber-whip-count.webp) | 2.5 | 3 | The plan starts lower because the count comes first. | done |
| Your own bill open | [before](screens/before/chamber-own-bill.webp) · [after](screens/after/chamber-own-bill.webp) | 2.5 | 3 | Left over: the three columns under the vote bar (committee, "Who could change their mind", "Co-sponsors") are dense small text, and the phrase "has not dealt with you" is repeated on every single person. | done |
| Meeting a member about your bill | [before](screens/before/chamber-meeting.webp) · [after](screens/after/chamber-meeting.webp) | 1.5 | 3 | The meeting comes first on the page: the poster, where they stand, what they said, and your answers as cards that say what each does. Left over: "Cordial" can stand over a line that says he was not pleased. | done |
| Hearing on your bill | none · [after](screens/after/unseen-20.webp) | – | 3.5 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Amendment offer | none · [after](screens/after/unseen-21.webp) | – | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Final vote result | none · [after](screens/after/unseen-22.webp) | – | 3 | Special election dates and deadlines agree. | done |

## Courts

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Citizen | [before](screens/before/courts-citizen.webp) · [after](screens/after/courts-citizen.webp) | 3 | 3 | Moderate and centrist labels disagree. | done |
| Legislator (state courts) | [before](screens/before/courts-legislator.webp) · [after](screens/after/courts-legislator.webp) | 3 | 3 | Two names are centered while the rest are left-aligned | done |
| Federal courts | [before](screens/before/courts-federal.webp) · [after](screens/after/courts-federal.webp) | 3 | 3 | Moderate and centrist labels disagree. | done |
| Governor | [before](screens/before/courts-governor.webp) · [after](screens/after/courts-governor.webp) | 3 | 3 | One name is centered while the rest are left-aligned | done |
| President | [before](screens/before/courts-president.webp) · [after](screens/after/courts-president.webp) | 3 | 3 | Moderate and centrist labels disagree. | done |
| A case in progress | none · [after](screens/after/unseen-23.webp) | – | 3 | Lawsuit card: four distinct answers with judge counts. | done |
| A seat to fill, as governor or president | none · [after](screens/after/unseen-24.webp) | – | 3 | Court seat: three nominees with faces and Senate counts. | done |

## Nation

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Citizen | [before](screens/before/state-citizen.webp) · [after](screens/after/state-citizen.webp) | 2.5 | 3 | The lower trend chart has few points early on. | done |
| Legislator | [before](screens/before/state-legislator.webp) · [after](screens/after/state-legislator.webp) | 2.5 | 3 | The lower trend chart has few points early on. | done |
| Governor | [before](screens/before/state-governor.webp) · [after](screens/after/state-governor.webp) | 2.5 | 3 | The lower trend chart has few points early on. | done |
| President | [before](screens/before/state-president.webp) · [after](screens/after/state-president.webp) | 2 | 3 | The lower trend chart has few points early on. | done |
| Another state chosen | [before](screens/before/nation-other-state.webp) · [after](screens/after/nation-other-state.webp) | 2 | 3 | The lower charts stay on the home state. | done |

## Economy

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Citizen | [before](screens/before/economy-citizen.webp) · [after](screens/after/economy-citizen.webp) | 2 | 3 | National headline, four figures, one chart and the map in the first view. | done |
| Your state | [before](screens/before/economy-legislator.webp) · [after](screens/after/economy-legislator.webp) | 2 | 3 | Opens on the state's own numbers beside the nation's. | done |
| The nation | [before](screens/before/economy-nation.webp) · [after](screens/after/economy-nation.webp) | 2 | 3 | National headline, four figures, one chart and the map in the first view. | done |
| Federal budget | [before](screens/before/economy-federal-budget.webp) · [after](screens/after/economy-federal-budget.webp) | 2 | 3.5 | What Washington takes in, spends and borrows on one scale. | done |
| Governor | [before](screens/before/economy-governor.webp) · [after](screens/after/economy-governor.webp) | 2 | 3 | Opens on the state's own numbers, with a way into the budget. | done |
| President | [before](screens/before/economy-president.webp) · [after](screens/after/economy-president.webp) | 2 | 3 | The nation first, with the federal budget one press away. | done |

## Energy

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Citizen | [before](screens/before/energy-citizen.webp) · [after](screens/after/energy-citizen.webp) | 2.5 | 3 | The grid in one line, one bar and what is being built. | done |
| Your grid | [before](screens/before/energy-legislator.webp) · [after](screens/after/energy-legislator.webp) | 2.5 | 3 | The grid in one line and a clear way to an energy bill. | done |
| The nation | [before](screens/before/energy-nation.webp) · [after](screens/after/energy-nation.webp) | 2.5 | 3 | Map and comparison side by side; colors by rank. | done |
| Policy | [before](screens/before/energy-policy.webp) · [after](screens/after/energy-policy.webp) | 3 | 3.5 | Eight ready bills on cream cards. | done |
| President | [before](screens/before/energy-president.webp) · [after](screens/after/energy-president.webp) | 2 | 3 | The nation first, and what Congress can and cannot do. | done |
| A plant being built | none · [after](screens/after/unseen-29.webp) | – | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |

## Justice

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Citizen | [before](screens/before/justice-citizen.webp) · [after](screens/after/justice-citizen.webp) | 2.5 | 3 | Where it strains, five cards, then the bills. | done |
| Your state | [before](screens/before/justice-legislator.webp) · [after](screens/after/justice-legislator.webp) | 2.5 | 3 | Where it strains, five cards, then the bills. | done |
| Compare states | [before](screens/before/justice-compare.webp) · [after](screens/after/justice-compare.webp) | 3 | 3 | Map, comparison and all fifty states. | done |
| Governor | [before](screens/before/justice-governor.webp) · [after](screens/after/justice-governor.webp) | 2.5 | 3 | Where it strains, five cards, then the bills. | done |
| President | [before](screens/before/justice-president.webp) · [after](screens/after/justice-president.webp) | 2 | 3 | Says what Washington can do, with two ways there. | done |

## Press

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Citizen | [before](screens/before/news-citizen.webp) · [after](screens/after/news-citizen.webp) | 3 | 3 | Left over: blank cream beside the Capitol notebook; the name recognition chart is a flat line near 0. | done |
| President | [before](screens/before/news-president.webp) · [after](screens/after/news-president.webp) | 3 | 3 | Left over: the lead story is a single short sentence with empty space under it beside the map, so the front page feels thin. | done |
| Year 4 | [before](screens/before/news-year4.webp) · [after](screens/after/news-year4.webp) | 2.5 | 3 | Left over: a one-sentence lead leaves a gap beside the photo. | done |
| The Capitol Ledger | [before](screens/before/press-led.webp) · [after](screens/after/press-led.webp) | 3 | 3 | First column of the coverage table can be empty. | done |
| Commonwealth Herald | [before](screens/before/press-her.webp) · [after](screens/after/press-her.webp) | 3 | 3 | The approval line is flat early on. | done |
| The Free Dispatch | [before](screens/before/press-dis.webp) · [after](screens/after/press-dis.webp) | 3 | 3 | The approval line is flat early on. | done |
| Your state's news | [before](screens/before/press-section-ohio.webp) · [after](screens/after/press-section-ohio.webp) | 2.5 | 3 | Few stories early in a career. | done |
| National news | [before](screens/before/press-section-national.webp) · [after](screens/after/press-section-national.webp) | 2 | 3 | Few stories early in a career. | done |
| All stories | [before](screens/before/press-section-all-stories.webp) · [after](screens/after/press-section-all-stories.webp) | 2.5 | 3 | Headline styles differ between wire reports. | done |
| One story open | [before](screens/before/press-story-open.webp) · [after](screens/after/press-story-open.webp) | 2.5 | 3 | Left over: opening the story shows no more text than the front page did — one sentence — so "opening" it gives the reader nothing new except a small facts box further down. | done |
| Search with no result | [before](screens/before/press-search-empty.webp) · [after](screens/after/press-search-empty.webp) | 0 | 3 | Rewritten: the page names the search, says what it read and what to try, and gives one button to undo it. Left over: a strip of unrelated notes under the answer. | done |
| Poll Watch | [before](screens/before/press-pollwatch.webp) · [after](screens/after/press-pollwatch.webp) | 2.5 | 3 | With no opponent the ballot poll says little. | done |
| A paper on the day you lose | none · [after](screens/after/unseen-30.webp) | – | 3.5 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |

## Older layouts

| Screen | Picture | First | Final | Worst problem, or what changed | Status |
|---|---|---|---|---|---|
| Chamber, Original | [before](screens/before/old-legislature-0.webp) · [after](screens/after/old-legislature-0.webp) | 2 | 3 | Older layout: seating chart, votes and leadership in balance. | done |
| Chamber, M1 Division Floor | [before](screens/before/old-legislature-1.webp) · [after](screens/after/old-legislature-1.webp) | 2 | 3 | Older layout: the last vote is one press away. | done |
| Chamber, M2 Order Paper | [before](screens/before/old-legislature-2.webp) · [after](screens/after/old-legislature-2.webp) | 0 | 3 | Ink, headings, tabs and links redrawn; now called the printed daily calendar, with US words (roll call, not division). Left over: in a small window the seating plan starts below the first view. | done |
| Chamber, B Floor Operations | [before](screens/before/old-legislature-4.webp) · [after](screens/after/old-legislature-4.webp) | 2 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Office, Original | [before](screens/before/old-office-0.webp) · [after](screens/after/old-office-0.webp) | 2 | 3 | Older layout: clear head, decisions first. | done |
| Office, day sheet | [before](screens/before/old-office-2.webp) · [after](screens/after/old-office-2.webp) | 1 | 3 | Readable again: one matter open on paper, the others one line each, so the page is half as long, and the first decision is in view at every size. Left over: "In motion" and "Ahead" are thin panels with one line each. | done |
| Office, authority board | [before](screens/before/old-office-3.webp) · [after](screens/after/old-office-3.webp) | 1 | 3 | Readable again: one matter open on paper, the others one line each, plain headings, no empty half page. Left over: in low windows the side column moves under the decisions. | done |
| Elections, Original | [before](screens/before/old-elections-0.webp) · [after](screens/after/old-elections-0.webp) | 2 | 3 | Older layout: half its length; what is free stands open, what money buys is folded. | done |
| Elections, standings sheet | [before](screens/before/old-elections-2.webp) · [after](screens/after/old-elections-2.webp) | 2 | 3 | Older layout: likely opponent named before the primary. | done |
| Elections, terrain desk | [before](screens/before/old-elections-3.webp) · [after](screens/after/old-elections-3.webp) | 2 | 3 | Older layout: the race leads, then what to do. | done |
| Nation, A | [before](screens/before/old-state-nat1.webp) · [after](screens/after/old-state-nat1.webp) | 1.5 | 3 | State labels are small | done |
| Nation, B | [before](screens/before/old-state-nat2.webp) · [after](screens/after/old-state-nat2.webp) | 1.5 | 3 | Middle colors are close to each other | done |
| Economy, A and B | [before](screens/before/old-economy-nat1.webp) · [after](screens/after/old-economy-nat1.webp) | 2 | 3.5 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Energy, A and B | [before](screens/before/old-energy-nat1.webp) · [after](screens/after/old-energy-nat1.webp) | 2.5 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Justice, A and B | [before](screens/before/old-justice-nat1.webp) · [after](screens/after/old-justice-nat1.webp) | 2.5 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| History, A and B | [before](screens/before/old-history-nat1.webp) · [after](screens/after/old-history-nat1.webp) | 2.5 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Menu and bars, Current | [before](screens/before/old-shell-0.webp) · [after](screens/after/old-shell-0.webp) | 2.5 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Menu and bars, Dispatch | [before](screens/before/old-shell-2.webp) · [after](screens/after/old-shell-2.webp) | 1.5 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
| Executive desk (preview) | [before](screens/before/old-executive-desk.webp) · [after](screens/after/old-executive-desk.webp) | 2.5 | 3 | fresh reviewer, 2026-12-29 (docs/screens/reviews/batch2-A/B/C.md) | done |
