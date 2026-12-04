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
{id:"time",c:"res",t:"How time passes",k:"time quarter year advance calendar date turn pause stops early inbox deadline",h:GU(`
<p>Republic is turn-based. One turn is a <b>quarter</b>: three months. Nothing happens while you read, think or draft; time moves only when you advance it.</p>
<details><summary>Advancing time</summary><p><b>Advance a quarter</b> (the <span class="kbd">N</span> key) moves one quarter. <b>Advance a year</b> (<span class="kbd">Y</span>) moves up to four quarters but stops early when something needs you: a decision with a deadline, an election night you have not seen, or a crisis.</p></details>
<details><summary>What happens in a quarter</summary><p>Committees meet and bills move one step, the economy and the budgets update, other states legislate, campaigns spend, news is printed, people form new memories of you, and your schedule slots refill.</p></details>
<details><summary>The calendar</summary><p>Elections are in November of the election year; filing windows open before them. The bottom bar always shows the date and the next event. An item in your inbox shows its deadline as a quarter.</p></details>
<details><summary>Saving</summary><p>The game saves automatically each quarter to slot A in this browser. You can keep more saves, or export a file, under <b>Save &amp; Load</b>.</p></details>`)},
{id:"trouble",c:"ref",t:"Troubleshooting",k:"problem help stuck cannot can't greyed out button disabled missing error load save slow blank freeze",h:GU(`
<details><summary>A button is greyed out or missing</summary><p>Every unavailable action says why, in its tooltip or in the note beside it: no schedule slot, no authority, not your office, already done this stage, or not open until a later quarter. If the reason is not shown, look in <i>Time and resources</i>.</p></details>
<details><summary>I cannot file a bill</summary><p>Check in order: you hold a seat that can introduce bills; the analysis is current (editing after analysis makes it out of date); rejected provisions have been corrected or accepted; your staff can still prepare a bill this quarter.</p></details>
<details><summary>I cannot run for an office</summary><p>The Elections screen lists what is missing: age, residence, term limits or petition signatures. Only the law locks an office; your record affects how likely you are to win, not whether you may run.</p></details>
<details><summary>Time will not advance</summary><p>An election night you have not viewed, or a decision with a deadline, can stop advancing. Open the item in the inbox or press <b>Skip</b> on election night.</p></details>
<details><summary>The game will not load or looks wrong</summary><p>Open <b>index.html</b> from the unzipped folder, not from inside the zip file. Use a current version of Chrome, Edge, Firefox or Safari. If a save will not load, the old game stays as it was; try another slot. Zoom or text size can be changed under <b>Settings</b>.</p></details>
<details><summary>The text looks cut off</summary><p>Use <b>Settings</b> to reduce the text size, or widen the window. Hover or press Tab on a chip or bar to read its full explanation.</p></details>`)},
{id:"first",c:"start",t:"Your first quarter",k:"tutorial walkthrough begin first day checklist",h:GU(`
<p>You do not have to follow a path, but this is a reliable first quarter for a sitting legislator.</p>
<div class="step"><i>1</i><span><b>Choose a platform.</b> On the Office screen, pick up to three issues you promised to work on. Voters and groups judge you by it. Your starting choices from character creation are already filled in.</span></div>
<div class="step"><i>2</i><span><b>Answer your inbox.</b> Under <i>Needs your attention</i>, constituents, groups and colleagues ask for things. A good answer builds standing; a broken promise is remembered.</span></div>
<div class="step"><i>3</i><span><b>Draft a small bill.</b> Open <b>Drafting</b>, add a template such as “Spend $200 million on education.”, press <b>Analyze bill</b>, read the cost and the projected vote, then introduce it.</span></div>
<div class="step"><i>4</i><span><b>Meet the members who matter.</b> In the <b>Chamber</b>, click a seat to open that member’s dossier. See what they care about before you ask for anything.</span></div>
<div class="step"><i>5</i><span><b>Advance a quarter</b> and read what changed in <i>Last quarters</i> and the press.</span></div>
<p class="m">The first-day card on the Office screen ticks these off for you and closes with <b>Close briefing</b>.</p>`)},
{id:"walk-law",c:"start",t:"Walkthrough: passing your first law",k:"walkthrough tutorial first law bill committee vote pass example how to",h:GU(`
<p>This follows one bill from idea to law, as a state legislator.</p>
<details><summary>1. Decide what you want and whether it is realistic</summary><p>Open <b>People</b> and <b>Chamber</b>. Find the committee chair and the swing members, and read what they believe. A bill the chair opposes rarely leaves committee.</p></details>
<details><summary>2. Draft and analyze</summary><p>On <b>Drafting</b>, give the bill a title, write a provision such as “Spend $50 million on education.” and press <b>Analyze bill</b>. Read the cost, the legal review and the projected vote.</p></details>
<details><summary>3. Introduce it</summary><p>Press <b>Review for introduction</b>, check the title, text and chamber, then <b>File this bill</b>. It is now in the committee.</p></details>
<details><summary>4. Build support</summary><p>Under <b>Chamber</b>, open the bill. Meet the swing votes; each tells you what it would take. A hearing with witnesses can move opinion. Compromise by amending the bill: the title and your name stay on it.</p></details>
<details><summary>5. Advance and follow it</summary><p>Advance a quarter. Watch the bill’s stage: committee, calendar, floor, the other chamber, the executive. At each vote the roll call shows who voted Yea, Nay, Present or Not Voting.</p></details>
<details><summary>6. After it passes</summary><p>The governor (or President) signs or vetoes. A signed bill appears in <b>Laws</b> with its effective date. Its effects arrive over the following quarters, and courts may hear challenges.</p></details>`)},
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
<details open><summary>Private citizen</summary><p>Nobody knows your name and nobody owes you anything. You work from the ground up: knock doors, host house meetings, hold fundraisers, work the party committees and earn allies, then recruit a <b>crew</b> of leaders to run the routine work for you. Your desk shows the <b>path to the ballot</b> and your <b>standing</b>: name recognition, volunteer organization, party allies and campaign funds.</p></details>
<details><summary>Declaring from outside office</summary><p>Only the law limits you: age and residency. Standing decides how hard the race will be, not whether you may file. When you are ready, open <b>Elections</b>, choose the office and declare. Filing is open only in the months before each election.</p></details>`)},
{id:"crew",c:"path",t:"Your crew: delegating the routine",k:"crew leaders programs delegate canvass finance press coalition volunteers rival burn out recruit",h:GU(`
<p>Nobody can knock every door alone. When your volunteer organization is big enough, people offer to lead a <b>program</b> for you: a neighborhood canvass, a finance committee, press and letters, or a coalition liaison. Hire one from the Stories tab (1 slot). The program then works <b>every quarter without using your schedule slots</b>, and a line in <b>Last quarters</b> says what it did.</p>
<details open><summary>Leaders are people</summary><p>Each leader is named and persistent, with their own skill, loyalty and stamina. A <b>veteran</b> is dependable, a <b>friend</b> is loyal but learning, and a <b>rising organizer</b> is gifted and ambitious. Tired leaders produce less. Ignored leaders quarrel, burn out, take offers from a rival, or ask for more responsibility. Each of those is a real decision for you.</p></details>
<details open><summary>What is covered stops being a chore</summary><p>Once a canvass leader runs the doors, you no longer spend your own evenings knocking them, and a finance leader covers the fundraisers. Use the slots for what only you can do: speaking at a neighborhood meeting, working party colleagues, leading a project, meeting with your crew, or answering a rival.</p></details>
<details><summary>Projects</summary><p>From the Stories tab you can start a <b>community project</b> (a tutoring program, a clinic, a repair drive, a safer crossing). It takes about a year and four decisions: permits, money, opposition and the opening. Hard conversations raise the odds; shortcuts lower them. A finance or canvass leader can do their part of it without using your slots. Whoever stands next to you at the opening shares the credit.</p></details>
<details><summary>The rival organizer</summary><p>Sooner or later a rival with a following of their own appears in your district. They grow while you are quiet, may court your people, and can file against you in the primary if they have become strong enough. You can meet them early, answer them in public or let them be, and each choice has a cost.</p></details>
<details><summary>Limits</summary><p>The number of programs you can run depends on your volunteer organization. Output depends on skill and fatigue, and falls when the organization is stretched thin. Programs rest while you hold office. Nothing here buys votes: it frees your time and builds the same name recognition, organization and money that campaigning does.</p></details>`)},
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

{id:"draft",c:"law",t:"Drafting a bill",k:"draft bill write syntax examples analyze templates provisions tax spending rejected title title field stale review introduce save draft compare practice",h:GU(`
<p>The <b>Drafting</b> screen is where an idea becomes a bill. A bill has two separate parts: a <b>Bill Title</b> (the name of the act) and the <b>text</b>, written one provision per sentence. Whatever you title it is the name it keeps through committee, amendments, floor votes, the lawbook and any court challenge.</p>
<details><summary>Step by step: from idea to introduced bill</summary><ol>
<li>Type a <b>Bill Title</b> (for example, “School Funding Act”). If you leave it blank the desk proposes a name from your text and shows you what it chose.</li>
<li>Write the text, or use the template buttons under the box to add common provisions.</li>
<li>Press <b>Analyze bill</b>. The desk reads every sentence, prices it, lists who gains and loses, and counts the likely vote.</li>
<li>Read the <b>legal review</b>. Anything the desk could not model is listed as <b>not recognized</b>, with the reason.</li>
<li>Press <b>Review for introduction</b>. This is the last check: it shows exactly what will be filed, under which title, in which chamber. Press <b>File this bill</b> to introduce it.</li></ol></details>
<details><summary>What counts as a change</summary><p>The analysis belongs to the exact title, text and chamber you analyzed. Edit any of them and the analysis is marked <b>out of date</b>; you must analyze again before the bill can be introduced. An old analysis can never be filed with new text.</p><p>Analyzing is only a reading: it does not use a bill slot, does not use a bill number and does not change the game.</p></details>
<details><summary>When part of the text is not recognized</summary><p>The desk never drops a sentence silently. If something cannot be modeled, you are asked to either <b>Return to editing</b> and fix the wording, or <b>Accept the revised bill</b>, which files only the recognized provisions and keeps the unrecognized wording out of the law. The bill’s record states which choice you made.</p></details>
<details><summary>Examples the desk understands</summary>
<ul class="ex"><li>Raise sales tax by 0.5 points.</li><li>Raise the income tax by 1 point on incomes over $200,000.</li><li>Spend $200 million on education.</li><li>Pay $500 a year to every veteran.</li><li>Create a $1,000 child tax credit.</li><li>Build 20,000 homes over 5 years at $200,000 each.</li><li>Raise the minimum wage by $1.</li><li>Cap rent increases at 3%.</li><li>Grant $100 million to schools over 3 years.</li><li>This program expires in 5 years.</li></ul>
<p>Targeted programs name a group (seniors, veterans, children, students, disabled). Add a lifetime (“for 3 years”) or a date (“in 2 years”, “starting 2029”). Repeals and amendments to existing laws are supported.</p></details>
<details><summary>Saved drafts and comparing versions</summary><p><b>Save draft</b> keeps your title and text in the save file so you can return to it. <b>New draft</b> starts a clean sheet. After you revise and analyze again, the desk shows how the cost, the effects and the projected vote changed from the previous analysis.</p></details>
<details><summary>Federal and state law</summary><p>Federal laws are titled “[Federal]” and are costed against the whole nation, not against your home state. Some subjects belong to one level only: tariffs, immigration and defense are federal; criminal justice is a state matter; Congress cannot authorize power plants or set retail rates. The desk tells you when a provision is at the wrong level and which chamber you are filing in.</p></details>
<details><summary>If you hold no office</summary><p>Only sitting members can introduce bills. A citizen or organizer sees a <b>practice desk</b>: you can draft and analyze to learn what a bill would do, but there is no filing button. To have a bill introduced you must win a seat or persuade a member.</p></details>
<details><summary>If something goes wrong</summary><ul><li><b>“Out of date” and the file button is gone:</b> analyze again.</li><li><b>A sentence is rejected:</b> read the reason. It usually needs a number, a group or a level (state or federal) the desk can price.</li><li><b>No chamber to choose:</b> you do not hold a seat. See <i>If you hold no office</i>.</li><li><b>Costs look too small or large:</b> check whether the bill is federal. Federal costs are shown at national scale.</li></ul></details>`)},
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
<p>The Office screen is your desk. Open it first each quarter: it tells you what is waiting and where the work is.</p>
<details><summary>What you see</summary><ul><li>The <b>banner</b>: your office, your party and the date.</li><li>The <b>first-day checklist</b> (new careers only).</li><li>The <b>briefing</b>: what changed in the quarter, in plain words.</li><li><b>Needs your attention</b>: requests from constituents, groups and colleagues, each with a deadline.</li><li>Your <b>platform</b> (up to three issues you promised to work on) and the <b>calendar</b>.</li></ul></details>
<details><summary>What to do here</summary><p>Answer the items that have a deadline, choose your platform, then go to the screen where the work is: People for relationships, Drafting for bills, Elections for the next race. Then advance the quarter.</p></details>
<details><summary>If you hold no office</summary><p>The desk shows your <b>path to the ballot</b>: name recognition, favorability, petition signatures and the filing deadline, in place of legislative duties.</p></details>`)},
{id:"s-stories",c:"scr",t:"Stories",k:"stories decisions situations clippings cards",h:GU(`
<p>Stories are situations that need a decision: a local fight, a scandal, a crisis, a committee fight. Each is told in several stages, and every choice has consequences that are remembered.</p>
<details><summary>What you see</summary><p>Decision cards on the left, the newspaper clippings and the wider events on the right. A card shows who is involved, what the options are and what each costs in schedule slots, staff or goodwill.</p></details>
<details><summary>What to do here</summary><p>Read the card, choose one option. Each option can be used once per stage. Options that are greyed out show the reason they are unavailable, such as “already done at this stage” or “you lack the authority”.</p></details>
<details><summary>If a card has no button</summary><p>The story is waiting on someone else (a vote, a deadline or the next quarter). Advance time and it will come back.</p></details>`)},
{id:"s-people",c:"scr",t:"People",k:"people dossier trust bars relationships groups",h:GU(`
<p>Everyone who matters to you: members, leaders, groups, the press and your own staff.</p>
<details><summary>Reading a row</summary><p>Each person has a portrait, an office and party, and a <b>trust</b> bar from −100 (hostile) to +100 (close ally). Open the dossier to see what they believe, their voting record, what they remember about you and what they want.</p></details>
<details><summary>Rivals</summary><p>A colleague who has built up enough grievances against you, and has been around long enough to act on them, can turn it into a rivalry. A rival votes against your bills, tells other members you cannot be trusted and refuses meetings while they are hostile. A <b>Rivalry</b> story on your desk offers a private lunch, a public answer, or time spent with the colleagues they are courting. A private meeting works when they are not hostile; a public answer hardens them. A truce clears the mark; a rivalry nobody mends settles into a cold war that memory keeps alive.</p></details>
<details><summary>Working with people</summary><p>Meetings use a schedule slot unless the person already trusts you. People remember how you treated them, with memories that fade over time. A promise broken is remembered longer than a favor done.</p></details>
<details><summary>Searching</summary><p>Use the search box to find a person by name. The list updates as you type without moving the page.</p></details>`)},
{id:"s-elections",c:"scr",t:"Elections",k:"elections calendar races declare candidacy record platform map results",h:GU(`
<p>The Elections screen shows the calendar of races, the offices you may seek and the results of past contests.</p>
<details><summary>What you see</summary><ul><li>The <b>calendar</b>: each office and the year of its next election.</li><li>Your <b>eligibility</b> for each office (age, residence, term limits) and anything still missing, such as petition signatures.</li><li>Your <b>record</b> and the promises you made.</li><li>The <b>map</b> and, after an election, the results and the list of former officials.</li></ul></details>
<details><summary>Declaring a run</summary><p>Choose the office and press <b>Declare</b>. The game first states the consequences (for example, giving up a seat that is not up for election) and asks you to confirm. Only the law decides whether you may run: age, residence, term limits and ballot access.</p></details>
<details><summary>After election night</summary><p>The results screen shows the vote by county or district, the margin and who lost. Losing is not the end: see <i>Elections and campaigns</i>.</p></details>`)},
{id:"s-chamber",c:"scr",t:"Chamber",k:"chamber legislature hemicycle seats committees bills roll call",h:GU(`
<p>The hemicycle shows every seat in your chamber, colored by party. Switch chambers with the buttons at the top.</p>
<details><summary>What to do here</summary><ul><li>Click a seat to open that member’s dossier. The menu above the hemicycle colors it by party, by trust in you, or by support for a chosen bill.</li><li>Open a bill to follow it through committee and the floor, to call witnesses and to see each roll call.</li><li>Check the committee list for who chairs what.</li></ul></details>
<details><summary>Reading a roll call</summary><p>Votes are recorded as Yea, Nay, Present or Not Voting. See <i>From committee to law</i> for how many votes a bill needs in each chamber.</p></details>`)},
{id:"s-draft",c:"scr",t:"Drafting",k:"drafting bill title analyze introduce",h:GU(`
<p>Write and analyze bills. The page is a sheet of paper with a separate <b>Bill Title</b> field above the text, and cards on the right showing cost, effects and the projected vote.</p>
<details><summary>What to do here</summary><p>Title the bill, write the text, press <b>Analyze bill</b>, read the legal review, then <b>Review for introduction</b>. Full instructions are in <i>Drafting a bill</i>.</p></details>
<details><summary>What to check before filing</summary><p>That the analysis is current (not marked out of date), that nothing important was rejected, that the chamber is the one you want and that your staff can still prepare a bill this quarter (the screen tells you the limit).</p></details>`)},
{id:"s-laws",c:"scr",t:"Laws",k:"laws lawbook enacted repeal amend",h:GU(`
<p>The lawbook: every enacted law, with its title, provisions, effective date and effects.</p>
<details><summary>What you see</summary><p>Laws are listed by level (federal or state) and by date. Open one to read its provisions, who sponsored it and what it has done to the budget and the economy since.</p></details>
<details><summary>Changing a law</summary><p>To repeal or amend a law, draft a new bill that says so on the Drafting screen. A law in force is never repeated twice. If a court has struck part of a law, the lawbook says which provisions remain.</p></details>`)},
{id:"s-exec",c:"scr",t:"Executive",k:"executive agencies cabinet orders budget crises oversight",h:GU(`
<p>The executive branch: agencies, the cabinet, executive orders, budgets, crises and oversight.</p>
<details><summary>If you hold executive office</summary><p>You can appoint and dismiss leaders, issue orders where the law gives you authority, and propose a budget. Each action states its legal authority first. Courts can overturn orders without one.</p></details>
<details><summary>If you do not</summary><p>You can still read how the government is run: who leads each agency, how it is performing and what the governor or president has ordered.</p></details>
<details><summary>Why an action is unavailable</summary><p>The button says why: not your office, no statutory authority, already used this quarter, or no schedule slot.</p></details>`)},
{id:"s-courts",c:"scr",t:"Courts",k:"courts justices cases rulings precedent",h:GU(`
<p>Justices, pending cases, rulings and precedents.</p>
<details><summary>What you see</summary><p>The bench with each justice’s philosophy, the docket of cases by stage (injunction, trial, appeal, Supreme Court) and the precedents that now bind lower courts.</p></details>
<details><summary>How cases arise</summary><p>Cases come from enacted laws and executive orders. Each justice’s likely vote comes from an explainable score; open a case to see the reasons.</p></details>`)},
{id:"s-justice",c:"scr",t:"Justice",k:"justice crime policing prisons courts reform",h:GU(`
<p>Criminal justice in your state: crime, policing, courts, prisons and the laws that govern them.</p>
<details><summary>What you see</summary><p>Rates and trends, the prison population and budget, and the reforms enacted in your state, with their results over time.</p></details>
<details><summary>What can you change</summary><p>Criminal justice is a state matter. Federal bills on it are rejected with a reason. Laws never raise approval directly; effects show up in crime, cost and public confidence over the following years.</p></details>`)},
{id:"s-nation",c:"scr",t:"Nation",k:"nation state map states governors legislatures",h:GU(`
<p>The map of the country: each state’s lean, government and condition.</p>
<details><summary>What to do here</summary><p>Click a state to see its governor, its legislature, its recent laws and its economy. Other states run their own politics, and their laws can be challenged in court.</p></details>
<details><summary>Reading the map</summary><p>Color shows each state’s partisan lean; darker means stronger.</p></details>`)},
{id:"s-economy",c:"scr",t:"Economy",k:"economy briefings charts jobs prices budget national ledger",h:GU(`
<p>Briefings, charts and tables for your state and the nation.</p>
<details><summary>What you see</summary><p>Jobs and incomes, prices, the state budget, the national ledger and the Federal Reserve. Prices are in real (constant) dollars.</p></details>
<details><summary>Using it</summary><p>Check it before you draft a tax or spending bill, and after a law takes effect. The economy responds slowly: effects appear over several quarters, not at once.</p></details>`)},
{id:"s-energy",c:"scr",t:"Energy",k:"energy power grid plants fuels permits rates",h:GU(`
<p>The power grid: plants, fuels, permits, rates and the policies that change them.</p>
<details><summary>First visit</summary><p>Before any policy the screen shows the grid you inherited, so there is always something to read.</p></details>
<details><summary>What policies do</summary><p>Policies change incentives, never capacity directly. A new plant is a project with a permit, a construction period and the risk of cost overruns.</p></details>`)},
{id:"s-press",c:"scr",t:"Press",k:"press news newspapers poll watch",h:GU(`
<p>Three newspapers and the Poll Watch report.</p>
<details><summary>Newspapers</summary><p>Each paper has its own outlook and covers the same events differently. Coverage affects how people see you.</p></details>
<details><summary>Poll Watch</summary><p>Published polls with pollster, sample and margin of error. See <i>The press and Poll Watch</i>.</p></details>`)},
{id:"s-history",c:"scr",t:"History",k:"history almanac archive world events",h:GU(`
<p>The almanac of the world: notable and landmark events from all 50 states, with the people involved.</p>
<details><summary>Using it</summary><p>Filter by kind of event, search names, laws and places, pick a state, or show notable events only. Landmark entries are kept permanently.</p></details>`)},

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
// Everything starts closed: categories in the index and sections in an article. Sections open by themselves only when the player deliberately
// asks for them: contextual help for the current screen opens that topic's sections; choosing a search result opens the sections that match.
let GOPEN={};
const gCatOf=id=>(GT.find(x=>x.id==id)||{}).c;
function gListH(){const q=GQ.trim();let n=0;const cur=gCatOf(GCUR),out=GCAT.map(c=>{const ts=GT.filter(t=>t.c==c[0]&&(!q||gHit(t,q)));n+=ts.length;
 return ts.length?`<details class="gcd" data-c="${c[0]}" ontoggle="gTog(this)" ${q||GOPEN[c[0]]?"open":""}><summary class="gc">${c[1]} <small>${ts.length}</small></summary>${ts.map(t=>`<button class="gi${t.id==GCUR?" on":""}" data-id="${t.id}" onclick="gGo('${t.id}')">${t.t}</button>`).join("")}</details>`:""}).join("");
 return n?out:`<p class="m" style="padding:8px 4px">No topic matches “${esc(q)}”. Try a shorter word such as “vote”, “trust” or “budget”.</p>`}
