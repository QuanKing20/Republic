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

## Visual review tracks (isolated comparison previews)

| Track | Status | Done (with evidence) | Open acceptance items |
| --- | --- | --- | --- |
| Chamber integration foundation V5 (CHAMBER 03) | **Internal review package; not production-complete** | Isolated `freebuff/chamber-integration-foundation-1215` from V4 #286: #284 security closure + #285 carry fix integrated, save-integrity evidence refreshed, shared foundation scoped without altering Opening C (reference lock), released Chamber 01 (#287) Office A/B and Chamber 02 (#289) Elections D/E / Press C/D / Poll C/D transferred through adapters, proto `!important` conflict fixed. Browser 4 sizes/120 captures/50 axe 0 violations; contrast 52 screens 0 failures; 34 focused tests pass; extracted ZIP `dist/Republic-Chamber-Foundation-1215.zip` (31,500,938 bytes, SHA-256 `09393b0c…`) verified 735 hashes/118 images (`docs/chamber-1215/README.md`, `DEVELOPMENT.md`) | Hosted CI not awaited; independent review and explicit owner A/B, D/E, C/D choices outstanding; #288 People/Courts not in scope; no production merge or security clearance |
| Chamber consolidated V6 (CHAMBER 07) | **Internal review package; not production-complete** | Isolated `freebuff/chamber-v6-1216` from V5 `db53b58f`: #288 People/Courts, CH05 `b488f1a9` Stories/Laws/Drafting, #291 Legislature/Executive refinement integrated in one 13-field preview (`republic.compare10`), unified `--ch-*` tokens, Opening C lock, Night, prior choices and `compare05`–`compare09` imports preserved; V5 ZIP unchanged. Browser 4 desktop sizes/144 captures/62 axe scans 0 violations/0 errors; contrast 76 screens 0 failures (min 5.56:1); focused tests 54 pass. | Owner visual review and choices; hosted CI not awaited; #293/#294 and FB2 career correction not imported; observed content notes (31 unique faces/36 cards, repeated Stories B outlet summaries, Courts A bench below fold). Verified V6 ZIP `dist/Republic-Chamber-V6-1216.zip` 35,054,547 bytes SHA-256 `726c993b3e82187da0e0c7522a1a104a77a92eec35647bb21ee0c3deebfa74e2` (manifest revision `78ce3221e`); extracted verify passed 763 hashes/142 images. Evidence `docs/chamber-v6/`. |
| Chamber consolidated V7 (CHAMBER 15) | **Internal review package; not production-complete** | Isolated `freebuff/chamber-v7-1216` from V6 `a7886c03`: #294/#297 shared interface shell A/B (Ledger, Dispatch) with Settings sync and legacy proto shells preserved, #293 career tab-switch scroll reset, #296 evidence closure integrated in one 13-field preview (`republic.compare11`) with Opening C lock, prior choices and compare05–compare10 imports preserved; V6/V5 tooling and ZIPs unchanged. Review fixes: Executive Foundation `.xg` hierarchy, #297 People/Office overlap, Dispatch focus overlay/rail-pin accessible name, Designs dialog auto-zoom cap. Browser 4 desktop runs/150 images/65 axe scans 0 violations/0 errors; contrast 76 screens 0 failures (min 5.56:1); focused tests 50 pass, desktop-design 9, shell browser 27, six career scenarios accepted; shell matrix/capture/perf clean (`docs/chamber-v7/`). Verified V7 ZIP `dist/Republic-Chamber-V7-1216.zip` 36,438,747 bytes SHA-256 `d305422001d81d1b487deb33238fe8b411adc9c209200272d04c15aa09afb24e` manifest revision `05e6089ce4b47c0442fee91643a3963030562df1`; extracted verify 769 hashes, 154 images, 13 fields, Opening C lock, V6 preserved, shell/Executive hierarchy/People/Courts/Stories/Laws/Drafting + refinement interactions OK. | Owner visual review and choices; hosted CI not awaited; #297 no release marker; #295/#299 not imported; known Node 22 career-holdout failure; shell contrast tool not run; 400% browser zoom not run (shared reflow test intact); no production merge or security clearance |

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

