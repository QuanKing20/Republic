"use strict";
// What each paper reports from the same event. pressdesk.js decides which stories run and writes the headlines; this file decides which facts each paper prints under them.
//  - When something happens, news() records a few true figures and names beside the report (x.f): the state's joblessness that quarter, the sponsor of a vetoed bill, who leads each party.
//    They are written down then, because an old paper must not change when the figures do. They are optional: a report without them (an older save) is divided between the papers instead (pdCut).
//  - Every figure and name printed comes from the report or from x.f (tests/press-facts.test.js). Quotations are opinions of the party leader named, recorded with the story. They state no facts.
//  - Nothing here uses rnd() or changes the game.
const PFN = p => p === "D" ? "Democrats" : p === "R" ? "Republicans" : "independents";
const pfM = m => typeof usdM === "function" ? usdM(m) : "$" + Math.round(m) + " million";
function pfState(id) { const s = G.S[id], a = s.hist && s.hist.length > 4 ? s.hist[s.hist.length - 5] : null, o = { u: f1(s.u), pov: f1(s.pov) }; if (a) o.u1 = f1(a[0]); o.res = s.res > 0 ? pfM(s.res * s.pop) : ""; if (!/[1-9]/.test(o.res)) o.res = ""; return o; }
// the leader of a party in a chamber, never the player: nobody puts words in the player's mouth
function pfLead(ch, p) { const L = G.ld && G.ld[ch], m = L && who(L.maj === p ? L.lead : L.min); return !m || m.P || m === G.me || m.p !== p ? null : [m.nm, `${p === "D" ? "Democratic" : "Republican"} leader in the ${CHN[ch]}`]; }
const pfTalk = f => { const a = pfLead("USH", "D"), b = pfLead("USH", "R"); if (a) f.qD = a; if (b) f.qR = b; return f; };
const pfTalkS = f => { const a = pfLead("SH", "D"), b = pfLead("SH", "R"); if (a) f.qD = a; if (b) f.qR = b; return f; };
const pfNat = f => { const n = G.n, F = G.F; f.nu = f1(n.u); f.mr = f1(n.mr); f.r = f1(n.r); if (F) { f.dpt = String(Math.round(F.dpt)); f.def = f1(F.def); } return f; };
const pfHome = () => Object.assign({ P: sn(G.home) }, pfState(G.home));
const pfSt = P => { P = P === PDWA ? "Washington" : P; return Object.keys(STN).find(k => STN[k] === P && G.S[k]); };
// who holds the two chambers: "D", "R" or "" when they are divided
const pfHold = (a, b) => { const x = (G.ld[a] || {}).maj, y = (G.ld[b] || {}).maj; return x && y ? [x, y] : null; };

// ---- What is written down, by kind of story. (e: what the desk read in the report, x: the report)
const PFR = {
  rec: () => { const f = pfTalk(pfNat(pfHome())), up = Object.values(G.S).filter(s => s.hist.length > 4).map(s => [s.id, s.u - s.hist[s.hist.length - 5][0]]).sort((a, b) => b[1] - a[1])[0], z = G.S[G.home].ec.ind.filter(i => i.k !== "gov").slice().sort((a, b) => a.d - b.d)[0]; if (up && up[1] >= .3) f.top = [sn(up[0]), f1(up[1])]; if (z && z.d < .97) f.ind = [IND.find(r => r[0] === z.k)[1].toLowerCase(), String(Math.round((1 - z.d) * 100))]; return f; },
  recov: () => { const n = G.n, f = pfNat(pfHome()), L = n.hist.filter(r => r[0] >= (n.recq || 0)); f.pk = f1(Math.max(n.u, ...L.map(r => r[4]))); f.n = String(n.q - (n.recq || 0)); if (n.gg > .05) f.gg = f1(n.gg); return f; },
  shut: () => { const f = pfTalk(pfNat({})); if (G.prs && !G.prs.P) f.pr = G.prs.nm; return f; },
  pres: () => { const f = pfNat(pfHome()), d = G.P && G.P.res && G.P.res[G.home], h = pfHold("USH", "USS"); if (d != null) { f.hw = d >= 50 ? "D" : "R"; f.hs = f1(Math.max(d, 100 - d)); } if (h) f.cg = h.join(""); return f; },
  govw: () => { const f = pfHome(), h = pfHold("SH", "SS"); if (h) f.cg = h.join(""); return f; },
  me: () => { const f = pfHome(); if (G.me.dst && G.me.dst.nm) f.dst = G.me.dst.nm; return f; },
  storm: (e, x) => { const id = pfSt(e.P); if (!id) return null; const f = pfState(id), g = id === G.home ? G.gov : G.sx && G.sx.gv && who(G.sx.gv[id]); if (g && !g.P && g !== G.me && g.nm) f.g = [g.nm, g.p]; return f; },
  deal: () => pfTalk(pfNat({})),
  stcut: () => { const s = G.S[G.home], f = pfTalkS(pfHome()); f.rv = pfM(s.rv * s.pop); f.tot = pfM(s.tot * s.pop); if (s.tot <= s.rv) delete f.tot; return f; },
  gresign: (e, x) => { const m = x.pid ? who(x.pid) : null, id = pfSt(e.P), f = id ? pfState(id) : {}; if (m && m.nm === e.nm && /[DR]/.test(m.p)) f.p = m.p; return f; },
  close: (e, x) => { const id = pfSt(e.P); return id ? pfState(id) : null; },
  // the year at home: pay against prices for the Herald, the state's take, its tax rates and who hired for the Dispatch. The rates are the ones the Laws page shows.
  year: () => {
    const s = G.S[G.home], H = s.hist, a = H[H.length - 5] || H[0], ec = s.ec, L = ec.he || [], now = L.length && ec.ind.every((z, i) => z.e === L[L.length - 1][i]), old = L[L.length - (now ? 5 : 4)], f = { yr: 1, w: "$" + (Math.round(s.w * 10) * 100).toLocaleString("en-US"), pay: f1((s.w / a[1] - 1) * 100), inf: f1(G.n.inf), rv: pfM(s.rv * s.pop), rv0: pfM(a[6] * a[2]), inc: f1(s.tx.inc), sal: f1(s.tx.sal), corp: f1(s.tx.corp) };
    if (old) { const J = ec.ind.map((z, i) => [IND[i][1].toLowerCase().replace(" & ", " and "), (z.e / old[i] - 1) * 100, z.k]).filter(z => z[2] !== "gov").sort((p, q) => q[1] - p[1]), t = J[0], b = J[J.length - 1]; if (t[1] >= .1) f.up = [t[0], f1(t[1])]; if (b[1] <= -.1) f.dn = [b[0], f1(-b[1])]; }
    return f; }
};
// each paper's part of the yearly review
const pfYear = (e, f) => {
  const pay = +f.pay, inf = +f.inf, d = pay - inf, rate = (n, v) => +v ? `${n} is ${v}%` : "", T = [rate("The top income tax rate", f.inc), rate("the state sales tax", f.sal), rate("the top corporate income tax rate", f.corp)].filter(Boolean), none = [!+f.inc && "personal income tax", !+f.sal && "sales tax", !+f.corp && "corporate income tax"].filter(Boolean);
  return {
    her: `Average pay ${pay > 0 ? `rose ${f.pay}% to` : pay < 0 ? `fell ${f1(-pay)}% to` : "stayed at"} ${f.w}. ${inf > 0 ? `Prices are rising ${f.inf}% a year` : inf < 0 ? `Prices are falling ${f1(-inf)}% a year` : "Prices are steady"}, so a paycheck buys ${d >= .3 ? "more than it did" : d <= -.3 ? "less than it did" : "about what it did"}. ${+e.p1 === +e.p0 ? `The share of people in poverty has not moved from ${e.p1}%` : `Poverty is ${+e.p1 > +e.p0 ? "up" : "down"} to ${e.p1}% of people, from ${e.p0}%`}.${+e.u1 > +e.u0 ? ` More people are looking for work: ${e.u1}% of the workforce, against ${e.u0}% before.` : ""} A typical home takes ${e.h1} years of pay to buy${e.h1 === e.h0 ? "" : `, ${+e.h1 > +e.h0 ? "up" : "down"} from ${e.h0}`}.`,
    dis: `The state ${f.rv === f.rv0 ? `is taking in ${f.rv} a year, the same as before` : `is taking in ${f.rv} a year, ${pfUpRv(f) ? "up" : "down"} from ${f.rv0}`}. ${T.length ? pdUp(pfNames(T)) + "." : ""}${none.length ? ` There is no state ${none.length > 1 ? pfNames(none).replace(/ and /, " or ") : none[0]}.` : ""}${f.up ? ` Among employers, ${f.up[0]} grew fastest, with ${f.up[1]}% more jobs.` : ""}${f.dn ? ` Jobs in ${f.dn[0]} fell ${f.dn[1]}%.` : ""}`.replace(/ {2,}/g, " ") }; };
const pfUsd = t => (parseFloat(t.replace(/[$,]/g, "")) || 0) * (/trillion/.test(t) ? 1e6 : /billion/.test(t) ? 1e3 : 1), pfUpRv = f => pfUsd(f.rv) > pfUsd(f.rv0);
function pdFacts(x, given) {
  const c = pdRead(x), g = c.R && PFR[c.R.t], f = Object.assign({}, g && G.S && G.me ? g(c.e, x) : null, given || null);
  if (Object.keys(f).length) x.f = f;
}

