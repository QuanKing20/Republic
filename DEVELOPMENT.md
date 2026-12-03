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
- `tools/playtest.js` + `screenshots/` + `screenshots/PLAYTEST_REPORT.md`. 102 tests.

## Done (Milestone 6: living careers, elections and campaigns) — `src/campaign.js`, `src/contest.js`, `src/career.js`, `src/hq.js`
- **Critical bug fixed:** presidential results used fixed spending (`sD:100,sR:100`), so money never changed any state. Every race (president included) now runs through one contest engine; money only matters through activities. Test: same seed, $0 vs $1M changes all 51 states, and a targeted state ad buy beats the same money spread nationally.
- **Persistent identities** (`campaign.js`): a politician keeps one id for life. Newcomers get new ids (seat ids are no longer reused). Defeated/retired people move to `G.pool` (resolved by `who()`), keeping memories, career log (`car`), rivalries and ambitions; they can return as comebacks, challenge incumbents, run for higher office. Governor and President are real people too (term limits, a governor who wins the presidency is replaced).
- **NPC elections** (`chamberRace`): incumbents retire, face named challengers (some are comebacks), open seats are decided in primaries that favour committed partisans; state legislators move up to Senate/House seats and are replaced by fresh appointees; news reports notable defeats, retirements and comebacks.
- **Contests** (`contest.js`): named candidates with strategy (attack / grassroots / front-runner / air war), strengths and weaknesses, per-contest campaign state (recognition, favorability, ad exposure, ground game, local presence by voter bloc, endorsements, debate). Vote model terms: name recognition, favorability, advertising, ground game, local presence, endorsements, local issues (record-based), debate, plus hidden late-decider/turnout/noise terms that are never shown in polls. Party primaries (presidential primaries run in three rounds with withdrawals); independents/third parties split the vote by ideology; a defeated primary candidate can petition as an independent.
- **Campaign HQ** (Elections tab, `hq.js`): fundraising, record ads vs contrast ads (backfire when the target has no real weakness), field work, appearances by voter bloc (cost schedule slots and count as missed days that opponents attack), town halls (reveal opponents and local issues), debate prep, endorsements (asked of real people, accepted or refused by relationship), hired staff with salaries (manager, pollster, field director, communications director), targeted battleground ad buys for the presidency. Exposure fades each quarter; recognition lasts. Opponents raise and spend on their own and attack. Polls carry a margin of error; the "what moved" list explains changes without revealing hidden terms.
- **Career ladder**: higher offices are gated by years served, laws actually enacted, colleagues in your party, standing with party leaders, a statewide/national profile (`ready()`); the HQ lists exactly what is missing. Accomplishments (`me.acc`, enacted laws) are kept apart from effort (`me.eff`, bills filed); ad credibility and platform promises use the difference. Leadership ranking inside your chamber is shown.
- **Election night**: precinct/state reporting animation, running totals, map for presidential nights, consequences, other results of the night. Losing office keeps your record; the winner is a named person who remembers you; `lost` counter and a comeback milestone.
- Calendar: filing deadline, primary, debate, election. Save version 7 (`MIGR[6]`); loading rebinds campaign candidates to canonical people.
- `tools/playtest-m6.js`, `screenshots/m6/`, `screenshots/m6/PLAYTEST_REPORT.md`. 126 tests.

