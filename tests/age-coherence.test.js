// People age with the calendar, die, and leave appointed posts (#169). Research: docs/research/age-coherence.md
const test = require("node:test"), assert = require("node:assert"), { newGame } = require("./harness.js");
const q = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const idle = (g, n) => { for (let i = 0; i < n; i++) g.run("tick(1);G.inbox=[];G.cap=4;G.en=null;G.camp=null"); };
const people = "[...G.leg,...G.sen,...G.USH,...G.USS,...Object.values(G.pool||{})].filter(m=>m&&!m.P&&m.id)";

test("anchoring changes nobody's displayed age: the sweep records the age they already had", () => {
  const g = newGame("OH", "D", 8); idle(g, 6);
  g.run("for(const m of " + people + "){delete m.ag0;delete m.aq}");
  const before = q(g, people + ".map(m=>[m.id,ageOf(m)])");
  g.run("ageSweep()");
  const after = q(g, people + ".map(m=>[m.id,ageOf(m),m.ag0,m.aq])");
  assert.ok(after.length > 500 && after.every(r => r[2] != null && r[3] === q(g, "G.n.q")), "everyone is anchored at the current quarter");
  assert.deepEqual(after.map(r => [r[0], r[1]]), before);
});

test("a year on the calendar is a year of age, in office or out, and it never goes backwards", () => {
  const g = newGame("OH", "D", 8); idle(g, 8);
  const snap = () => new Map(q(g, people + ".map(m=>[m.id,ageOf(m)])"));
  let prev = snap();
  for (let y = 0; y < 30; y++) {
    idle(g, 4); const cur = snap();
    for (const [id, a] of cur) { const p = prev.get(id); if (p == null) continue; const d = a - p; assert.ok(d >= 0 && d <= 1, `person ${id} aged ${d} in a year`); }
    prev = cur;
  }
  const g2 = newGame("OH", "D", 8); idle(g2, 8);
  const ids = q(g2, people + ".slice(0,200).map(m=>m.id)"), a0 = q(g2, people + ".slice(0,200).map(m=>[m.id,ageOf(m)])");
  g2.run("G.n.q+=8"); const a1 = new Map(q(g2, people + ".map(m=>[m.id,ageOf(m)])"));
  let exact = 0; for (const [id, a] of a0) { const d = a1.get(id) - a; assert.ok(d == 2 || d == 1 || d == 0, "two years later: " + d); if (d == 2) exact++; }
  assert.ok(exact > 120, "most people, living and out of office alike, are exactly two years older: " + exact + " of " + ids.length);
});

test("nobody is older than the human limit, the dead hold no seat or post, and the dead are never candidates", () => {
  const g = newGame("TX", "R", 5); idle(g, 240);
  const r = q(g, `(()=>{const all=${people},bad=all.filter(m=>ageOf(m)>LIFE_MAX).length,seated=[...G.leg,...G.sen,...G.USH,...G.USS].filter(m=>!m.P&&gone(m)).length,heads=[...G.ex.ag.F,...G.ex.ag.S].map(a=>headOf(a)).filter(h=>h&&(gone(h)||ageOf(h)>LIFE_MAX)).length,
    cand=all.filter(m=>gone(m)&&["seat","ss","ush","uss","gov","pres"].some(k=>eligible(m,k))).length,dead=all.filter(m=>gone(m)).length;return{n:all.length,bad,seated,heads,cand,dead}})()`);
  assert.ok(r.n > 2000 && r.dead > 20, "a long world has many people and some have died: " + JSON.stringify(r));
  assert.equal(r.bad, 0); assert.equal(r.seated, 0); assert.equal(r.heads, 0); assert.equal(r.cand, 0);
});

