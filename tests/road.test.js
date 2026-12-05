"use strict";
// The road to a race: eligibility, ballot access, filing window and slots in one honest estimate (read-only, never easier).
const test = require("node:test"), assert = require("node:assert/strict");
const { load } = require("./harness");
const citizen = (age = 34, seed = 11) => { const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:${seed},start:"citizen",se:"comp",nm:"Road Test",age:${age},bg:"teacher",pri:["edu"]});render=function(){}`); return g; };
const R = (g, k = "seat") => JSON.parse(g.run(`JSON.stringify(roadOf(${JSON.stringify(k)}))`));

test("a new citizen sees every requirement with a cost in slots or focused quarters, the filing deadline and a next step", () => {
  const g = citizen(), r = R(g);
  assert.ok(["thin", "go", "wait"].includes(r.kind), r.kind); assert.equal(r.yr, 2028); assert.equal(r.qLeft, 5); assert.equal(r.slots, 20);
  const t = r.rows.map(x => x.t); for (const need of ["Ballot access", "Name recognition", "Volunteer organization", "Party colleagues who back you", "Campaign funds"]) assert.ok(t.includes(need), need);
  const ba = r.rows.find(x => x.t == "Ballot access"); assert.equal(ba.ok, false); assert.ok(ba.slots >= 3 && ba.slots <= 5, "100 signatures at about 33 a slot: " + ba.slots); assert.match(ba.note, /signatures/);
  assert.ok(r.rows.filter(x => !x.ok && x.t != "Ballot access").every(x => x.q >= 1 && x.q <= 12), "every gap has a forecast in quarters");
  assert.match(r.next, /knock doors/); assert.match(r.next, /signatures/); assert.match(r.line, /March 2028/);
  const h = g.run("roadH('seat')"); assert.match(h, /Name recognition/); assert.match(h, /focused quarter/); assert.match(h, /closes at the end of March 2028/);
});
test("the road is read-only: computing and drawing it neither changes the game nor draws a random number", () => {
  const g = citizen(); const before = g.run("saveText()"), rnd0 = g.run("R");
  g.run("roadOf('seat');roadOf('gov');roadH('seat');roadH('ush');vCit();cdView()"); assert.equal(g.run("saveText()"), before); assert.equal(g.run("R"), rnd0);
});
test("the forecast follows real play: doing the four base-building choices each quarter reaches name recognition, organization and money within the quarters it gave", () => {
  const g = citizen(), r0 = R(g), qf = t => r0.rows.find(x => x.t == t).q, got = {};
  for (let q = 1; q <= 8; q++) {
    g.run(`(()=>{for(const id of ["door","meet","party","fund"]){const s=G.sx.st.find(x=>x.k=="out"&&x.open&&x.pend);if(!s)continue;const a=sxAskOf(s),o=a&&a.opts.find(x=>x.id==id&&!x.lock);if(o)sxDo(s.id,id)}})()`); g.run("G.inbox=[];tick(1)");
    const s = JSON.parse(g.run("JSON.stringify({nid:pwNid(),org:oo().org,cash:G.cash,al:ooStand().al})"));
    if (got.nid == null && s.nid >= 25) got.nid = q; if (got.org == null && s.org >= 6) got.org = q; if (got.cash == null && s.cash >= 10) got.cash = q; if (got.al == null && s.al >= 3) got.al = q;
  }
  assert.ok(got.nid && got.nid <= qf("Name recognition") + 1, `name recognition ${got.nid} vs forecast ${qf("Name recognition")}`);
  assert.ok(got.org && got.org <= qf("Volunteer organization") + 1, `organization ${got.org} vs ${qf("Volunteer organization")}`);
  assert.ok(got.cash && got.cash <= qf("Campaign funds") + 1, `money ${got.cash} vs ${qf("Campaign funds")}`);
  assert.ok(!got.al, "routine work alone really does not reach three backers in eight quarters");
  assert.ok(qf("Party colleagues who back you") >= 8, "and the forecast says so instead of promising it: " + qf("Party colleagues who back you"));
});
test("a closed window, a legal bar and a signature petition are reported as what they are", () => {
  const young = citizen(); young.run("G.me.age0=19;G.yrs=0"); const ry = R(young); assert.equal(ry.kind, "blocked"); assert.match(ry.line, /must be 21/);
  const g = citizen(); g.run("for(let i=0;i<5;i++){G.inbox=[];tick(1)}"); const rc = R(g); assert.equal(rc.kind, "closed"); assert.match(rc.line, /closed/);
  const h = citizen(); h.run("G.me.gr={sig:100};G.cash=30"); const rh = R(h); assert.equal(rh.rows.find(x => x.t == "Ballot access").ok, true);
});
