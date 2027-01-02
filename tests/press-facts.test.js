"use strict";
// The same event in three papers: each tells it from different true facts, many alike reports make one story, and every drawing shows what the story is about.
const test = require("node:test"), assert = require("node:assert/strict"), { runtime, ROOT } = require("./lib/desktop-runtime.js");
const J = (run, s) => JSON.parse(run(`JSON.stringify(${s})`));
function game(sd, st, pt, n) {
  const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st, pt, sd, nm: "Dana Whitfield", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[];globalThis.DAYS=[];globalThis.LEAD=new Set();globalThis.PIX=[]`);
  for (let i = 0; i < n; i++) run(`G.mm=[];if(G.en)enClose();G.inbox=[];tick(1);(()=>{const q=G.news[0].q;for(const c of Object.keys(G.ld||{}))for(const p of ["D","R"]){const a=pfLead(c,p);if(a)LEAD.add(a[0])}
    DAYS.push({q,raw:pdNews().filter(x=>x.q===q).map(x=>({k:pdKey(x),h:x.h,f:x.f||null})),papers:PDO.map(o=>pdDay(q)[o].map(x=>({k:pdKey(x),grp:(x.grp||[]).map(y=>({k:pdKey(y),h:y.h,b:y.b})),h:x.h,b:x.b,t:(pdRead(x).R||{t:""}).t,f:framed(x,o)})))});
    for(const o of PDO)for(const x of pdDay(q)[o]){const t=(pdRead(x).R||{t:""}).t;if(/^(?:censusx|veto|mrejn|mretire|mlost|retire|steer)$/.test(t))PIX.push({t,h:x.h,b:x.b,s:pdPicture(x,o)})}})()`);
  return run;
}
const RUNS = [game(5, "OH", "D", 20), game(7, "PA", "D", 32)], DAYS = RUNS.flatMap(r => J(r, "DAYS")), LEAD = new Set(RUNS.flatMap(r => J(r, "[...LEAD]"))), PIX = RUNS.flatMap(r => J(r, "PIX"));
const sent = b => b.split(/(?<=[.?!”])\s+/).filter(s => s.length > 15);

test("papers that share a story do not print the same report", () => {
  let n = 0, mostly = 0; const same = [];
  for (const d of DAYS) for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) for (const a of d.papers[i]) { const b = d.papers[j].find(x => x.k === a.k); if (!b) continue; n++; if (a.f.b === b.f.b) same.push(a.h);
    const A = sent(a.f.b), B = sent(b.f.b), S = B.filter(x => A.includes(x)), len = L => L.join("").length; if (len(S) / Math.max(1, Math.min(len(A), len(B))) >= .6) mostly++; }
  assert.ok(n > 120, "shared stories: " + n); assert.deepEqual(same, [], "word for word the same"); assert.ok(mostly / n < .05, `mostly the same words: ${mostly} of ${n}`);
});
test("short reports of one sentence are still told three ways", () => {
  const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:7,nm:"Dana Whitfield",start:"office",age:45,se:"comp"});G.intro=0;MN.on=0`);
  for (const [h, b] of [["Trade partners retaliate", "With tariffs 7.2 points above normal, partners tax American exports, farmers and manufacturers report canceled orders and prices are rising."], ["Budget stalls; programs continue at last year’s levels", "A stopgap measure kept government open."], ...["seat", "ss", "ush", "uss", "gov", "pres"].map(k => ["Filing deadline passes", `Dana Whitfield did not file for ${run(`balFor("${k}")`)} in 2028.`])]) {
    const T = JSON.parse(run(`(()=>{news(${JSON.stringify(h)},${JSON.stringify(b)});PDD.clear();return JSON.stringify(PDO.map(o=>{const c=pdRead(G.news[0]),w=pdWrite(G.news[0],o);return pdText({...c,w:{[o]:w}},o,w.b,true)}))})()`)); assert.equal(new Set(T).size, 3, T.join(" | ")); assert.doesNotMatch(T.join(" "), /for (?:legislative seat|U\.S\.|State |undefined)/);
  }
  assert.match(require("node:fs").readFileSync(require("node:path").join(__dirname, "../desktop-preview/src/candidacy.js"), "utf8"), /did not file for \$\{balFor\(balKey\(C\.k\)\)\} in/, "the game writes the office the same way");
});
test("the report on the federal deficit is told three ways, with the figures of the report", () => {
  const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:7,nm:"Dana Whitfield",start:"office",age:45,se:"comp"});G.intro=0;MN.on=0;news("Deficit tops 8% of GDP","Washington is borrowing $2.6 trillion a year, pushing up mortgage rates to 7.4%.");PDD.clear()`);
  const T = JSON.parse(run(`JSON.stringify(PDO.map(o=>{const c=pdRead(G.news[0]),w=pdWrite(G.news[0],o);return pdText({...c,w:{[o]:w}},o,w.b,true)}))`)); assert.equal(new Set(T).size, 3, T.join(" | ")); assert.match(T.join(" "), /now pays 7\.4%/); assert.match(T.join(" "), /spends \$2\.6 trillion a year more than it takes in/);
});
test("a colleague who attacks the player for the cameras is told differently by each paper, and no paper says \"you\"", () => {
  const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:7,nm:"Dana Whitfield",start:"office",age:45,se:"comp"});G.intro=0;MN.on=0;G.news.unshift({q:"Q8 2099",h:"Ingrid Hayes turns on Dana Whitfield",b:"Ingrid Hayes has found that attacking you gets them on the evening news, and they were on it again this week."});PDD.clear()`);
  const T = JSON.parse(run(`JSON.stringify(PDO.map(o=>{const c=pdRead(G.news[0]),w=pdWrite(G.news[0],o);return pdText({...c,w:{[o]:w}},o,w.b,true)}))`)); assert.equal(new Set(T).size, 3, T.join(" | ")); for (const t of T) { assert.match(t, /Dana Whitfield/); assert.match(t, /Ingrid Hayes/); assert.doesNotMatch(t, /\byou\b/); }
});
test("a foreign crisis is written for the Herald and the Dispatch in one place (pressdesk.js), and that is what they print", () => {
  const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:7,nm:"Dana Whitfield",start:"office",age:45,se:"comp"});G.intro=0;MN.on=0`); assert.equal(run("typeof PFB.abroad"), "undefined");
  for (const [h, her, dis] of [["Fighting erupts on a disputed frontier", /first night of many/, /judge that promise/], ["An ally appeals to Washington", /would feel a war first/, /A treaty is a promise/]]) {
    const T = JSON.parse(run(`(()=>{const x={q:"Q8 2099",h:${JSON.stringify(h)},b:"The first sentence of the report. The second sentence of the report."};G.news.unshift(x);PDD.clear();const t=PDO.map(o=>{const c=pdRead(x),w={};for(const z of PDO)w[z]=pdWrite(x,z);return pdText({...c,w},o,w[o].b,true)});G.news.shift();return JSON.stringify(t)})()`));
    assert.match(T[1], her); assert.match(T[2], dis); }
});
test("only a recorded party leader is quoted beyond what the report itself says, never the player", () => {
  let n = 0; for (const d of DAYS) for (const p of d.papers) for (const x of p) for (const m of x.f.b.matchAll(/([A-Z][\w’-]+ [A-Z][\w’-]+), the (?:Democratic|Republican) leader in the [^,]+, said: “/g)) { n++; assert.ok(LEAD.has(m[1]), m[1] + " leads a party"); assert.notEqual(m[1], "Dana Whitfield"); }
  assert.ok(n >= 5, "leaders quoted: " + n);
});
test("many alike reports in one quarter are one story, with everybody still in it", () => {
  let n = 0; for (const d of DAYS) for (const p of d.papers) {
    for (const x of p) if (x.grp.length) { n++; assert.ok(!p.some(y => x.grp.some(z => z.k === y.k)), d.q + ": not told twice"); assert.ok(x.grp.length >= 2); assert.match(x.t, /^m/); }
    for (const [t, max] of [["rejn", 2], ["retire", 2], ["lost", 2], ["conf", 2]]) assert.ok(p.filter(x => x.t === t).length <= max, `${d.q}: ${p.filter(x => x.t === t).length} separate ${t} stories`);
  }
  assert.ok(n >= 6, "round-ups: " + n);
  const g = J(RUNS[0], `(()=>{const q="Q9 2099",a=G.news;G.news=[["Ann Bell","Attorney General","20–30"],["Bo Cruz","Labor Commissioner","24–26"]].map(z=>({q,h:"State Senate rejects "+z[0]+" for "+z[1],b:"The vote was "+z[2]+", with Lee Moss (D) leading the opposition. The governor must name someone else; the department is run by an acting head."})).concat(a);PDD.clear();PDC.clear();const r=PDO.map(o=>pdDay(q)[o].map(x=>framed(x,o)));const c=G.news.slice(0,2).map(x=>PDO.some(o=>pdCarried(x,o)));G.news=a;return{r,c}})()`);
  const all = g.r.flat(); assert.ok(all.length >= 1 && g.r.every(p => p.length <= 1)); assert.deepEqual(g.c, [true, true], "each report counts as carried"); assert.match(all.map(x => x.h + x.b).join(" "), /two/i);
});
test("the drawing belongs to the story: seats for the census, votes for a veto, a tally for a round-up", () => {
  const by = t => PIX.filter(p => p.t === t); for (const t of ["censusx", "veto", "mretire"]) assert.ok(by(t).length, t + " was played");
  for (const p of by("censusx")) { assert.match(p.s, /Gain seats[\s\S]*Lose seats/); for (const m of p.b.split(". ")[0].matchAll(/([A-Z][a-z]+(?: [A-Z][a-z]+)*) (?:gains|loses) (\w+)/g)) assert.ok(p.s.includes(m[1]), m[1]); assert.doesNotMatch(p.s, /pd-scene/); }
  for (const [d, x] of DAYS.flatMap(d => d.papers.flat().filter(x => x.t === "censusx").map(x => [d, x]))) if (/loses[^.]*Pennsylvania/.test(x.b) && d === DAYS.slice(20).find(z => z.q === d.q)) assert.match(x.f.b, /Pennsylvania/, "the home state is named in every paper");
  for (const p of by("veto")) { const v = p.b.match(/Yeas (\d+), Nays (\d+)/); if (v) assert.ok(p.s.includes(`${v[1]} Yea · ${v[2]} Nay`), p.h); }
  for (const t of ["retire", "mretire", "mlost", "mrejn"]) for (const p of by(t)) assert.doesNotMatch(p.s, /data-scene="people-hall"/, p.h);
});
test("the census drawing gives every state the seats the report gives it, and as many are won as lost", () => {
  const r = J(RUNS[0], `(()=>{const [a,b]="Texas gains four seats, Florida two, and Arizona, North Carolina and Utah one each; California loses four, New York two, and Rhode Island, Ohio and Oregon one each".split("; ");return[pfSeats(a),pfSeats(b)]})()`);
  assert.deepEqual(r[0], [["Texas", 4], ["Florida", 2], ["Arizona", 1], ["North Carolina", 1], ["Utah", 1]]); assert.deepEqual(r[1], [["California", 4], ["New York", 2], ["Rhode Island", 1], ["Ohio", 1], ["Oregon", 1]]);
});
test("an order reads as an order inside a sentence, and a court’s count puts the winning side first", () => {
  const r = J(RUNS[0], `(()=>{const T="Raise the wage floor for government contractors",f=(h,b)=>PDO.map(o=>{const x={q:"Q8 2099",h,b};G.news.unshift(x);PDD.clear();const r=framed(x,o);G.news.shift();PDD.clear();return r});return{s:f("Tenants Union takes "+T+" to court","Tenants Union v. State of Ohio: the plaintiff argues it involves an agency acting beyond its powers. A preliminary hearing is set for next quarter."),v:pdTidy("Court upholds it. The vote on the lead provision was 0–7.")}})()`);
  for (const x of r.s) { assert.doesNotMatch(x.h + " " + x.b, /(?:over|stop|to) Raise the wage/); assert.match(x.h + " " + x.b, /order to raise the wage floor/i); } assert.match(r.v, /7–0 for the ruling/);
});
test("a regular reader does not meet the same sentence or headline over and over", () => {
  for (const run of RUNS) { const D = J(run, "DAYS"); for (let i = 0; i < 3; i++) { const H = {}, S = {}; for (const d of D) for (const x of d.papers[i]) { H[x.f.h] = (H[x.f.h] || 0) + 1; const s = sent(x.f.b)[0] || ""; if (i && !/\d/.test(s) && s.length < 120) S[s] = (S[s] || 0) + 1; }
    const top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0] || ["", 0]; assert.ok(top(H)[1] <= 4, `headline ${top(H)}`); assert.ok(top(S)[1] <= 8, `opening ${top(S)}`); } }
});
test("careers from older builds, without stored facts, still open with full stories; reading them stores nothing", () => {
  const r = J(RUNS[1], `(()=>{const a=saveText();for(const x of G.news)delete x.f;PDD.clear();PDC.clear();const b=saveText(),d=JSON.stringify(R),q=[...new Set(G.news.map(x=>x.q))],T=q.flatMap(k=>PDO.flatMap(o=>pdDay(k)[o].map(x=>{pdPicture(x,o);return framed(x,o)}))),same=saveText()===b&&JSON.stringify(R)===d;loadText(a);return{n:T.length,bad:T.filter(x=>!x.h||x.b.length<20||/undefined|NaN|null/.test(x.h+x.b)),same}})()`);
  assert.ok(r.n > 20, "stories: " + r.n); assert.deepEqual(r.bad, []); assert.equal(r.same, true);
});

// ---- Long careers in every office: nothing blank, nothing broken
const BROKEN = /[Uu]ndefined|\bNaN\b|\bnull\b|\[object|\(\s*\)|\$0(?![\d.])|\s{2,}|\s[.,;](?:\s|$)|“”|^\s*$/;
function office(sd, st, pt, off, n) { // off: 0 legislator, 1 governor, 2 president, -1 out of office. The player nominates, and some nominees are refused.
  const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st, pt, sd, nm: "Dana Whitfield", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[];globalThis.OUTP=[];globalThis.INC=[];
    globalThis.seat1=()=>{if(${off}>0&&G.off!==${off}){setExec("${off === 1 ? "gov" : "pres"}",G.me,"retired");G.off=${off}}if(${off}<0)G.off=-1};seat1()`);
  for (let i = 0; i < n; i++) run(`seat1();if(G.en)enClose();G.mm=[];G.inbox=[];globalThis.HELD={gov:G.gov&&G.gov.id,pres:G.prs&&G.prs.id};tick(1);
    if(${off}>0&&${i}%6===2){const l=${off}===2?"F":"S",A=Object.keys(AGT[l]).slice(0,${i}%12===2?2:3);for(const a of A){const ag=agOf(l,a);if(!ag)continue;G.ex.nom=G.ex.nom.filter(n=>!(n.l==l&&n.ag==a));openNom(l,ag);const n=G.ex.nom[G.ex.nom.length-1];nFail(n,n.cands[0],{y:20,n:28,opp:[]});n.st="done"}}
    (()=>{const q=G.news[0].q;for(const o of PDO)for(const x of pdDay(q)[o]){const c=pdRead(x),f=framed(x,o);OUTP.push({q,o,off:G.off,t:(c.R||{t:""}).t,src:x.h,h:f.h,b:f.b,ed:pdEditorial(o,x,nkind(x)),pic:pdPicture(x,o).replace(/<[^>]*>/g," ").replace(/\\s+/g," ")});
      if(o==="led"&&/^(?:pres|govw)$/.test((c.R||{}).t)){const w=c.R.t==="pres"?G.prs:G.gov;INC.push({t:c.R.t,was:HELD[c.R.t==="pres"?"pres":"gov"]===(w&&w.id),f:PDO.map(k=>framed(x,k)).map(z=>z.h+" "+z.b)})}}})()`);
  return run;
}
// an idle legislator may lose the seat early, so more careers are read until there is enough of that office
const LEGS = []; for (let sd = 12, n = 0; sd < 20 && n <= 150; sd++) { LEGS.push(office(sd, "OH", "D", 0, 40)); n += J(LEGS[LEGS.length - 1], "OUTP.filter(x=>x.off===0).length"); }
const TERMS = [...LEGS, office(33, "TX", "R", 1, 40), office(7, "PA", "D", 1, 40), office(18, "GA", "R", 2, 40), office(21, "CA", "D", 2, 24), office(5, "NE", "R", 1, 24), office(9, "FL", "D", -1, 40)];
const ALL = TERMS.flatMap(r => J(r, "OUTP")), INC = TERMS.flatMap(r => J(r, "INC"));
test("no printed story has a blank, a broken value or an empty name, in any office", () => {
  assert.ok(ALL.length > 2500, "stories read: " + ALL.length); for (const o of [0, 1, 2, -1]) assert.ok(ALL.filter(x => x.off === o).length > 150, "office " + o);
  const bad = ALL.filter(x => [x.h, x.b, x.ed].some(t => BROKEN.test(t)) || /[Uu]ndefined|NaN|null|\[object/.test(x.pic)).map(x => `${x.q} ${x.o} [${x.t}] ${x.h} | ${x.b}`); assert.deepEqual(bad.slice(0, 5), []);
});
test("a player's own refused nominees make one proper story, as governor and as president", () => {
  const M = ALL.filter(x => x.t === "mrejn"), g = M.filter(x => x.off === 1), p = M.filter(x => x.off === 2 && !/^State Senate|^Nebraska/.test(x.src)); // while the player is president, the home state’s own governor can be refused nominees too
  assert.ok(g.length >= 3 && p.length >= 3, `governor ${g.length}, president ${p.length}`);
  for (const x of p) { assert.match(x.src, /^(?:U\.S\. )?Senate turns down/); assert.doesNotMatch(x.b, /governor/, x.b); } for (const x of g) assert.match(x.src, /^(?:State Senate|Senate|Nebraska Legislature) turns down/);
  // a second round of refusals names the posts, because the game does not record those names
  const named = g.concat(p).filter(x => x.o === "led" && !/^Earlier choices were refused as well\. The posts: [A-Z]/.test(x.b)); assert.ok(named.length >= 2, "round-ups with names: " + named.length); for (const x of named) assert.match(x.b, /[A-Z][\w’-]+ [A-Z][\w’-]+ \((?:[A-Z][\w’&-]+ ?)/, x.b);
});
test("a leader who is re-elected is never reported as new, and a new one never as re-elected", () => {
  const old = INC.filter(x => x.was), nw = INC.filter(x => !x.was); assert.ok(old.length >= 3 && nw.length >= 3, `re-elected ${old.length}, new ${nw.length}`);
  for (const x of old) for (const f of x.f) assert.doesNotMatch(f, /takes over|[Tt]he new (?:governor|president)|next president|will be governor|takes the governor’s office|is elected President|wins the White House/, f);
  for (const x of nw) for (const f of x.f) assert.doesNotMatch(f, /re-elected|stays|[Ff]our more years|keeps|already holds/, f);
});
test("a new law is told from different angles: what it does and who gains, or what it costs and who voted no", () => {
  const L = ALL.filter(x => x.t === "law"), her = L.filter(x => x.o === "her"), dis = L.filter(x => x.o === "dis"); let n = 0, alike = 0;
  for (const a of her) for (const b of dis.filter(b => b.q === a.q && b.src === a.src)) { n++; const A = sent(a.b), B = sent(b.b); if (B.some(s => A.includes(s))) alike++; }
  assert.ok(n >= 5, "laws in both: " + n); assert.equal(alike, 0); assert.ok(her.some(x => /stands to gain/.test(x.b))); assert.ok(dis.some(x => /a year (?:worse|better) off/.test(x.b))); assert.ok(dis.some(x => /leader in the .+ voted no/.test(x.b)));
  for (const x of L) assert.doesNotMatch(x.b, /Dana Whitfield, the \w+ leader/, x.b);
});

test("a president who loses the popular vote: every candidate is in the drawing and no paper claims a winning margin", () => {
  const b = "Beth Yoder (R) won the presidential race with 283 electoral votes, despite finishing second in the popular vote: 45.1% to 46.7% for Walter Kim (D). Also on the ballot: Opal Dunn (independent) at 8.2%.", h = "2032 presidential election: Republican Beth Yoder wins with 283 electoral votes";
  const r = J(RUNS[0], `(()=>{const f=(b,h)=>PDO.map(o=>{const x={q:"Q8 2099",h,b,f:{P:"Ohio",u:"4.0",pov:"12.0",nu:"4.0",dpt:"110",def:"6.0",hw:"R",hs:"55.0",inc:1}};G.news.unshift(x);PDD.clear();const r=[framed(x,o),pdPicture(x,o)];G.news.shift();PDD.clear();return r});return{a:f(${JSON.stringify(b)},${JSON.stringify(h)}),y:f(${JSON.stringify(b)}.replace("Beth Yoder (R)","You"),"You win the presidential race"),t:f(${JSON.stringify(b)}.replace("46.7","45.1"),${JSON.stringify(h)})}})()`);
  for (const k of ["a", "y"]) for (const [f, pic] of r[k]) { for (const n of ["Walter Kim", "Opal Dunn"]) if (/Share of the vote/.test(pic)) assert.ok(pic.includes(n), n); assert.doesNotMatch(f.h + f.b, /undefined|NaN|beat|margin/); }
  assert.match(r.a[0][1], /Beth Yoder 45\.1%, Walter Kim 46\.7%, Opal Dunn 8\.2%/); assert.match(r.a[2][0].b, /Walter Kim had more of the popular vote, 46\.7% to 45\.1%/); assert.match(r.y[2][0].b, /Dana Whitfield won with 283 electoral votes, but Walter Kim/); assert.match(r.t[2][0].b, /by less than a tenth of a point/);
});
test("a race decided by ranked choice: the drawing shows each candidate's first count once and says what it is", () => {
  const b = "Ann Lee (D) won the U.S. Senate race on ranked-choice transfers. Bob Roe (R) led the first count with 44.0% but fell short of a majority, and once the last-place candidate's ballots were redistributed, Ann Lee (D) finished ahead. First-round results: Bob Roe (R) 44.0%, Ann Lee (D) 41.0% and Cy Poe (independent) 15.0%.";
  const mine = b.replace("Ann Lee (D) won", "You won").replace("Ann Lee (D) finished", "you finished").replace("Ann Lee (D) 41.0%", "you 41.0%");
  const r = J(RUNS[0], `[${JSON.stringify(b)},${JSON.stringify(mine)}].map(b=>{const x={q:"Q8 2099",h:"Ann Lee wins the U.S. Senate race",b,f:{P:"Maine"}};return{g:pdShareG(x),t:PDO.map(o=>{G.news.unshift(x);PDD.clear();const f=framed(x,o);G.news.shift();PDD.clear();return f.h+" "+f.b})}})`);
  assert.match(r[0].g[0], /Bob Roe 44%, Ann Lee 41%, Cy Poe 15%/); assert.match(r[1].g[0], /Bob Roe 44%, Dana Whitfield 41%, Cy Poe 15%/);
  for (const z of r) { assert.match(z.g[1], /First count/); for (const t of z.t) assert.doesNotMatch(t, /undefined|NaN|margin over|beat Bob/); }
});
test("your own race, won or lost: every paper finishes its sentences, uses the right shares, and both candidates are in the drawing", () => {
  const T = { win: "You won the U.S. Senate race with 52.0% of the vote, ahead of Bob Roe (R) at 40.0% and Cy Poe (independent) at 8.0%.", lose: "Bob Roe (R) won the U.S. Senate race with 52.0% of the vote, ahead of you at 40.0% and Cy Poe (independent) at 8.0%. National tide cost you the race, even with incumbency on your side.",
    rwin: "You won the U.S. Senate race on ranked-choice transfers. Bob Roe (R) led the first count with 44.0% but fell short of a majority, and once the last-place candidate's ballots were redistributed, you finished ahead. First-round results: Bob Roe (R) 44.0%, you 41.0% and Cy Poe (independent) 15.0%.",
    rlose: "Bob Roe (R) won the U.S. Senate race on ranked-choice transfers. You led the first count with 44.0% but fell short of a majority, and once the last-place candidate's ballots were redistributed, Bob Roe (R) finished ahead. First-round results: you 44.0%, Bob Roe (R) 41.0% and Cy Poe (independent) 15.0%." };
  const see = (run, b, h) => J(run, `(()=>{const x=${b ? `{q:"Q8 2099",h:${JSON.stringify(h)},b:${JSON.stringify(b)},f:Object.assign({P:"Ohio",u:"4.0",pov:"12.0",res:"$1 billion"})}` : `G.news.find(x=>/^You (win|lose) the/.test(x.h))`};if(!x)return null;${b ? "G.news.unshift(x);" : ""}PDD.clear();const p=PDO.map(o=>framed(x,o)),g=pdShareG(x)[0];${b ? "G.news.shift();" : ""}PDD.clear();return{h:x.h,b:x.b,p,g}})()`);
  const check = r => { const o = r.b.match(/([A-Z][\w’'-]+ [A-Z][\w’'-]+) \(/)[1]; assert.match(r.g, /Dana Whitfield [\d.]+%/); assert.ok(r.g.includes(o), o); for (const f of r.p) { assert.ok(f.b.includes(o), f.b); assert.match(f.b, /[.”]$/); assert.doesNotMatch(f.h + f.b, /undefined|NaN|\b[Yy]ou\b|the opponent|U\.S\.$/); } };
  for (const k in T) { const r = see(RUNS[0], T[k], `You ${k.replace("r", "")} the U.S. Senate race`); check(r); assert.doesNotMatch(r.p.map(f => f.b).join(" "), /in reserve/, "a U.S. senator does not decide the state's reserve"); if (k === "rwin") assert.doesNotMatch(r.p[0].h, /44/, "the rival's share is not the winner's"); if (k === "win") assert.match(r.p[0].h, /52\.0%/); }
  const seen = {}; for (const [sd, st, pt] of [[7, "PA", "R"], [13, "GA", "D"], [14, "GA", "D"], [15, "GA", "D"], [16, "GA", "D"], [17, "GA", "R"], [18, "PA", "D"], [14, "OH", "R"], [11, "MI", "D"], [17, "GA", "D"], [9, "GA", "D"]]) { if (seen.win && seen.lose) break; /* who wins depends on the career, so careers are read until there is one of each */  const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st, pt, sd, nm: "Dana Whitfield", start: "office", age: 45, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[]`); let r = null; for (let i = 0; i < 12 && !r; i++) { run(`if(!G.camp||G.camp.dead)setRun("seat");G.mm=[];if(G.en)enClose();G.inbox=[];tick(1)`); r = see(run); } assert.ok(r, st + " held its election"); check(r); seen[r.h.split(" ")[1]] = 1; }
  assert.deepEqual(Object.keys(seen).sort(), ["lose", "win"], "a real loss and a real win were both read");
});
test("the yearly review: the Ledger has the figures, the Herald pay and prices, the Dispatch taxes and business, all true that quarter", () => {
  let n = 0, up = 0; for (const [st, sd] of [["OH", 5], ["TX", 7], ["WA", 9]]) { const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st, pt: "D", sd, nm: "Dana Whitfield", start: "office", age: 45, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[]`);
    for (let i = 0; i < 12; i++) { const r = J(run, `(()=>{G.mm=[];if(G.en)enClose();G.inbox=[];tick(1);const q=G.news[0].q,x=G.news.find(x=>/in review/.test(x.h)&&x.q===q);if(!x)return null;const s=G.S[G.home],H=s.hist,a=H[H.length-5]||H[0],e=pdRead(x).e,T=pfYear(e,x.f);return{q,b:x.b,f:x.f,T,run:PDO.map(o=>pdCarried(x,o)?framed(x,o):null),g:PDO.map(o=>pdPicture(x,o)),w:s.w,w0:a[1],rv:pfM(s.rv*s.pop),rv0:pfM(a[6]*a[2]),tx:[s.tx.inc,s.tx.sal,s.tx.corp].map(f1),inf:f1(G.n.inf)}})()`);
      if (!r) continue; n++; const { her, dis } = r.T; for (const t of [her, dis]) assert.doesNotMatch(t, /undefined|NaN|null|Infinity|&| {2}/, t);
      assert.equal(r.f.pay, ((r.w / r.w0 - 1) * 100).toFixed(1)); assert.ok(her.includes("$" + (Math.round(r.w * 10) * 100).toLocaleString("en-US")), her); assert.ok(her.includes(r.inf + "% a year"), her);
      const d = r.f.pay - r.f.inf; assert.match(her, d >= .3 ? /buys more than/ : d <= -.3 ? /buys less than/ : /buys about what/); assert.doesNotMatch(her, /tax/);
      assert.ok(dis.includes(r.rv) && (r.rv === r.rv0 || dis.includes(r.rv0)), dis); r.tx.forEach((v, i) => assert.match(dis, +v ? new RegExp(v.replace(".", "\\.") + "%") : new RegExp("no state .*" + ["personal income", "sales", "corporate income"][i] + " tax"))); assert.doesNotMatch(dis, /[Pp]overty|paycheck|[Uu]nemployment/); if (r.f.up || r.f.dn) up++;
      const L = r.run.filter(Boolean).map(f => sent(f.b)); for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) assert.deepEqual(L[i].filter(z => L[k].includes(z)), [], "no sentence in two papers"); } }
  assert.equal(n, 9); assert.ok(up >= 5, "sectors named: " + up);
});
test("a step in the player's own career is told three ways", () => {
  const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:7,nm:"Dana Whitfield",start:"office",age:45,se:"comp"});G.intro=0;MN.on=0`);
  for (const t of ["You became chair of the Education committee", "Your office closed its first constituent case"]) { run(`milestone(${JSON.stringify(t)},${JSON.stringify(t)});PDD.clear()`);
    const T = JSON.parse(run(`JSON.stringify(PDO.map(o=>{const c=pdRead(G.news[0]),w=pdWrite(G.news[0],o);return pdText({...c,w:{[o]:w}},o,w.b,true)}))`)); assert.equal(new Set(T).size, 3, T.join(" | ")); assert.doesNotMatch(T.join(" "), /\b[Yy]ou\b/); }
});
