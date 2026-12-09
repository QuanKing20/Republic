# Completion tracker

A system is **Complete** only when every criterion in the Definition of Completion is met and the evidence is recorded here. Otherwise it is **In progress** or **Not started**; never mark it complete to look finished.

## Definition of completion
1. Researched foundations (note in `docs/research/`).
2. Essential mechanics present and consistent with the research.
3. Internally consistent (numbers conserved, no contradictory state).
4. Connected to the other systems it affects.
5. Enjoyable, consequential gameplay (judged in a real playtest).
6. Professionally edited text (docs/STYLE.md).
7. Polished, responsive interface.
8. Robust controls under unusual interaction (rapid clicks, back-and-forth edits, odd input).
9. Edge cases tested (tests that can fail).
10. Reliable performance and save/load.
11. Graphical playtest done, screenshots reviewed.

## Systems
Priority order: core political career first. "Evidence" names the test or playtest that shows the item.

| System | Status | Done (with evidence) | Open acceptance items |
| --- | --- | --- | --- |
| Roll calls and legislative voting | **Complete for the core career** | Four-code model; federal quorum, Yeas > Nays, 60-vote cloture, override with quorum, VP tie-break only on a tie with a quorum; per-state override and passage thresholds (`OVR`, `PASSP`); Present/Not Voting never read as Nay in deals, caucuses, groups or memories; player record kept (800) and legislator records (120) with lifetime totals (`tests/m15.test.js`, 20 tests) | Basis (elected vs. present) for the two-thirds states and the passage rule of every state are still "to verify" in `docs/research/legislative-procedure.md`; revenue-bill supermajorities not modeled |
| Character creation | In progress, much improved | Names by presentation; presets; 16 hairstyles; per-face gradient ids (aging and colors were wrong before); stronger aging; tighter portrait crop; 120-step stress test and save/age test (`tests/m15.test.js`); wizard playtest (`tools/qa-wizard-m15.js`) | Clothing variety is still six styles; expression has three; no per-feature undo; judge portraits again after real-player feedback |
| Your record (History tab) | **New, complete for the core career** | Votes, attendance, party unity, laws with measured results six quarters on, allies and rivals, career timeline; escaped names (`tests/m15.test.js`) | Voting record cannot yet be filtered or searched |
| Bill procedure and committees | In progress | Procedure exists; duplicate filing refused; bills named by what they do ("Sales Tax Increase Act"); committee tie wording | Readings, motions and calendars are not modeled; compare with each chamber's rules (`docs/research/`) |
| Core legislative career (Office, Chamber, People) | In progress | One natural 16-quarter safe-seat career played through the real UI with no page errors (`tools/playtest-m15.js safe`, log in `qa/screenshots/m15/career/`); save/load round trip identical | Opposition agendas and negotiations are deepest where they were already; district responsibilities are letters, town halls and casework only; the inbox can hold 10+ open items in a busy year |
| Editorial pass | In progress | American spelling, Yea/Nay wording, apostrophes, plurals, state names instead of abbreviations, "undefined" text bug, mid-word title cuts; rendered-text lint in the playtest | Not every string in the game has been read; lint catches only mechanical errors |
| Candidacy and running for office | **In progress, core redesigned (M16)** | Dropdown replaced by office pathway cards; powers, legal eligibility (Constitution/statute) kept apart from political viability; election, filing and primary dates; constituency, incumbent, likely rivals; party-leader sounding (1 slot, from real relationships); deliberate declaration with consequences; achievement locks removed (law bars, inexperience only lowers viability via the Experience term). Evidence: `tests/m16c.test.js`, `qa/screenshots/m16/` | State-by-state filing rules and resign-to-run laws are simplified (to verify); no party convention or ballot-access petitions; endorsements/fundraising planning before declaring is limited to fundraising and party sounding |
| Story decisions (Office desk, Stories tab) | **Complete for current stories (M16)** | One source of truth `sxStatus`; buttons say Review decision, Read briefing, View investigation, Awaiting response or View outcome; stale `pend` heals. Evidence: `tests/m16.test.js` | Other-state stories show briefings only |
| Campaigns and elections | In progress | Played through in the four-year career (win and loss runs) | Text audit; balance of one-slot campaigning |
| Executive government, courts, economy, justice, energy, stories and almanac | Not touched this milestone | See earlier milestones | Research notes for baselines; text audit; playtest |

