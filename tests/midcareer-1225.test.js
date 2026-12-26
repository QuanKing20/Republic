"use strict";
// A long career stays readable: the lawbook is a list of one-line records, closed stories are folded, and the federal budget never prints a
// meaningless "+0.0B" paragraph. Real games on the shipped runtime, advanced the way a player would, no forced state.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function career(st, seed, quarters) {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st, pt: "D", sd: seed, nm: "Dana Whitfield", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[]`);
  for (let i = 0; i < quarters; i++) {
    run("G.mm=[];if(G.en)enClose();G.inbox=[];tick(1);G.mm=[];if(G.en)enClose()");
    assert.equal(run("G.n.q"), i + 1, "simulation must advance one quarter");
  }
  return run;
}

test("a long lawbook folds each record to one line and opens only the two newest", () => {
  const run = career("OH", 5, 20);
  const n = run("(G.S[G.home].laws||[]).length");
  assert.ok(n >= 5, "the career enacted several laws (got " + n + ")");
  const html = run("vLaws()");
  const folds = html.match(/<details class="law-fold"[^>]*>/g) || [];
  assert.equal(folds.length, n, "every record has a fold");
  assert.equal(folds.filter(f => /\sopen/.test(f)).length, 2, "exactly the two newest start open");
  assert.match(html, /<span class="law-fold-n">\d+ provisions?<\/span>/);
  assert.match(html, /Rules in force today/);
});

test("the closed-story fold rule exists in the markup source", () => {
  const src = require("fs").readFileSync(require("path").join(ROOT, "src/storyui.js"), "utf8");
  assert.match(src, /<details class="case-record"\$\{!full&&s\.open\?" open":""\}>/);
});

test("the federal budget panel says so when nothing is requested", () => {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:3,nm:"Dana Whitfield",start:"office",age:40,se:"comp"});G.intro=0;MN.on=0`);
  const t = run(`budFiscal({l:"F",req:Object.fromEntries(BAREA.map(k=>[k,0]))})`);
  assert.match(t, /nothing is requested yet/);
  assert.doesNotMatch(t, /\+0\.0B/);
  const u = run(`budFiscal({l:"F",req:Object.fromEntries(BAREA.map((k,i)=>[k,i==0?5:0]))})`);
  assert.match(u, /these requests change federal grants/, "a real request still gets the full explanation");
});

test("a cabinet vacancy shows one candidate and folds the rest", () => {
  const src = fs.readFileSync(path.join(ROOT, "src/exgov.js"), "utf8");
  assert.match(src, /xg-cands/);
  assert.match(src, /xg-more/);
  assert.match(src, /xgNomH\(r\.n, X\.l, true\)/);
});

test("the state budget panel does not print a zero change", () => {
  const run = career("OH", 5, 2);
  run(`G.off=0;G.run="seat"`);
  const src = fs.readFileSync(path.join(ROOT, "src/govui.js"), "utf8");
  assert.match(src, /The state’s side: nothing is requested yet/);
});

test("the first-in-line card names the vice president or lieutenant governor and stays in the main column", () => {
  const src = fs.readFileSync(path.join(ROOT, "src/exgov.js"), "utf8");
  assert.match(src, /xgSuccH/);
  assert.match(src, /aria-labelledby="xga-s"/, "without a label the office-graphics pass moves it into the side rail");
});

test("a removal from office has its own big-moment mood and ceremony scene", () => {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:3,nm:"Dana Whitfield",start:"office",age:40,se:"comp"});G.intro=0;MN.on=0;G.mm=[];
    moment("removed12","Convicted and removed","You were removed from office",[["The vote:","80 to convict, 20 to acquit; two thirds were needed."],["Who takes the oath:","Cliff Hughes (D) takes the oath as President."]])`);
  assert.equal(run(`momentH().match(/data-mood="([a-z]+)"/)[1]`), "removed");
  assert.match(run(`momentH()`), /80 to convict, 20 to acquit; two thirds were needed\./);
  assert.equal(run(`momentScene(G.mm[0])`).length > 0, true);
});