test("the mortality curve matches the SSA male period life table within a quarter, and death age is a pure function of the person", () => {
  const g = newGame("OH", "D", 1);
  for (const [a, ssa] of [[70, .02705], [80, .06462], [90, .17446]]) { const h = q(g, `popHaz(${a})`); assert.ok(Math.abs(h - ssa) / ssa < .25, `age ${a}: model ${h} vs table ${ssa}`); }
  assert.equal(q(g, "deathAge(60,.5)"), q(g, "deathAge(60,.5)"));
  assert.ok(q(g, "deathAge(60,.2)") < q(g, "deathAge(60,.8)"), "a later draw lives longer");
  assert.ok(q(g, "deathAge(75,.01)") >= 75 && q(g, "deathAge(60,.999999)") <= 108);
  const med = q(g, "deathAge(70,.5)"); assert.ok(med > 80 && med < 90, "a 70-year-old's median age at death is in the eighties: " + med);
});

test("a politician who leaves and returns is exactly as much older as the years between", () => {
  const g = newGame("OH", "D", 8); idle(g, 8);
  const id = q(g, "G.USH.filter(m=>!m.P)[3].id"), a0 = q(g, `ageOf(who(${id}))`);
  g.run(`(()=>{const m=who(${id});retire(m,"retired","Retired")})()`);
  assert.equal(q(g, `ageOf(who(${id}))`), a0, "no jump at the moment of leaving");
  g.run("G.n.q+=20"); const mid = q(g, `ageOf(who(${id}))`); assert.ok(mid >= a0 && mid <= a0 + 5);
  const gone0 = q(g, `gone(who(${id}))`);
  if (!gone0) { g.run(`reinstate(who(${id}))`); assert.equal(q(g, `ageOf(who(${id}))`), mid, "no drop when they come back"); }
});

test("appointed heads of agencies do not serve for ever: tenures are bounded and some change every few years", () => {
  const g = newGame("OH", "D", 8); const starts = new Map(); let changes = 0;
  for (let i = 0; i < 160; i++) {
    idle(g, 1); const H = q(g, "[...G.ex.ag.F,...G.ex.ag.S].map(a=>[a.id,a.l||(G.ex.ag.F.includes(a)?'F':'S'),a.head])");
    for (const [id, l, h] of H) { const k = l + id, s = starts.get(k); if (!s || s.h !== h) { if (s && s.h != null && h !== s.h) changes++; starts.set(k, { h, q: i }); } else s.n = i - s.q; }
  }
  const longest = Math.max(...[...starts.values()].map(s => s.h == null ? 0 : (160 - s.q)));
  assert.ok(longest <= 110, "no head has served more than 27 years in a 40-year world: " + longest + " quarters");
  assert.ok(changes >= 14 * 160 / 14 / 2, "agencies change head regularly (" + changes + " changes in 40 years across the departments)");
});

test("attrition draws no random numbers and the loaded game equals the original", () => {
  const a = newGame("OH", "D", 8), b = newGame("OH", "D", 8); idle(a, 6); idle(b, 6);
  a.run("(()=>{const l='F',x=G.ex.ag.F.find(z=>headOf(z));const h=headOf(x);h.ag0=100;h.aq=G.n.q;exAttrit(l,x,h)})()");
  assert.equal(a.run("rnd()"), b.run("rnd()"), "the next random number is the same with and without attrition");
  const c = newGame("OH", "D", 8); idle(c, 10); const s = c.run("JSON.stringify(G)"); c.run("loadText(saveText())"); assert.equal(c.run("JSON.stringify(G)"), s);
});

test("a nominee is anchored the same whether it is the pool person (live game) or a separate copy (after loading)", () => {
  const g = newGame("OH", "D", 8); idle(g, 6);
  const r = q(g, `(()=>{const id=Object.keys(G.pool).find(i=>!G.pool[i].P&&G.pool[i].ag0!=null),p=G.pool[id];delete p.ag0;delete p.aq;const copy=JSON.parse(JSON.stringify(p));
    G.ex.nom=G.ex.nom||{};G.ex.nom[999]={cands:[copy]};ageSweep();const out={copy:[copy.ag0,copy.aq],pool:[p.ag0,p.aq]};delete G.ex.nom[999];return out})()`);
  assert.ok(r.copy[0] != null && r.copy[1] != null, "the copy is anchored: " + JSON.stringify(r));
  assert.deepEqual(r.copy, r.pool, "both carry the same anchor");
});
