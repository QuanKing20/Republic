"use strict";
// A sitting official is a candidate by default, so Office must warn while there is still time to raise money (first-hour playtest:
// the player reached election night with $0 and nothing on screen had mentioned it).
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const fresh = (o = {}) => { const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st: "OH", pt: "D", sd: 5, nm: "Dana Whitfield", start: "office", age: 40, se: "comp", ...o })});G.intro=0;MN.on=0;G.inbox=[]`); return run; };
const text = h => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
test("the card appears six quarters out with the date, cash against the cost of the race, and a raise-money button; it is quiet earlier", () => {
  const run = fresh();
  assert.equal(run("electionPrep()"), null, "seven quarters out is too early to nag");
  run("G.n.q=1");
  const E = JSON.parse(run("JSON.stringify(electionPrep())"));
  assert.equal(E.yr, 2028); assert.equal(E.qs, 6); assert.equal(E.have, 0); assert.equal(E.well, 144, "the game's own well-funded line for a state House seat");
  const h = text(run("officeElectionH()"));
  assert.match(h, /Election day November 7, 2028/); assert.match(h, /6 quarters away/); assert.ok(h.includes("costs about " + run("usdM(mreal('seat', G.home) / 1000)")), "the cost is the average winning campaign from the real cost curve: " + h.slice(0, 220)); assert.match(h, /You have \$0/);
  assert.match(h, /about 7 slots/); assert.match(run("officeElectionH()"), /onclick="fund\(\)"/); assert.match(h, /Raise money \(1 slot\)/);
  assert.match(run("vOf()"), /office-election/, "it sits on the Office desk");
});
test("raising money closes the gap, and the card goes quiet once the campaign is funded", () => {
  const run = fresh(); run("G.n.q=3");
  const before = +run("electionPrep().slots"); run("G.cash=70");
  assert.ok(+run("electionPrep().slots") < before, "fewer slots needed with money in hand");
  run("G.cash=144"); assert.equal(run("electionPrep()"), null); assert.equal(run("officeElectionH()"), "");
});
test("the warning is quiet for someone who sits the election out or who is barred", () => {
  const run = fresh(); run("G.n.q=3");
  assert.ok(run("electionPrep()"));
  run("G.me.nr={yr:2028,q:3}"); assert.equal(run("electionPrep()"), null, "sitting out is a decision on the record");
  run("delete G.me.nr;G.camp=G.camp||{};G.camp.dead=1"); assert.equal(run("electionPrep()"), null, "a dead campaign (missed filing) has nothing to fund");
});
test("the forecast uses no random numbers and does not change the game", () => {
  const run = fresh(); run("G.n.q=3"); const r0 = run("R"), s0 = run("JSON.stringify(G)");
  run("electionPrep();officeElectionH();vOf()"); assert.equal(run("R"), r0); assert.equal(run("JSON.stringify(G)"), s0);
});
test("every elected office is covered: governor and President get the card too, priced to their own race", () => {
  for (const [off, key, q] of [[1, "gov", 11], [2, "pres", 3]]) {
    const run = fresh({ age: 50 }); run(`G.off=${off};G.run="seat";G.n.q=${q}`);
    const e = JSON.parse(run("JSON.stringify(electionPrep())")); assert.ok(e, "office " + off + " gets a forecast");
    assert.equal(e.key, key); assert.ok(e.qs >= 1 && e.qs <= 6);
    assert.match(text(run("officeElectionH()")), new RegExp("average winning campaign for " + (off === 1 ? "Governor" : "President")));
  }
  const pres = fresh({ age: 50 }); pres('G.off=2;G.run="seat";G.n.q=3');
  assert.ok(+pres("electionPrep().well") > +pres("electionPrep().per") * 5, "a presidential race takes many fundraising slots, not one");
});
test("when the state has its own filing calendar the card says when filing closes, and says so once it has", () => {
  const run = fresh(); run("G.n.q=1");
  const real = JSON.parse(run("JSON.stringify(electionPrep().fil)"));
  assert.ok(real && real.open === true && typeof real.left === "number" && /^[A-Z][a-z]+ \d{1,2}, \d{4}$/.test(real.txt), "with the state's own filing calendar (FEC table) the card states the deadline: " + JSON.stringify(real));
  run(`globalThis.filTxt=(st,y)=>"December 8, "+(y-1);globalThis.filingOpen=()=>true;globalThis.filingLeft=()=>2`);
  assert.match(text(run("officeElectionH()")), /Filing closes December 8, 2027, 2 quarters from now\./);
  run("globalThis.filingLeft=()=>0"); assert.match(text(run("officeElectionH()")), /Filing closes December 8, 2027, this quarter\./);
  run("globalThis.filingOpen=()=>false"); assert.match(text(run("officeElectionH()")), /The filing deadline for this election has passed\./);
  assert.doesNotMatch(text(run("officeElectionH()")), /Filing closes/);
});
test("with the real money layer the card names the average winning campaign, not a flat well-funded figure", () => {
  const run = fresh(); run("G.n.q=1");
  run(`globalThis.mny=(x,k,st)=>"R$"+Math.round(x)+k+st;globalThis.mreal=(k,st)=>789`);
  const h = text(run("officeElectionH()"));
  assert.match(h, /The average winning campaign for .* costs about \$789,000/); assert.doesNotMatch(h, /well-funded/);
  assert.match(h, /You have R\$0seatOH/, "the player's cash still goes through mny");
});

test("in the full game the card prices the race from the real cost curve (average winning campaign, scaled to the state)", () => {
  const run = fresh({ real: 1 }); run("G.n.q=1");
  const want = run("usdM(mreal('seat',G.home)/1000)"), h = text(run("officeElectionH()"));
  assert.ok(h.includes("The average winning campaign for State House of Representatives costs about " + want), "card shows " + want + ": " + h.slice(0, 200));
  assert.ok(/\$\d/.test(want) && !/well-funded/.test(h));
});
