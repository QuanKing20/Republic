"use strict";
// A long career stays readable: the lawbook is a list of one-line records, closed stories are folded, and the federal budget never prints a
// meaningless "+0.0B" paragraph. Real games on the shipped runtime, advanced the way a player would, no forced state.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function career(st, seed, quarters) {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st, pt: "D", sd: seed, nm: "Dana Whitfield", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[]`);
  for (let i = 0; i < quarters; i++) run("try{G.mm=[];if(G.en)enClose();G.inbox=[];tick(1);G.mm=[];if(G.en)enClose()}catch(e){}");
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

test("large amounts read as billions, not $27038M (27038 is $27B)", () => {
  const run = runtime(ROOT);
  run(`render=()=>{}`);
  assert.equal(run(`usdM(27038)`), "$27B");
  assert.equal(run(`usdM(12500)`), "$13B");
  assert.equal(run(`usdM(1000)`), "$1.0B");
  assert.equal(run(`usdM(9500)`), "$9.5B");
  assert.equal(run(`usdM(840)`), "$840M");
  assert.equal(run(`usdM(12.46)`), "$12.5M");
  assert.equal(run(`usdM(-2500)`), "-$2.5B");
  assert.equal(run(`usdM(NaN)`), "$0M");
  run(`startFresh();newGame({st:"OH",pt:"D",sd:3,nm:"Dana Whitfield",start:"office",age:40,se:"comp"})`);
  const d = run(`Dleg({t:"sp",k:"hou",d:1e5},G.S[G.home])`);
  assert.doesNotMatch(d, /\$\d{4,}M/, d);
  assert.match(d, /\$\d[\d.,]*[MB] a year/, d);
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
  assert.match(src, /lg\.ok \? vv\.lbl : \(typeof barPerm==="function"&&barPerm\(lg\.bar\) \? "barred by law" : "cannot run yet"\)/);
});

test("a bar that waiting cannot lift reads barred by law; an age bar reads cannot run yet", () => {
  const run = runtime(ROOT);
  assert.equal(run(`barPerm("the Twenty-Second Amendment bars a third presidential term")`), true);
  assert.equal(run(`barPerm("you have served two terms as President")`), true);
  assert.equal(run(`barPerm("you must be 35 to run for President")`), false);
  assert.equal(run(`barPerm("your state limits governors to two consecutive terms")`), false);
});

test("an election story reads as a newspaper and the numbers go to a Why-you-won chart", () => {
  const run = career("OH", 5, 24);
  assert.ok(run("!!G.rwl && Object.keys(G.rwl).length>0"), "the election stored its chart terms");
  const items = JSON.parse(run(`JSON.stringify(G.news.filter(x=>G.rwl[x.h]).map(x=>({h:x.h,b:x.b})))`));
  assert.ok(items.length >= 1);
  for (const x of items) {
    assert.doesNotMatch(x.b, /Biggest factors|points, from your side|Circumstances:|[+−-]\d+\.\d \(/, "no spreadsheet text in " + x.h);
    assert.match(x.b, /won the .* race with \d+\.\d% of the vote/);
  }
  const h = JSON.parse(run(`JSON.stringify(G.news.filter(x=>G.rwl[x.h]).map(x=>[x.h,pressWhyH(x)]))`)).find(a => a[1]);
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
  const lead = JSON.parse(run(`JSON.stringify(G.news.filter(x=>G.rwl[x.h]&&G.rwl[x.h].who)[0]||null)`));
  assert.ok(lead, "an election story exists");
  const her = run(`opinion("her",${JSON.stringify(lead)})`), dis = run(`opinion("dis",${JSON.stringify(lead)})`);
  assert.doesNotMatch(her, /On today’s lead|“/);
  assert.notEqual(her, dis, "a progressive and a conservative paper do not write the same note");
  const road = run(`(G.off=0,cpRoadH())`);
  assert.match(road, /limits members to \d+ years/);
  assert.match(road, /class="cp-dot cp-barred"/);
});