// ---- How each paper uses it. Returns { her, dis } (and led where the record is not enough); anything left out is printed as recorded.
const PFQ = {
  rec: { D: ["Nobody who lost a job caused this. Help should reach them first.", "People cannot wait out a recession on an empty bank account."], R: ["Employers need certainty and lower costs, not another program.", "The way out of this is to let businesses hire again."] },
  shut: { D: ["Federal workers should not have to pay for this fight with their rent.", "The people who lose most from this were never in the room."], R: ["Reopening the government and writing another blank check are two different things.", "Washington should learn to live on a budget, as families do."] },
  deal: { D: ["Every line in this deal is a service that somebody uses.", "Sharing the load is fair only if those with the most carry the most."], R: ["A deal is worth having only if the spending stays down afterward.", "The debt did not grow because Americans were taxed too little."] },
  stcut: { D: ["A formula cannot tell a classroom from a ribbon cutting.", "The families who use these programs did not write this budget."], R: ["The state promised more than it collects. This is what that looks like.", "A budget that has to be cut in the middle of the year was never balanced."] }
};
function pfSay(t, f, o, k) { const p = o === "her" ? "D" : "R", q = f["q" + p], L = PFQ[t]; return q && L && k(L[p]) ? ` ${q[0]}, the ${q[1]}, said: “${k(L[p])}”` : ""; }
// a president who wins the electoral votes and loses the popular vote: the winner's share comes first, then the rival who had more votes
const pfSplit = b => { const m = b.match(/^(.+?) (?:\((\w+)\) )?won .+? race with (\d+) electoral votes, despite finishing second in the popular vote: ([\d.]+)% to ([\d.]+)% for (.+?)(?: \((D|R|independent)\))?\./); return m && { w: m[1], wp: m[2], ev: m[3], ws: m[4], os: m[5], o: m[6], op: m[7], m: f1(m[5] - m[4]), split: 1 }; };
// ranked choice: the winner may not be the candidate who led the first count
// The story raceStory() writes for a ranked-choice count today, first; the wording of careers saved before 2026-12-29 after it.
const pfRanked = b => { const n = b.match(/^(.+?) (?:\((\w+)\) )?won .+? race in the ranked-choice count with ([\d.]+)% of the vote, ahead of (.+?) (?:\((\w+)\) )?at ([\d.]+)%\. Nobody passed half on \w+ \d+: the first choices were (.+?%)\./); if (n) return { last: (b.match(/%\. ([^.%]+?) finished last, so those ballots moved/) || [])[1], w: n[1], wp: n[2], ws: n[3], o: n[4], op: n[5], os: n[6], split: 1, t: `${n[1]} won the ranked-choice count, ${n[3]}% to ${n[6]}% for ${n[4]}${n[3] === n[6] ? ", by less than a tenth of a point" : ""}. The first choices were ${n[7]}, so nobody had half until the last-place ballots were transferred.` };
  const m = b.match(/^(.+?) (?:\((\w+)\) )?won .+? race on ranked-choice transfers\. (.+?) (?:\((\w+)\) )?led the first count with ([\d.]+)%/); return m && { w: m[1], wp: m[2], o: m[3], op: m[4], os: m[5], split: 1, t: `${m[3]} led the first count with ${m[5]}%, but ${m[1]} won once the last-place candidate’s ballots were transferred.` }; };
