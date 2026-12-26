"use strict";
// CH153: a governor facing a hostile Senate could never fill a Supreme Court seat. A rejected court nominee
// did not count as a failure for the player, so the consensus name offered to computer-run governments
// never appeared, and every slate of same-party nominees failed (0 of 18 slates in OH seed 82).
// The test needs a chamber run by the other party. Which party holds Massachusetts's Senate depends on the seed and
// on how the world is generated, so it takes the first seed in a range whose confirming chamber is hostile
// instead of trusting one fixed seed (seed 82 stopped qualifying; the test then failed on its own setup). It runs
// on the plain test loader, so it runs wherever the other tests do (the earlier browser version skipped itself in CI).
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const start = sd => { const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st: "MA", pt: "R", sd, nm: "Dana Whitfield", start: "office", age: 45, se: "comp" })});MN.on=0;G.intro=0`); return run; };
const hostile = run => run('ctConfirms() && (()=>{const M=members(confirmationCh("S"));return M.filter(m=>m.p=="D").length>M.length/2})()') === true;
const BODY = `(()=>{
  G.off=1;syncSeat();setExec("gov",G.me);
  const out={pre:0,early:0,late:0,cons:0,labelled:0,f0:null,f1:null};
  const M=members(confirmationCh("S"));out.hostile=M.filter(m=>m.p=="D").length>M.length/2;
  const slate=f=>{G.inbox.length=0;G.ex.nom=G.ex.nom.filter(x=>!(x.jud&&x.st=="pick"));ctNom("S",{i:0,q:G.n.q,f});const n=G.ex.nom[G.ex.nom.length-1];const it=G.inbox.find(x=>x.sub=="nom"&&x.st=="open");return{n,it}};
  for(let k=0;k<6;k++){const{n}=slate(0);out.pre+=n.proj.filter(o=>o.ok).length}
  if(out.pre>2)return out;
  for(let k=0;k<6;k++){const{n}=slate(0);out.early+=n.proj.filter(o=>o.ok).length}
  for(let k=0;k<6;k++){const{n,it}=slate(2);const c=n.cands[2];if(c.cons)out.cons++;if(n.proj[2].ok)out.late++;if(/consensus pick/.test(it.opts[2].l))out.labelled++}
  const v={lv:"S",i:0,q:G.n.q};G.ct.vac.push(v);
  const n={id:9001,l:"S",jud:1,seat:0};nFail(n,{nm:"X"},{n:20,y:10,opp:[]});out.f0=v.f;
  nFail(n,{nm:"X"},{n:20,y:10,opp:[]});out.f1=v.f;
  return out})()`;
test("after two rejections a hostile Senate gets a consensus nominee it can confirm", () => {
  // The scenario is a Senate run by the other party in which same-party slates fail (the bug's premise). Six slates are drawn first
  // to find such a world; the assertions below use six further, independent slates, so the premise check does not decide them.
  let r = null, seed = null;
  for (let sd = 60; sd < 110 && !r; sd++) { const run = start(sd); if (!hostile(run)) continue; const o = JSON.parse(run(`JSON.stringify(${BODY})`)); if (o.pre <= 2) { r = o; seed = sd; } }
  assert.ok(r, "no seed from 60 to 109 gives Massachusetts a Senate run by the other party in which same-party slates fail; widen the range or fix the generator");
  assert.ok(r.hostile, "the chamber that confirms is controlled by the other party (seed " + seed + ")");
  assert.equal(r.f0, 1); assert.equal(r.f1, 2);
  assert.equal(r.cons, 6, "every slate after two rejections includes the consensus nominee");
  assert.equal(r.labelled, 6, "the option says it is a consensus pick");
  assert.ok(r.late >= 5, "the consensus nominee passes the chamber: " + r.late + " of 6");
  assert.ok(r.early <= 2, "same-party slates fail in this chamber at first: " + r.early + " passes");
});