## Desktop distribution closure (2026-12-13, `freebuff/desktop-integration-candidate`)
| Item | State |
|---|---|
| Frozen #223 + measurement-only #225 on one candidate; application tree unchanged, `SAVE_VER` 11 | Done; evidence `docs/desktop-integration-225/` |
| Full regression, six mandatory careers, 252/252 desktop acceptance, keyboard/dialog accessibility, interface design, interaction audit, long-career and 120-quarter profile | Done; 1480/1480 tests, `accepted:true` (CA 4/4/4, OH 1/1/1), 0 high/medium GUI findings |
| Spoiler-free Windows ZIP and checksum | Done; 588 files, 14,603,972 bytes, `sha256 7c35d3d681ab…`, package acceptance 10/10 including offline Edge/Chromium restart |
| Open polish | Closed on the successor below: all eight low notes fixed, and the profile now measures packed storage. The original #227 archive remains as recorded |

## Desktop successor: #228 obligations and Courts corrections (2026-12-13, `freebuff/desktop-successor-228`)
| Item | State |
|---|---|
| Co-sponsorship obligations from #228 (`G.ob`; `world.js`, `office.js`, `alliance.js`, optional saved field) | Accepted after independent six-career, slice and productivity replay; `SAVE_VER` 11; tests `cosponsor-obligations.test.js` |
| Courts failures reproduced and classified | Three, not two: trial-ruling assertion (wrong assumption), final-quarter retirements, rejected nominee. All test assumptions corrected without weakening the checks |
| Real NPC nomination stranding defect | Fixed: after two chamber rejections the third nominee is a consensus pick from the confirming majority and is chosen by confirmation outlook; first two attempts unchanged; stranded seats fill inside six quarters |
| Eight low GUI findings | Done; 11 px labels and a 32 px age slider; GUI sweep 0 findings |
| Retained-history growth and storage | Investigated: packed growth 424 Ki/100 q (limit 1,200), peak 1.45 M code units, exact restores; profile warns on packed bytes, not reconstructed JSON; history not pruned |
| Durable session checkpoints | `tools/checkpoint.js` + `docs/CHECKPOINT.json`/`CHECKPOINT.md`; records branch/HEAD/dirty state, commits, optional push; read-only `--recover`; tests |
| Gates | Full suite 1487/1487; six careers `accepted:true` (CA 4/4/4, OH 1/1/1); career progression and orphan 15/15; GUI 0; advisor 18/18; 120-quarter profile no limit broken |

## Desktop gameplay quality and career depth audit (2026-12-13, `freebuff/desktop-successor-228`)
| Item | State |
|---|---|
| Lost primary shown as a live candidacy | **Fixed.** The Elections filed card, office card, detail pane and office grid now say the player is not on the November ballot, name the nominee, and offer no withdrawal, no ballot access and no sit-out decision. Evidence `tests/election-lost-primary.test.js` (7 tests) and `docs/desktop-gameplay-audit/` |
| Payroll charged for staff who could not be released | **Fixed.** Releasing staff no longer needs a live race; hiring still does and says so. Same test file |
| Poll instrument read another candidate's race as the player's | **Fixed in `tools/career-bench.js`** (`mine`, `res`, `held`, `cash` per race/snapshot). The 18 apparent sure-thing losses were all primary losses |
| Federal QA play filed 0 of 16 drafts | **Fixed in `tools/qa/play/strategies.js`** (a "Federal." prefix is not a provision). The game's rejection was correct; the audit had no federal filer. Guarded by a holdout test |
| Independent holdout | **Added** `tests/career-holdout.test.js`: five held-back careers (seeds 301–305), one-office invariant with a live negative control, non-negative funds, election records complete, replay determinism |
| Career matrix | 30 natural careers × 120 quarters, 0 crashes, 0 exceptions; offices and ladder blockers measured; inbox peaks at 8 open and 0 stale; 160-quarter profile no limit broken (autosave is 80% of the wait and grows) |
| Six-career contract | Unchanged; `accepted:true` (CA 4/4/4, OH 1/1/1) |
| Open | More states in the holdout; polls are measured, not tuned |