const pfSplitT = r => r.t || `${r.w} won with ${r.ev} electoral votes, but ${r.o} had more of the popular vote${r.os === r.ws ? `, by less than a tenth of a point` : `, ${r.os}% to ${r.ws}%`}.`;
const pfRace = b => { const s = pfSplit(b) || pfRanked(b); if (s) return s; const w = b.match(/^(.+?) (?:\((\w+)\) )?won .+? with ([\d.]+)% of the vote/), o = b.match(/ahead of (.+?) (?:\((D|R|independent)\) )?at ([\d.]+)%/); return w && o ? { w: w[1], ws: w[3], o: o[1], os: o[3], m: f1(+w[3] - +o[3]) } : null; };
const pfCong = (cg, a, b) => cg[0] === cg[1] ? `${PFN(cg[0])} control both chambers` : `${PFN(cg[0])} control ${a} and ${PFN(cg[1])} control ${b}`;
const PFT = {
  year: (e, y, f) => f.yr ? pfYear(e, f) : null,
  rec: (e, y, f, k) => ({
    her: `In ${f.P}, unemployment is ${f.u}%${f.u1 ? `, against ${f.u1}% a year ago` : ""}, and ${f.pov}% of people live in poverty.${f.top ? ` The sharpest rise in joblessness over the year is in ${f.top[0]}, up ${f.top[1]} points.` : ""}${pfSay("rec", f, "her", k)}`,
    dis: `${f.ind ? `Demand for ${f.ind[0]} in ${f.P} is ${f.ind[1]}% below normal, the weakest of any industry there. ` : ""}A mortgage costs ${f.mr}%.${f.dpt ? ` Washington goes into the downturn owing ${f.dpt}% of GDP.` : ""}${pfSay("rec", f, "dis", k)}` }),
  recov: (e, y, f) => ({
    led: `${y.b} The recession lasted ${f.n} quarters.`,
    her: `National unemployment ${f.pk !== f.nu ? `reached ${f.pk}% in the recession and is now ${f.nu}%` : `stands at ${f.nu}%`}. In ${f.P} it is ${f.u}%, and ${f.pov}% of people live in poverty. The figures say growth. Not every household will feel it yet.`,
    dis: `${f.gg ? `The economy is ${f.gg}% larger than a year ago. ` : ""}Credit has eased and firms are hiring again. A mortgage now costs ${f.mr}%, and the Fed’s rate is ${f.r}%.` }),
  shut: (e, y, f, k) => ({
    her: `Federal workers are sent home without pay and contractors are told to stop until a deal passes.${pfSay("shut", f, "her", k)}`,
    dis: `${f.pr ? `President ${f.pr} and Congress` : "The President and Congress"} could not agree on what to spend.${f.dpt ? ` The government already owes ${f.dpt}% of GDP and runs a deficit of ${f.def}%.` : ""}${pfSay("shut", f, "dis", k)}` }),
  pres: (e, y, f) => { const r = pfRace(y.b); return {
    her: `${f.hs ? `${f.P} ${f.hw === e.p ? "went with the winner" : "voted the other way"}: ${PFN(f.hw)} took ${f.hs}% of the vote shared by the two parties there. ` : ""}${e.inc === 1 ? `${pdLast(e.nm)} already holds the office and begins another term` : e.inc === 0 ? "The winner takes over" : "The winner starts the term"} with national unemployment at ${f.nu}% and ${f.pov}% of people in ${f.P} living in poverty.`,
    dis: `${r && r.split ? pfSplitT(r) + " " : r ? `The margin over ${r.o} was ${r.m} points. ` : ""}${f.dpt ? `${e.inc === 1 ? `On ${pdOwn(pdLast(e.nm))} watch so far, Washington has` : "The next president inherits"} a federal debt of ${f.dpt}% of GDP and a deficit of ${f.def}%. ` : ""}${f.cg ? `In Congress, ${pfCong(f.cg, "the House", "the Senate")}.` : ""}`.trim() }; },
  govw: (e, y, f) => { const r = pfRace(y.b), S = pdThird(y.b).match(/([^.]+ did the most for the winner\.)/); return {
    her: `${e.inc === 1 ? `${e.nm} stays in charge of` : e.inc === 0 ? `${e.nm} takes over` : `${e.nm} will govern`} a state where unemployment is ${f.u}% and ${f.pov}% of people live in poverty.${f.cg ? ` In the legislature, ${pfCong(f.cg, "the House", "the Senate")}.` : ""}`,
    dis: `${r && r.split ? pfSplitT(r) : r ? `The margin over ${r.o} was ${r.m} points.` : ""}${S ? " " + S[1].trim() : ""}${f.res ? ` The state has ${f.res} in reserve.` : " The state’s reserve is empty."}`.trim() }; },
  me: (e, y, f) => { const b = pdThird(y.b), r = pfRace(b), S = b.match(/%\. (.+)$/), W = pdWhy(y.b); if (!r) return null; const nm = G.me.nm, l = pdLast(nm); return {
    her: `${e.won ? `${nm} won the ${e.r} race against ${r.o}. ` : `The winner is ${r.w}. `}${r.last ? `Voters in ${f.P} rank the candidates, and the next choices of those who had put ${r.last} first settled it.${W.h} ` : S ? [S[1].replace(/(?:^| )[A-Z][^.]*? (?:carried the campaign|cost .+? the race)[^.]*\./, "").trim(), W.h.trim(), ""].filter((s, i) => s || i === 2).join(" ") : ""}Unemployment in ${f.P} is ${f.u}%, and ${f.pov}% of people live in poverty.${/legislative/.test(e.r) && f.dst ? ` ${e.won ? `${l} will speak for` : `${pdLast(r.w)} will speak for`} ${f.dst}.` : ""}`,
    dis: `${r.split ? pfSplitT(r) : `${r.w} beat ${r.o} by ${r.m} points, ${r.ws}% to ${r.os}%.`}${f.res && /legislative|governor/.test(e.r) ? ` The state has ${f.res} in reserve, and the winner will help decide what becomes of it.` : ""}` }; },
  storm: (e, y, f) => { const d = (y.b.match(/about ([\d.]+) points/) || [])[1]; return d ? {
    led: `${y.b}${f.g ? ` The governor of ${e.P} is ${f.g[0]}, a ${pdParty(f.g[1])}.` : ""}`,
    her: `Unemployment in ${e.P} was already ${f.u}%, and ${f.pov}% of people there live in poverty. Those with the least to rebuild with will need the most help.`,
    dis: `Closed businesses will add about ${d} points to joblessness until they reopen. ${f.res ? `${e.P} has ${f.res} in reserve to put toward repairs.` : `${e.P} has nothing in reserve to put toward repairs.`}` } : null; },
  veto: (e, y, f) => ({
    her: `${f.prov ? `The bill would ${pdWill(f.prov)}. ` : ""}${f.sp ? `Its sponsor is ${f.sp[0]}, a ${pdParty(f.sp[1])}.` : ""}${f.prov ? "" : " " + y.b}`.trim(),
    dis: `${f.x ? `${f.x[0]}, a ${pdParty(f.x[1])}, sent it back. ` : ""}${f.v ? `The ${f.v[0]} voted ${f.v[1]}–${f.v[2]} to override, and that was not enough.` : ""}`.trim() || undefined }),
  deal: (e, y, f, k) => f.nd ? {
    her: `Domestic programs lose ${f.nd}% of their money and defense loses ${f.df}%.${pfSay("deal", f, "her", k)}`,
    dis: `${f.inc ? `Federal income tax rises by ${f.inc} points. ` : ""}The government owes ${f.dpt}% of GDP and runs a deficit of ${f.def}%.${pfSay("deal", f, "dis", k)}` } : null,
  stcut: (e, y, f, k) => { const p = (y.b.match(/cut programs ([\d.]+%)/) || [])[1]; return p ? {
    her: `Schools, clinics, public works, family support and housing are all on the list: each loses ${p}. In ${e.P}, ${f.pov}% of people live in poverty.${pfSay("stcut", f, "her", k)}`,
    dis: `${e.P} collects ${f.rv} a year${f.tot ? ` and was set to spend ${f.tot}` : ""}. The reserve that covered the gap is gone.${pfSay("stcut", f, "dis", k)}` } : null; },
  gresign: (e, y, f) => ({
    her: `The lieutenant governor takes over${f.pov ? ` a state where ${f.pov}% of people live in poverty and unemployment is ${f.u}%` : ""}.`,
    dis: `Prosecutors in ${e.P} reached a deal${f.p ? ` with ${pdLast(e.nm)}, a ${pdParty(f.p)}` : ""}.${f.res ? ` The successor inherits ${f.res} in reserve.` : ""}` }),
  close: (e, y, f) => { const S = y.b.split(/(?<=\.) (?=[A-Z])/), m = S.find(s => /margins in/.test(s)), n = (y.b.match(/([\d,]+) (?:workers|jobs)/) || [])[1]; return m && n ? {
    her: `${n} people are losing their jobs in ${e.P}, where unemployment is ${f.u}%${f.u1 ? `, against ${f.u1}% a year ago` : ""}.${e.to ? ` The work goes to ${e.to}.` : ""}`,
    dis: `${m}${(y.b.match(/The company cited (.+?) and a better offer/) || [])[1] ? ` The company cited ${y.b.match(/The company cited (.+?) and a better offer/)[1]}.` : ""}` } : null; }
};
// kinds whose recorded report holds enough for three papers: no extra facts needed, so older saves get these as well
const PFB = {
  cham: (e, y) => { const b = pdThird(y.b), i = b.match(/(\d+) incumbents? lost/), r = b.match(/(\d+) retired/), l = b.match(/leader ([^)]+)\)/), m = b.match(/Statewide mood .+?favored the (\w+)\./), gap = Math.abs(e.d - e.r), maj = e.d > e.r ? "D" : "R"; if (!i || !r || !gap) return null; return {
    her: `${l ? `${l[1]} will decide which bills in the ${e.ch} get a vote.` : m ? `The mood of the state favored the ${m[1]}.` : ""} ${pdAdj(maj)} members hold ${Math.max(e.d, e.r)} of the ${e.d + e.r} seats.`.trim(),
    dis: `${+i[1] ? `${i[1]} member${+i[1] === 1 ? "" : "s"} asked for another term and did not get one.` : "No sitting member was voted out."}${+r[1] ? ` Another ${r[1]} did not run.` : ""} The ${pdAdj(maj)} majority is ${gap} seat${gap === 1 ? "" : "s"}.` }; },
  flip: (e, y) => { const l = (y.b.match(/Republicans\. (.+?) is the new leader/) || [])[1], tie = e.d === e.r ? ` The seats are evenly split, so control goes to the party of the ${/^U\.S\./.test(e.ch) ? "President" : "governor"}.` : ""; return {
    led: y.b + tie, her: `${l ? `${l} is the new leader. ` : ""}Every committee gets a new chair, and the new chairs decide which bills are heard.`,
    dis: `${PFN(e.p === "D" ? "R" : "D")} lost control. ${e.d === e.r ? `Each party has ${e.d} seats.${tie}` : `The count is now ${Math.max(e.d, e.r)} to ${Math.min(e.d, e.r)}.`}` }; },
  casting: (e, y) => { const m = y.b.match(/(passed|failed) (\d+)–(\d+) in the ([^;]+);/); return m ? { her: `The ${e.T} ${m[1]} in the ${m[4]} by a single vote. Had ${pdLast(G.me.nm)} voted the other way, it would have ${m[1] === "passed" ? "failed" : "passed"}.`, dis: `The count was ${m[2]}–${m[3]}. The bill ${m[1]}.` } : null; },
  censusx: (e, y) => { const [a, b] = y.b.split("; "), z = b && b.split(/(?<=\.) /); if (!(z && z.length > 1)) return null;
    // the home state is news at home, whichever half of the count a paper prints
    const H = sn(G.home), at = L => (pfSeats(L).find(v => v[0] === H) || [])[1], up = at(a), dn = at(z[0]), say = n => `${pfNum(n)} House seat${n === 1 ? "" : "s"}`, A = pfSeats(a), B = pfSeats(z[0]), yr = (z.slice(1).join(" ").match(/from the (\d+) elections/) || [])[1]; if (!A.length || !B.length) return null;
    // the drawing lists every state; each paper's text is about one side of the count
    const most = (L, v) => { const n = Math.max(...L.map(s => s[1])), T = L.filter(s => s[1] === n).map(s => s[0]); return `${pfNames(T)} ${T.length === 1 ? v : v.slice(0, -1)} ${say(n)}${T.length === 1 ? ", the most of any state" : " each"}. ${pdUp(pfNum(L.length))} state${L.length === 1 ? "" : "s"} ${L.length === 1 ? v : v.slice(0, -1)} at least one.`; };
    return { her: `${up ? `${H} gains ${say(up)}. ` : ""}${dn ? `${H} loses ${say(dn)}. ` : ""}${most(B, "loses")}${yr ? ` The change applies from the ${yr} elections.` : ""}`, dis: `${dn ? `${H} loses ${say(dn)}. ` : ""}${up ? `${H} gains ${say(up)}. ` : ""}${most(A, "gains")}${yr ? ` The new lines count from the ${yr} elections.` : ""}` }; },
  jobless: (e, y) => e.b ? { her: `A year ago ${e.a}% of the workforce was unemployed. Now it is ${e.b}%.`, dis: e.w || undefined } : null,
  rateh: (e, y) => { const m = y.b.match(/approved (\d+%) of the (.+?) requested; bills rise about ([\d.]+%)/); return m ? { her: `Households will pay about ${m[3]} more for the same electricity.`, dis: `The company asked for ${m[2]}. The commission gave it ${m[1]} of that.` } : null; },
  jret: (e, y) => { const m = y.b.match(/\((.+?)\) leaves the (.+?) at (\d+)\. (.+?) \((\w)\) will name/); return m ? { her: `${m[4]}, a ${pdParty(m[5])}, will choose the next justice.`, dis: `${e.nm} leaves at ${m[3]}. The justice was ${m[1]}.` } : null; },
  jnew: (e, y) => { const v = (y.b.match(/confirmed (\d+–\d+)/) || [])[1]; return e.ph ? { her: `Court watchers place ${pdLast(e.nm)} as ${pdAn(e.ph)} ${e.ph}.`, dis: v ? `The Senate vote was ${v}.` : "There was no confirmation vote." } : null; },
  // somebody who makes the news by attacking the player (dealings.js): one sentence, so each paper gets its own
  spat: (e, y) => { const m = y.b.match(/^(.+?) has found that attacking (?:you|.+?) gets them on the evening news/), nm = G.me.nm; return m ? { her: `${m[1]} was on the evening news again this week, criticizing ${nm}.`, dis: `Attacking ${nm} gets ${m[1]} on television, so the attacks keep coming.` } : null; }
};
const pdAn = w => /^[aeiou]/i.test(w) ? "an" : "a";

