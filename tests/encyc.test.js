// The encyclopedia (encyc.js): topics are reachable and sorted, and the numbers it teaches are the numbers the game uses.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");
const g = load(); g.run('newGame({st:"OH",pt:"D",sd:6,nm:"Pat",ix:-40,start:"citizen",pri:["edu"],se:"comp"})'); g.run("render=function(){}");
const text = id => g.run(`GT.find(t=>t.id==${JSON.stringify(id)}).h`).replace(/<[^>]+>/g, " ");
test("the encyclopedia adds categories and at least 18 topics, all searchable and grouped by category", () => {
  assert.ok(g.run("GT.length") >= 50, "a real encyclopedia: " + g.run("GT.length"));
  const order = g.run("GCAT.map(c=>c[0])"), cats = g.run("GT.map(t=>t.c)"); let last = -1;
  for (const c of cats) { const i = order.indexOf(c); assert.ok(i >= last, "topics stay grouped by category: " + c); last = i }
  for (const id of ["cit-map", "poll-four", "poll-read", "poll-rate", "proc-count", "proc-example", "cit-ballot"]) assert.match(g.run(`gBodyH(${JSON.stringify(id)})`), /<h2>/);
  g.run('GQ="margin of error"'); assert.match(g.run("gListH()"), /Reading a poll/); g.run('GQ="petition signatures"'); assert.match(g.run("gListH()"), /Ballot access/); g.run('GQ=""');
  assert.equal(g.run("GT.map(t=>t.id).length"), g.run("new Set(GT.map(t=>t.id)).size"), "ids stay unique");
});
test("every worked example is marked and the glossary has the new terms", () => {
  assert.ok(g.run("GT.filter(t=>t.h.includes('class=\"wk\"')).length") >= 10, "worked examples exist");
  const gl = text("gloss"); for (const w of ["Favorability", "Margin of error", "House effect", "Ballot access", "Injunction"]) assert.ok(gl.includes(w), w);
});
test("margin-of-error examples match the polling model", () => {
  const t = text("poll-read"); assert.ok(t.includes("±4.9") && t.includes("±3.1") && t.includes("±2.2") && t.includes("±3.5"));
  assert.equal(g.run("Math.round(196*Math.sqrt(.25/400)*10)/10"), 4.9); assert.equal(g.run("Math.round(196*Math.sqrt(.25/1000)*10)/10"), 3.1);
  assert.equal(g.run("Math.round(196*Math.sqrt(.25/2000)*10)/10"), 2.2); assert.equal(g.run("pwSample().n"), 400); assert.equal(g.run("pwSample().moe"), 4.9);
});
test("race-rating example reproduces the model's band", () => {
  g.run("G.pw=[{k:pwRace().k,you:46,opp:40,und:14},{k:pwRace().k,you:46,opp:40,und:14},{k:pwRace().k,you:46,opp:40,und:14}]");
  assert.equal(g.run("pwRating().w"), "Lean"); assert.match(text("poll-rate"), /Lean/);
  g.run("G.pw=[{k:pwRace().k,you:60,opp:20,und:20}]"); assert.equal(g.run("pwRating().w"), "Likely", "Safe becomes Likely when 20 percent are undecided");
});
test("ballot-access and calendar numbers match the rules in the code", () => {
  assert.equal(g.run("grSigNeed()"), 100); assert.match(text("cit-ballot"), /100 valid petition signatures/);
  const cal = text("elec-cal"); for (const [k, age] of [["ss", 25], ["ush", 25], ["uss", 30], ["gov", 30], ["pres", 35]]) assert.match(g.run(`OFC.${k}.law`), new RegExp(`${age}`));
  assert.match(cal, /minimum age 21/); assert.match(g.run("OFC.seat.law"), /21/); assert.match(g.run("OFC.pres.term"), /Four/);
  g.run("G.n.q=0"); assert.equal(g.run("filingOpen()"), true, "the first quarter of any year is open");
});
