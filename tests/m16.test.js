// Milestone 16: interaction design: one source of truth for decisions, candidacy interface, honest empty states.
const test = require("node:test"), assert = require("node:assert/strict"), { load, newGame } = require("./harness");
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const play = (seed, q = 8) => { const g = newGame("OH", "D", seed); for (let i = 0; i < q; i++) g.run("tick(1);G.inbox=[];G.cap=4"); return g; };

test("M16 a story never offers 'Decide' when no decision is available; every button agrees with the case file", () => {
  let g, found = null;
  for (const seed of [3, 4, 5, 6, 7, 8]) { g = play(seed, 10); found = J(g, "(()=>{const s=sxOpen().find(x=>x.sc==G.home);return s?s.id:null})()"); if (found != null) break; }
  assert.notEqual(found, null, "a story is open in the player's state");
  // case 1: a flagged decision whose options have all disappeared (the reported defect)
  g.run(`(()=>{const s=G.sx.st.find(x=>x.id==${found});globalThis.__ask=STY[s.k].ask;STY[s.k].ask=()=>null;s.pend=1;s.acted=0;s.open=1;s.urg=1})()`);
  assert.equal(J(g, `sxStatus(G.sx.st.find(x=>x.id==${found})).k`), "read", "no live ask means no decision");
  g.run("tab='Office';render()"); let h = g.el("app").innerHTML.replace(/<[^>]+>/g, " ");
  assert.ok(!/>\s*Decide\s*</.test(g.el("app").innerHTML), "the desk does not say Decide");
  assert.ok(/Read briefing|View investigation/.test(h), "it offers a briefing instead");
  g.run(`SXV=${found};tab='Stories';render()`); h = g.el("app").innerHTML;
  assert.ok(!/No decision is waiting/.test(h), "the old misleading sentence is gone"); assert.ok(/Nothing needs your decision/.test(h));
  // case 2: a real decision (a stubbed ask with one available option)
  g.run(`(()=>{const s=G.sx.st.find(x=>x.id==${found});STY[s.k].ask=()=>({t:"Test decision",body:"Body",why:"Why",opts:[{id:"a",l:"Do it"}],dl:2});s.pend=0;s.acted=0;s.urg=0;s.asked=0;sxAsk(s,false)})()`);
  const st = J(g, `(()=>{const s=G.sx.st.find(x=>x.id==${found}),t=sxStatus(s);return{k:t.k,lbl:t.lbl}})()`);
  assert.equal(st.k, "decide"); assert.match(st.lbl, /Review decision|Decide now/);
  g.run("tab='Office';render()"); assert.ok(/Review decision|Decide now/.test(g.el("app").innerHTML), "the desk offers the decision");
  g.run(`(()=>{const s=G.sx.st.find(x=>x.id==${found});STY[s.k].ask=globalThis.__ask})()`);
  // case 3: acted, now waiting
  g.run(`(()=>{const s=G.sx.st.find(x=>x.id==${found});s.pend=0;s.acted=1})()`);
  assert.equal(J(g, `sxStatus(G.sx.st.find(x=>x.id==${found})).lbl`), "Awaiting response");
  // case 4: closed
  g.run(`G.sx.st.find(x=>x.id==${found}).open=0`); assert.equal(J(g, `sxStatus(G.sx.st.find(x=>x.id==${found})).lbl`), "View outcome");
});

test("M16 the story tick heals a decision flag whose options are gone", () => {
  const g = play(4, 10), id = J(g, "(()=>{const s=sxOpen().find(x=>x.sc==G.home);return s?s.id:null})()");
  assert.notEqual(id, null);
  g.run(`(()=>{const s=G.sx.st.find(x=>x.id==${id});s.pend=1;globalThis.__a=STY[s.k].ask;STY[s.k].ask=()=>null})()`);
  g.run("sxTick()");
  const r = J(g, `(()=>{const s=G.sx.st.find(x=>x.id==${id});STY[s.k].ask=globalThis.__a;return{pend:s.pend,open:s.open}})()`);
  assert.ok(!r.open || !r.pend, "an open story no longer carries a decision flag without a decision");
});
