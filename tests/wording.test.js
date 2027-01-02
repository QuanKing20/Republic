// The papers and the letters say the same kind of thing in different words (desktop-preview/src/wording.js, docs/research/repetition.md).
// New words must never mean new facts: every figure and every name in a reworded line has to come from the line it replaces.
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), root = path.resolve(__dirname, "..");
const c = fs.readFileSync(path.join(root, "candidate-qa/campaign-depth-calibration.cjs"), "utf8"), load = () => new Function("require", "process", c.slice(0, c.indexOf("const root=")) + "\nreturn runtime;")(require, process)(path.join(root, "desktop-preview"));
const g = load(), start = (o = {}) => g(`render=()=>{};startFresh();newGame(${JSON.stringify({ st: "OH", pt: "D", sd: 1, nm: "Avery Reed", start: "office", age: 42, ...o })});G.mm=[]`);
// "(D)" may become "a Democrat", and a seat one party lost is a seat the other gained
const PARTY = /^(?:Democrat|Republican)(?:s|ic)?$/;
// figures in a line
const figs = t => (String(t).match(/\d[\d,]*(?:\.\d+)?/g) || []).map(x => x.replace(/,/g, ""));
const broken = s => /undefined|NaN|\[object|\bthe the\b|\ba a\b|\bof of\b|\bthe The\b|  |[.,;:]{2,}(?<!\.\.\.)| [.,;:]|^\s|\(\)|“”/i.test(s);

test("every reworded line keeps the figures of the line it replaces, over two careers", () => {
  g(`if(!globalThis.__log){globalThis.__log=[];const a=wdSay;wdSay=(t,R,n)=>{for(let k=0;k<24;k++){const r=a(t,R,k);if(r!==t)__log.push([t,r])}return a(t,R,n)}}`);
  for (const [st, pt, sd, role] of [["OH", "D", 1, ""], ["AZ", "R", 4, "pres"]]) {
    start({ st, pt, sd }); if (role) g(`setExec("${role}",G.me,"x");G.off=2;`);
    for (let q = 0; q < 24; q++) g('G.mm=[];G.run="seat";tick(1);if(G.en)enClose();for(const o of PDO)for(const x of pdDay(dt())[o])framed(x,o)');
  }
  const L = JSON.parse(g("JSON.stringify(__log)")); const bad = [], seen = new Set();
  for (const [a, b] of L) { const k = a + b; if (seen.has(k)) continue; seen.add(k);
    const A = new Set(figs(a)); for (const f of figs(b)) if (!A.has(f) && !(+f === +f && [...A].some(x => x + "%" === f))) bad.push(["figure " + f, a, b]);
    for (const w of b.match(/\b[A-Z][a-z]{3,}\b(?=[ ’,.])/g) || []) if (!PARTY.test(w) && !(/^(?:House|Senate|Capitol|Hill)$/.test(w) && /In Congress, \w+ control both chambers/.test(a)) && !a.toLowerCase().includes(w.toLowerCase()) && !new RegExp("(?:^|[.!?:,“] ?|\\n)" + w).test(b)) bad.push(["name " + w, a, b]);
    if (broken(b) && !broken(a)) bad.push(["broken", a, b]); }
  assert.ok(seen.size > 3000, "lines reworded: " + seen.size); assert.deepEqual(bad.slice(0, 12), [], bad.length + " faults");
});
test("the first report of a kind keeps its own words, and the next one does not", () => {
  const r = JSON.parse(g(`JSON.stringify((()=>{const R=[[/^It rained in (.+)\\.$/,["Rain fell on $1.","$1 got wet."]]];return[0,1,2,3].map(n=>wdSay("It rained in Ohio.",R,n))})())`));
  assert.deepEqual(r, ["It rained in Ohio.", "Rain fell on Ohio.", "Ohio got wet.", "It rained in Ohio."]);
});
test("one of a thing is never written as many", () => {
  const all = t => JSON.parse(g(`JSON.stringify([...Array(12).keys()].map(n=>wdSay(${JSON.stringify(t)},WDL,n)))`)).join(" ");
  const one = all("The general election is in Q4, 1 quarter after this one. You get 1 schedule slot a quarter, and the campaign fund holds $0.");
  assert.match(one, /1 quarter from now/); assert.doesNotMatch(one, /\b1 (?:quarters|slots)\b/);
  assert.match(all("The general election is in Q4, 3 quarters after this one."), /3 quarters from now/);
});
test("a name is never taken from the end of the sentence before", () => {
  const t = "Jon Parnell leaves the U.S. Supreme Court at 74. Eric Thornton (D) will name a successor.";
  for (let n = 0; n < 4; n++) assert.match(g(`wdSay(${JSON.stringify(t)},WDP,${n})`), /leaves the U\.S\. Supreme Court at 74\. /);
});
test("an explanation is read once and then waits behind a fold", () => {
  start();
  const [a, b] = JSON.parse(g(`JSON.stringify([1,2].map(n=>{G.inbox=[];post("camp",{key:"k"+n,sub:"info",t:"Seats",body:"Two seats are open. No sitting official is in the way, so this is the best time to move up.",opts:[{id:"a",l:"A"}]});return G.inbox[0]}))`));
  assert.match(a.body, /No sitting official/); assert.ok(!a.past); assert.doesNotMatch(b.body, /No sitting official/); assert.match(b.past, /No sitting official/); assert.match(b.body, /Two seats are open/);
  assert.match(g(`whyPastH(${JSON.stringify(b)})`), /No sitting official/);
});
test("the words survive saving and loading, and careers begun before this read as they did", () => {
  start({ sd: 6 }); for (let q = 0; q < 10; q++) g('G.mm=[];tick(1);if(G.en)enClose()');
  const page = `JSON.stringify(PDO.map(o=>pdDay(dt())[o].map(x=>{const f=framed(x,o);return f.h+f.b})))`, a = g(page), wd = g("JSON.stringify(G.wd)");
  assert.ok(wd.length > 50); g("globalThis.__s=JSON.stringify(saveSnap());loadText(__s)"); assert.equal(g(page), a); assert.equal(g("JSON.stringify(G.wd)"), wd);
  const old = g(`(()=>{const x=JSON.parse(JSON.stringify(G.news[0]));delete x.ser;PDC.clear();return JSON.stringify([wdPick(pdRead(x),"led").old])})()`); assert.match(old, /true|1/);
});
test("bills on one subject take different names, and a law keeps its subject off the agenda whatever it was called", () => {
  start({ sd: 3 }); const N = JSON.parse(g(`JSON.stringify((()=>{const o=[];for(let i=0;i<6;i++){const b=blName({t:"Minimum Wage Act"});G.bills.push({t:b.t,st:"dead",sp:{id:1}});o.push(b.t)}return o})())`));
  assert.equal(new Set(N).size, 6, N.join(", ")); for (const t of N) assert.equal(g(`blBase(${JSON.stringify(t)})`), "Minimum Wage Act");
  const all = JSON.parse(g("JSON.stringify(Object.entries(BLNM).flatMap(([b,L])=>[b,...L]))")); assert.equal(new Set(all).size, all.length, "no two subjects share a name");
  assert.equal(g(`JSON.stringify(BL.map(x=>x[0]).filter(t=>!BLNM[t]))`), "[]");
  g(`h0().laws.push({id:99991,title:"Better Pay Act",st:"active",q:G.n.q,items:[]})`); assert.equal(g(`recentTitles(false).has("Minimum Wage Act")`), true);
});
test("one player does not read the same line over and over", () => {
  // Five 10-year careers on 2027-01-02: 44% of lines were old lines with new names before this work, 13% to 17% after. Two careers here, with room for a world that changes; never raise these to get a change in.
  const { tot } = require("../tools/ailook/career.js").measure(40, [["OH", "D", 1, "office"], ["WI", "D", 3, "governor"]]), pc = k => 100 * tot[k].old / tot[k].n;
  for (const [k, most] of [["letters", 21], ["paper led", 18], ["paper her", 17], ["paper dis", 19]]) { assert.ok(tot[k].n > 400, k + " lines: " + tot[k].n); assert.ok(pc(k) < most, `${k}: ${pc(k).toFixed(1)}% already read`); }
});
test("the plain sentence stays on a letter whose words were changed, and the game asks for that one", () => {
  start({ sd: 9 }); const R = JSON.parse(g(`JSON.stringify([1,2,3,4].map(n=>{const i={id:90000+n,k:"vote",st:"done",t:"x",res:"You decided to vote Yea.",opts:[]};G.inbox=[i];wdSettle();return[i.res,wdPlain(i,"res")]}))`));
  assert.ok(new Set(R.map(r => r[0])).size > 2); for (const r of R) assert.equal(r[1], "You decided to vote Yea.");
  const dir = path.join(root, "desktop-preview/src"), bad = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".js") && f !== "wording.js")) for (const m of fs.readFileSync(path.join(dir, f), "utf8").matchAll(/\/\.test\((?:it|i|x)\.res\b[^)]*\)/g)) bad.push(f + " " + m[0]);
  assert.deepEqual(bad, [], "read an outcome with wdPlain: its words change");
});
test("the letter about open seats names the quarter filing closes, so it is still right when it is read later", () => {
  start({ sd: 5, st: "PA" }); let it; for (let q = 0; q < 8 && !it; q++) { g('G.mm=[];tick(1);if(G.en)enClose()'); it = JSON.parse(g(`JSON.stringify(G.inbox.find(i=>/^open/.test(i.key||""))||null)`)); }
  assert.ok(it, "a notice came"); const due = g("qlab((NEXTY()-2027)*4+filQ(G.home,NEXTY()))"); assert.ok(it.body.includes(due), it.body + " / " + due);
});

