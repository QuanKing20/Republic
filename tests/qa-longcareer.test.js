"use strict";
// Long-career reliability tools (tools/qa/lab/longcareer.js): storage that fills, damaged saves, older saves. The quota, the damage and the older formats are
// CONTROLLED (labelled in the tool); the career itself is played through the game's own entry points.
const test = require("node:test"), assert = require("node:assert/strict"), LC = require("../tools/qa/lab/longcareer.js");
const C = { st: "OH", pt: "D", sd: 42 };

test("growth: the save grows with the career, every sampled save loads again, and the anatomy names where the bytes are", () => {
  const r = LC.growth(C, { q: 12, every: 6, strategy: "climber" });
  assert.equal(r.rows.length, 2); assert.equal(r.loadFailures, 0); assert.equal(r.errors, 0);
  assert.ok(r.rows[1].kb > r.rows[0].kb, `a longer career must not shrink its save: ${r.rows.map(x => x.kb)}`); assert.ok(r.rows[1].pool >= r.rows[0].pool, "retired people accumulate, they are never deleted");
  assert.ok(r.rows[0].top.length === 6 && r.rows[0].top[0][1] >= r.rows[0].top[5][1], "parts are listed largest first"); assert.match(LC.table(r), /save KB/);
  assert.ok(r.rows[1].packed <= r.rows[1].kb, "the packed figure is what the browser stores, and packing never inflates it");
});

test("the storage quota is measured on packed bytes, not on the reconstructed JSON", () => {
  assert.equal(LC.packedQuota([{ q: 1, kb: 6000, packed: 900 }, { q: 2, kb: 7500, packed: 1067 }]), null, "7.5 MB of JSON pack to about 1 MB: no quota pressure");
  assert.equal(LC.packedQuota([{ q: 1, kb: 900, packed: 900 }, { q: 2, kb: 7000, packed: 5200 }]), 2, "a packed save over 5 MB is reported at that quarter");
  assert.equal(LC.packedQuota([{ q: 3, kb: 6000 }]), 3, "without a packed figure the raw size is the only evidence and is used");
});

test("storage that fills: the autosave fails, the player is told once, the stored save falls behind, a manual save says why", () => {
  // Packing keeps a real browser's 5 MB quota from filling even for a 6 MB career, so this controlled quota is deliberately
  // below the packed save: it exercises the failure path, which must still tell the player and keep the previous save.
  const limit = 350 * 1024;
  const r = LC.quota(C, { q: 24, limit, strategy: "climber" });
  assert.ok(r.firstFail > 1 && r.firstFail < 24, "the autosave must fail inside the run: " + r.firstFail); assert.equal(r.messages.length, 1, "the quarterly autosave warns once: " + JSON.stringify(r.messages)); assert.match(r.messages[0].text, /storage is full/);
  assert.ok(r.lastGoodQuarter < r.endQuarter - 5, `the stored save is behind: last good ${r.lastGoodQuarter} of ${r.endQuarter}`); assert.match(r.manualMessage, /storage is full/); assert.equal(r.exportWorks, true, "the file export still works");
  const roomy = LC.quota(C, { q: 6, limit: 50 * 1024 * 1024 }); assert.equal(roomy.firstFail, null, "with room the autosave never fails"); assert.equal(roomy.messages.length, 0);
});

test("damaged or unversioned saves are refused without changing the running career", () => {
  const { b } = { b: LC.growth(C, { q: 6, every: 6 }).bot }, rows = LC.corrupt(b.g);
  assert.ok(rows.length >= 18, "exercise absent, zero, negative, fractional, string and null versions");
  for (const r of rows) { assert.equal(r.refused, true, r.name + " must be refused"); assert.equal(r.intact, true, r.name + " must leave the game intact"); assert.equal(r.thrown, "", r.name + " must not throw"); }
});

test("older saves (current save with later fields removed) load, migrate and advance", () => {
  const rows = LC.migrations(LC.growth(C, { q: 6, every: 6 }).bot.g); assert.deepEqual(rows.map(r => r.from), [10, 9, 8, 7]);
  for (const r of rows) { assert.equal(r.loaded, true, `v${r.from} must load ${r.err}`); assert.equal(r.played, true, `v${r.from} must advance six quarters`); }
});

