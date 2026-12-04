// ---- How to Play: a structured, searchable in-game guide.
// All content is static text written for this game (no player input appears here), so it is not escaped.
// Typing in the search box updates the list in place; it never calls render().
const GCAT=[["start","Getting started"],["path","Your career"],["res","Time and resources"],["law","Making law"],["ppl","People and politics"],["elec","Elections and campaigns"],["gov","Government"],["eco","Economy and public policy"],["scr","Screen by screen"],["ref","Reference"]];
const GTAB={Office:"s-office",Stories:"s-stories",People:"s-people",Elections:"s-elections",Legislature:"s-chamber",Draft:"s-draft",Laws:"s-laws",Executive:"s-exec",Courts:"s-courts",Justice:"s-justice",State:"s-nation",Economy:"s-economy",Energy:"s-energy",News:"s-press",History:"s-history"};
const GU=(s)=>s.trim();
const GT=[
{id:"welcome",c:"start",t:"What this game is",k:"overview goal premise sandbox",h:GU(`
<p>Republic is a political career sandbox. You play one person from a first run for office through the legislature, executive office, the courts and the national stage, if you can get there. Nothing is scripted: the other politicians are persistent individuals with memories, beliefs and ambitions, and the economy, the other 49 states and the press keep moving whether or not you act.</p>
<p>There is no score and no required path. Your goals are whatever you decide: pass a law you believe in, win a seat, hold a coalition together, or simply survive a bad year.</p>
<details open><summary>How time works</summary><p>The game runs in <b>quarters</b> (three months). Press <b>Advance a quarter</b> at the bottom of the screen to move time forward. Elections, hearings, scandals, budgets and the economy all happen on the calendar. <b>Advance a year</b> moves four quarters and stops early if something needs you.</p></details>
<details><summary>What limits you</summary><p>There is no political capital or currency of favors. You are limited by your <b>schedule</b> (what you can do each quarter), your <b>office budget</b>, your <b>staff</b>, the <b>trust</b> others have in you and the institutions around you. Read <i>Time and resources</i> next.</p></details>
<details><summary>Offline and saving</summary><p>Everything runs in your browser from the folder you unzipped. No internet, account or payment is needed. Your game saves to this browser every quarter (slot A); use <b>Save &amp; Load</b> to keep several saves or to export a file.</p></details>`)},
{id:"first",c:"start",t:"Your first quarter",k:"tutorial walkthrough begin first day checklist",h:GU(`
<p>You do not have to follow a path, but this is a reliable first quarter for a sitting legislator.</p>
<div class="step"><i>1</i><span><b>Choose a platform.</b> On the Office screen, pick up to three issues you promised to work on. Voters and groups judge you by it. Your starting choices from character creation are already filled in.</span></div>
<div class="step"><i>2</i><span><b>Answer your inbox.</b> Under <i>Needs your attention</i>, constituents, groups and colleagues ask for things. A good answer builds standing; a broken promise is remembered.</span></div>
<div class="step"><i>3</i><span><b>Draft a small bill.</b> Open <b>Drafting</b>, add a template such as “Spend $200 million on education.”, press <b>Analyze bill</b>, read the cost and the projected vote, then introduce it.</span></div>
<div class="step"><i>4</i><span><b>Meet the members who matter.</b> In the <b>Chamber</b>, click a seat to open that member’s dossier. See what they care about before you ask for anything.</span></div>
<div class="step"><i>5</i><span><b>Advance a quarter</b> and read what changed in <i>Last quarters</i> and the press.</span></div>
<p class="m">The first-day card on the Office screen ticks these off for you and closes with <b>Close briefing</b>.</p>`)},
{id:"interface",c:"start",t:"The screen and its controls",k:"interface navigation rail top bar banner bottom bar layout menu",h:GU(`
<details open><summary>Navigation (left)</summary><p>The left rail groups the game’s screens: <b>Career</b> (Office, Stories, People, Elections), <b>Legislature</b> (Chamber, Drafting, Laws), <b>Government</b> (Executive, Courts, Justice), <b>The Nation</b> (Nation, Economy, Energy) and <b>Information</b> (Press, History). A gold number badge on Office counts the matters waiting for you. The lower buttons open this guide, Save &amp; Load, Settings and the main menu.</p></details>
<details open><summary>Top bar</summary><p>The top bar shows who you are and your five working limits. Hover or tab to any of them for an explanation:</p>
<ul><li><b>Approval</b>: how the public sees you.</li><li><b>Schedule</b>: filled dots are open slots this quarter.</li><li><b>Office Budget</b>: pays staff and legislative counsel.</li><li><b>Campaign Funds</b>: money for campaigns, kept apart from the office budget.</li><li><b>Staff</b>: people working for you.</li></ul></details>
<details><summary>Banner and cards</summary><p>Each screen opens with a banner that names the screen and shows one key fact. Below it, dark cards hold information and controls. Cream-colored paper marks documents: briefings, bills, newspapers and case files.</p></details>
<details><summary>Question marks and hovering</summary><p>A small <b>?</b> or any outlined bar, chip or badge explains itself when you hover over it or focus it with the Tab key. Nothing important is hidden behind a hover: the same facts are always available in this guide.</p></details>
<details><summary>Bottom bar</summary><p>The bottom bar shows the date, the next event on the calendar, and the buttons that move time forward.</p></details>`)},
{id:"keys",c:"start",t:"Keyboard shortcuts and settings",k:"keyboard shortcuts keys settings accessibility text size scale reduce motion fullscreen",h:GU(`
<table class="gt"><tr><td><span class="kbd">1</span>–<span class="kbd">9</span>, <span class="kbd">0</span></td><td>Open a screen in rail order (Office, Stories, People, Elections, Chamber, Drafting, Laws, Executive, Courts, Justice)</td></tr>
<tr><td><span class="kbd">[</span> <span class="kbd">]</span></td><td>Previous or next screen</td></tr>
<tr><td><span class="kbd">N</span></td><td>Advance one quarter</td></tr><tr><td><span class="kbd">Y</span></td><td>Advance one year</td></tr>
<tr><td><span class="kbd">M</span></td><td>Open Save &amp; Load</td></tr><tr><td><span class="kbd">H</span> or <span class="kbd">?</span></td><td>Open this guide</td></tr>
<tr><td><span class="kbd">,</span></td><td>Settings</td></tr><tr><td><span class="kbd">F</span></td><td>Toggle fullscreen</td></tr><tr><td><span class="kbd">Esc</span></td><td>Close a panel, or open the game menu</td></tr></table>
<p>Shortcuts are ignored while you type in a text box. <b>Settings</b> let you scale the interface, scale text, turn animations off and reduce motion; they are stored in this browser.</p>`)},

{id:"starts",c:"path",t:"Ways to begin a career",k:"start sitting legislator organizer citizen scratch new career wizard",h:GU(`
<p>The character wizard offers three starts. All of them are real paths with their own early game.</p>
<details open><summary>Sitting legislator</summary><p>You already hold a seat in your state legislature and begin with a desk, a small budget, staff and a chamber to work. This is the traditional path: pass laws, build relationships and keep your seat.</p></details>
<details open><summary>Community organizer</summary><p>You hold no office, but you start with a volunteer organization and a coalition behind you. You build standing in the district, then run for a seat that belongs to someone else. You cannot introduce bills until you win.</p></details>
<details open><summary>Private citizen</summary><p>Nobody knows your name and nobody owes you anything. You work from the ground up: knock doors, host house meetings, hold fundraisers, work the party committees and earn allies. Your desk shows the <b>path to the ballot</b> and your <b>standing</b>: name recognition, volunteer organization, party allies and campaign funds.</p></details>
<details><summary>Declaring from outside office</summary><p>Only the law limits you: age and residency. Standing decides how hard the race will be, not whether you may file. When you are ready, open <b>Elections</b>, choose the office and declare. Filing is open only in the months before each election.</p></details>`)},
{id:"identity",c:"path",t:"Beliefs, background and platform",k:"beliefs positions ideology background party platform identity independent",h:GU(`
<p>Your <b>beliefs</b> (14 policy areas) shape how groups and voters see you and how you vote by instinct. Other politicians have beliefs too, so a member’s votes are explained by what they care about, not by chance.</p>
<details open><summary>Background</summary><p>Your pre-political career gives you contacts, a reputation with some groups and a different feel to your first term. A union organizer starts with labor’s goodwill; a business owner starts with the Chamber’s.</p></details>
<details><summary>Platform</summary><p>Your platform is up to three issues you promised to work on. Passing laws on them earns credit. Ignoring them for a year costs you with voters and the groups that care.</p></details>
<details><summary>Independents</summary><p>You may run outside the parties. You then have no caucus to lean on, so every vote is earned one member at a time.</p></details>
<p class="m">Your look is set in character creation and ages with the years; it is never changed behind your back.</p>`)},

{id:"slots",c:"res",t:"Schedule, budget and staff",k:"schedule slots pips office budget staff capacity limits time",h:GU(`
<details open><summary>Schedule</summary><p>Your schedule is the number of meetings and actions you can take in a quarter. Filled dots are open slots; empty dots are used. Slots refill every quarter. Each staffer adds one.</p>
<p>Calling someone who already trusts you is free. Meeting a member who does not yet trust you, running a campaign activity or working a story uses a slot.</p></details>
<details open><summary>Office budget</summary><p>The office budget pays staff salaries and legislative counsel (for example, to redraft an amendment). It refills each quarter according to your office. If salaries exceed it, your staff shrinks.</p></details>
<details open><summary>Staff</summary><p>Staff add schedule slots and let you prepare more bills each quarter. They cost salary every quarter from the office budget. A citizen has no office, no staff and no budget.</p></details>
<details><summary>Campaign funds</summary><p>Campaign money comes from donors and pays for campaign activities. It is kept apart from the office budget and cannot be spent on staff. Money buys exposure that fades each quarter; it never buys votes directly.</p></details>`)},
{id:"approval",c:"res",t:"Approval, trust and your word",k:"approval trust word promises relationships reputation memory",h:GU(`
<details open><summary>Approval</summary><p>Approval is the public’s view of you. It comes from your record: laws passed, promises kept, constituent service, failures and scandals. No single law raises it directly. It feeds the polls on election day; see <i>Poll Watch</i>.</p></details>
<details open><summary>Trust</summary><p>Trust is how much a person or group believes you. It comes only from what has actually happened between you: votes, kept or broken promises, favors and slights. Time softens most of it; betrayals fade slowly. On the People screen, a bar growing to the right means they trust you; to the left, they distrust you; empty means neutral or unknown.</p></details>
<details open><summary>Your word</summary><p>Your word is the share of commitments you kept. Members and groups hear when you break one, and every promise is remembered with its date.</p></details>
<details><summary>Momentum</summary><p>Momentum is how hard you are pressing one bill. It fades every quarter; meeting members, amending and rallying keep it alive.</p></details>`)},

{id:"draft",c:"law",t:"Drafting a bill",k:"draft bill write syntax examples analyze templates provisions tax spending rejected title",h:GU(`
<p>Open <b>Drafting</b>. Write one provision per sentence. Put <b>Title: My Act</b> on the first line to name it. Anything the desk cannot model is returned to you as <b>rejected</b>, with the reason; nothing is silently dropped.</p>
<details open><summary>Examples the desk understands</summary>
<ul class="ex"><li>Raise sales tax by 0.5 points.</li><li>Raise the income tax by 1 point on incomes over $200,000.</li><li>Spend $200 million on education.</li><li>Pay $500 a year to every veteran.</li><li>Create a $1,000 child tax credit.</li><li>Build 20,000 homes over 5 years at $200,000 each.</li><li>Raise the minimum wage by $1.</li><li>Cap rent increases at 3%.</li><li>Grant $100 million to schools over 3 years.</li><li>This program expires in 5 years.</li></ul>
<p>Use the template buttons under the text box to add any of these.</p></details>
<details><summary>Groups, lifetimes and dates</summary><p>Targeted programs name a group (seniors, veterans, children, students, disabled). Add a lifetime (“for 3 years”) or a date (“in 2 years”, “starting 2029”). Repeals and amendments to existing laws are supported.</p></details>
<details><summary>Analyze, then introduce</summary><p><b>Analyze bill</b> shows each provision, what it costs, who gains and loses, and how the chamber would vote today. Revise the text and analyze again as often as you like. Introduce it only when you are ready; introduction uses one of your bill slots for the quarter.</p></details>
<details><summary>Federal and state law</summary><p>Federal laws are titled “[Federal]”. Some subjects belong to one level only: tariffs, immigration and defense are federal; criminal justice is a state matter; Congress cannot authorize power plants or set retail rates. The desk tells you when a provision is at the wrong level.</p></details>
<details><summary>If you hold no office</summary><p>Only members can introduce bills. A citizen or organizer can still draft and analyze to learn what a bill would do.</p></details>`)},
{id:"floor",c:"law",t:"From committee to law",k:"committee floor roll call vote yea nay present pass veto governor conference procedure",h:GU(`
<p>A bill follows the real order of business: introduction, committee, the floor of the first chamber, the other chamber, and then the executive. At each stage it can be amended, delayed or killed.</p>
<details open><summary>Committees</summary><p>The committee decides whether a bill reaches the floor. Witnesses, hearings and the chair’s priorities matter. Work the chair and swing members before the vote, not after.</p></details>
<details open><summary>Roll calls</summary><p>A vote records <b>Yea</b>, <b>Nay</b>, <b>Present</b> or <b>Not Voting</b>. In Congress a bill passes on more Yeas than Nays, with a quorum present. State chambers need a majority of all members elected, so absences and abstentions work against you.</p></details>
<details open><summary>Why a member votes as they do</summary><p>Open any member’s dossier and read the <b>vote forecast</b>. Each term is explained: their beliefs, their district, their party, their caucus, their relationship with you, their memories and any deal. There are no hidden flat bonuses.</p></details>
<details><summary>Executive action</summary><p>The governor or president may sign, veto or let a bill become law. Vetoes can be overridden by the legislature. Once enacted, a law appears in <b>Laws</b> and starts to act on the economy; it may be challenged in court.</p></details>`)},
{id:"deals",c:"law",t:"Deals, amendments and caucuses",k:"deals negotiation amend amendments caucus whip promise logroll",h:GU(`
<details open><summary>Conversations and deals</summary><p>In a dossier, you can talk to a member: ask for a vote, offer something they want, or answer an objection. Members keep what you say. A deal is a promise with a date; keep it and trust grows, break it and it is remembered for years.</p></details>
<details open><summary>Amendments</summary><p>Members object for specific reasons. Answer the reason with a real change to the text rather than pressing harder. Amending uses counsel from your office budget, and caucuses that have already read the bill re-read it after a change.</p></details>
<details><summary>Caucuses</summary><p>Caucuses are standing coalitions of members who share a concern. The chair reads each bill on the subject, and the caucus backs or opposes it; members, loyal ones especially, tend to follow. If you join, the chair expects you to stand with the caucus, and your votes are remembered.</p></details>`)},

{id:"people",c:"ppl",t:"Reading the People screen",k:"people bars trust meter legend dossier portraits relationships groups members",h:GU(`
<p>The People screen lists the politicians and organized groups that matter to you. Each row is a person; click a name or portrait to open the dossier.</p>
<details open><summary>The trust bar</summary><p>The bar beside a name shows how much that person <b>trusts you</b>. It grows to the right when they trust you and to the left when they distrust you. An empty bar means neutral or unknown. Hover a bar for the exact number. The legend above the list shows each state.</p></details>
<details open><summary>Dossiers</summary><p>A dossier lists a person’s history, record, beliefs, relationships and what they remember about you. Use it before you ask them for anything.</p></details>
<details><summary>Groups</summary><p>Organized groups (business, labor, seniors, teachers and others) are tracked with the same trust measure. Their trust depends on your votes, your platform and what you say.</p></details>`)},
{id:"press",c:"ppl",t:"The press and Poll Watch",k:"press poll watch approval polls news newspapers margin trend drivers",h:GU(`
<details open><summary>Newspapers</summary><p>Three papers with different audiences report what you do. A reporter who has dealt with you remembers it. Open the <b>Press</b> screen and choose <b>Newspapers</b> for the front pages.</p></details>
<details open><summary>Poll Watch</summary><p>The <b>Poll Watch</b> tab on the Press screen is your standing in numbers: your approval, how it has moved, what is driving it and how the electorate divides on the issues. Bars are labeled with plain words; hover any bar for its meaning. The report only reads the game; opening it changes nothing.</p></details>
<details><summary>Polls and elections</summary><p>Polls before an election show what voters currently say. Some factors that decide an election are hidden until election night, so a lead is not a guarantee.</p></details>`)},
{id:"stories",c:"ppl",t:"Stories and decisions",k:"stories decisions situations crisis desk options single use",h:GU(`
<p>Stories are situations built from what is really happening: a budget fight, a scandal, an agency backlog, a court ruling. They ask for decisions at the moment they matter.</p>
<details open><summary>Decisions</summary><p>A <b>Decide</b> button appears only when a story has a live question and at least one available option. Each option can be chosen once at each stage, except repeatable work. Options that use your schedule say “(1 slot)”. Greyed options give the reason they are unavailable.</p></details>
<details><summary>Consequences</summary><p>Choices act on the real model: jobs, reserves, agencies, bills and orders. They are remembered by the people involved and recorded in the story’s log.</p></details>`)},

{id:"candidacy",c:"elec",t:"Running for office",k:"elections candidacy declare run eligibility viability filing term limits ballot",h:GU(`
<details open><summary>Choosing an office</summary><p>On <b>Elections</b>, every office is shown. The only locks are legal: minimum age, residency, term limits and the filing window. Standing, money and record do not forbid you; they decide how hard the race is.</p></details>
<details open><summary>Viability</summary><p>Each office lists what it takes, with the numbers you have and the numbers a credible candidate usually needs. A thin record makes the race uphill; it does not close the door.</p></details>
<details open><summary>Declaring</summary><p>Declaring takes two steps. The first states the consequences, such as giving up your seat, and the second files. After you file, the primary, the debates and the general election come in order on the calendar.</p></details>`)},
{id:"campaign",c:"elec",t:"Campaigning and election night",k:"campaign primary general rally ads money activities polls election night results",h:GU(`
<details open><summary>Campaign activities</summary><p>Campaign money buys activities such as rallies and advertising. Each feeds the real election model, and the effect fades over time, so timing matters. There is no flat money bonus.</p></details>
<details open><summary>Primaries and the general election</summary><p>Rivals file and run their own campaigns. You win the primary, then the general. Opponents are independent people with their own money and support.</p></details>
<details><summary>Election night</summary><p>Results arrive district by district. The game stops for an unseen election night so you do not miss it. After a loss you stay in the world: see <i>Out of office</i>.</p></details>
<details><summary>Out of office</summary><p>Between offices you work through the Stories screen: party committees, coalitions, writing for the paper, projects in the district. Gains come from relationships, organization and reputation, never from cash.</p></details>`)},

{id:"exec",c:"gov",t:"The executive branch",k:"executive governor president cabinet agencies orders budget crisis veto",h:GU(`
<p>If you hold executive office, the <b>Executive</b> screen is your administration.</p>
<details open><summary>Agencies and cabinet</summary><p>Each agency has a leader, a budget, staff and a performance record, and its results feed back into the economy. Nominations go to confirmation hearings. Leaders may resign or be dismissed.</p></details>
<details open><summary>Executive orders</summary><p>Orders need legal authority from statute, emergency powers, rulemaking or precedent. A weaker basis invites a court challenge. Orders are recorded in the lawbook with their authority.</p></details>
<details><summary>Budgets and crises</summary><p>You propose a budget; the legislature changes it. Crises arrive from the world and ask for decisions with real consequences. Oversight and state–federal disputes can escalate.</p></details>`)},
{id:"courts",c:"gov",t:"Courts and constitutional law",k:"courts justices supreme injunction trial appeal precedent nominations judicial review",h:GU(`
<p>Courts are persistent justices with philosophies. Cases arise from enacted laws and orders and move from injunction to trial to appeal to the Supreme Court.</p>
<details open><summary>How a ruling is reached</summary><p>Each justice’s vote has an explainable score from their philosophy and the law at issue. Courts may uphold, enjoin, or strike a law in whole or in part, and the outcome becomes precedent.</p></details>
<details><summary>Nominations</summary><p>Vacancies are filled by nomination and confirmation. A new justice changes the balance for decades.</p></details>`)},

{id:"econ",c:"eco",t:"The economy and public finance",k:"economy gdp unemployment budget deficit debt taxes fed inflation interest ledger",h:GU(`
<details open><summary>States and the nation</summary><p>Each state has a model of households, workers and businesses. The national economy and an independent Federal Reserve sit above them. State taxes and spending change local jobs and incomes; federal policy changes the whole country.</p></details>
<details open><summary>The federal ledger</summary><p>The federal ledger tracks receipts, outlays, deficits and debt. Federal taxes are counted once. Tariffs, immigration and defense are federal only.</p></details>
<details><summary>Reading a bill’s impact</summary><p>The Drafting analysis estimates what a bill costs, who gains and loses and what it does to jobs and revenue. Estimates are projections, not promises; the real economy can differ.</p></details>`)},
{id:"policy",c:"eco",t:"Justice, energy, foreign affairs and more",k:"criminal justice prisons energy grid plants carbon foreign defense immigration tariffs healthcare education",h:GU(`
<details open><summary>Criminal justice</summary><p>Justice is a state matter: policing, sentencing, prisons and courts in each state. Federal justice bills are rejected with a reason.</p></details>
<details open><summary>Energy</summary><p>The power sector has plants, fuels, permits and rates. Policies change incentives, never capacity directly; new plants are real projects with permits, construction and cost overruns.</p></details>
<details><summary>Foreign affairs, defense, immigration</summary><p>These are federal. They matter to states through budgets, trade and the labor market. Other countries act on their own schedules.</p></details>
<details><summary>Other states</summary><p>All 50 states run their own politics. Governors and legislatures pass real laws that appear in the History screen and may be challenged in court.</p></details>`)},

{id:"s-office",c:"scr",t:"Office",k:"office desk briefing attention inbox platform calendar first day",h:GU(`
<p>Your desk. It opens with a banner, the first-day checklist (new careers only), your briefing, <i>Needs your attention</i>, your platform, the calendar and the last quarters. If you hold no office, the Office screen shows your <b>path to the ballot</b> and your standing instead.</p><p>Start here each quarter: answer what is waiting, then go where the work is.</p>`)},
{id:"s-stories",c:"scr",t:"Stories",k:"stories",h:GU(`<p>Situations that need you, with the decision cards, newspaper clippings and what is happening around the country. See <i>Stories and decisions</i>.</p>`)},
{id:"s-people",c:"scr",t:"People",k:"people",h:GU(`<p>Every politician and group that matters to you, with trust bars and dossiers. See <i>Reading the People screen</i>.</p>`)},
{id:"s-elections",c:"scr",t:"Elections",k:"elections",h:GU(`<p>The calendar of races, the offices you may seek, your record, platform promises and the map. Declare here. After an election, review the results and the former officials list. See <i>Running for office</i>.</p>`)},
{id:"s-chamber",c:"scr",t:"Chamber",k:"chamber legislature hemicycle seats",h:GU(`<p>The hemicycle of your chamber. Click any seat to open that member’s dossier. Open a bill to follow it through committee and the floor, call witnesses, meet swing votes and see roll calls. Switch chambers at the top.</p>`)},
{id:"s-draft",c:"scr",t:"Drafting",k:"drafting",h:GU(`<p>Write and analyze bills. The text box is a sheet of paper; the right-hand cards show cost, effects and the projected vote. See <i>Drafting a bill</i>.</p>`)},
{id:"s-laws",c:"scr",t:"Laws",k:"laws lawbook enacted",h:GU(`<p>The lawbook: every enacted law, with its provisions, dates and effects. Repeal or amend from here.</p>`)},
{id:"s-exec",c:"scr",t:"Executive",k:"executive",h:GU(`<p>Agencies, the cabinet, executive orders, budgets, crises and oversight. See <i>The executive branch</i>. If you do not hold executive office, you can still read how it is run.</p>`)},
{id:"s-courts",c:"scr",t:"Courts",k:"courts",h:GU(`<p>Justices, pending cases, rulings and precedents. See <i>Courts and constitutional law</i>.</p>`)},
{id:"s-justice",c:"scr",t:"Justice",k:"justice",h:GU(`<p>Criminal justice in your state: crime, policing, courts, prisons and the laws that govern them, with the results of reforms over time.</p>`)},
{id:"s-nation",c:"scr",t:"Nation",k:"nation map states",h:GU(`<p>The map of the country: each state’s lean, government and condition. Click a state to see its governor, legislature and recent laws.</p>`)},
{id:"s-economy",c:"scr",t:"Economy",k:"economy",h:GU(`<p>Briefings, charts and tables for your state and the nation: jobs, incomes, prices, the budget and the national ledger. See <i>The economy and public finance</i>.</p>`)},
{id:"s-energy",c:"scr",t:"Energy",k:"energy",h:GU(`<p>The power grid: plants, fuels, permits, rates and the policies that change them. Before any policy, the screen shows the grid you inherited.</p>`)},
{id:"s-press",c:"scr",t:"Press",k:"press news poll watch",h:GU(`<p>Three newspapers and the <b>Poll Watch</b> report. See <i>The press and Poll Watch</i>.</p>`)},
{id:"s-history",c:"scr",t:"History",k:"history almanac archive",h:GU(`<p>The almanac of the world: notable and landmark events from all 50 states, with the people involved. Landmark entries are kept permanently.</p>`)},

{id:"legend",c:"ref",t:"Icons and indicators",k:"icons indicators legend badge dots pips bars colors gold red green",h:GU(`
<table class="gt"><tr><td><b>Gold number on Office</b></td><td>That many matters are waiting on your desk.</td></tr>
<tr><td><b>Filled and empty dots</b></td><td>Schedule slots: filled are open, empty are used this quarter.</td></tr>
<tr><td><b>Bar growing right or left</b></td><td>Trust: right means the person trusts you, left means they distrust you, empty is neutral.</td></tr>
<tr><td><b>Name recognition, organization bars</b></td><td>How much of your goal you have reached; hover for the exact figure.</td></tr>
<tr><td><b>Green check on a step</b></td><td>That suggestion is done.</td></tr>
<tr><td><b>Red or blue (map, seats)</b></td><td>Republican and Democratic leaning. Independents and others carry their own marks.</td></tr>
<tr><td><b>Cream paper</b></td><td>A document: briefing, bill, newspaper or case file.</td></tr>
<tr><td><b>Stamp such as DEVELOPING</b></td><td>The state of a story: developing, breaking, awaiting response or closed.</td></tr></table>`)},
{id:"tips",c:"ref",t:"Strategy tips",k:"tips strategy advice beginner mistakes",h:GU(`
<ul><li><b>Do few things well.</b> Your schedule is small. A relationship you invest in pays back for years.</li><li><b>Read the “why”.</b> Every vote forecast, poll and rating explains itself.</li><li><b>Keep promises you can keep.</b> Say “I will consider it” instead of “yes.”</li><li><b>Amend, do not just press.</b> A member’s objection is usually a fixable detail.</li><li><b>Mind the calendar.</b> Filing windows and budgets are fixed; plan quarters ahead.</li><li><b>Failure is part of play.</b> A lost election is a story, not the end; out of office you rebuild.</li></ul>`)},
{id:"faq",c:"ref",t:"Questions and troubleshooting",k:"faq troubleshooting save load export import error blank offline browser reset lost",h:GU(`
<details open><summary>How do I save?</summary><p>The game autosaves every quarter to slot A in this browser. Open <b>Save &amp; Load</b> to save to other slots or <b>Export file</b> to keep a copy you can move to another computer. <b>Import file</b> loads it back.</p></details>
<details><summary>My save disappeared</summary><p>Saves live in the browser’s storage for this folder. Clearing site data, using a private window or opening the game from a different folder uses different storage. Export a file regularly.</p></details>
<details><summary>Can I play offline?</summary><p>Yes. Unzip the folder and open <b>index.html</b>. No internet is used.</p></details>
<details><summary>The text is too small or too large</summary><p>Open Settings (press <span class="kbd">,</span>) and adjust interface scale and text size.</p></details>
<details><summary>A button is greyed out</summary><p>Hover or focus it: greyed controls give the reason, such as a full schedule or a filing window that has closed.</p></details>`)},
{id:"gloss",c:"ref",t:"Glossary",k:"glossary terms definitions quorum caucus whip filibuster cloture ledger",h:GU(`
<table class="gt"><tr><td><b>Caucus</b></td><td>A standing group of members who share a concern or an identity.</td></tr><tr><td><b>Dossier</b></td><td>A person’s file: history, record, beliefs, relationships and memories of you.</td></tr>
<tr><td><b>Enacted</b></td><td>Passed and signed into law.</td></tr><tr><td><b>Filing window</b></td><td>The months in which a candidate may file for an election.</td></tr>
<tr><td><b>Name recognition</b></td><td>The share of voters who have heard of you.</td></tr><tr><td><b>Quorum</b></td><td>The minimum number of members who must be present to vote.</td></tr>
<tr><td><b>Roll call</b></td><td>A recorded vote: Yea, Nay, Present or Not Voting.</td></tr><tr><td><b>Sunset</b></td><td>A date on which a law expires.</td></tr>
<tr><td><b>Viability</b></td><td>How credible a candidacy is, from standing, money, organization and record.</td></tr></table>`)}
];
let GCUR="welcome",GQ="";
const gTxt=t=>(t.t+" "+t.k+" "+t.h.replace(/<[^>]+>/g," ")).toLowerCase().replace(/&amp;/g,"&");
const gHit=(t,q)=>{const w=q.toLowerCase().split(/\s+/).filter(Boolean),x=gTxt(t);return w.every(a=>x.includes(a))};
function gListH(){const q=GQ.trim();let n=0;const out=GCAT.map(c=>{const ts=GT.filter(t=>t.c==c[0]&&(!q||gHit(t,q)));n+=ts.length;return ts.length?`<div class="gc">${c[1]}</div>${ts.map(t=>`<button class="gi${t.id==GCUR?" on":""}" data-id="${t.id}" onclick="gGo('${t.id}')">${t.t}</button>`).join("")}`:""}).join("");return n?out:`<p class="m" style="padding:8px 4px">No topic matches “${esc(q)}”. Try a shorter word such as “vote”, “trust” or “budget”.</p>`}
function gBodyH(id){const t=GT.find(x=>x.id==id)||GT[0],c=GCAT.find(x=>x[0]==t.c)[1],i=GT.indexOf(t),pv=GT[i-1],nx=GT[i+1];
 return`<div class="gk">${c}</div><h2>${t.t}</h2><div class="gbd">${t.h}</div><div class="gn">${pv?`<button class="s" onclick="gGo('${pv.id}')">← ${pv.t}</button>`:"<span></span>"}${nx?`<button class="s" onclick="gGo('${nx.id}')">${nx.t} →</button>`:""}</div>`}