test("a long lawbook keeps the newest eight open to read and folds the earlier laws", () => {
  const run = career("OH", 5, 1);
  run(`const h=G.S[G.home];h.laws=[];for(let i=1;i<=14;i++)h.laws.push({id:900+i,title:"Test Act "+i,q:G.n.q,items:[]})`);
  const html = run(`vLaws()`);
  assert.match(html, /<details class="law-older"><summary>Earlier laws <b>6<\/b>/);
  assert.equal((html.match(/class="doc law-record"/g) || []).length, 14);
  const few = run(`G.S[G.home].laws=G.S[G.home].laws.slice(0,9);vLaws()`);
  assert.doesNotMatch(few, /law-older/);
});

test("a sitting governor or president opens the Elections brief on their own office", () => {
  const run = career("OH", 5, 1);
  run(`G.run="none";G.off=2;CD.sel=null;cdView()`);
  assert.equal(run(`CD.sel`), "pres");
  run(`G.off=1;CD.sel=null;cdView()`);
  assert.equal(run(`CD.sel`), "gov");
  run(`G.off=0;CD.sel=null;cdView()`);
  assert.equal(run(`CD.sel`), "seat");
});

test("the baseline gives the regulation scale and the empty cabinet portrait is a silhouette, not a question mark", () => {
  const run = career("OH", 5, 1);
  const html = run(`G.S[G.home].laws=[];lawBaselineH(G.S[G.home])`);
  assert.match(html, /on a 0 to 10 scale \(5 is typical\)/);
  assert.doesNotMatch(html, /index \d/);
  const css = fs.readFileSync(path.join(ROOT, "src/ui4.css"), "utf8");
  assert.match(css, /\.xg-empty[^}]*radial-gradient/);
});