test("reload at a longer range: nothing stored or visible differs", () => {
  const r = LC.reload(LC.growth(C, { q: 12, every: 12 }).bot, 4); assert.equal(r.loaded, true); assert.equal(r.fields, 0, r.lines.join("\n")); assert.equal(r.visible, null);
});

test("committee probe (BL-042): counts real committee decisions, and watching them changes nothing", () => {
  const { Bot } = require("../tools/qa/play/bot.js"), { STRATEGIES } = require("../tools/qa/play/strategies.js"), P = require("../tools/qa/lab/committee-probe.js"), S = STRATEGIES.climber;
  const play = watch => { const b = new Bot({ st: "OH", pt: "D", sd: 1, start: S.start, se: S.se || "comp" }, { label: "cp" }); if (watch) b.g.run(P.INSTALL); for (let i = 0; i < 16; i++) { S.quarter(b, i); b.tick(); } return [b.g.run("JSON.stringify(G)"), b.g.run("R"), watch ? b.g.run("__cp.decisions") : 0]; };
  const a = play(false), w = play(true);
  assert.ok(w[2] > 20, "the probe saw committee decisions: " + w[2]); assert.equal(w[0], a[0], "saved game identical with the probe installed"); assert.equal(w[1], a[1], "random stream identical with the probe installed");
  assert.equal(P.probe([["OH", "D", 1]], 8).careers, 1);
});

test("failed autosave remains visible across renders; previous slot survives and recovery clears the warning",()=>{
  const {newGame}=require("./harness"),g=newGame("OH","D",42);
  g.run("sv('A',1)");const saved=g.store.rpsA;
  g.run("tick(1);globalThis.__originalSet=localStorage.setItem;localStorage.setItem=()=>{const e=new Error('quota exceeded');e.name='QuotaExceededError';throw e};sv('A',1);msg='Quarter advanced';render0()");
  assert.equal(g.store.rpsA,saved,"failed write must leave previous save intact");
  assert.match(g.el("app").innerHTML,/Autosave unsuccessful/);
  g.run("tab='People';render0()");assert.match(g.el("app").innerHTML,/Autosave unsuccessful/);
  g.run("localStorage.setItem=__originalSet;sv('A',1);render0()");
  assert.doesNotMatch(g.el("app").innerHTML,/Autosave unsuccessful/);
  assert.equal(JSON.parse(g.store.rpsA).G.n.q,g.run("G.n.q"));
});

test("higher-office seat reload restores equal shared career objects and preserves district and divergent legacy history",()=>{
 const {newGame,load}=require("./harness"),g=newGame("OH","D",42);
 g.run(`render=function(){};G.me.vr=[[1,99,1,"Example",1]];G.me.vs=[1,0,0,0];G.me.vu=[1,0];G.me.sv={tot:4,run:4,gap:0,lq:null,d:0};G.me.al={xp:2};G.me.oo={org:3};G.off=4;syncSeat()`);
 const aliases='(()=>{const p=members("USH").find(x=>x.P);return ["vr","vs","vu","sv","al","oo"].every(k=>p[k]===G.me[k])&&p!==G.me&&p.st===G.home})()';
 assert.equal(g.run(aliases),true);const raw=g.run("saveText()"),re=load();re.run("render=function(){}");
 assert.equal(re.run("loadText("+JSON.stringify(raw)+")"),true);assert.equal(re.run(aliases),true);
 assert.equal(re.run("saveText()"),raw,"restoring aliases must preserve every serialized value");
 const unequal=JSON.parse(raw);unequal.G.USH.find(x=>x.P).vr=[[2,100,0,"Earlier seat record",0]];
 assert.equal(re.run("loadText("+JSON.stringify(JSON.stringify(unequal))+")"),true);
 assert.equal(re.run('members("USH").find(x=>x.P).vr===G.me.vr'),false);
 assert.equal(re.run('members("USH").find(x=>x.P).vr[0][1]'),100);
});
