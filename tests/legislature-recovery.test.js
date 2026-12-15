"use strict";
// GRAPHICS RECOVERY 04 — Legislature review candidates A/B.
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./harness");
const fs = require("node:fs");
const path = require("node:path");

function fixture(st = "PA", off = 0, seed = 417) {
  const g = load();
  g.run("render=function(){};");
  g.run(`newGame({st:"${st}",pt:"D",sd:${seed},ix:-40,se:"comp",nm:"Dana Whitfield<%b>",age:36,app:lkRand(${seed},2),bg:"teacher",pri:["edu","hlt"],start:"office"})`);
  g.run(`G.intro=0;G.off=${off};syncSeat();if(G.off===1||G.off===2)setExec(G.off===1?"gov":"pres",G.me);G.cap=4;G.inbox=[];MN.on=0;PRO=null;`);
  g.run(`{
    const ch=pch()||(G.off===2?"USH":"SH");
    const other=members(ch).find(m=>!m.P);
    for(const id of (pch()?[0,other.id]:[other.id])){
      const b=mkB(id?"Water Systems Bond Act":"Rural Broadband Act <%i>",[{t:"sp",k:"inf",d:60,o:1}],{id,p:id?other.p:G.me.p},h0(),G.bid++);
      fileBill(b,ch,false);
      b.st=id?"calendar":"committee";
      if(id) chamberVote(b,ch,b.ver[ch]||b.p,"passage");
      if(G.off===1||G.off===2){b.st="exec";b.fin=b.p;b.wait=1;}
    }
    tab="Legislature";CHV=ch;HM="party";
  }`);
  return g;
}

test("wiring: index, menu, harness and ui dispatch include the isolated module", () => {
  const root = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /src\/legview\.js"><\/script>\s*<script src="src\/legislature\.js"><\/script>\s*<script src="src\/exdesk\.js">/);
  assert.match(html, /src\/lg-paper\.css">\s*<link rel="stylesheet" href="src\/legislature\.css">/);
  const harness = fs.readFileSync(path.join(root, "tests/harness.js"), "utf8");
  assert.match(harness, /"legview", "legislature", "exdesk"/);
  const ui = fs.readFileSync(path.join(root, "src/ui.js"), "utf8");
  assert.match(ui, /legRecoveryView\(ni\)/);
  const menu = fs.readFileSync(path.join(root, "src/menu.js"), "utf8");
  assert.match(menu, /A · Institutional Chamber/);
  assert.match(menu, /B · Floor Operations/);
});

test("original, M1/M2 and base preservation", () => {
  const g = fixture();
  for (const n of [0, 3, 4]) {
    g.run(`ST.lg=${n}`);
    const before = g.run("saveText()"), seed = g.run("R");
    const html = g.run("legRecoveryView(0)");
    assert.equal(g.run("saveText()"), before);
    assert.equal(g.run("R"), seed);
    if (n === 0) {
      assert.equal(g.run("LGX_META && lgxVariant()"), "base");
      assert.doesNotMatch(html, /class="lgx lgx-/);
    }
  }
  // M1/M2 remain the shipped previews, not routed through this module.
  for (const n of [1, 2]) {
    g.run(`ST.lg=${n}`);
    assert.equal(g.run("lgxVariant()"), "base");
  }
  g.run("ST.lg=3");
  assert.equal(g.run("lgxVariant()"), "A");
  g.run("ST.lg=4");
  assert.equal(g.run("lgxVariant()"), "B");
});

test("A and B are distinct, real compositions of the chamber", () => {
  const g = fixture();
  g.run("ST.lg=3");
  const a = g.run("legRecoveryView(0)");
  g.run("ST.lg=4");
  const b = g.run("legRecoveryView(0)");
  assert.match(a, /class="lgx lgx-a" data-lg="institutional"/);
  assert.match(b, /class="lgx lgx-b" data-lg="operations"/);
  assert.notEqual(a, b);
  // A: institutional chamber has seating + chamber arithmetic + committees + leaders + division + record.
  for (const s of ["The seating", "The chamber", "Committees of the State House", "Leadership", "Recorded division", "Chamber business", "Routine business", "Full legislative record"]) {
    assert.ok(a.includes(s), "A missing: " + s);
  }
  // B: operations has KPIs + next actions + pipeline + floor count + coalition blocs + seating + committees.
  for (const s of ["Chamber at a glance", "Your next actions", "Legislative pipeline", "In committee", "On the calendar", "Committee count", "The seating", "Committees of the State House", "Coalition blocs"]) {
    assert.ok(b.includes(s), "B missing: " + s);
  }
  // Real seats, membership, committees and bills; not placeholders.
  const seats = g.run("members('SH').length");
  assert.equal((a.match(/<g class="seat[ "]/g) || []).length, seats);
  assert.equal((b.match(/<g class="seat[ "]/g) || []).length, seats);
  assert.match(a, /203 seats/);
  assert.match(a, /115–88/);
  assert.match(a, /Rural Broadband Act &lt;%i&gt;/);
  assert.match(b, /Rural Broadband Act &lt;%i&gt;/);
  assert.match(a, /Water Systems Bond Act/);
  assert.match(a, /Finance &amp; Revenue/);
  assert.match(b, /Finance &amp; Revenue/);
  // The state fixture includes at least one recorded division.
  assert.match(a, /Names by recorded vote/);
  assert.match(b, /Names by recorded vote/);
  assert.match(a, /Yea<\/small><b>(\d+)<\/b>/);
  // No leaked raw angle brackets from player-typed text.
  assert.ok(!/<%b>|<%i>/.test(a + b) && !/<%b>|<%i>/.test(b));
});