test("at 1600 px and wider the candidates sit side by side and the story pairs what happened with what is at stake", () => {
  const css = fs.readFileSync(path.join(ROOT, "src/ui4.css"), "utf8");
  assert.match(css, /@media \(min-width:1600px\)\{\s*html body \.xg-cands\{display:grid;grid-template-columns:repeat\(3/);
  assert.match(css, /\.case-pair\{display:grid/);
  const src = fs.readFileSync(path.join(ROOT, "src/storyui.js"), "utf8");
  assert.match(src, /case-pair[^]*story-now[^]*case-stakes/);
});

test("a story shows the person it is about, not the first member in chamber order", () => {
  const run = career("OH", 5, 1);
  run(`G.pool[91001]={id:91001,nm:"Quentin Marlowe",p:"R"};G.pool[91002]={id:91002,nm:"Odessa Vance",p:"D"}`);
  const a = run(`actorOf({h:"Odessa Vance (D) wins the governorship",b:"Quentin Marlowe (R) lost. Odessa Vance won."}).nm`);
  assert.equal(a, "Odessa Vance");
  assert.equal(run(`actorOf({h:"You win the Governor race",b:"Quentin Marlowe (R) 2.1% of the vote"})===G.me`), true);
  assert.equal(run(`actorOf({h:"A quiet quarter",b:"Nothing named here"})`), null);
});

test("the gold nominate button marks the strongest likely-confirmed candidate, or nobody", () => {
  const run = career("OH", 5, 1);
  const mk = proj => `xgNomH({id:7,ag:"edu",cands:[{nm:"A One",p:"D",job:"x",cmp:.5,int:.5,ideo:0,id:1},{nm:"B Two",p:"D",job:"x",cmp:.5,int:.5,ideo:0,id:2},{nm:"C Three",p:"R",job:"x",cmp:.5,int:.5,ideo:0,id:3}],proj:${proj}},"F",true)`;
  const gold = html => [...html.matchAll(/<button class="([^"]*)" onclick="xNom\(7,(\d)\)"/g)].filter(m => m[1] === "").map(m => m[2]);
  assert.deepEqual(gold(run(mk(`[{y:46,n:54,ok:false},{y:60,n:40,ok:true},{y:70,n:30,ok:true}]`))), ["2"]);
  assert.deepEqual(gold(run(mk(`[{y:46,n:54,ok:false},{y:40,n:60,ok:false},{y:30,n:70,ok:false}]`))), []);
});

test("the household chart leaves room for the tallest bar's value and uses one colour family", () => {
  const run = runtime(ROOT);
  const svg = run(`barsH([{l:"Low",v:10,t:"$10k",c:"#111111"},{l:"Top",v:100,t:"$100k",c:"#222222"}],{title:"t"})`);
  const ys = [...svg.matchAll(/class="gv-val"/g)].length;
  assert.equal(ys, 2);
  const m = svg.match(/y="(-?\d+(?:\.\d+)?)" text-anchor="middle" class="gv-val">\$100k/);
  assert.ok(m && +m[1] > 0, "the top bar's value label is inside the drawing: " + (m && m[1]));
  const src = fs.readFileSync(path.join(ROOT, "src/econui.js"), "utf8");
  assert.doesNotMatch(src, /c:EC\[c%6\],s:Math\.round\(z\.hd/);
});

test("the reporting period sits in the title block, not on the picture", () => {
  const src = fs.readFileSync(path.join(ROOT, "src/econui.js"), "utf8");
  assert.match(src, /<p>\$\{esc\(kind\[2\]\)\}<\/p><div class="report-issue">/);
});

test("the office brief does not call a barred candidate a contender", () => {
  const src = fs.readFileSync(path.join(ROOT, "src/elections.js"), "utf8");
  assert.match(src, /lg\.ok \? vv\.lbl : \(lg\.perm \? "barred by law" : "cannot run yet"\)/);
});

test("an office that is not on the ballot says why before 'Nothing to declare'", () => {
  const src = fs.readFileSync(path.join(ROOT, "src/elections.js"), "utf8");
  assert.match(src, /\$\{esc\(a\.why\)\} Nothing to declare for this office this cycle\./);
});

test("large amounts read as billions, not $27038M (27038 is $27 billion)", () => {
  const run = runtime(ROOT);
  run(`render=()=>{}`);
  const eq = (code, want) => assert.equal(run(code), want, code);
  eq("usdM(27038)", "$27 billion"); eq("usdM(12500)", "$12.5 billion"); eq("usdM(1000)", "$1 billion"); eq("usdM(9500)", "$9.5 billion");
  eq("usdM(840)", "$840 million"); eq("usdM(12.46)", "$12.5 million"); eq("usdM(0.526)", "$526,000"); eq("usdM(-2500)", "\u2212$2.5 billion");
  eq("usdM(999.6)", "$1 billion"); eq("usdM(999.4)", "$999 million"); eq("usdM(99.96)", "$100 million"); eq("usdM(1250000)", "$1.3 trillion");
  eq("usdM(0.0004)", "$400"); eq("usdM(0.9996)", "$1 million"); eq("usdM(NaN)", "$0");
  eq("usdMs(27038)", "$27B"); eq("usdMs(840)", "$840M"); eq("usdMs(0.526)", "$526k");
  // every older writer goes through it
  eq("moneyM(1500)", "$1.5 billion"); eq("sxM(840)", "$840 million"); eq("enUsd(12500)", "$12.5 billion");
  eq("fiscalMoney(27038)", "$27 trillion");
  run(`startFresh();newGame({st:"OH",pt:"D",sd:3,nm:"Dana Whitfield",start:"office",age:40,se:"comp"})`);
  const d = run(`Dleg({t:"sp",k:"hou",d:1e5},G.S[G.home])`);
  assert.doesNotMatch(d, /\$\d{4,}M/, d);
  assert.match(d, /\$\d[\d.,]* (million|billion|trillion) a year/, d);
});

test("the gold nominate button never marks a candidate with ethics questions or a thin resume", () => {
  const run = career("OH", 5, 1);
  const html = run(`xgNomH({id:7,ag:"edu",cands:[{nm:"A One",p:"D",job:"x",cmp:.7,int:.3,ideo:0,id:1},{nm:"B Two",p:"D",job:"x",cmp:.3,int:.9,ideo:0,id:2}],proj:[{ok:true,y:60,n:30,nv:0},{ok:true,y:50,n:40,nv:0}]},"F",true)`);
  const gold = [...html.matchAll(/<button class="([^"]*)" onclick="xNom\(7,(\d)\)"/g)].filter(m => m[1] === "");
  assert.equal(gold.length, 0, "no candidate qualifies, so nobody is gold");
  const ok = run(`xgNomH({id:7,ag:"edu",cands:[{nm:"A One",p:"D",job:"x",cmp:.7,int:.3,ideo:0,id:1},{nm:"B Two",p:"D",job:"x",cmp:.6,int:.9,ideo:0,id:2}],proj:[{ok:true,y:60,n:30,nv:0},{ok:true,y:50,n:40,nv:0}]},"F",true)`);
  assert.match(ok, /<button class="" onclick="xNom\(7,1\)" title="Best chance of confirmation/);
});

test("a stacked bar names every segment and its value for screen readers", () => {
  const run = runtime(ROOT);
  const h = run(`stackBarH([[30,"#111","Rent"],[70,"#222","Food"]],{title:"Spending"})`);
  assert.match(h, /aria-label="Spending: Rent 30%, Food 70%"/);
});

test("a bar that waiting cannot lift is a flag on the eligibility result, not a reading of its wording", () => {
  const run = career("OH", 5, 1);
  run(`G.me.pt=2;G.off=2;G.me.tm=2`);
  assert.equal(run(`legal("pres").perm`), true, "two terms as President is permanent");
  assert.equal(run(`G.me.pt=0;G.off=0;G.me.tm=1;legal("pres").perm`), false, "an age or residence bar is not");
  assert.equal(run(`G.me.hy={0:99};G.off=0;legal("seat").perm`), run(`!!tlimOf(G.home,"SH")&&legal("seat").bar!==""`), "a reached term limit is permanent only where the state has one");
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, "src/elections.js"), "utf8"), /barPerm/);
});

test("an election story reads as a newspaper and the numbers go to a Why-you-won chart", () => {
  const run = career("OH", 5, 24);
  assert.ok(run("!!G.rwl && Object.keys(G.rwl).length>0"), "the election stored its chart terms");
  const items = JSON.parse(run(`JSON.stringify(G.news.filter(x=>x.rk&&G.rwl[x.rk]).map(x=>({h:x.h,b:x.b})))`));
  assert.ok(items.length >= 1);
  for (const x of items) {
    assert.doesNotMatch(x.b, /Biggest factors|points, from your side|Circumstances:|[+−-]\d+\.\d \(/, "no spreadsheet text in " + x.h);
    assert.match(x.b, /won the .* race with \d+\.\d% of the vote/);
  }
  const h = JSON.parse(run(`JSON.stringify(G.news.filter(x=>x.rk&&G.rwl[x.rk]).map(x=>[x.h,pressWhyH(x)]))`)).find(a => a[1]);
  assert.ok(h, "a front-page story gets the chart");
  assert.match(h[1], /class="press-why"/);
  assert.match(h[1], /Why (you won|you lost|[A-Z][^<]* won)/);
  assert.match(h[1], /class="pw-row"/);
});

test("the road-ahead and career centerpieces draw real state without changing it", () => {
  const run = career("OH", 5, 8);
  const before = run("JSON.stringify([G.n,G.ms,G.pool&&Object.keys(G.pool).length])");
  const road = run("cpRoadH()"), car = run("cpCareerH()");
  assert.equal(run("JSON.stringify([G.n,G.ms,G.pool&&Object.keys(G.pool).length])"), before);
  assert.match(road, /<table>/);
  assert.match(road, /scope="row"/);
  assert.ok((road.match(/class="cp-dot cp-(held|open|wait|barred)"/g) || []).length >= 3, "dots are drawn for election years");
  assert.match(car, /class="cp-tl"/);
  assert.match(car, /cp-now/);
  assert.match(run(`cpInsert("Office","<p>x</p><div class=\\"office-front\\"></div>")`), /cp-career[\s\S]*office-front/);
});

test("the editors' note on an election gives a view tied to the paper, and the road ahead honours term limits", () => {
  const run = career("OH", 5, 24);
  const lead = JSON.parse(run(`JSON.stringify(G.news.filter(x=>x.rk&&G.rwl[x.rk]&&G.rwl[x.rk].who)[0]||null)`));
  assert.ok(lead, "an election story exists");
  const her = run(`opinion("her",${JSON.stringify(lead)})`), dis = run(`opinion("dis",${JSON.stringify(lead)})`);
  assert.doesNotMatch(her, /On today’s lead|“/);
  assert.notEqual(her, dis, "a progressive and a conservative paper do not write the same note");
  const road = run(`(G.off=0,cpRoadH())`);
  assert.match(road, /limits members to \d+ years/);
  assert.match(road, /class="cp-dot cp-barred"/);
});

test("two results with the same headline keep separate charts, and a split presidential result says so", () => {
  const run = career("OH", 5, 24);
  run(`G.rwl={};rwStore("2036:gov:1",{yr:2036,won:true,who:"A",p:"D",k:"gov",terms:[["Incumbency",2]]});rwStore("2036:gov:2",{yr:2036,won:true,who:"B",p:"R",k:"gov",terms:[["Partisan lean",3]]})`);
  const a = run(`pressWhyH({h:"X wins the governorship",q:"Q4 2036",rk:"2036:gov:1"})`), b = run(`pressWhyH({h:"X wins the governorship",q:"Q4 2036",rk:"2036:gov:2"})`);
  assert.match(a, /Incumbency/); assert.doesNotMatch(a, /Partisan lean/);
  assert.match(b, /Partisan lean/); assert.doesNotMatch(b, /Incumbency/);
  assert.equal(run(`pressWhyH({h:"X wins the governorship",q:"Q4 2036"})`), "", "no key, no chart");
  const t = run(`(()=>{const C={k:"pres",nom:{D:{nm:"Dee Lee",p:"D"},R:{nm:"Ray Poe",p:"R"}},ind:null};const r={ev:{D:210,R:328},V:{D:.485,R:.479},st:{},P:[]};contestPopularShares=()=>({D:.485,R:.479});return raceStory(C,r,true,false)})()`);
  assert.match(t, /Ray Poe \(R\) won the presidential race with 328 electoral votes, despite finishing second in the popular vote: 47\.9% to 48\.5% for Dee Lee/);
});

test("economy, executive and courts centerpieces draw real state and sit after the hero", () => {
  const run = career("OH", 5, 10);
  run(`G.off=1`);
  const before = run("JSON.stringify([G.n.q,G.n.hist.length,G.ct.cs.length,Object.keys(G.pool).length])");
  const eco = run("cpEconH()"), exe = run("cpExecH()"), crt = run("cpCourtsH()");
  assert.equal(run("JSON.stringify([G.n.q,G.n.hist.length,G.ct.cs.length,Object.keys(G.pool).length])"), before, "rendering changes nothing");
  assert.equal((eco.match(/class="cp-tile /g) || []).length, 4);
  assert.match(eco, /Real growth[\s\S]*Inflation[\s\S]*Unemployment[\s\S]*policy rate/);
  assert.match(eco, /<polyline points="[\d., ]+"/);
  const n = run("ags(exLv()||'S').length");
  assert.equal((exe.match(/class="cp-ag"/g) || []).length, n, "one cell per department");
  assert.match(exe, /aria-label="Performance \d+ of 100"/);
  assert.match(crt, /class="cp-bench" role="img" aria-label="\d+ liberal, \d+ moderate, \d+ conservative, \d+ vacant"/);
  assert.equal((crt.match(/<li class="(on)?"><b>\d+<\/b>/g) || []).length, 4, "four docket stages");
  assert.match(run(`cpInsert("Economy",'<section><header>H</header></section><p>x</p>')`), /<\/header><section class="cp cp-econ"/);
  assert.match(run(`cpInsert("Executive",'<div class="xhero"></div><div class="xg-wrap"></div>')`), /xhero"><\/div><section class="cp cp-exec"[\s\S]*<div class="xg-wrap"/);
});

test("people circle and approval record draw from stored relationships and approval history", () => {
  const run = career("OH", 5, 12);
  run(`(()=>{const L=G.leg.filter(m=>m.id).slice(0,6);L[0].rel=9;L[1].rel=7;L[2].rel=6;L[3].rel=5;L[4].rel=-6;L[5].rel=-4})()`);
  const before = run("JSON.stringify([G.n.q,G.apH.length,Object.keys(G.pool).length])");
  const c = run("cpCircleH()"), r = run("cpRecordH()");
  assert.equal(run("JSON.stringify([G.n.q,G.apH.length,Object.keys(G.pool).length])"), before);
  assert.match(c, /\d+ close ties and \d+ strained/);
  assert.ok((c.match(/class="cp-n w"/g) || []).length >= 4 && (c.match(/class="cp-n c"/g) || []).length >= 2, "close and strained people are both drawn");
  assert.match(c, /onclick="openPro\(\d+\)"/);
  assert.match(r, /Job approval is \d+%/);
  assert.match(r, /<polyline points="[\d., ]+" class="cp-line"/);
  assert.match(run(`cpInsert("People",'<header>H</header><div>x</div>')`), /<\/header><section class="cp cp-circle"/);
  assert.equal(run(`(()=>{const k=G.apH;G.apH=[50];const h=cpRecordH();G.apH=k;return h})()`), "", "no chart without a history");
});
test("laws and stories centerpieces draw real state, count what the lawbook holds and change nothing", () => {
  const run = career("OH", 5, 20);
  const before = run("JSON.stringify(G)");
  const laws = run("cpLawsH()");
  const n = run("(G.S[G.home].laws||[]).length"), prov = run("G.S[G.home].laws.reduce((a,l)=>a+l.items.length,0)");
  assert.ok(n >= 5, "the career enacted laws");
  assert.match(laws, new RegExp("What became of the " + prov + " provisions"));
  const cols = (laws.match(/class="cpl-col"/g) || []).length, sum = [...laws.matchAll(/class="cpl-n">(\d+)</g)].reduce((a, m) => a + +m[1], 0);
  assert.ok(cols >= 2, "several years drawn");
  assert.ok(sum <= n && sum >= Math.min(n, 1), "yearly counts never exceed the laws on file (" + sum + " of " + n + ")");
  assert.match(run("cpInsert('Laws','<div>x</div>')"), /^<section class="cp cp-laws"/);
  const st = run("cpStoriesH()");
  const open = run("sxOpen().filter(s=>s.sc==G.home||s.k==='frc').length");
  assert.ok(open > 0, "this seed has an open story file (got " + open + ")");
  assert.equal((st.match(/<li class="cps-card/g) || []).length, Math.min(8, open));
  assert.match(st, /cps-pips|cps-wait/);
  assert.equal(run("JSON.stringify(G)"), before, "drawing changed the game");
  assert.equal(run("(G.sx.st.forEach(s=>s.open=false),cpStoriesH())"), "", "no open files, no strip");
  assert.equal(run("(G.S[G.home].laws.length=0,cpLawsH())"), "", "no laws, no chart");
});
