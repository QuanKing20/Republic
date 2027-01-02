"use strict";
// A President's job approval moves as far as real ones do (docs/research/presidential-reelection.md), and only through what happened.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const game = off => { const g = load(); g.run(`render=()=>{};MN.on=0;newGame({st:"OH",pt:"D",sd:5,nm:"QA",start:"office",age:50});G.intro=0;G.pub=[];G.off=${off}`); return g; };
test("the same news moves a President's approval much further than a governor's or a legislator's", () => {
  for (const off of [0, 1, 4]) { const g = game(off); g.run('pub("law",-4,"a bad law")'); assert.equal(g.run("appr()"), 46, "office " + off); }
  const g = game(2); g.run('pub("law",-4,"a bad law")'); assert.equal(g.run("appr()"), 42);
});
test("with no news a President stands at 50, and entries from before the presidency keep their size", () => {
  const g = game(1); g.run('pub("law",4,"a good law");G.off=2'); assert.equal(g.run("appr()"), 54);
  assert.equal(game(2).run("appr()"), 50);
});
test("an ethics case counts the same for whoever committed it", () => {
  const s = off => { const g = game(off); g.run('pub("ethics",-3,"a finding")'); return g.run("ethicsStanding()"); };
  assert.equal(s(1), -3); assert.ok(Math.abs(s(2) + 3) < .01, "" + s(2));
});
test("two years of a deep slump leave a President near the lowest real standing, and a boom near the highest", () => {
  const run = m => { const g = game(2); return g.run(`(()=>{for(let i=0;i<8;i++){G.n.q++;G.n.mood=${m};econAppr()}return appr()})()`); };
  const lo = run(-2), hi = run(2); assert.ok(lo >= 18 && lo <= 40, "slump " + lo); assert.ok(hi >= 60 && hi <= 82, "boom " + hi);
});
test("a President is told what moved approval, on the Office page and in the quarter report, and showing it changes nothing", () => {
  const g = game(2); g.run('G.apH=[50,50];G.n.q=5;pub("law",.2,"A small thing");pub("crisis",-2.4,"Relief <b>came</b> late");pub("law",1.5,"A good law");G.n.q=6;pub("ethics",-2,"A secretary took gifts");G.apH.push(Math.round(appr()));G.apH.shift()');
  const b = g.run("saveText()"), t = g.run("officeSituation()");
  assert.match(t, /Approval fell \d+ points, mostly because of this: Relief <b>came<\/b> late; A secretary took gifts\./); assert.doesNotMatch(t, /good law|small thing/);
  g.run('pub("law",-2.2,"You vetoed the farm bill")'); assert.match(g.run("officeSituation()"), /mostly because you vetoed the farm bill, and because of this: Relief <b>came<\/b> late\./);
  g.run('G.apH=[50,51]'); assert.doesNotMatch(g.run("officeSituation()"), /Approval/);
  g.run('G.apH=[50,38]'); assert.doesNotMatch(g.run("officeHeaderH()"), /<b>came/);
  g.run('G.apH=[50,50]'); const s0 = '{...qrSnap(),q:4,ap:60}'; const r = JSON.parse(g.run(`JSON.stringify(qrBuild(${s0},1,0,[],"").rows[0])`)); assert.match(r.why, /^Mostly: /);
  assert.ok(b.length > 1000);
});
// Gallup's lowest reading for any President: 22%, Truman, 9 to 14 February 1952 (news.gallup.com/poll/23302, opened 2026-12-28).
test("however bad the news, a President keeps about the lowest approval a real one has had, and worse news still shows", () => {
  const at = (off, w) => { const g = game(off); g.run(`G.pub=[{q:G.n.q,k:"law",w:${w},t:"x"}]`); return g.run("appr()"); };
  for (const w of [-45, -100, -400]) { const a = at(2, w); assert.ok(a >= 20 && a <= 22, w + ": " + a); }
  assert.ok(at(2, -20) > at(2, -26) && at(2, -26) > at(2, -34), "each loss still costs"); assert.equal(at(2, -15), 35); assert.equal(at(2, -10), 40);
  assert.equal(at(1, -45), 5, "governors are not changed");
});
test("the presidency's requirements keep the capitals in U.S. and never read 'not yet of 0'", () => {
  const g = game(0); g.run('G.run="none"'); const t = g.run('(viab("pres").items||[]).map(i=>reqSay(i.t)).join("|")'); assert.match(t, /governor or U\.S\. senator/);
  const h = g.run("G.off=1;setExec(\"gov\",G.me);G.run=\"pres\";G.camp=buildContest(\"pres\",calNext(\"pres\")||2028);pollWatchH(\"pres\")"); assert.doesNotMatch(h, /u\.s\. senator|of 0\b/); assert.match(h, /governor or U\.S\. senator/);
});
// Highest approval in the June or at the last reading before a President's own election, 1948 to 2012: 74%, Johnson, June 1964 (news.gallup.com/poll/311825, opened 2026-12-29).
test("the higher a President's approval already is, the less good news adds, and it never passes the best a real one took into an election by more than a point", () => {
  const at = (off, w) => { const g = game(off); g.run(`G.pub=[{q:G.n.q,k:"law",w:${w},t:"x"}]`); return g.run("appr()"); };
  assert.equal(at(2, 5), 55); assert.equal(at(2, 3), 53);
  assert.ok(at(2, 15) > at(2, 10) && at(2, 25) > at(2, 15), "good news still adds"); assert.ok(at(2, 25) - at(2, 15) < at(2, 15) - at(2, 5), "but less each time");
  for (const w of [45, 100, 400]) { const a = at(2, w); assert.ok(a >= 70 && a <= 75, w + ": " + a); }
  assert.equal(at(1, 25), 75, "a governor's is not changed"); assert.equal(at(0, 40), 90, "nor a legislator's");
});
test("an order struck down in court costs a President a quarter of what it costs a governor before the multiplier", () => {
  const hit = off => { const g = game(off); g.run(`G.pub=[];exInit();G.ex.ord.push({id:991,l:${off === 2 ? '"F"' : '"S"'},by:0,nm:"Test order",st:"active",ag:null});ctClose({id:992,src:"order",ord:991,provs:[{}],tot:1,lvl:"trial",hist:[]},[0])`); return g.run('G.pub.find(p=>p.k==="court").w'); };
  assert.equal(hit(1), -2.2); assert.equal(hit(2), +(-0.55 * game(2).run("PRESW")).toFixed(2));
});
test("a career saved under the old setting keeps the size of everything that already happened", () => {
  const g = game(2); g.run('syncSeat();setExec("pres",G.me);G.pub=[{q:G.n.q,k:"law",w:-7,t:"old law",m:3.5},{q:G.n.q,k:"ethics",w:-10.5,t:"old finding",m:3.5}]'); const before = g.run("JSON.stringify(G.pub)");
  assert.ok(g.run("loadText(saveText())")); assert.equal(g.run("JSON.stringify(G.pub)"), before); assert.ok(Math.abs(g.run("ethicsStanding()") + 3) < .01);
});
test("the second-term measurement lets a President serve a full term before the vote", () => {
  const { secondTerm, FULL_TERM } = require("../tools/qa/play/second-terms"); assert.equal(FULL_TERM, 16);
  const r = secondTerm(load, 1, "none"); assert.ok(r, "the career reached the presidency"); assert.equal(r.quarters, FULL_TERM); assert.equal(r.byQ.length, FULL_TERM);
  // the vote is the one held in the last of those quarters
  assert.equal(r.voteQ % 16, 6, "a presidential election quarter");
});