test("the record’s shorthand never reaches the finished newspaper line", () => {
  start(); const N = t => g(`wdNews(${JSON.stringify(t)})`);
  assert.equal(N("Judge Alicia Castro strikes down Rent Stabilization Act."), "Judge Alicia Castro strikes down the Rent Stabilization Act.");
  assert.equal(N("Michigan Supreme Court upholds the lender rule in full."), "The Michigan Supreme Court upholds the lender rule in full.");
  assert.equal(N("The Michigan Supreme Court upholds it."), "The Michigan Supreme Court upholds it.");
  assert.equal(N("Rita Collins leaves at 72. The justice was appointed by a D president."), "Rita Collins leaves at 72. The justice was appointed by a Democratic president.");
  assert.equal(g(`wdTidy("0.6 GW of natural gas.")`), "It can supply up to 0.6 GW from natural gas.");
  assert.match(N("The caucus voted 172–55 to keep the leader. Colleagues pointed to the caucus has lost seats on their watch."), /gave the reason: the caucus has lost seats/);
});
test("a court story never prices a school rule in points of business regulation", () => {
  start(); const D = (d, T) => g(`pfDoes(${JSON.stringify(d)},${JSON.stringify(T)},"is meant to")`);
  assert.equal(D("tighten business regulation by 0.1 points (for 4 years)", "The revised class-size and testing standards"), "");
  assert.equal(D("tighten business regulation by 0.6 points (for 4 years)", "The consumer-disclosure rule"), "The consumer-disclosure rule is meant to tighten business regulation for 4 years. ");
});