// ---- A report nobody wrote three ways: the Herald and the Dispatch each print the part they care about. The Ledger always has the whole of it.
const PFH = /famil|worker|\bjobs?\b|people|patient|school|teach|hospital|clinic|wait|customer|\bhomes?\b|rent|poverty|help|tenant|student|resident|neighbor|lose|voters/i, PFD = /\$|\d%|\d–\d|tax|budget|spend|reserve|margin|vote|approv|package|business|compan|firm|court|law|sponsor|factor|demand|deal/i;
function pfUnits(b) {
  const S = b.match(/[^.!?]+(?:[.!?](?=\d|[a-z])[^.!?]*)*[.!?]+[”’)]*(?:\s+|$)|[^.!?]+$/g) || [b], U = [];
  for (const s0 of S) { const s = s0.trim(), p = U[U.length - 1]; if (!s) continue;
    const open = p && (p.match(/“/g) || []).length > (p.match(/”/g) || []).length, abb = p && /\b(?:Gov|Sen|Rep|U\.S|St|Jr|v|vs|No|[A-Z])\.$/.test(p), dep = /^(?:It|They|He|She|This|That|These|Those|Its|Their|His|Her|But|And|So|Both|Neither|Either|Nothing|There|Then|Another|One|Others?|“|The (?:two|move|other|former|same|rest|winner|losing|package))\b/.test(s);
    if (p && (open || abb || dep)) U[U.length - 1] = p + " " + s; else U.push(s); }
  return U;
}
function pdCut(b, o) {
  let U = pfUnits(b); if (U.length === 1 && !/[“”(]/.test(b)) { const z = b.replace(/\.$/, "").split("; "); if (z.length === 2 && z.every(s => s.length > 24) && !/^(?:it|they|he|she|this|that|so|but|and|with|which|one)\b/.test(z[1])) U = z.map(s => pdUp(s) + "."); }
  if (U.length < 2) return b;
  const sc = U.map(s => ((s.match(new RegExp(PFH, "gi")) || []).length + .2) - ((s.match(new RegExp(PFD, "gi")) || []).length)), I = U.map((_, i) => i).sort((a, c) => sc[c] - sc[a] || a - c), n = Math.ceil(U.length / 2), her = I.slice(0, n), mine = o === "her" ? her : I.slice(U.length - n);
  return mine.sort((a, c) => a - c).map(i => U[i]).join(" ");
}
// the text a paper prints under its headline. `whole` is what it would print with the page to itself.
function pdText(c, o, whole, shared) {
  const t = c.R && c.R.t, f = c.x.raw && c.x.raw.f, k = wdPick(c, o).once, T = f && PFT[t] ? PFT[t](c.e, c.x, f, k) : null, B = T || (PFB[t] ? PFB[t](c.e, c.x) : null), s = B && B[o];
  if (s && s.length > 20) return pdThird(s);
  return shared && o !== "led" && !c.w[o].own ? (c.w[o].op ? c.w[o].op + " " : "") + pdCut(c.w[o].rec, o) : whole;
}

// ---- Orders are named like instructions ("Raise the wage floor"). In a sentence they need to be called what they are.
let PFOR = null;
function pfOrder(R, e, y) {
  if (!/^(?:suit|ruling|limbo)$/.test(R.t) || !e.T) return;
  if (!PFOR) { PFOR = new Set(); if (typeof ORD !== "undefined") for (const k in ORD) for (const a of [undefined, ...Object.keys(CATS)]) try { PFOR.add(ORD[k].nm(a)); } catch (err) { /* this kind of order needs an area */ } }
  if (!PFOR.has(e.T)) return; const T = e.T, N = "the order to " + pdLow(T);
  e.T = N; for (const k of ["h", "b"]) y[k] = pdUp(y[k].split(T).join(N).replace(/([.!?] )the order/g, "$1The order"));
}

// ---- Round-ups: many reports of one kind in one quarter are one story, told once with everybody in it.
const PFNUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"], pfNum = n => PFNUM[n] || String(n);
const pfNames = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1];
const pfSome = (L, n) => L.length > n ? L.slice(0, n).join(", ") + ` and ${pfNum(L.length - n)} other${L.length - n === 1 ? "" : "s"}` : pfNames(L);
const PFMANY = {
  rejn: { min: 2, key: c => c.e.court || !c.e.ch ? null : c.e.ch.replace(/^U\.S\. /, ""), h: (n, c) => `${c.e.ch} turns down ${pfNum(n)} nominees` }, retire: { min: 3, h: n => `${pdUp(pfNum(n))} lawmakers retire` },
  lost: { min: 3, h: n => `${pdUp(pfNum(n))} sitting lawmakers lose their seats` }, conf: { min: 3, h: n => `${pdUp(pfNum(n))} department heads are confirmed` }, oust: { min: 3, h: n => `${pdUp(pfNum(n))} governors are voted out` } };
function pfGroup(N) {
  const G1 = new Map(); for (const x of N) { const c = pdRead(x), M = c.R && PFMANY[c.R.t]; if (!M || c.me || c.R.t === "oust" && c.home) continue; const kk = M.key ? M.key(c) : ""; if (kk === null) continue; const k = c.R.t + "|" + kk; if (!G1.has(k)) G1.set(k, []); G1.get(k).push(x); }
  let out = N; for (const [k, L] of G1) { const c = pdRead(L[0]), M = PFMANY[c.R.t]; if (L.length < M.min) continue;
    const r = { q: L[0].q, h: M.h(L.length, c), b: L.map(x => { const y = pdRead(x).x; return c.R.t === "conf" ? y.b : c.R.t === "retire" || c.R.t === "lost" ? y.b : y.h + "."; }).join(" "), grp: L };
    out = out.map(x => x === L[0] ? r : x).filter(x => !L.includes(x)); }
  return out;
}
// round-ups are read before every other rule: their text quotes the reports inside them
const pfMany = (t, re, i, w, look, f) => PDR.unshift({ t, on: "h", re, i, w, look, tell: (e, x) => f(e, x), read: (m, x) => x.raw && x.raw.grp ? { L: x.raw.grp.map(z => { const c = pdRead(z); return Object.assign({}, c.e, { y: c.x }); }), n: x.raw.grp.length } : null });
pfMany("mrejn", /^.+ turns down \w+ nominees$/, 5, [3, 2, 2.2], { ic: "people", sc: "legislative-chamber" }, e => { const ch = e.L[0].ch, g = /The president must/.test(e.L[0].y.b) || ch === "Senate" ? "president" : "governor", b = [...new Set(e.L.map(z => (z.y.b.match(/with (.+? \(\w\)) leading the opposition/) || [])[1]))], n = pfNum(e.n);
  return { led: [`${ch} rejects ${n} nominees`, `${e.L.every(z => /^another/.test(z.nm)) ? `Earlier choices were refused as well. The posts: ${pfNames(e.L.map(z => z.j))}` : `Refused: ${pfNames(e.L.map(z => /^another/.test(z.nm) ? `another choice for ${z.j}` : `${z.nm} (${z.j})`))}`}. Acting heads run the departments until the ${g} names other people.`],
    her: [`${pdUp(n)} departments are left without a confirmed head`, `The jobs still open are ${pfNames(e.L.map(z => z.j))}. People who depend on those departments will deal with an acting head for now.`],
    dis: [`${ch} tells the ${g} no, ${n} times`, `${b.length === 1 && b[0] ? `${b[0]} led the opposition each time. ` : ""}The ${g} will have to come back with names that can win a majority.`] }; });
pfMany("mretire", /^\w+ lawmakers retire$/, 3.4, [2.4, 1.6, 1.8], { ic: "people", sc: "people-hall" }, e => { const yr = z => +z.y.b.match(/, (\d+) years/)[1], S = e.L.slice().sort((a, b) => yr(b) - yr(a)), f = e.L.filter(z => z.p !== z.q).length, n = pfNum(e.n);
  return { led: [`${pdUp(n)} lawmakers step down`, `The longest in office is ${S[0].a}, after ${yr(S[0])} years in the ${S[0].ch}. Also leaving: ${pfSome(S.slice(1).map(z => z.a), 5)}.`],
    her: [`New faces for ${n} open seats`, `Taking over: ${pfSome(e.L.map(z => `${z.b} (${z.ch})`), 5)}.`],
    dis: [f ? `${pdUp(pfNum(f))} of ${n} retiring lawmakers’ seats change${f === 1 ? "s" : ""} party` : `${pdUp(n)} politicians go home`, `Together the departing members spent ${e.L.reduce((a, z) => a + yr(z), 0)} years in office. ${f ? `${pdUp(pfNum(f))} of the ${n} seats went to the other party.` : "Every seat stayed with the party that held it."}`] }; });
pfMany("mlost", /^\w+ sitting lawmakers lose their seats$/, 4, [2.6, 2, 2.2], { ic: "ballot", sc: "campaign-hq" }, e => { const R = e.L.map(z => { const m = z.y.b.match(/^(.+?) \((\w)\) defeats (.+?) \((\w)\), an? (\d+)-year member/) || []; return { w: m[1] || "", a: z.a, p: m[4], y: +m[5] || 0, ch: z.ch }; }), d = R.filter(z => z.p === "D").length, r = R.filter(z => z.p === "R").length, S = R.slice().sort((a, b) => b.y - a.y), n = pfNum(e.n), cnt = (k, one) => `${pfNum(k)} ${one}${k === 1 ? "" : "s"}`;
  return { led: [`${pdUp(n)} incumbents lose their seats`, `Voters turned out ${pfNames([d && cnt(d, "Democrat"), r && cnt(r, "Republican")].filter(Boolean))}. ${S[0].a} had served longest: ${S[0].y} years in the ${S[0].ch}.`],
    her: [`Voters pick ${n} challengers over sitting members`, `The winners include ${pfSome(R.map(z => `${z.w} (${z.ch})`), 4)}.`],
    dis: [`Voters fire ${n} incumbents`, `Out of a job: ${pfSome(S.map(z => `${z.a} (${z.p})`), 5)}.`] }; });
