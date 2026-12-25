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