M16 additional fixes: header no longer labels independents as Democrat or Republican; Energy tab shows the inherited grid before the first quarter (computed on a copy, game state untouched); voting record has search and filters (title, Yea/Nay/Present/Not Voting, against party, own bills, became law). Interaction audit (found and fixed: the 30-year stress test broke committee chairs; Energy map crashed before the first quarter; two narrow-screen overflows): `tools/audit-m16.js` (all tabs, three sizes, repeated clicks), results in `qa/screenshots/m16/audit/audit.txt`.

Status changes are recorded in DEVELOPMENT.md with the date.

## M17 additions
| System | Status | Done (with evidence) | Open acceptance items |
| --- | --- | --- | --- |
| House and Senate floor procedure | In progress | Suspension of the rules (two thirds, 40 minutes, no amendments) versus special rule (majority); a failed suspension returns under a rule; readings language in state chambers; research in `docs/research/legislative-procedure.md`; `tests/m16c.test.js` | Rules Committee special rules are not separate recorded votes; Senate unanimous-consent passage and holds; state-by-state reading rules still search-level |
| Immigration | In progress, now a real federal lever | `PROV.immig` changes net migration in all states; bill desk, state rejection, votes through beliefs, repeal; `tests/m17.test.js`; `docs/research/foreign-defense-immigration.md` | One national lever: no enforcement, asylum or unauthorized immigration; no per-state allocation |
| Defense and foreign affairs | In progress, first real model | `PROV.defense`; readiness, allied confidence, world tension; crisis stories with presidential decisions that act on debt, supply shock and opinion; never consumes random streams; `tests/m17.test.js` | No named countries or wars, war powers votes, treaties or foreign aid; crisis story not yet played graphically as President |
| Healthcare and education | Not yet extended | State spending, Medicaid and school programs exist from earlier milestones | Federal health insurance design; outcomes beyond spending |

## UI completion pass (2026-12)
| System | Status | Done (with evidence) | Open acceptance items |
| --- | --- | --- | --- |
| Readability and contrast | In progress, much improved | Palette raised, paper inks, table heads; `tools/contrast.js` remaining items are false positives (see `docs/UI-AUDIT.md`) | Re-run after every new screen |
| Tooltips and help marks | **Complete for current screens** | One floating tooltip, viewport-clamped, keyboard accessible | Check new screens as they are added |
| Navigation and screen banners | **Complete for current screens** | Grouped rail, labeled chips, banner art on every main screen (`qa/screenshots/ui/after2/`) | None known |
| How to Play guide / encyclopedia | **Complete for current systems** | `src/help.js` + `src/encyc.js`: 13 categories, ~60 topics, 11 worked examples, 30-term glossary, search, contextual open; `tests/ui18.test.js`, `tests/encyc.test.js` (numbers in the text are checked against the code) | Add topics when systems are added |
| Poll Watch | **Complete for current systems** | `src/polling.js` opinion model (name recognition, favorability, job approval, ballot support kept apart); published polls with pollster, sample, margin of error, house effect, average, race rating, trends; `docs/research/polling.md`; `tests/grassroots.test.js` | Crosstabs by constituency if districts get demographic detail |
| Crew and delegation (citizen/out of office) | **Complete for the citizen path; extend to office staff later** | `src/crew.js`: named leaders run programs without slots; decisions on burn-out, feuds, ambition, poaching; persistent rival organizer who can file in the primary. Tests `tests/crew.test.js`, balance `tools/crewsim.js`. Open: graphical playtest review and leader portraits from the new art. |
| Start from scratch (citizen, organizer) | **Complete for the first term** | `src/grassroots.js`: local fights with persistent people, county party chair, opposition research, petition signatures (ballot access), candidate forum, endorsement interviews, sworn-in transition (seat, committee, budget, debts); winnable but hard (seed 8 wins 2030, seed 5 wins 2032, seeds 3 and 11 lose); varied encounter text; `tools/qa-career.js` (graphical playthrough), `tests/grassroots.test.js` | Later terms use the ordinary office game; more local-fight templates |
| Portraits | In progress, rebuilt | `src/paint.js` replaces flat vector faces with a soft-lit painter (modelled skin, lidded eyes with limbal ring and catchlights, strand brows and hair under masks, aging creases, out-of-focus backdrops, lite mode below 84 px); old renderer kept as `lkSvgFlat`; `tests/paint.test.js`, `tools/qa-paint.js`, `tools/faces-big.js` | Head and jaw shapes are still few; expressions; per-person scars, freckles, hats |