pfMany("mconf", /^\w+ department heads are confirmed$/, 3.4, [2.6, 1.4, 1.4], { ic: "people", sc: "people-hall" }, e => { const V = e.L.map(z => { const m = z.y.b.match(/\), (.+?), was confirmed (\d+)–(\d+)/) || []; return { nm: z.nm, j: z.j, was: m[1], y: +m[2], n: +m[3] }; }), C = V.filter(v => v.y + v.n).sort((a, b) => (a.y - a.n) - (b.y - b.n))[0], W = V.filter(v => v.was), n = pfNum(e.n);
  return { led: [`${pdUp(n)} department heads are confirmed`, `Confirmed: ${pfSome(V.map(v => `${v.nm} (${v.j})`), 6)}.`], her: [`New hands at ${n} departments`, W.length ? `Before this, ${pfSome(W.map(v => `${pdLast(v.nm)} was ${pdAn(v.was)} ${v.was}`), 4)}.` : `The jobs: ${pfSome(V.map(v => v.j), 6)}.`],
    dis: [`${pdUp(n)} new officials to keep an eye on`, C ? `The closest vote was ${C.y}–${C.n}, for ${C.nm} as ${C.j}.` : `The jobs: ${pfSome(V.map(v => v.j), 6)}.`] }; });
pfMany("moust", /^\w+ governors are voted out$/, 6, [3, 2.4, 2.4], { ic: "ballot", sc: "national-atlas" }, e => { const d = e.L.filter(z => z.p === "D").length, r = e.L.filter(z => z.p === "R").length, n = pfNum(e.n);
  return { led: [`${pdUp(n)} governors are voted out`, `They lost in ${pfNames(e.L.map(z => z.P))}.`], her: [`${pdUp(n)} states choose new governors`, `${pfNames(e.L.map(z => `${z.nm} takes over in ${z.P}`))}.`],
    dis: [`Voters show ${n} governors the door`, `${d && r ? `Republicans win ${pfNum(r)} of the offices and Democrats ${pfNum(d)}.` : `All ${n} offices go to ${PFN(d ? "D" : "R")}.`} Out: ${pfNames(e.L.map(z => z.old))}.`] }; });

// ---- Kinds of story that come back year after year have several headlines. (e: what the desk read, y: the report)
const PFV = {
  stcut: e => ({ led: [`Reserve runs dry and ${e.P} cuts every program`], her: [`The reserve is gone, and public programs in ${e.P} pay for it`, `Schools and clinics lose money as ${e.P} runs short`], dis: [`${e.P} runs out of money, and the budget rule makes the cuts`] }),
  weigh: (e, y) => { const n = (y.b.match(/employing ([\d,]+) people/) || [])[1]; return { led: [`${e.P} operation is under review at ${e.c}`, `${e.c} may leave ${e.P}`, `Future of ${e.c} in ${e.P} is in doubt`], her: n ? [`${n} workers in ${e.P} wait for word from ${e.c}`, `Will ${e.c} stay? ${n} paychecks depend on it`, `${e.c} puts ${n} ${e.P} jobs in question`, `Uneasy days for ${n} workers at ${e.c}`] : [], dis: [`${e.c} finds it hard to make money in ${e.P}`, `${e.P} could lose ${e.c}`, `Why ${e.c} is thinking of leaving ${e.P}`] }; },
  close: (e, y) => { const n = (y.b.match(/([\d,]+) (?:workers|jobs)/) || [])[1]; return { led: e.to ? [`${e.c} moves its ${e.P} work to ${e.to}`] : [`${e.c} shuts down in ${e.P}`, `${e.c} ends operations in ${e.P}`], her: n ? [`${e.P} loses ${n} jobs at ${e.c}`, `The last shift: ${e.c} lets ${n} workers go`, `Out of work: ${n} people at ${e.c}`, `${e.c} leaves ${n} ${e.P} workers without a job`] : [], dis: e.to ? [`${e.to} wins ${e.c} away from ${e.P}`, `${e.c} packs up for ${e.to}`] : [`${e.c} gives up on ${e.P}`, `The sums did not add up for ${e.c} in ${e.P}`] }; },
  veto: e => e.w && e.held ? { led: [`Too few votes to save the ${e.T}`, `${e.T} dies as override falls short`, `Veto of the ${e.T} survives override vote`, `${e.T} stops at ${pdOwn(pdLast(e.w))} desk`, `Not enough votes to overrule ${pdLast(e.w)} on the ${e.T}`, `${pdLast(e.w)} wins the fight over the ${e.T}`, `Lawmakers fail to rescue the ${e.T} from a veto`, `The ${e.T} is vetoed, and the veto holds`], her: [`${pdOwn(pdLast(e.w))} veto ends the ${e.T}`, ...(e.both ? [`The ${e.T} had a majority. It needed more`] : [])], dis: [`${pdLast(e.w)} blocks the ${e.T}, and the veto sticks`, `The ${e.T} meets a veto and loses`, `No rescue for the ${e.T}`] } : null,
  year: (e, y) => y.raw && y.raw.f && y.raw.f.yr ? { led: [`What changed in ${e.P} in ${e.y}`, `${e.P} by the numbers: ${e.y}`, `The year in ${e.P}: ${e.y} measured`], her: +y.raw.f.pay - y.raw.f.inf <= -.3 ? [`Pay fell behind prices in ${e.P} in ${e.y}`] : [`What a paycheck bought in ${e.P} in ${e.y}`, `${e.y} in ${e.P}, seen from the kitchen table`], dis: [`Taxes and hiring: how ${e.P} did business in ${e.y}`, `What ${e.P} took in, and who hired, in ${e.y}`] } : ({ led: [`What changed in ${e.P} in ${e.y}`, `${e.P} by the numbers: ${e.y}`, `The year in ${e.P}: ${e.y} measured`], her: +e.p1 > +e.p0 || +e.u1 > +e.u0 ? [] : [`Who got ahead in ${e.P} in ${e.y}?`, `${e.y} in ${e.P}, seen from the kitchen table`], dis: +e.u1 > +e.u0 ? [`Jobs were harder to find in ${e.P} in ${e.y}`] : [`What ${e.y} did for paychecks in ${e.P}`, `${e.P} closes ${e.y} with its people at work`] }),
  deal: (e, y) => { const tax = /higher taxes/.test(y.b); return { led: ["Both parties sign on to a deficit deal", tax ? "Deficit deal pairs new taxes with spending trims" : "Deficit deal trims defense and domestic programs"], her: ["The deficit deal: who gives up what", "A handshake in Washington, and cuts at home"], dis: tax ? ["Taxes go up in the name of the deficit", "Taxpayers are asked to cover Washington’s gap"] : ["Washington agrees to spend less", "A smaller budget, for once"] }; },
  plant: e => e.on ? { led: [`${e.nm} comes online`, `${e.nm} joins the grid`], her: [], dis: [`${e.nm} is running`, `Switched on: ${e.nm}`] } : { led: [`${e.nm} breaks ground`, `Builders start on ${e.nm}`], her: [], dis: [`New power is on the way from ${e.nm}`, `Ground is broken for ${e.nm}`, `${e.nm} goes from plan to building site`] },
  cham: e => ({ led: [`${pdUp(e.ch)} after the election: ${e.d} Democrats, ${e.r} Republicans`, `${Math.max(e.d, e.r)} to ${Math.min(e.d, e.r)}: how the parties now divide the ${e.ch}`, ...(e.d === e.r ? [] : [`${e.d > e.r ? "Democratic" : "Republican"} majority of ${Math.abs(e.d - e.r)} in the ${e.ch}`, `${e.d > e.r ? "Democrats" : "Republicans"} hold the ${e.ch}, ${Math.max(e.d, e.r)}–${Math.min(e.d, e.r)}`]), `Voters settle the ${e.ch}: Democrats ${e.d}, Republicans ${e.r}`], her: [], dis: [] }),
  budask: e => ({ led: [`Budget season opens in ${pdWaP(sn(G.home))} with ${pdOwn(pdLast(e.g))} plan`, `${e.g} lays out a budget for ${pdWaP(sn(G.home))}`], her: [], dis: [] }),
  probe: e => ({ led: [`Ethics panel opens a review of ${e.nm}`, `${pdOwn(e.nm)} campaign money is under review`], her: [], dis: [] }),
  storm: (e, y) => { const k = pdLow(e.k); return { led: [], her: [`${e.P} picks up the pieces after ${k}`, `After the ${k}, ${e.P} counts its losses`], dis: /closures/.test(y.b) ? [`${k === "drought" ? "Drought" : pdUp(k)} shuts businesses across ${e.P}`, `${e.P} employers close their doors after ${k}`] : [] }; },
  stuck: e => ({ led: [], her: [`${e.nm} has waited ${e.n} months for an answer`, `Still waiting after ${e.n} months: ${e.nm}`], dis: [`${e.n} months, one form, no decision`] }),
  gprobe: e => ({ led: [`Gov. ${e.nm} of ${e.P} is under investigation`], her: [`Donors, a contract and the governor of ${e.P}`], dis: [] }),
  rejn: e => !e.ch || e.court ? null : ({ led: [], her: [`${e.nm} will not run the department after ${e.ch} vote`], dis: [`${pdLast(e.nm)} is turned down, and the ${e.j} job stays open`] }),
  lost: e => ({ led: [], her: [], dis: [`${e.a} is voted out of the ${e.ch}`, `No new term for ${e.a}`] })
};
function pfVary(c, o, h) { const V = PFV[c.R.t] && PFV[c.R.t](c.e, c.x), L = V && V[o]; return L && L.length ? wdPick(c, o)([h, ...L]) : h; }

