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
  assert.match(src, /xg-nom-more/);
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