test("a story that only repeats its headline gets the next fact from the same report", () => {
  start(); const M = (s, b, f) => g(`wdMore(${JSON.stringify(s)},{x:{q:"Q1 2030",h:"h",b:${JSON.stringify(b)},raw:{f:${JSON.stringify(f || {})}}}})`);
  const raw = "Gov. Rose Osborne (R) signs the Spending Discipline Act in Tennessee, 88–44; it trims state programs.";
  assert.match(M("A law that trims state programs passed by 88–44.", raw), /Spending Discipline Act\.$/);
  assert.match(M("On an 88–44 vote the Spending Discipline Act became law.", raw), /Rose Osborne/);
  assert.match(M("The appeals panel upholds the order in full.", "The appeals panel upholds the order in full.", { pl: "the Labor Federation" }), /abor Federation/);
  assert.equal(M("Expect the power bill to rise about 1.1%.", "The commission approved 78% of the 0.17¢ per kWh requested; bills rise about 1.1%."), "Expect the power bill to rise about 1.1%. The company got 78% of what it asked for.");
  const full = "Tennessee trims state programs. The Spending Discipline Act passed 88–44. Gov. Rose Osborne signed it."; assert.equal(M(full, raw), full);
});

test("the names on bills change no career: groups and court stories remember a bill by its subject", () => {
  const play = (o, plain) => { g(`globalThis.__bn=globalThis.__bn||blName;blName=${plain ? "b=>b" : "__bn"}`); start(o); const out = [];
    for (let q = 0; q < 18; q++) out.push(g(`G.mm=[];G.run="seat";tick(1);if(G.en)enClose();[rnd().toFixed(9),G.bid,G.iid,G.inbox.filter(i=>i.k==="grp").length,Object.values(G.S).map(s=>s.u.toFixed(6)+s.laws.length).join()].join("|")`));
    const names = g('JSON.stringify(G.bills.concat(G.done).filter(b=>BLB[b.t]).length)'); g("blName=__bn"); return { out, names: +names }; };
  for (const o of [{ st: "GA", pt: "D", sd: 23 }, { st: "TX", pt: "R", sd: 9 }, { st: "WI", pt: "R", sd: 31 }]) { const a = play(o), b = play(o, 1);
    assert.ok(a.names > 0, "set-up: some bills got a new name"); assert.equal(b.names, 0, "set-up: the comparison has none"); assert.deepEqual(a.out, b.out, `${o.st} ${o.sd}`); }
});
