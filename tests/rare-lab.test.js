"use strict";
// Rare-state lab (tools/qa/rare): the instruments must be deterministic and honest, and the defect they found stays fixed.
const test = require("node:test"), assert = require("node:assert");
const L = require("../tools/qa/rare/lab"), S = require("../tools/qa/rare/situations"), P = require("../tools/qa/rare/persona");
const { Bot } = require("../tools/qa/play/bot"), F = require("../tools/qa/lab/fork");

test("personas are pure functions of their seed and mutate to a different persona", () => {
  assert.deepStrictEqual(P.make(7, "x"), P.make(7, "x"));
  assert.notDeepStrictEqual(P.make(7, "x").g, P.make(8, "x").g);
  const p = P.make(3, "x"), m = P.mutate(p, 1);
  assert.deepStrictEqual(m, P.mutate(p, 1));
  assert.notDeepStrictEqual(m.g, p.g);
  assert.ok(m.g.every(v => v >= 0 && v <= 1) && m.g.length === P.GENES.length);
});

test("situation tokens name office changes, defeats and close races", () => {
  const base = { off: 0, me: "D", gp: "R", maj: .55, cash: 1000, laws: 0, rb: 0, rk: 0, ap: 50, q: 4, camp: null, inb: [], sx: [], bs: {}, dn: {}, lost: 0 };
  const lost = { ...base, off: -1, q: 5, en: { yr: 2030, k: "seat", mine: true, pl: true, w: false, sh: 48.5 } }, T = S.tokens(lost, base);
  for (const t of ["off:0>-1", "out:lost-seat", "el:seat:L", "el:seat:lost-close", "at:-1"]) assert.ok(T.has(t), t);
  const won = S.tokens({ ...base, en: { yr: 2030, k: "seat", mine: true, pl: true, w: true, sh: 51 } }, base);
  assert.ok(won.has("el:seat:W") && won.has("el:seat:won-close"));
  assert.ok(!S.tokens({ ...lost }, lost).has("el:seat:L"), "an election is counted once");
  assert.ok(S.tokens({ ...base, off: 3 }, base).has("off:climb"));
});

test("every arm spends exactly its quarter budget", () => {
  for (const arm of ["bots", "personas", "engine"]) {
    const o = L.runIsland({ arm, st: "OH", pt: "D", sd: 810, start: "office", ix: 0, budget: 14, params: { roots: 1, warm: 8, chunk: 4 } });
    assert.strictEqual(o.ticks, 14, arm);
    assert.ok(Object.keys(o.tokens).length > 20, arm + " reads situations");
  }
});

test("an archive entry replays from scratch to the identical game state", () => {
  const o = L.runIsland({ arm: "engine", st: "TX", pt: "R", sd: 811, start: "office", ix: 1, budget: 40, fp: true, params: { roots: 1, warm: 16, chunk: 4, cap: 4 } });
  const deep = o.archive.filter(e => e.fp && e.q >= 8).slice(-2);
  assert.ok(deep.length >= 1, "the archive holds replayable entries");
  for (const e of deep) { const r = L.replay({}, e.genome, e.cfg); assert.strictEqual(r.q, e.q); assert.strictEqual(r.state, e.fp, "replayed state equals archived state"); r.bot = null; }
});

test("the lab never switches on a rejected political experiment", () => {
  const b = new Bot({ st: "OH", pt: "D", sd: 5, start: "office", se: "comp" }, { label: "t" });
  assert.strictEqual(b.call("elx", "typeof ELX=='undefined'||!ELX"), true);
  assert.strictEqual(b.call("repx", "typeof REPX=='undefined'||!REPX"), true);
});

test("declining 'Supporters urge you to run again' withdraws the campaign that opened after a defeat (found by the rare-state lab, persona a52000)", () => {
  const b = new Bot({ st: "OH", pt: "D", sd: 52000, start: "office", se: "comp" }, { label: "t" }), p = P.make(52000, "a"); let found = null;
  for (let i = 0; i < 50 && !found && !b.crashed; i++) {
    found = b.call("o", "(()=>{const i=openI().find(i=>i.k=='run');return i&&G.off<0&&G.run=='seat'?{id:i.id}:null})()");
    if (found) break; try { P.quarter(b, p, b.q); } catch (e) { } L.step(b);
  }
  assert.ok(found, "the situation is reached in natural play");
  assert.strictEqual(b.call("pre", "G.run"), "seat");
  b.call("no", "inboxAct(__qaData.id,'no')", found);
  assert.strictEqual(b.call("run", "G.run"), "none", "declining sets the run to none");
  for (let i = 0; i < 3; i++) { b.call("t", "tick(1)"); b.call("c", "(()=>{try{if(G.en&&!G.en.seen)enSkip();if(G.en)enClose()}catch(e){}})()"); }
  assert.strictEqual(b.call("camp", "G.camp&&!G.camp.dead?G.camp.k:null"), null, "no campaign for the seat while sitting this one out");
  assert.strictEqual(b.call("off", "G.off"), -1);
});

test("a decision probe rewinds the game exactly and sees that an endorsement matters", () => {
  const A = require("../tools/qa/rare/audit"), b = new Bot({ st: "OH", pt: "D", sd: 52000, start: "office", se: "comp" }, { label: "t" }), p = P.make(52000, "a");
  let dec = null;
  for (let i = 0; i < 40 && !dec; i++) { const o = b.call("o", "(()=>{for(const i of openI())if(i.k=='ask'&&i.opts.length>1)return {t:'i',id:i.id,k:i.k,u:i.opts.filter(x=>!x.lock).map(x=>x.id)};return null})()"); if (o) { dec = o; break; } try { P.quarter(b, p, b.q); } catch (e) { } L.step(b); }
  assert.ok(dec && dec.u.length > 1);
  const before = F.fingerprint(b), r = A.probe(b, dec);
  assert.strictEqual(F.fingerprint(b), before, "probing leaves the game as it was");
  assert.strictEqual(r.inert4, false, "yes and no to an endorsement are not equivalent");
});
