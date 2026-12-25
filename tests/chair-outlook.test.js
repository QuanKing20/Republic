"use strict";
// The final check before filing says whether the committee chair would hear the bill today, using the chair's own test, without changing the game.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const J = (g, c) => JSON.parse(g.run(`JSON.stringify(${c})`));
const game = () => { const g = load(); g.run('newGame({st:"OH",pt:"D",sd:33,nm:"Outlook QA",start:"office",age:41,se:"comp"});G.intro=0;MN.on=0;render=function(){}'); return g; };
const TXT = ["Spend $120 million on schools. Raise sales tax by 0.2 points.", "Cut income tax by 0.5 points.", "Increase the minimum wage by $1.", "Spend $80 million on roads."];
test("the outlook band matches how often the chair really hears twelve filed copies, and reading it changes nothing", () => {
  const g = game();
  const r = J(g, `(()=>{const out=[];const T=${JSON.stringify(TXT)};for(const t of T){const P=parse(t,G.S[G.home],false).P,ch=pch();const bid0=G.bid;const o=chairOutlook(P,ch,"Probe Act");const same=G.bid===bid0;
    let heard=0;const C0=cmte(ch,commOf({p:P}));for(let k=0;k<12;k++){const b=mkB("Probe Act "+k,JSON.parse(JSON.stringify(P)),{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);const C=cmte(ch,b.cm),chair=who(C.chair);if(chairOK(chair,b,0))heard++;b.st="dead"}
    out.push({p:o&&o.p,line:o&&o.line,heard,same})}return out})()`);
  assert.equal(r.length, 4);
  for (const x of r) {
    assert.equal(x.same, true, "reading the outlook consumed a bill id");
    const f = x.heard / 12;
    if (x.p >= .85) assert.ok(f >= .6, "said very likely but the chair heard " + x.heard + " of 12: " + JSON.stringify(x));
    else if (x.p <= .15) assert.ok(f <= .4, "said unlikely but the chair heard " + x.heard + " of 12: " + JSON.stringify(x));
    else assert.ok(f > 0 && f < 1, "said a toss-up but the chair always or never heard it: " + JSON.stringify(x));
    assert.ok(Math.abs(f - x.p) <= .35, "the stated chance is within a third of the real frequency: " + JSON.stringify(x));
  }
  assert.ok(r.some(x => x.p < .85), "a minority player has at least one bill the chair may not hear");
});
test("the warning appears on the final-check card with the chair's own objection", () => {
  const g = game();
  const html = g.run(`(()=>{TTL="Schools Investment Act";TXT="Spend $120 million on schools. Raise sales tax by 0.2 points.";tab="Drafting";render();an();DRC=1;return vD()})()`);
  assert.match(html, /Final check before filing/);
  assert.match(html, /Committee\. Chair .* (would very likely schedule a hearing|could go either way on a hearing|is unlikely to schedule a hearing)/);
});
