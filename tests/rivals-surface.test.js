"use strict";
// Rivalries come from things a player really does and surface promptly (priority over routine stories).
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const J = (g, c) => JSON.parse(g.run(`JSON.stringify(${c})`));
const game = () => { const g = load(); g.run('newGame({st:"OH",pt:"D",sd:22,nm:"Rival QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}'); g.run("for(let i=0;i<10;i++)tick()"); return g; };
test("a ready rival becomes a story within a few quarters, not after a long wait", () => {
  const g = game();
  const r = J(g, `(()=>{const ch=pch();const m=members(ch).find(x=>!x.P&&x.p!=G.me.p);m.yrs=5;m.mem=[];remember(m,"slight",-14,"you broke your word",0);relOf(m);
   for(const s of G.sx.st||[])if(s.k=="rvl")s.st="done";let q=0;for(;q<6;q++){G.sx.cl={};sxSpawn();if(sxOpen().some(s=>s.k=="rvl"))break;G.n.q++}
   return {opened:sxOpen().some(s=>s.k=="rvl"),q,rel:m.rel}})()`);
  assert.ok(r.rel <= -10, "fixture: a real grievance");
  assert.equal(r.opened, true, "the rivalry story started");
  assert.ok(r.q <= 5);
});
test("an endorser whose candidate you beat remembers it", () => {
  const g = game();
  const r = J(g, `(()=>{const m=members(pch()).find(x=>!x.P&&x.id);m.mem=[];const C={player:1,endSettled:0,en:{[m.id]:"someone-else"},log:[],ledger:[]};try{endSettle(C,G.me)}catch(e){return {err:String(e)}}return {d:relPeek(m),why:(m.mem||[]).map(e=>e.t).join("|")}})()`);
  assert.equal(r.err, undefined);
  assert.ok(r.d <= -2.5, "beating their endorsed candidate costs about 3 points: " + JSON.stringify(r));
  assert.match(r.why, /beat the candidate they endorsed/);
});
test("a Nay that decided the vote is remembered by the bill's sponsor, counted by the chamber's own rule", () => {
  const g = game();
  const run = yeas => J(g, `(()=>{const ch=pch(),M=members(ch),sp=M.find(x=>!x.P&&x.id);sp.mem=[];const src=G.bills.find(z=>z.p&&z.p.length&&z.lvl=="S");
   const b=mkB("Narrow Act "+${yeas},JSON.parse(JSON.stringify(src.p)),{id:sp.id,p:sp.p},h0(),G.bid++);fileBill(b,ch,false);b.ch=ch;
   const others=M.filter(x=>!x.P);M.forEach(x=>{x.v=0});let k=0;for(const x of others){if(k<${yeas}&&x!==sp){x.v=1;k++}}sp.v=1;const me=M.find(x=>x.P);me.v=0;
   const need=Math.floor(M.length/2)+1,y=M.filter(x=>x.v===1).length;const before=relPeek(sp);relUpdate(M,b,new Set());
   return {need,y,d:relPeek(sp)-before,why:(sp.mem||[]).map(e=>e.t).join("|")}})()`);
  const probe = J(g, `Math.floor(members(pch()).length/2)+1`);
  const exact = run(probe - 2); // sponsor + (need-2) others = need-1 Yeas: the player's Nay is the one vote short
  assert.equal(exact.y, exact.need - 1, "fixture: one Yea short of the majority of members elected");
  assert.ok(exact.d <= -5 && /decided the vote/.test(exact.why), "the Nay that left it one short is remembered: " + JSON.stringify(exact));
  const far = run(probe - 6);
  assert.ok(far.y <= far.need - 3, "fixture: far short");
  assert.doesNotMatch(far.why, /decided the vote/, "a Nay on a bill that was going to fail anyway is not blamed");
});
test("a rivalry reads in order: the player's gesture is logged before its consequence, and the card has no stray spaces", () => {
  const g = game();
  const r = J(g, `(()=>{let body="",got=null;
   // How willing a rival is to make peace depends on the person, so the first of several opponents who ever agrees is used.
   for(const m of members(pch()).filter(x=>!x.P&&x.p!=G.me.p).slice(0,12)){if(got)break;m.yrs=5;m.mem=[];remember(m,"betray",-14,"you broke your word",0);relOf(m);
    const s=STY.rvl.mk(m);const a=sxAskOf(s);body=a.body;
    for(let i=0;i<40&&!got;i++){G.cap=9;const t=STY.rvl.mk(m);t.log=[];STY.rvl.act(t,"meet");if(t.d.tr)got=t}}
   if(!got)return {body,none:1};const out="";
   return {body,logged:(got.log||[]).map(l=>l.t),out}})()`);
  assert.equal(r.none,undefined,"a truce was reached within 40 tries");
  assert.doesNotMatch(r.body, /\s{2,}/);
  assert.ok(!r.logged.some(t => /agreed to a truce/.test(t)), "act() must not log the consequence before the engine logs the player's action");
});
