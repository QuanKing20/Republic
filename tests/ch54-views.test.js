"use strict";
// CH54: Elections race views (src/raceview.js) and Office desk views (src/deskview.js). Preview-only overlays that must
// leave the shipped screens as the default, only read the model while drawing, and offer real handlers.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const mk = (q = 3, setup = "") => {
  const g = newGame("OH", "D", 21);
  g.run("render=function(){};G.intro=0;");
  g.run(`for(let i=0;i<${q};i++)tick(1)`);
  if (setup) g.run(setup);
  g.run("G.en=null");
  return g;
};
const state = g => g.run("JSON.stringify([G,R,DR])");

test("both previews are off by default and pick the shipped screens", () => {
  const g = mk();
  assert.equal(g.run("rkOn()"), 0);
  assert.equal(g.run("dkOn()"), 0);
  assert.equal(g.run("rkPick(vE)===vE"), true);
  assert.equal(g.run("dkPick(vOf)===vOf"), true);
  g.run("ST.elx=2;ST.ofx=3");
  assert.equal(g.run("rkPick(vE)===vE"), false);
  assert.equal(g.run("dkPick(vOf)===vOf"), false);
  g.run("ST.elx=0;ST.ofx=0");
  assert.equal(g.run("rkPick(vE)===vE&&dkPick(vOf)===vOf"), true);
});

for (const [role, setup] of [["legislator", ""], ["governor", "G.off=1;syncSeat();setExec('gov',G.me)"], ["president running", "G.off=2;syncSeat();setExec('pres',G.me);setRun('pres')"]]) {
  for (const v of [1, 2, 3]) {
    test(`Elections variant ${v} draws real race data, reads only and is deterministic (${role})`, () => {
      const g = mk(3, setup);
      assert.equal(g.run("!!G.camp"), true, "scenario must have a live race");
      g.run(`ST.elx=${v}`);
      const before = state(g), a = g.run("rkRoot(ST.elx)"), b = g.run("rkRoot(ST.elx)");
      assert.equal(a, b);
      assert.equal(state(g), before, "drawing changed the game state");
      assert.ok(a.includes(`data-rk="${v}"`));
      assert.ok(a.includes(g.run("KN[G.camp.k]")), "race name is on the screen");
      assert.match(a, /onclick="fund\(\)"/);
      assert.match(a, /adBuy\('rec',0\)/);
      if (g.run("G.camp.k==='pres'") && v === 3) assert.match(a, /class="rk-tile /, "electoral tiles come from state polling");
      else assert.doesNotMatch(a, /class="rk-tile /);
    });
  }
}

test("Elections tiles only appear for a presidential race", () => {
  const g = mk(3);
  g.run("ST.elx=3");
  assert.equal(g.run("G.camp.k"), "seat");
  assert.doesNotMatch(g.run("rkRoot(3)"), /rk-tiles/);
});

test("Elections with no race shows the filing facts and the real declare flow", () => {
  const g = mk(3, "G.camp=null;G.run='none'");
  for (const v of [1, 2, 3]) {
    const h = g.run(`rkRoot(${v})`);
    assert.match(h, /rk-none/);
    assert.match(h, /not on the ballot|Filing for|sit out/i);
  }
});

for (const [role, setup] of [["legislator", ""], ["governor", "G.off=1;syncSeat();setExec('gov',G.me)"], ["former officeholder", "G.off=-1;G.me.cit=0;G.me.held=1;G.bud=0;G.stf=0;syncSeat()"]]) {
  for (const v of [1, 2, 3]) {
    test(`Office variant ${v} reads only and carries the real decisions (${role})`, () => {
      const g = mk(5, setup);
      g.run(`ST.ofx=${v}`);
      const before = state(g), a = g.run("dkRoot(ST.ofx)"), b = g.run("dkRoot(ST.ofx)");
      assert.equal(a, b);
      assert.equal(state(g), before, "drawing changed the game state");
      assert.ok(a.includes(`data-dk="${v}"`));
      const open = g.run("officeWork().total");
      if (open && v !== 1) assert.match(a, /inboxAct\(\d+,'/, "an open request must offer its real answer buttons");
      assert.match(a, new RegExp(g.run("esc(G.me.nm)")));
    });
  }
}

test("Office triage selects the item that is on screen and survives a decision", () => {
  const g = mk(2);
  g.run("ST.ofx=1;DKS=null");
  const h = g.run("dkRoot(1)"), ids = [...h.matchAll(/dkSel\('([^']+)'\)/g)].map(m => m[1]);
  assert.ok(ids.length >= 1, "the sparse legislator has waiting items");
  assert.equal(g.run("DKS"), ids[0], "the first item is selected by default");
  g.run(`DKS='${ids[ids.length - 1]}'`);
  assert.ok(g.run("dkRoot(1)").includes(`aria-pressed="true" onclick="dkSel('${ids[ids.length - 1]}')"`));
  g.run("DKS='gone'");
  g.run("dkRoot(1)");
  assert.equal(g.run("DKS"), ids[0], "a stale selection falls back to the first item");
});

test("a citizen keeps the shipped Office desk", () => {
  const g = newGame("OH", "D", 21);
  g.run("render=function(){};G.off=-1;G.me.cit=1;G.me.held=0;ST.ofx=2");
  assert.equal(g.run("dkPick(vOf)===vOf"), true);
});