function gGo(id){GCUR=id;const b=$("gb");if(b){b.innerHTML=gBodyH(id);b.scrollTop=0}const l=$("gl");if(l){l.querySelectorAll?l.querySelectorAll(".gi").forEach(e=>e.classList.toggle("on",e.dataset.id==id)):0}}
function gSearch(v){GQ=v;const l=$("gl");if(l)l.innerHTML=gListH()}
const gScore=(t,q)=>{q=q.toLowerCase();return(t.t.toLowerCase().includes(q)?4:0)+(t.k.includes(q)?2:0)+(gTxt(t).includes(q)?1:0)};
function gEnter(e){if(e.key!="Enter")return;const q=GQ.trim(),h=GT.filter(x=>!q||gHit(x,q)).sort((a,b)=>gScore(b,q)-gScore(a,q));if(h[0])gGo(h[0].id)}
function helpH(){return`<h2 class="gh">How to Play</h2><div class="gw"><nav class="gl" aria-label="Guide topics"><input id="gq" type="search" placeholder="Search the guide" aria-label="Search the guide" value="${esc(GQ)}" oninput="gSearch(this.value)" onkeydown="gEnter(event)" autocomplete="off"><div id="gl">${gListH()}</div></nav><article id="gb" class="gb">${gBodyH(GCUR)}</article></div>`}
function openGuide(id){HLP=1;PRO=null;MNU=0;GQ="";GCUR=id||GTAB[tab]||GCUR;render();if(typeof setTimeout=="function")setTimeout(()=>{const e=document.querySelector&&document.querySelector(".gi.on");if(e&&e.scrollIntoView)e.scrollIntoView({block:"center"})},30)}
