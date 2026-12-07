# Development log

## Vertical slice, Office first — and the missing role measurement (2026-12)
- **A quiet quarter is no longer an empty card.** A sitting member with nothing pending used to get a large "Nothing needs a decision this quarter" panel above their legislation. It now becomes a briefing on the chamber: the committee seats the member actually holds, the bills moving in that chamber with their real status line, and the balance of the chamber with the election date. Every line reads the model; nothing is invented, and a citizen (who holds no seat) keeps the plain status line.
- **The audit's unmeasured acceptance item is now measured, named and gated.** `tools/qa/office-shots.js --desk` records the first actionable control for every Office role at 1440, 1920 and 2560 and fails when it is below the fixed quarter bar. Before this batch the legislative and executive roles produced no measurement, and the House fixture had no actionable control anywhere in the reading column. Now 27 captures / 0 defects, with each role's first action between 400 and 786 px on a 900 px viewport.
- The same harness now bounds each image decode instead of awaiting it, which is the cause of the earlier multi-minute capture, and reports an unstarted image as pending rather than broken.
- **PR #143 reconciled by classification, not by a second branch.** Its three unique changes are now in this branch (neutral story-kind fallback in `storyui.js`, Windows ZIP in `tools/package.js`, image auditing in the capture tool); its remaining hunks were already here in a more complete form.
- Mockups for the Office desk and the story decision were drawn first (`QA/vertical-slice/mockups.html`) and captured; the chamber briefing is the first part implemented.
- Verification: 1003 tests pass (4 new in `tests/office-quiet-quarter.test.js`), `office-shots --desk` 27/27 clean, `node tools/package.js` now produces `dist/Republic.zip` on Windows.

## Desktop visual pass, batch 2: every workspace, and the defects underneath (2026-12)
- All 15 workspaces now have a composition of their own on the shared layer: the Legislature is a chamber plate with a ruled leadership roster, the Drafting desk is ruled paper with dark inks, the lawbook keeps its dark institutional sheet, Courts share one steel sheet across bench, philosophy bands and docket, News reads as an edition, and Stories as case records. `QA/desktop-visual-pass/coverage.md` reports 45 of 45 workspace/width captures passing, against 5 failing captures on the same revision with the layer removed.
- Defects found by the pass, not just by eye: `lineChart` painted a lone dot on an empty grid when a series had values but no two consecutive quarters; a state senate special election appeared on the desk labelled "Employer" because the kind had no label and fell back to the plant-closure entry (every kind now names itself, the fallback is neutral); Drafting and Laws lost their ink where a paper surface met dark-theme text; the Office offered two identical "Draft a bill" actions (the agenda now links to the work instead).
- The ~3-minute Legislature capture was an unbounded `img.decode()` on a lazy portrait below the fold that never settles. The readiness wait is now bounded per image, an unstarted image is reported as pending rather than broken, and the same capture takes 1.5 s of settling plus 0.15–0.3 s per screenshot with no visual simplified.
- New `tools/qa/coverage-report.js` turns two capture reports into the coverage table, so "every screen was checked" is a generated fact. Evidence: 90 WebP captures (15 workspaces × 3 widths × before/after), both capture reports, `coverage.md`.
- Verification: full test suite green (10 new assertions), `audit-m16` clean, 45 captures / 0 defects / 0 page errors, Office render 4.2 ms with CLS 0, playable build rebuilt and `build-check` OK.

## Desktop visual pass, batch 1: a shared work-surface and six screens (2026-12)
- New `src/ui4.css` (loaded last) is the single presentation layer for the desktop game: the page uses the window (1700 px at ≥1600, 1880 px at ≥2150 instead of a 1380 px cap), every panel opens with a masthead rule, primary actions are filled brass keys and secondary actions raised slate keys (they were transparent outlines), disabled keys keep a readable surface, and each of the 15 tabs declares an institutional accent (Career, People, Elections, Legislature, Government, The Nation, Information). Paper surfaces keep their own inks.
- Composition: the Office no longer splits into two half-empty columns at ≥1600; People cards use a fixed portrait column with the trust reading on the card baseline; the Executive tab no longer stacks a second identical painting band above the Oval Office hero; booked tasks are a sentence with one compact key instead of a full-width bar.
- Corrections: `lineChart` painted a lone dot on an empty grid when a series had values but no two consecutive quarters — it now shows the reading on a ruled card. Platform chips carried inline colours and now use a classed toggle with `aria-pressed`. The history record's five figures are a ruled row.
- New `tools/qa/screen-shots.js` captures every gameplay screen at 1440/1920/2560 with a pinned seed, character and revision, waits for fonts, decode and finite animations (bounded, never a sleep), and measures overflow, broken images, trapped content, resolved text contrast and control affordance. It also exposed that a paused finite animation could hang a screen forever.
- Evidence `QA/desktop-visual-pass/`: 36 WebP captures (6 screens × 3 widths, before with the layer removed and after), both capture reports, and the measurement table. At 1920 page height falls 3–13 % (Elections 4080→3662, Executive 2624→2294); 0 overflow, 0 page errors, 0 contrast failures on both sides at 1440.
- Verification: 996 tests (7 new in `tests/desktop-design.test.js`), `audit-m16` clean, `office-perf` desktop render 4.2 ms / CLS 0 / 0 long tasks, playable build rebuilt and `build-check` OK. Remaining: Elections staff-hire keys flagged at 2560, and Stories/Legislature/Draft/Laws/Courts/Justice/State/Energy/News still need their own composition passes.

## Graphics sprint 2: distinct U.S. House and Senate offices (2026-12)
- The approved library gave every legislative office the same room, so a U.S. Representative and a U.S. Senator saw a state legislature office. `house-office` and `senate-office` now ship as painted 830×464 WebP scenes, mapped for office 4 and 5 in `src/scenes.js`, registered in `assets/scenes/index.js` with bytes and SHA-256, and recorded in `candidate-provenance.json` with generator, seed and the review marked "owner visual approval pending".
- Both were produced with the verified pipeline (`tools/art/office-env.js`, SDXL + IP-Adapter ViT-H at weight 0.85 / 40 steps / cfg 5.5, approved legislative office as style reference) and chosen from eight frames by how they read in the wide office band; masters and in-game captures are in `QA/office-sprint/environments/`.
- `office-shots` gained U.S. House and U.S. Senate roles (63 captures, 0 defects) and isolates them from a fixture election loss that otherwise left an out-of-office story on a sitting member's desk.
- `tests/office-scenes.test.js` pins the office-to-room mapping, asset byte count and hash; `scene-art-integrity.js` accepts the two new keys; 988 tests pass.
- No existing asset, save format or simulation behaviour changed.

## Graphics sprint: wide Office composition, deterministic captures, artwork benchmarks (2026-12)
- Office composition now uses a scoped container query (`main.view`, `@container view (min-width:1300px)`): at 1920 and 2560 the desk is the primary column, duties/briefing/agenda a second column and the rail a third, instead of one stretched column. Text measure is capped and the heading scales with the composition. Only `[data-screen="Office"]` is touched.
- `office-shots.js` pins the exact revision (`--expect-revision`), waits for fonts, image decoding and **finite** animations instead of sleeping, verifies portrait pixels (sd ≥ 8, opaque ≥ 95 %), checks every scene against the manifest SHA-256, and supports `--golden=<dir>` hash regression. The removed 80 ms sleep was hiding mid-fade captures: two runs of the old harness differed by up to 3.7 MAE.
- Determinism: 56 views captured twice, worst MAE 0.0, 49/49 golden hashes identical. Baseline `67240ab` reports 49 defects, the candidate 0/49.
- `office-visual-diff.py` compares captures by pixel limits; `office-perf.js` records Office navigation (32–35 ms), render (1.9–2.4 ms), CLS 0, no long tasks.
- Artwork: all four reference configurations ran. Warm means: plain SDXL 9.03 s/frame (6.64 usable/min), IP-Adapter 12.54 s (4.79), IP-Adapter+Canny 34.95 s (1.72), IP-Adapter+Depth 51.21 s (1.17); peaks 7,264–7,494 MB VRAM. Adapter weights came from the existing local model cache; the two xinsir ControlNets were downloaded, licences read from the model cards (Apache-2.0 / MIT / OpenRAIL++), hashes recorded, IPAdapter_plus pinned at `a0f451a`. Canny matches the approved palette most closely (style distance 26.2 vs 77.2 for plain SDXL) but is rejected for batch work; Depth is rejected on 8 GB VRAM (340 MB allocator headroom, 15.8 GB RAM peak). All legs still render the rug emblem as garbled text; no generated frame was promoted.
- WebP q90 at 960 px = 84.3 KB / 33.27 dB, q95 = 116.1 KB / 33.94 dB. Qwen3-VL 8B screening re-calibrated on 13 labelled images: 0.692 with a blur rule (4 blurred/JPEG/noise frames passed), 0.538 without; it is triage for blank/broken frames only and never approves art.
- Evidence: `QA/office-sprint/` (before/after pairs, capture report, hashes, benchmark JSON, commands).
- Verification: 986 tests, `office-shots --tag=after-sprint` 0/49 defects, `office-audit`, `audit-m16`, playable build via `node tools/package.js`.

## Release review: Office portrait and phone ballot path (2026-12)
- Reconciled the two design decisions worth taking from PR #134 (portrait prominence, a first ballot action visible on a phone) with this branch's #128 Office: relationships, casework and staffing panels unchanged.
- Removed the late CSS override that shrank the office portrait to 96×118px (64×80px on phones). It now runs 120–172px on desktop and 78–108px on phones, with an auto grid column.
- A citizen or organizer now sees the ballot path before the decision desk; the first action ends at y=653 at 390×844 and y=661 at 320×844 against a bar at y=769/752.
- Ribbon labels are 11px and scale with the text setting; large text uses fewer metric columns so labels never break mid-word; volunteer organization prints at two decimals.
- `office-shots.js` now measures the computed portrait width and the first ballot action against `#bar` (previously `.bar`, which resolved to the wrong element) The same script reports 49 defects on `67240ab` and 0 on this candidate.
- Verification: 986 tests, `office-shots --tag=release-review` 49 captures / 0 defects, `office-audit --tag=release-review` 0 no-op, 0 broken, 79/79 keyboard checks, `audit-m16` clean.

Known issue (documentation): the file repeats an older copy of the log from its second `# Development log` heading; entries are not merged.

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

## Done (Milestone 2: policy mechanisms) — `src/policy.js`
Bugs fixed (each has a regression test): "ban rent increases above 3%" no longer becomes housing spending; sequential "to" levels now use the running value; the per-bill tax/wage/regulation limits are cumulative; income-specific taxes are real brackets (or rejected), never universal; group eligibility is real or rejected; the whip count uses the same bill id as the real vote.
- **Provision registry (`PROV`)**: every provision type declares parse hooks, validation, description, cost (`stat`), ideology (`lean`), per-quarter `tk`, `on/off` hooks, and a support level. Add a mechanism = add one `PROV.x` entry + a `PARSERS` function.
- **Enacted laws persist** (`state.laws`): each law has items that are pending → active → ended, with start/end quarters. Laws can be **repealed** ("Repeal the X Act", by title or type, optionally delayed), **amended** ("Amend the X Act to …" = repeal + replacement), and **expire** ("for 3 years", "expires in 5 years", "until 2032"). Undoing a provision reverses its effect (e.g. repealing a rent cap releases suppressed pressure). Optional "Title: …" first line names a bill. New **Laws** tab shows status and measured outcomes.
- **Mechanisms**: rent cap (limits rent growth, builds pent-up pressure, weakens supply), housing construction (build rate, 1-year lag, cost/speed depend on regulation, lowers housing costs), income-tax brackets (above/below thresholds via a lognormal income model, investment response), tax credits and exemptions (groups, income cutoffs, categories like groceries), targeted programs (benefits per recipient or total budget; groups seniors/veterans/children/students/disabled or income cutoffs; take-up ramps up; poverty relief counts only poor recipients), grants (term-limited spending plus a decaying capital asset).
- **Administration & outcomes**: programs carry admin overhead (counted in the budget); each item records spent, admin, revenue/forgone revenue, eligible vs enrolled, homes started/completed, suppressed rent pressure.
- **Support labels**: every provision is ● fully supported, ◐ partially supported (with a note), or listed as "Rejected" with a reason. Unsupported groups (farmers, women, immigrants, rural, teachers, small business…), deductions, rebates, phase-ins ("over N years" outside housing/grants), non-income thresholds are rejected.
- **Save files**: Export/Import buttons (JSON, works offline); save version 3 migrates v1/v2 saves (old scheduled provisions become a law).
- 39 automated tests.

## Done (Milestone 3: legislatures and Congress) — `src/congress.js`
- **Bugs fixed (with regression tests in `tests/regress3.test.js`)**: "Prohibit/Do not/Never…" negations are rejected instead of executed; monthly benefits are annualized; grocery exemptions naming income tax are rejected; income ranges ("between $X and $Y") are two-sided brackets; multiple eligibility groups are a union; zero-unit housing is rejected; expiring temporary tax changes restore the correct permanent rate.
- **Chambers**: state House and state Senate (independent members, leaders, committees, elections; Nebraska is unicameral), U.S. House (435, Huntington–Hill apportionment of the 2020 populations), U.S. Senate (100, two per state, three staggered classes). Electoral College is 538 including DC.
- **Persistent politicians** (id, party, ideology, ambition, loyalty, integrity, risk, years, cash, relationship with you, memory) with districts; leaders and six committees per chamber (chairs from the majority, ranking members from the minority; you can request seats).
- **Procedure** (one engine for state and federal bills): introduction and referral → hearing (chair can refuse) → markup (amendments, strikes, committee vote) → calendar (leader schedules; discharge petition) → floor roll call → other chamber → conference when versions differ → governor/President sign or veto → 2/3 override. U.S. Senate: filibuster, cloture (60), budget reconciliation with the Byrd rule (one per 4 quarters), VP tie-break.
- **Powers**: state officials (member, senator, governor) can only act in state chambers; U.S. Representatives/Senators only in their own federal chamber; governor and President send bills "by request" through a party leader. Federal laws apply to every state's economy; state laws to your state.
- **Careers**: federal elections on the real cycles (USH every 2 yrs, USS by class, state senate every 4); win a seat to move into Congress (your home-seat record stays).
- **History**: each bill keeps a dated event log and roll-call summaries explaining why it passed, stalled or died; the UI shows them with rebels per party.
- **Saves**: version 4 (v3 saves are migrated and get a fresh Congress).
- 66 automated tests (`tests/congress.test.js` covers the institutions).

## Done (Milestone 4: gameplay and immersion) — `src/office.js`, `src/screens.js`
- **Bugs fixed (regression tests in `tests/office.test.js`)**: resigning no longer leaves you voting in the State House (`seatSH`/`syncSeat`); "not running" ends your term instead of keeping the seat; state chambers use real sizes (`SIZES`, e.g. OH 99/33, CA 80/40, NH 400/24, NE unicameral 49); politicians keep a long decaying memory instead of three events; the old `meet()` trust button is gone (talking is a costed conversation with no automatic trust); bills cannot be enacted just by advancing time (hearing → markup → floor all need momentum, allies or votes); amendments change individual provisions (means test, audits, sunset, delay, strike, tax offset, earmark) instead of scaling numbers; resolved bills are archived (`G.done` + compact `G.arch`), not discarded; player/bill text in the Office screens is escaped.
- **Office tab**: inbox ("Needs your attention") with why-it-matters and options, calendar, constituent letters, interest-group asks, colleague requests, career/story items; routine business is handled automatically and never forces a click.
- **Relationships**: each politician has dated memories (`mem`: helped, betrayed, voted with/against you…) that decay; promises/commitments are tracked as deals (`G.dl`); kept words build your reputation, broken ones are remembered, gossip spreads to ~12% of members and groups.
- **Voting model** (`V`): ideology, party/faction (`FACS`), interest-group ties (`GROUPS`), district concerns, salience, authorship, trust, commitments, hearing testimony, rivalry and your public record, so every vote can be explained ("what it would take").
- **Conversations and negotiation**: talk to a swing member (1 capital) → they state objections, you can offer a fix amendment, a trade, a pledge, an endorsement or ask for a commitment; they can counter.
- **Hearings**: choose up to three witnesses (experts, affected groups, opponents); evidence comes from the projection model; testimony tilts members and raises objections that later conversations reference.
- **Stories**: scandals, rivals and leadership challenges grow from simulation events and persist across quarters; career moves (ambitious state legislators run for flipped seats).
- **Consequences**: failed bills hurt your record and can be refiled; enacted laws get a 6-quarter review against projections; unpopular policies and broken commitments move approval and endorsements.
- `SAVE_VER` 5 (v4 saves migrate; string memories become records). 86 automated tests.