## Quality audit pass (2026-12, reviewer report after a four-year graphical career)
| System | Status | Done (with evidence) | Open acceptance items |
| --- | --- | --- | --- |
| Bill drafting | **Complete for the core career** | `src/drafting.js`: separate Bill Title field kept through filing, committee, enactment and the lawbook; analysis belongs to an exact title/text/chamber signature and goes out of date on any edit; analysis consumes no bill id and changes nothing; rejected provisions need correction or an explicit "Accept the revised bill"; federal bills are costed nationally (`natView`); saved drafts; comparison with the previous analysis; deliberate final check; citizens get a practice desk with no filing control (`tests/drafting.test.js`, `tools/qa-draft.js`) | More comparison views (amendment diffs); template library by issue |
| Handbook | **Complete for current systems** | Every category and section closed by default; contextual help (H key, top-bar Guide) opens that screen's sections; choosing a search result opens the matching sections; screen-by-screen topics rewritten with what you see, what to do and what to check; new topics "How time passes", "Walkthrough: passing your first law", "Troubleshooting" (`tests/ui18.test.js`) | Keep each topic in step with its system; more worked examples |
| Poll Watch and race identification | **Complete for current systems** | A sitting member is never their own opponent; polls are stored per race (office, year, constituency, phase) and are never averaged across races; independents and multi-candidate fields (`pwBallot().field`); primary polls apply only to the primary electorate; earlier-race polls are kept in a closed list (`tests/grassroots.test.js`) | Crosstabs; historical comparison with past results of the seat |
| State terms and election calendars | **In progress** | `src/calendar.js`, `docs/research/state-calendars.md`: lower-house and senate terms, staggering, governor term and year per state; Alabama has no 2028 legislative election; new games use `G.cal`, saves from before keep the old calendar (`tests/calendar.test.js`) | Odd-year states (KY, LA, MS, NJ, VA) are held on the even-year cycle; unverified table cells (see the research note); minimum ages by state; other states' own calendars |
| Ballot access | **In progress** | Signatures and fees differ by state (TX, NH, IL, WA read from sources); candidate signatures kept apart from community-petition names | Verify the other 45 states' figures; district-size scaling |
| Menu and opening art | **Complete for the title screen** | Capitol with colonnade, ribbed dome, lit windows, reflecting pool and lamps replaces the block silhouette and circular trees; the title menu no longer offers "Exit to main menu" (now "Save and quit") (`tools/qa-menu.js`) | Section banners audit at every width |
| Office agenda | **New** | Each platform promise shows where the member's own legislation stands and what to do next (`agendaH`) | Opposition and negotiation moments tied to the agenda |
| Portraits | In progress | Lasting per-person skull and jaw proportions, calmer backdrops, softer lips | Semi-realistic anatomy beyond the painted-vector style; expressions |
| Portraits: offline 3D pipeline | **Tried and rejected for shipping** (2026-12-04) | `tools/portraits/` (MakeHuman CC0 + Blender Cycles) renders credible 3D heads, but the 66-character contact sheet shows one shared face, wig-like hair, floating beards, mask-like geometry on some women and plain clothing; see `docs/research/portrait-pipeline.md` and `portrait-contact-sheet-66.jpg`. The game keeps the painted SVG portraits. Needs: per-feature face variation, real hair assets, photographic CC0 textures, more clothing, a new review. |
| Portraits: AI-painted library | **In progress: code integrated, library being generated** (2026-12-04) | `src/pface.js`: tag matching, three age bands with identity-preserving ageing, distinct faces for prominent people (`G.pf`), player's choice saved in `app.pid`, creator face picker, settings toggle, drawn-portrait fallback, offline packaging (`tools/package.js`); `tests/pface.test.js` (8). Generation method fixed after three failed rounds: layout sketch guarantees identical framing and navy backdrop, painted by SD 1.5 + LCM-LoRA, ageing by image-to-image from each base, `finish2.py` unifies the backdrop. A 10-portrait trial library ran through the real creator, People, and Chamber screens in a browser with no errors. Licences and network access: `docs/research/portrait-ai.md`. | Final library (about 70 identities x 3 ages) curated by eye and shipped in `assets/portraits/`; dossier, election night and aging screenshots at small and large sizes; owner to read the OpenRAIL-M use restrictions |