## Done (Milestone 7: audit fixes, executive government, courts) — `src/exec.js`, `src/courts.js`, `src/govui.js`
**Audit fixes (all regression-tested in `tests/m7.test.js`, Part A):** NPC-only gov/pres races never include the player; ad stock decays once per quarter; vote shares are clamped and always sum to 100% (independents included); re-selecting the current campaign keeps progress and nominations; independents are persistent identities with caucus relationships (no forced D/R conversion); the Electoral College needs 270 and falls to contingent elections (House by state delegation); term limits, eligibility (age/office), incumbency and vacancy handling audited; weak assertions strengthened.
- **Executive** (`G.ex`, Executive tab): agencies with leaders, budgets, staffing, performance (performance changes program effectiveness in the economy); cabinet nominations → Senate hearings/confirmation, resignations, dismissals (all remembered by `remember()`); executive orders as enacted law items with legal authority from statutes / emergency powers / notice-and-comment / precedent; budget proposals, negotiation, continuing resolutions; disasters and emergencies (emergency powers lapse); oversight probes; state–federal disputes; briefings with real decisions. Distinct governor and president views (mansion / Oval Office).
- **Courts** (`G.ct`, Courts tab): state and federal benches, Supreme Court justices with persistent identities, philosophies and appointment histories; nominations and confirmation; cases arise from actually enacted laws and executive orders; injunction → trial → appeal → Supreme Court; each justice's vote is an explainable score (claim strength, ideology, deference, doctrine, precedent, argument fit); upholds, strikes or partly strikes specific provisions; precedent log; struck orders have consequences.
- Save version 8 (`MIGR[7]`), `exInit()/ctInit()` rebuild on load.
- **Natural playtest** (`tools/playtest-m7.js`, `screenshots/m7/`, `screenshots/m7/PLAYTEST_REPORT.md`): a bot plays through on-screen controls only (no injected state). Findings fixed: (1) nobody ever became a "friendly" colleague, so the ladder was unreachable by play — enacting your bill now warms its supporters and the ladder counts colleagues with relationship ≥ 8; (2) see report for the rest.

## Known issues
- Parser is still keyword/regex based; only the listed mechanisms exist (no deductions, rebates, phase-ins, wage indexing, non-income brackets, more groups).
- Mechanisms apply to your home state only; other states do not enact laws. Legacy "means-tested" without a cutoff still uses the old welfare flag.
- Income distribution (lognormal), group tax-base shares and grant asset effects are approximations (marked ◐).
- Balanced-budget rationing slows programs but does not repeal them.
- Apportionment and electoral votes are fixed at game start (no census/redistricting); House districts are abstract, not mapped.
- Federal laws are applied to all 50 states with a simplified federal budget (no national debt model yet); other states’ own laws are not simulated through chambers.
- Conference averages numeric fields; the Senate has no holds, amendments from the floor, or unanimous-consent; committees are six fixed topics.
- Executive/courts: no vice-president selection, no impeachment, no legislative term limits; the Senate appointee for a seat the player vacates is not party-adjusted; justices are replaced only by retirement/death; lower-court judges are generic benches.
- UI: charts are sparse early in a game; hemicycle spacing is approximate; portraits are stylised; the parser rejects "spend $X over N years" for ordinary spending.
- Office layer: factions/groups are fixed lists (6 factions, 8 groups); NPC-to-NPC deal-making is not simulated; inbox text is templated so long games will repeat phrasing; no Senate holds or floor amendments yet.

- Elections: other states' governors/legislatures and non-home state races are not simulated individually (presidential outsiders are generated); the player cannot yet bid explicitly for committee chair/party leader (rank is shown and decided by `organize`); debates are one event per cycle; no runoffs, ranked choice or redistricting; independents cannot be NPC incumbents' primary losers in seat races.

## Milestones
1. ~~Parser v2~~ (done).
2. ~~Policy mechanisms, laws, export/import~~ (done).
3. ~~Congress & Senate, committees, filibuster~~ (done).
4. ~~Courts (judicial review), agencies, executive orders~~ (done in Milestone 7).
5. ~~Politicians v2: careers, primaries~~ (done); still open: more parties, scandal depth.
6. Interconnected economy v2: federal budget, debt, trade, sectors.
7. ~~Primaries, campaigns, polling, careers~~ (done in Milestone 6); still open: districts/redistricting, runoffs, ranked choice.
8. Modern graphics: SVG/canvas US map, charts, animations, themes.