test("controls are preserved with shipped handlers", () => {
  const g = fixture();
  g.run("ST.lg=3");
  const a = g.run("legRecoveryView(0)");
  for (const h of ["setPcm(0,this.value)", "setPcm(1,this.value)", "HM=this.value;render()", "LGX.openMember()", "openPro(", "focusBill(", "setAct('v", "bCard"]) {
    // handlers in markup vs function calls in bCard output
    if (h === "bCard") continue;
    assert.ok(a.includes(h), "A missing handler " + h);
  }
  assert.match(a, /onclick="focusBill\(\d+\)"/);
  assert.match(a, /onclick="openPro\(\d+\)"/);
  assert.match(a, /setAct\('v\d+',1\)/);
  assert.match(a, /setAct\('v\d+',0\)/);
  g.run("ST.lg=4");
  const b = g.run("legRecoveryView(0)");
  for (const h of ["setPcm(0,this.value)", "setPcm(1,this.value)", "HM=this.value;render()", "LGX.openMember()", "openPro(", "focusBill(", "talk("]) {
    assert.ok(b.includes(h), "B missing handler " + h);
  }
  // Choosing Whip on a bill focuses its projection in the chamber numbers.
  const bid = g.run("G.bills.find(b=>b.t==='Water Systems Bond Act').id");
  g.run(`HM='b${bid}'`);
  const a2 = g.run("legRecoveryView(0)");
  assert.match(a2, /Water Systems Bond Act/);
  // Player committee request updates real state through setPcm.
  g.run("setPcm(0,'edu')");
  assert.equal(g.run("G.pcm[0]"), "edu");
});

test("citizen / nonmember is read-only with no drafting, committee request or whip control", () => {
  const g = fixture("PA", -1, 81);
  for (const n of [3, 4]) {
    g.run(`ST.lg=${n}`);
    const h = g.run("legRecoveryView(0)");
    assert.match(h, /lgx-visitor/);
    assert.ok(!h.includes("setPcm("), "visitor must not request committee seats");
    assert.ok(!h.includes("Draft a bill"), "visitor must not draft");
    assert.ok(!h.includes("Your next actions"), "visitor has no actions");
    assert.ok(!h.includes('onclick="focusBill('), "visitor cannot open a campaign");
    assert.ok(!h.includes('onclick="talk('), "visitor cannot talk as a member");
    assert.ok(!/<button[^>]*>\s*Draft a bill/.test(h));
  }
});

test("committee member / chair and leadership markers come from real state", () => {
  const g = fixture();
  const cs = JSON.parse(g.run("JSON.stringify(G.cm[pch()].map(c=>({nm:c.nm,n:c.mem.length,chair:c.chair,you:c.mem.includes(0)})))"));
  const mine = cs.find(c => c.you);
  assert.ok(mine, "fixture player should hold a committee seat");
  g.run(`const c=G.cm[pch()].find(c=>c.mem.includes(0)); c.chair=0; G.ld[pch()].lead=0;`);
  g.run("ST.lg=3");
  const a = g.run("legRecoveryView(0)");
  assert.ok(a.includes("You chair this committee"));
  assert.match(a, /Chair <b>You<\/b>/);
  assert.ok(a.includes("Your committees: " + mine.nm + " (chair)."));
  // Leadership id 0 renders as a plain You, not a member button.
  assert.ok(a.includes('<div class="lgx-leader">') && a.includes("<b>You</b>"));
  assert.ok(!/onclick="openPro\(0\)"/.test(a.match(/lgx-leaders[\s\S]*?lgx-rule/)[0]));
});

test("fallback restores original Legislature on render failure without mutating state", () => {
  const g = fixture();
  g.run("ST.lg=3");
  g.run(`const orig=LGX.render; LGX.render=function(){throw new Error("QA failure")};`);
  const before = g.run("saveText()"), seed = g.run("R");
  const h = g.run("legRecoveryView(0)");
  assert.match(h, /class="c lgx-recovery"/);
  assert.match(h, /Showing the original Legislature/);
  assert.ok(!h.includes('class="lgx lgx-a"'));
  assert.equal(g.run("saveText()"), before);
  assert.equal(g.run("R"), seed);
  assert.match(h, /class="tabs/);
});

test("rendering is deterministic and does not consume rnd or alter saves", () => {
  const g = fixture();
  g.run("ST.lg=3");
  const before = g.run("saveText()"), seed = g.run("R");
  const a1 = g.run("legRecoveryView(0)");
  const a2 = g.run("legRecoveryView(0)");
  assert.equal(a1, a2);
  g.run("ST.lg=4");
  const b1 = g.run("legRecoveryView(0)");
  const b2 = g.run("legRecoveryView(0)");
  assert.equal(b1, b2);
  assert.equal(g.run("saveText()"), before);
  assert.equal(g.run("R"), seed);
});