## Independent #230 review and desktop integration (2026-12-13, `freebuff/desktop-integration-230`)
| Item | State |
|---|---|
| #230 corrections accepted on #229's `cdfa8183` | Nebraska's 49-member confirmations, tied-chamber leadership, obligation-save guards, co-sponsor cap, sponsor wording, accessible names, exact manual-save restore, exact hiring charges, package-name and line-ending checks. Ten independent tests in `tests/desktop-audit-integration.test.js` |
| Review branch's hosted shard-3 failure | **Fixed.** The branch changed `src/sim.js` without regenerating the hash-pinned `QA/screenshots/save-integrity/gov.json`; evidence regenerated, `rejects: []`, `maxDiff: 0` |
| Nebraska state budget | **Fixed.** `bTally()` voted in the empty `SS` chamber, so no Nebraska budget could pass; it now uses `chs()` (one chamber in Nebraska, both elsewhere and federally) |
| 200-quarter endurance | **Added** `tests/career-endurance-200.test.js` with bounded bills/archive/news/people/save size and a byte-identical reload; measurement in `docs/desktop-audit-230/` |
| Performance investigation | No late-game slowdown (tick p50 37.3 → 17.7 ms across 200 quarters); `procTick` 31.5% and election quarters 80–90 ms p95 are the measured costs; save grows with the people pool (~5.9 MB text, ~1.45 MB packed) and is bounded by the endurance gate |
| Gates | Full suite 1526/1526; six careers `accepted:true` (CA 4/4/4, OH 1/1/1); desktop 64/64; audit-m16 0 defects/0 overflow; package PASS 6/6, `sha256 7d4ee6f4bb2a…` |
| Open | Owner visual review of the ZIP; merge authorization; no #231 gameplay change was integrated |

## Player experience and gameplay immersion (2026-12-13, `freebuff/player-experience-232`)
| Item | State |
|---|---|
| Empirical player-text audit | **Added** `tools/qa/experience-audit.js`: 8 careers, 336 quarters, decisions/news/asks/bill outcomes/election nights measured for repetition, missing context and unanswered items |
| Feedback, context and repetition defects | **Fixed** ten confirmed defects (whip standing, named hearing objector, markup next step, lost-bill cost, milestone headline, letter variants, debate effect, rejected-nominee block and repeated refusal, empty Elections card, premature "not running" wording). `tests/experience.test.js` (9 tests) |
| Measured result | Generic one-word resolutions 43 → 0; no decision lacks a "why"; no ask lacks a stake; no dead bill lacks a reason; 0 errors over 336 quarters |
| Graphical playtests | Ohio office path 16 quarters (310 actions, 0 failures, 1 law, reached U.S. House) and citizen path 24 quarters (398 actions, 0 failures, lost 2028, county chair, seat 2030–2032); screenshots `qa/screenshots/intel/` |
| Seed-stream discipline | A shorter confirmation retry broke four seed-sensitive tests and was reverted; presentation changed instead. No `rnd()` consumption added by any fix |
| Open | Press-feed NPC headline repetition, interest-group paragraph, unanswered-decision pass, owner visual review |

## Desktop experience integration and immersion (2026-12-13, `freebuff/desktop-experience-233`)
| Item | State |
|---|---|
| #231 independent evaluation | **Done.** Credibility guard rail adopted (passes every gate). Legislative-record election term **not adopted**: 19.2% of quarters with falling real output against a 19% limit, while the six-career interface gate still accepted it. Kept behind the unsaved `ELX` switch (default 0 = shipped rules); tests for both states; evidence `docs/desktop-experience-233/` |
| Unanswered decisions | **Fixed as feedback.** 63 expiries over 336 quarters classified: 42 by design (story asks and files), 21 missable choices. Every kind now states its true default, the misleading "Passed without action" is gone where the chamber acted, and decisions appear in the digest; 0 expiries with no stated outcome |
| News and group repetition | **Improved.** Deterministic rotation for court, law, budget, ethics and White House-attack headlines; governor statements at most once per eight quarters; three interest-group accounts that name the bill |
| Promises and recorded votes | **Tested and corrected.** 5 roll-call tests (kept/broken/open/unresolved, both directions, Present, unrecorded decision, archive cross-talk); precedence bug in `pledgesDue` fixed; History → *Your word* shows status, dates and reason |
| Gates on `76ea7f05` | Full suite **1,554/1,554**; six careers `accepted:true` (CA 4/4/4, OH 1/1/1) at that revision; `audit-m16` 0/0/0; experience audit 0 errors |
| Open | Owner review of `ELX 1`; human play of story expiries; newsroom pass on similar-grammar headlines |