// ---- A paper's own opening lines: more of them for the stories it runs most, so a regular reader does not meet the same sentence every year.
const PFO = {
  plant: { her: ["The jobs building it are the first thing the area will notice.", "A plant is a neighbor for decades."], dis: ["Demand grows whether or not plants do.", "Somebody has to build before anybody can switch on a light.", "Projects like this one keep the lights on without a speech."] },
  weigh: { her: ["Workers hear about these reviews last.", "A review sounds harmless until your job is in it."], dis: ["Companies stay where the sums add up.", "No company closes a plant that pays its way."] },
  veto: { her: ["The problem the bill was for has not been vetoed."], dis: ["A bill that cannot survive a second look should not be law.", "One signature withheld can be a public service."] },
  storm: { her: ["Insurance pays for walls. It does not pay for lost months."], dis: ["Shops that reopen first will do more for recovery than any speech."] },
  lawrev: { her: ["Families judge a law by what changed at home."], dis: ["Promises are easy to pass. Results are harder."] },
  ruling: { her: ["Judges decide the law. Other people live with it."], dis: ["Government has to show that it stayed within its powers."] },
  clash: { her: ["The work they were elected to do is waiting."], dis: ["Better an open argument than a quiet deal."] },
  oust: { her: ["Voters asked for change, and now they should ask what kind."], dis: ["An office is on loan, and this loan was called in."] },
  gprobe: { her: ["Nobody should have to pay to be heard."], dis: ["Every contract should be able to stand daylight."] },
  chose: { her: ["Good jobs are worth celebrating when they last."], dis: ["Growth goes where it is allowed to happen."] }
};
for (const t in PFO) for (const o in PFO[t]) { const L = (PDLN[t] = PDLN[t] || {})[o] = PDLN[t][o] || []; L.push(...PFO[t][o]); }
const PFLAW = {
  inf: { h: ["A bridge or a water main serves everyone who passes.", "The jobs come first. The road, if it is built well, stays."], d: ["Concrete is expensive. So is the interest on it.", "Every project needs an owner, a deadline and a price."] },
  trim: { h: ["Programs rarely disappear on paper. They get thinner.", "Someone at a counter will be told there is less this year."], d: ["The state will have to choose, as every household does.", "Money not spent is money not taxed."] },
  tough: { h: ["More arrests are not the same as less crime.", "Prisons are the most expensive answer the law knows."], d: ["Victims asked for this, and lawmakers listened.", "Criminals count on short sentences. They will have to count again."] },
  reinv: { h: ["Fewer people come back to prison when somebody helps them stay out.", "Treatment costs less than a cell and lasts longer."], d: ["The theory is hopeful. The crime figures will decide.", "A second chance should come with a second look."] },
  mwup: { h: ["For someone paid by the hour, this is rent and groceries.", "Work should pay enough to live on, and this moves a little closer."], d: ["A higher wage helps only those who keep the job.", "Small shops will do the arithmetic first."] },
  firm: { h: ["Permits exist because somebody lives next door.", "Faster is not always safer."], d: ["A plant that waits ten years for a permit powers nothing.", "Investors do not wait forever."] },
  edu: { h: ["Smaller classes and mended roofs both cost money.", "A school year cannot be handed out again later."], d: ["Spending is easy to count. Learning is what matters.", "Taxpayers should ask for results along with the receipt."] },
  regdn: { h: ["Rules get lifted quickly and missed slowly.", "Customers will have to watch more closely for themselves."], d: ["Every form filled in is an hour not worked.", "Small firms have no legal department to read the fine print."] },
  incup: { h: ["Those who earn more can carry more.", "Services cost money, and this law says where it will come from."], d: ["Work is taxed first and thanked later.", "Take-home pay is the only pay a family can spend."] },
  salup: { h: ["The same tax weighs more on a small paycheck.", "A cart of groceries does not know what its owner earns."], d: ["Everybody who shops will pay it.", "Nobody votes at the cash register, but everybody pays there."] },
  housing: { h: ["A steady address makes everything else easier.", "Rents fall when there is somewhere else to go."], d: ["Builders would do more if permits took less time.", "Public housing has to be kept up after the ribbon is cut."] },
  clean: { h: ["The air is shared, and so is the benefit.", "Children who live near a smokestack have waited long enough."], d: ["The wind does not blow on a schedule.", "Customers will learn the cost one bill at a time."] },
  regup: { h: ["A rule that prevents one bad accident has earned its keep."], d: ["Rules pile up, and nobody takes the old ones away."] },
  hlt: { h: ["Nobody plans to get sick."], d: ["Promising care is simple. Paying for it is the law’s real test."] },
  incdn: { h: ["The largest savings go to the largest incomes."], d: ["Money left in a paycheck needs no agency to spend it."] }
};
for (const T of PDL) { const X = PFLAW[T.k]; if (X) { T.h = [T.h, ...X.h]; T.d = [T.d, ...X.d]; } }

// What a measure does, for a story about its day in court. Regulation is scored in points, which mean nothing to a reader, so the figure is left out;
// an order about schools or clinics is not described as a rule on business at all.
const pfDoes = (d, T, w) => { if (!d) return ""; const biz = /business regulation/.test(d); if (biz && !/;/.test(d) && !/business|lender|landlord|consumer|licens|market|trade|regulat/i.test(T)) return "";
  const t = d.replace(/(business regulation) by [\d.]+ points?(?: \(for (\d+) years?\))?/, (a, b, y) => b + (y ? ` for ${y} years` : "")); return `${T} ${w === "is meant to" && /(?:standards|rules|limits|overhauls)$/.test(T) ? "are meant to" : w} ${pdWill(t)}. `; };
