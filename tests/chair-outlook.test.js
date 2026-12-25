"use strict";
// The final check before filing says whether the committee chair would hear the bill today, using the chair's own test, without changing the game.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const J = (g, c) => JSON.parse(g.run(`JSON.stringify(${c})`));
const game = () => { const g = load(); g.run('newGame({st:"OH",pt:"D",sd:33,nm:"Outlook QA",start:"office",age:41,se:"comp"});G.intro=0;MN.on=0;render=function(){}'); return g; };
const TXT = ["Spend $120 million on schools. Raise sales tax by 0.2 points.", "Cut income tax by 0.5 points.", "Increase the minimum wage by $1.", "Spend $80 million on roads."];
test("the outlook matches what the chair then does, and reading it changes nothing", () => {
  const g = game();
  const r = J(g, `(()=>{const out=[];const T=${JSON.stringify(TXT)};for(const t of T){const P=parse(t,G.S[G.home],false).P,ch=pch();const bid0=G.bid,r0=rnd();rnd.s&&0;
    const o=chairOutlook(P,ch,"Probe Act");const same=G.bid===bid0;
    const b=mkB("Probe Act "+out.length,JSON.parse(JSON.stringify(P)),{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);const C=cmte(ch,b.cm),chair=who(C.chair);
    out.push({said:o&&o.ok,real:!!chairOK(chair,b,0),same,line:o&&o.line,chair:chair.nm})}return out})()`);
  assert.equal(r.length, 4);
  for (const x of r) { assert.equal(x.said, x.real, "outlook disagrees with the chair's test: " + JSON.stringify(x)); assert.equal(x.same, true, "reading the outlook consumed a bill id"); assert.match(x.line, new RegExp(x.chair)); }
  assert.ok(r.some(x => !x.said), "a minority player has at least one bill the chair would not hear (so the warning is exercised)");
});
test("the warning appears on the final-check card with the chair's own objection", () => {
  const g = game();
  const html = g.run(`(()=>{TTL="Schools Investment Act";TXT="Spend $120 million on schools. Raise sales tax by 0.2 points.";tab="Drafting";render();an();DRC=1;return vD()})()`);
  assert.match(html, /Final check before filing/);
  assert.match(html, /Committee\. Chair .* would (not )?schedule a hearing today/);
});