## Desktop consolidation and playtest readiness (2026-12-13, `freebuff/desktop-consolidation-234`)
| Item | State |
|---|---|
| #234 save recovery and accessibility | **Integrated and tested.** Metadata-only quota failure keeps the committed save and drops the stale label; quota import stays pending with an alert; dialogs inert the page and keep focus; election-night landmarks are presentational and the winner is labelled; slot labels use the loaded game's office. The other lane's regenerated artwork captures were not taken |
| #235 single-writer ownership | **Evaluated and piloted.** Tooling, docs, checkpoint changes and 12 ownership tests are in the tree. The guard correctly refused this workspace because it is a shallow clone ("Ownership requires full branch history"); claim → verify → checkpoint → release ran in its disposable full-history fixtures, 12/12. `git fetch --unshallow` is the prerequisite. Cooperative only; no force-push, no permission change |
| Story expiries a player can read | **Fixed, including display.** Every expired ask names its story and the world's own default result; a file closed by events names its outcome; the acted-then-expired case says so. The Office **Recently** panel now shows the latest closed decisions with their real outcome (the old text was stored but never rendered). Four regression tests; panel read graphically at 1440px |
| Repetitive news grammar | **Improved.** The 25× `<state>: <bill title>` repeat is now four forms by lawbook id (0 remaining); plant milestones rotate three forms. Annual reviews and distinct retirements remain by design |
| Preserved work | Promises judged by roll calls, per-kind decision outcomes, digest, group voices, headline rotation and History → *Your word* are unchanged and pass |
| Gates at `c4b821938` | Full suite **1,566/1,566**; six careers `accepted:true` (CA 4/4/4, OH 1/1/1); desktop **128/128**; `audit-m16` 0/0/0; 200-quarter endurance pass; package **PASS 8/8** (`sha256 c2eb0382…`); recovery old→new package pass; experience audit 0 errors |
| Playable build | 588 files, 14,613,890 bytes; `Play Republic.cmd` at the root builds and opens it; no tests, tools, QA material or developer notes inside |
| Open | Owner review of `ELX` and the consolidated candidate; human play of story expiries; #236 stays inert |

## Final consolidated desktop candidate (2026-12-15, `freebuff/desktop-final-candidate-1215`)
| Item | State |
|---|---|
| #262 graphics delta on #263 | **Integrated selectively.** Six visual source/style files, desktop-polish and Executive repair evidence/docs, and `.gitattributes`; #262's ledger edits skipped. Design lock **6/6**, design preservation **5/5**; opt-in and resilience evidence refreshed on work commit `80afdf30a` and **22/22** tests pass |
| Security-test gaps W1–W5 | **Closed.** Durable-store sentinels and fail-closed core flags; exact iframe `sandbox="allow-scripts"` with no `allow-same-origin`; benchmark cells clipped by code point and entity-encoded with `tests/bench-brief.test.js`; `$&` literal replacement; cookie/store isolation flag. Five mutations killed; targeted security tests **22/22** |
| Gates on the candidate | Full tracked suite **1,731 tests, 1,721 pass, 10 skipped, 0 fail** (186.5 s); focused set **164/164**; simulation plan **8/8** with all **133** cases, digest `1d37a2b1…`, six-shard schedule preserved; `audit-m16` **0/0/0**; repository audit **0 high**; secret scan **0 findings** tracked and full history |
| Package and saves | **588 entries, 14,622,432 bytes**, SHA-256 `bbb3053c74b2d0244657b69682d7af90e1aeca95a66fcd7a9610869269572b04`, **0 development entries**, **7/7** acceptance steps (Chromium offline open, eight-quarter save reload identical); `SAVE_VER` 11 and old saves 7–10 verified; `assets/`, `index.html`, `src/contest.js` unchanged; PCX off |
| Playtest kit and workflows | Development-only patch under `docs/playtest-kit/` (0 tracked `QA/playtest/` files, 0 package entries; 16/16 tests pass when applied in an isolated worktree). Alpha-endurance branch filters updated; draft PR carries `integrated-qa`; no hosted CI polling |
| Open | Hosted exact-revision gates; 10 Pillow fault tests skipped locally (no Pillow); human painting judgment remains. No merge or release approval |