// ---- Reports whose record is one or two bare facts: the case, the law or the people behind it fill the other papers.
Object.assign(PFT, {
  suit: (e, y, f) => { const T = /^the order/.test(e.T) ? e.T : "the " + e.T; return f.pl && f.cls ? {
    her: `${pfDoes(f.does, pdUp(T), "would")}${f.pl} wants a judge to stop it.`,
    dis: `The case turns on ${f.cls}. ${pdUp(T)} stays in force at least until the first hearing, next quarter.` } : null; },
  ruling: (e, y, f) => { const T = pdUp(/^the order/.test(e.T) ? e.T : "the " + e.T), go = { up: "It stays in force.", down: "It no longer applies.", hold: "It is on hold until the case is decided.", go: "It applies while the case goes on.", part: "Only part of it still applies." }[e.k], V = (y.b.match(/The vote on the lead provision was (\d+–\d+)/) || [])[1]; return {
    her: `${pfDoes(f.does, T, e.k === "up" || e.k === "go" ? "is meant to" : "would")}${go}${f.pl && !f.cl ? ` ${f.pl} had asked the court to stop it.` : ""}`, dis: `${f.pl && f.cl ? `${f.pl} argues that it involves ${f.cl}. ` : ""}${e.k === "down" || e.k === "hold" ? "The judges sided with the challenge" : e.k === "part" ? "The judges agreed in part" : "The judges were not persuaded"}${V ? `, ${V}` : ""}.` }; },
  steer: (e, y, f) => ({ her: `The contracts were padded, invoices show${f.ag ? `, under the ${f.ag}` : ""}. ${f.by ? `${f.by} broke the story.` : ""}`.trim(), dis: `${f.p ? `${e.nm} is a ${pdParty(f.p)}. ` : ""}The contracts were worth ${e.m}, and taxpayers paid for them.` })
});
Object.assign(PFR, { steer: (e, x) => { const m = x.b.match(/^(.+?) obtained invoices showing overbilling (?:at|under) (?:the )?(.+?)\./), a = m && actorOf(x), f = {}; if (m) { f.by = m[1]; f.ag = m[2]; } if (a && a.nm === e.nm && /[DR]/.test(a.p)) f.p = a.p; return f; } });
Object.assign(PFB, {
  lawrev: (e, y) => { const s = (y.b.match(/Its sponsor (?:was|is) (.+? \(\w\))/) || [])[1], n = (y.b.match(/(\d+) other state laws?/) || [])[1], u = y.b.match(/Unemployment ([−+]?[\d.]+) points against the national trend, poverty ([−+]?[\d.]+), housing costs ([−+]?\d+\.\d+)/); if (!s) return null;
    return u ? { her: `Against the other states, poverty moved ${u[2]} points and housing costs ${u[3]}.`, dis: `Unemployment moved ${u[1]} points against the national trend. The sponsor was ${s}.` }
      : /No measure moved/.test(y.b) ? { her: `Jobs, poverty and housing in ${e.P} moved much as they did elsewhere.`, dis: `The sponsor, ${s}, has no result to point to so far.` }
      : { her: /first sign is (\w+)/.test(y.b) ? `The first sign is ${y.b.match(/first sign is (\w+)/)[1]}. It is too early to call it proof.` : n ? `In the same period ${e.P} put ${n} other law${+n === 1 ? "" : "s"} to work, so nobody can say what this one did by itself.` : `It is too early to say whom the ${e.T} has helped.`, dis: `The sponsor, ${s}, has no result to point to so far.` }; },
  steer: (e, y) => { const m = y.b.match(/^(.+?) obtained invoices showing overbilling (?:at|under)(?: the)? (.+?)\./); return m ? { her: `The contracts were padded, invoices show. ${m[1]} broke the story.`, dis: `The contracts were worth ${e.m}, and taxpayers paid for them.` } : null; },
  balance: (e, y) => { const n = (y.b.match(/After (\d+) quarters/) || [])[1]; return n ? { her: `Programs stop shrinking after ${n} quarters of cuts.`, dis: "Revenue again covers what the state has promised to spend." } : null; },
  cutsq: (e, y) => { const p = (y.b.match(/another ([\d.]+%)/) || [])[1]; return p ? { her: `People are waiting longer for state services, agencies report. Programs were cut another ${p}.`, dis: "The reserve is still empty, and the state still spends more than it collects." } : null; },
  virusend: (e, y) => { const j = (y.b.match(/about ([\d.]+) points/) || [])[1], w = (y.b.match(/^(.+?) shaped the outcome/) || [])[1]; return j && w ? { her: `${w} shaped the outcome, and so did the strength of the health department.`, dis: `Job losses lifted unemployment about ${j} points.` } : null; },
  chose: (e, y) => { const L = (y.b.match(/The losing finalists: (.+?)\./) || [])[1], q = (y.b.match(/^(.+? called it “.+?”)/) || [])[1], k = (y.b.match(/The package: (\$[\d.]+ \w+)/) || [])[1], i = (y.b.match(/site for [\d,]+ (.+?) jobs/) || [])[1]; return L ? { her: `${q ? q + " " : ""}The plant will need ${e.n} people${i ? ` in ${i}` : ""}.`, dis: `${k ? `The state put up ${k} to win it.` : "The state offered no money."} It beat ${pfNames(L.split(", "))}.` } : null; },
  gas: (e, y) => { const n = (y.b.match(/(\$[\d.]+ per million BTU)/) || [])[1]; return n ? { her: "Utilities that burn gas will pass the cost to their customers.", dis: `Wholesale gas is at ${n}.` } : null; },
  ratew: (e, y) => { const m = y.b.match(/^(.+?), the utility’s chief executive, told the commission that bills must rise about (\$\d+) a year\. (.+)$/); return m ? { her: m[3], dis: `${m[1]}, who runs the company, told the commission that bills must rise about ${m[2]} a year.` } : null; },
  black: (e, y) => { const m = y.b.match(/^(.+?) told lawmakers the margin has fallen to (\d+%)\. (.+)$/); return m ? { her: `The margin of spare power is down to ${m[2]}.`, dis: `${m[1]} told lawmakers: ${m[3].replace(" the executive said. “", " ").replace(/,” /, ". ")}` } : null; },
  // one sentence in the record, so each paper gets its own half of it
  deficit: (e, y) => { const m = y.b.match(/is borrowing (\$.+?) a year, pushing up mortgage rates to ([\d.]+)%/); return m ? { her: `A family that takes out a mortgage now pays ${m[2]}%. Heavy federal borrowing is part of the reason.`, dis: `The federal government spends ${m[1]} a year more than it takes in.` } : null; },
  retal: (e, y) => { const m = y.b.match(/tariffs ([\d.]+) points above normal/); return m ? { her: "Prices are rising, and farmers and manufacturers report canceled orders.", dis: `Tariffs are ${m[1]} points above normal. Other countries have answered with taxes on American exports.` } : null; },
  stall: (e, y) => /^A stopgap measure kept government open\.$/.test(y.b) ? { her: "Government offices stay open, on last year’s money.", dis: "Without a new budget, spending goes on as it was under a stopgap measure." } : null,
  camp: (e, y) => { const m = pdThird(y.b).match(/^(.+?) did not file for (.+) in (\d{4})\.$/); return m ? { her: `Voters will not find ${m[1]} on the ${m[3]} ballot for ${m[2]}.`, dis: `The deadline for ${m[2]} passed without papers from ${m[1]}.` } : null; },
  supply: () => ({ her: "Goods are stuck in ports, and shoppers pay for the delay.", dis: "Late parts slow the factories that wait for them." }),
  jout: (e, y) => { const m = y.b.match(/^(.+?) \((.+?)\) lost the election; (.+?) \((.+?)\) takes the seat/); return m ? { her: `${m[3]}, described as ${m[4]}, takes the seat.`, dis: `${pdLast(m[1])}, described as ${m[2]}, lost the election.` } : null; },
  rejn: (e, y) => { const v = (y.b.match(/The vote was (\d+–\d+)/) || [])[1], w = (y.b.match(/with (.+? \(\w\)) leading/) || [])[1]; return v ? { her: "An acting head runs the department until a new name is sent and approved.", dis: `${w ? `${w} led the opposition. ` : ""}The vote was ${v}.` } : null; },
  rec: (e, y) => { const m = y.b.match(/unemployment is ([\d.]+)%, ([\d.]+) points above .+? policy rate at ([\d.]+)% and inflation at (-?[\d.]+)%/); return m ? { her: `Unemployment is ${m[1]}%, up ${m[2]} points from its low of the past year.`, dis: `The policy rate is ${m[3]}% and inflation is ${m[4]}%. States with cyclical industries shed jobs first.` } : null; },
  recov: () => ({ her: "Joblessness has stopped rising. It has further to fall.", dis: "Credit is easing, and firms are hiring again." })
});

