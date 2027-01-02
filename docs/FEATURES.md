# Federalis: permanent feature catalog

This is the single list of what Federalis contains. Every feature has an owner module, a guide topic where it exists, and a status. The detailed acceptance
state of each system lives in `docs/COMPLETION.md`; research notes live in `docs/research/`; the rules that keep the code consistent live in `CLAUDE.md`.

**How to keep this file true.** Add a row when a feature ships, change its status when its completion state changes, and never list something that does not
exist. A feature that is only designed goes in the "Planned" section at the end, not in the tables. Status words: **Playable** (works end to end in a real
playthrough), **Partial** (works, with known gaps listed in COMPLETION.md), **Prototype** (not in the game).

## Player and career
| Feature | What the player can do | Module | Status |
| --- | --- | --- | --- |
| Character creation | Name, presentation, background, party or independent, home state, seat type, appearance, beliefs on 14 policy areas | `menu.js`, `look.js`, `beliefs.js` | Playable |
| Private citizen and organizer starts | Build a base from nothing: encounters, petition drive, forum, endorsements, volunteer crew, community projects | `grassroots.js`, `crew.js`, `projects.js`, `stories.js` (`STY.out`) | Playable |
| Candidacy | Running is gated only by legal eligibility; viability is a separate, explained measure; a deliberate two-step declaration | `candidacy.js`, `career.js` | Playable |
| Campaigns and elections | Primaries, general elections, ballot access per state and office, filing fees, activities that feed the vote model, election night | `contest.js`, `career.js`, `hq.js`, `polling.js` | Playable |
| Career ladder | Citizen, local organizer, state legislator, governor, Congress, President; out-of-office life and comebacks | `career.js`, `campaign.js`, `stories.js` | Playable |
| Polling | Name recognition, favorability, job approval and ballot support kept separate, published with pollster, sample and margin | `polling.js`, `pollwatch.js` | Playable |
| History and record | Votes, attendance, party unity, laws with measured results, allies and rivals, timeline, almanac of the world | `screens.js`, `almanac.js` | Playable |
| Saves | Transactional load, versioned migrations, autosave, export and import text | `sim.js` | Playable |

## Legislation
| Feature | What the player can do | Module | Status |
| --- | --- | --- | --- |
| Custom bill drafting | Write provisions in plain English; the parser returns what it cannot model with a reason; fiscal, distributional and two-year projections | `drafting.js`, `parser.js`, `policy.js` | Playable |
| Enforceable laws | Enacted provisions change the real model (taxes, wages, spending, regulation, energy, justice) and can be repealed | `policy.js`, `congress.js`, `economy.js` | Playable |
| Chambers and procedure | Four chambers, committees, calendars, floor votes, other chamber, conference, signature or veto, override | `congress.js`, `docs/research/legislative-procedure.md` | Partial |
| Negotiation | Talk to members; deals and commitments; amendments; hearings with testimony; discharge petitions | `office.js`, `screens.js` | Playable |
| Caucuses and factions | Caucuses form around shared concerns and enter votes through one explainable term | `world.js` | Playable |
| Rivalries | A colleague with real grievances becomes a marked rival: votes against your bills, spreads doubts, refuses meetings; mend it, answer it publicly or work the colleagues they court | `stories.js` (`STY.rvl`), `office.js` | Playable |
| Blocs (coalition view) | Open any bill you carry: factions among the deciding members with Yea/undecided/Nay counts, the most common stated concern, and a button to talk to the most movable member | `screens.js` (`blocsOf`) | Playable |
| Allies under fire | A close ally is attacked at home for something they did for you; stand with them (costs with their opponents), advise quietly, or stay away; a defended ally later commits to your bill | `stories.js` (`STY.ald`) | Playable |
| Bill path panel | Every bill you carry or request shows where it stands, who blocks it, the objections members actually cite and the best next step | `screens.js` (`pathOf`) | Playable |
| Relationships and memory | Dated, decaying memories drive every attitude; no flat bonuses | `office.js` (`remember`, `V`) | Playable |

