"use strict";
// A governor's lawsuit decision belongs to the state court page. The federal page must not offer it (found in the Courts/Justice
// integration review: the earlier Courts screen listed every open court decision under "Your decisions" on both pages).
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness.js");

function governorWithStateCase() {
  const g = newGame("OH", "D", 5);
  g.run("render=function(){};G.intro=0;G.plat=['edu','hlt'];G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec('gov',G.me);CTC=null");
  for (let q = 0; q < 30; q++) {
    g.run("tick(1)");
    if (g.run("openI().some(i=>i.k=='exec'&&/^ct|^Lawsuit|^Appeal/.test(i.sub||'')&&(G.ct.cs.find(c=>c.id==i.cid)||{}).lv==='S')")) return g;
  }
  assert.fail("this seed produces a state lawsuit decision within 30 quarters");
}
const cards = (h) => (h.match(/class="c court-decisions"/g) || []).length;

test("the state lawsuit decision appears on the state court page only", () => {
  const g = governorWithStateCase();
  assert.equal(g.run("exLv()"), "S", "the player is governor");
  const id = g.run("openI().find(i=>i.k=='exec'&&/^ct|^Lawsuit|^Appeal/.test(i.sub||''))").cid;
  assert.ok(id != null, "the decision names its case");
  g.run("CTV='S'");
  assert.equal(cards(g.run("vCt()")), 1, "state page lists the decision");
  g.run("CTV='F'");
  assert.equal(cards(g.run("vCt()")), 0, "federal page does not list a state case's decision");
});

test("negative control: the unfiltered list (the old behaviour) would have shown it on the federal page", () => {
  const g = governorWithStateCase();
  g.run("CTV='F'");
  const unfiltered = g.run("openI().filter(i=>i.k=='exec'&&/^ct|^Lawsuit|^Appeal/.test(i.sub||'')).length");
  assert.ok(unfiltered >= 1, "an open court decision exists that the old filter let through");
  assert.equal(cards(g.run("vCt()")), 0, "the port filters it out");
});