// ---- Drawings made for one kind of story, from the figures in its own report
const pfTally = (rows, cap) => [pdSvg(300, 26 + rows.length * 52, rows.map(([nm, y, n, line], i) => { const t = 22 + i * 52, W = 276, a = W * y / (y + n); return pdTx(12, t, nm, 13, "start", 700) + pdTx(288, t, `${y} Yea · ${n} Nay`, 12, "end") + `<rect x="12" y="${t + 7}" width="${W}" height="20" fill="${PDI.p}" stroke="${PDI.k}" stroke-width="1.2"/><rect x="12" y="${t + 7}" width="${a.toFixed(1)}" height="20" fill="${PDI.s}"/>` + (line ? `<path d="M${(12 + W * line).toFixed(1)} ${t + 3}v28" stroke="${PDI.R}" stroke-width="2.5"/>` : ""); }).join(""), rows.map(r => `${r[0]}: ${r[1]} Yea, ${r[2]} Nay`).join("; ")), cap];
const PFWN = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
// "Texas gains four seats, Florida two, and Arizona and Utah one each" -> [["Texas",4],...]
function pfSeats(t) { const out = []; let wait = []; for (const w of t.replace(/\b(?:gains?|loses?|seats?|each|and)\b/g, " ").replace(/\./g, "").split(/[,]/).flatMap(s => s.trim().split(/ {2,}/)).map(s => s.trim()).filter(Boolean)) { const m = w.match(/^(.*?)\s*\b(one|two|three|four|five|six|seven|eight|nine|ten)$/i); if (m) { if (m[1]) wait.push(m[1].trim()); for (const s of wait) out.push([s, PFWN[m[2].toLowerCase()]]); wait = []; } else wait.push(w); } return out.filter(z => pdStates()[z[0]]); }
function pfCensus(b) {
  const [a, z] = b.split("; "); if (!z) return null; const up = pfSeats(a), dn = pfSeats(z.split(". ")[0]); if (!up.length || !dn.length) return null;
  const col = (L, x, nm, c) => pdTx(x, 20, nm, 14, "start", 700, c) + L.map(([s, n], i) => { const y = 40 + i * 19; return Array.from({ length: n }, (_, k) => `<rect x="${x + k * 9}" y="${y - 9}" width="7" height="11" fill="${c}"/>`).join("") + pdTx(x + n * 9 + 4, y, s, 11.5, "start", 500); }).join("");
  return [pdSvg(300, 48 + Math.max(up.length, dn.length) * 19, col(up, 12, "Gain seats", PDI.k) + `<path d="M150 8v${32 + Math.max(up.length, dn.length) * 19}" stroke="${PDI.s}"/>` + col(dn, 162, "Lose seats", "#77683f"), `Gain: ${up.map(s => s.join(" ")).join(", ")}. Lose: ${dn.map(s => s.join(" ")).join(", ")}`), "One block is one House seat."];
}
const pfTwo = (a, b, la, lb, what) => { const mx = Math.max(+a, +b, .1), bar = (x, v, t, c) => { const h = Math.max(2, 74 * Math.max(0, +v) / mx); return `<rect x="${x}" y="${(128 - h).toFixed(1)}" width="74" height="${h.toFixed(1)}" fill="${c}"/>` + pdTx(x + 37, 121 - h, v + "%", 17, "middle", 700) + pdTx(x + 37, 146, t, 12, "middle", 500); }; return [pdSvg(300, 156, pdTx(12, 18, what, 13, "start", 700) + `<path d="M30 128H270" stroke="${PDI.k}" stroke-width="1.5"/>` + bar(56, a, la, PDI.R) + bar(170, b, lb, PDI.s), `${what}: ${a}% ${la}, ${b}% ${lb}`), ""]; };
const pfYears = (n, ch) => pdNumG(String(n), `year${+n === 1 ? "" : "s"} in the ${ch}`);
// the subject of a law, drawn large; over the outline of the state when there is one
const PFSUB = { mwup: "Wages", mwdn: "Wages", reinv: "Crime and treatment", tough: "Crime and sentencing", decrim: "Drug law", incup: "Income tax", incdn: "Income tax", salup: "Sales tax", saldn: "Sales tax", corup: "Corporate tax", cordn: "Corporate tax", proup: "Property tax", prodn: "Property tax", reltax: "State government", trim: "State programs", zone: "Zoning", work: "Workplace rules", regup: "Business rules", regdn: "Business rules", edu: "Schools", choice: "School choice", hlt: "Health care", hltpr: "Health plans", inf: "Public works", housing: "Housing", wel: "Family support", restore: "State programs", rent: "Rents", tarup: "Tariffs", tardn: "Tariffs", immup: "Immigration", immdn: "Immigration", defup: "Defense", defdn: "Defense", clean: "Clean power", firm: "Power plants", rate: "Electric bills", gridx: "The power grid" };
const pfIcon = (n, x, y, s) => ic(n, s).replace("<svg", `<svg x="${x}" y="${y}" color="${PDI.k}"`);
function pfSubject(c, o) { const A = pdAngle(c.e.L, o), nm = A && PFSUB[A.k]; if (!nm) return null; const M = c.e.P !== "Congress" && pdMapG(c.e.P); if (c.R.t !== "law" && M) return [M[0].replace("</svg>", `<circle cx="258" cy="40" r="27" fill="#f1e9d4" stroke="${PDI.k}" stroke-width="1.5"/>${pfIcon(A.ic, 241, 23, 34)}</svg>`).replace(/aria-label="[^"]*"/, `aria-label="${esc(`${nm}, ${c.e.P}`)}"`), `${nm} · ${c.e.P}`]; return [pdSvg(300, 128, `<circle cx="150" cy="64" r="56" fill="none" stroke="${PDI.s}" stroke-width="2"/>${pfIcon(A.ic, 108, 22, 84)}`, nm), nm]; }
const PFG = {
  year: (c, o) => { const f = c.x.raw && c.x.raw.f; if (!f || !f.yr) return null; if (o === "her" && +f.pay >= 0 && +f.inf >= 0) return pfTwo(f.pay, f.inf, "pay", "prices", `Rise over the year, ${c.e.P}`); return o === "dis" && (+f.inc || +f.sal) ? pfTwo(f.inc, f.sal, "top income tax", "sales tax", `State tax rates in ${c.e.P}`) : null; },
  steer: c => pdNumG(c.e.m, "to favored firms"),
  censusx: c => pfCensus(c.x.b),
  veto: c => { const V = [...c.x.b.matchAll(/((?:U\.S\. |State )(?:House|Senate)|Legislature), Yeas (\d+), Nays (\d+)/g)].map(m => [m[1], +m[2], +m[3]]); if (!V.length) return null; const need = /two-thirds of those present/.test(c.x.b) ? 2 / 3 : /three-fifths of those present/.test(c.x.b) ? .6 : 0; return pfTally(V.map(v => [...v, need]), need ? "The red line marks the votes an override needs." : "The vote to override the veto."); },
  storm: (c, o) => { const d = (c.x.b.match(/about ([\d.]+) points/) || [])[1]; return d && o === "dis" ? pdNumG("+" + d, `points on joblessness in ${c.e.P}`) : null; },
  weigh: (c, o) => { const n = (c.x.b.match(/employing ([\d,]+) people/) || [])[1], m = c.x.b.match(/margins in .+? are (-?[\d.]+)% against a normal ([\d.]+)%/); return o === "her" && n ? pdNumG(n, `jobs at stake in ${c.e.P}`) : o === "dis" && m ? pfTwo(m[1], m[2], "margin now", "normal", `What the business earns in ${c.e.P}`) : null; },
  close: (c, o) => { const n = (c.x.b.match(/([\d,]+) (?:workers|jobs)/) || [])[1], m = c.x.b.match(/margins in .+? are (-?[\d.]+)% against a normal ([\d.]+)%/); return o === "her" && n ? pdNumG("−" + n, `jobs in ${c.e.P}`) : o === "dis" && m ? pfTwo(m[1], m[2], "margin now", "normal", `What the business earned in ${c.e.P}`) : null; },
  retire: c => pfYears(c.e.y, c.e.ch), died: c => { const m = c.x.b.match(/(\d+) years? in the (.+?)(?: and|,)/); return m ? pfYears(m[1], m[2]) : null; },
  lost: c => { const m = c.x.b.match(/an? (\d+)-year member/); return m ? pfYears(m[1], c.e.ch) : null; },
  mretire: c => pdNumG(String(c.e.n), "lawmakers leave"), mlost: c => { const d = c.e.L.filter(z => /defeats .+? \(D\)/.test(z.y.b)).length, r = c.e.L.filter(z => /defeats .+? \(R\)/.test(z.y.b)).length; return d + r ? [pdSvg(300, 112, pdTx(12, 20, "Seats their holders lost", 14, "start", 700) + [["Democrats", d, PDI.D], ["Republicans", r, PDI.R]].map(([nm, n, k], i) => { const y = 48 + i * 32; return pdTx(12, y, nm, 13, "start", 600, k) + Array.from({ length: Math.min(n, 14) }, (_, j) => `<rect x="${104 + j * 13}" y="${y - 12}" width="10" height="15" fill="${k}"/>`).join(""); }).join(""), `Seats lost: ${d} by Democrats, ${r} by Republicans`), ""] : null; },
  mrejn: c => { const V = c.e.L.map(z => { const m = z.y.b.match(/The vote was (\d+)–(\d+)/); if (m) return [pdLast(z.nm), +m[1], +m[2]]; const o = z.y.b.match(/voted (\d+)–(\d+) against/); return o ? [pdLast(z.nm), +o[2], +o[1]] : null; }).filter(Boolean).slice(0, 4); return V.length ? pfTally(V, "") : null; },
  rejn: c => { const m = c.x.b.match(/The vote was (\d+)–(\d+)/), o = c.x.b.match(/voted (\d+)–(\d+) against/); if (o) return pfTally([[c.e.nm, +o[2], +o[1]]], ""); return m ? pfTally([[c.e.nm, +m[1], +m[2]]], "") : null; },
  conf: c => { const m = c.x.b.match(/was confirmed (\d+)–(\d+)/); return m ? pfTally([[c.e.nm, +m[1], +m[2]]], "") : null; },
  moust: c => { const L = c.e.L.map(z => [z.P, z.p]); return [pdSvg(300, 34 + L.length * 22, pdTx(12, 20, "Governors’ offices that changed hands", 13, "start", 700) + L.map(([P, p], i) => `<rect x="12" y="${32 + i * 22}" width="13" height="13" fill="${PDI[p] || PDI.s}"/>` + pdTx(32, 43 + i * 22, `${P}: ${pdParty(p)}`, 12.5, "start", 500)).join(""), L.map(z => `${z[0]}: ${pdParty(z[1])}`).join(", ")), ""]; },
  stcut: c => { const p = (c.x.b.match(/cut programs ([\d.]+%)/) || [])[1]; return p ? pdNumG("−" + p, "from every state program") : null; }, cutsq: c => { const p = (c.x.b.match(/another ([\d.]+%)/) || [])[1]; return p ? pdNumG("−" + p, "more, from every state program") : null; },
  balance: c => { const n = (c.x.b.match(/After (\d+) quarters/) || [])[1]; return n ? pdNumG(n, "quarters of cuts are over") : null; },
  deal: c => { const n = (c.x.b.match(/debt at (\d+%)/) || [])[1]; return n ? pdNumG(n, "federal debt as a share of GDP") : null; }, deficit: () => pdNumG("8%", "deficit as a share of GDP, and rising past it"),
  recov: c => c.x.raw && c.x.raw.f && c.x.raw.f.gg ? pdNumG("+" + c.x.raw.f.gg + "%", "output over the past year") : null,
  law: (c, o) => o === "her" && c.e.L.length ? pfSubject(c, o) : null, stlaw: (c, o) => c.e.L.length ? pfSubject(c, o) : null, adopt: (c, o) => c.e.L.length ? pfSubject(c, o) : null
};

PDEDT.censusx = { led: ["A count every ten years moves more power than most elections do."], her: ["A seat in the House should mean the same voice for everyone counted. The new maps will show whether it does."], dis: ["Americans choose a state with a moving truck. States that fall behind should ask why."] };
PDEDT.mrejn = { led: ["The chamber may refuse a nominee. Somebody still has to run the department."], her: ["An empty office serves nobody. Both sides should settle on names."], dis: ["Consent is a check, and a check sometimes says no."] };