## Government
| Feature | What the player can do | Module | Status |
| --- | --- | --- | --- |
| Executive government | Cabinet nominations and hearings, agency leaders and performance, executive orders with legal authority, budgets, crises | `exec.js`, `govui.js` | Playable |
| Courts | Persistent justices, cases from enacted laws and orders, injunction to Supreme Court, precedent, partial invalidation, nominations | `courts.js`, `govui.js` | Playable |
| Criminal justice | State justice systems, policing, corrections, ready-made drafts, state comparison | `justice.js`, `justui.js` | Playable |
| Foreign affairs and defense | Defense readiness, world tension, alliances, tariffs, immigration (federal only) | `foreign.js` | Partial |
| Executive legislative program | Governor and President work requests through leaders, promise to sign members' bills, decide at the desk with override margins shown; sponsors remember; the annual address names a priority the press later checks; veto threats move the executive's own party; trust in the executive is a visible term in members' votes | `govui.js` (`progH`), `congress.js` (`deskTell`), `screens.js` (`deskH`) | Playable |
| State and federal conflict | Disputes between a state and Washington, disaster aid, oversight | `exec.js` | Playable |

## Economy and world
| Feature | What the player can do | Module | Status |
| --- | --- | --- | --- |
| State economies | Cohort model per state: jobs, wages, poverty, housing, reserves | `econ.js`, `economy.js` | Playable |
| National economy and Fed | National aggregates, independent Federal Reserve, federal ledger without double counting | `macro.js`, `fiscal.js` | Playable |
| Energy and environment | One grid per state, plants as projects, rate cases, grid emergencies, federal incentives | `energy.js`, `energyui.js` | Playable |
| Living world | NPC politics in every state, feuds, favors, elections, press outlets, governors and legislatures that act on their own beliefs | `world.js`, `almanac.js`, `campaign.js` | Playable |
| Stories | Authored multi-stage stories with persistent cast; every option changes the real model | `story.js`, `stories.js`, `storyui.js` | Playable |

## Presentation
| Feature | What the player sees | Module | Status |
| --- | --- | --- | --- |
| Interface | Tabs for every system, banners with procedural scenes, tooltips, keyboard shortcuts, settings | `ui.js`, `ui3.css`, `menu.js`, `scenes.js` | Playable |
| Guide | Searchable in-game handbook and encyclopedia, contextual help | `help.js`, `encyc.js` | Playable |
| Portraits (shipped) | Painted SVG portraits derived from each person's appearance | `look.js`, `paint.js` | Playable, art quality below target |
| Portraits (AI-painted library) | Pre-rendered painted portraits matched to appearance, identity-preserving ageing, creator face picker, distinct faces for prominent people | `src/pface.js`, `tools/portraits_ai/`, `docs/research/portrait-ai.md` | Loader ready (five age stages, permanent chosen identity), no art installed: the drawn portraits are used. See `docs/research/portrait-identity.md` |
| Maps and charts | US map from public-domain boundaries, hemicycles, economic charts | `art.js`, `mapdata.js` | Playable |

## Tooling and quality
| Feature | Purpose | Where |
| --- | --- | --- |
| Test suite | `npm test`; regression and effect tests per mechanism | `tests/` |
| Fuzz and soak | Random legal play (including governors and Presidents); 50-year idle stability | `tools/fuzz.js`, `tools/soak.js` |
| Graphical playtests and audits | Playwright runs with screenshots; interface audit | `tools/playtest*.js`, `tools/qa-*.js`, `tools/audit-m16.js` |
| Packaging | Offline zip with no build step | `tools/package.js` |

## NPC careers
- NPC politicians hold persistent goals, weigh each next office by a named-term utility, climb through realistic stepping stones, retire for reasons, plan comebacks after defeat, feud with rivals for the same office and trade favors according to their goals (`src/mind.js`). The People dossier states each person's aim in plain words.

## Planned (not in the game)
- AI-painted portrait library integrated with save persistence and identity-preserving ageing.
- Deeper committee proceedings (readings, motions, calendars): see "Bill procedure and committees" in COMPLETION.md.
- Healthcare, education and immigration as full systems rather than policy levers.