function gTog(e){if(!GQ.trim())GOPEN[e.dataset.c]=e.open}
function gBodyH(id,mode){const t=GT.find(x=>x.id==id)||GT[0],c=GCAT.find(x=>x[0]==t.c)[1],i=GT.indexOf(t),pv=GT[i-1],nx=GT[i+1],w=GQ.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const body=t.h.replace(/<details( open)?>([\s\S]*?)<\/details>/g,(m,o,inner)=>{const open=mode=="ctx"||(mode=="search"&&(!w.length||w.some(a=>inner.replace(/<[^>]+>/g," ").toLowerCase().includes(a))));return`<details${open?" open":""}>${inner}</details>`});
 return`<div class="gk">${c}</div><h2>${t.t}</h2><div class="gbd">${body}</div><div class="gn">${pv?`<button class="s" onclick="gGo('${pv.id}')">← ${pv.t}</button>`:"<span></span>"}${nx?`<button class="s" onclick="gGo('${nx.id}')">${nx.t} →</button>`:""}</div>`}
function gGo(id,mode){GCUR=id;if(mode===undefined)mode=GQ.trim()?"search":0;GMODE=mode;if(mode)GOPEN[gCatOf(id)]=true;const b=$("gb");if(b){b.innerHTML=gBodyH(id,mode);b.scrollTop=0}const l=$("gl");if(l){const d=l.querySelector&&l.querySelector('.gcd[data-c="'+gCatOf(id)+'"]');if(d)d.open=true;l.querySelectorAll?l.querySelectorAll(".gi").forEach(e=>e.classList.toggle("on",e.dataset.id==id)):0}}
function gSearch(v){GQ=v;const l=$("gl");if(l)l.innerHTML=gListH()}
const gScore=(t,q)=>{q=q.toLowerCase();return(t.t.toLowerCase().includes(q)?4:0)+(t.k.includes(q)?2:0)+(gTxt(t).includes(q)?1:0)};
function gEnter(e){if(e.key!="Enter")return;const q=GQ.trim(),h=GT.filter(x=>!q||gHit(x,q)).sort((a,b)=>gScore(b,q)-gScore(a,q));if(h[0])gGo(h[0].id,"search")}
function helpH(){return`<h2 class="gh">Republic Handbook</h2><div class="gw"><nav class="gl" aria-label="Guide topics"><input id="gq" type="search" placeholder="Search the handbook" aria-label="Search the handbook" value="${esc(GQ)}" oninput="gSearch(this.value)" onkeydown="gEnter(event)" autocomplete="off"><div id="gl">${gListH()}</div></nav><article id="gb" class="gb">${gBodyH(GCUR,GMODE)}</article></div>`}
let GMODE=0;
// openGuide() is contextual help for the current screen (its sections open); openGuide("welcome",0) is the plain handbook index (everything closed)
function openGuide(id,mode){HLP=1;PRO=null;MNU=0;GQ="";GMODE=mode===undefined?(id?0:"ctx"):mode;GCUR=id||GTAB[tab]||GCUR;GOPEN={};if(GMODE)GOPEN[gCatOf(GCUR)]=true;render();if(typeof setTimeout=="function")setTimeout(()=>{const e=document.querySelector&&document.querySelector(".gi.on");if(e&&e.scrollIntoView)e.scrollIntoView({block:"center"})},30)}