## Audit 4 pass (2026-12)
| Item | State |
|---|---|
| Pasted Title line, expiring analyses, drafting isolated per career | Done, regression tests in `tests/drafting.test.js` |
| Executive-order revocation and other executive actions check the office held | Done (`exCan`), `tests/audit4.test.js` |
| Filing fee deducted by state and office; first-time and established candidates distinguished | Done; placeholder fees for unverified states are flagged in the interface |
| Decision not to seek re-election persists until the election it names | Done (`G.me.nr`) |
| Odd-year state elections (KY, LA, MS, NJ, VA) | Done; Louisiana's primary system and Kentucky's legislature schedule are documented simplifications |
| Calendar and ballot-access verification | Partly done: see `docs/research/state-calendars.md` "Open work" |
| Portrait realism | Improved (nose, lips); still a painted vector style |

## NPC decision architecture (2026-12-04)
| Item | State |
|---|---|
| Utility-based ambition (explainable terms), stepping-stone ladder, persistent goals and comeback goals, utility-driven retirement | Done: `src/mind.js`, `tests/mind.test.js`, `docs/research/npc-decision.md` |
| Rivalry from shared ambition (feuds), goal-driven favor trading (`mdRival`, `mdTie`) | Done (slice 2) |
| Strategic challengers answer incumbent weakness, the economy and the player's approval (`mdVuln`, `mdChallenger`) | Done (slice 3) |
| Interest groups react to the player's laws at passage and by results six quarters later (`grpLaw`, `grpJudge`) | Done; tests/lawreact.test.js |
| Vacancies filled by appointment or promotion (`mdSucceed`), governor agendas shaped by their prospects (`alMood`) | Done (slice 4); tests/mind.test.js |
| Crisis reactions, cross-caucus coalitions among NPC legislators, the player governor's own Senate appointment decision | Open |
| Law-consequence ledger: each enacted law is tracked at 2, 6 and 12 quarters for jobs, poverty, housing, the treasury (against other states), industries, groups and the voters' verdict (`lawLedger`, `lgRows`, History tab) | Done; tests/lawreact.test.js. Open: ledger for laws NPCs enact, effects on households by income cohort |
| Governors' term limits: IN/OR/KY sit out one term, MT/WY two, per constitution/statute (`GVGAP`, `m.gz`) | Done; tests/govlimits.test.js. Per-state constitutional text still *to verify* for the other 30 states |

