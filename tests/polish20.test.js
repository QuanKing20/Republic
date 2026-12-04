// Polish pass: varied, direction-aware objections; crew panel facts.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness.js");
test("members who object on ideology give varied, direction-aware reasons", () => {
  const g = load(); g.run("newGame({st:'AL',pt:'R',sd:'21',se:'comp',nm:'T',ix:-40,start:'office',pri:['edu']})"); g.run("render=function(){}");
  g.run("TXT='Title: Road Act\\nSpend $150 million on roads. Raise sales tax by 0.2 points.';dfSplit();G.cap=3;an();intro()");
  const T = g.run("(()=>{const b=G.bills.find(x=>x.sp.id==0);const P=b.ver[b.ch]||b.p;return members('SH').filter(m=>!m.P).map(m=>({t:objOf(m,b,P).txt,k:objOf(m,b,P).k,l:bv(b,P).i<m.ideo}))})()");
  const ideo = T.filter(x => x.k == "ideo"); assert.ok(ideo.length >= 8, "plenty of ideological objections: " + ideo.length);
  assert.ok(new Set(ideo.map(x => x.t)).size >= 4, "at least four distinct phrasings");
  assert.ok(ideo.every(x => !/simply goes further/.test(x.t)), "the old canned line is gone");
  assert.ok(ideo.filter(x => !x.l).every(x => !/goes further|expand government|more than my district/.test(x.t)), "a member to the left of the bill never says it goes too far");
});
test("the crew panel offers named candidates with a button that hires them", () => {
  const g = load(); g.run("newGame({st:'OH',pt:'D',sd:21,nm:'T',ix:-40,start:'organizer',pri:['edu'],se:'comp'});render=function(){};oo().org=9;tick(1)");
  const h = g.run("crewH()"); assert.match(h, /Offers to lead a program/); assert.match(h, /crewHire\(\d+\)/); assert.doesNotMatch(h, /Opens when your volunteer organization/);
  const id = g.run("G.me.crew.cd.l[0].m.id"); g.run(`G.cap=3;crewHire(${id})`); assert.equal(g.run("G.me.crew.ld.length"), 1); assert.equal(g.run("G.me.crew.ld[0].m.id"), id);
});
test("the first-day briefing closes once the player advances a quarter", () => {
  const g = load(); g.run("newGame({st:'AL',pt:'R',sd:'21',se:'comp',nm:'T',ix:-40,start:'office',pri:['edu']})"); g.run("render=function(){}");
  assert.equal(g.run("G.intro"), 1, "a new office career opens with the briefing");
  g.run("nq(1)");
  assert.ok(!g.run("G.intro"), "advancing a quarter closes the briefing");
});
