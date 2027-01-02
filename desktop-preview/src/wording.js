"use strict";
// Saying the same kind of thing again without the same words.
//  - A report or a letter of one kind comes back many times in a long career. This file counts how often each kind has been used and moves on to the next wording,
//    so an old sentence does not return with only the names changed (the idea is from Valve's dialogue system: remember what has been said; docs/research/repetition.md).
//  - A wording may not add or lose a fact: every figure and name in a new sentence comes out of the old one (tests/wording.test.js).
//  - A remark that is only a remark is printed once and then left out for a while. Nothing is better than the same thing twice.
//  - Nothing here uses rnd(). The counts are kept in G.wd (letters) and on each report (x.ser), so a saved career reads the same after loading. Older saves have neither and read as before.

// ---- Newspapers
// A new report is numbered among reports of its kind, and among laws on the same subject.
function wdCount(x) {
  const c = pdRead(x); if (!c.R) return; const W = G.wd = G.wd || {}, up = k => W[k] = (W[k] === undefined ? -1 : W[k]) + 1;
  x.ser = [up("p:" + c.R.t)]; const K = {}; if (c.R.t === "law" || c.R.t === "stlaw") { for (const T of c.e.L) K[T.k] = up("t:" + T.k); x.ser.push(K); }
}
const WDREST = 7; // how many more stories of a kind go by before a remark may be made again
function wdPick(c, o) {
  const r = c.x.raw, s = r && (r.ser || r.grp && r.grp[0].ser), off = { led: 0, her: 1, dis: 2 }[o], h = pdHash(c.x.q + c.x.h + o), at = T => T && s[1] && s[1][T.k] !== undefined ? s[1][T.k] : s[0];
  const pick = L => L[(s ? s[0] + off : h) % L.length];
  pick.topic = (T, L) => L[(s ? at(T) : h) % L.length];
  pick.once = (L, T) => s ? L[at(T) % (L.length + WDREST)] || "" : L[h % L.length];
  pick.at = at; pick.n = s ? s[0] : h % 997; pick.old = !s;
  return pick;
}
// How one party voted is worth a sentence when the party split. When nearly all of them went the same way, every fourth story says so.
const wdTold = ([y, n], k) => y + n > 0 && (Math.min(y, n) > (y + n) / 6 || k % 4 === 0);
// The headline for a law in the Herald or the Dispatch: the lines written for its subject first, then a plain account of what it does.
function wdLawH(e, o, act, pick, T1) {
  const own = o === "her" ? T1.H : T1.D, k = pick.old ? 0 : pick.at(T1); if (pick.old || k < own.length) return pick.topic(T1, own);
  const { P, T } = e, cg = P === "Congress", v = e.v ? e.v[e.v.length - 1] : e, n = v && v.y !== undefined ? `${v.y}–${v.n}` : "", b = pdBase(T1, P), b2 = b.replace(/\bits\b/, "the state’s");
  const L = (cg ? [`Congress votes to ${b}`, `It is official: Congress ${act}`, `Lawmakers in Washington agree to ${b}`, `Congress goes back to an old subject and ${act}`]
    : o === "her" ? [`${P} is the latest state to ${b}`, `Now ${P} ${act}`, `${P} lawmakers vote to ${b}`, `After others, ${P} ${act} as well`, `It is official: ${P} ${act}`]
      : [n && `Lawmakers in ${P} ${b2}, ${n}`, `${P} decides to ${b}`, `A new law in ${P} ${act}`, `With the ${T}, ${P} ${act}`, `${P} joins the states that ${b2.replace("the state’s", "their")}`]).filter(Boolean);
  return L[pick.n % L.length];
}