## Political intelligence sprint (2026-12-06, branch `freebuff/political-intelligence`)
| Item | State |
|---|---|
| Committee gate before filing: committee, chair, whether the chair would schedule a hearing today, members leaning Yea vs the number needed (`dfGate`/`dfGateH`) | Done; read-only, tests in `tests/political-intelligence.test.js` |
| Calendar gate no longer treats a pressed bill as abandoned because momentum decayed; a press is now a two-quarter window (`b.pq`), not permanent immunity | Done; `tests/office.test.js` idle-bill invariant kept; window boundary tested |
| The other chamber: a bill that passes gets a named carrier there, chosen by the player, whose committee standing can convert a hostile chair into a hearing | Done (`carryPick`, `carryVouch`, `carryAct`); tests |
| The executive's price for a signature: a real amendment in exchange for a binding promise, voided by a later rewrite, with no conditional signature | Done (`signAsk`/`signAct`/`execStep`); test |
| A new game without an ideology value no longer produces `NaN` ideology (silent election corruption) | Done; regression test |
| Automated-player intelligence layer for QA (`tools/qa/lab/intel.js`) + career/NPC audit tools + browser career driver | Done; 15 laws / 23 filed vs 1 / 42 for the old script over 40 quarters, 3 seeds |
| Browser playtest of a natural career and a labelled controlled federal career | Done: 2 state laws and 3 wins (24 quarters, 0 errors); 2 federal laws (20 quarters, 0 errors); screenshots in `qa/screenshots/intel/` |
| Citizen-to-office path in the browser | Done: seed 12 lost 2028 and 2030, elected county party chair, won the seat 2032 and re-elected 2034 through the interface, 0 errors. Seed 8 runs cleanly but loses every race (open: the challenger's fixed party term) |
| NPC-to-NPC favors are collected, and broken ones cost the debtor | Done: 381 debts, 64 collected (17%), 5 broken, 6 feuds over 3 seeds/48q (`tools/qa/lab/favor-audit.js`) |
| NPC output in the U.S. House | Open: 2–6 laws per 12 years of 58–77 bills; both chambers plus a President, and NPC sponsors do not adapt to that path |
| Research note | `docs/research/political-intelligence.md` |

## Congressional productivity (2026-12-06, branch `freebuff/political-intelligence`)
| Item | State |
|---|---|
| NPC legislative agenda: 13 standing bills plus a 13-bill reservoir scored on real conditions, used only when the standing agenda is exhausted so no other seeded outcome shifts (`src/politics.js` `STANDING`, `genBill`) | Done; 4 tests in `tests/political-intelligence.test.js`. Open: templates for healthcare and education beyond spending levels |
| Jurisdiction enforced in bill generation (`hard` set plus `"F"`/`"S"` tags), so Congress never files police, prison or sentencing provisions and a state chamber never files immigration, defense or tariff bills | Done; tests. Open: energy provisions are still state-only by omission rather than by tag |
| Majority leader's calendar referral after two committee refusals when a chamber majority supports the majority party's bill (`stepCommittee` `lref`) | Done; two tests (fires, and refuses a minority bill). Open: no NPC discharge petition; the House route is stylised |
| Federal legislative throughput | Improved: U.S. House 3.5 laws per 10-year career → 10.3 per 12-year career; the Senate is still the bottleneck under divided government (`tools/qa/lab/congress-funnel.js`) |
| Cross-chamber floor manager for NPC bills (`carryPick` now covers any bill, not only the player's) | Done; test |
| The floor manager whips the second chamber (`carryWhip`): two undecided colleagues a quarter, debtors first, commitments in `b.cmt`, collected favors settled at the roll call | Done; test. Measured 101 → 105 NPC laws per three 12-year careers, U.S. House 24 → 32 |
| Obstruction has a cost: a majority-party chair that holds up a bill most of the chamber supports carries a public record (`m.bot`) that lowers its leadership and committee standing at the next election (`leadSc`, `organize`) | Done; tests. Open: no separate caucus vote on chairs; the penalty is folded into the existing selection scores |

## Workspace presentation, production graphics pass (2026-12-09, branch `freebuff/u1-u2-152`, commit `963c6018`)
| Item | State |
|---|---|
| Nation, Economy, Energy reports rebuilt; Executive, Press, Courts, Justice refined | Done: keys above the fold with the map beside the trend they set, year panel leads with the change, one rationale per pipeline group, one lean per bench, banners name their scope. Evidence: `tests/workspace-executive-press.test.js` (16 tests), `node tools/qa/screen-shots.js --tag=u4-pass2b` (21 captures, 0 defects, 0 page errors). Open: the owner has not seen the seven screens; the second pass is our judgement, not a verified verdict |
| Obscured-control rule | Done: shared predicate with scrollable-ancestor awareness and whole-bar overlap, `--selftest` with four fixtures (one must be found). 45 captures, 0 defects. The earlier Executive/People/Draft findings were the stale rule, not trapped controls |
| Art Director studio reconciled from `freebuff/art-director-reconciled` | Done: studio, catalog, capture, candidates, preference, criteria, owner feedback; 31 tests pass here. Open: verdicts are the owner's to give; the preference head is untrained on this catalogue |
| Owner review session for the seven workspaces | Done and verified end to end: 42 comparisons, one directory per screen, 0 identical pairs, 0 repeated pairs, 0 external network requests, 42 decisions exported and 42 imported as verified owner pairs; `scripts/windows/art-director.cmd` runs session/open/import/review under the machine's Restricted policy. Open: the owner has not answered yet, so nothing is certified |
| Whole-catalog artwork examination | Done: deterministic descriptors over 532 assets (`catalog.js`), DINOv2-small and DINOv3-s16 embeddings over 532/532 each (`catalog-neural.py --model=`), 0 duplicates in either, 8 and 6 outliers (4 shared by both encoders). Advisory only. Open: four portrait outliers share a pale studio backdrop and may need repainting approval from the owner |

| Executive design gallery | Done as a gallery, awaiting the owner: nine working directions (front page, cabinet table, building, ledger, calendar, desk plus the earlier triage board, briefing book and console), rendered from one state at 1440 and 1920, 66.7-73.4% different from the shipped screen and at least 28.7% from each other, WCAG AA with named controls, each moving the real budget through the game's own handler. Gallery page verified end to end (shortlist, full-size inspection, resolution switch, component notes, finalists only among the shortlist, hash-bound export and import). Immutable versions; previous pack preserved as v1. Open: no integrated winner, and the owner's shortlist decides. |
| Production Executive interface synthesised from the shortlist (front page + cabinet table + desk) | Done in `src/govui.js` on the shared kit `src/institution.js`: masthead over the painted office, five engraved instruments, decisions as a ruled ledger, cabinet portrait wall with rings and standing business, budget and orders as documents. No shortlisted design was declared a winner; components were carried in. Evidence: `tests/m7.test.js` 29/29, `deskdeal`, `desktop-design`, screen captures at 1440/1920 (`QA/screenshots/screens/exec1/`). Open: owner's verdict |
| Shared Republic visual language across Executive, Nation, Economy, Energy and Press | Done: one kit (`rpMastH/rpStatsH/rpFigureH/rpRingH/rpBarH/rpLedgerRowH`), banners suppressed where a masthead owns the page, numbered figure plates with sources, Press edition above the wire, Energy capacity-mix bar. Preview tool `tools/qa/visual/workspaces.js` → `qa-report/visual-preview/` (10 captures, 0 errors, 0 external requests, no overflow). Open: Courts/Justice previews are Freebuff 2's |
| Gallery verification fairness (#63 defects) | Done, narrowly, in existing tools: one validated snapshot restored before every capture at every width; per-screen action contract (`selector/reset/read`) with the Executive step measured from zero; action check after the last capture; accessibility per width and rejection per width; studio export verifies every width hash. Evidence: gallery v8, 9 directions, 21 renders, 0 rejects, min pairwise 28.74 %, contract reports `changed: true` for all nine; verify-gallery hash-bound, 0 errors. Tests: `tests/art-director-gallery.test.js` 10/10 |
| Cross-workspace review, second pass (2026-12-09, `freebuff/u1-u2-152`) | Done to the review's list: per-tile sparkline defect fixed and tested against the recorded series; measure keys set map and trend together with an explicit line when the atlas shows a measure the trend does not carry; Executive compact letterhead, signature desk first with real Sign/Veto, cabinet in the first viewport; atlas and legend on one plate; Economy opens on trend + briefing with yearly deltas; Energy labels capacity versus dispatch and groups the pipeline; Press down to one masthead. Evidence: `npm test` 1349/1349, `audit-m16` clean, 17 captures (5 screens × 2 widths + full-scroll + 2 alternates) at `QA/screenshots/visual-preview/` with revision, state digest and per-image hashes; `preview.json` 0 errors, 0 external, no missing art. Open: independent recheck; no owner verdict requested yet |