## Done (Milestone 5: presentation, refinement and living world) — `src/art.js`, `src/world.js`, `src/mapdata.js`, rewritten `ui.js`/`screens.js`/`style.css`
- **Fixes (tests in `tests/m5.test.js`)**: toggling witnesses no longer raises momentum; negotiated fixes must improve the very term the politician objected to (audits no longer "fix" an unfunded-spending objection); `esc()` is idempotent; the 15-year simulation test is split into two parallel files (`sim15d/sim15r`), full suite ~25 s (was ~47 s) and the vote model `V` no longer builds explanation strings unless asked.
- **Political capital is gone.** Replaced by: a *schedule* of meeting slots (strangers cost a slot, people who trust you take your call, one meeting per member per quarter), an *office budget* (counsel fees for amendments, staff salaries, income by office), *staff* (more slots and more bills per quarter, paid from the budget), a *filing limit*, and *relationships* (a discharge petition costs the leader's goodwill). Saves are v6; v5 saves migrate.
- **Identity**: "Capitol dossier" look: dark slate chrome, brass accents, paper documents, serif display type, custom SVG icons, left rail navigation, status chips, bottom command bar, subtle animations, `?` help tooltips, a How-to-play drawer, toasts. System fonts only, fully offline.
- **Map**: accurate US map from US Census boundaries via us-atlas (ISC, `docs/us-atlas-LICENSE.txt`), simplified by `tools/buildmap.js` into `src/mapdata.js`; used for character creation, the Nation tab (relative colour scales), and elections.
- **Chamber**: SVG hemicycle with every member selectable; modes: party/wing, trust in you, likely vote on a bill.
- **People**: generated portraits (deterministic from member id), dossier drawer with bio, career timeline, traits, group ties, ally/feud, recent recorded floor votes and what they remember about you.
- **Office**: briefing memo, first-day card, platform (promises checked yearly), approval gauge and chart, calendar, staff and budget, Capitol buzz.
- **Drafting desk**: template chips, per-provision financial analysis, net budget effect, two-year projection table, live whip count and legislative history.
- **Negotiation** is a chat with portrait, stance meter and spoken choices.
- **Press**: three outlets (Ledger, Herald, Dispatch) frame events differently; opinion lines, notebook, ticker.
- **Opening**: map-based state choice, seven backgrounds with real effects (group standing and issue credibility in the vote model).
- **Living world** (`worldTick`): NPCs trade votes and owe favors that are repaid on later bills, the opposition whips against your bills (and you hear about it), rival members feud and vote against each other, all visible in the buzz and press.
- `tools/playtest.js` + `qa/screenshots/` + `qa/qa/screenshots/PLAYTEST_REPORT.md`. 102 tests.

## Done (Milestone 6: living careers, elections and campaigns) — `src/campaign.js`, `src/contest.js`, `src/career.js`, `src/hq.js`
- **Critical bug fixed:** presidential results used fixed spending (`sD:100,sR:100`), so money never changed any state. Every race (president included) now runs through one contest engine; money only matters through activities. Test: same seed, $0 vs $1M changes all 51 states, and a targeted state ad buy beats the same money spread nationally.
- **Persistent identities** (`campaign.js`): a politician keeps one id for life. Newcomers get new ids (seat ids are no longer reused). Defeated/retired people move to `G.pool` (resolved by `who()`), keeping memories, career log (`car`), rivalries and ambitions; they can return as comebacks, challenge incumbents, run for higher office. Governor and President are real people too (term limits, a governor who wins the presidency is replaced).
- **NPC elections** (`chamberRace`): incumbents retire, face named challengers (some are comebacks), open seats are decided in primaries that favour committed partisans; state legislators move up to Senate/House seats and are replaced by fresh appointees; news reports notable defeats, retirements and comebacks.
- **Contests** (`contest.js`): named candidates with strategy (attack / grassroots / front-runner / air war), strengths and weaknesses, per-contest campaign state (recognition, favorability, ad exposure, ground game, local presence by voter bloc, endorsements, debate). Vote model terms: name recognition, favorability, advertising, ground game, local presence, endorsements, local issues (record-based), debate, plus hidden late-decider/turnout/noise terms that are never shown in polls. Party primaries (presidential primaries run in three rounds with withdrawals); independents/third parties split the vote by ideology; a defeated primary candidate can petition as an independent.
- **Campaign HQ** (Elections tab, `hq.js`): fundraising, record ads vs contrast ads (backfire when the target has no real weakness), field work, appearances by voter bloc (cost schedule slots and count as missed days that opponents attack), town halls (reveal opponents and local issues), debate prep, endorsements (asked of real people, accepted or refused by relationship), hired staff with salaries (manager, pollster, field director, communications director), targeted battleground ad buys for the presidency. Exposure fades each quarter; recognition lasts. Opponents raise and spend on their own and attack. Polls carry a margin of error; the "what moved" list explains changes without revealing hidden terms.
- **Career ladder**: higher offices are gated by years served, laws actually enacted, colleagues in your party, standing with party leaders, a statewide/national profile (`ready()`); the HQ lists exactly what is missing. Accomplishments (`me.acc`, enacted laws) are kept apart from effort (`me.eff`, bills filed); ad credibility and platform promises use the difference. Leadership ranking inside your chamber is shown.
- **Election night**: precinct/state reporting animation, running totals, map for presidential nights, consequences, other results of the night. Losing office keeps your record; the winner is a named person who remembers you; `lost` counter and a comeback milestone.
- Calendar: filing deadline, primary, debate, election. Save version 7 (`MIGR[6]`); loading rebinds campaign candidates to canonical people.
- `tools/playtest-m6.js`, `qa/screenshots/m6/`, `qa/screenshots/m6/PLAYTEST_REPORT.md`. 126 tests.

## Done (Milestone 7: audit fixes, executive government, courts) — `src/exec.js`, `src/courts.js`, `src/govui.js`
**Audit fixes (all regression-tested in `tests/m7.test.js`, Part A):** NPC-only gov/pres races never include the player; ad stock decays once per quarter; vote shares are clamped and always sum to 100% (independents included); re-selecting the current campaign keeps progress and nominations; independents are persistent identities with caucus relationships (no forced D/R conversion); the Electoral College needs 270 and falls to contingent elections (House by state delegation); term limits, eligibility (age/office), incumbency and vacancy handling audited; weak assertions strengthened.
- **Executive** (`G.ex`, Executive tab): agencies with leaders, budgets, staffing, performance (performance changes program effectiveness in the economy); cabinet nominations → Senate hearings/confirmation, resignations, dismissals (all remembered by `remember()`); executive orders as enacted law items with legal authority from statutes / emergency powers / notice-and-comment / precedent; budget proposals, negotiation, continuing resolutions; disasters and emergencies (emergency powers lapse); oversight probes; state–federal disputes; briefings with real decisions. Distinct governor and president views (mansion / Oval Office).
- **Courts** (`G.ct`, Courts tab): state and federal benches, Supreme Court justices with persistent identities, philosophies and appointment histories; nominations and confirmation; cases arise from actually enacted laws and executive orders; injunction → trial → appeal → Supreme Court; each justice's vote is an explainable score (claim strength, ideology, deference, doctrine, precedent, argument fit); upholds, strikes or partly strikes specific provisions; precedent log; struck orders have consequences.
- Save version 8 (`MIGR[7]`), `exInit()/ctInit()` rebuild on load.
- **Natural playtest** (`tools/playtest-m7.js`, `qa/screenshots/m7/`, `qa/screenshots/m7/PLAYTEST_REPORT.md`): a bot plays through on-screen controls only (no injected state). Findings fixed: (1) nobody ever became a "friendly" colleague, so the ladder was unreachable by play — enacting your bill now warms its supporters and the ladder counts colleagues with relationship ≥ 8; (2) see report for the rest.

## Done (Milestone 8: interconnected economy and government finance) — `src/econ.js`, `src/macro.js`, `src/fiscal.js`, `src/econui.js`
**Bugs fixed first (regression tests in `tests/m8.test.js`):** (1) contractor wage orders no longer raise the universal minimum wage (separate `cmw`, only for ~public-contract workers); (2) repealing a law while it is enjoined cannot reactivate it; (3) overlapping injunctions are tracked per law and lift independently; (4) one budget per fiscal year (new proposals replace/close the open one); (5) expired orders stop applying; (6) shutdowns now cut staffing, build backlogs, lower agency performance, hit contractor/housing demand and cost back pay once they end (not just morale).
- **Cohort engine** (`econ.js`): 9 industries, 5 income fifths, 3 age groups, housing stock/rents/vacancy, poverty and hardship measures, migration, wages, labour supply, per-state unemployment with a NAIRU, taxes actually paid by households and firms (`ec.ft` is the exact per-capita federal tax by type: no double counting with the federal ledger).
- **National economy** (`macro.js`): demand gap, inflation, supply/financial/global shocks, an independent **Federal Reserve** (persistent chair with hawk/dove lean and a 4-year term; the President only nominates), Taylor-type rule, mortgage rate = policy rate + 2.2 + term premium, bank capital → credit, tariffs with partner retaliation, recessions/recoveries.
- **Federal finances** (`fiscal.js`, `G.F`): revenue by type from real tax bases + customs; outlays Social Security, Medicare, grants, defense, other mandatory (incl. unemployment insurance), nondefense, interest, policy items, shutdown back pay; debt, average interest, term premium feeding mortgage rates; NPC politics (stopgaps, shutdowns under divided government, deficit-reduction deals, tax cuts when debt is low); NPC bills are braked when deficits are large.
- **Federal laws**: bills titled "[Federal]" route taxes to `ftx`, spending to grants `fg`, per-capita costs to `fx`; tariffs are a federal-only provision/executive order. The bill analyser shows effects by income fifth and industry, a federal cost line and an **uncertainty range** (cheaper/dearer case); the budget screen shows the federal or state fiscal consequence of your requests.
- **Economy tab** (Nation / State / Federal sub-views): charts of growth, unemployment, inflation, rates, deficit/debt, income fifths, industries, hardship map; a quarterly briefing; **news and inbox items generated from real developments** (layoffs, booms, housing surge, tariff retaliation, shutdowns, Fed moves, deficit/debt milestones, jobless claims, real pay); constituents lobby you with pledges/visits.
- Save version 9 (`MIGR[8]` initialises macro/fiscal/engine state on load).
- **Tests** (171 pass): bug regressions, federal routing, accounting identities, 10/30/50-year stability on OH/CA/TX/NY, extreme policies, same-seed counterfactuals (tariffs, Fed lean, tax cuts), v8 save migration, UI render. Playtest: `tools/playtest-m8*.js`, `qa/screenshots/m8/`.
- **Assumptions.** *Real baseline (rounded ~2025):* federal revenue ~17% of GDP, outlays ~23%, deficit ~6%, debt ~97% of GDP, average interest ~3%, Social Security/Medicare/defense shares, mortgage spread ~2.2 pts. *Fictional/tuned:* Fed rule coefficients, shock frequency/size, tariff pass-through and retaliation, Laffer base erosion, migration and housing elasticities, industry cyclicality, all NPC budget politics, uncertainty ranges (a stylised ±).
- **Calibration results:** over 30–50 simulated years unemployment ~2.5–8%, inflation ~1–2.5%, real growth ~2%, debt ~110–145% of GDP, deficits 2–6%.

## Milestone 9 — living world, emergent stories (done)
**Bugs fixed (each with a regression test in `tests/m9.test.js`):** (1) federal grants/spending use national population, not the home state; (2) federal tax rates come from federal rates (`s.ftx`), not state rates; (3) income-specific taxes (brackets, exemptions, credits) are charged to cohorts through incidence arrays, so revenue and household burden agree; (4) tariffs and every dated provision respect effective/expiry dates in projections; (5) new careers start with a warm-started national economy and household incomes (`econBase`); (6) the first federal budget has a debt outlook (`fedSust`); (7) always-passing assertions removed; (8) federal repeals, allocations, projections and federal-vs-state jurisdiction audited (`L.fid` shared federal identity, `LIMF/LIMT`).
**New (src/story.js, stories.js, storyui.js):** an extensible story engine (`STY` templates; `G.sx`). Stories start from real conditions: employer closures, corruption/misuse of agency money, housing squeezes, agency failures, court rulings that disrupt administration, federal-grant disputes, committee chair races, press interviews. Each has persistent cast (businesses, reporters, governors, officials with memories via `remember`), a "how this started" cause built from real numbers, a log, and decisions that stay open for several actions until you stop or the deadline passes. Effects hit the real model (jobs, reserves, agency heads, grants, drafted bills, orders). Three outlets frame each story differently. Breaking stories halt multi-quarter advance. New **Stories** tab and an Office-desk panel; inbox kind "sx". Separate seeded RNG stream (`sxRng`) and id counter so older seeds are unchanged. Save version 10 (`MIGR[9]`).
**Natural playtest (`tools/playtest-m9.js`, 16-18 quarters, OH Democrat seed 7 and TX Republican seed 21, real clicks only, screenshots in `qa/screenshots/m9/`).** Findings: no page errors; decisions (13-19 per run) were genuinely different each time; the corruption case reads well (cause, cast, locked options with reasons). Problems found and fixed: a one-shot press interview let the player spend four schedule slots on the same answer (fixed + test); the "In the papers" panel repeated near-identical housing headlines for two other states (now home first, one per kind per outlet elsewhere). Still weak: corruption cases are the most frequent home story and reuse the same reporter, so years 1-4 feel repetitive; breaking banners were never triggered in these runs (consequence-triggered stories — agency failure, court, federal dispute — are rare); the inbox reaches 7-10 open items before the player clears it; promise-broken news repeats the same lines.

## Milestone 10 — refinement, exploit fixes, pacing, presentation (done)
**Fixed first (tests in `tests/m10.test.js`):** (1) every story option is single-use per stage (`sxAskOf`/`s.used`; only drafts, counted options like "work the committee" and "ignore" opt out): the unlimited "Publicly urge the company to stay" gains are gone; an audit test fires every unlocked option of every story twice across four careers (state rep and governor) and fails on any repeat. Options that cost a slot are shown locked when the schedule is full instead of silently failing. (2) Urgent stories are now flagged at their first presentation (not only in the quarter they spawned) and newly spawned stories are asked the same quarter, so an urgent closure really stops a multi-quarter advance. Housing and corruption are slow-burn and no longer stop the clock. (3) Answering a story's inbox card no longer marks it complete while decisions remain; the used option disappears from the card. (4) Jurisdiction: only a legislator of the same government can summon its officials (a state representative can no longer subpoena a federal department; Congress can); state legislators no longer get federal-agency corruption stories at all. (5) Recovered/misused federal money moves federal debt, not state reserves. (6) A finished conversation cannot be replayed for free relationship memories. (7) Weak tests rewritten so they can fail: the veto-sustained test never reached a veto (the bill died in committee), the whip test passed vacuously when the bill never reached the floor, the objection-fix test never produced a fiscal objection, the budget-negotiation test asserted `length >= 0` and the court-nominee test asserted a tautology; each now asserts the real condition (and two exposed a real UX gap: an extreme budget draws no named demands, so the message now says so).
**Gameplay:** new *constituent case* story (a persistent person with a real problem at a real agency: calling works better when the head trusts you and the backlog is small; staff time costs office money; a governor can order it done but may be accused of line-jumping; going to the press only helps if the agency is really failing; a helped constituent remembers and can come back). Reporters rotate on corruption stories instead of always using the same skeptic. A **moment card** (full-screen dossier) marks signed laws (what it does, the vote, the road, who carried it, promise kept, and whether the final text differs from your draft), committee chairs, saved jobs and landed investments. Advances now also stop for votes, hearings and priority-4+ decisions (budget deadlines, nominations, campaign moments, courts).
**Economy:** a 50-year seed (NY 54) showed a runaway federal debt-interest spiral (debt 330% of GDP, deficit 26%) because nothing in the NPC federal government ever reacted; a *debt reckoning* (`F.cons`, up to 45%) now trims defense, nondefense programs and grants as debt and deficits rise, and the Economy tab says so.
**Interface:** the Office no longer lists story decisions twice (desk + inbox), papers show one headline per story (outlet names merged), long court lists collapse ("…and N more"), grammar fix ("1 point"), clearer save-failure message when browser storage is full.
**Natural playtests (`tools/playtest-m10.js`, real clicks, no injected outcomes; screenshots in `qa/screenshots/m10-a` and `qa/screenshots/m10`):** see the findings below.

**Playtest findings (honest).** Three natural careers through the real controls (state representative each: PA Republican seed 7 for 8 years, OH Democrat seed 12, TX Republican seed 3 for 7 years; no injected outcomes). No page errors in any.
- *PA Republican:* lost 2028 and 2030 in a Democratic-leaning district, won a comeback in 2032, first law four years in (nine quarters from filing, four amendments). Found: a state legislator was handed a story about a *federal* department with only meaningless options (fixed: stories follow your level of government); three outlets printed identical text (fixed: distinct watchdog/taxpayer framing; one headline per story on the desk).
- *OH Democrat:* lost the seat four times in a row (47.9% to 52.1% the first time: state lean −2.6, economic mood −1.7 against incumbency +2.5), never passed a law, and for eight years had nothing to do. This is the weakest part of the game. Added a rebuilding story for people out of office (party colleagues, community groups on your platform, reporters; relationships only, no cash), but a coin-flip first election at 1.5 years in an unfavorable state is still harsh, and a former official has far less to do than an officeholder.
- *TX Republican:* won three races, passed laws including one over a veto, declared for the U.S. House, and saw moment cards for laws and a landed plant. Found: the moment card blocked the election-night "Skip" button (fixed: election night has priority); a story's "draft a bill" option could be used repeatedly and produced three identical $890M laws (fixed: single-use per stage); the bot kept clicking options that failed for lack of schedule slots (fixed: such options are locked).
- *Answers to the review questions:* fun in years 1-4 only when you hold a seat and a story or chair race lands; decisions are meaningful when they cost slots and carry a risk (constituent case, closure, corruption); characters are recognisable when they recur (reporters, constituents, agency heads) but dialogue is still templated; the world develops independently (other states' closures and sitings, a debt reckoning) but NPC coalition-building and intelligent legislative opposition were NOT improved this milestone; governor and Congress careers were only exercised by tests and fuzzing here, not by a graphical playthrough.

## Milestone 11 — districts, competitive politics, out-of-office careers (done)
**First fixes.** (a) Save import is transactional: `loadText` validates (`saveCore` before the init code, `saveOk` after) and restores the old game byte-for-byte on any failure. (b) `nq()` stops at an unseen election night, so a year-advance can no longer pass your own election. (c) Only one "Rebuild while out of office" situation can exist; an expired-official crash in `exAct` ("eth/fail/res") was found and fixed on the way. (d) Chambers are built from districts, not from the state lean with noise: AL House is now about 83–88% R (was 97%; the real chamber is about 73%, so it is still a little too one-sided), CA Senate is 75–85% D with a real Republican minority. (e) `tests/m11.test.js` (17 tests) covers all of this plus the features below.
**Political geography.** `distBuild` (politics.js) draws each seat from six archetypes (`DK`: urban core, inner/outer suburbs, small cities and college towns, farm country, retirement/resort) weighted by the state's urbanization (`URB`, approximate public Census figures) and spreads leans by `DSIG`. Each seat has a lean (`dl`), income index, lead industry, name and concerns; moderates win swing seats (`ideoFor`). The player picks Safe / Competitive / Uphill on the setup screen, gets an identifiable district shown on the Office tab (and in the first-day memo), and districts drift by archetype every election (`driftDist`: suburbs one way, farm country the other). **Real vs generated:** only state urbanization is real-data based; district names, boundaries, incomes and leans are generated fiction. No external data is downloaded (offline).
**Out of office.** `G.me.oo` holds organisation, banked ground-game/endorsement stock, party role, advocacy coalition and board seat. The rebuild situation (`STY.out`) now offers: work county committees, run for county party chair (needs organisation or backers; can lose), work a colleague's hard race, join an advocacy coalition (group trust + recognition, two years), lead a project on your old district's top concern (can stall), ask the governor for a board seat (success depends on governor/party/record; your standing then follows the agency's performance), write for the paper. Gains are relationships, organisation, group trust and reputation, never cash; each option is single-use per stage. **Special elections** (`STY.spe`): a House seat opens; you can seek the nomination or back someone; result from `vs()` terms (name recognition, organisation, endorsements, record), low turnout; winning puts you back in office early. Measured win rate (30 trials each, player nominated): toss-up seat 43% without organisation, 67% with; seat leaning 12 points against you 0%; 12 points for you 97%. Legislative inbox items (hearings, vote requests, platform nags) no longer pile up after you lose your seat.
**Caucuses.** Standing coalitions form on their own (`cauTick`), each with a chair and members from one or both parties. The chair reads each live bill on the subject; the stance (`b.cau`) enters members' votes only as a `caucus` term in `V()`; amendments change the chair's reading. You can ask to join (needs the chair's trust); the chair then expects you to stand with the caucus and remembers how you vote. Caucus card in the Legislature tab.
**Campaigns and early game.** Town halls take up one concern of your district in turn; the result depends on your record on it (laws passed, bills filed, broken platform promise) and a weak answer gives the opponent an opening. An optional "Your first term" card suggests five district-specific things and ticks them off itself. Save version 11 (`MIGR[10]` adds `G.cau`).
**Playtests (graphical, bot uses real buttons; `tools/playtest-m11.js`, screenshots/m11-*).** (1) Competitive Ohio D (8 yrs): won, lost once in 2030 and came back in 2032 on its own. (2) Uphill Alabama D, 12 yrs, first run: lost six times in a row and did nothing out of office. Cause 1: the bot ignored the decisions (fixed in the bot). Cause 2, a real game bug found in the screenshot: the Office still showed hearings, vote requests and platform nags for a seat that no longer existed (fixed). After both fixes the same career lost 2028, won a special election, then four general elections. (3) Uphill Ohio R comeback: lost 2028, special election, two terms, lost a House race, became county party chair, won another special election and a U.S. House seat. (4) Safe-seat Pennsylvania D, no climbing: 12 years, 46 story decisions, joined three caucuses, many bills became law.
**Honest findings / not done.** Out-of-office play is much better but each option is a menu pick; there is no ongoing dialogue with the chair or committee. NPC "intelligence" is the existing favour/whip/feud/leadership-challenge engine plus caucuses; NPCs do not yet pursue appointments or have personal agendas beyond ambition and issue. Special elections are House-only. Negotiation counteroffers are the M5 amendment system; commitments to caucuses are implicit (remembered votes), not explicit deals. A safe seat means almost no electoral tension (playtest 4 was an easy career). The bot's own bills often died in committee (laws 0 in two runs), which is a bot-skill effect but also shows that early legislation is slow. One 50-year NY seed (54) still reaches a runaway federal debt spiral because the congressional reckoning only trims 45% of non-defence spending; the debt tests use seed 55 and this is a known issue.

## Milestone 12 — UI/UX and graphical overhaul (done)
New files: `src/look.js` (procedural portraits), `src/ui2.css` (design system), `src/scenes.js` (procedural scene art), `src/menu.js` (menu, wizard, settings, shortcuts, focus-safe rendering).
- **Main menu** (Continue / New career / Load career / Settings / Exit; in-game: Resume / Save / Exit to main menu) over an animated night-Capitol scene. Load screen shows slot cards (portrait, office, date, approval) from `rpm<slot>` metadata (derived from the save for older slots).
- **Character creation**: 6 stages (Identity, Appearance, Beliefs, Background, Constituency, Summary) with a persistent live preview panel (`#pv`). Typing updates only `#pv`, so focus is never lost; option clicks toggle classes in place. Appearance: age, presentation, skin, face, eyes/eye colour, brows, nose, expression, 12 hairstyles, hair colour, facial hair, greying tendency, clothing/colour, glasses, accessories, backdrop; Randomize (keeps presentation) / Reset; a "through the years" strip shows how the face ages.
- **Portraits**: `lkSvg` draws layered SVG faces with shading, wrinkles and greying by age. The player's look is `G.me.app`, start age `me.age0` (ages one year per 4 quarters); NPC looks derive deterministically from their id (`lookOf`). Appearance rides in the save, export and import; old saves get a stable derived face. No save-version bump: new fields are optional.
- **Beliefs** replace the ideology slider: party, 5 explained identities per party + Custom, four dimensions (economy, social values, role of government, political style). They compose `me.ideo`, shift starting group goodwill (`grpOf`), and style changes loyalty/risk. **Independent affiliation is not simulated** (all seats, caucuses and primaries are two-party); the screen says so and offers "maverick" beliefs instead.
- **Constituency step**: compact map + dropdown, state economy (top industries, unemployment, poverty), urban/suburban/rural mix and the seat type; the exact district is drawn at career start (needs the seed-dependent world), stated honestly in the UI. Up to three platform promises are chosen in Background and become `G.plat`.
- **Bug fix**: the player's constituency now follows the office (`refreshDist` in congress.js): state district, congressional/senate district, statewide (governor/senator) or national; the original district is kept in `me.dst0` and restored if the player returns to the legislature; old saves are repaired on load.
- **Rendering**: `render()` snapshots and restores focus, caret, textarea text, scroll positions and window scroll; view fade only plays on tab change, drawers only slide in when newly opened. Unlabelled inputs (search boxes) are tracked by tag index.
- **Settings** (`rpsSet`): interface scale, fit large screens (auto-zoom above 1920px wide), text size, animations, reduce motion, fullscreen, pop-up notices, and what interrupts multi-quarter advances (urgent only vs any new inbox item). Audio is not implemented and says so. **Shortcuts**: 1-9/0 tabs, [ ] prev/next, N quarter, Y year, M save drawer, H help, `,` settings, F fullscreen, Esc closes panels or opens the game menu (never fires while typing).
- **Presentation**: scene banners (office window onto the Capitol, chamber, courtroom with justices, campaign HQ, press, ceremony, crisis, people wall) on Office/Chamber/Executive/Courts/Elections/Stories/People; bill-signing/achievement cards open with a ceremony/HQ/crisis scene; election night opens with a studio scene.
- Design system in `ui2.css`: tokens, buttons, inputs, custom range/select/checkbox, scrollbars, tooltips, tables, toggles, option cards, swatches, dossier card, responsive breakpoints (usable at 1280x720, comfortable at 1920x1080 and 2560x1600).
- Tests: `tests/m12.test.js` (13 tests incl. appearance persistence/aging, wizard behaviour, hostile names, menu/load/exit, settings, shortcuts, constituency regression). Tools: `tools/qa-m12.js` (23+ browser interaction checks at any resolution), `shots-wizard.js`, `shots-after.js`, `scenes-sheet.js`, `faces.js`. Before/after screenshots in `qa/screenshots/m12/`.
- Honest findings / still open: many older screens (Drafting, Laws, Economy, Nation) keep the old dense layout with only restyled controls; scene art is stylised and abstract rather than detailed; portrait aging is subtle in small thumbnails; the in-game "Main menu" exits to a menu overlay (not a separate title state); a "Fit large screens" zoom relies on CSS `zoom` (Chrome/Edge/Safari/recent Firefox).

## Done (Milestone 13: political intelligence, autonomous world, refinement)
**First fixes.** (1) A running career can no longer be replaced silently: New career, Load and Import all ask first (`MN.v="ask"`, with Save-then-continue). (2) "New career" always makes a *fresh* random character (new face, gender, name, age, seed); "Reuse last character" is an explicit second button (`rpsLast`). (3) Reset appearance keeps the gender presentation. (4) The belief sliders are gone: 14 policy areas with five explained stances each (`src/beliefs.js`), identity presets (Progressive … Libertarian), and a live "who agrees with you" summary. (5) Description pass (a/an in district names, wizard wording, QA selectors). (6) Debt: no spiral in idle runs of 30-60 years on 6 seeds (peak 197% of GDP on seed 33, stabilised by congressional reckonings; typical 105-150%). Structural deficits of 3-11% of GDP persist, so debt stays above 100%: see Known issues. `tools/debt-probe.js`, test "fiscal: thirty idle years". (7) Screenshots live in `qa/screenshots/`; `node tools/package.js` builds the playable `dist/Republic/` (+ zip) with only `index.html` and `src/`.

**Beliefs (`src/beliefs.js`).** Every person has a position (-2 activist government ... +2 market/order) and a salience on 14 areas: taxation, spending, labour, health, housing, education, criminal justice, civil liberties, immigration, foreign policy, defence, environment, regulation, role of government. They are a pure function of stored fields (id hash, ideology, district archetype, populist/libertarian streaks), so a loaded game replays identically. Bills carry a push vector (`pvOf`); `V()` gets an explainable `beliefs` term; the player's wizard positions are `G.me.pos`. Two Democrats with the same label vote and legislate differently.

**Independents.** The wizard offers Independent (caucus with a party). An independent player skips the primary, appears as the independent candidate, and independents are now electable (`indT` rises with name recognition, organisation and disliked major-party candidates).

**Almanac (`src/almanac.js`, tab "History").** `G.al` is a persistent, bounded record (elections, laws, rulings, executive changes, crises, state politics, your milestones) with people links, importance weights, filters, search (typing never re-renders), per-state view, year-by-year table. Hooks: `alLaw`, `alCourt`, `alExec`, `alElect`, stories ending, governor elections, milestones.

**Autonomous states.** Each of the 49 other states has a legislature (`G.al.lg`, re-elected every two years with the national mood and the governor's record). Governors act on their own beliefs (`alAgenda`): they pick the area that matters most to them or their state's real problem, and a friendly legislature passes it, a hostile one blocks or forces a half-sized compromise. Laws change the state's real tax/spending/wage/regulation model (via `ap`). Culture-war areas without an economic lever move approval depending on the state's lean.

**Named legislators write their own bills.** `genBill` scores bill templates by the sponsor's beliefs (`b.ag` = signature area); cosponsors line up by agreement on that area (`worldTick`). **Currents** (`alBlocs`): coalitions of members who care about the same issue and share a stance, often across party lines. **Conversations** open with the most weighty real memory between you and the member (a vote, a caucus stand, a snub) and their record on the bill's subject (`ctxLines`).

**QA.** `tools/world-probe.js` (idle 30-year world), `tools/qa-m13.js` (Playwright: beliefs step, independent option, History tab, state panel, replace-career prompt), 12 new tests in `tests/m13.test.js`. Idle 30-year runs on seeds 5/8/12: 850-990 recorded events each, state legislatures end 16D/33R, 31D/18R and 24D/25R (no one-party collapse), unemployment 4.9-6.0%, federal debt 128-137% of GDP, state minimum wages ~28-33 (the same order as before M13; see Known issues). Found and fixed while probing: federal NPC bills reacted to the home state's wage, so a home-state repeal re-opened the need and federal raises ratcheted every state upward; "Wage Uniformity" bills now set a level (an inflation-indexed floor) instead of a stale delta that could push wages to $0.

## Done (Milestone 14, phase 1: substantive justice policy, autonomous state institutions)
**First fixes (all verified by tests).** (a) Governors no longer re-enact identically named criminal-justice laws: every state law is now a *real* law (`enact`) with a persistent record in the **lawbook** (`G.al.lb[state]`: title, sponsor, governor, vote, authority, who carries it out, who is affected, status, link to the engine law); the same law cannot be passed twice while it is in force, and an opposing law in the same area is repealed (`repealLaw`) to make way. (b) Symbolic legislation no longer touches approval: laws change approval only through what they do to the economy and justice outcomes (state-level approval stays 38-58% on 30-year runs). (c) The almanac keeps landmark entries forever: when the live record fills, the oldest landmarks move to a compact archive (`G.al.arc`, one short array each, 1,500 max) that History still searches. (d) The coalition cache is keyed by chamber, so an office change cannot show the wrong chamber's members. (e) **Save/load is now deterministic**: two real causes were fixed instead of widening the test - the loaded game kept a second copy of the player in a chamber (`relinkMe`), and `exInit()` silently invented a new agency head for any vacancy on load (consuming the random stream). The m6 test is strict again. (f) Federal NPC bills no longer re-file a law that is already in force, enacted in the last three years, or already in the pipeline (`recentTitles`); 30-year idle runs end with typical state minimum wages of $15-21 (floor $15), down from $28-34. Federal debt after 40 idle years is 124-235% of GDP across eight seeds (bounded by the existing reckoning mechanism; still not fixed for good, see known issues).

**Criminal justice (`src/justice.js`, state `s.jx`, Justice tab `src/justui.js`).** A causal chain per state: offender pool (shaped by poverty, unemployment, housing stress and past releases) -> violent / property / drug offences -> police clearance (officers per 1,000, funding) -> arrests -> courts (capacity, backlog, conviction rate) -> sentencing (prison share and length per category, mandatory minimums, diversion to treatment) -> prison population against beds (crowding forces early release and raises re-offending; new beds open after two years) -> releases and recidivism (rehabilitation funding per inmate) -> back into the pool. Outputs feed state costs, victimisation losses and investment, residents' sense of safety (mood), news and history. **Prevention, enforcement, sentencing and rehabilitation are different levers.** Provisions: `jus` (police / courts / rehabilitation / prevention funding), `prison` (build or close beds), `sent` (longer or shorter sentences by category), `mand` (mandatory minimums), `decrim` (decriminalise possession), `divert` (drug courts and treatment). They parse from plain text ("Hire 1,500 police officers", "Divert non-violent drug cases to drug courts and treatment"), are validated, analysed (bill impact message), and can be challenged in court (`CLB`). Federal justice bills are rejected (police and prisons are state and local); "legalize marijuana" is rejected with a reason because legal taxed sale is not modeled. Controlled experiments in `tests/m14.test.js` (identical seeds, one structural change): more police lowers violent crime and raises drug arrests; prevention plus rehabilitation lowers re-offending; harsh sentencing fills and crowds prisons and raises re-offending; new beds ease the crowding; decriminalisation plus diversion shrinks drug cases and prison numbers.

**Autonomous state institutions (`src/almanac.js`).** Each state legislature has two persistent people, a Speaker and a minority leader (`sxPerson`, ids from 50000). When control flips the old Speaker *becomes* the minority leader; leaders sometimes step aside, usually to run for Congress (`comebacks`). In divided government the opposing Speaker may move a bill of their own; the governor signs, vetoes, or is overridden at two thirds. Governors and Speakers choose what to pass from their own beliefs and what is going wrong in the state (a crime wave, empty reserves, high rents). Bills have recorded votes (both chambers combined, by party and how moderate the bill is), a lawbook entry, and a news and history line. A legislature that has just flipped repeals the other party's laws one at a time. Areas the game has no lever for (civil liberties, immigration, foreign policy, defence, environment) become **non-binding resolutions** and are labelled so in the lawbook; they never touch approval or the economy. Background legislation in the 49 other states is now enacted through `enact` too (no more silent parameter changes). NPC bill templates for crime ("Safe Streets Act", "Justice Reinvestment Act") are chosen by the sponsor's beliefs and by real conditions (rising violent crime, crowded prisons).

**Presentation.** Justice tab: briefing (live numbers), crime and prison charts, laws in force, nine ready-to-draft levers sized for your state, and a ranked comparison of all 50 states. History > state panel: legislative leaders and the lawbook with votes and status.

## Done (Milestone 14, phase 2: electricity and the environment, institutional play)
**Fixes of the ten reproduced phase-1 issues** (each has a regression test in `tests/m14.test.js`): courts/prison admissions now come from per-category processed cases and convictions; marijuana- or cocaine-specific decriminalisation is substance-scoped; diversion targets only the named categories; city/county-targeted provisions are rejected, never silently statewide; sentences for several categories are all applied; zero-unit prison construction is rejected; mandatory-minimum repeal needs a rule that is really in force (`J.mm0`/`jxMM`); the almanac archive is durable (live 1,000, archive 6,000, then decade counts; History says so); prison capacity history is stored (`J.h` column 9); chart labels no longer overlap.

**Electricity grid (`src/energy.js`, state `s.en`, national fuel prices `G.nrg`, tab `src/energyui.js`).** Demand from households and industry (price-elastic) -> reserve margin (firm capacity vs weather-driven peak) -> dispatch (must-run nuclear/hydro, wind and solar with curtailment, coal vs gas by fuel and carbon cost, imports) -> emissions, air quality and health damage -> cost of service -> rates set through **rate cases** (the fuel clause moves at once, capital and wires only after a case) -> household bills (affordability, `X.co`), industrial margins (`ix` into econ.js), investment and outages. New plants are **projects** (permit -> build -> run) with delay, community opposition, lawsuits, cost overruns, a nuclear workforce constraint and financing that depends on the utility's credit; utility plants join the rate base, state-owned plants are paid from the state ledger (`E.dc`). Policies (`ecredit`, `ctax`, `erps`, `estd`, `epermit`, `egrid`, `eeff`, `eenv`, `erate`, `eplant`) change incentives and rules, never capacity directly. **Jurisdiction:** states authorise plants, set rates and permits; Congress can tax, subsidise, set emissions rules and speed the federal (nuclear licensing) stage; federal items act through `s.enF`. Starting mixes and prices are rounded approximations of the real ones (`EMIX`, `EPR`); costs, build times and health coefficients are documented simulation assumptions in the file header.

**Institutions and stories (`energyui.js`).** Persistent people (`E.act`: utility CEO, commission chair who changes with the governor's party, consumer advocate, environmental director) with memories. Four stories from real conditions: **rate case** (testify, lobby, draft a cap; changes what the commission grants), **grid emergency** (pause retirements, demand response, imports, hardening, order new capacity), **plant dispute** (fast-track, community agreement, side with opponents; changes opposition/permit time), **employer demanding power** (special rate paid by other customers, new firm capacity, on-site generation incentive). The Energy tab has the briefing, generation chart, pipeline, organizations, rate cases, an interactive national map (five metrics) and ready drafts; bill analysis adds price, reserve and CO2 rows and explains lags (a plant cannot lower prices before it runs).

**Autonomous world.** Energy and environment are a real lever in every state (`ALT.env`; no longer a non-binding resolution). Other states' laws can now be **challenged in court** (`alChallenge`): claim strength (`CLB`) and whether the state's courts lean against the party that passed the law decide the ruling; struck laws are really repealed and the lawbook says why.

**Presentation.** Justice tab gains a "who runs it" panel (attorney general, courts, corrections, police). Electric grid chart text and map legends added.

## Milestone 15 — professional completion initiative (in progress)
Method change: research first (`docs/research/`), edit text to `docs/STYLE.md`, finish systems tracked in `docs/COMPLETION.md` (rules added to CLAUDE.md).
- **Roll calls:** every member is recorded as Yea, Nay, Present or Not Voting (`m.v` 1/0/2/3; `m.vr` rows keep all four; old 0/1 records still read). Federal chambers pass on a quorum and Yeas over Nays, state chambers need a majority of members elected; cloture 60 Yeas; override thresholds as researched. Attendance is deterministic (`hn`), rarer on close votes. The player can vote Present. All roll-call text uses Yea/Nay/Present/Not Voting.
- **Character creation:** name suggestions follow the chosen presentation (they crashed before); feminine/neutral/masculine starting looks (four each) that never touch skin, eyes or hair color, with every feature still editable; portraits show the presentation more clearly (face shape, brows, lashes, jaw).
- Tests: `tests/m15.test.js`. QA: `tools/qa-portraits.js` → `qa/screenshots/m15/`.
- **Core legislative career pass (second half of M15):** per-state override/passage thresholds (`OVR`, `PASSP`); federal overrides need a quorum; Senate tie-break only on a tie with a quorum; Present never satisfies a Nay (or Yea) promise and Not Voting forms no memory; the player's record is kept (800 roll calls, title, result, party unity) with lifetime totals for everyone; History tab gains "Your career" (votes, laws with measured results, allies and rivals, timeline); bills are named by what they do; duplicate filing refused; portraits: unique gradient ids (aging and colors were wrong), stronger aging, tighter crop, four new hairstyles; American English sweep (spelling, apostrophes, plurals, state names).
- Known gaps (see COMPLETION.md): basis of the two-thirds override states and every state's passage rule still "to verify"; readings, motions and calendars not modeled; wider text audit.

## Known issues (M14 phase 2)
- Environment is modeled as the power sector only: no transport, buildings, industry emissions, water, land or biodiversity; no storage, demand-side pricing, regional markets or interstate transmission siting; carbon price and standards apply to power only; one dominant regulated utility per state.
- Federal-state conflict over energy exists as jurisdiction rules and federal credits/prices, not yet as a story (no EPA rule dispute); the nuclear federal licensing stage is a delay parameter, not a separate agency.
- Other-state legislatures are still two named leaders plus vote counts: no individual rank-and-file members or factions yet; court challenges there are decided by a claim-and-lean formula without named judges or opinions.
- Healthcare, education, immigration, foreign affairs and civil liberties are still unmodeled as systems (next phases).
- The Energy tab's map and charts are national summaries; there is no per-plant map and no per-utility service territories.

## Known issues (M14)
- **Not done this phase:** healthcare, education, immigration/demographics, environment/energy, defence and foreign affairs, civil liberties are still the M8-M13 treatment (economic levers where they exist, non-binding resolutions in other states). Only criminal justice has a full causal system. These are the next phases, in this order of value: environment/energy, healthcare, education, immigration, foreign affairs, civil liberties.
- Other states' laws are now challenged in court (phase 2) but only by formula; a state's laws are also pruned from the engine once repealed.
- State legislators are two named leaders plus vote counts; there are no individual rank-and-file state members, committees or hearings.
- The justice model has no police misconduct, no private prisons, no parole boards or pardons, and no federal-state prison split. Rates are scaled to plausible US values per state, not real data.
- A governor's agenda is chosen once a year per state with 60% odds; unusually busy sessions are not modeled.

## Known issues (M13)
- Other states are simulated by their governor, legislature party and margin only: no individual state legislators, no state courts, no state-level ballot measures or interstate compacts. Governors do not (yet) run for the Senate or the presidency from their own state.
- Culture-war areas (crime, civil liberties, immigration, foreign policy, defence, environment) have no economic lever in the model; they affect approval and the record, not the economy.
- Endorsements and leadership contests still use the older ideology/faction logic; beliefs enter through `V()` votes, bill writing, cosponsor deals, and conversation openers.
- (fixed in M14) A loaded game used to drift from the same game played straight through.
- The federal debt stays above 100% of GDP in most long runs (structural deficits); congressional deals trim the worst cases but entitlement growth is not reformed.
- State minimum wages still rise faster than inflation in long idle games (own-state increases are capped at $14; federal increases are not).

## Known issues
- (M11, revisited in M13) The NY seed-54 debt spiral no longer reproduces; long runs plateau at 105-197% of GDP.
- (M11) Special elections cover state House seats only; NPC appointments and agendas are not modelled beyond ambition.
- Parser is still keyword/regex based; only the listed mechanisms exist (no deductions, rebates, phase-ins, wage indexing, non-income brackets, more groups).
- Mechanisms through your bills apply to your home state; other states now legislate on their own through `alAgenda` (M13), but only by governor and party legislature. Legacy "means-tested" without a cutoff still uses the old welfare flag.
- Income distribution (lognormal), group tax-base shares and grant asset effects are approximations (marked ◐).
- Balanced-budget rationing slows programs but does not repeal them.
- Apportionment and electoral votes are fixed at game start (no census/redistricting); House districts are abstract, not mapped.
- Federal laws are applied to all 50 states; other states’ own laws are not simulated through chambers.
- Economy (M8): some states sit at the unemployment floor (~2.2%) for long spells (CA/NY); home-state NPC law spam strongly shapes the home economy; states run structural deficits from aging health costs; inflation drifts a little under 2% in long runs; federal revenue share can creep to ~22% through deficit deals; no monetary union/currency, no stock market, no household debt stock, no international partners modelled individually.
- Conference averages numeric fields; the Senate has no holds, amendments from the floor, or unanimous-consent; committees are six fixed topics.
- Executive/courts: no vice-president selection, no impeachment, no legislative term limits; the Senate appointee for a seat the player vacates is not party-adjusted; justices are replaced only by retirement/death; lower-court judges are generic benches.
- UI: charts are sparse early in a game; hemicycle spacing is approximate; portraits are stylised; the parser rejects "spend $X over N years" for ordinary spending.
- Office layer: factions/groups are fixed lists (6 factions, 8 groups); NPC-to-NPC deal-making is not simulated; inbox text is templated so long games will repeat phrasing; no Senate holds or floor amendments yet.

- Elections: other states' governors/legislatures and non-home state races are not simulated individually (presidential outsiders are generated); the player cannot yet bid explicitly for committee chair/party leader (rank is shown and decided by `organize`); debates are one event per cycle; no runoffs, ranked choice or redistricting; independents cannot be NPC incumbents' primary losers in seat races.

- Stories (M9): story variety in years 1-4 is limited (corruption/site/housing dominate); only home-state stories offer decisions; outlet coverage is templated; no multi-state coalitions among NPC governors beyond the federal-grant dispute.

- M10: not done — autonomous NPC coalitions/agendas beyond the existing world tick, smarter opposition, richer conversation/negotiation text, distinct tutorials per office, accessibility pass. Browser storage (~5 MB) can fill after ~40 simulated years (a 50-year save is ~4.5 MB); the game now warns and points to Export.

## Milestones
1. ~~Parser v2~~ (done).
2. ~~Policy mechanisms, laws, export/import~~ (done).
3. ~~Congress & Senate, committees, filibuster~~ (done).
4. ~~Courts (judicial review), agencies, executive orders~~ (done in Milestone 7).
5. ~~Politicians v2: careers, primaries~~ (done); still open: more parties, scandal depth.
6. ~~Interconnected economy v2: federal budget, debt, trade, sectors~~ (done in Milestone 8).
7. ~~Primaries, campaigns, polling, careers~~ (done in Milestone 6); still open: districts/redistricting, runoffs, ranked choice.
8. Modern graphics: SVG/canvas US map, charts, animations, themes.


## Milestone 16: interaction design (2026-12)
- Story decisions: `sxStatus(s)` is the single source of truth for every button, banner and case page (decide / read / wait / outcome). "Decide" appears only when a live ask has an available option; `sxTick` clears stale `pend`.
- Candidacy: `src/candidacy.js` replaces the run-for dropdown (office cards, `legal(k)`, `viab(k)`, `avail(k)`, dates, declaration with confirmation, `sound(k)`). `ready()` is now a readiness report only; `eligP()` (law) is the only gate in `setRun`/`ensureCamp`. `G.exp` (optional) stores the last party sounding. Save version unchanged (11).
- Header shows "Independent, caucuses with ..." for independents. Energy shows an opening grid report on day one. Voting record is searchable (`vrList`, in-place update).
- Tests: `tests/m16.test.js`, `tests/m16c.test.js`. QA: `tools/qa-candidacy.js`, `tools/audit-m16.js`.
- Known gaps: state-specific filing and resign-to-run rules are simplified; legislative readings/motions/calendars still open (see docs/COMPLETION.md).

## Milestone 17: completing the legislative, federal and fiscal systems (2026-12)
- Independent reviewer corrections integrated (candidacy previews no longer create people or consume `rnd()`; the player's real chamber, Nebraska's unicameral legislature, filing deadline on every switch). Tests in `tests/completion-review.test.js`.
- House floor: suspension of the rules vs special rule (`fpath`, `suspOK`); readings language for state chambers. Research updated.
- Immigration (`PROV.immig`, `G.F.imm`, `G.n.im`) and defense (`PROV.defense`) are federal laws; `src/foreign.js` adds readiness, allied confidence, world tension and presidential crisis stories (`STY.frc`), all driven by hashes of a per-game seed (no random-stream use).
- Fiscal robustness: 50 idle years could end at 680% debt; Congress now raises taxes further as debt grows and a crisis trims entitlements (`fedOut`, `fedPolitics`). Tests on the formerly spiraling seeds.
- Fixed: primary loss in an early round crashed; stress test corrupted the live game; Energy map before the first quarter; two narrow-screen overflows.
- Tools: `tools/soak.js` (many careers, every tab rendered, invariants), `tools/audit-m16.js`.
- Still open (see docs/COMPLETION.md): Senate unanimous-consent passage and holds, named foreign powers and war powers, federal health insurance, deeper constituent casework, party conventions, text audit of every string.
- Soak lint (`tools/soak.js`, also `CFG=ST,P,SEED` replays one career) found and fixed: a candidate seated in two seats of one chamber (player contests now substitute a newcomer when the winner already won another seat), amendments pushing a minimum-wage level below the legal floor, "1 promises/quarters" plurals (`cnt()`), a deficit printed as "$-6 each".

## UI completion pass (2026-12)
- Contrast, tooltips (`#tip`, `data-t`), grouped navigation and top-bar chips (`chip`, `slotPips`), new scene art (`sceneArt2/3`), improved portraits, labeled trust meters (`rbar`/`.rb2`), Poll Watch (`src/pollwatch.js`), a real citizen/organizer start (`citizenStart`, `vCit`, `STY.out` options door/meet/fund), a structured searchable guide (`src/help.js`), first-day checklist (`fdOK`). Styles live in `src/ui3.css` (linked last).
- Tests: `tests/ui18.test.js`. QA: `tools/qa-ui.js`, `tools/qa-citizen.js`, `tools/contrast.js`. Findings and fixes: `docs/UI-AUDIT.md`.
- Still open: a full graphical playthrough of a citizen career through election; more guide topics as systems grow; further portrait refinement.

## Citizen path, opinion model, Poll Watch, portraits, encyclopedia (2026-12)
- Opinion model (`src/polling.js`): name recognition, favorability (among those who know you), job approval (office holders only) and ballot support are separate; a citizen is no longer at 50%. Published polls carry pollster, sample, margin of error and house effect; race ratings use the two-party gap. State `G.pw` is optional (no save bump). Research: `docs/research/polling.md`.
- Citizen arc (`src/grassroots.js`): local fights, county party chair, oppo research, petition (100 signatures, `legal('seat')` reports it), forum, endorsements, `grSworn()` on taking office. Grassroots work adds to `fame()` and the Experience term in `contest.js`.
- Portraits (`src/paint.js`): new painter behind `lkSvg`; flat renderer kept as `lkSvgFlat`.
- Encyclopedia (`src/encyc.js`): new categories (citizen path, polls, procedure) and worked examples.
- Fixes: loading a save no longer overwrote `G.ex.ch` (a stale transition marker made the load/save round trip differ and could skip a change of governor); open campaign offers expire on election night; `a/an` in special-election text; reviewer corrections integrated.
- Tests: `tests/grassroots.test.js`, `tests/paint.test.js`, `tests/encyc.test.js`, `tests/review-ui19.test.js`.
- Still open: more local-fight templates; head/jaw variety and expressions in portraits; crosstabs in Poll Watch.

## Quality audit pass (2026-12)
- Drafting rewritten (`src/drafting.js`): Bill Title field, stale-analysis guard, no bid use on analysis, rejected provisions need explicit acceptance, national costing for federal bills, saved drafts, practice desk for citizens. Draft globals: `TXT, TTL, TTLX, ICH, DR, DRC, DFID`; optional save fields `G.drafts`, `G.dfi`.
- Handbook: closed by default (`GOPEN`, `GMODE`; `openGuide()` is contextual help, `openGuide("welcome",0)` is the plain index). New topics: time, walkthrough, troubleshooting; every `s-*` screen topic rewritten.
- Polling: `pwRace()` returns office, year, constituency, phase and `rk` (race key); `pwBallot().field` lists every candidate; `G.pw` entries carry `rk/yr/ph/sc/f`; `mainOpp` handles independents; the player is never their own opponent.
- Calendars: `src/calendar.js` (new module, after congress.js). `G.cal=1` for new games. Odd-year states are a documented limitation. Ballot access per state in `CAL_BAL`; community-petition names are `gr.cs`, candidate signatures `gr.sig`.
- Art: new title scene in `skySvg`; main menu button renamed "Save and quit".
- Tests: `tests/calendar.test.js`, additions to `drafting`, `grassroots`, `ui18`, `m12`, `congress`, `m14` (the justice counterfactual test pins the original calendar so its chaotic seeds stay comparable).
- Still open (carried into the next pass): verification of calendar and ballot-access tables, portrait realism, more gameplay between elections, opposition moments.

## Audit 4 (2026-12, second reviewer report)
- Drafting: `dfSplit` no longer clears a pasted "Title:" on later calls; an analysis stamps `ctx` (`dfCtx`: quarter, home state, office, bill counter, laws in force) and expires with time or law changes (`dfFresh = dfSame && dfTimeOk`); `dfReset()` runs in `newGame` and `loadText` so unsaved text, title, chamber, candidacy and story selections never leak between careers.
- Executive authority: `exCan(level, what)` guards `xOrder`, `xRevoke`, `xFire`, `xNom`, `xNomAll`, `bSet`, `bSubmit`, `bAccept`; `exAct` expires a stale inbox decision when the player no longer holds that level's office.
- Filing: `balOf(state, office)` data per office (`CAL_BA`, `CAL_BAD`), `balRoute`/`balFile` in candidacy.js; the fee is deducted from `G.cash` when a campaign is opened (`C.fee`, `C.pty` for any shortfall covered by the party committee for established candidates; first-time citizens must qualify themselves).
- Not seeking re-election: `G.me.nr = {yr, q}` names the election; `seatYr()`, `sitOut(yr)`, honored by `kindFor` and `elect`; cleared only when that election has passed or the player declares again. Optional field, no save-version change.
- Odd-year elections: `calOdd`, patterns `o`, `o3`, `o1`; `NEXTY()` returns an odd year for KY, LA, MS, NJ and VA when a state election falls in it; `elect(yr)` runs state-only elections in odd years.
- Portraits: nose modelling (bridge shadows, wings, tip highlight) and smaller, shaped lips with a cupid's bow and a teeth hint for smiles.
- Tests: `tests/audit4.test.js` (13), additions to `tests/drafting.test.js`. QA: `tools/qa-odd.js`.
- Still open: verify the placeholder ballot-access and calendar cells; hairlines and portrait anatomy are still a stylised painting, not photoreal; gameplay between elections; opposition and negotiation moments.

## Gameplay redesign: the crew (2026-12, third reviewer report)
- Problem: a six-year citizen career was the same four chores every quarter (doors, meetings, fundraisers, petitions) and lost three primaries. Routine work is now delegated and the player's slots are kept for decisions.
- `src/crew.js` (state `G.me.crew`, optional field, no save bump): named persistent **leaders** (ids from 50000, skill/loyalty/ambition/fatigue) run four standing programs (canvass, finance, press, coalition) every quarter without slots (`crewTick`, called from `sxTick0` on the story stream). Hiring is a 1-slot choice among three candidates per offer (veteran, friend, rising organizer); the number of programs follows the volunteer organization (`crewMax`). Yields feed the same `ooC/ooOrg/cash/signature` model as manual work; they fall with fatigue and when the organization is stretched. Canvass leaders also collect petition signatures.
- Decisions (`STY.crw`): burn-out, feuds, ambition (campaign manager or run for local office), poaching by the rival, a public attack by the rival, local meetings (go yourself or send a leader), and the rival's arrival. Ignored leaders lose loyalty and leave.
- The rival organizer (`crewRival`, `crewRivTick`, `crewRivalEnter` in `ensureCamp`): a persistent person who grows over time and files against the player in the primary once strong enough; meeting them early can soften the contest.
- `STY.out` no longer offers doors/house meetings when a canvass leader exists, or fundraisers when a finance leader exists. The desk shows "Your crew" (`crewH`). Guide topic `crew`.
- Balance check (`node tools/crewsim.js 8`): manual and crew careers win the same share of races (3 of 8) but the crew career involves about twice as many consequential decisions; delegation does not make elections easier.
- Tests: `tests/crew.test.js` (10).

## Corrections integration and project/story polish (2026-12)
- Independent corrections (ChatGPT zip) applied: crew productivity cannot go negative when fatigue is high (`crewQuarter`), the rival organizer is relinked to the canonical campaign identity on load (`campInit`), citizen office/banner use `pwNid()` like the header. Tests: `tests/review-crew.test.js`.
- `src/projects.js`: **sustained community projects** (`STY.prj`): permits, money, opposition, opening; each choice changes the odds (`d.q`), crew leaders do their part without slots, the incumbent can share or lose credit; success is recorded as a moment, a chronicle entry and an almanac line; failure stalls and costs a little. Replaces the one-click project. Tests: `tests/projects.test.js` (incl. a statistical check that hard work opens more projects than shortcuts).
- Objections on ideology are now direction-aware and varied (`objOf`); the canned "simply goes further" line is gone. Tests: `tests/polish20.test.js`.
- Decision cards can group options (`o.g`, `sxOptsH`); the out-of-office menu is grouped (Your base / Your crew / Your party / In the community / Rest); locked buttons keep a readable reason; the out card no longer logs "You let the moment pass" every quarter.
- Crew panel shows named offers with portraits and a Hire button (`crewHire`).
- Tools: `tools/fuzz.js` (random but legal behaviour across starts, states and parties; checks every screen each quarter), `tools/qa-crew.js`, `tools/crewsim.js`.
- Portraits: `tools/portraits/pack.py` converts renders to WebP; checkpoints in `assets/portraits_wip/` (not used by the game yet; the contact sheet has not been accepted).

### Session notes (fuzz with governors and Presidents)
- `tools/fuzz.js` now promotes some careers to governor or President, so executive, court and agency decisions are exercised. It found a crash: the "You missed the filing deadline" notice had no actions and broke the Office tab. `post()` now gives every inbox item at least one action (`Noted`) and an empty "why" is not drawn.
- The first-day briefing closes when the first quarter advances (it stayed open for years when the player skipped it).


## 2026-12-04: painted portraits integration, rivalries
- `src/pface.js` (painted portrait library: tag matching, age bands, `G.pf` for prominent people, creator picker, `ST.pf` setting), `assets/portraits/index.js` (empty until the library ships), `tools/package.js` copies `assets/`. Tests: `tests/pface.test.js`. Pipeline notes, licences and network access: `docs/research/portrait-ai.md`. Hugging Face hosts removed from the environment; generation runs offline (`HF_HUB_OFFLINE=1`).
- Rivalries (`STY.rvl`, `tests/rivalry.test.js`): replaces the old two-button rival notice (`rivalCheck` is now a no-op kept for old saves).
- Unfinished: library curation (men + `libC` bases, ageing variants, contact-sheet review), then `build_lib.py index`, screenshots of dossiers/creator at several sizes, `docs/COMPLETION.md` portrait row.

## 2026-12-04 (later): core gameplay directive, first batch
- ChatGPT findings fixed with tests: presidential results attribute each candidate's own electoral and popular votes (`ctLine`, `tests/rivalry.test.js`, `tests/m13.test.js`); duplicate bills are detected by the complete normalized provisions (`provSig`, `tests/dupbill.test.js`); a Governor's or President's request that becomes law is credited as the administration's accomplishment (`lawOf`, `tests/execcredit.test.js`); community-project memories record intentions at the decision and accomplishments only on success (`projects.js`, `tests/projectmemory.test.js`); "political capital" wording removed ("Reach out (1 slot)").
- Legislature: bills show a "Where it stands / Next step" panel (`pathOf`/`pathH`, `tests/pathh.test.js`): the blocker, the count, the objections members actually cite and the most useful move now.
- Executive distinctiveness (`tests/deskdeal.test.js`): the Executive tab opens with "Your legislative program" (`progH`: who controls each chamber, the leader and the relationship, pending requests with their blocker and next step, bills waiting for a signature). Signing or vetoing a legislator's bill is remembered by the sponsor (`deskTell`); an executive's version of a vote trade is a promise to sign (`k:"sign"` deals), kept or broken by the decision. The desk panel (`deskH`) shows the override margin per chamber, from the recorded roll calls.
- Still open in this stream: agenda setting (State of the State priorities), cabinet relevance to bills, implementation consequences, deeper coalition mechanics in committee.
- Platform for executives: `agendaOf` counts the administration's requests and the player's executive orders ("By order"), not only bills the player sponsors; orders mark the issue as attempted (`tests/execagenda.test.js`).
- Coalition view (`blocsOf`/`blocH`, `tests/blocs.test.js`) in the bill campaign panel; allies under fire (`STY.ald`, `tests/ally.test.js`), the positive counterpart of rivalries.
- Executive levers in the vote model (`tests/vetothreat.test.js`): an administration request carries an `executive` term in `V()` (the member's standing with the Governor or President); `vetoWarn` puts a veto threat on another member's bill (a slot; the executive's party weighs it through the `veto` term, the sponsor remembers it, and signing afterwards is recorded as backing down). The desk panel also reports the implementing department's performance and staffing.
- Bug found by the suite while adding these: `govTick` (other states' governors) retired a governor who had meanwhile become President, deleting the Presidency's `now` field. Fixed (`up` branch); `tests/ally.test.js` covers it. `tests/globals.test.js` now guards against two source files declaring the same global function (a `blocsOf` clash broke the contest engine).
- Annual address (`exAddress`, `tests/address.test.js`): each January an executive may name one priority (a slot). It raises `G.sal` for the issue (read by the `pressure` and `issue` vote terms) and a year later the press reports whether a request, order or law on it followed (`adrKept`).
- Portrait generation paused at the owner's request (about 60 of 100 bases made; they are in the build machine's scratch space and are not in the repository). Nothing in the game depends on them: with an empty library the drawn portraits are used. To resume, see `docs/research/portrait-ai.md`.

## Session note (Session 1, backlog pass)
- Fixed BL-001..010 and BL-018 (see `docs/BACKLOG.md` "Fixed"), plus the `elec.night` share above 100% (`shareOf` clamp). Regression tests in `tests/backlog.test.js`.
- Portrait loader: five age stages and permanent chosen identities (`src/pface.js`, `src/menu.js`, `docs/research/portrait-identity.md`). No art integrated; the SDXL review sheets on `art-review/local-gpu` are unapproved.
- Open: BL-011 (natural progression), BL-012 (repetition), BL-013..017 (accessibility, focus ring, tooltip, ticker, polish), BL-019..021.
- PR #32: all checks green on `ebc4a8f`; the merge itself was blocked by the permission classifier, so it needs the owner (or an allow rule).
- Root causes: BL-027 (rival/other-state seat mix-ups), BL-028 (`relinkMe` replaced the player's chamber-seat copy), BL-029 and BL-030 (stale-text false positives, real duplicates were already prevented) fixed with regression tests.
- NPC decision layer (`src/mind.js`): slices 1 and 2 done (ambition, plans, retirement, comebacks, rivalry-driven feuds, goal-driven favor trading). Next: scandal/vacancy/crisis reactions, governor agendas, cross-caucus coalitions.

## Session note (Session 1, engine integrity and political intelligence, 2026-12-05)
- QA run 47467074424 findings fixed at the root: `save.roundtrip` (the state-senate seat record was replaced by the live player object on load; `relinkMe` now keeps seats that carry `dist` or `cls`), duplicate NPC bills (`billDup` covers bills waiting for the executive and amended versions; a bill sent over is set aside when an identical bill already passed both chambers), governor term limits (per-state rule table in `campaign.js`: 13 none, nine lifetime, Virginia one, the rest two; `m.gn` counts wins; same rule for player, home governor, other states' governors), BL-026 (election prompts carry `yr` and expire with their election), BL-031/032. The QA check `pos.eligible` now asks the game for each state's cap.
- NPC decision layer slice 3: strategic challengers (`mdVuln`, `mdChallenger`), national mood in ambition, comebacks cached per quarter. Interest groups answer enacted laws (`grpLaw`, `grpJudge`). One autosave per advance (`nq`), a measured 18 % of tick time. Game state after 60 quarters is byte-identical before and after the speedups (checked with md5 of `G` on two seeds).
- Tests that depended on chance were made controlled experiments (price comparison at 24 quarters; first seed that loses a House race; more seeds for grid stories; pooled governor approval).
- Open: BL-011 natural progression, BL-012 repetition remainder, BL-015, BL-017, BL-019, BL-020, BL-025; slice 4 of the decision layer (scandal and vacancy reactions, governor agendas, cross-caucus coalitions); a law-consequence ledger with unintended effects (docs/research/benchmarks.md).

## Session note (Session 1, continued, 2026-12-05)
- Owner directive adopted: `docs/OWNER-DIRECTIVE.md` on branch `chatgpt/permanent-project-handbook` (read, not copied, to avoid touching that branch). It makes owner approval of merges mandatory, so earlier "merge when green" practice is superseded: PRs are left open for the owner.
- BL-031b: NPC bills that committees amend into the same text are merged (`mergeTwins`); the last three `leg.duplicate-bills` repros are clean.
- Governors: Indiana, Oregon, Kentucky (one term out) and Montana, Wyoming (two terms out) are modeled with `GVGAP`/`m.gz`, for the player and every NPC (docs/research/candidacy.md has the sources).
- Decision layer slice 4: scandal vacancies are filled by appointment or promotion (`mdSucceed`); NPC governors' agendas respond to their own election prospects (`alMood`).
- Law-consequence ledger (History tab): jobs, poverty, housing, treasury, industries, groups and the voters' verdict at 2, 6 and 12 quarters.
- Open: crisis reactions and cross-caucus coalitions for NPCs; player-governor appointment decision; per-state governor-limit text for the remaining states; BL-011/012/015/017/019/020/025.

## Session note (Session 1, ledger and learning, branch `claude/ledger-gameplay`, 2026-12-05)
- PR #42 (`claude/engine-integrity-2`): CI green on `4a66ea7`, 687 of 687 tests pass locally; held for the owner's merge decision (OWNER-DIRECTIVE.md).
- Law ledger as a game system: verdict, gained/lost lists, household income fifths against other states, follow-up drafts (amend or repeal), colleagues' memories of the outcome. Guide text added (help.js).
- NPC sponsors remember failed bills and bring back narrower versions (about 11 % of NPC bills); tests in tests/mind.test.js.
- Open: crisis reactions, cross-caucus coalitions, player governor appointment decision, ledger for NPC-enacted laws, opponents using a backfiring law in campaigns.

- Core loop (priority 4, first slice): opposition whipping on a bill is now one open inbox item per bill that counts the pressure (instead of one new prompt per quarter) and offers 'Talk to <target>' (opens the negotiation conversation). Tests in tests/mind.test.js. Still repetitive and to be reworked: federal-dispute prompts ('Dispute with Washington over housing grants'), failed-bill prompts, group asks.
- Core loop slice 2: story 'Wait' mutes the same stage for three quarters (`sxMuted`, `s.mute`); whip notices are not re-posted for a bill within eight quarters of an answered one. 40-quarter legislator career inbox: 57 → 34 items. Verified: npm test 701/701, qa quick 0 findings, CI green on cb9e88b.

- BL-100 relationships (PR on `claude/careers-relationships`): `src/alliance.js` adds the cumulative/consecutive service record (`svTick`; `me.sv`), co-sponsorship (`b.cos`, V term `cosTerm`), mentorship/protégés (`me.al`), cross-party record and defeat fade as contest terms, and the endorsement slate (`wrSlate`, now from every chamber and the governors). Measured cause of the 84 -> 5 -> 0 ally collapse in the governor career: votes and favors have half-lives of 10-12 quarters and a governor has no chamber to renew them. Fix: leaving a chamber converts working ties into `bond` memories (half-life 80 quarters); `wrTies/wrReach/wrRound` keep the national network warm for a slot; executives receive summit, delegation and campaign-appearance asks (`wrAsk`). Tests in `tests/alliance.test.js`.
- BL-036/037: evidence gates reactions. `lgStory` returns an "Inconclusive" verdict when evidence is thin; `lgRemember`/`mdVuln`/`grpJudge`/`lawReview` scale by `lgConf`; this also clears `law.ledger-null`. Failed NPC bills are refiled by identified cause (`failCause`/`refiles`).
- Executive relinking: after a governor's election `setExec` now installs the player object itself; the earlier partial copy diverged from a reload in term-gap marks (`gz`), a latent term-limit difference, so the 33 save/load field differences were not all harmless. Regression test in `tests/alliance.test.js`.

## Session note (Freebuff, integrated candidate: packed saves restored, honest benchmark, 2026-12-05)
Benchmarked this branch against the pinned baselines `7615eed` and `a1d5240` with the same harness (`tools/perf-browser.js`, 200 quarters, OH/D/42), two interleaved passes. The first result looked like a 65 ms/quarter win (55-59 ms). It was not: `index.html` no longer loaded `src/pack.js`, `sv()` wrote plain JSON, and the q200 save (6.19 MB) was refused by localStorage - `rpsA` held 0 characters and `SVWARN` had fired. The "gain" was a save that fails immediately; a long career could no longer autosave in the default configuration.
Fixed on this branch:
- `src/pack.js` restored and loaded after `util.js`; `sv()` stores packed text from `SAVE_PACK_AT` up; `ld()`, `mnLoad()` and `slotMeta()` read through `slotRaw`/`slotText`; plain JSON still loads.
- `tests/pack.test.js` and `tests/packhard.test.js` restored, with the autosave test ported to this branch's `SVWARN`/`SVFAIL` contract.
- `tools/qa/lab/longcareer.js` reports the bytes actually stored, and the quota test sizes its simulated quota below the packed save so the failure path is still exercised.
Measured after the fix (interleaved, same harness): quarter p50 106.5-112.9 ms vs 120.9-122.4 (`7615eed`) and 115.5-121.6 (`a1d5240`); `render` 5.3-5.5 ms vs 17.4-19.3 ms (the painted Office banner is 663 DOM nodes instead of 3,795); `save` 85.5-93.0 ms and `tick` 14.5-15.1 ms, unchanged. q200 autosave is 984,880 characters and round-trips with no warning. p95 is worse (239-240 ms vs 159-209 ms): the first packed save at the 1.5 MB threshold is the spike, not investigated further.
No duplicate rendering: 17 player actions each call `render()` exactly once (same on `7615eed`). Dead declarations verified with a substring scan but not deleted, because this branch is under active edit: `profileOf`, `posGap`, `posDist`, `balNeed`, `balOk`, `campCal`, `me0`, `ctMootAll`, `sceneSvg`, `grDone`, `chambersMine`, `isPacked`, `pwJobTxt`, `gameplayStageH`. `swp()` (switch party) has no control anywhere - that is missing functionality, not dead code.
Pre-existing and not introduced here: `tests/review-crew.test.js` "citizen office, banner and active campaign use the same recognition value" and `tests/ui18.test.js` "the desk of a citizen renders..." fail on a clean `fb9ff15` checkout (both assert Office banner markup the visual pass replaced). This branch: 795 of 797 pass.

### Rebased onto `50dfb7b` (current `chatgpt/integrated-alpha`), branch `freebuff/alpha-storage-pack-v2`
The integration branch moved seven commits while this was measured; the missing codec is still missing on its head, so the fix was replayed there. Conflicts: `src/menu.js` only.
Same harness, 200 quarters OH/D/42, one interleaved pass of each tree (the machine was busy, so these are ranges, not a ranking): head `50dfb7b` p50 62.5/78.6 ms with `save` 37.2/48.6 (the refused write), head + fix p50 138.6/152.3 with `save` 113.0/120.8, `a1d5240` p50 120.0/166.0 with `save` 86.6/119.3, `7615eed` p50 128.8/115.8 with `save` 93.8/84.3.
What survives the noise: `render` is 6.8-7.3 ms on the head against 17.3-23.5 ms on the baselines (the painted banner), `tick` is 2-4 ms slower on the head (its newer systems), and the end-to-end quarter is inside the noise band against `a1d5240` once the save actually writes. Payload is comparable (`a1d5240` q200: 6,400,498 plain / 994,045 packed; head: 6,193,649 / 984,880), so the saved state did not grow. The head's own q200 autosave is 984,880 characters, 16% of a 5 MB quota, and reloads.
Full suite on this rebased branch: 797 of 797, including the two Office-banner tests that fail on `fb9ff15` (their newer commits fixed them).

## Session note (Freebuff, political intelligence, branch `freebuff/political-intelligence`, 2026-12-06)
- Audited why the automated career's legislation failed. Two causes, one agent one game. Agent: the script filed bills
  whose committee chair would never schedule a hearing and then refiled the same text (dominant `b.why` = `stall`). Game:
  the calendar gate read momentum, which decays 40% a quarter, so a bill its committee had just reported 32-1 with 74 of
  99 members leaning Yea was called abandoned two quarters later.
- `src/congress.js` / `src/office.js`: pressing a bill (meeting the chair, amendment, public campaign, reintroduction) sets
  `b.pressed`, which does not decay; the leader's urgency test and the chair's "not pressed lately" gate use it. The idle
  bill still dies (`tests/office.test.js` invariant preserved; new test in `tests/political-intelligence.test.js`).
- `src/sim.js`: `ideo` falls back to 0 when a config omits `ix` instead of becoming NaN (it silently poisoned polls and
  every election for a whole career). Regression test added.
- `src/drafting.js`: "Before you file" panel on the drafting desk — committee, chair, whether that chair would schedule a
  hearing today, members leaning Yea vs needed. Read-only, uses `chairOK`/`V`, consumes nothing.
- New QA tooling (no game state edits): `tools/qa/lab/intel.js` (reads the chamber model before filing, targets persuadable
  members, learns from `b.why`), `career-audit.js`, `npc-audit.js`, `tools/qa/play/career-browser.js` (whole careers through
  the real interface), plus `strategist`/`strategist-citizen` in `tools/qa/play/strategies.js`.
- Measured (OH/D, seeds 3/8/12, 40 quarters): `strategist` 15 laws of 23 filed, 12/15 elections vs `legislator` 1 of 42,
  9/15; campaign cash 18-57 instead of 0. Browser: 24-quarter natural career, 2 laws, 3 wins, 332 actions, 0 errors; labelled
  controlled U.S. House career, 2 federal laws, 0 errors.
- NPC autonomy (48 quarters, player idle): 161 new NPC bills, 13 laws, 121 sponsors, 56 NPC-to-NPC deals. Open: NPC output in
  the U.S. House (1-2 laws per 12 years), favors almost never repaid (0 of 97), browser citizen start lost four races.
- Fixed a pre-existing test-harness bug: `tools/qa/lab/provenance.js` glued an absolute temp path onto ROOT (only failed when
  the temp directory was on another drive).
- Verified: `node --test tests/` 841/841; `node --test tests/political-intelligence.test.js` 10/10.

### Session note (Freebuff, political intelligence, second pass, 2026-12-06)
- Pressing a bill is now a two-quarter window (`b.pq`), not a permanent flag: a press buys the quarters in which a
  hearing or floor slot can be arranged, then it lapses. Older saves that carry only `b.pressed` keep the old behavior.
- NPC favors were keyed backwards (`{c: debtor, d: creditor}` searched as the mirror image), so 0 of 97 autonomous
  favors were ever repaid. Now: correct lookup, the sponsor's whip round starts with a debtor, a collection pass calls
  debts in on bills the creditor supports, and the roll call settles them (`favSettle`). A broken debt makes rivals,
  costs integrity and reaches the press. Measured: 381 debts made, 64 collected (17%), 5 broken over 3 seeds/48q;
  seed 8 NPC audit 34 repayments where it was 0.
- A bill that passed one chamber now gets a named carrier there (`carryPick`): a member who supports it, committee
  membership first, with a player choice among up to three. A committee carrier can talk a hostile chair into a
  hearing (`carryVouch`); one who is not on the committee cannot.
- The executive now names its price for a signature (`signAsk`/`signAct`): the cheapest amendment that moves the bill
  toward the executive, paid for in policy, honored by `execStep`, voided if the bill is rewritten. No conditional
  signature; a veto can still be overridden.
- Browser citizen career now wins office: the driver never bought field organization and never started community
  projects (its story choices matched prose, not actions). Seed 12: lost 2028, elected county party chair, lost 2030,
  won the seat 2032, re-elected 2034, 427 actions, 0 errors.
- New QA: `tools/qa/lab/favor-audit.js` (debt creation, collection, breakage per seed). Full suite 846/846.

## Political intelligence, session 3: congressional productivity (2026-12-06)

- Found the cause with a new probe, `tools/qa/lab/congress-funnel.js` (stages per chamber plus a cause for every
  death). Over two 10-year careers the U.S. House introduced 105 NPC bills and passed only 7 into law; the queue was
  never full, but 41% of filings were skipped because the same thirteen bill templates were already law or moving.
- Thirteen more bills (broadband, community schools, child care, small-business and sales-tax relief, rent
  stabilization, public-housing renewal, regulatory relief, border security, defense readiness, trade enforcement,
  open markets, legal immigration), each scored by the problem it answers in the real model. They form a **reservoir**:
  the original thirteen keep first claim and every shared random draw, so no seeded outcome elsewhere shifts; the wider
  set is used once the standing titles are all in force or moving. `genBill` also enforces jurisdiction (the `hard` set
  and a per-template federal/state tag) instead of only receiving it, which also closes the old fallback that could file
  a justice bill in Congress.
- The majority leader can now place the majority's own bill directly on the calendar after a chair refuses it twice,
  when a majority of the chamber supports it (Senate Rule XIV in practice; sources in the research note). The bill still
  has to win the floor and the leader still decides when it is called up. A minority bill is unaffected.
- Measured after: three 12-year careers produce 31 U.S. House laws (was 3.5 per 10-year career), 30 State House and 33
  State Senate laws; the Senate still kills House bills in committee or by filibuster under divided government.
- Full suite 850/850. Stored reference careers regenerated. One energy test's price comparison moved from 24 to 20
  quarters because the two seeded worlds were diverging through endogenous local legislation, not through the cap.
- Every bill that crosses chambers now gets a floor manager there, not only the player's: an NPC bill arriving in the
  Senate is taken up by its best-placed supporter (committee membership first), whose standing is what can win a hearing
  from a hostile chair. Seeds 8/12 over 12 years: Senate laws 7 → 12, with the full suite still green.
- Obstruction has a cost: a majority-party committee chair that holds up a bill most of the chamber supports loses
  standing with colleagues on its own side, and the chamber hears about it. One refusal costs nothing; a second does.

## Political intelligence, session 4: whipping the second chamber (2026-12-06)

- The floor manager now whips the chamber the bill passed into (`carryWhip`). Each quarter, before the leaders count, the
  member carrying a bill on the calendar asks up to two colleagues within reach of a yes, starting with anyone who owes
  them a favor. A commitment is stored in `b.cmt`, where every other vote commitment lives, so `V()` reads it like any
  other deal; a collected favor is marked and settled by the roll call itself (`favSettle`), and a member who refuses the
  ask keeps the debt. Deterministic (`hs`/`hn`), bounded to two asks per bill per quarter.
- The first version whipped at the floor vote and changed nothing: the leader had already decided the bill had the votes
  when it was scheduled. It now runs at the start of `procTick`, so the manager's commitments are in the tally the leader
  reads. A/B on the same seeds, 48 quarters, player idle:

  | seed | NPC laws without the whip | with the whip | of which U.S. House |
  |---|---|---|---|
  | 3 | 28 | 32 | 3 → 7 |
  | 8 | 42 | 39 | 13 → 16 |
  | 12 | 31 | 34 | 8 → 9 |

  Across the three careers: 101 → 105 laws, the U.S. House 24 → 32, the State Senate 33 → 36; the U.S. Senate moved
  against the trend (15 → 11) because its bottleneck is the filibuster and the companion rule, not floor whipping.
- Fixed a real attribution bug from the previous session: the obstruction record was written with `remember()`, which
  stores a member's memory of *the player*. Colleagues were therefore losing standing with the player because a committee
  chair had blocked a bill. The record now belongs to the chair (`m.bot`), the sore colleagues carry it in their own
  career record (`chron`), and `leadSc` and committee assignment weigh it (−2 per record for leadership, −2.5 for a
  chair), so a serial bottler can lose the leadership or the committee at the next election. Nothing is written to any
  member's memory of the player.
- Full suite 854/854, including two new tests (the whip round and its favor, and the obstruction record costing a
  leader the job) and a rewritten obstruction test that now asserts the player's standing is untouched.


## Political intelligence integration onto alpha (2026-12-06)

- Current alpha had none of the electoral-competition fixes: `recruitSeat`, `willRun`, `natTide` and `incHold` were missing
  from `src/contest.js`, so a first-time candidate was still placed against whichever seat had the nearest lean. Ported the
  electoral subset onto alpha (contest/campaign/candidacy/career) without the later legislative work; `mdVuln` already
  existed there.
- Same audit command on both trees: citizen strategies went from 5/12 and 4/15 elections (0 laws) to 10/12 and 11/14 (8
  laws), with a State House seat on every strategist seed. The browser career on seed 12 now wins in 2030, is re-elected in
  2032, loses the 2034 midterm and wins again in 2036, where alpha lost five straight races.
- The shifted election sequence exposed BL-004 on alpha: a first-chamber floor amendment left the filed text unchanged, so a
  second-chamber twin survived the companion rule. `afterPass` now compares the incoming bill's filing text as well.
  Alpha suite 865 pass, 0 fail.

- Integration defects QA-fde3cf / QA-59ac08 (2026-12-06, #113 head 1fb4e13; `docs/research/seat-and-bill-integrity.md`): the player's contested seat holder can no longer be moved up/appointed before the count (`contested()` in campaign.js, used by `nominee`/`mdChallenger`/`mdSucceed`); `applyContest` resolves the seat's current occupant (`seatNow`); `intro()` uses `liveTwin` like every other filing path; `mergeTwins` also consolidates the player's identical bills (the player's bill is never set aside for another sponsor's). Tests: `tests/seat-integrity.test.js and tests/bill-integrity.test.js`.
- Audited the real screen in Chromium for seven roles (private citizen, community organizer, state representative,
  state senator, governor, president, former officeholder). 162 enabled controls were clicked with the game state
  compared before and after: no dead handlers and no no-op controls. The defects were duplication and misdirection,
  not dead buttons.
- Found four competing accounts of the same work (hero count, story panel, "Needs your attention", executive strip),
  executive offices inheriting a legislator's desk, a former official shown job approval and a default 50% "word"
  score, a stale floor-vote offer after leaving the chamber (which `inboxAct` would have recorded), and two citizen
  task lists. See `docs/research/office-interface.md`.
- Rebuilt Office as one command center: a compact header, a single decision desk with one authoritative count
  (`officeWork`), responsibilities that follow the office held, the chief of staff briefing, agenda and standing,
  and a quieter right rail. The platform editor and long guidance collapse; the decisions do not.
- Guarded the stale-vote path in `inboxAct`: a player who no longer sits in the chamber gets an explanation and no
  vote is recorded.
- Added `tests/office-command.test.js` (10 tests: single count, signature counting, render purity across roles, role
  duties, executive numbers matching the model, stale-vote guard, single citizen path, honest unknowns, one page
  title, explained disabled controls).
- Tools: `tools/qa/office-audit.js` (click every control, classify the outcome, check disabled reasons, dialogs,
  quarter advance) and `tools/qa/office-shots.js` (seven roles at 1440x900, 390x844 and 140% text). `tools/audit-m16.js`
  now walks the portrait-first wizard; it reports no page errors, text defects or overflow.
- Results: 127 enabled controls across the seven roles, 0 no-op, 0 broken, 0 disabled without a reason; every dialog
  and drawer opened and closed; the quarter advance advanced every role. Evidence in `qa/screenshots/office/`.
  
- Known remaining: simultaneous platform-reminder stories still repeat the same explanatory paragraph (Stories copy),
  and the executive roles were reached with labeled controlled scenarios rather than a natural career to the White House.

- Office completion pass: role-aware briefings and attribution, honest desk notes, painted scene header, filtered press/history, non-decision stories on the desk, and a real keyboard contract in `tools/qa/office-audit.js` (70 checks). Full test suite, Office audit and screenshots at desktop/mobile/140% are green; details in `docs/research/office-interface.md`.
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

## Done (Milestone 2: policy mechanisms) — `src/policy.js`
Bugs fixed (each has a regression test): "ban rent increases above 3%" no longer becomes housing spending; sequential "to" levels now use the running value; the per-bill tax/wage/regulation limits are cumulative; income-specific taxes are real brackets (or rejected), never universal; group eligibility is real or rejected; the whip count uses the same bill id as the real vote.
- **Provision registry (`PROV`)**: every provision type declares parse hooks, validation, description, cost (`stat`), ideology (`lean`), per-quarter `tk`, `on/off` hooks, and a support level. Add a mechanism = add one `PROV.x` entry + a `PARSERS` function.
- **Enacted laws persist** (`state.laws`): each law has items that are pending → active → ended, with start/end quarters. Laws can be **repealed** ("Repeal the X Act", by title or type, optionally delayed), **amended** ("Amend the X Act to …" = repeal + replacement), and **expire** ("for 3 years", "expires in 5 years", "until 2032"). Undoing a provision reverses its effect (e.g. repealing a rent cap releases suppressed pressure). Optional "Title: …" first line names a bill. New **Laws** tab shows status and measured outcomes.
- **Mechanisms**: rent cap (limits rent growth, builds pent-up pressure, weakens supply), housing construction (build rate, 1-year lag, cost/speed depend on regulation, lowers housing costs), income-tax brackets (above/below thresholds via a lognormal income model, investment response), tax credits and exemptions (groups, income cutoffs, categories like groceries), targeted programs (benefits per recipient or total budget; groups seniors/veterans/children/students/disabled or income cutoffs; take-up ramps up; poverty relief counts only poor recipients), grants (term-limited spending plus a decaying capital asset).
- **Administration & outcomes**: programs carry admin overhead (counted in the budget); each item records spent, admin, revenue/forgone revenue, eligible vs enrolled, homes started/completed, suppressed rent pressure.
- **Support labels**: every provision is ● fully supported, ◐ partially supported (with a note), or listed as "Rejected" with a reason. Unsupported groups (farmers, women, immigrants, rural, teachers, small business…), deductions, rebates, phase-ins ("over N years" outside housing/grants), non-income thresholds are rejected.
- **Save files**: Export/Import buttons (JSON, works offline); save version 3 migrates v1/v2 saves (old scheduled provisions become a law).
- 39 automated tests.

## Done (Milestone 3: legislatures and Congress) — `src/congress.js`
- **Bugs fixed (with regression tests in `tests/regress3.test.js`)**: "Prohibit/Do not/Never…" negations are rejected instead of executed; monthly benefits are annualized; grocery exemptions naming income tax are rejected; income ranges ("between $X and $Y") are two-sided brackets; multiple eligibility groups are a union; zero-unit housing is rejected; expiring temporary tax changes restore the correct permanent rate.
- **Chambers**: state House and state Senate (independent members, leaders, committees, elections; Nebraska is unicameral), U.S. House (435, Huntington–Hill apportionment of the 2020 populations), U.S. Senate (100, two per state, three staggered classes). Electoral College is 538 including DC.
- **Persistent politicians** (id, party, ideology, ambition, loyalty, integrity, risk, years, cash, relationship with you, memory) with districts; leaders and six committees per chamber (chairs from the majority, ranking members from the minority; you can request seats).
- **Procedure** (one engine for state and federal bills): introduction and referral → hearing (chair can refuse) → markup (amendments, strikes, committee vote) → calendar (leader schedules; discharge petition) → floor roll call → other chamber → conference when versions differ → governor/President sign or veto → 2/3 override. U.S. Senate: filibuster, cloture (60), budget reconciliation with the Byrd rule (one per 4 quarters), VP tie-break.
- **Powers**: state officials (member, senator, governor) can only act in state chambers; U.S. Representatives/Senators only in their own federal chamber; governor and President send bills "by request" through a party leader. Federal laws apply to every state's economy; state laws to your state.
- **Careers**: federal elections on the real cycles (USH every 2 yrs, USS by class, state senate every 4); win a seat to move into Congress (your home-seat record stays).
- **History**: each bill keeps a dated event log and roll-call summaries explaining why it passed, stalled or died; the UI shows them with rebels per party.
- **Saves**: version 4 (v3 saves are migrated and get a fresh Congress).
- 66 automated tests (`tests/congress.test.js` covers the institutions).

## Done (Milestone 4: gameplay and immersion) — `src/office.js`, `src/screens.js`
- **Bugs fixed (regression tests in `tests/office.test.js`)**: resigning no longer leaves you voting in the State House (`seatSH`/`syncSeat`); "not running" ends your term instead of keeping the seat; state chambers use real sizes (`SIZES`, e.g. OH 99/33, CA 80/40, NH 400/24, NE unicameral 49); politicians keep a long decaying memory instead of three events; the old `meet()` trust button is gone (talking is a costed conversation with no automatic trust); bills cannot be enacted just by advancing time (hearing → markup → floor all need momentum, allies or votes); amendments change individual provisions (means test, audits, sunset, delay, strike, tax offset, earmark) instead of scaling numbers; resolved bills are archived (`G.done` + compact `G.arch`), not discarded; player/bill text in the Office screens is escaped.
- **Office tab**: inbox ("Needs your attention") with why-it-matters and options, calendar, constituent letters, interest-group asks, colleague requests, career/story items; routine business is handled automatically and never forces a click.
- **Relationships**: each politician has dated memories (`mem`: helped, betrayed, voted with/against you…) that decay; promises/commitments are tracked as deals (`G.dl`); kept words build your reputation, broken ones are remembered, gossip spreads to ~12% of members and groups.
- **Voting model** (`V`): ideology, party/faction (`FACS`), interest-group ties (`GROUPS`), district concerns, salience, authorship, trust, commitments, hearing testimony, rivalry and your public record, so every vote can be explained ("what it would take").
- **Conversations and negotiation**: talk to a swing member (1 capital) → they state objections, you can offer a fix amendment, a trade, a pledge, an endorsement or ask for a commitment; they can counter.
- **Hearings**: choose up to three witnesses (experts, affected groups, opponents); evidence comes from the projection model; testimony tilts members and raises objections that later conversations reference.
- **Stories**: scandals, rivals and leadership challenges grow from simulation events and persist across quarters; career moves (ambitious state legislators run for flipped seats).
- **Consequences**: failed bills hurt your record and can be refiled; enacted laws get a 6-quarter review against projections; unpopular policies and broken commitments move approval and endorsements.
- `SAVE_VER` 5 (v4 saves migrate; string memories become records). 86 automated tests.

## Done (Milestone 5: presentation, refinement and living world) — `src/art.js`, `src/world.js`, `src/mapdata.js`, rewritten `ui.js`/`screens.js`/`style.css`
- **Fixes (tests in `tests/m5.test.js`)**: toggling witnesses no longer raises momentum; negotiated fixes must improve the very term the politician objected to (audits no longer "fix" an unfunded-spending objection); `esc()` is idempotent; the 15-year simulation test is split into two parallel files (`sim15d/sim15r`), full suite ~25 s (was ~47 s) and the vote model `V` no longer builds explanation strings unless asked.
- **Political capital is gone.** Replaced by: a *schedule* of meeting slots (strangers cost a slot, people who trust you take your call, one meeting per member per quarter), an *office budget* (counsel fees for amendments, staff salaries, income by office), *staff* (more slots and more bills per quarter, paid from the budget), a *filing limit*, and *relationships* (a discharge petition costs the leader's goodwill). Saves are v6; v5 saves migrate.
- **Identity**: "Capitol dossier" look: dark slate chrome, brass accents, paper documents, serif display type, custom SVG icons, left rail navigation, status chips, bottom command bar, subtle animations, `?` help tooltips, a How-to-play drawer, toasts. System fonts only, fully offline.
- **Map**: accurate US map from US Census boundaries via us-atlas (ISC, `docs/us-atlas-LICENSE.txt`), simplified by `tools/buildmap.js` into `src/mapdata.js`; used for character creation, the Nation tab (relative colour scales), and elections.
- **Chamber**: SVG hemicycle with every member selectable; modes: party/wing, trust in you, likely vote on a bill.
- **People**: generated portraits (deterministic from member id), dossier drawer with bio, career timeline, traits, group ties, ally/feud, recent recorded floor votes and what they remember about you.
- **Office**: briefing memo, first-day card, platform (promises checked yearly), approval gauge and chart, calendar, staff and budget, Capitol buzz.
- **Drafting desk**: template chips, per-provision financial analysis, net budget effect, two-year projection table, live whip count and legislative history.
- **Negotiation** is a chat with portrait, stance meter and spoken choices.
- **Press**: three outlets (Ledger, Herald, Dispatch) frame events differently; opinion lines, notebook, ticker.
- **Opening**: map-based state choice, seven backgrounds with real effects (group standing and issue credibility in the vote model).
- **Living world** (`worldTick`): NPCs trade votes and owe favors that are repaid on later bills, the opposition whips against your bills (and you hear about it), rival members feud and vote against each other, all visible in the buzz and press.
- `tools/playtest.js` + `qa/screenshots/` + `qa/qa/screenshots/PLAYTEST_REPORT.md`. 102 tests.

## Done (Milestone 6: living careers, elections and campaigns) — `src/campaign.js`, `src/contest.js`, `src/career.js`, `src/hq.js`
- **Critical bug fixed:** presidential results used fixed spending (`sD:100,sR:100`), so money never changed any state. Every race (president included) now runs through one contest engine; money only matters through activities. Test: same seed, $0 vs $1M changes all 51 states, and a targeted state ad buy beats the same money spread nationally.
- **Persistent identities** (`campaign.js`): a politician keeps one id for life. Newcomers get new ids (seat ids are no longer reused). Defeated/retired people move to `G.pool` (resolved by `who()`), keeping memories, career log (`car`), rivalries and ambitions; they can return as comebacks, challenge incumbents, run for higher office. Governor and President are real people too (term limits, a governor who wins the presidency is replaced).
- **NPC elections** (`chamberRace`): incumbents retire, face named challengers (some are comebacks), open seats are decided in primaries that favour committed partisans; state legislators move up to Senate/House seats and are replaced by fresh appointees; news reports notable defeats, retirements and comebacks.
- **Contests** (`contest.js`): named candidates with strategy (attack / grassroots / front-runner / air war), strengths and weaknesses, per-contest campaign state (recognition, favorability, ad exposure, ground game, local presence by voter bloc, endorsements, debate). Vote model terms: name recognition, favorability, advertising, ground game, local presence, endorsements, local issues (record-based), debate, plus hidden late-decider/turnout/noise terms that are never shown in polls. Party primaries (presidential primaries run in three rounds with withdrawals); independents/third parties split the vote by ideology; a defeated primary candidate can petition as an independent.
- **Campaign HQ** (Elections tab, `hq.js`): fundraising, record ads vs contrast ads (backfire when the target has no real weakness), field work, appearances by voter bloc (cost schedule slots and count as missed days that opponents attack), town halls (reveal opponents and local issues), debate prep, endorsements (asked of real people, accepted or refused by relationship), hired staff with salaries (manager, pollster, field director, communications director), targeted battleground ad buys for the presidency. Exposure fades each quarter; recognition lasts. Opponents raise and spend on their own and attack. Polls carry a margin of error; the "what moved" list explains changes without revealing hidden terms.
- **Career ladder**: higher offices are gated by years served, laws actually enacted, colleagues in your party, standing with party leaders, a statewide/national profile (`ready()`); the HQ lists exactly what is missing. Accomplishments (`me.acc`, enacted laws) are kept apart from effort (`me.eff`, bills filed); ad credibility and platform promises use the difference. Leadership ranking inside your chamber is shown.
- **Election night**: precinct/state reporting animation, running totals, map for presidential nights, consequences, other results of the night. Losing office keeps your record; the winner is a named person who remembers you; `lost` counter and a comeback milestone.
- Calendar: filing deadline, primary, debate, election. Save version 7 (`MIGR[6]`); loading rebinds campaign candidates to canonical people.
- `tools/playtest-m6.js`, `qa/screenshots/m6/`, `qa/screenshots/m6/PLAYTEST_REPORT.md`. 126 tests.

## Done (Milestone 7: audit fixes, executive government, courts) — `src/exec.js`, `src/courts.js`, `src/govui.js`
**Audit fixes (all regression-tested in `tests/m7.test.js`, Part A):** NPC-only gov/pres races never include the player; ad stock decays once per quarter; vote shares are clamped and always sum to 100% (independents included); re-selecting the current campaign keeps progress and nominations; independents are persistent identities with caucus relationships (no forced D/R conversion); the Electoral College needs 270 and falls to contingent elections (House by state delegation); term limits, eligibility (age/office), incumbency and vacancy handling audited; weak assertions strengthened.
- **Executive** (`G.ex`, Executive tab): agencies with leaders, budgets, staffing, performance (performance changes program effectiveness in the economy); cabinet nominations → Senate hearings/confirmation, resignations, dismissals (all remembered by `remember()`); executive orders as enacted law items with legal authority from statutes / emergency powers / notice-and-comment / precedent; budget proposals, negotiation, continuing resolutions; disasters and emergencies (emergency powers lapse); oversight probes; state–federal disputes; briefings with real decisions. Distinct governor and president views (mansion / Oval Office).
- **Courts** (`G.ct`, Courts tab): state and federal benches, Supreme Court justices with persistent identities, philosophies and appointment histories; nominations and confirmation; cases arise from actually enacted laws and executive orders; injunction → trial → appeal → Supreme Court; each justice's vote is an explainable score (claim strength, ideology, deference, doctrine, precedent, argument fit); upholds, strikes or partly strikes specific provisions; precedent log; struck orders have consequences.
- Save version 8 (`MIGR[7]`), `exInit()/ctInit()` rebuild on load.
- **Natural playtest** (`tools/playtest-m7.js`, `qa/screenshots/m7/`, `qa/screenshots/m7/PLAYTEST_REPORT.md`): a bot plays through on-screen controls only (no injected state). Findings fixed: (1) nobody ever became a "friendly" colleague, so the ladder was unreachable by play — enacting your bill now warms its supporters and the ladder counts colleagues with relationship ≥ 8; (2) see report for the rest.

## Done (Milestone 8: interconnected economy and government finance) — `src/econ.js`, `src/macro.js`, `src/fiscal.js`, `src/econui.js`
**Bugs fixed first (regression tests in `tests/m8.test.js`):** (1) contractor wage orders no longer raise the universal minimum wage (separate `cmw`, only for ~public-contract workers); (2) repealing a law while it is enjoined cannot reactivate it; (3) overlapping injunctions are tracked per law and lift independently; (4) one budget per fiscal year (new proposals replace/close the open one); (5) expired orders stop applying; (6) shutdowns now cut staffing, build backlogs, lower agency performance, hit contractor/housing demand and cost back pay once they end (not just morale).
- **Cohort engine** (`econ.js`): 9 industries, 5 income fifths, 3 age groups, housing stock/rents/vacancy, poverty and hardship measures, migration, wages, labour supply, per-state unemployment with a NAIRU, taxes actually paid by households and firms (`ec.ft` is the exact per-capita federal tax by type: no double counting with the federal ledger).
- **National economy** (`macro.js`): demand gap, inflation, supply/financial/global shocks, an independent **Federal Reserve** (persistent chair with hawk/dove lean and a 4-year term; the President only nominates), Taylor-type rule, mortgage rate = policy rate + 2.2 + term premium, bank capital → credit, tariffs with partner retaliation, recessions/recoveries.
- **Federal finances** (`fiscal.js`, `G.F`): revenue by type from real tax bases + customs; outlays Social Security, Medicare, grants, defense, other mandatory (incl. unemployment insurance), nondefense, interest, policy items, shutdown back pay; debt, average interest, term premium feeding mortgage rates; NPC politics (stopgaps, shutdowns under divided government, deficit-reduction deals, tax cuts when debt is low); NPC bills are braked when deficits are large.
- **Federal laws**: bills titled "[Federal]" route taxes to `ftx`, spending to grants `fg`, per-capita costs to `fx`; tariffs are a federal-only provision/executive order. The bill analyser shows effects by income fifth and industry, a federal cost line and an **uncertainty range** (cheaper/dearer case); the budget screen shows the federal or state fiscal consequence of your requests.
- **Economy tab** (Nation / State / Federal sub-views): charts of growth, unemployment, inflation, rates, deficit/debt, income fifths, industries, hardship map; a quarterly briefing; **news and inbox items generated from real developments** (layoffs, booms, housing surge, tariff retaliation, shutdowns, Fed moves, deficit/debt milestones, jobless claims, real pay); constituents lobby you with pledges/visits.
- Save version 9 (`MIGR[8]` initialises macro/fiscal/engine state on load).
- **Tests** (171 pass): bug regressions, federal routing, accounting identities, 10/30/50-year stability on OH/CA/TX/NY, extreme policies, same-seed counterfactuals (tariffs, Fed lean, tax cuts), v8 save migration, UI render. Playtest: `tools/playtest-m8*.js`, `qa/screenshots/m8/`.
- **Assumptions.** *Real baseline (rounded ~2025):* federal revenue ~17% of GDP, outlays ~23%, deficit ~6%, debt ~97% of GDP, average interest ~3%, Social Security/Medicare/defense shares, mortgage spread ~2.2 pts. *Fictional/tuned:* Fed rule coefficients, shock frequency/size, tariff pass-through and retaliation, Laffer base erosion, migration and housing elasticities, industry cyclicality, all NPC budget politics, uncertainty ranges (a stylised ±).
- **Calibration results:** over 30–50 simulated years unemployment ~2.5–8%, inflation ~1–2.5%, real growth ~2%, debt ~110–145% of GDP, deficits 2–6%.

## Milestone 9 — living world, emergent stories (done)
**Bugs fixed (each with a regression test in `tests/m9.test.js`):** (1) federal grants/spending use national population, not the home state; (2) federal tax rates come from federal rates (`s.ftx`), not state rates; (3) income-specific taxes (brackets, exemptions, credits) are charged to cohorts through incidence arrays, so revenue and household burden agree; (4) tariffs and every dated provision respect effective/expiry dates in projections; (5) new careers start with a warm-started national economy and household incomes (`econBase`); (6) the first federal budget has a debt outlook (`fedSust`); (7) always-passing assertions removed; (8) federal repeals, allocations, projections and federal-vs-state jurisdiction audited (`L.fid` shared federal identity, `LIMF/LIMT`).
**New (src/story.js, stories.js, storyui.js):** an extensible story engine (`STY` templates; `G.sx`). Stories start from real conditions: employer closures, corruption/misuse of agency money, housing squeezes, agency failures, court rulings that disrupt administration, federal-grant disputes, committee chair races, press interviews. Each has persistent cast (businesses, reporters, governors, officials with memories via `remember`), a "how this started" cause built from real numbers, a log, and decisions that stay open for several actions until you stop or the deadline passes. Effects hit the real model (jobs, reserves, agency heads, grants, drafted bills, orders). Three outlets frame each story differently. Breaking stories halt multi-quarter advance. New **Stories** tab and an Office-desk panel; inbox kind "sx". Separate seeded RNG stream (`sxRng`) and id counter so older seeds are unchanged. Save version 10 (`MIGR[9]`).
**Natural playtest (`tools/playtest-m9.js`, 16-18 quarters, OH Democrat seed 7 and TX Republican seed 21, real clicks only, screenshots in `qa/screenshots/m9/`).** Findings: no page errors; decisions (13-19 per run) were genuinely different each time; the corruption case reads well (cause, cast, locked options with reasons). Problems found and fixed: a one-shot press interview let the player spend four schedule slots on the same answer (fixed + test); the "In the papers" panel repeated near-identical housing headlines for two other states (now home first, one per kind per outlet elsewhere). Still weak: corruption cases are the most frequent home story and reuse the same reporter, so years 1-4 feel repetitive; breaking banners were never triggered in these runs (consequence-triggered stories — agency failure, court, federal dispute — are rare); the inbox reaches 7-10 open items before the player clears it; promise-broken news repeats the same lines.

## Milestone 10 — refinement, exploit fixes, pacing, presentation (done)
**Fixed first (tests in `tests/m10.test.js`):** (1) every story option is single-use per stage (`sxAskOf`/`s.used`; only drafts, counted options like "work the committee" and "ignore" opt out): the unlimited "Publicly urge the company to stay" gains are gone; an audit test fires every unlocked option of every story twice across four careers (state rep and governor) and fails on any repeat. Options that cost a slot are shown locked when the schedule is full instead of silently failing. (2) Urgent stories are now flagged at their first presentation (not only in the quarter they spawned) and newly spawned stories are asked the same quarter, so an urgent closure really stops a multi-quarter advance. Housing and corruption are slow-burn and no longer stop the clock. (3) Answering a story's inbox card no longer marks it complete while decisions remain; the used option disappears from the card. (4) Jurisdiction: only a legislator of the same government can summon its officials (a state representative can no longer subpoena a federal department; Congress can); state legislators no longer get federal-agency corruption stories at all. (5) Recovered/misused federal money moves federal debt, not state reserves. (6) A finished conversation cannot be replayed for free relationship memories. (7) Weak tests rewritten so they can fail: the veto-sustained test never reached a veto (the bill died in committee), the whip test passed vacuously when the bill never reached the floor, the objection-fix test never produced a fiscal objection, the budget-negotiation test asserted `length >= 0` and the court-nominee test asserted a tautology; each now asserts the real condition (and two exposed a real UX gap: an extreme budget draws no named demands, so the message now says so).
**Gameplay:** new *constituent case* story (a persistent person with a real problem at a real agency: calling works better when the head trusts you and the backlog is small; staff time costs office money; a governor can order it done but may be accused of line-jumping; going to the press only helps if the agency is really failing; a helped constituent remembers and can come back). Reporters rotate on corruption stories instead of always using the same skeptic. A **moment card** (full-screen dossier) marks signed laws (what it does, the vote, the road, who carried it, promise kept, and whether the final text differs from your draft), committee chairs, saved jobs and landed investments. Advances now also stop for votes, hearings and priority-4+ decisions (budget deadlines, nominations, campaign moments, courts).
**Economy:** a 50-year seed (NY 54) showed a runaway federal debt-interest spiral (debt 330% of GDP, deficit 26%) because nothing in the NPC federal government ever reacted; a *debt reckoning* (`F.cons`, up to 45%) now trims defense, nondefense programs and grants as debt and deficits rise, and the Economy tab says so.
**Interface:** the Office no longer lists story decisions twice (desk + inbox), papers show one headline per story (outlet names merged), long court lists collapse ("…and N more"), grammar fix ("1 point"), clearer save-failure message when browser storage is full.
**Natural playtests (`tools/playtest-m10.js`, real clicks, no injected outcomes; screenshots in `qa/screenshots/m10-a` and `qa/screenshots/m10`):** see the findings below.

**Playtest findings (honest).** Three natural careers through the real controls (state representative each: PA Republican seed 7 for 8 years, OH Democrat seed 12, TX Republican seed 3 for 7 years; no injected outcomes). No page errors in any.
- *PA Republican:* lost 2028 and 2030 in a Democratic-leaning district, won a comeback in 2032, first law four years in (nine quarters from filing, four amendments). Found: a state legislator was handed a story about a *federal* department with only meaningless options (fixed: stories follow your level of government); three outlets printed identical text (fixed: distinct watchdog/taxpayer framing; one headline per story on the desk).
- *OH Democrat:* lost the seat four times in a row (47.9% to 52.1% the first time: state lean −2.6, economic mood −1.7 against incumbency +2.5), never passed a law, and for eight years had nothing to do. This is the weakest part of the game. Added a rebuilding story for people out of office (party colleagues, community groups on your platform, reporters; relationships only, no cash), but a coin-flip first election at 1.5 years in an unfavorable state is still harsh, and a former official has far less to do than an officeholder.
- *TX Republican:* won three races, passed laws including one over a veto, declared for the U.S. House, and saw moment cards for laws and a landed plant. Found: the moment card blocked the election-night "Skip" button (fixed: election night has priority); a story's "draft a bill" option could be used repeatedly and produced three identical $890M laws (fixed: single-use per stage); the bot kept clicking options that failed for lack of schedule slots (fixed: such options are locked).
- *Answers to the review questions:* fun in years 1-4 only when you hold a seat and a story or chair race lands; decisions are meaningful when they cost slots and carry a risk (constituent case, closure, corruption); characters are recognisable when they recur (reporters, constituents, agency heads) but dialogue is still templated; the world develops independently (other states' closures and sitings, a debt reckoning) but NPC coalition-building and intelligent legislative opposition were NOT improved this milestone; governor and Congress careers were only exercised by tests and fuzzing here, not by a graphical playthrough.

## Milestone 11 — districts, competitive politics, out-of-office careers (done)
**First fixes.** (a) Save import is transactional: `loadText` validates (`saveCore` before the init code, `saveOk` after) and restores the old game byte-for-byte on any failure. (b) `nq()` stops at an unseen election night, so a year-advance can no longer pass your own election. (c) Only one "Rebuild while out of office" situation can exist; an expired-official crash in `exAct` ("eth/fail/res") was found and fixed on the way. (d) Chambers are built from districts, not from the state lean with noise: AL House is now about 83–88% R (was 97%; the real chamber is about 73%, so it is still a little too one-sided), CA Senate is 75–85% D with a real Republican minority. (e) `tests/m11.test.js` (17 tests) covers all of this plus the features below.
**Political geography.** `distBuild` (politics.js) draws each seat from six archetypes (`DK`: urban core, inner/outer suburbs, small cities and college towns, farm country, retirement/resort) weighted by the state's urbanization (`URB`, approximate public Census figures) and spreads leans by `DSIG`. Each seat has a lean (`dl`), income index, lead industry, name and concerns; moderates win swing seats (`ideoFor`). The player picks Safe / Competitive / Uphill on the setup screen, gets an identifiable district shown on the Office tab (and in the first-day memo), and districts drift by archetype every election (`driftDist`: suburbs one way, farm country the other). **Real vs generated:** only state urbanization is real-data based; district names, boundaries, incomes and leans are generated fiction. No external data is downloaded (offline).
**Out of office.** `G.me.oo` holds organisation, banked ground-game/endorsement stock, party role, advocacy coalition and board seat. The rebuild situation (`STY.out`) now offers: work county committees, run for county party chair (needs organisation or backers; can lose), work a colleague's hard race, join an advocacy coalition (group trust + recognition, two years), lead a project on your old district's top concern (can stall), ask the governor for a board seat (success depends on governor/party/record; your standing then follows the agency's performance), write for the paper. Gains are relationships, organisation, group trust and reputation, never cash; each option is single-use per stage. **Special elections** (`STY.spe`): a House seat opens; you can seek the nomination or back someone; result from `vs()` terms (name recognition, organisation, endorsements, record), low turnout; winning puts you back in office early. Measured win rate (30 trials each, player nominated): toss-up seat 43% without organisation, 67% with; seat leaning 12 points against you 0%; 12 points for you 97%. Legislative inbox items (hearings, vote requests, platform nags) no longer pile up after you lose your seat.
**Caucuses.** Standing coalitions form on their own (`cauTick`), each with a chair and members from one or both parties. The chair reads each live bill on the subject; the stance (`b.cau`) enters members' votes only as a `caucus` term in `V()`; amendments change the chair's reading. You can ask to join (needs the chair's trust); the chair then expects you to stand with the caucus and remembers how you vote. Caucus card in the Legislature tab.
**Campaigns and early game.** Town halls take up one concern of your district in turn; the result depends on your record on it (laws passed, bills filed, broken platform promise) and a weak answer gives the opponent an opening. An optional "Your first term" card suggests five district-specific things and ticks them off itself. Save version 11 (`MIGR[10]` adds `G.cau`).
**Playtests (graphical, bot uses real buttons; `tools/playtest-m11.js`, screenshots/m11-*).** (1) Competitive Ohio D (8 yrs): won, lost once in 2030 and came back in 2032 on its own. (2) Uphill Alabama D, 12 yrs, first run: lost six times in a row and did nothing out of office. Cause 1: the bot ignored the decisions (fixed in the bot). Cause 2, a real game bug found in the screenshot: the Office still showed hearings, vote requests and platform nags for a seat that no longer existed (fixed). After both fixes the same career lost 2028, won a special election, then four general elections. (3) Uphill Ohio R comeback: lost 2028, special election, two terms, lost a House race, became county party chair, won another special election and a U.S. House seat. (4) Safe-seat Pennsylvania D, no climbing: 12 years, 46 story decisions, joined three caucuses, many bills became law.
**Honest findings / not done.** Out-of-office play is much better but each option is a menu pick; there is no ongoing dialogue with the chair or committee. NPC "intelligence" is the existing favour/whip/feud/leadership-challenge engine plus caucuses; NPCs do not yet pursue appointments or have personal agendas beyond ambition and issue. Special elections are House-only. Negotiation counteroffers are the M5 amendment system; commitments to caucuses are implicit (remembered votes), not explicit deals. A safe seat means almost no electoral tension (playtest 4 was an easy career). The bot's own bills often died in committee (laws 0 in two runs), which is a bot-skill effect but also shows that early legislation is slow. One 50-year NY seed (54) still reaches a runaway federal debt spiral because the congressional reckoning only trims 45% of non-defence spending; the debt tests use seed 55 and this is a known issue.

## Milestone 12 — UI/UX and graphical overhaul (done)
New files: `src/look.js` (procedural portraits), `src/ui2.css` (design system), `src/scenes.js` (procedural scene art), `src/menu.js` (menu, wizard, settings, shortcuts, focus-safe rendering).
- **Main menu** (Continue / New career / Load career / Settings / Exit; in-game: Resume / Save / Exit to main menu) over an animated night-Capitol scene. Load screen shows slot cards (portrait, office, date, approval) from `rpm<slot>` metadata (derived from the save for older slots).
- **Character creation**: 6 stages (Identity, Appearance, Beliefs, Background, Constituency, Summary) with a persistent live preview panel (`#pv`). Typing updates only `#pv`, so focus is never lost; option clicks toggle classes in place. Appearance: age, presentation, skin, face, eyes/eye colour, brows, nose, expression, 12 hairstyles, hair colour, facial hair, greying tendency, clothing/colour, glasses, accessories, backdrop; Randomize (keeps presentation) / Reset; a "through the years" strip shows how the face ages.
- **Portraits**: `lkSvg` draws layered SVG faces with shading, wrinkles and greying by age. The player's look is `G.me.app`, start age `me.age0` (ages one year per 4 quarters); NPC looks derive deterministically from their id (`lookOf`). Appearance rides in the save, export and import; old saves get a stable derived face. No save-version bump: new fields are optional.
- **Beliefs** replace the ideology slider: party, 5 explained identities per party + Custom, four dimensions (economy, social values, role of government, political style). They compose `me.ideo`, shift starting group goodwill (`grpOf`), and style changes loyalty/risk. **Independent affiliation is not simulated** (all seats, caucuses and primaries are two-party); the screen says so and offers "maverick" beliefs instead.
- **Constituency step**: compact map + dropdown, state economy (top industries, unemployment, poverty), urban/suburban/rural mix and the seat type; the exact district is drawn at career start (needs the seed-dependent world), stated honestly in the UI. Up to three platform promises are chosen in Background and become `G.plat`.
- **Bug fix**: the player's constituency now follows the office (`refreshDist` in congress.js): state district, congressional/senate district, statewide (governor/senator) or national; the original district is kept in `me.dst0` and restored if the player returns to the legislature; old saves are repaired on load.
- **Rendering**: `render()` snapshots and restores focus, caret, textarea text, scroll positions and window scroll; view fade only plays on tab change, drawers only slide in when newly opened. Unlabelled inputs (search boxes) are tracked by tag index.
- **Settings** (`rpsSet`): interface scale, fit large screens (auto-zoom above 1920px wide), text size, animations, reduce motion, fullscreen, pop-up notices, and what interrupts multi-quarter advances (urgent only vs any new inbox item). Audio is not implemented and says so. **Shortcuts**: 1-9/0 tabs, [ ] prev/next, N quarter, Y year, M save drawer, H help, `,` settings, F fullscreen, Esc closes panels or opens the game menu (never fires while typing).
- **Presentation**: scene banners (office window onto the Capitol, chamber, courtroom with justices, campaign HQ, press, ceremony, crisis, people wall) on Office/Chamber/Executive/Courts/Elections/Stories/People; bill-signing/achievement cards open with a ceremony/HQ/crisis scene; election night opens with a studio scene.
- Design system in `ui2.css`: tokens, buttons, inputs, custom range/select/checkbox, scrollbars, tooltips, tables, toggles, option cards, swatches, dossier card, responsive breakpoints (usable at 1280x720, comfortable at 1920x1080 and 2560x1600).
- Tests: `tests/m12.test.js` (13 tests incl. appearance persistence/aging, wizard behaviour, hostile names, menu/load/exit, settings, shortcuts, constituency regression). Tools: `tools/qa-m12.js` (23+ browser interaction checks at any resolution), `shots-wizard.js`, `shots-after.js`, `scenes-sheet.js`, `faces.js`. Before/after screenshots in `qa/screenshots/m12/`.
- Honest findings / still open: many older screens (Drafting, Laws, Economy, Nation) keep the old dense layout with only restyled controls; scene art is stylised and abstract rather than detailed; portrait aging is subtle in small thumbnails; the in-game "Main menu" exits to a menu overlay (not a separate title state); a "Fit large screens" zoom relies on CSS `zoom` (Chrome/Edge/Safari/recent Firefox).

## Done (Milestone 13: political intelligence, autonomous world, refinement)
**First fixes.** (1) A running career can no longer be replaced silently: New career, Load and Import all ask first (`MN.v="ask"`, with Save-then-continue). (2) "New career" always makes a *fresh* random character (new face, gender, name, age, seed); "Reuse last character" is an explicit second button (`rpsLast`). (3) Reset appearance keeps the gender presentation. (4) The belief sliders are gone: 14 policy areas with five explained stances each (`src/beliefs.js`), identity presets (Progressive … Libertarian), and a live "who agrees with you" summary. (5) Description pass (a/an in district names, wizard wording, QA selectors). (6) Debt: no spiral in idle runs of 30-60 years on 6 seeds (peak 197% of GDP on seed 33, stabilised by congressional reckonings; typical 105-150%). Structural deficits of 3-11% of GDP persist, so debt stays above 100%: see Known issues. `tools/debt-probe.js`, test "fiscal: thirty idle years". (7) Screenshots live in `qa/screenshots/`; `node tools/package.js` builds the playable `dist/Republic/` (+ zip) with only `index.html` and `src/`.

**Beliefs (`src/beliefs.js`).** Every person has a position (-2 activist government ... +2 market/order) and a salience on 14 areas: taxation, spending, labour, health, housing, education, criminal justice, civil liberties, immigration, foreign policy, defence, environment, regulation, role of government. They are a pure function of stored fields (id hash, ideology, district archetype, populist/libertarian streaks), so a loaded game replays identically. Bills carry a push vector (`pvOf`); `V()` gets an explainable `beliefs` term; the player's wizard positions are `G.me.pos`. Two Democrats with the same label vote and legislate differently.

**Independents.** The wizard offers Independent (caucus with a party). An independent player skips the primary, appears as the independent candidate, and independents are now electable (`indT` rises with name recognition, organisation and disliked major-party candidates).

**Almanac (`src/almanac.js`, tab "History").** `G.al` is a persistent, bounded record (elections, laws, rulings, executive changes, crises, state politics, your milestones) with people links, importance weights, filters, search (typing never re-renders), per-state view, year-by-year table. Hooks: `alLaw`, `alCourt`, `alExec`, `alElect`, stories ending, governor elections, milestones.

**Autonomous states.** Each of the 49 other states has a legislature (`G.al.lg`, re-elected every two years with the national mood and the governor's record). Governors act on their own beliefs (`alAgenda`): they pick the area that matters most to them or their state's real problem, and a friendly legislature passes it, a hostile one blocks or forces a half-sized compromise. Laws change the state's real tax/spending/wage/regulation model (via `ap`). Culture-war areas without an economic lever move approval depending on the state's lean.

**Named legislators write their own bills.** `genBill` scores bill templates by the sponsor's beliefs (`b.ag` = signature area); cosponsors line up by agreement on that area (`worldTick`). **Currents** (`alBlocs`): coalitions of members who care about the same issue and share a stance, often across party lines. **Conversations** open with the most weighty real memory between you and the member (a vote, a caucus stand, a snub) and their record on the bill's subject (`ctxLines`).

**QA.** `tools/world-probe.js` (idle 30-year world), `tools/qa-m13.js` (Playwright: beliefs step, independent option, History tab, state panel, replace-career prompt), 12 new tests in `tests/m13.test.js`. Idle 30-year runs on seeds 5/8/12: 850-990 recorded events each, state legislatures end 16D/33R, 31D/18R and 24D/25R (no one-party collapse), unemployment 4.9-6.0%, federal debt 128-137% of GDP, state minimum wages ~28-33 (the same order as before M13; see Known issues). Found and fixed while probing: federal NPC bills reacted to the home state's wage, so a home-state repeal re-opened the need and federal raises ratcheted every state upward; "Wage Uniformity" bills now set a level (an inflation-indexed floor) instead of a stale delta that could push wages to $0.

## Done (Milestone 14, phase 1: substantive justice policy, autonomous state institutions)
**First fixes (all verified by tests).** (a) Governors no longer re-enact identically named criminal-justice laws: every state law is now a *real* law (`enact`) with a persistent record in the **lawbook** (`G.al.lb[state]`: title, sponsor, governor, vote, authority, who carries it out, who is affected, status, link to the engine law); the same law cannot be passed twice while it is in force, and an opposing law in the same area is repealed (`repealLaw`) to make way. (b) Symbolic legislation no longer touches approval: laws change approval only through what they do to the economy and justice outcomes (state-level approval stays 38-58% on 30-year runs). (c) The almanac keeps landmark entries forever: when the live record fills, the oldest landmarks move to a compact archive (`G.al.arc`, one short array each, 1,500 max) that History still searches. (d) The coalition cache is keyed by chamber, so an office change cannot show the wrong chamber's members. (e) **Save/load is now deterministic**: two real causes were fixed instead of widening the test - the loaded game kept a second copy of the player in a chamber (`relinkMe`), and `exInit()` silently invented a new agency head for any vacancy on load (consuming the random stream). The m6 test is strict again. (f) Federal NPC bills no longer re-file a law that is already in force, enacted in the last three years, or already in the pipeline (`recentTitles`); 30-year idle runs end with typical state minimum wages of $15-21 (floor $15), down from $28-34. Federal debt after 40 idle years is 124-235% of GDP across eight seeds (bounded by the existing reckoning mechanism; still not fixed for good, see known issues).

**Criminal justice (`src/justice.js`, state `s.jx`, Justice tab `src/justui.js`).** A causal chain per state: offender pool (shaped by poverty, unemployment, housing stress and past releases) -> violent / property / drug offences -> police clearance (officers per 1,000, funding) -> arrests -> courts (capacity, backlog, conviction rate) -> sentencing (prison share and length per category, mandatory minimums, diversion to treatment) -> prison population against beds (crowding forces early release and raises re-offending; new beds open after two years) -> releases and recidivism (rehabilitation funding per inmate) -> back into the pool. Outputs feed state costs, victimisation losses and investment, residents' sense of safety (mood), news and history. **Prevention, enforcement, sentencing and rehabilitation are different levers.** Provisions: `jus` (police / courts / rehabilitation / prevention funding), `prison` (build or close beds), `sent` (longer or shorter sentences by category), `mand` (mandatory minimums), `decrim` (decriminalise possession), `divert` (drug courts and treatment). They parse from plain text ("Hire 1,500 police officers", "Divert non-violent drug cases to drug courts and treatment"), are validated, analysed (bill impact message), and can be challenged in court (`CLB`). Federal justice bills are rejected (police and prisons are state and local); "legalize marijuana" is rejected with a reason because legal taxed sale is not modeled. Controlled experiments in `tests/m14.test.js` (identical seeds, one structural change): more police lowers violent crime and raises drug arrests; prevention plus rehabilitation lowers re-offending; harsh sentencing fills and crowds prisons and raises re-offending; new beds ease the crowding; decriminalisation plus diversion shrinks drug cases and prison numbers.

**Autonomous state institutions (`src/almanac.js`).** Each state legislature has two persistent people, a Speaker and a minority leader (`sxPerson`, ids from 50000). When control flips the old Speaker *becomes* the minority leader; leaders sometimes step aside, usually to run for Congress (`comebacks`). In divided government the opposing Speaker may move a bill of their own; the governor signs, vetoes, or is overridden at two thirds. Governors and Speakers choose what to pass from their own beliefs and what is going wrong in the state (a crime wave, empty reserves, high rents). Bills have recorded votes (both chambers combined, by party and how moderate the bill is), a lawbook entry, and a news and history line. A legislature that has just flipped repeals the other party's laws one at a time. Areas the game has no lever for (civil liberties, immigration, foreign policy, defence, environment) become **non-binding resolutions** and are labelled so in the lawbook; they never touch approval or the economy. Background legislation in the 49 other states is now enacted through `enact` too (no more silent parameter changes). NPC bill templates for crime ("Safe Streets Act", "Justice Reinvestment Act") are chosen by the sponsor's beliefs and by real conditions (rising violent crime, crowded prisons).

**Presentation.** Justice tab: briefing (live numbers), crime and prison charts, laws in force, nine ready-to-draft levers sized for your state, and a ranked comparison of all 50 states. History > state panel: legislative leaders and the lawbook with votes and status.

## Done (Milestone 14, phase 2: electricity and the environment, institutional play)
**Fixes of the ten reproduced phase-1 issues** (each has a regression test in `tests/m14.test.js`): courts/prison admissions now come from per-category processed cases and convictions; marijuana- or cocaine-specific decriminalisation is substance-scoped; diversion targets only the named categories; city/county-targeted provisions are rejected, never silently statewide; sentences for several categories are all applied; zero-unit prison construction is rejected; mandatory-minimum repeal needs a rule that is really in force (`J.mm0`/`jxMM`); the almanac archive is durable (live 1,000, archive 6,000, then decade counts; History says so); prison capacity history is stored (`J.h` column 9); chart labels no longer overlap.

**Electricity grid (`src/energy.js`, state `s.en`, national fuel prices `G.nrg`, tab `src/energyui.js`).** Demand from households and industry (price-elastic) -> reserve margin (firm capacity vs weather-driven peak) -> dispatch (must-run nuclear/hydro, wind and solar with curtailment, coal vs gas by fuel and carbon cost, imports) -> emissions, air quality and health damage -> cost of service -> rates set through **rate cases** (the fuel clause moves at once, capital and wires only after a case) -> household bills (affordability, `X.co`), industrial margins (`ix` into econ.js), investment and outages. New plants are **projects** (permit -> build -> run) with delay, community opposition, lawsuits, cost overruns, a nuclear workforce constraint and financing that depends on the utility's credit; utility plants join the rate base, state-owned plants are paid from the state ledger (`E.dc`). Policies (`ecredit`, `ctax`, `erps`, `estd`, `epermit`, `egrid`, `eeff`, `eenv`, `erate`, `eplant`) change incentives and rules, never capacity directly. **Jurisdiction:** states authorise plants, set rates and permits; Congress can tax, subsidise, set emissions rules and speed the federal (nuclear licensing) stage; federal items act through `s.enF`. Starting mixes and prices are rounded approximations of the real ones (`EMIX`, `EPR`); costs, build times and health coefficients are documented simulation assumptions in the file header.

**Institutions and stories (`energyui.js`).** Persistent people (`E.act`: utility CEO, commission chair who changes with the governor's party, consumer advocate, environmental director) with memories. Four stories from real conditions: **rate case** (testify, lobby, draft a cap; changes what the commission grants), **grid emergency** (pause retirements, demand response, imports, hardening, order new capacity), **plant dispute** (fast-track, community agreement, side with opponents; changes opposition/permit time), **employer demanding power** (special rate paid by other customers, new firm capacity, on-site generation incentive). The Energy tab has the briefing, generation chart, pipeline, organizations, rate cases, an interactive national map (five metrics) and ready drafts; bill analysis adds price, reserve and CO2 rows and explains lags (a plant cannot lower prices before it runs).

**Autonomous world.** Energy and environment are a real lever in every state (`ALT.env`; no longer a non-binding resolution). Other states' laws can now be **challenged in court** (`alChallenge`): claim strength (`CLB`) and whether the state's courts lean against the party that passed the law decide the ruling; struck laws are really repealed and the lawbook says why.

**Presentation.** Justice tab gains a "who runs it" panel (attorney general, courts, corrections, police). Electric grid chart text and map legends added.

## Milestone 15 — professional completion initiative (in progress)
Method change: research first (`docs/research/`), edit text to `docs/STYLE.md`, finish systems tracked in `docs/COMPLETION.md` (rules added to CLAUDE.md).
- **Roll calls:** every member is recorded as Yea, Nay, Present or Not Voting (`m.v` 1/0/2/3; `m.vr` rows keep all four; old 0/1 records still read). Federal chambers pass on a quorum and Yeas over Nays, state chambers need a majority of members elected; cloture 60 Yeas; override thresholds as researched. Attendance is deterministic (`hn`), rarer on close votes. The player can vote Present. All roll-call text uses Yea/Nay/Present/Not Voting.
- **Character creation:** name suggestions follow the chosen presentation (they crashed before); feminine/neutral/masculine starting looks (four each) that never touch skin, eyes or hair color, with every feature still editable; portraits show the presentation more clearly (face shape, brows, lashes, jaw).
- Tests: `tests/m15.test.js`. QA: `tools/qa-portraits.js` → `qa/screenshots/m15/`.
- **Core legislative career pass (second half of M15):** per-state override/passage thresholds (`OVR`, `PASSP`); federal overrides need a quorum; Senate tie-break only on a tie with a quorum; Present never satisfies a Nay (or Yea) promise and Not Voting forms no memory; the player's record is kept (800 roll calls, title, result, party unity) with lifetime totals for everyone; History tab gains "Your career" (votes, laws with measured results, allies and rivals, timeline); bills are named by what they do; duplicate filing refused; portraits: unique gradient ids (aging and colors were wrong), stronger aging, tighter crop, four new hairstyles; American English sweep (spelling, apostrophes, plurals, state names).
- Known gaps (see COMPLETION.md): basis of the two-thirds override states and every state's passage rule still "to verify"; readings, motions and calendars not modeled; wider text audit.

## Known issues (M14 phase 2)
- Environment is modeled as the power sector only: no transport, buildings, industry emissions, water, land or biodiversity; no storage, demand-side pricing, regional markets or interstate transmission siting; carbon price and standards apply to power only; one dominant regulated utility per state.
- Federal-state conflict over energy exists as jurisdiction rules and federal credits/prices, not yet as a story (no EPA rule dispute); the nuclear federal licensing stage is a delay parameter, not a separate agency.
- Other-state legislatures are still two named leaders plus vote counts: no individual rank-and-file members or factions yet; court challenges there are decided by a claim-and-lean formula without named judges or opinions.
- Healthcare, education, immigration, foreign affairs and civil liberties are still unmodeled as systems (next phases).
- The Energy tab's map and charts are national summaries; there is no per-plant map and no per-utility service territories.

## Known issues (M14)
- **Not done this phase:** healthcare, education, immigration/demographics, environment/energy, defence and foreign affairs, civil liberties are still the M8-M13 treatment (economic levers where they exist, non-binding resolutions in other states). Only criminal justice has a full causal system. These are the next phases, in this order of value: environment/energy, healthcare, education, immigration, foreign affairs, civil liberties.
- Other states' laws are now challenged in court (phase 2) but only by formula; a state's laws are also pruned from the engine once repealed.
- State legislators are two named leaders plus vote counts; there are no individual rank-and-file state members, committees or hearings.
- The justice model has no police misconduct, no private prisons, no parole boards or pardons, and no federal-state prison split. Rates are scaled to plausible US values per state, not real data.
- A governor's agenda is chosen once a year per state with 60% odds; unusually busy sessions are not modeled.

## Known issues (M13)
- Other states are simulated by their governor, legislature party and margin only: no individual state legislators, no state courts, no state-level ballot measures or interstate compacts. Governors do not (yet) run for the Senate or the presidency from their own state.
- Culture-war areas (crime, civil liberties, immigration, foreign policy, defence, environment) have no economic lever in the model; they affect approval and the record, not the economy.
- Endorsements and leadership contests still use the older ideology/faction logic; beliefs enter through `V()` votes, bill writing, cosponsor deals, and conversation openers.
- (fixed in M14) A loaded game used to drift from the same game played straight through.
- The federal debt stays above 100% of GDP in most long runs (structural deficits); congressional deals trim the worst cases but entitlement growth is not reformed.
- State minimum wages still rise faster than inflation in long idle games (own-state increases are capped at $14; federal increases are not).

## Known issues
- (M11, revisited in M13) The NY seed-54 debt spiral no longer reproduces; long runs plateau at 105-197% of GDP.
- (M11) Special elections cover state House seats only; NPC appointments and agendas are not modelled beyond ambition.
- Parser is still keyword/regex based; only the listed mechanisms exist (no deductions, rebates, phase-ins, wage indexing, non-income brackets, more groups).
- Mechanisms through your bills apply to your home state; other states now legislate on their own through `alAgenda` (M13), but only by governor and party legislature. Legacy "means-tested" without a cutoff still uses the old welfare flag.
- Income distribution (lognormal), group tax-base shares and grant asset effects are approximations (marked ◐).
- Balanced-budget rationing slows programs but does not repeal them.
- Apportionment and electoral votes are fixed at game start (no census/redistricting); House districts are abstract, not mapped.
- Federal laws are applied to all 50 states; other states’ own laws are not simulated through chambers.
- Economy (M8): some states sit at the unemployment floor (~2.2%) for long spells (CA/NY); home-state NPC law spam strongly shapes the home economy; states run structural deficits from aging health costs; inflation drifts a little under 2% in long runs; federal revenue share can creep to ~22% through deficit deals; no monetary union/currency, no stock market, no household debt stock, no international partners modelled individually.
- Conference averages numeric fields; the Senate has no holds, amendments from the floor, or unanimous-consent; committees are six fixed topics.
- Executive/courts: no vice-president selection, no impeachment, no legislative term limits; the Senate appointee for a seat the player vacates is not party-adjusted; justices are replaced only by retirement/death; lower-court judges are generic benches.
- UI: charts are sparse early in a game; hemicycle spacing is approximate; portraits are stylised; the parser rejects "spend $X over N years" for ordinary spending.
- Office layer: factions/groups are fixed lists (6 factions, 8 groups); NPC-to-NPC deal-making is not simulated; inbox text is templated so long games will repeat phrasing; no Senate holds or floor amendments yet.

- Elections: other states' governors/legislatures and non-home state races are not simulated individually (presidential outsiders are generated); the player cannot yet bid explicitly for committee chair/party leader (rank is shown and decided by `organize`); debates are one event per cycle; no runoffs, ranked choice or redistricting; independents cannot be NPC incumbents' primary losers in seat races.

- Stories (M9): story variety in years 1-4 is limited (corruption/site/housing dominate); only home-state stories offer decisions; outlet coverage is templated; no multi-state coalitions among NPC governors beyond the federal-grant dispute.

- M10: not done — autonomous NPC coalitions/agendas beyond the existing world tick, smarter opposition, richer conversation/negotiation text, distinct tutorials per office, accessibility pass. Browser storage (~5 MB) can fill after ~40 simulated years (a 50-year save is ~4.5 MB); the game now warns and points to Export.

## Milestones
1. ~~Parser v2~~ (done).
2. ~~Policy mechanisms, laws, export/import~~ (done).
3. ~~Congress & Senate, committees, filibuster~~ (done).
4. ~~Courts (judicial review), agencies, executive orders~~ (done in Milestone 7).
5. ~~Politicians v2: careers, primaries~~ (done); still open: more parties, scandal depth.
6. ~~Interconnected economy v2: federal budget, debt, trade, sectors~~ (done in Milestone 8).
7. ~~Primaries, campaigns, polling, careers~~ (done in Milestone 6); still open: districts/redistricting, runoffs, ranked choice.
8. Modern graphics: SVG/canvas US map, charts, animations, themes.


## Milestone 16: interaction design (2026-12)
- Story decisions: `sxStatus(s)` is the single source of truth for every button, banner and case page (decide / read / wait / outcome). "Decide" appears only when a live ask has an available option; `sxTick` clears stale `pend`.
- Candidacy: `src/candidacy.js` replaces the run-for dropdown (office cards, `legal(k)`, `viab(k)`, `avail(k)`, dates, declaration with confirmation, `sound(k)`). `ready()` is now a readiness report only; `eligP()` (law) is the only gate in `setRun`/`ensureCamp`. `G.exp` (optional) stores the last party sounding. Save version unchanged (11).
- Header shows "Independent, caucuses with ..." for independents. Energy shows an opening grid report on day one. Voting record is searchable (`vrList`, in-place update).
- Tests: `tests/m16.test.js`, `tests/m16c.test.js`. QA: `tools/qa-candidacy.js`, `tools/audit-m16.js`.
- Known gaps: state-specific filing and resign-to-run rules are simplified; legislative readings/motions/calendars still open (see docs/COMPLETION.md).

## Milestone 17: completing the legislative, federal and fiscal systems (2026-12)
- Independent reviewer corrections integrated (candidacy previews no longer create people or consume `rnd()`; the player's real chamber, Nebraska's unicameral legislature, filing deadline on every switch). Tests in `tests/completion-review.test.js`.
- House floor: suspension of the rules vs special rule (`fpath`, `suspOK`); readings language for state chambers. Research updated.
- Immigration (`PROV.immig`, `G.F.imm`, `G.n.im`) and defense (`PROV.defense`) are federal laws; `src/foreign.js` adds readiness, allied confidence, world tension and presidential crisis stories (`STY.frc`), all driven by hashes of a per-game seed (no random-stream use).
- Fiscal robustness: 50 idle years could end at 680% debt; Congress now raises taxes further as debt grows and a crisis trims entitlements (`fedOut`, `fedPolitics`). Tests on the formerly spiraling seeds.
- Fixed: primary loss in an early round crashed; stress test corrupted the live game; Energy map before the first quarter; two narrow-screen overflows.
- Tools: `tools/soak.js` (many careers, every tab rendered, invariants), `tools/audit-m16.js`.
- Still open (see docs/COMPLETION.md): Senate unanimous-consent passage and holds, named foreign powers and war powers, federal health insurance, deeper constituent casework, party conventions, text audit of every string.
- Soak lint (`tools/soak.js`, also `CFG=ST,P,SEED` replays one career) found and fixed: a candidate seated in two seats of one chamber (player contests now substitute a newcomer when the winner already won another seat), amendments pushing a minimum-wage level below the legal floor, "1 promises/quarters" plurals (`cnt()`), a deficit printed as "$-6 each".

## UI completion pass (2026-12)
- Contrast, tooltips (`#tip`, `data-t`), grouped navigation and top-bar chips (`chip`, `slotPips`), new scene art (`sceneArt2/3`), improved portraits, labeled trust meters (`rbar`/`.rb2`), Poll Watch (`src/pollwatch.js`), a real citizen/organizer start (`citizenStart`, `vCit`, `STY.out` options door/meet/fund), a structured searchable guide (`src/help.js`), first-day checklist (`fdOK`). Styles live in `src/ui3.css` (linked last).
- Tests: `tests/ui18.test.js`. QA: `tools/qa-ui.js`, `tools/qa-citizen.js`, `tools/contrast.js`. Findings and fixes: `docs/UI-AUDIT.md`.
- Still open: a full graphical playthrough of a citizen career through election; more guide topics as systems grow; further portrait refinement.

## Citizen path, opinion model, Poll Watch, portraits, encyclopedia (2026-12)
- Opinion model (`src/polling.js`): name recognition, favorability (among those who know you), job approval (office holders only) and ballot support are separate; a citizen is no longer at 50%. Published polls carry pollster, sample, margin of error and house effect; race ratings use the two-party gap. State `G.pw` is optional (no save bump). Research: `docs/research/polling.md`.
- Citizen arc (`src/grassroots.js`): local fights, county party chair, oppo research, petition (100 signatures, `legal('seat')` reports it), forum, endorsements, `grSworn()` on taking office. Grassroots work adds to `fame()` and the Experience term in `contest.js`.
- Portraits (`src/paint.js`): new painter behind `lkSvg`; flat renderer kept as `lkSvgFlat`.
- Encyclopedia (`src/encyc.js`): new categories (citizen path, polls, procedure) and worked examples.
- Fixes: loading a save no longer overwrote `G.ex.ch` (a stale transition marker made the load/save round trip differ and could skip a change of governor); open campaign offers expire on election night; `a/an` in special-election text; reviewer corrections integrated.
- Tests: `tests/grassroots.test.js`, `tests/paint.test.js`, `tests/encyc.test.js`, `tests/review-ui19.test.js`.
- Still open: more local-fight templates; head/jaw variety and expressions in portraits; crosstabs in Poll Watch.

## Quality audit pass (2026-12)
- Drafting rewritten (`src/drafting.js`): Bill Title field, stale-analysis guard, no bid use on analysis, rejected provisions need explicit acceptance, national costing for federal bills, saved drafts, practice desk for citizens. Draft globals: `TXT, TTL, TTLX, ICH, DR, DRC, DFID`; optional save fields `G.drafts`, `G.dfi`.
- Handbook: closed by default (`GOPEN`, `GMODE`; `openGuide()` is contextual help, `openGuide("welcome",0)` is the plain index). New topics: time, walkthrough, troubleshooting; every `s-*` screen topic rewritten.
- Polling: `pwRace()` returns office, year, constituency, phase and `rk` (race key); `pwBallot().field` lists every candidate; `G.pw` entries carry `rk/yr/ph/sc/f`; `mainOpp` handles independents; the player is never their own opponent.
- Calendars: `src/calendar.js` (new module, after congress.js). `G.cal=1` for new games. Odd-year states are a documented limitation. Ballot access per state in `CAL_BAL`; community-petition names are `gr.cs`, candidate signatures `gr.sig`.
- Art: new title scene in `skySvg`; main menu button renamed "Save and quit".
- Tests: `tests/calendar.test.js`, additions to `drafting`, `grassroots`, `ui18`, `m12`, `congress`, `m14` (the justice counterfactual test pins the original calendar so its chaotic seeds stay comparable).
- Still open (carried into the next pass): verification of calendar and ballot-access tables, portrait realism, more gameplay between elections, opposition moments.

## Audit 4 (2026-12, second reviewer report)
- Drafting: `dfSplit` no longer clears a pasted "Title:" on later calls; an analysis stamps `ctx` (`dfCtx`: quarter, home state, office, bill counter, laws in force) and expires with time or law changes (`dfFresh = dfSame && dfTimeOk`); `dfReset()` runs in `newGame` and `loadText` so unsaved text, title, chamber, candidacy and story selections never leak between careers.
- Executive authority: `exCan(level, what)` guards `xOrder`, `xRevoke`, `xFire`, `xNom`, `xNomAll`, `bSet`, `bSubmit`, `bAccept`; `exAct` expires a stale inbox decision when the player no longer holds that level's office.
- Filing: `balOf(state, office)` data per office (`CAL_BA`, `CAL_BAD`), `balRoute`/`balFile` in candidacy.js; the fee is deducted from `G.cash` when a campaign is opened (`C.fee`, `C.pty` for any shortfall covered by the party committee for established candidates; first-time citizens must qualify themselves).
- Not seeking re-election: `G.me.nr = {yr, q}` names the election; `seatYr()`, `sitOut(yr)`, honored by `kindFor` and `elect`; cleared only when that election has passed or the player declares again. Optional field, no save-version change.
- Odd-year elections: `calOdd`, patterns `o`, `o3`, `o1`; `NEXTY()` returns an odd year for KY, LA, MS, NJ and VA when a state election falls in it; `elect(yr)` runs state-only elections in odd years.
- Portraits: nose modelling (bridge shadows, wings, tip highlight) and smaller, shaped lips with a cupid's bow and a teeth hint for smiles.
- Tests: `tests/audit4.test.js` (13), additions to `tests/drafting.test.js`. QA: `tools/qa-odd.js`.
- Still open: verify the placeholder ballot-access and calendar cells; hairlines and portrait anatomy are still a stylised painting, not photoreal; gameplay between elections; opposition and negotiation moments.

## Gameplay redesign: the crew (2026-12, third reviewer report)
- Problem: a six-year citizen career was the same four chores every quarter (doors, meetings, fundraisers, petitions) and lost three primaries. Routine work is now delegated and the player's slots are kept for decisions.
- `src/crew.js` (state `G.me.crew`, optional field, no save bump): named persistent **leaders** (ids from 50000, skill/loyalty/ambition/fatigue) run four standing programs (canvass, finance, press, coalition) every quarter without slots (`crewTick`, called from `sxTick0` on the story stream). Hiring is a 1-slot choice among three candidates per offer (veteran, friend, rising organizer); the number of programs follows the volunteer organization (`crewMax`). Yields feed the same `ooC/ooOrg/cash/signature` model as manual work; they fall with fatigue and when the organization is stretched. Canvass leaders also collect petition signatures.
- Decisions (`STY.crw`): burn-out, feuds, ambition (campaign manager or run for local office), poaching by the rival, a public attack by the rival, local meetings (go yourself or send a leader), and the rival's arrival. Ignored leaders lose loyalty and leave.
- The rival organizer (`crewRival`, `crewRivTick`, `crewRivalEnter` in `ensureCamp`): a persistent person who grows over time and files against the player in the primary once strong enough; meeting them early can soften the contest.
- `STY.out` no longer offers doors/house meetings when a canvass leader exists, or fundraisers when a finance leader exists. The desk shows "Your crew" (`crewH`). Guide topic `crew`.
- Balance check (`node tools/crewsim.js 8`): manual and crew careers win the same share of races (3 of 8) but the crew career involves about twice as many consequential decisions; delegation does not make elections easier.
- Tests: `tests/crew.test.js` (10).

## Corrections integration and project/story polish (2026-12)
- Independent corrections (ChatGPT zip) applied: crew productivity cannot go negative when fatigue is high (`crewQuarter`), the rival organizer is relinked to the canonical campaign identity on load (`campInit`), citizen office/banner use `pwNid()` like the header. Tests: `tests/review-crew.test.js`.
- `src/projects.js`: **sustained community projects** (`STY.prj`): permits, money, opposition, opening; each choice changes the odds (`d.q`), crew leaders do their part without slots, the incumbent can share or lose credit; success is recorded as a moment, a chronicle entry and an almanac line; failure stalls and costs a little. Replaces the one-click project. Tests: `tests/projects.test.js` (incl. a statistical check that hard work opens more projects than shortcuts).
- Objections on ideology are now direction-aware and varied (`objOf`); the canned "simply goes further" line is gone. Tests: `tests/polish20.test.js`.
- Decision cards can group options (`o.g`, `sxOptsH`); the out-of-office menu is grouped (Your base / Your crew / Your party / In the community / Rest); locked buttons keep a readable reason; the out card no longer logs "You let the moment pass" every quarter.
- Crew panel shows named offers with portraits and a Hire button (`crewHire`).
- Tools: `tools/fuzz.js` (random but legal behaviour across starts, states and parties; checks every screen each quarter), `tools/qa-crew.js`, `tools/crewsim.js`.
- Portraits: `tools/portraits/pack.py` converts renders to WebP; checkpoints in `assets/portraits_wip/` (not used by the game yet; the contact sheet has not been accepted).

### Session notes (fuzz with governors and Presidents)
- `tools/fuzz.js` now promotes some careers to governor or President, so executive, court and agency decisions are exercised. It found a crash: the "You missed the filing deadline" notice had no actions and broke the Office tab. `post()` now gives every inbox item at least one action (`Noted`) and an empty "why" is not drawn.
- The first-day briefing closes when the first quarter advances (it stayed open for years when the player skipped it).


## 2026-12-04: painted portraits integration, rivalries
- `src/pface.js` (painted portrait library: tag matching, age bands, `G.pf` for prominent people, creator picker, `ST.pf` setting), `assets/portraits/index.js` (empty until the library ships), `tools/package.js` copies `assets/`. Tests: `tests/pface.test.js`. Pipeline notes, licences and network access: `docs/research/portrait-ai.md`. Hugging Face hosts removed from the environment; generation runs offline (`HF_HUB_OFFLINE=1`).
- Rivalries (`STY.rvl`, `tests/rivalry.test.js`): replaces the old two-button rival notice (`rivalCheck` is now a no-op kept for old saves).
- Unfinished: library curation (men + `libC` bases, ageing variants, contact-sheet review), then `build_lib.py index`, screenshots of dossiers/creator at several sizes, `docs/COMPLETION.md` portrait row.

## 2026-12-04 (later): core gameplay directive, first batch
- ChatGPT findings fixed with tests: presidential results attribute each candidate's own electoral and popular votes (`ctLine`, `tests/rivalry.test.js`, `tests/m13.test.js`); duplicate bills are detected by the complete normalized provisions (`provSig`, `tests/dupbill.test.js`); a Governor's or President's request that becomes law is credited as the administration's accomplishment (`lawOf`, `tests/execcredit.test.js`); community-project memories record intentions at the decision and accomplishments only on success (`projects.js`, `tests/projectmemory.test.js`); "political capital" wording removed ("Reach out (1 slot)").
- Legislature: bills show a "Where it stands / Next step" panel (`pathOf`/`pathH`, `tests/pathh.test.js`): the blocker, the count, the objections members actually cite and the most useful move now.
- Executive distinctiveness (`tests/deskdeal.test.js`): the Executive tab opens with "Your legislative program" (`progH`: who controls each chamber, the leader and the relationship, pending requests with their blocker and next step, bills waiting for a signature). Signing or vetoing a legislator's bill is remembered by the sponsor (`deskTell`); an executive's version of a vote trade is a promise to sign (`k:"sign"` deals), kept or broken by the decision. The desk panel (`deskH`) shows the override margin per chamber, from the recorded roll calls.
- Still open in this stream: agenda setting (State of the State priorities), cabinet relevance to bills, implementation consequences, deeper coalition mechanics in committee.
- Platform for executives: `agendaOf` counts the administration's requests and the player's executive orders ("By order"), not only bills the player sponsors; orders mark the issue as attempted (`tests/execagenda.test.js`).
- Coalition view (`blocsOf`/`blocH`, `tests/blocs.test.js`) in the bill campaign panel; allies under fire (`STY.ald`, `tests/ally.test.js`), the positive counterpart of rivalries.
- Executive levers in the vote model (`tests/vetothreat.test.js`): an administration request carries an `executive` term in `V()` (the member's standing with the Governor or President); `vetoWarn` puts a veto threat on another member's bill (a slot; the executive's party weighs it through the `veto` term, the sponsor remembers it, and signing afterwards is recorded as backing down). The desk panel also reports the implementing department's performance and staffing.
- Bug found by the suite while adding these: `govTick` (other states' governors) retired a governor who had meanwhile become President, deleting the Presidency's `now` field. Fixed (`up` branch); `tests/ally.test.js` covers it. `tests/globals.test.js` now guards against two source files declaring the same global function (a `blocsOf` clash broke the contest engine).
- Annual address (`exAddress`, `tests/address.test.js`): each January an executive may name one priority (a slot). It raises `G.sal` for the issue (read by the `pressure` and `issue` vote terms) and a year later the press reports whether a request, order or law on it followed (`adrKept`).
- Portrait generation paused at the owner's request (about 60 of 100 bases made; they are in the build machine's scratch space and are not in the repository). Nothing in the game depends on them: with an empty library the drawn portraits are used. To resume, see `docs/research/portrait-ai.md`.

## Session note (Session 1, backlog pass)
- Fixed BL-001..010 and BL-018 (see `docs/BACKLOG.md` "Fixed"), plus the `elec.night` share above 100% (`shareOf` clamp). Regression tests in `tests/backlog.test.js`.
- Portrait loader: five age stages and permanent chosen identities (`src/pface.js`, `src/menu.js`, `docs/research/portrait-identity.md`). No art integrated; the SDXL review sheets on `art-review/local-gpu` are unapproved.
- Open: BL-011 (natural progression), BL-012 (repetition), BL-013..017 (accessibility, focus ring, tooltip, ticker, polish), BL-019..021.
- PR #32: all checks green on `ebc4a8f`; the merge itself was blocked by the permission classifier, so it needs the owner (or an allow rule).
- Root causes: BL-027 (rival/other-state seat mix-ups), BL-028 (`relinkMe` replaced the player's chamber-seat copy), BL-029 and BL-030 (stale-text false positives, real duplicates were already prevented) fixed with regression tests.
- NPC decision layer (`src/mind.js`): slices 1 and 2 done (ambition, plans, retirement, comebacks, rivalry-driven feuds, goal-driven favor trading). Next: scandal/vacancy/crisis reactions, governor agendas, cross-caucus coalitions.

## Session note (Session 1, engine integrity and political intelligence, 2026-12-05)
- QA run 47467074424 findings fixed at the root: `save.roundtrip` (the state-senate seat record was replaced by the live player object on load; `relinkMe` now keeps seats that carry `dist` or `cls`), duplicate NPC bills (`billDup` covers bills waiting for the executive and amended versions; a bill sent over is set aside when an identical bill already passed both chambers), governor term limits (per-state rule table in `campaign.js`: 13 none, nine lifetime, Virginia one, the rest two; `m.gn` counts wins; same rule for player, home governor, other states' governors), BL-026 (election prompts carry `yr` and expire with their election), BL-031/032. The QA check `pos.eligible` now asks the game for each state's cap.
- NPC decision layer slice 3: strategic challengers (`mdVuln`, `mdChallenger`), national mood in ambition, comebacks cached per quarter. Interest groups answer enacted laws (`grpLaw`, `grpJudge`). One autosave per advance (`nq`), a measured 18 % of tick time. Game state after 60 quarters is byte-identical before and after the speedups (checked with md5 of `G` on two seeds).
- Tests that depended on chance were made controlled experiments (price comparison at 24 quarters; first seed that loses a House race; more seeds for grid stories; pooled governor approval).
- Open: BL-011 natural progression, BL-012 repetition remainder, BL-015, BL-017, BL-019, BL-020, BL-025; slice 4 of the decision layer (scandal and vacancy reactions, governor agendas, cross-caucus coalitions); a law-consequence ledger with unintended effects (docs/research/benchmarks.md).

## Session note (Session 1, continued, 2026-12-05)
- Owner directive adopted: `docs/OWNER-DIRECTIVE.md` on branch `chatgpt/permanent-project-handbook` (read, not copied, to avoid touching that branch). It makes owner approval of merges mandatory, so earlier "merge when green" practice is superseded: PRs are left open for the owner.
- BL-031b: NPC bills that committees amend into the same text are merged (`mergeTwins`); the last three `leg.duplicate-bills` repros are clean.
- Governors: Indiana, Oregon, Kentucky (one term out) and Montana, Wyoming (two terms out) are modeled with `GVGAP`/`m.gz`, for the player and every NPC (docs/research/candidacy.md has the sources).
- Decision layer slice 4: scandal vacancies are filled by appointment or promotion (`mdSucceed`); NPC governors' agendas respond to their own election prospects (`alMood`).
- Law-consequence ledger (History tab): jobs, poverty, housing, treasury, industries, groups and the voters' verdict at 2, 6 and 12 quarters.
- Open: crisis reactions and cross-caucus coalitions for NPCs; player-governor appointment decision; per-state governor-limit text for the remaining states; BL-011/012/015/017/019/020/025.

## Session note (Session 1, ledger and learning, branch `claude/ledger-gameplay`, 2026-12-05)
- PR #42 (`claude/engine-integrity-2`): CI green on `4a66ea7`, 687 of 687 tests pass locally; held for the owner's merge decision (OWNER-DIRECTIVE.md).
- Law ledger as a game system: verdict, gained/lost lists, household income fifths against other states, follow-up drafts (amend or repeal), colleagues' memories of the outcome. Guide text added (help.js).
- NPC sponsors remember failed bills and bring back narrower versions (about 11 % of NPC bills); tests in tests/mind.test.js.
- Open: crisis reactions, cross-caucus coalitions, player governor appointment decision, ledger for NPC-enacted laws, opponents using a backfiring law in campaigns.

- Core loop (priority 4, first slice): opposition whipping on a bill is now one open inbox item per bill that counts the pressure (instead of one new prompt per quarter) and offers 'Talk to <target>' (opens the negotiation conversation). Tests in tests/mind.test.js. Still repetitive and to be reworked: federal-dispute prompts ('Dispute with Washington over housing grants'), failed-bill prompts, group asks.
- Core loop slice 2: story 'Wait' mutes the same stage for three quarters (`sxMuted`, `s.mute`); whip notices are not re-posted for a bill within eight quarters of an answered one. 40-quarter legislator career inbox: 57 → 34 items. Verified: npm test 701/701, qa quick 0 findings, CI green on cb9e88b.

- BL-100 relationships (PR on `claude/careers-relationships`): `src/alliance.js` adds the cumulative/consecutive service record (`svTick`; `me.sv`), co-sponsorship (`b.cos`, V term `cosTerm`), mentorship/protégés (`me.al`), cross-party record and defeat fade as contest terms, and the endorsement slate (`wrSlate`, now from every chamber and the governors). Measured cause of the 84 -> 5 -> 0 ally collapse in the governor career: votes and favors have half-lives of 10-12 quarters and a governor has no chamber to renew them. Fix: leaving a chamber converts working ties into `bond` memories (half-life 80 quarters); `wrTies/wrReach/wrRound` keep the national network warm for a slot; executives receive summit, delegation and campaign-appearance asks (`wrAsk`). Tests in `tests/alliance.test.js`.
- BL-036/037: evidence gates reactions. `lgStory` returns an "Inconclusive" verdict when evidence is thin; `lgRemember`/`mdVuln`/`grpJudge`/`lawReview` scale by `lgConf`; this also clears `law.ledger-null`. Failed NPC bills are refiled by identified cause (`failCause`/`refiles`).
- Executive relinking: after a governor's election `setExec` now installs the player object itself; the earlier partial copy diverged from a reload in term-gap marks (`gz`), a latent term-limit difference, so the 33 save/load field differences were not all harmless. Regression test in `tests/alliance.test.js`.

## Session note (Freebuff, integrated candidate: packed saves restored, honest benchmark, 2026-12-05)
Benchmarked this branch against the pinned baselines `7615eed` and `a1d5240` with the same harness (`tools/perf-browser.js`, 200 quarters, OH/D/42), two interleaved passes. The first result looked like a 65 ms/quarter win (55-59 ms). It was not: `index.html` no longer loaded `src/pack.js`, `sv()` wrote plain JSON, and the q200 save (6.19 MB) was refused by localStorage - `rpsA` held 0 characters and `SVWARN` had fired. The "gain" was a save that fails immediately; a long career could no longer autosave in the default configuration.
Fixed on this branch:
- `src/pack.js` restored and loaded after `util.js`; `sv()` stores packed text from `SAVE_PACK_AT` up; `ld()`, `mnLoad()` and `slotMeta()` read through `slotRaw`/`slotText`; plain JSON still loads.
- `tests/pack.test.js` and `tests/packhard.test.js` restored, with the autosave test ported to this branch's `SVWARN`/`SVFAIL` contract.
- `tools/qa/lab/longcareer.js` reports the bytes actually stored, and the quota test sizes its simulated quota below the packed save so the failure path is still exercised.
Measured after the fix (interleaved, same harness): quarter p50 106.5-112.9 ms vs 120.9-122.4 (`7615eed`) and 115.5-121.6 (`a1d5240`); `render` 5.3-5.5 ms vs 17.4-19.3 ms (the painted Office banner is 663 DOM nodes instead of 3,795); `save` 85.5-93.0 ms and `tick` 14.5-15.1 ms, unchanged. q200 autosave is 984,880 characters and round-trips with no warning. p95 is worse (239-240 ms vs 159-209 ms): the first packed save at the 1.5 MB threshold is the spike, not investigated further.
No duplicate rendering: 17 player actions each call `render()` exactly once (same on `7615eed`). Dead declarations verified with a substring scan but not deleted, because this branch is under active edit: `profileOf`, `posGap`, `posDist`, `balNeed`, `balOk`, `campCal`, `me0`, `ctMootAll`, `sceneSvg`, `grDone`, `chambersMine`, `isPacked`, `pwJobTxt`, `gameplayStageH`. `swp()` (switch party) has no control anywhere - that is missing functionality, not dead code.
Pre-existing and not introduced here: `tests/review-crew.test.js` "citizen office, banner and active campaign use the same recognition value" and `tests/ui18.test.js` "the desk of a citizen renders..." fail on a clean `fb9ff15` checkout (both assert Office banner markup the visual pass replaced). This branch: 795 of 797 pass.

### Rebased onto `50dfb7b` (current `chatgpt/integrated-alpha`), branch `freebuff/alpha-storage-pack-v2`
The integration branch moved seven commits while this was measured; the missing codec is still missing on its head, so the fix was replayed there. Conflicts: `src/menu.js` only.
Same harness, 200 quarters OH/D/42, one interleaved pass of each tree (the machine was busy, so these are ranges, not a ranking): head `50dfb7b` p50 62.5/78.6 ms with `save` 37.2/48.6 (the refused write), head + fix p50 138.6/152.3 with `save` 113.0/120.8, `a1d5240` p50 120.0/166.0 with `save` 86.6/119.3, `7615eed` p50 128.8/115.8 with `save` 93.8/84.3.
What survives the noise: `render` is 6.8-7.3 ms on the head against 17.3-23.5 ms on the baselines (the painted banner), `tick` is 2-4 ms slower on the head (its newer systems), and the end-to-end quarter is inside the noise band against `a1d5240` once the save actually writes. Payload is comparable (`a1d5240` q200: 6,400,498 plain / 994,045 packed; head: 6,193,649 / 984,880), so the saved state did not grow. The head's own q200 autosave is 984,880 characters, 16% of a 5 MB quota, and reloads.
Full suite on this rebased branch: 797 of 797, including the two Office-banner tests that fail on `fb9ff15` (their newer commits fixed them).

## Session note (Freebuff, political intelligence, branch `freebuff/political-intelligence`, 2026-12-06)
- Audited why the automated career's legislation failed. Two causes, one agent one game. Agent: the script filed bills
  whose committee chair would never schedule a hearing and then refiled the same text (dominant `b.why` = `stall`). Game:
  the calendar gate read momentum, which decays 40% a quarter, so a bill its committee had just reported 32-1 with 74 of
  99 members leaning Yea was called abandoned two quarters later.
- `src/congress.js` / `src/office.js`: pressing a bill (meeting the chair, amendment, public campaign, reintroduction) sets
  `b.pressed`, which does not decay; the leader's urgency test and the chair's "not pressed lately" gate use it. The idle
  bill still dies (`tests/office.test.js` invariant preserved; new test in `tests/political-intelligence.test.js`).
- `src/sim.js`: `ideo` falls back to 0 when a config omits `ix` instead of becoming NaN (it silently poisoned polls and
  every election for a whole career). Regression test added.
- `src/drafting.js`: "Before you file" panel on the drafting desk — committee, chair, whether that chair would schedule a
  hearing today, members leaning Yea vs needed. Read-only, uses `chairOK`/`V`, consumes nothing.
- New QA tooling (no game state edits): `tools/qa/lab/intel.js` (reads the chamber model before filing, targets persuadable
  members, learns from `b.why`), `career-audit.js`, `npc-audit.js`, `tools/qa/play/career-browser.js` (whole careers through
  the real interface), plus `strategist`/`strategist-citizen` in `tools/qa/play/strategies.js`.
- Measured (OH/D, seeds 3/8/12, 40 quarters): `strategist` 15 laws of 23 filed, 12/15 elections vs `legislator` 1 of 42,
  9/15; campaign cash 18-57 instead of 0. Browser: 24-quarter natural career, 2 laws, 3 wins, 332 actions, 0 errors; labelled
  controlled U.S. House career, 2 federal laws, 0 errors.
- NPC autonomy (48 quarters, player idle): 161 new NPC bills, 13 laws, 121 sponsors, 56 NPC-to-NPC deals. Open: NPC output in
  the U.S. House (1-2 laws per 12 years), favors almost never repaid (0 of 97), browser citizen start lost four races.
- Fixed a pre-existing test-harness bug: `tools/qa/lab/provenance.js` glued an absolute temp path onto ROOT (only failed when
  the temp directory was on another drive).
- Verified: `node --test tests/` 841/841; `node --test tests/political-intelligence.test.js` 10/10.

### Session note (Freebuff, political intelligence, second pass, 2026-12-06)
- Pressing a bill is now a two-quarter window (`b.pq`), not a permanent flag: a press buys the quarters in which a
  hearing or floor slot can be arranged, then it lapses. Older saves that carry only `b.pressed` keep the old behavior.
- NPC favors were keyed backwards (`{c: debtor, d: creditor}` searched as the mirror image), so 0 of 97 autonomous
  favors were ever repaid. Now: correct lookup, the sponsor's whip round starts with a debtor, a collection pass calls
  debts in on bills the creditor supports, and the roll call settles them (`favSettle`). A broken debt makes rivals,
  costs integrity and reaches the press. Measured: 381 debts made, 64 collected (17%), 5 broken over 3 seeds/48q;
  seed 8 NPC audit 34 repayments where it was 0.
- A bill that passed one chamber now gets a named carrier there (`carryPick`): a member who supports it, committee
  membership first, with a player choice among up to three. A committee carrier can talk a hostile chair into a
  hearing (`carryVouch`); one who is not on the committee cannot.
- The executive now names its price for a signature (`signAsk`/`signAct`): the cheapest amendment that moves the bill
  toward the executive, paid for in policy, honored by `execStep`, voided if the bill is rewritten. No conditional
  signature; a veto can still be overridden.
- Browser citizen career now wins office: the driver never bought field organization and never started community
  projects (its story choices matched prose, not actions). Seed 12: lost 2028, elected county party chair, lost 2030,
  won the seat 2032, re-elected 2034, 427 actions, 0 errors.
- New QA: `tools/qa/lab/favor-audit.js` (debt creation, collection, breakage per seed). Full suite 846/846.

## Political intelligence, session 3: congressional productivity (2026-12-06)

- Found the cause with a new probe, `tools/qa/lab/congress-funnel.js` (stages per chamber plus a cause for every
  death). Over two 10-year careers the U.S. House introduced 105 NPC bills and passed only 7 into law; the queue was
  never full, but 41% of filings were skipped because the same thirteen bill templates were already law or moving.
- Thirteen more bills (broadband, community schools, child care, small-business and sales-tax relief, rent
  stabilization, public-housing renewal, regulatory relief, border security, defense readiness, trade enforcement,
  open markets, legal immigration), each scored by the problem it answers in the real model. They form a **reservoir**:
  the original thirteen keep first claim and every shared random draw, so no seeded outcome elsewhere shifts; the wider
  set is used once the standing titles are all in force or moving. `genBill` also enforces jurisdiction (the `hard` set
  and a per-template federal/state tag) instead of only receiving it, which also closes the old fallback that could file
  a justice bill in Congress.
- The majority leader can now place the majority's own bill directly on the calendar after a chair refuses it twice,
  when a majority of the chamber supports it (Senate Rule XIV in practice; sources in the research note). The bill still
  has to win the floor and the leader still decides when it is called up. A minority bill is unaffected.
- Measured after: three 12-year careers produce 31 U.S. House laws (was 3.5 per 10-year career), 30 State House and 33
  State Senate laws; the Senate still kills House bills in committee or by filibuster under divided government.
- Full suite 850/850. Stored reference careers regenerated. One energy test's price comparison moved from 24 to 20
  quarters because the two seeded worlds were diverging through endogenous local legislation, not through the cap.
- Every bill that crosses chambers now gets a floor manager there, not only the player's: an NPC bill arriving in the
  Senate is taken up by its best-placed supporter (committee membership first), whose standing is what can win a hearing
  from a hostile chair. Seeds 8/12 over 12 years: Senate laws 7 → 12, with the full suite still green.
- Obstruction has a cost: a majority-party committee chair that holds up a bill most of the chamber supports loses
  standing with colleagues on its own side, and the chamber hears about it. One refusal costs nothing; a second does.

## Political intelligence, session 4: whipping the second chamber (2026-12-06)

- The floor manager now whips the chamber the bill passed into (`carryWhip`). Each quarter, before the leaders count, the
  member carrying a bill on the calendar asks up to two colleagues within reach of a yes, starting with anyone who owes
  them a favor. A commitment is stored in `b.cmt`, where every other vote commitment lives, so `V()` reads it like any
  other deal; a collected favor is marked and settled by the roll call itself (`favSettle`), and a member who refuses the
  ask keeps the debt. Deterministic (`hs`/`hn`), bounded to two asks per bill per quarter.
- The first version whipped at the floor vote and changed nothing: the leader had already decided the bill had the votes
  when it was scheduled. It now runs at the start of `procTick`, so the manager's commitments are in the tally the leader
  reads. A/B on the same seeds, 48 quarters, player idle:

  | seed | NPC laws without the whip | with the whip | of which U.S. House |
  |---|---|---|---|
  | 3 | 28 | 32 | 3 → 7 |
  | 8 | 42 | 39 | 13 → 16 |
  | 12 | 31 | 34 | 8 → 9 |

  Across the three careers: 101 → 105 laws, the U.S. House 24 → 32, the State Senate 33 → 36; the U.S. Senate moved
  against the trend (15 → 11) because its bottleneck is the filibuster and the companion rule, not floor whipping.
- Fixed a real attribution bug from the previous session: the obstruction record was written with `remember()`, which
  stores a member's memory of *the player*. Colleagues were therefore losing standing with the player because a committee
  chair had blocked a bill. The record now belongs to the chair (`m.bot`), the sore colleagues carry it in their own
  career record (`chron`), and `leadSc` and committee assignment weigh it (−2 per record for leadership, −2.5 for a
  chair), so a serial bottler can lose the leadership or the committee at the next election. Nothing is written to any
  member's memory of the player.
- Full suite 854/854, including two new tests (the whip round and its favor, and the obstruction record costing a
  leader the job) and a rewritten obstruction test that now asserts the player's standing is untouched.


### Office completion pass 2

- Added the relationship panel (floor leader, strongest working relationship, rival, with real labels and last memory), casework counts for residents who actually wrote, and staff capacity/payroll runway in the Office rail. Tests: 27 in `tests/office-command.test.js`.
- Natural browser career now runs up to 40 quarters: citizen to State Representative in Q4 2032, Office rendered after the transition; bill died later (`qa-report/career-interface/report.json`). Office audit 70/70 keyboard checks.

## Office command center pass (2026-12, branch `freebuff/office-command-center`)

Baseline `d5310a8` (`chatgpt/interface-clarity-preview`). Scope: the Office screen only.

- Audited the real screen in Chromium for seven roles (private citizen, community organizer, state representative,
  state senator, governor, president, former officeholder). 162 enabled controls were clicked with the game state
  compared before and after: no dead handlers and no no-op controls. The defects were duplication and misdirection,
  not dead buttons.
- Found four competing accounts of the same work (hero count, story panel, "Needs your attention", executive strip),
  executive offices inheriting a legislator's desk, a former official shown job approval and a default 50% "word"
  score, a stale floor-vote offer after leaving the chamber (which `inboxAct` would have recorded), and two citizen
  task lists. See `docs/research/office-interface.md`.
- Rebuilt Office as one command center: a compact header, a single decision desk with one authoritative count
  (`officeWork`), responsibilities that follow the office held, the chief of staff briefing, agenda and standing,
  and a quieter right rail. The platform editor and long guidance collapse; the decisions do not.
- Guarded the stale-vote path in `inboxAct`: a player who no longer sits in the chamber gets an explanation and no
  vote is recorded.
- Added `tests/office-command.test.js` (10 tests: single count, signature counting, render purity across roles, role
  duties, executive numbers matching the model, stale-vote guard, single citizen path, honest unknowns, one page
  title, explained disabled controls).
- Tools: `tools/qa/office-audit.js` (click every control, classify the outcome, check disabled reasons, dialogs,
  quarter advance) and `tools/qa/office-shots.js` (seven roles at 1440x900, 390x844 and 140% text). `tools/audit-m16.js`
  now walks the portrait-first wizard; it reports no page errors, text defects or overflow.
- Results: 127 enabled controls across the seven roles, 0 no-op, 0 broken, 0 disabled without a reason; every dialog
  and drawer opened and closed; the quarter advance advanced every role. Evidence in `qa/screenshots/office/`.
  
- Known remaining: simultaneous platform-reminder stories still repeat the same explanatory paragraph (Stories copy),
  and the executive roles were reached with labeled controlled scenarios rather than a natural career to the White House.

- Office completion pass: role-aware briefings and attribution, honest desk notes, painted scene header, filtered press/history, non-decision stories on the desk, and a real keyboard contract in `tools/qa/office-audit.js` (70 checks). Full test suite, Office audit and screenshots at desktop/mobile/140% are green; details in `docs/research/office-interface.md`.

- Office defects and stories briefing pass (vertical slice): the presidential "Out of office" capture was a stale
  off-year story the fixture never cleared; the desk now excludes it for any sitting official and the story engine
  closes it on the next tick. Quiet executive desks carry the decision itself (nominee shortlist with Senate
  arithmetic, vacancy, court vacancy, orders with legal authority), quiet legislative desks lead with a real act and
  its price (rally $8k + slot, House discharge, or drafting), and read-only files are never the first control. The
  #141 staging candidate's enacted-law follow-up row is ported. Stories are briefings: people, stakes, decision,
  recorded consequences, then history; option costs are printed as prices; approved scenes are reused per kind, none
  replaced. Dossier and endorsement controls now state their effect as well as their cost. Known remaining: executive
  shortlist is two clicks, no new artwork for story kinds, flat relationship distribution at career start, Elections
  campaign/election-night redesign still to do, People/Elections/Chamber verified at 1440-2560 (Office and Stories at
  3840). Evidence: QA/vertical-slice/PRIORITY-REPORT.md.

- Desktop acceptance pass (fold, statewide constituencies, campaign results, people): the Stories decision was
  measured, not assumed — at 1440×900 its options began at y=805 under a bar at y=829, so half of the first row and
  all of the second were unusable, and keyboard focus also parked the last control under the bar. The situation
  header lost its duplicate banner paragraph and title, the cast and its label share one row, the briefing blocks
  are tighter, `scroll-padding-bottom` keeps a focused control clear of the bar, and a 720 px window drops the
  banner's duplicated heading. Measured result: at 1440 all four options are fully visible, hit-testable and
  keyboard-clear; at 1280 the first row is visible at rest and everything clears at the end of the scroll
  (`tools/qa/decision-fold.js`, `tools/qa/campaign-shots.js`). The presidential constituency panel no longer
  reports a district archetype's competitiveness, income index and drift: a governor reads the state's
  unemployment against the national figure and the chamber they face; a president reads the states' partisan split,
  the House balance and population-weighted pay. Election night is a broadcast with the folio removed and the race
  title in a slim band; after the race the campaign object is gone, so the count is kept on the night itself and
  Elections leads with an official result — winner, shares, reporting areas, and how far the last poll was from the
  outcome. A presidential night crashed on a missing national share (found by `audit-m16`); it is now weighted
  across the states and covered by a test. People gained a coalition block (nearest and coolest member, alliances,
  rivalries) and a dated ledger of what the chamber remembers, with an honest empty state instead of a flat chart.
  Research: `docs/research/election-reporting.md`. Artwork: three environments reviewed at full size, only
  `campaign-hq.webp` recommended for replacement, none replaced, no generation submitted (`docs/ART-COHERENCE.md`).
  Performance (120 quarters, Chrome, 1440×900): tick 20-34 ms, render 8-10 ms, autosave 89-138 ms, heap 35 MB,
  save 787k chars — persistence, not graphics, is the remaining slow part.
  Known remaining: `campaign-hq.webp` still shows a flatter, emptier language than the rest; the executive shortlist
  is still two clicks (opening a shortlist consumes the generator's random stream, so it stays a deliberate act);
  mid-page content can still pass under the fixed bar while scrolling at 1920/2560, though nothing is unreachable.
  Evidence: QA/vertical-slice/PRIORITY-REPORT.md, QA/screenshots/screens/{final-ui,campaign}/.