const wdUp = s => s ? s[0].toUpperCase() + s.slice(1) : s, wdNum = n => +n < 10 ? ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][+n] : String(n), wdS = (n, w) => `${wdNum(n)} ${w}${+n === 1 ? "" : "s"}`;
const wdOf = p => p === "D" ? "a Democrat" : p === "R" ? "a Republican" : "an independent";
const wdAnd = L => L.length > 1 ? L.slice(0, -1).join(", ") + " and " + L[L.length - 1] : L[0] || "";
// One rule: what the sentence looks like, and the other ways to say it. $1, $2… are the parts of the old sentence; a function gets them and may look at what they say.
// "" leaves the sentence out. The first use always keeps the wording the rest of the game wrote.
// Which chamber kept a veto alive: a 27–9 vote looks like plenty until the reader is told that the other chamber fell short.
const wdShort = (C, need) => { if (C.length < 2 || !/^two-thirds of the members elected/.test(need)) return ""; const L = C.filter(c => { const k = Object.keys(CHN).find(k => CHN[k] === c[1]), n = k ? members(k).length : 0; return n && +c[2] < Math.ceil(n * 2 / 3); }).map(c => c[1]); return L.length === 1 ? ` The ${L[0]} fell short.` : ""; };
const WDP = [
  // -- the lines the count of a whole career still found most often (tools/ailook/career.js)
  [/The vote for the ([^.]+?) was (\d+–\d+)\. It ([^.]*(?:\.\d[^.]*)*)\./, ["$2 was the count on the $1, which $3.", "Lawmakers approved the $1 by $2. It $3.", "It was $2 when the votes were counted for the $1. The law $3.", "With $2, lawmakers backed a law that $3.", "The $1 had $2 behind it. It $3.", "Called the $1, it $3. The vote was $2.", "Lawmakers said yes, $2, to a law that $3.", "The roll call ended $2, and the state has a law that $3."]],
  [/The ([^.]+?), which passed (\d+–\d+), ([^.]*(?:\.\d[^.]*)*)\./, ["A $2 vote made the $1 law. It $3.", "The $1 got through, $2. It $3.", "By $2, lawmakers passed a law that $3.", "$2 for the $1, and now the state $3.", "Under the $1, passed $2, the state $3."]],
  [/With a (\d+–\d+) vote and the signature of Gov\. ([^,]+), (a [A-Z][a-z]+|an independent), the state has a law that ([^.]*(?:\.\d[^.]*)*)\./, ["Gov. $2, $3, signed it after a $1 vote. It $4.", "It went through $1, and Gov. $2, $3, put a name to it. The law $4.", "The count was $1, and Gov. $2, $3, did not object. The law $4.", "Lawmakers sent Gov. $2, $3, a bill that $4, by $1. It is signed.", "A bill that $4 passed $1. Gov. $2, $3, made it law."]],
  [/The ([^.]+? Act) ([a-z][^.]*(?:\.\d[^.]*)*)\. Gov\. ([^,]+), (a [A-Z][a-z]+|an independent), signed it\./, ["Gov. $3, $4, signed the $1, which $2.", "Signed by Gov. $3, $4: the $1. It $2.", "Gov. $3, $4, wanted this one. The $1 $2."]],
  [/The ([^.]+? Act) ([a-z][^.]*(?:\.\d[^.]*)*)\. (?:It|Lawmakers) passed (?:it )?(\d+–\d+)\./, ["Lawmakers passed the $1, $3. It $2.", "On a $3 vote the $1 became law. It $2.", "The $1 cleared the floor $3. What it does is simple: it $2.", "It took a $3 vote to pass the $1, which $2."]],
  [/Lawmakers voted (\d+–\d+) for a law that ([^.]*(?:\.\d[^.]*)*)\./, ["A law that $2 passed by $1.", "The state now $2. The vote was $1.", "There were enough votes, $1, for a law that $2."]],
  [/The ([^.]+?) caucus voted (\d+–\d+) to keep the leader\./, ["The leader survives: the $1 caucus voted $2.", "By $2, the $1 caucus chose to change nothing at the top.", "It was $2 in the $1 caucus, and the leader stays.", "Members of the $1 caucus stood by their leader, $2."]],
  [/It can supply up to ([\d.]+) GW from ([a-z ]+)\./, ["At full power it makes $1 GW from $2.", "The grid gains up to $1 GW of $2.", "Its full output is $1 GW, from $2."]],
  [/([A-Z][^.,]+?), (a [A-Z][a-z]+|an independent), sent it back\./, ["It came back unsigned from $1, $2.", "$1, $2, would not sign.", "$1, $2, used the veto."]],
  [/Somebody finally said no to more spending\./, ["", "A veto is one way to hold down a budget.", ""]],
  [/There was no confirmation vote\./, ["", "No chamber had to vote on it.", ""]],
  // -- a law, and who voted for it
  [/The ([A-Z][^.]*?), sponsored by ([^()]+?) \((\w)\), is law\. It will ([^.]*(?:\.\d[^.]*)*)\./, (T, s, p, w) => [`${s}, ${wdOf(p)}, has a new law to show for the session. The ${T} will ${w}.`, `It is now law: the ${T} will ${w}. The sponsor was ${s} (${p}).`, `The ${T} has finished its trip through the chambers. Introduced by ${s} (${p}), it will ${w}.`,
    `A bill from ${s}, ${wdOf(p)}, has become law. What it does: ${w}. Its name is the ${T}.`, `The ${T} is on the books. It will ${w}. ${s} (${p}) carried it.`, `The new law will ${w}. ${s} (${p}) introduced it as the ${T}.`, `${s} (${p}) started the session with a bill and ends it with a law. Under the ${T}, the plan is to ${w}.`, `Here is what changes: the ${T}, now law, will ${w}. ${s} (${p}) put it forward.`]],
  [/It passed the ([^.\d]*(?:\.[^.\d]+)*?) (\d+–\d+) and the ([^.\d]*(?:\.[^.\d]+)*?) (\d+–\d+)\./, ["The $1 passed it $2 and the $3 followed, $4.", "The votes: $2 in the $1, $4 in the $3.", "After $2 in the $1 came $4 in the $3.", "The count was $2 in the $1. In the $3 it was $4.", "First the $1 said yes, $2, and then the $3, $4.", "It cleared both chambers, the $1 by $2 and the $3 by $4.", "Members of the $1 backed it $2, members of the $3 $4.", "$2 was enough in the $1, and $4 in the $3.", "The $1 settled it $2. The $3 did the same, $4."]],
  [/It passed the ([^.\d]*(?:\.[^.\d]+)*?) (\d+–\d+)\./, ["The $1 approved it, $2.", "The vote in the $1 was $2.", "In the $1 the count was $2.", "Members of the $1 backed it $2."]],
  [/Gov\. ([^()]+?) \((\w)\) signed the (.+?) after lawmakers passed it (\d+–\d+)\. The law ([^.]*(?:\.\d[^.]*)*)\./, (g, p, T, v, w) => [`The ${T} ${w}. Lawmakers passed it ${v}, and Gov. ${g}, ${wdOf(p)}, signed.`, `After a ${v} vote, the ${T} went to Gov. ${g} (${p}) for a signature and got one. It ${w}.`, `Gov. ${g}, ${wdOf(p)}, has put a signature on the ${T}. The vote was ${v}. The measure ${w}.`, `Lawmakers sent Gov. ${g} (${p}) the ${T} on a ${v} vote, and it is now law. It ${w}.`, `What the ${T} does is simple to state: it ${w}. It passed ${v} and has the signature of Gov. ${g} (${p}).`]],
  [/Speaker ([^.]+?) pushed it through over the veto of Gov\. ([^.]+?), (\d+–\d+)\./, ["Gov. $2 vetoed it. Speaker $1 found the votes anyway, $3.", "A veto by Gov. $2 did not hold: Speaker $1 had $3.", "Speaker $1 and a $3 vote got it past the veto of Gov. $2."]],
  [/Speaker ([^.]+?) overrides Gov\. ([^.]+?)’s veto of the (.+?) in ([A-Z][A-Za-z ]+?), (\d+–\d+); it ([^.]*(?:\.\d[^.]*)*)\./, ["Gov. $2 of $4 vetoed the $3. Speaker $1 brought it back and won, $5. It $6.", "The $3 is law in $4 without the consent of Gov. $2. Speaker $1 led the override, $5. It $6.", "In $4, a veto lasted only until Speaker $1 counted heads: $5. The $3 $6.", "Lawmakers in $4 have overruled Gov. $2, $5, with Speaker $1 in the lead. The $3 $6.", "$5 was enough to beat the veto in $4. Speaker $1 had the votes, Gov. $2 did not, and the $3 $6."]],
  [/ The veto of Gov\. ([^.]+?) did not stop it\./, [" Gov. $1 tried to stop it with a veto and failed.", " It is law over the objection of Gov. $1.", " Gov. $1 had vetoed it."]],
  [/(The sponsor is|Its sponsor is|Its sponsor was) ([^.(]+?)(?: \((\w)\)|, a (Democrat|Republican))\./, (w, s, p, q) => { const P = p ? `${s} (${p})` : `${s}, a ${q}`, c = p ? "" : ","; return [`${P}${c} introduced it.`, `The bill came from ${P}.`, `${P}${c} put the bill forward.`, `It was brought by ${P}.`, `The name on the bill is ${P}.`, `${P}${c} carried it.`, `Credit or blame goes to the sponsor, ${P}.`, `It began with ${P}.`, `The idea was put into a bill by ${P}.`, "", `${P}${c} sponsored it.`, `${P}${c} got it started.`, "", `${P}${c} is the sponsor.`, ""]; }],
  [/The law leaves the state budget about (.+?) a year (worse|better) off\./, (m, w) => w === "worse" ? [`The cost to the state is about ${m} a year.`, `Taxpayers will find about ${m} a year for it.`, `Each year the state budget ends up about ${m} shorter.`, `The price: about ${m} a year.`, `About ${m} a year has to come from somewhere.`, `The state’s books take a loss of about ${m} a year.`, `That adds about ${m} a year to the state’s side of the bill.`, `For as long as it is law, the cost is about ${m} a year.`, `Budget writers will have to find room for about ${m} a year.`, `The next budget has to show where about ${m} a year would come from.`] : [`The state comes out about ${m} a year ahead.`, `It saves the state budget about ${m} a year.`, `About ${m} a year stays in the state’s accounts.`, `The budget gains about ${m} a year.`, `The state has about ${m} a year more to work with.`, `On paper, the law brings the state about ${m} a year.`]],
  [/The ([A-Z][^.]+?) stands to (gain|lose) from it\./, (g, w) => w === "gain" ? [`It is good news for the ${g}.`, `Among those who come out ahead: the ${g}.`, `The ${g} comes out ahead.`, `Members of the ${g} will be pleased.`, `One winner is the ${g}.`, "", `The ${g} gets what it was after.`, ""] : [`It is bad news for the ${g}.`, `The ${g} comes out behind.`, `Members of the ${g} will feel it.`, `One loser is the ${g}.`, `It costs the ${g} ground.`, "", ""]],
  [/In the ([^,]*?), (Democrats|Republicans) voted (\d+)–(\d+) (in favor|against)\./, (ch, p, a, b, w) => { const f = w === "in favor", q = p === "Democrats" ? "Democratic" : "Republican", one = p.slice(0, -1); return [`${p} in the ${ch} ${f ? "backed" : "opposed"} it ${a}–${b}.`, +b === 0 ? `Not one ${one} in the ${ch} broke ranks: ${a}–0 ${w}.` : +b <= +a / 5 ? `${a} ${p} in the ${ch} voted ${f ? "yes" : "no"}. Only ${wdNum(b)} voted ${f ? "no" : "yes"}.` : `${p} in the ${ch} were divided, ${a}–${b} ${w}.`, `The ${q} count in the ${ch} was ${a}–${b} ${w}.`, `Among ${p} in the ${ch} it was ${a}–${b} ${w}.`, `${a} ${p} in the ${ch} voted ${f ? "yes" : "no"} and ${b} voted ${f ? "no" : "yes"}.`, "", `As for ${p}, those in the ${ch} went ${a}–${b} ${w}.`, ""]; }],
  [/In the ([^,]*?), (Democrats|Republicans) voted (\d+)–(\d+) (in favor|against) and (Democrats|Republicans) voted (\d+)–(\d+) (in favor|against)\./, (ch, p, a, b, w, P, A, B, W) => { const same = w === W, j = x => x === "in favor" ? "for" : "against"; return [same ? `Both parties in the ${ch} went the same way: ${p} ${a}–${b} and ${P} ${A}–${B} ${W}.` : `The ${ch} divided by party: ${p} ${a}–${b} ${j(w)} it, ${P} ${A}–${B} ${j(W)} it.`, `${p} in the ${ch} split ${a}–${b} ${w}; ${P}, ${A}–${B} ${W}.`, +b && +b <= +a / 4 ? `${wdUp(wdS(b, p.slice(0, -1)))} in the ${ch} left the party line, which was ${a} ${w}. ${P} went ${A}–${B} ${W}.` : `By party, the ${ch} vote was ${a}–${b} ${w} among ${p} and ${A}–${B} ${W} among ${P}.`, +B && +B <= +A / 4 ? `In the ${ch}, ${wdS(B, P.slice(0, -1))} broke with a party that voted ${A} ${W}. The other side went ${a}–${b} ${w}.` : "", `In the ${ch}, ${p} voted ${a}–${b} ${w} and ${P} ${A}–${B} ${W}.`, `${P} voted ${A}–${B} ${W} in the ${ch}, where ${p} went ${a}–${b} ${w}.`, "", `Of the ${P} in the ${ch}, ${A} were ${W === "in favor" ? "for" : "against"} it and ${B} ${W === "in favor" ? "against" : "for"}; of the ${p}, ${a} ${w === "in favor" ? "for" : "against"} and ${b} ${w === "in favor" ? "against" : "for"}.`]; }],
  // -- vetoes
  [/(Governor|President) ([^.]+?) returned it unsigned\. Veto sustained: override failed \((.+?); (two-thirds of [^;)]+?) needed in each chamber\)\./, (o, w, L, need) => { const C = L.split("; ").map(z => z.match(/^(.+), Yeas (\d+), Nays (\d+)$/)).filter(Boolean), say = C.map(c => `${c[2]}–${c[3]} in the ${c[1]}`), low = wdShort(C, need), l = pdLast(w); return [`${o} ${w} sent it back, and lawmakers could not find ${need}. They got ${wdAnd(say)}.${low}`, `An override needed ${need} in each chamber. The votes were ${wdAnd(say)}, so the veto by ${o} ${w} stands.`, `${o} ${w} said no. The chambers tried to insist, ${wdAnd(say)}, and came up short of ${need}.`, `The bill dies on the desk of ${o} ${w}. The attempt to revive it ended ${wdAnd(say)}, with ${need} required.`, `Supporters wanted another vote and got one: ${wdAnd(say)}. It takes ${need} to beat a veto, and ${o} ${w} keeps this one.`, `It takes ${need} to overrule ${o} ${w}. Lawmakers managed ${wdAnd(say)}.`, `${o} ${w} refused to sign, and ${wdAnd(say)} was all the other side could muster. ${wdUp(need)} was the mark to reach.`, `Close or not, a veto counts: ${o} ${w} used one here. The votes to undo it were ${wdAnd(say)}, under the ${need} required.`, `Lawmakers took up the veto by ${o} ${w} and let it stand. The count was ${wdAnd(say)}; the rule asks for ${need}.`, `${l} used the veto and it held. The override votes: ${wdAnd(say)}; the bar is ${need} in both chambers.`]; }],
  [/The ([^.\d]*(?:\.[^.\d]+)*?) voted (\d+–\d+) to override, and that was not enough\./, ["An override got $2 in the $1. It needed more.", "The $1 tried to overturn it and fell short, $2.", "Supporters in the $1 had $2, which does not beat a veto.", "With $2 in the $1, the override failed."]],
  // -- verdicts on old laws
  [/No measure moved beyond the normal swing of the other states\./, ["Jobs, poverty and housing moved about as much as they did in other states.", "Set beside the other states, nothing stands out.", "The figures wandered no further than they did elsewhere.", "Other states saw much the same changes.", "The state looks like the other states on every measure.", "Every change was small enough to be the ordinary ups and downs of a state."]],
  [/Nothing here shows the law failed; it shows that the record cannot yet say\./, ["", "That is not a failing mark. It is no mark at all so far.", "", "", "The law may be working or not; these figures do not settle it.", "", "A later review may have more to go on."]],
  [/Conditions were measured against the other states: (?:the first sign is (favorable|unfavorable), but )?(\d+) other state laws? took effect in the same period, so the record cannot separate this law from them\./, (s, n) => { const k = s ? [` What there is looks ${s}.`, ` The early signs are ${s}.`, ` So far it leans ${s}.`, ` If anything, the signs are ${s}.`][+n % 4] : ""; return [`${wdUp(wdS(n, "other law"))} began in the same months, and the figures cannot say which one did what.${k}`, `Too much changed at once to judge: ${wdS(n, "other new state law")} started in the same period.${k}`, `Compared with other states, the results are hard to read: ${wdS(n, "other law")} could explain them as well.${k}`, `The trouble is timing. This law shares its first year and a half with ${wdS(n, "other new law")}.${k}`, `To credit or blame this law, its effect would have to be told apart from ${wdS(n, "other")} that started alongside it. It cannot be yet.${k}`]; }],
  [/The case is (.+?) v\. (.+?)\. The plaintiff argues that the measure (.+?)\./, ["$1 has sued: the measure, it says, $3. The case is against $2.", "In $1 v. $2, the complaint is that the measure $3.", "On one side is $1, on the other $2. The claim: the measure $3.", "$1 v. $2 asks a court to agree that the measure $3.", "The lawsuit by $1 against $2 says the measure $3.", "$1 wants a judge to rule that the measure $3. $2 will defend it."]],
  [/The case turns on ([^.]+)\./, ["At the center is $1.", "The question is $1.", "It comes down to $1."]],
  [/The sponsor, ([^(]+?) \((\w)\), has no result to point to so far\./, ["So far $1 ($2), who sponsored it, has little to brag about.", "$1 ($2) asked for this law and is still waiting for proof that it works.", "Nothing in it yet for the sponsor, $1 ($2), to put in a leaflet."]],
  // -- the year in figures
  [/Average pay rose from (\S+) to (\S+), with inflation at ([\d.]+%)\./, ["Inflation ran at $3. Average pay went from $1 to $2.", "The average paycheck is now $2, against $1 a year ago, while prices rose $3.", "Workers averaged $2, up from $1. Inflation: $3.", "Pay climbed to $2 from $1 in a year when inflation was $3.", "At $2, average pay beats last year’s $1. Prices went up $3.", "An average worker who earned $1 a year ago earns $2 now, and the cost of living is rising $3.", "Earnings: $2, from $1. Inflation: $3.", "Prices rose $3. Average pay moved from $1 to $2 in the same year."]],
  [/Unemployment (rose|fell) from ([\d.]+%) to ([\d.]+%) over the year\./, (w, a, b) => w === "rose" ? [`Joblessness went up, from ${a} to ${b}.`, `More people are out of work: ${b}, against ${a} a year ago.`, `The unemployment rate ended the year at ${b}. It began at ${a}.`, `It was a harder year to find a job. Unemployment is ${b}, up from ${a}.`, `Out of work: ${b} of the workforce, where it had been ${a}.`] : [`Joblessness came down, from ${a} to ${b}.`, `Fewer people are out of work: ${b}, against ${a} a year ago.`, `The unemployment rate ended the year at ${b}. It began at ${a}.`, `It was an easier year to find a job. Unemployment is ${b}, down from ${a}.`, `Out of work: ${b} of the workforce, where it had been ${a}.`]],
  [/Poverty (rose|fell) from ([\d.]+%) to ([\d.]+%)\./, (w, a, b) => w === "rose" ? [`The share of people in poverty grew to ${b} from ${a}.`, `${b} of people are poor, up from ${a}.`, `Poverty is worse than it was: ${b}, not ${a}.`, `The poverty rate crept up to ${b}. Last year it was ${a}.`, `Against ${a} a year ago, ${b} of people now live in poverty.`] : [`The share of people in poverty shrank to ${b} from ${a}.`, `${b} of people live in poverty, where ${a} did a year ago.`, `The poverty rate eased to ${b}. Last year it was ${a}.`, `Poverty is lower than it was: ${b}, not ${a}.`, `Against ${a} a year ago, ${b} of people are now in poverty.`]],
  [/A home now costs ([\d.]+) years of income, (up|down) from ([\d.]+)\./, (a, w, b) => [`It takes ${a} years of income to buy a home; it used to take ${b}.`, `Homes got ${w === "up" ? "harder" : "easier"} to afford: ${a} years of income, from ${b}.`, `The price of a home went from ${b} to ${a} years of income.`, `Buying a house means ${a} years of earnings, ${w === "up" ? "more" : "less"} than last year’s ${b}.`, `For a home, count on ${a} years of pay, against ${b} before.`]],
  [/A home still costs ([\d.]+) years of income\./, ["House prices kept pace with pay: $1 years of income for a home, as before.", "A home takes $1 years of income, the same as last year.", "On housing, no change: $1 years of income."]],
  [/Average pay (rose|fell) ([\d.]+%) to (\$[\d,]+)\./, (w, a, b) => [`The average worker earns ${b}, ${a} ${w === "rose" ? "more" : "less"} than a year ago.`, `Paychecks ${w === "rose" ? "grew" : "shrank"} by ${a}, to an average of ${b}.`, `Pay averages ${b} after a ${w === "rose" ? "gain" : "drop"} of ${a}.`, `${b} is what the average job pays now, ${w === "rose" ? "up" : "down"} ${a}.`, `Average pay stands at ${b}, a ${w === "rose" ? "rise" : "fall"} of ${a}.`]],
  [/Prices are rising ([\d.]+%) a year, so a paycheck buys (more than it did|less than it did|about what it did)\./, (i, w) => { const m = w[0] === "m", l = w[0] === "l"; return [`With prices up ${i}, families are ${m ? "a little ahead" : l ? "falling behind" : "standing still"}.`, `Inflation is ${i}. ${m ? "Pay is beating it." : l ? "Pay is losing to it." : "Pay just about matches it."}`, `${m ? "That goes further than it did, even with" : l ? "It does not go as far as it did, with" : "It goes about as far as it did, with"} prices rising ${i}.`, `The cost of living rose ${i}, ${m ? "less than pay did" : l ? "more than pay did" : "about the same as pay"}.`, `At the store, prices are ${i} higher. The paycheck ${m ? "more than covers it" : l ? "does not cover it" : "roughly covers it"}.`]; }],
  [/The share of people in poverty has not moved from ([\d.]+%)\./, ["Poverty is stuck at $1.", "$1 of people live in poverty, the same share as a year ago.", "On poverty there is no progress to report: still $1."]],
  [/Poverty is (up|down) to ([\d.]+%) of people, from ([\d.]+%)\./, (w, a, b) => [`${a} of people live in poverty, ${w === "up" ? "more" : "fewer"} than last year’s ${b}.`, `The poverty rate moved from ${b} to ${a}.`, `${w === "up" ? "More" : "Fewer"} people live in poverty: ${a}, against ${b}.`, `In poverty: ${a} of people, after ${b} the year before.`]],
  [/More people are looking for work: ([\d.]+%) of the workforce, against ([\d.]+%) before\./, ["Unemployment went from $2 to $1.", "$1 of workers cannot find a job. It was $2.", "The line for work is longer, at $1 of the workforce. It had been $2."]],
  [/A typical home takes ([\d.]+) years of pay to buy, (up|down) from ([\d.]+)\./, ["Buying a typical home costs $1 years of pay. Last year it cost $3.", "$1 years of pay will buy a typical home. It was $3.", "A typical house price is $2 to $1 years of pay, from $3.", "Save every cent of $1 years of pay and a typical home is yours. A year ago it was $3."]],
  [/Employers want (fewer|more|about as many) workers (?:than|as) usual\./, w => w === "fewer" ? ["Hiring is slower than usual.", "Companies are not looking for as many people as they normally do.", "Firms need fewer hands than in a normal year.", "Demand for workers is below normal.", "It is a slow time for hiring.", "Payrolls have less room than usual for new people."] : w === "more" ? ["Companies are hiring more than usual.", "Demand for workers is above normal.", "Firms need more hands than in a normal year.", "It is a busy time for hiring."] : ["Hiring is about normal.", "Demand for workers is near its usual level.", "Firms need about as many hands as in a normal year.", "Employers are neither rushing to hire nor holding back."]],
  [/Unemployment should (stay near|rise toward|fall toward) ([\d.]+%)\./, (w, n) => w === "stay near" ? [`Expect joblessness to hold at about ${n}.`, `Nothing points to much change from about ${n} unemployment.`, `Unemployment looks steady, at around ${n}.`, `About ${n} of workers will probably still be out of a job in the months ahead.`, `From here the jobless rate looks set to stay around ${n}.`, "", `There is no sign of it going far from ${n}.`, ""] : [`The jobless rate is heading ${w[0] === "r" ? "up" : "down"}, toward ${n}.`, `Expect unemployment to ${w[0] === "r" ? "climb" : "ease"} to about ${n}.`, `The outlook is for ${w[0] === "r" ? "more" : "less"} joblessness, near ${n}.`, `${n} is where unemployment is likely to ${w[0] === "r" ? "end up if nothing changes" : "settle if nothing changes"}.`]],
  [/The minimum wage is high for local pay, which costs some low-paid jobs\./, ["Some low-paid jobs are lost because the minimum wage is high for what people earn here.", "", "A minimum wage that is high by local standards is holding back some low-paid hiring.", ""]],
  [/Weak business investment is costing jobs\./, ["Companies are investing little, and jobs suffer for it.", "", "Businesses are holding on to their money, which costs jobs."]],
  [/Strong business investment is (softening the losses|adding jobs)\./, ["Companies are investing heavily, which is $1.", "", "Business investment is strong, and it is $1."]],
  [/Recent disasters are costing jobs\./, ["Disaster damage is still costing jobs.", ""]],
  [/The state is taking in (.+?) a year, (up|down) from (.+?)\.(?= |$)/, ["State revenue is $1 a year. It was $3.", "The treasury collects $1 a year, $2 from $3.", "Collections bring the state $1 a year, after $3 the year before.", "$1 a year now goes into the state’s accounts. The year before, $3 did."]],
  [/The top income tax rate is ([\d.]+%) and the state sales tax is ([\d.]+%)\./, ["Income is taxed at up to $1 and sales at $2.", "On income the state takes up to $1, and at the register $2.", "Rates: up to $1 on income, $2 on sales."]],
  [/There is no state (.+?)\./, ["The state has no $1.", "", "It levies no $1."]],
  // -- storms and failures
  [/Business closures lift joblessness about ([\d.]+) points until rebuilding catches up; repair costs strain the state budget\./, ["Closed businesses will add about $1 points to unemployment until they are rebuilt, and the state has repairs to pay for.", "Until the rebuilding is done, expect about $1 points more unemployment. Repairs fall on the state budget.", "Shops and plants are shut, which is worth about $1 points on the jobless rate. The state budget takes the repair bills.", "The damage will show in the jobless rate, by about $1 points, and in the state budget.", "Two bills are coming: about $1 points of extra unemployment while businesses are closed, and the repairs."]],
  [/The governor of ([A-Z][A-Za-z ]+?) is ([^,.]+), (a Democrat|a Republican|an independent)\./, ["Gov. $2, $3, is in charge in $1.", "In $1 the decisions fall to Gov. $2, $3.", "$1’s governor, $2, is $3.", "", "Gov. $2 of $1, $3, has the recovery to run."]],
  [/Unemployment in ([A-Z][A-Za-z ]+?) was already ([\d.]+%), and ([\d.]+%) of people there live in poverty\./, ["$1 had $2 unemployment and $3 of its people in poverty before any of this.", "Even before the damage, $3 of people in $1 lived in poverty and $2 of workers had no job.", "This lands on $1, where $3 of people live in poverty and $2 of the workforce is unemployed.", "The people of $1 did not start from comfort: $3 live in poverty, and joblessness was $2."]],
  [/ ?Those with the least to rebuild with will need the most help\./, ["", "", "", "", "", "", "", "", " Savings decide who rebuilds and who waits."]],
  [/Closed businesses will add about ([\d.]+) points to joblessness until they reopen\./, ["Until the doors open again, unemployment will run about $1 points higher.", "Every closed business counts: about $1 points more joblessness until they are back.", "The quickest relief is to get businesses open. Their closing adds about $1 points to unemployment."]],
  [/([A-Z][A-Za-z ]+?) has (\$.+?) in reserve to put toward repairs\./, ["There is $2 in $1’s reserve to help with repairs.", "For repairs, $1 can draw on savings of $2.", "$1 saved $2, and this is what savings are for."]],
  [/([A-Z][A-Za-z ]+?) has nothing in reserve to put toward repairs\./, ["$1’s reserve is empty, so repairs will have to be paid for some other way.", "$1 saved nothing for a day like this."]],
  // -- elections
  [/Democrats net ([+−]\d+) seats?; (\d+) incumbents? lost, (\d+) retired\./, (n, l, r) => { const g = n[0] === "+", k = n.slice(1), w = g ? "Democrats" : "Republicans"; return [`${w} gained ${wdS(k, "seat")}. ${wdUp(wdS(l, "incumbent"))} lost and ${wdNum(r)} retired.`, `A gain of ${wdS(k, "seat")} for ${w}: ${wdS(l, "sitting member")} beaten, ${wdNum(r)} not running.`, `${wdUp(wdS(r, "member"))} did not run again, ${+l ? wdNum(l) : "none"} ran and lost, and ${w} finished up ${wdNum(k)}.`, `The net change is ${wdS(k, "seat")} toward ${w}. Voters turned out ${wdS(l, "incumbent")}; ${wdNum(r)} had already retired.`, `After ${wdS(r, "retirement")} and ${wdS(l, "defeat")} of sitting members, ${w} are ${wdS(k, "seat")} better off.`]; }],
  [/Democrats gain no seats on net; (\d+) incumbents? lost, (\d+) retired\./, (l, r) => [`Neither party gained. ${wdUp(wdS(l, "incumbent"))} lost and ${wdNum(r)} retired.`, `The balance did not move, with ${wdS(l, "incumbent")} beaten and ${wdNum(r)} retiring.`, `The party totals came out even. ${wdUp(wdS(l, "incumbent"))} lost; ${wdNum(r)} retired.`]],
  [/Democrats net ([+−]\d+) seats?; the chamber is now D (\d+), R (\d+)\./, (n, d, r) => { const g = n[0] === "+", k = n.slice(1); return [`${g ? "Democrats" : "Republicans"} gained ${wdS(k, "seat")}. The chamber stands at ${d} Democrats and ${r} Republicans.`, `There are now ${d} Democrats and ${r} Republicans, a shift of ${wdS(k, "seat")} to ${g ? "Democrats" : "Republicans"}.`, `${wdUp(wdS(k, "seat"))} moved toward ${g ? "Democrats" : "Republicans"}, leaving ${d} Democrats and ${r} Republicans.`, `With ${wdS(k, "more seat")} for ${g ? "Democrats" : "Republicans"}, the count is ${d} Democrats to ${r} Republicans.`]; }],
  [/The (U\.S\. House|U\.S\. Senate|State Senate) is now D (\d+), R (\d+) \((Democratic|Republican) majority; leader (.+?)\)\./, ["In the $1 there are $2 Democrats and $3 Republicans, and $5 leads the $4 majority.", "$5 will lead a $4 majority in the $1, where the count is $2 Democrats to $3 Republicans.", "The $4 side runs the $1 under $5: $2 Democrats, $3 Republicans.", "New count in the $1: Democrats $2, Republicans $3. $5 leads the $4 majority.", "$5 and the $4 majority hold the $1. Democrats have $2 seats and Republicans $3."]],
  // The mood’s own figures run on a different clock from the yearly review on the same page (0.2 points up in one, 0.1 down in the other), so the story leaves them out.
  [/(?:The s|S)tatewide mood (?:[+−]?[\d.]+ )?\([^)]*\) favored the (Democrats|Republicans)\./, w => [`The mood of the state favored the ${w}.`, `The ${w} had the mood of the state behind them.`, `Voters leaned toward the ${w} this time.`, `It was a good year to run as a ${w === "Democrats" ? "Democrat" : "Republican"}.`, `The state was in the mood for ${w}.`, `The wind was at the back of the ${w}.`]],
  [/Gov\. ([^.]+?) is counting on the state’s workforce for ([\d,]+) jobs\./, ["Gov. $1 says the state has the workers to fill all $2 jobs.", "The pitch from Gov. $1: trained people, ready for $2 jobs.", "$2 jobs are at stake, and Gov. $1 is selling the workforce.", "For Gov. $1, the case rests on the people who would fill the $2 jobs."]],
  [/The agency’s new leadership orders an audit\. (\$.+?) was misspent\./, ["Whoever runs the agency next starts with an audit. $1 was misspent.", "An audit is under way at the agency. $1 was misspent."]],
  [/(\d+) incumbents? lost and (\d+) retired, with (\d+) comebacks?\./, (l, r, b) => [`${wdUp(wdS(l, "incumbent"))} lost, ${wdNum(r)} retired, and ${wdS(b, "former member")} came back.`, `${wdUp(wdNum(r))} members retired and ${wdNum(l)} were beaten. ${wdUp(wdS(b, "old face"))} returned.`]],
  [/The (Democratic|Republican) majority is (\d+) seats?\./, ["$1 members are ahead by $2.", "The gap between the parties is $2, in favor of the $1 side.", "That gives the $1 side a lead of $2.", "A lead of $2 makes it a $1 chamber."]],
  [/Another (\d+) did not run\./, n => [`${wdUp(wdNum(n))} more chose not to run.`, `${wdUp(wdNum(n))} others retired.`, `On top of that, ${wdNum(n)} retired.`, `Then there are the ${wdNum(n)} who did not seek another term.`]],
  [/(\d+) members? asked for another term and did not get one\./, n => [`Voters sent ${wdS(n, "sitting member")} home.`, `${wdUp(wdS(n, "incumbent"))} lost.`, `For ${wdS(n, "member")}, the answer from voters was no.`, `Experience did not save ${wdS(n, "incumbent")}.`]],
  [/(Democratic|Republican) members hold (\d+) of the (\d+) seats\./, ["Of $3 seats, $2 belong to the $1 side.", "The $1 side has $2 seats out of $3.", "$2 of $3 members are on the $1 side.", "With $2 of the $3 seats, the $1 side is the larger one."]],
  [/The margin over ([^.]+?) was ([\d.]+) points\./, ["$1 finished $2 points behind.", "$1 lost by $2 points.", "That is $2 points better than $1.", "The gap to $1 was $2 points."]],
  [/The closest states were ([A-Za-z ]+ \([^)]+\)), ([A-Za-z ]+ \([^)]+\)) and ([A-Za-z ]+ \([^)]+\))\./, ["It was tightest in $1, $2 and $3.", "The narrow ones: $1, $2 and $3.", "Three states came down to the wire: $1, $2 and $3."]],
  [/Both nominees won (\d+)-way primaries\./, ["Each nominee came through a $1-way primary.", "To get here, both nominees had to beat a field of $1.", "Both parties had $1-way primaries."]],
  [/In Congress, (.+?) control both chambers\./, ["$1 hold the House and the Senate.", "Both houses of Congress belong to $1.", "On Capitol Hill, $1 run both chambers."]],
  [/ did not file for (.+?) in (\d+)\./, [" let the deadline for $1 in $2 pass.", " will not be on the ballot for $1 in $2.", " is sitting out the $2 race for $1.", " filed no papers for $1 in $2."]],
  [/The longest in office is ([^,]+), after (\d+) years in the (.+?)\.(?= Also| |$)/, ["$1 goes after $2 years in the $3, the longest of any of them.", "With $2 years in the $3, $1 had been there longest.", "Nobody among them served longer than $1: $2 years in the $3.", "The senior name on the list is $1, who spent $2 years in the $3."]],
  [/Also leaving: /, ["Others on the way out: ", "Going too: ", "The rest of the list: "]],
  [/The winner takes over with national unemployment at ([\d.]+%) and ([\d.]+%) of people in (.+?) living in poverty\./, ["Waiting for the winner: $1 unemployment across the country, and $2 of people in $3 in poverty.", "The new term starts with $2 of people in $3 in poverty and national unemployment at $1."]],
  [/([A-Z][A-Za-z ]+?) went with the winner: (.+?) took ([\d.]+%) of the vote shared by the two parties there\./, ["$2 also carried $1, with $3 of the two-party vote.", "$1 picked the winning side, giving $2 $3 of the two-party vote."]],
  [/The next president inherits a federal debt of ([\d.]+%) of GDP and a deficit of ([\d.]+%)\./, ["Waiting on the desk: a debt of $1 of GDP and a deficit of $2.", "The books the next president opens show debt at $1 of GDP and a deficit of $2."]],
  [/The count is now (\d+) to (\d+)\./, ["That makes it $1 to $2.", "The new split: $1 to $2."]],
  // -- courts
  [/A preliminary hearing is set for next quarter\./, ["A judge will hear the first arguments next quarter.", "", "The first hearing is next quarter.", "", "Next quarter a judge decides whether to put it on hold.", "The case is on the calendar for next quarter."]],
  [/Judge ([^.]+?) refuses to suspend the measure while the case proceeds\./, ["Judge $1 lets the measure stand while the case is argued.", "The measure stays in force for now, by decision of Judge $1.", "Judge $1 saw no reason to stop the measure before a trial.", "For now nothing changes, Judge $1 ruled.", "The other side wanted the measure frozen. Judge $1 said no."]],
  [/Judge ([^.]+?) suspends the measure pending trial\./, ["Judge $1 has put the measure on hold until there is a trial.", "Nothing happens until the trial: Judge $1 has frozen the measure."]],
  [/The vote on the lead provision was (\d+–\d+) for the ruling\./, ["On the main point the judges divided $1.", "The judges split $1 on the part that matters most.", "It was $1 on the lead provision."]],
  [/the plaintiff argues that it ([^.]+)\./, ["the claim is that it $1.", "according to the plaintiff, it $1.", "the lawsuit says that it $1."]],
  [/(The [^.]+?) upholds (.+?) in full\./, (j, t) => [`${j} leaves all of ${t} standing.`, `${wdUp(t)} survives whole, by decision of ${j.replace(/^The /, "the ")}.`]],
  [/Court watchers place (.+?) as (an? .+?)\./, ["By reputation, $1 is $2.", "People who follow the courts call $1 $2."]],
  [/Tenants Union argues that it/, ["the Tenants Union says it"]],
  // -- executives, budgets
  [/The (governor|president) must name someone else; the department is run by an acting head\./, ["An acting head runs the department until the $1 finds another name.", "The $1 has to start over. For now the department has an acting head.", "Back to the list for the $1, and an acting head for the department."]],
  [/The vote was (\d+–\d+), with (.+? \(\w\)) leading the opposition\./, ["$2 led the fight against the nominee, who lost $1.", "It failed $1. $2 spoke for the opposition.", "Opponents, led by $2, won the vote $1."]],
  [/Committee chairs have issued document requests over (.+?)\./, ["The subject is $1, and committee chairs want the files.", "Committee chairs have asked for records. They are looking at $1.", "Requests for documents went out from committee chairs. The reason: $1."]],
  [/Investigators found no misconduct beyond routine management failures\./, ["The report lists ordinary management mistakes and no misconduct.", "It finds the department poorly run in places, and nobody guilty of misconduct."]],
  [/The investigators found no violation\./, ["No rule was broken, investigators say.", "The review turned up no violation."]],
  [/The governor’s word for it is restraint\. The plan asks for (.+?), and lawmakers now have to say which services would feel it\./, ["Lawmakers have been asked for $1. They will have to say which services would feel it.", "The request is for $1. Parents, patients and renters will want to see the details."]],
  [/Gov\. (.+?) is asking lawmakers for (.+?)\. Now the legislature gets to show whether it means it too\./, ["The governor wants $2. Lawmakers can now say yes.", "Gov. $1 has sent lawmakers a plan with $2."]],
  [/Gov\. (.+?) is asking for (.+?)\. The plan does not come free, and taxpayers should read the last page first\./, ["Gov. $1 wants $2. Somebody will have to pay for it.", "The governor’s list is long: $2. The price comes at the end."]],
  [/The order issued in (Q\d \d+) reached its end date and no longer has effect\./, ["It was signed in $1 with an end date, and that date has come.", "Signed in $1, the order has run out."]],
  [/The (Democratic|Republican) governor says (.+?) is paying the price: the federal deficit is ([\d.]+%) of GDP, and unemployment in .+? is ([\d.]+%)\./, ["With $4 unemployment in $2, the $1 governor blames a federal deficit of $3 of GDP.", "The $1 governor ties $4 unemployment in $2 to a federal deficit of $3 of GDP.", "A federal deficit of $3 of GDP is hurting the state, says the $1 governor. Unemployment there is $4."]],
  [/Weaker programs feed back into jobs, poverty and housing\./, ["", "Cuts like these show up later in jobs, poverty and housing.", ""]],
  [/Behind the figure of ([\d.]+%) are people looking for new work\./, ["At $1, joblessness is a neighbor’s problem before it is a statistic.", "For those out of work, $1 is not a number.", ""]],
  [/^(.*?)In ([A-Z][A-Za-z ]+?), ([\d.]+%) of people live in poverty\./, ["$1Poverty in $2 is at $3.", "$1$2 has $3 of its people in poverty.", "$1The poverty rate in $2 is $3."]],
  [/Unemployment in ([A-Z][A-Za-z ]+?) is ([\d.]+%), and ([\d.]+%) of people live in poverty\./, ["In $1, $2 of workers have no job and $3 of people live in poverty.", "The people of $1 face $2 unemployment and a poverty rate of $3.", "$1 has $2 unemployment and $3 poverty."]],
  [/Households will pay about ([\d.]+%) more for the same electricity\./, ["The same electricity will cost a household about $1 more.", "Expect the power bill to rise about $1."]],
  [/The company asked for (.+?)\. The commission gave it (\d+%) of that\./, ["Of the $1 the company wanted, the commission allowed $2.", "The commission cut the request. The company wanted $1 and gets $2 of it."]],
  [/The lieutenant governor takes over a state where ([\d.]+%) of people live in poverty and unemployment is ([\d.]+%)\./, ["Next in line is the lieutenant governor, in a state with $2 unemployment and $1 of people in poverty."]],
  [/Prosecutors in (.+?) reached a deal/, ["A deal with prosecutors in $1 ends the case", "Prosecutors in $1 have settled the matter"]],
  [/The company will keep part of its operation but lay off ([\d,]+) workers\./, ["Part of the business stays. $1 workers do not.", "$1 workers are being let go, and the rest of the operation goes on."]],
  [/It began with a remark in the hallway that neither will repeat\./, ["Neither will say how it started.", "", "Each says the other started it."]],
  [/Each has asked to be moved away from the other in committee\./, ["Both want different seats in committee.", ""]],
  [/(?:Leaders on both sides|Their party’s leaders) have asked them to stop, without luck\./, ["Leaders have tried to end it and failed.", ""]],
  [/Their staffs no longer return each other’s calls\./, ["Even their staffs have stopped talking.", ""]],
  [/Rate-sensitive states with cyclical industries shed jobs first\./, ["States that depend on cyclical industries lose jobs first.", ""]],
  [/Every committee gets a new chair, and the new chairs decide which bills are heard\./, ["New chairs take over every committee and choose which bills get a hearing.", "With the majority go the committee chairs, and with the chairs the say over which bills are heard."]],
  [/The sharpest rise in joblessness over the year is in (.+?), up ([\d.]+) points\./, ["$1 has been hit hardest, with joblessness up $2 points in a year.", "Nowhere has joblessness risen faster than in $1: $2 points in a year."]],
  [/Washington goes into the downturn owing ([\d.]+%) of GDP\./, ["The federal government enters the recession with debt at $1 of GDP.", "Federal debt already stands at $1 of GDP."]],
  [/The reserve that covered the gap is gone\./, ["There are no savings left to cover the gap.", ""]],
  [/Infrastructure spending is (\d+%) of the baseline, and inspectors (?:rate it|say it) (.+?); repairs would cost about (.+?)\.(?= |$)/, ["The inspectors’ verdict: $2. Fixing it would cost about $3.", "About $3 would put it right. The inspectors’ verdict: $2."]],
  [/In the (.+?) there are (\d+) Democrats and (\d+) Republicans, and ([^,.]+?) leads the (Democratic|Republican) majority\./, ["$4 leads the majority in the $1: $2 Democrats and $3 Republicans sit there.", "The $1 has $2 Democrats and $3 Republicans. $4 sets its agenda.", "", "Nothing gets to the floor of the $1 without $4, who leads the $5 majority. The split: $2 Democrats, $3 Republicans."]],
  [/Business closures lift joblessness about ([\d.]+) points? until rebuilding catches up; repair costs strain the state budget\./, ["Shut businesses add about $1 points to unemployment, and the state has repairs to pay for.", "Until the repairs are done, expect about $1 points more unemployment and a tighter state budget.", "The damage costs jobs, about $1 points of unemployment, and it costs the state money."]],
  [/With debt at (\d+%) of GDP and borrowing costs rising, leaders trade higher taxes for trims to defense and domestic programs\./, ["Debt stands at $1 of GDP and costs more to carry. Taxes go up; defense and domestic programs are trimmed.", "Both sides gave something up: taxes rise, and defense and domestic programs are trimmed. Debt is at $1 of GDP."]],
  [/There was no confirmation vote\./, ["", "Nobody held a confirmation vote.", ""]],
  [/Lawmakers can now say yes\./, ["", ""]],
  [/It goes on the public record, where friends and rivals will both find it\./, ["", "", "Rivals will read it closely.", "", "", "Anyone can look it up now.", ""]],
  [/The (State Senate|State House|U\.S\. House|U\.S\. Senate|State Assembly|House of Delegates) members, both (Democrats|Republicans) but of rival wings, are in a public feud over (.+?)\./, ["They are both $2 in the $1, from opposite wings of the party, and $3 has set them against each other.", "Same party, same chamber, different wings: the two $2 in the $1 are fighting over $3.", "The subject is $3. The two $2 come from rival wings in the $1."]],
  [/(?<=\. |^)([^.]+?) \((\w)\) will name a successor\./, ["The next choice belongs to $1 ($2).", "$1 ($2) gets to pick who comes next."]],
  [/The governor was returned with (\d+%) approval, a narrow escape, helped by a divided opposition\./, ["With $1 approval, the governor barely held on. A divided opposition helped.", "It was close: $1 approval, and an opposition that could not agree."]],
  [/Real output has fallen for two quarters: unemployment is ([\d.]+%), ([\d.]+) points above its low of the past year, with the policy rate at ([\d.]+%) and inflation at ([\d.]+%)\./, ["Output has shrunk two quarters in a row. Unemployment stands at $1, up $2 points from its low of the past year; the policy rate is $3 and inflation $4.", "It is two quarters now of falling output. The other figures: unemployment $1 ($2 points above the past year’s low), policy rate $3, inflation $4."]],
  [/Pushing home prices up: (.+?)\. Holding them down: (.+?)\./, ["Prices are driven by $1, and held back by $2.", "On one side, $1. On the other, $2."]],
  [/In ([A-Z][A-Za-z ]+?), unemployment is ([\d.]+%), against ([\d.]+%) a year ago, and ([\d.]+%) of people live in poverty\./, ["$1 has $2 unemployment, where it had $3 a year ago, and $4 of its people in poverty.", "In $1, $2 of workers have no job. A year ago it was $3. In poverty: $4."]],
  [/Nobody acted on the warning in time\./, ["There had been a warning.", ""]],
  [/The Minimum Wage Act will raise/, ["The Minimum Wage Act is set to raise"]],
  [/The contracts were worth (.+?), and taxpayers paid for them\./, ["Taxpayers put up the $1.", "In all, $1 of public money went into the contracts."]],
  [/No statute covers it; the order rests on the powers of the office alone\./, ["No law provides for it. The office acted on its own powers."]],
  [/The judges were not persuaded\./, ["It did not convince the court.", ""]],
  [/([A-Z][^.,]+?), the (Democratic|Republican) leader in the (.+?), voted no\./, ["One of the no votes came from $1, who leads the $2 side in the $3.", "", "$1, $2 leader in the $3, was against it.", "", "The $2 leader in the $3, $1, would not go along.", "", "$1 tried to hold the $2 side of the $3 against it.", "", "It passed without the vote of $1, who leads the $2 side of the $3."]],
  [/Out: ([^.]+)\./, ["Gone: $1.", "Leaving office: $1."]],
  [/Credit has eased and firms are hiring again\./, ["Loans are easier to get, and firms are hiring.", ""]],
  [/A mortgage now costs ([\d.]+%), and the Fed’s rate is ([\d.]+%)\./, ["The Fed’s rate stands at $2 and a mortgage at $1."]],
  [/The economy is ([\d.]+%) larger than a year ago\./, ["Output is up $1 from a year ago."]],
  [/Drivers and truckers face months of detours, and shops along the road are losing customers\./, ["Expect months of detours. Shops along the road are losing business."]],
  [/Jobs, poverty and housing in (.+?) moved much as they did elsewhere\./, ["On jobs, poverty and housing, $1 looks like everywhere else.", "Nothing in the figures for jobs, poverty or housing sets $1 apart."]],
  [/The trade added ([\d.]+%) to its payrolls in a year\./, ["Payrolls in the trade grew $1 in a year."]],
  [/Demand in (.+?) has slumped, and ([\d.]+) of every 100 firms closed in a year\./, ["In $1, customers are scarce and $2 of every 100 firms have closed in a year."]],
  [/Broke with the (Democrats|Republicans) on (\d+) of (\d+) party-line votes\./, ["On $2 of $3 party-line votes, the answer was not the one the $1 wanted.", "The record shows $2 breaks with the $1 in $3 party-line votes."]],
  [/The judges sided with the challenge, (\d+–\d+)\./, ["The challengers won, $1."]],
  [/([\d.]+) GW of ([a-z ]+), (\d+%) over budget\./, ["It supplies $1 GW of $2 and cost $3 more than planned."]],
  // --
  [/The order takes effect immediately\./, ["It is in force now.", "No waiting period applies.", "It counts from today.", ""]],
  [/The (Democratic|Republican) governor wants (.+?)\. The plan now goes to the legislature, which can rewrite it\./, ["The plan asks for $2. Lawmakers can change any of it.", "The $1 governor’s plan is $2. The legislature has the last word.", "Now it is up to the legislature. The $1 governor’s request is for $2.", "The $1 governor is asking for $2, and lawmakers may write their own version."]],
  [/It rests on powers an existing law gives the office\./, ["A law already on the books allows it.", "The authority comes from an existing law."]],
  [/The government owes ([\d.]+%) of GDP and runs a deficit of ([\d.]+%)\./, ["Washington’s debt is $1 of GDP, and this year’s deficit is $2 of GDP.", "Debt stands at $1 of GDP and the deficit at $2.", "The starting point is a debt of $1 of GDP and a $2 deficit."]],
  [/With debt at ([\d.]+%) of GDP and borrowing costs rising, leaders trade higher taxes for trims to defense and domestic programs\./, ["Leaders agreed to raise taxes and trim both defense and domestic programs. Debt is $1 of GDP and borrowing is getting dearer.", "Rising interest and a debt of $1 of GDP brought both sides to the table. Each gave something: higher taxes, and cuts to defense and domestic programs."]],
  [/Federal income tax rises by ([\d.]+) points\./, ["Income tax goes up $1 points.", "The tax part: $1 points more on federal income tax."]],
  [/Domestic programs lose ([\d.]+%) of their money and defense loses ([\d.]+%)\./, ["The cuts are $1 for domestic programs and $2 for defense.", "Defense gives up $2 and domestic programs $1."]],
  [/Schools, clinics, public works, family support and housing are all on the list: each loses ([\d.]+%)\./, ["Nothing is spared. Schools, clinics, public works, family support and housing lose $1 each.", "A cut of $1 hits schools, clinics, public works, family support and housing.", "A cut of $1 goes across the board, from schools and clinics to housing."]],
  [/Commitments exceeded revenue and the reserve ran dry, so the balanced-budget rule cut programs ([\d.]+%)\./, ["The state had promised more than it collected and had no savings left. Its balanced-budget rule took $1 from every program.", "With the reserve empty and spending above revenue, the law on balanced budgets cut programs by $1."]],
  [/Governor ([^.]+?)’s budget passed without changes\./, ["Lawmakers approved Governor $1’s budget as written.", "Not a line was changed in Governor $1’s budget.", "Governor $1 got the budget that was asked for."]],
  // -- scandal and quarrels
  [/Investigators in ([A-Z][A-Za-z ]+?) are examining campaign donations and a state contract; the governor denies wrongdoing\./, ["A state contract and campaign donations are under review in $1. The governor says nothing improper happened.", "Did money buy a contract in $1? Investigators want to know. The governor denies it.", "In $1, investigators are looking into donations and a state contract. The governor denies any wrongdoing."]],
  [/The probe ended without charges\./, ["Investigators closed the file. Nobody was charged.", "No charges were brought.", "It ends with no charges."]],
  [/Reports allege undisclosed donor ties\./, ["The reports say donor ties were kept quiet.", "At issue are donors the public was not told about."]],
  [/Strategists put the cost at about (\d+) points for a member who is on the ballot\./, ["Strategists say it could cost about $1 points in an election year.", "On the ballot, it could cost about $1 points.", ""]],
  // -- plants, companies
  [/([\d.]+) GW of ([a-z ]+), about (\$[\d.,]+ \w+), due in (.+?)\.(?= |$)/, ["Price: about $3. Output: $1 GW of $2. Opening in $4.", "It will add $1 GW of $2 for about $3 and should be ready in $4.", "The plant will take $4 and about $3 to build, and supply $1 GW from $2.", "The job: $1 GW of $2 in $4, for about $3.", "Builders have $4 and about $3 to put up a $1 GW plant that runs on $2.", "For about $3, the grid gets $1 GW of $2 in $4."]],
  [/It beat ([^.]+)\./, ["$1 lost out.", "Left behind: $1.", "The offers from $1 were not enough."]],
  [/The state put up (\$.+?) to win it\./, ["Winning it took $1 of state money.", "The price was $1 from the state.", "State money in the deal: $1."]],
  [/The losing finalists: ([^.]+)\./, ["$1 were also in the running.", "It was chosen over $1."]],
  [/Taxes, trained workers, roads and public money will decide where (.+?) puts ([\d,]+) jobs\./, ["$1 has $2 jobs to place and is comparing taxes, workers, roads and public money.", "At stake are $2 jobs. $1 is looking at taxes, skills, roads and what each state will pay."]],
  [/In the running: ([^.]+)\./, ["Still in it: $1.", "The choice is between $1.", "The list: $1."]],
  [/A home costs ([\d.]+) years of income, against ([\d.]+) when this record began, and rents are (\d+%) (higher|lower) than they were then\./, ["Since this record began, rents are $3 $4, and a home has gone from $2 to $1 years of income.", "Rents are $3 $4 than when this record began. A home takes $1 years of income; it was $2 then."]],
  [/Only ([\d.]+%) of homes stand empty, mortgages charge ([\d.]+%), and building rules are (\w+)\./, ["Few homes are free ($1), a mortgage costs $2, and building rules are $3.", "The reasons: $1 of homes empty, mortgages at $2 and $3 building rules."]],
  [/This is what growth looks like: someone built something\./, ["", ""]], [/Power that can be relied on starts with something built\./, ["", ""]], [/Somebody has to build before anybody can switch on a light\./, ["", ""]],
  [/Demand grows whether or not plants do\./, [""]], [/Work should pay enough to live on, and this moves a little closer\./, [""]],
  [/^(.*?)([A-Z][^.]+?), the (Democratic|Republican) leader in the ((?:U\.S\. |State )?[A-Z]\w+), said: (“.+?”)/, ["$1$5 That was the word from $2, the $3 leader in the $4.", "$1To $2, who leads the $3 side in the $4, the matter is simple: $5", "$1From the $3 side of the $4, $2 had this to say: $5"]]
];
// headlines that come back
const WDPH = [
  [/^What changed in (.+?) in (\d+)$/, ["$1 in $2, by the numbers", "Did $2 treat $1 well?", "Jobs, pay and homes: $1 after $2", "$2 is over. Here is where it left $1"]],
  [/^(Democrats|Republicans) hold the (.+?), (\d+)–(\d+)$/, ["$2 stays with the $1, $3–$4", "The $1 keep their $2 majority: $3–$4", "No new owner for the $2, $3–$4", "$3–$4: the $2 does not change hands"]],
  [/^Too few votes to save the (.+)$/, ["The $1 stays dead", "$1: the veto wins", "Supporters of the $1 run out of votes"]],
  [/^The year in (.+?): (\d+) measured$/, ["$1 at the end of $2", "How $1 came through $2"]],
  [/^Voters settle the (.+?): Democrats (\d+), Republicans (\d+)$/, ["$2 Democrats, $3 Republicans in the next $1", "The next $1: Democrats $2, Republicans $3"]],
  [/^(Democrats|Republicans) win the governor’s office in (.+)$/, ["$2 elects a governor from the $1", "$2’s next governor comes from the $1", "The $1 take $2"]],
  [/^Low-wage workers in (.+?) win a raise$/, ["A raise at the bottom of the pay scale in $1", "$1 lifts its lowest wages"]],
  [/^After others, (.+?) (spends|expands|funds|puts|cuts|raises) (.+?)(?: as well)?$/, ["$1 $2 $3", "$1 follows the others and $2 $3", "It is $1’s turn: the state $2 $3"]],
  [/^Now (.+?) (spends|expands|funds|puts|cuts|raises) (.+)$/, ["$1 $2 $3", "$1, too, $2 $3"]],
  [/^Lawmakers in (.+?) raise the income tax, (\d+–\d+)$/, ["Income tax goes up in $1", "$1 votes $2 for a higher income tax", "People in $1 will pay more income tax"]],
  [/^Families still cannot tell what the (.+) did$/, ["Ask around about the $1. Few can say what it did", "At home, the $1 is hard to see"]],
  [/^All that debate, and the (.+) has not moved the figures$/, ["The $1: where are the results?", "On paper, the $1 has changed little"]],
  [/^Gov\. (.+?) takes on the White House over deficit$/, ["$1 blames the White House for trouble at home", "Gov. $1 to the White House: pay your bills", "Federal deficit draws fire from Gov. $1"]],
  [/^(.+?) investigates the (.+)$/, ["$2 faces questions from the $1", "$1 opens an inquiry into the $2", "What happened at the $2? The $1 wants to know"]],
  [/^Tenants in (.+) take their case to the street$/, ["Renters march in $1", "Renters rally in $1", "$1 renters have had enough"]],
  [/^(\$.+?) for (.+?): what else could (.+?) buy with it\?$/, ["$3 offers $1 for $2. Is it worth it?", "The bill for $2: $1 from $3"]],
  [/^Donors, a contract and the governor of (.+)$/, ["Hard questions for the governor of $1", "A contract in $1 and a list of donors"]],
  [/^Power bills to rise (.+)$/, ["Keeping the lights on will cost $1 more", "Electricity goes up $1"]],
  [/^Recession: unemployment reaches (.+?), and more jobs are at risk$/, ["Layoffs spread as unemployment hits $1", "$1 out of work, and a recession under way"]],
  [/^Gov\. (.+?) is out$/, ["Gov. $1 resigns", "$1 gives up the governor’s office"]],
  [/^Ground is broken for (.+)$/, ["The first shovel goes in at $1", "$1: construction begins", "Crews start on $1"]],
  [/^More power on the grid as (.+) opens$/, ["$1 is open", "$1 starts sending out power", "New supply: $1 is running"]],
  [/^Override fails; the (.+) stays vetoed$/, ["The $1 dies for good after the override vote", "No second life for the $1", "The votes to revive the $1 are not there", "The $1 loses its last vote", "A veto settles it for the $1", "Nothing left to try for the $1"]],
  [/^(.+) and (\d+) Republicans$/, ["$1 and $2 Republicans"]],
  [/^(\d+) to (\d+): how the parties now divide the (.+)$/, ["The $3, $1 to $2", "$1 to $2 in the new $3", "$3 settles at $1 to $2"]],
  [/^The (.+) now stands at (\d+) Democrats, (\d+) Republicans$/, ["Seats in the $1: Democrats $2, Republicans $3", "$2 Democrats and $3 Republicans make up the new $1", "After the count, the $1 is $2 Democrats to $3 Republicans", "The new $1 has $2 Democrats and $3 Republicans", "The $1 after the vote: Democrats $2, Republicans $3"]],
  [/^“(.+)”: the name that stuck to (.+)$/, ["Why they call $2 “$1”", "$2, better known as “$1”", "In the cloakroom, $2 is “$1”"]],
  [/^Colleagues give (.+) a name: “(.+)”$/, ["A nickname for $1: “$2”", "$1 picks up a nickname, “$2”", "“$2” is what colleagues call $1 now"]],
  [/^How (.+) became “(.+)”$/, ["$1 earns a nickname: “$2”", "The story behind “$2”, also known as $1"]],
  [/^Recession arrives\. Employers brace for a hard year$/, ["Recession: what it will cost employers", "Fewer customers, fewer orders: a recession begins"]],
  [/^Leaders reach a deficit deal across party lines$/, ["Deficit: both parties give ground", "A deal on the deficit, with both parties in it"]],
  [/^Taxpayers are asked to cover Washington’s gap$/, ["Washington finds more money in your paycheck", "Deficit deal reaches into paychecks"]],
  [/^No charges against (.+?)’s governor$/, ["$1’s governor is cleared", "The case against $1’s governor ends quietly"]],
  [/^(\d+) states compete for (.+)$/, ["$2 has $1 states bidding for it", "$1 states want $2", "Which of $1 states will get $2?"]],
  [/^(Republicans|Democrats) (lose|gain) ground in the (.+)$/, ["$1 $2 seats in the $3", "The $3 vote: $1 $2 ground", "In the $3, $1 $2 seats"]],
  [/^What a paycheck bought in (.+?) in (\d+)$/, ["Pay, prices and rent in $1 in $2", "$2 for the average family in $1"]],
  [/^(.+) Supreme Court gains a conservative in (.+)$/, ["$2 moves the $1 Supreme Court to the right"]],
  [/^(.+?) people lose their jobs at (.+)$/, ["$2 lets $1 people go", "$1 jobs are gone at $2"]],
  [/^(.+?) asks (.+?) to make do with less$/, ["$1’s budget for $2 asks who can get by on less", "A thinner budget for $2 from $1"]],
  [/^(.+?) offers taxpayers a leaner budget$/, ["$1’s budget spends less", "A smaller bill for taxpayers, if $1 gets the votes"]],
  [/^(.+?) wants to spend more\. Who pays\?$/, ["The price of $1’s budget", "$1’s budget has something for everybody except the taxpayer"]],
  [/^(Senate|State Senate) blocks another nominee for (.+)$/, ["Another no from the $1 for $2", "$1 turns away one more choice for $2"]],
  [/^Employers brace for a hard year$/, ["Recession: what it will cost employers", "Fewer customers: a recession begins"]],
  [/^(.+?) is not on the ballot as filing closes$/, ["Filing closes without $1", "$1 sits this one out", "No filing from $1"]],
  [/^Public schools in (.+) lose money to choice programs$/, ["$1 sends school money to choice programs", "Choice programs gain, public schools in $1 pay"]],
  [/^FY(\d+) budget passes(.*)$/, ["Lawmakers agree on a budget for FY$1", "The FY$1 budget is settled$2", "A budget for FY$1 is approved"]],
  [/^Comeback: (.+) unseats (.+)$/, ["$1 is back and $2 is out", "$1 returns to beat $2", "Voters bring back $1 and drop $2"]],
  [/^(?:The )?(.+) fails safety inspection$/, ["Inspectors fail the $1", "$1 does not pass inspection"]],
  [/^The economy is in recession$/, ["Recession returns", "Output shrinks again, and a recession begins"]],
  [/^Output grows again as recovery takes hold$/, ["The recession is over", "Growth returns"]],
  [/^Voters keep Justice (.+) on the bench$/, ["Justice $1 wins another term", "Justice $1 is kept by voters"]]
];
// A name or phrase taken out of a sentence must be all of it and nothing else: never the end of the sentence before, and never a name that starts halfway.
const WDAB = /\b(?:Gov|Sen|Rep|Lt|Jr|Sr|St|Dr|Mt|Ft|v|No|[A-Z])$/;
const wdClean = m => { const b = m.input.slice(0, m.index).trimEnd(); return !m.slice(1).some(g => g && g.split(". ").slice(0, -1).some(x => !WDAB.test(x))) && (!/^[A-Z]/.test(m[0]) || !b || /[!?:;”’“‘]$/.test(b) || b.endsWith(".") && !WDAB.test(b.slice(0, -1)) || /\n\s*$/.test(m.input.slice(0, m.index))); };
// Use the next wording for every sentence here that has one.
// "1 quarters" is "1 quarter".
const wdOne = s => s.replace(/(?<![\d.,–-])1 (open )?(quarter|point|year|seat|job|worker|slot|state|break|signature|vote|member)s\b/g, "1 $1$2");
function wdSay(t, R, n) {
  for (const [re, W] of R) { const m = re.exec(t); if (!m || !wdClean(m)) continue;
    const L = typeof W === "function" ? W(...m.slice(1)) : W, k = n % (L.length + 1); if (!k) continue;
    const s = typeof W === "function" ? L[k - 1] : L[k - 1].replace(/\$(\d)/g, (a, i) => m[i] === undefined ? "" : m[i]);
    t = t.slice(0, m.index) + wdOne(s) + t.slice(m.index + m[0].length); }
  return t.replace(/ {2,}/g, " ").replace(/ ?\n ?/g, "\n").trim();
}
// Figures of zero, model numbers and desk labels are not news.
const wdTidy = t => t.replace(/(?:, | and )housing costs [−+]?0\.0\.?(?=$| |\.)\.?/g, a => (a[0] === "," ? ", and" : " and") + " housing costs did not change.").replace(/poverty moved [−+]?0\.0 points/, "poverty did not change").replace(/, poverty [−+]?0\.0(?=,)/, ", poverty unchanged")
  .replace(/Statewide mood [+−]?[\d.]+ \(/, "The statewide mood (").replace(/\b(?:[Tt]he )?(Revised rule|Rule): ([A-Z])/g, (a, k, x, i, all) => (i && !/[.!?:] $/.test(all.slice(0, i)) ? "the " : "The ") + (k[0] === "R" && k.length > 4 ? "revised " : "") + x.toLowerCase())
  .replace(/\b(Realtors & Builders) gets\b/, "$1 get")
  .replace(/^([\d.]+) GW of ([a-z ]+?)(?:, (\d+)% over budget)?\.$/, (a, g, s, o) => `It can supply up to ${g} GW from ${s}${o ? `, and it cost ${o}% more than planned` : ""}.`);
// The last look at a story: the record’s shorthand that a newspaper would not print.
const wdNews = t => t.replace(/\b(upholds|strikes down|suspends) (?=[A-Z][\w’ -]* Act\b)/g, "$1 the ").replace(/(^|[.!?] )((?:[A-Z][a-z]+ ){1,2}Supreme Court) /g, (a, b, c) => /^(?:The|U) /.test(c) ? a : `${b}The ${c} `)
  .replace(/appointed by a ([DR]) (president|governor)/, (a, p, o) => `appointed by a ${p === "D" ? "Democratic" : "Republican"} ${o}`).replace(/(against a normal [\d.]+%): ([a-z])/, (a, b, c) => `${b}. ${c.toUpperCase()}`)
  .replace(/Infrastructure spending is \d+% of the baseline, and inspectors/, "Inspectors").replace(/\breal pay ([+−])([\d.]+)%, unemployment change ([+−])([\d.]+) points a year/, (a, p, x, u, y) => `real pay ${p === "+" ? "up" : "down"} ${x}% and unemployment ${u === "+" ? "up" : "down"} ${y} points over the year`).replace(/people in professional & tech/, "professional and technical workers").replace(/\bcase is against State of/, "case is against the State of").replace(/was retained to the /, "was kept on the ").replace(/for the (Governor|President) nomination/, (a, o) => o === "Governor" ? "in the primary for governor" : "for the presidential nomination").replace(/Incumbency and how closely the candidate’s views match the voters’ carried the campaign/, "Holding the seat already, and having views close to the district’s, carried the campaign").replace(/\$([\d.]+)T\b/g, (a, n) => "$" + n + " trillion").replace(/people in agriculture & energy/, "farm and energy workers").replace(/\bAnother 1 did not run/, "One more did not run").replace(/Colleagues pointed to (?=the caucus)/, "Colleagues gave the reason: ").replace(/The (.+?) member leaves after the ethics probe found the donor ties were concealed\./, "The $1 member is leaving after an ethics inquiry found hidden ties to donors.");
// A story that says no more than its headline gets the next fact from the same report: who signed it, what it is called, how the vote went, who sued.
function wdMore(s, c) {
  const raw = c.x.b || "", f = c.x.raw && c.x.raw.f || {}, n = pdHash(c.x.q + c.x.h), one = (s.match(/[.?!”](?= |$)/g) || []).length < 3; let m;
  if (m = raw.match(/^Gov\. (.+?) \((\w)\) signs the (.+?) in [A-Z][A-Za-z .]+?, (\d+–\d+); it /)) {
    if (!one) return s;
    const T = m[3], g = m[1], p = wdOf(m[2]), v = m[4], has = s.includes(v), pk = L => `${s} ${L[n % L.length]}`;
    if (!s.includes(T)) return has ? pk([`The law is called the ${T}.`, `Its name: the ${T}.`, `It was passed as the ${T}.`, `On paper it is the ${T}.`]) : pk([`The ${T} passed ${v}.`, `Lawmakers gave the ${T} ${v}.`, `It is called the ${T}, and the vote was ${v}.`, `The count on the ${T} was ${v}.`, `As the ${T}, it got ${v}.`]);
    if (!s.includes(g)) return pk([`Gov. ${g}, ${p}, signed it.`, `It has the signature of Gov. ${g}, ${p}.`, `The governor who signed it, ${g}, is ${p}.`]);
    return has ? s : pk([`The vote was ${v}.`, `It passed ${v}.`, `Lawmakers split ${v}.`, `The count: ${v}.`]);
  }
  if (/ (?:upholds|strikes down) /.test(raw) && one && f.pl && !s.includes(f.pl)) return `${s} ${[`${f.pl} had asked the court to stop it.`, `The challenge came from ${f.pl}.`, `${f.pl} brought the case.`][n % 3].replace(/^the /, "The ")}`;
  if ((m = raw.match(/^The commission approved (\d+%) of the .+? requested/)) && !s.includes(m[1])) return `${s} The company got ${m[1]} of what it asked for.`;
  if (/^Race opens for /.test(s) && / wants? the gavel/.test(raw)) return pdThird(raw);
  if (m = s.match(/^(.+?) won the committee’s (.+?) members’ vote\./)) return s.replace(m[0], `The committee’s members in the ${m[2]} chose ${m[1]}.`);
  return s;
}
// The finished line of a newspaper. n: how many stories of this kind came before; each paper starts at a different place in the list.
function wdPaper(t, c, o, head) {
  const p = wdPick(c, o); t = wdTidy(t); if (p.old) return t; const s = wdSay(t, head ? WDPH : WDP, p.n + (head ? 0 : { led: 0, her: 2, dis: 4 }[o]));
  return s.length > 12 ? head ? pdUp(s) : wdMore(wdNews(pdUp(s)), c) : t;
}

// ---- Letters on the desk
// Explanations of how the game works. Each is worth reading once; after that it waits behind “Why it matters” on the card and the letter gets to the point.
const WDT = [/^Each step you take is remembered/, /^In about two years the record/, /^No plan wins a seat by itself/, /^Each one leaves you stronger/, /^It takes one slot every quarter/, /^Anything else you pick now is extra/, /^The people who show up will remember who spoke/, /^A Present vote counts like a Nay/, /^Your vote is about your record/, /^No sitting official is in the way/, /^Each schedule slot spent collecting/, /^Once you have started collecting/, /^If you win, your lawyers keep the same line/, /^Standing comes from neighbors/, /^Whatever you build this year/, /^What you do this year decides/, /^Door-knocking, the column and meetings/, /^An endorsement sends a signal/, /^(?:The )?[A-Z][\w ]+ writes for /, /^Send it the numbers you want/, /^The House needs a majority and the Senate/, /^Department heads have sent/, /^The legislature controls the money/, /^You can name one issue the priority/, /^Voters and members will hear more about it/, /^Each nominee needs confirmation/, /^The sessions that matter happen over dinner/, /^The next election is the next chance/, /^The people who count in your party remember/, /^The law also asks you to consult Congress/, /^Customers want /, /^A legislator becomes known for one issue/];
const WDL = [
  [/^Floor vote next quarter: (.+)$/, ["Next quarter you vote on the $1", "On the calendar: $1", "The $1 reaches the floor", "$1: the vote is set", "Coming up for a vote: $1", "The $1 gets its vote next quarter"]],
  [/^Close vote next quarter: (.+)$/, ["The $1 could go either way", "Too close to call: $1", "A few votes will decide the $1", "$1: every vote counts", "The $1 is on a knife edge"]],
  [/^Campaign season: (\d+) (.+?) election$/, ["Your $1 campaign: $2", "The $1 race begins", "$1: you are on the ballot again", "Campaigning starts for $1"]],
  [/You are county party chair\./, ["You chair the county party.", "The county party is yours to run.", "You still run the county party.", ""]],
  [/Will you do anything about it\?”/, ["Can you do something?”", "I would like to know where you stand.”", "Is anybody working on this?”"]],
  [/You work with the ([^.]+?)\./, ["The $1 counts you as a partner.", "You are still working with the $1.", ""]],
  [/Getting on the ballot takes ([\d,]+) valid petition signatures\./, ["The ballot asked for $1 valid signatures.", "You needed $1 valid signatures."]],
  [/^Your year out of office$/, ["Your year out of office: what is it for?", "Your year out of office: another start", "Your year out of office: where the time goes", "Your year out of office: who still calls", "Your year out of office: twelve more months"]],
  [/^Your plan for the year$/, ["What will you work on this year?", "Twelve months: where will you put your time?", "A new year, and the same few hours in it", "Choosing this year’s work"]],
  [/^A neighborhood meeting you could shape$/, ["Folding chairs, a microphone and your name on the list", "The neighborhood meets next week", "A seat at a neighborhood meeting", "Neighbors want to talk. Will you be there?", "A meeting down the street", "The next neighborhood meeting"]],
  [/^Interview request: (.+), (.+)$/, ["$1 of $2 would like an interview", "$2 is calling: $1 has questions", "Will you talk to $1 of $2?", "$1 is writing about you for $2"]],
  [/^(\d+) open seats in (\d+)$/, ["$2: $1 seats with nobody defending them", "$1 seats come open in $2", "Nobody is defending $1 seats in $2"]],
  [/^Supporters urge you to run again$/, ["“Run again”: the calls keep coming", "Your old supporters want to know", "Will you try to get back in?", "People ask if you are finished with politics"]],
  [/^You missed the filing deadline$/, ["Filing has closed without you", "Too late for this ballot", "The filing office has closed"]],
  [/^Lunch with (.+) or (.+)\?$/, ["$1 and $2 are both free at noon", "One lunch: $1 or $2", "Who gets your lunch hour, $1 or $2?", "$1 asked you to lunch. So did $2"]],
  [/^Letter from (.+) of (.+)$/, ["$1 of $2 writes to you", "From the mailbag: $1, $2", "$1 in $2 has a question for you"]],
  [/ ?A poll today would put you at (\d+%) in the race for (.+?)\./, [" For $2, you would get about $1 if the vote were today.", "", " In the race for $2 you stand at about $1.", " About $1 of the vote for $2 would be yours now.", "", " If voters decided $2 today, you would have about $1."]],
  [/Where you stand: about (\d+%) of voters( there)? know your name, (\d+) party colleagues? backs? you, your volunteer organization is ([a-z ]+?)([.,])/, (v, th, n, org, e) => { const t = th || "", c = +n ? `${wdS(n, "party colleague")} will speak up for you` : "no party colleague has come out for you"; return [`Your name is known to about ${v} of voters${t}, ${c}, and your volunteer organization is ${org}${e}`, `Of every hundred voters${t}, about ${v.replace("%", "")} know who you are. In the party, ${c}. Your volunteer organization is ${org}${e}`, `What you have to work with: ${/^almost/.test(org) ? "almost no volunteer organization" : `a ${org} volunteer organization`}, a name that ${v} of voters${t} recognize, and ${+n ? `${wdS(n, "party colleague")} who will speak up for you` : "no party colleague who has come out for you"}${e}`, `${wdUp(c)}. About ${v} of voters${t} know your name. Your volunteer organization is ${org}${e}`]; }],
  [/Comeback: about (\d+%) of voters know you, and donors give to names they know\./, ["About $1 of voters still know your name, and that helps with donors.", "You are not a stranger: about $1 of voters know you.", "Name recognition is at about $1, a head start over anyone new."]],
  [/They are on the ballot for it in (\d+), so a run for the same office is a rematch and what you do now follows you into it\./, ["Run for it in $1 and you will meet again.", "Next time is $1. If you run, it is the two of you once more.", "They have to defend it in $1."]],
  [/They are not running for it again in (\d+), so the next race is against someone else\./, ["Whoever runs for it in $1, it will not be them.", "They will not be your opponent in $1."]],
  [/([A-Z][^.]+?) \((Republican|Democratic)\) holds (the governorship|the presidency|the .+? seat) you (lost|ran for)\./, (n, p, j, w) => [`${wdUp(j)} you ${w} belongs to ${n} (${p}) now.`, `${n} (${p}) has the job you wanted: ${j}.`, `${n} (${p}) won ${j} you ${w} and still holds it.`]],
  [/ of your caucus colleagues count as friends\./, [" caucus colleagues are friends you can count on.", " people in your caucus would call you a friend."]],
  [/Your own instinct is to vote (Yea|Nay)\./, ["Left to yourself, you would vote $1.", "Your gut says $1.", "You lean toward $1.", "On your own beliefs it would be a $1.", "$1 is what you would vote if nobody asked."]],
  [/You are undecided\./, ["You have not made up your mind.", "You could go either way."]],
  [/It is likely to (pass|fail) without you\./, ["The count says it will $1 whatever you do.", "Your vote is not expected to change the result: it should $1.", "It looks set to $1 with or without you.", "Nobody is counting on you; it should $1."]],
  [/It is close: a few members changing their minds would flip it\./, ["The count is tight enough for a few members to turn it.", "It could still go either way.", "A handful of votes will settle it."]],
  [/Your party’s leader here, ([^,]+), (supports|opposes) it\./, (n, w) => { const f = w === "supports"; return [`${n}, who leads your party here, is ${f ? "for" : "against"} it.`, `Your leader, ${n}, wants a ${f ? "Yea" : "Nay"}.`, `The party line from ${n} is ${f ? "Yea" : "Nay"}.`, `${n} is asking your party to vote ${f ? "Yea" : "Nay"}.`]; }],
  [/(The [A-Z][^.]+?) (wants?) it to (pass|fail)\./, (g, v, w) => v === "want" ? [`${g} are pushing for it to ${w}.`, `${g} hope to see it ${w}.`, `${g} have asked members to make it ${w}.`] : [`${g} is pushing for it to ${w}.`, `${g} hopes to see it ${w}.`, `${g} has asked members to make it ${w}.`]],
  [/(The [A-Z][^.]+?) is (for|against) it\./, (g, w) => w === "for" ? [`${g} supports it.`, `${g} is behind it.`, `You have ${g.replace(/^The/, "the")} with you on this.`] : [`${g} opposes it.`, `${g} will fight it.`, `${g} does not want it.`]],
  [/Their view of you: ([a-z ]+)\./, ["", "The two of you are on $1 terms.", ""]],
  [/Your relationship with them: ([a-z ]+)\./, ["Relations with them are $1.", "You and they are on $1 terms."]],
  [/The people who depend on those jobs want you to act\./, ["The workers want something done.", "Families there are waiting to hear from you.", "People in the trade are asking for help."]],
  [/You don’t know each other well\./, ["You have hardly spoken before.", "The two of you are still strangers.", ""]],
  [/Each schedule slot spent collecting brings in about (\d+) valid signatures, so you need about (\d+) slots? in all\./, (a, n) => [`One slot of collecting brings in about ${a}, so plan on ${wdNum(n)}.`, `At about ${a} a slot, ${+n === 1 ? "one slot is" : wdNum(n) + " slots are"} enough.`]],
  [/Once you have started collecting, your volunteers and staff add about (\d+) more each quarter on their own\./, ["Volunteers and staff then add about $1 a quarter.", "After you start, about $1 more come in each quarter from volunteers and staff."]],
  [/You promised nothing and learned what is behind it\./, ["You listened, asked questions and made no promise."]],
  [/To get on the ballot you need ([\d,]+) valid petition signatures and have ([\d,]+)\./, ["The ballot takes $1 valid signatures. You have $2.", "You have $2 of the $1 signatures the ballot requires.", "Signatures: $2 in hand, $1 needed."]],
  [/Filing closes ([A-Z][a-z]+ \d+, \d+)\./, ["The deadline is $1.", "Everything has to be in by $1.", "You have until $1."]],
  [/The next election for your seat is (\d+)\./, ["Your old seat is next on the ballot in $1.", "The seat comes up again in $1."]],
  [/Your volunteers and staff gathered about ([\d,]+) valid signatures for your (.+?) petition this quarter \(([\d,]+) of ([\d,]+)\)\./, (n, o, h, g) => { const done = +h.replace(/,/g, "") >= +g.replace(/,/g, ""); return [done ? `You now have ${h} signatures. The ballot takes ${g}, and the extra ones cover any that are thrown out.` : `That is ${n} more, for ${h} of the ${g} you need.`, `Clipboards were out all quarter: about ${n} new signatures, ${h} of ${g} so far.`, done ? `The count is ${h}, past the ${g} the ballot asks for.` : `The count is ${h} of ${g}, with ${n} of them from this quarter.`]; }],
  [/([A-Z][\w .]+?): ([A-Z][^:]+?) \(([DR])\) will not run again\./, ["$1: $2 ($3) is leaving.", "$1: the seat of $2 ($3) comes open.", "$1: $2 ($3) is not seeking another term."]],
  [/The election is in ([A-Z][a-z]+ \d+), and filing closes in (Q\d \d+)(?:, [^:]+)?: use the time to raise money, get known and win over your party\./, ["You have until $2 to file, for an election in $1. Money, name and party friends all take time.", "Voters decide in $1. The deadline to file falls in $2."]],
  [/Filing for (\d+): (.+?)\. Counting name, money, volunteers and party support, your footing for it is ([a-z ]+)\./, ["For $1, $2. On name, money, volunteers and party support, you look $3.", "To run in $1, $2. Your footing, all told, is $3."]],
  [/You chose “(.+?)[.]?”/, ["Your choice: “$1.”", "You went with “$1.”"]],
  [/Your plan for the year is under way\./, ["You have your plan, and the first weeks are spoken for.", "The year’s work has started.", "That is how you will spend the year."]],
  [/You decided to vote (Yea|Nay)\./, ["Your vote will be $1.", "$1 it is.", "You told the whip to count you as a $1."]],
  [/You left it to your own judgment\./, ["You made no promise either way."]],
  [/Your office took the case\. Expect a report on it next quarter\./, ["A caseworker has the file. You will hear next quarter.", "Your staff is on it and will report next quarter."]],
  [/They have called twice since, and they know most of their street\./, ["They are well known on their street, and they have called twice since.", "They want to help, and they know who on their street votes.", "They left a phone number, and then called before anybody could use it.", "They have already told three neighbors about it.", "They asked what they could do, and meant it."]],
  [/Nobody came, and they have been telling neighbors so\./, ["No one showed up, and the neighbors have heard about it."]],
  [/The claim: that it ([^.]+)\./, ["The challengers say it $1.", "According to the lawsuit, it $1.", "The complaint says it $1."]],
  [/Last time you chose to (.+?)\./, ["A year ago you chose to $1."]],
  [/Your plan this year: (.+?)\./, ["This year you set out to $1.", "The plan you picked: $1."]],
  [/The general election is in (Q\d), (\d+) quarters? after this one\./, ["Voters decide in $1, $2 quarters from now.", "$2 quarters to go until the general election in $1."]],
  [/Money alone would have to be about (\$.+?) more than (.+?) is likely to offer\.(?= |$)/, ["On money alone, $2 would fall about $1 short.", "$2 would have to add about $1 to win on money."]],
  [/Rule finalized: legal authority (\d+%)\./, ["The rule is final. Its legal footing: $1.", "It is now a rule, on $1 legal authority."]],
  [/You left the campaign for now\./, ["You set the campaign aside for the quarter.", "The campaign will wait."]],
  [/You sat down with ([^.]+)\./, ["You had lunch with $1.", "$1 got the hour."]],
  [/You made a public pledge\./, ["Your pledge is on the record.", "You gave your word in public."]],
  [/It did not go well\./, ["You have had better days.", "It went badly."]],
  [/The count is close \((\d+) Yea, (\d+) Nay, (\d+) undecided; (\d+) needed\), so a few votes, yours included, may decide it\./, ["It takes $4. Today $1 would vote Yea and $2 Nay, and $3 have not said, so it is close.", "Nobody knows how this ends: $1 Yea, $2 Nay, $3 undecided, and $4 needed.", "At $1 Yea, $2 Nay and $3 undecided, a handful of members will settle it. It needs $4."]],
  [/They passed the (.+?)\. (.+?)\. If that is the result, it is not enough, and if it is not, nobody has explained why\./, ["They passed the $1. $2. Is that it? Somebody owes us an explanation.", "We were told the $1 would help. $2. I am still waiting to see it.", "$2. That is after the $1. What was it for?"]],
  [/^Case stalled: (.+?) of (.+)$/, ["$1 of $2 is still waiting", "No answer yet for $1 of $2", "The office has hit a wall on $1’s case"]],
  [/^Leadership fight in the (.+)$/, ["A challenger comes for the leader in the $1", "Who leads in the $1?", "The $1 may be about to change leaders"]],
  [/(\d+) members who put the party first are standing by ([^.]+?)\./, ["$2 has $1 party loyalists.", "$1 members who do not like a fight are with $2."]],
  [/(\d+) are waiting to see who is ahead\./, ["Another $1 will go with the winner.", "$1 have not said, and will not until they must."]],
  [/Nobody in that caucus counts you as a friend yet\./, ["You have no friends in that caucus to call.", ""]],
  [/^Your cause: (.+)$/, ["What you have done about $1", "$1: your issue, and your move"]],
  [/You made (.+?) your issue\./, ["People connect your name with $1.", "You asked to be judged on $1."]],
  [/You stayed away\. The meeting on (.+?) went ahead without you\./, ["They held the meeting on $1, and your chair was empty.", "You skipped the meeting on $1."]],
  [/The situation moved to a new stage\./, ["Things have moved on since.", "It has gone further than this letter."]],
  [/This decision is no longer current\./, ["Events have moved past this one.", "Too late: this one is over."]],
  [/Neighbors and environmental groups oppose it; the utility says the region needs the power\./, ["The utility says the region needs the power. Neighbors and environmental groups say not here."]],
  [/Agencies must stop applying it mid-year, and /, ["It stops at once, and ", "Agencies have to drop it at once, and "]],
  [/You have been out of office for about (\d+) years?\./, ["Years since you last held office: about $1."]],
  [/You withdrew from the race for (.+?)\./, ["You are no longer running for $1.", "You ended your run for $1."]],
  [/Voters feel good about the economy, which favors the party in power\./, ["The economy is helping whoever is in power."]],
  [/^A court ruling creates an administrative problem$/, ["The court has spoken. Now somebody has to run the program", "After the ruling: what do the agencies do on Monday?"]],
  [/([A-Z][^.,]+?), who beat you for (the .+?), is no longer in office\./, ["$1, who beat you for $2, is out of office now.", "You will not meet $1 again in the next race: the one who beat you for $2 has left office."]],
  [/You did not qualify for the ballot for (.+?) before the filing period closed\./, ["Filing closed before you had qualified for $1."]],
  [/Rematch for (.+?), filing for (\d+): (.+?); your standing for it is ([a-z ]+)\./, ["If you want a rematch for $1 in $2: $3, and your standing is $4.", "A second try at $1 in $2? Your standing is $4; $3."]],
  [/The (?:count is close|vote is near) /, ["The count is close "]],
  [/The seat leans (Democratic|Republican) by (\d+) points, and turnout in specials is low, so organization counts for more than name recognition\./, ["Few people vote in special elections, so a good organization beats a famous name. This seat leans $1 by $2 points."]],
  [/You are running, but your name is not on the ballot yet\./, ["Your campaign has started, but the ballot does not have your name yet."]],
  [/The budget was never sent\./, ["No budget went out."]],
  [/The fund is empty, so raising money comes first\./, ["With nothing in the fund, money is the first job."]],
  [/A loss ends your time as (.+?) when the new term begins\./, ["If you lose, you stop being $1 when the new term begins."]],
  [/(\d+) is an election year and your seat is on the ballot\./, ["Your seat is up in $1."]],
  [/Campaign work only counts in the quarter you do it\./, ["", "", "Nothing carries over from a quarter you sit out."]],
  [/You get (\d+) schedule slots? a quarter, and the campaign fund holds (\$[\d.,]+[kM]?(?: \w+illion)?)\./, ["The campaign fund has $2. Your time: $1 slots a quarter.", "Your means: $1 slots of time each quarter and $2 in the fund."]],
  [/You left office before you answered; the matter passed to your successor\./, ["Your successor has it now.", "You were out of office before you answered."]],
  [/You no longer hold that office; the matter passed to your successor\./, ["It is up to whoever holds the office now.", "That decision left with the office."]],
  [/You can try again at the next election\./, ["The next election is another chance.", ""]],
  [/Case closed: (.+) of (.+)$/, ["Good news for $1 of $2", "$1 of $2 gets an answer", "Settled: the case of $1, $2"]],
  [/People left knowing where you stand, and your volunteers noticed you came yourself\./, ["Nobody left wondering what you think, and your volunteers saw you there.", "It helped that you came in person. People know your position now."]],
  [/(Democrats|Republicans) usually win t?here by about (\d+) points\./, ["$1 start about $2 points ahead there.", "The district leans to $1 by about $2 points."]],
  [/Either party can win here\./, ["The district could go either way."]],
  [/^(.+?)(?:’s?) position on “(.+)”$/, (g, t) => [`“${t}”: a word from ${g.replace(/^The /, "the ")}`, `${g} on “${t}”`]],
  [/^Special election: (.+)’s seat$/, ["$1’s seat is empty, and voters will fill it", "A special election for the seat of $1"]],
  [/The governor has called a special election for (Q\d \d+)\./, ["Voters will choose in $1, in a special election.", "A special election is set for $1."]],
  [/A neighborhood meeting on (.+?) is planned for next week\./, ["Neighbors are meeting next week to talk about $1.", "Neighbors want to talk about $1, and the meeting is next week."]],
  [/The groups that lobbied for it will remember\./, ["The groups that asked for it have noticed.", ""]],
  [/Your lawyers will argue: (.+?)\./, ["In court your side leans on $1.", "The argument: $1."]],
  [/(\d+) quarters remain before the decision\./, ["The decision is $1 quarters away.", "You have $1 quarters."]],
  [/It is close to what you would write yourself\./, ["You could have written it yourself.", "There is little in it you would change."]],
  [/They remember that you kept your last pledge to them\./, ["You kept your word to them last time, and they know it."]],
  [/A new law could close part of the gap, if it passes before they choose\./, ["Passing a law in time could narrow the gap."]],
  [/Nothing new has been recorded since\./, ["Nothing has changed since.", ""]],
  [/You put this off in (Q\d \d+)\./, ["This has waited since $1.", "It is back: you set it aside in $1."]]
];
const wdKey = (re, a = "") => a + pdHash(re.source).toString(36);
const WDSP = /(?<=[.!?][”’]?) (?=[“‘A-Z0-9])/;
// Edit one text of a letter: the next wording for each kind of sentence in it. `own` remembers what this letter chose, so a letter that is brought up to date keeps its words.
function wdLetter(t, own) {
  const W = G.wd = G.wd || {};
  for (const r of WDL) { if (!r[0].test(t)) continue; const k = wdKey(r[0], "l"); if (own && own[k] === undefined || !own) { W[k] = (W[k] === undefined ? -1 : W[k]) + 1; if (own) own[k] = W[k]; } const s = wdSay(t, [r], own ? own[k] : W[k]); if (s) t = s; }
  return t;
}
// Which of these sentences has the player read before? A sentence with other figures in it is news and stays.
function wdRead(t) {
  const W = G.wd = G.wd || {}, now = [], old = [];
  for (const s of String(t).split(WDSP)) { const k = "r" + pdHash(s.split(" ").map((x, i) => i && /^[“‘(]?[A-Z]/.test(x) ? "N" : x).join(" ").replace(/(N )+N\b/g, "N")).toString(36); if (W[k]) old.push(s); else { W[k] = 1; now.push(s); } }
  return [now.join(" "), old.join(" ")];
}
// The body of a letter, new or brought up to date: known explanations go to it.past, and the rest is worded.
function wdBody(it, body) {
  const own = it.wv = it.wv || {}, past = it.past || "", kept = [], B = String(body).split("\n").map(l => l.split(WDSP).filter(s => {
    if (!WDT.some(r => r.test(s))) return true; if (past.includes(s)) return false; if (own[s.slice(0, 24)]) return true;
    const [n] = wdRead(s); if (n) { own[s.slice(0, 24)] = 1; return true; } kept.push(s); return false; }).join(" ")).filter(Boolean).join("\n");
  if (!B) return body; if (kept.length) it.past = [past, ...kept].filter(Boolean).join(" ");
  return wdLetter(B, own) || B;
}
// Other parts of the game recognize a letter or its outcome by the plain sentence, so that is kept beside the worded one. Ask for it with wdPlain, never by testing it.t or it.res.
function wdKeep(it, k, s) { if (s === it[k]) return; it.pl = it.pl || {}; it.pl[k] = it[k]; it[k] = s; }
const wdPlain = (it, k) => String(it.pl && it.pl[k] !== undefined ? it.pl[k] : it[k] === undefined ? "" : it[k]);
// A new letter, before it goes on the desk (office.js, post).
function wdPost(it) {
  if (typeof it.t === "string") wdKeep(it, "t", wdLetter(it.t));
  if (typeof it.body === "string") it.body = wdBody(it, it.body);
  if (it.why) { const [n, o] = wdRead(it.why); if (o) it.past = [it.past, o].filter(Boolean).join(" "); it.why = n; }
  if (it.wv && !Object.keys(it.wv).length) delete it.wv;
  return it;
}
// What became of the letters that were settled: each outcome is worded once.
function wdSettle() { for (const i of G.inbox || []) if (i.st !== "open" && typeof i.res === "string" && !i.rz) { i.rz = 1; wdKeep(i, "res", wdLetter(i.res)); } }