## Desktop release closure (2026-12-15, `freebuff/desktop-release-closure-1215`)
| Item | State |
|---|---|
| Hosted simulation-plan repair | **Integrated.** The fixture runs the production contract with its own revision; the proof names that commit and tree; a wrong revision and a dirty checkout are negative controls. The check is not skipped or weakened |
| Work security correction | **Integrated.** The loopback URL is matched literally, the exact served wrapper is asserted before the shim runs, and benchmark table cells are clipped and encoded before Markdown |
| Campaign lifecycle (#260) | **Integrated.** The run-again prompt goes through `setRun`; a held nomination is not replaced, a post-deadline accept is refused, a stale decline cannot sit an officeholder out, and an open prompt expires at the deadline. 8/8 tests pass; 7/8 fail on base `6856d2a7`. PCX stays off |
| 133-case timing profile | **Exact.** Completed run `49414184399` supplied 133 measured cases (digest `1d37a2b1…`, 13,947.71 s); the profile predicts 815 s on six shards × 3 workers against 1,186 s on four. Six shards, no new shard |
| Gates on the candidate | Full suite **1,726 tests, 1,714 pass, 12 skipped, 0 fail**; the 10 Pillow tests **10/10** and the 2 Playwright skips **24/24** pass separately; focused package/save/shard/integration **36/36**; `audit-m16` **0/0/0**; secret scan **906 files, 0 findings**, history **0 findings**; repository audit **0 high** |
| Package | **588 entries, 14,620,727 bytes**, SHA-256 `241980733401cf71ee3fee1ba313cbac7c58c184cc69809872fb83194ce00ea1`; 6/6 acceptance steps (Chromium save/reload identical); 0 development entries; only `Republic/` |
| Preserved | `SAVE_VER` 11 and the save shape; `assets/`, `index.html` and `src/contest.js` unchanged; six-shard schedule; #261 excluded |
| Open | Hosted exact-revision gates on the draft PR; human judgment of the paintings; no merge or release approval |

## Consolidated desktop candidate (2026-12-14, `freebuff/desktop-consolidated-1214`)
| Item | State |
|---|---|
| #255 graphical delta on #256 | **Integrated by file.** Plates draw at the picture's own width, the duplicate Executive painting is gone, portraits are 4:5; Visual Studio tools, tests, fault detectors, workflow and evidence are present. No binary artwork, save shape, `src/contest.js` or PCX change |
| 133-case simulation schedule | **Explicit and safe.** 109 measured weights are reused and 24 new ladder cases are estimated; the proof says `timing:partial`; all 133 cases run on six shards. Test builds the real inventory and the contract |
| Gates on the code tree | Full suite **1,707/1,717 pass, 10 skipped, 0 fail**; skipped fault tests run separately **10/10**; Python detectors **18/18**; save/migrations **12/12**; `audit-m16` 0/0/0; twelve Chromium captures 0 defects; secret scan full history 0 findings; package **588 files, 14,620,388 bytes**, 0 development entries |
| Open | Human judgment of the paintings; hosted exact-revision gates. The 133-case timing profile was refreshed from completed run 49414184399 in the 2026-12-15 closure. No merge or release |

## Constituency response (2026-12-14)
| System | Status | Done (with evidence) | Open acceptance items |
| --- | --- | --- | --- |
| Constituent letters and the law ledger | **Complete for the current office game** | A resident names the player’s own law once it has a six-quarter verdict, with the measured result in their own words; a failing law offers *Pledge to amend the law*, which records a six-quarter promise and opens the drafting desk with the amendment written (`lgFollow`). Early, mixed and thin verdicts make no causal claim. Wording is pure (`hn`), draws no random numbers and uses no saved field beyond an optional `lawId` (`src/office.js`). Research: `docs/research/constituency-response.md`. Tests: `tests/office-record-letters.test.js` (5, fail 5/5 before the change). Measured on 9 natural careers: 8 of 31 letters name a law, 31/31 distinct, 0 repeats, 0 errors (`tools/qa/lab/constituent-audit.js`). Browser: `tools/qa/qa-record-letter.js` (letter rendered, button pressed, drafting desk opened, 0 page errors) | Only laws the player sponsored have ledger snapshots, so an NPC law produces no letter; letters use state aggregates, not district figures; the letter's effect is the resident’s mood and the existing service/pledge records, not a new approval term |
## Laws the player did not carry (2026-12-14)
| System | Status | Done (with evidence) | Open acceptance items |
| --- | --- | --- | --- |
| State laws sponsored by other members | **Complete for the current legislature game** | Every state law the player did not sponsor is recorded (`G.nlaws`) and reviewed at 2/6/12 quarters by the same `lawLedger`, difference-in-differences, placebo band and evidence grade as the player’s own (`src/congress.js` `lawOf`, `src/office.js` `npcLawReview`). A clear verdict moves the sponsor’s standing and writes their timeline and the world history; a Yea or Nay by the player on the bill is judged by the result through `pub` and group standing; a clear failure raises the issue’s salience. Constituent letters can name such a law, with three rotating, non-causal phrasings, and the pledge opens the drafting desk on it (`conLaw`/`conLawQ`/`lgFollow`). The Laws tab lists them under *Laws the legislature passed without you* (`src/ui.js` `npcLawsH`). Nothing draws from the seeded stream; save version stays 11. Research: `docs/research/npc-sponsored-laws.md`. Tests: `tests/office-npc-laws.test.js` (8, fail 8/8 before the change). Measured on 9 natural careers: 104 laws recorded, 99 reviewed, 22 of 31 letters name a law against 8 before, 0 errors. Browser: `tools/qa/qa-npc-laws.js`, screenshot reviewed | Most six-quarter verdicts are inconclusive in a busy legislature (80 of 99 here), so the sponsor consequence fires rarely; federal laws are excluded from the measurement; letters and the record use state aggregates, not district figures; no human-length session has been played |

## Graphics Recovery 08 — consolidated comparison V2 (2026-12-15)
| System | Status | Done (with evidence) | Open acceptance items |
| --- | --- | --- | --- |
| Consolidated graphical comparison package (isolated branch `freebuff/graphics-comparison-v2-1215`) | **Internal review package ready; not a production merge** | Branch from exact #271 release `492597cc`; exact #273 Elections refinement (`f8247bdd`) and exact #274 Legislature Original/M1/M2/A/B (`b24a51ba`) integrated; #270/#273 Elections masthead hook reconciled over #274 `menu.js`; five design groups (Opening/Navigation/Elections/Press/Legislature), four presets, live Designs switching (Alt+G/footer/title), `republic.compare06.*` isolated saves with explicit `compare05` import, 58 image gallery + 2 portrait captures, single-extraction ZIP with manifest/hashes/START HERE. Evidence: `docs/comparison-1215-v2/README.md`, `browser.json`, `mix.json`, `engage.json`, `timing.json`, `legislature-perf.json`; `tests/comparison-v2.test.js` (8) + `tests/campaign-lifecycle.test.js` (14) pass; 4 desktop sizes/DPR, 24 axe scans 0 violations, 102 mixed layouts, real votes/amendments/talks/caucus/campaign fund+ads, real quarter advance, save/reload/legacy/export and previous-preview import verified; 0 page/console/network errors. Legislature closed panels load on toggle (319→2 closed detail nodes; A/B nodes 1,587/1,675 vs M1/M2 1,865/1,861; full render A/B 12.5/12.9 ms vs original 8.7 ms; added panel layout/paint remains) | #272 Executive excluded (draft/unreviewed); FB2 election night separate; career holdout remains blocked and no gate clearance claimed; full ~1,700-test suite not rerun on this packaging branch; hosted security and native Windows/screen-reader acceptance not run; measurements are one Windows Chromium machine and axe scoped to 1280; direct ZIP is local because GitHub API cannot attach binaries; no merge, release or spending |

## Graphics Recovery 10 — consolidated comparison V3 (2026-12-15)
| System | Status | Done (with evidence) | Open acceptance items |
| --- | --- | --- | --- |
| Consolidated graphical comparison package (isolated branch `freebuff/graphics-comparison-v3-1215`) | **Internal review package V3 ready; not a production merge** | Branch from exact V2 `46a26c2a475d695bd3ae1c12295c306f1a5f65be`; exact #273 Elections (`f8247bdd`), exact #274 Legislature (`b24a51ba`), and exact #277 Executive (`7b908134`, `exgov.js/css` only, load-ordered after `exview.js` before comparison `install.js`) integrated; six design groups, four presets, live Designs switching (Alt+G/footer/title) synchronized with Settings/footer Executive and `ST.ex2` off; `republic.compare07.*` saves with explicit `compare06`/`compare05` import; 72-image gallery + 2 portrait captures; single-extraction ZIP. Evidence: `docs/comparison-1215-v3/README.md` + browser/mix/engage/timing/legislature-perf/executive-perf/contrast JSON; `tests/comparison-v3.test.js` (9) + `comparison-v2` (8) + `campaign-lifecycle` (14) = 31 pass; 4 sizes/DPR, 29 axe scans 0 violations, 105 mix combinations, Executive order/bill/vacancy/nomination/budget/tab/fallback + read-only, 1280 Elections 15/15 actions visible, pixel contrast 18 screens min 5.14/0 failures, Legislature A/B 5.3/5.7 ms vs original 8.5 ms, Executive A/B 2.7/1.4 vs 3.7 ms, save/reload/legacy/export and previous-preview import verified, 0 errors | FB2 Election Night excluded pending released fixed exact revision and independent security/QA review (#278 still draft; gate-closure branch only claim); career holdout remains blocked and no gate clearance claimed; full ~1,700-test suite not rerun on this packaging branch; hosted security and native Windows/screen-reader acceptance not run; measurements one Windows Chromium machine and axe scoped to 1280; direct ZIP local because GitHub API cannot attach binaries; no merge, release or spending |

## Graphics Recovery 12 — consolidated comparison V4 (2026-12-15)
| Item | State | Evidence | Open acceptance items |
| --- | --- | --- | --- |
| Consolidated graphical comparison package (isolated branch `freebuff/graphics-comparison-v4-1215`) | **Internal review package V4 ready; not a production merge** | Branch from exact V3 `aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df`; V3 groups plus released #281 Election Night Original/A/B exact runtime (`nightview.js`/`night.css`, preview-only, loaded after `hq.js`); seven groups, four presets, live Designs (Alt+G/footer/URL) with Night switch, `republic.compare08.*` saves and explicit `compare07`/`compare06`/`compare05` import (replace confirmation in career), 86-image gallery + 2 portrait captures, single-extraction ZIP. Evidence: `docs/comparison-1215-v4/README.md` + browser/night/content-visibility/mix/engage/contrast/timing/legislature-perf/executive-perf JSON; `tests/comparison-v4.test.js` (9) + `comparison-v3` (10) + `nightview` (8) = 27 pass; 4 desktop sizes/DPR, 34 axe scans 0 violations, 114 mix combinations 0 findings, 10 real Night scenarios with count/Next/Skip/Continue, keyboard wrap/Continue focus, purity and save/next-quarter equality, all direct panel summaries in AX and 233/245 focus stops with 0 CLS, contrast 28 screens min 5.14/0 failures, Legislature A/B 5.2/5.8 ms vs Original 8.2, Executive A/B 2.9/1.4 vs 3.2, 15/15 Elections actions above bar at 1280, 0 errors | Released FB2 security closure #284 (`79e732ca06a77dc5ec2020216ad8f72ecd5db10e`) is external to the package and fixes four inherited base test/tool findings; its test/tool files are excluded from the ZIP, production security clearance is not claimed and owner integration of #284 remains required. Career holdout remains blocked and untouched; full ~1,700-test suite not rerun on this packaging branch; hosted security and native Windows/screen-reader acceptance not run; measurements one Windows Chromium machine and axe scoped to 1280; browser storage quota shared; direct ZIP local because GitHub API cannot attach binaries; no merge, release or spending. Preserved V3/V2 ZIPs unchanged. |

## CHAMBER 18 — V8 source-integrity correction checkpoint (2026-12-17)
| Item | State | Evidence | Open acceptance items |
| --- | --- | --- | --- |
| Hosted V7 source-integrity failure (branch `freebuff/chamber-v8-1217`) | **Correction checkpoint; no production merge** | Base V7 `e1c3474e8`; fix `9763f9d2c`; canonical LF/Git-blob pins verified against #297/#293/V7 upstream blobs; `-text` attributes; 30 focused pass, LF/CRLF clone and archive 8/8, corrupted source rejected, fresh Windows/Linux-style checkouts LF; `docs/chamber-v8/` | Hosted PR #305: Windows/quick/desktop-package/inventory/Studio and shards 1,2,4 passed; all V8 guard tests passed on Ubuntu and V7 passed (fix confirmed); shard 3 384 pass/1 fail frozen holdout; no physical Linux host locally; CH19 national-screen hardening/release patch unavailable, so #301 successor excluded and no full V8 integration package or national-screen inclusion claimed; V7/V6/V5 ZIPs preserved |
## CHAMBER 25 — FINAL V8 PLAYABLE INTEGRATION (2026-12-17)
| Item | State | Evidence | Open acceptance items |
| --- | --- | --- | --- |
| Final V8 playable integration (branch `freebuff/chamber-v8-final-1217`) | **Internal review package; no production merge** | Base `e18805c08`; CH22 refinement `055c5c4b` (PR #309 draft, no release marker) over CH19; V8 a11y and `.nv-b` scope fixes preserved; focused 35 pass, security/save/optin 41 pass, desktop-design 9 pass; browser 4 sizes/84 shots/71 axe 0 violations/0 errors; contrast 88 screens 0 failures; 200% zoom 60 screens 0 failures; CH22 interact 13/13, a11y 17/17; audit-m16 clean; ZIP `D:\Documents\Republic\Republic-worktrees\chamber-v8-final\dist\Republic-Chamber-V8-Final-1217.zip` 38,243,420 bytes SHA-256 `86523598d02513f4dd701e6314dbab1aff9b5dbe9f6778339faa5f54fad9e488` manifest `3de1d4840793c3c0375c2f729e833a5b6eb2f183`, extracted verify 783 hashes OK; `docs/chamber-v8/README.md` | Hosted PR #305 on `e18805c08`: shards 1/2/3 and all other jobs pass; shard 4/4 fails only frozen `tests/career-holdout.test.js:43` Node 22 holdout, aggregate `test` gate red only from it; PR #309 draft no release marker and hosted base failures disclosed; no physical Linux host locally; no production merge or security clearance; V7/V6/V5 ZIPs preserved |
## CHAMBER 29 — V8.1 PLAYABILITY INTEGRATION (2026-12-17)
| Item | State | Evidence | Open acceptance items |
| --- | --- | --- | --- |
| V8.1 incremental playability package (branch `freebuff/chamber-v8-playability-1217`) | **Internal incremental review package; no production merge** | Base V8 final `156f6d1e` (#314); CH27 scoped CSS from draft #312 `fe312968` integrated in `src/lg-floor.css` with independent correction keeping the unique legislative guidance paragraph visible; separate `tools/qa/comparison-v8_1/` and package; focused 44 pass, extended 116 pass, audit-m16 clean, shard 235; browser 4 sizes/84 shots/71 axe 0 violations, contrast 88 screens 0 failures, emulated zoom 60 screens 0 failures, actual browser zoom 36/36 rows and 12 axe scans 0 violations; negative control and P1/P2 author samples in `docs/chamber-v81/` | Hosted exact-head checks and inherited Node 22 career holdout disclosed; PR #312 draft no release marker; peak RSS not captured and P1/P2 are author-collected, not independent; no production merge/security clearance; frozen V7/V8 packages and ZIPs preserved |

## CHAMBER 37 — V8.2 COHERENCE INTEGRATION (2026-12-17)
| Item | State | Evidence | Open acceptance items |
| --- | --- | --- | --- |
| V8.2 coherence comparison package (branch `freebuff/chamber-v82-coherence-1217`) | **Internal incremental review package; no production merge** | Base #318 `3bdc07f2`; CH34 draft #320 `7329462a` overlay reviewed/integrated only into `tools/qa/comparison-v8_2/` with independent Energy band correction; unique legislative warning preserved; default national original; focused 49 pass, audit-m16 clean, shard 236; browser 4 sizes/84 shots/71 axe 0 violations; matched 72-shot comparison 0 failures/0 new axe; contrast 88 screens 0 failures; emulated zoom 60 screens 0 failures; actual zoom 60/60 rows + 20 axe 0 violations; P1 identity fix/action latency + P2 raw results in `docs/chamber-v82/` | Hosted checks and inherited Node 22 holdout disclosed; #320 draft no release marker/no hosted checks; author-collected P1/P2, no RSS/independent measurements; no production merge/security clearance; V7/V8/V8.1 packages and ZIPs preserved |
