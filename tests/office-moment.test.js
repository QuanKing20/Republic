"use strict";
// Taking office: winning the race you ran in gives one "Sworn in" (a new office) or "Re-elected" (the same office) card with
// real content; losing gives none. Real campaigns on the shipped runtime, no forced state.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function earn(run) { run(`(()=>{const me=G.me;me.acc=[1,2,3,4,5].map(i=>({q:0,t:"Law "+i,iss:["edu"],ch:"SH"}));G.yrs=12;me.hi=2;me.nid=60;
  CHALL.flatMap(members).filter(m=>!m.P&&m.p==me.p).slice(0,20).forEach(m=>remember(m,"help",90,"t",0));
  CHALL.forEach(c=>{const l=G.ld[c];if(!l)return;[l.lead,l.min].forEach(id=>{const m=who(id);if(m&&!m.P)remember(m,"help",90,"t",0)})})})()`); }
function play(st, seed, office, effort = "strong") {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st, pt: "D", sd: seed, nm: "Tester", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[];lbills=function(){};scandal=function(){};G.bills=[]`);
  if (office !== "seat") earn(run);
  run(`G.run=${JSON.stringify(office)};G.camp=null;ensureCamp()`);
  if (run("G.camp&&G.camp.k") !== office) return null;
  for (let i = 0; i < 10 && !run("!!G.en"); i++) {
    if (effort !== "none") run(`try{G.cap=4;fund();if(G.cap>0&&G.cash>=adAmt(G.camp,1,"nat")+10)adBuy("rec",1);if(G.cap>0&&G.cash>=adAmt(G.camp,1,"nat")+10)fieldBuy(1);if(G.cap>0)appear("s");if(G.cap>0)outreach();}catch(e){}`);
    run("G.inbox=[];tick(1);G.inbox=[]");
  }
  if (!run("!!G.en")) return null;
  const en = JSON.parse(run("JSON.stringify(G.en)")), mm = JSON.parse(run("JSON.stringify((G.mm||[]).filter(m=>/^office/.test(m.k)))"));
  return { run, en, mm, me: run("G.me.nm"), off: run("G.off") };
}
const find = (st, office, pred, effort) => { for (let s = 1; s <= 12; s++) { const r = play(st, s, office, effort); if (r && pred(r)) return r; } return null; };
test("winning a governorship: 'Sworn in' with the office, mandate, term and powers", () => {
  const r = find("VT", "gov", r => r.en.mine && r.en.w === r.me);
  assert.ok(r, "a governor win exists in seeds 1-8");
  assert.equal(r.mm.length, 1, "exactly one office moment");
  const m = r.mm[0];
  assert.equal(m.kicker, "Sworn in"); assert.equal(m.title, "Governor"); assert.equal(r.off, 1);
  const t = JSON.stringify(m.lines);
  assert.match(t, /Governor: the whole state/); assert.match(t, /Four-year term/); assert.match(t, /Sign or veto state bills/); assert.match(t, /You won with \d+\.\d% of the vote/);
  assert.match(r.run("momentH()"), /data-mood="office"/);
});
test("winning the seat you hold: 'Re-elected'", () => {
  const r = find("OH", "seat", r => r.en.mine && r.en.w === r.me);
  assert.ok(r, "a re-election win exists");
  assert.equal(r.mm.length, 1); assert.equal(r.mm[0].kicker, "Re-elected"); assert.match(JSON.stringify(r.mm[0].lines), /Two-year term/);
});
test("losing a race gives no office moment", () => {
  const r = find("OH", "seat", r => r.en.mine && r.en.w !== r.me && r.en.myShare != null, "none");
  assert.ok(r, "a loss exists in seeds 1-12"); assert.equal(r.mm.length, 0);
});
