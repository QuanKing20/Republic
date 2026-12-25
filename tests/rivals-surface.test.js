"use strict";
// Rivalries come from things a player really does and surface promptly (priority over routine stories).
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const J = (g, c) => JSON.parse(g.run(`JSON.stringify(${c})`));
const game = () => { const g = load(); g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Rival QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}'); g.run("for(let i=0;i<10;i++)tick()"); return g; };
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
test("a Nay that decided the vote is remembered by the bill's sponsor", () => {
  const g = game();
  const r = J(g, `(()=>{const ch=pch(),M=members(ch),sp=M.find(x=>!x.P&&x.id);sp.mem=[];const src=G.bills.find(z=>z.p&&z.p.length&&z.lvl=="S");
   const b=mkB("Narrow Act",JSON.parse(JSON.stringify(src.p)),{id:sp.id,p:sp.p},h0(),G.bid++);fileBill(b,ch,false);
   const ys=M.filter(x=>!x.P&&x!==sp);ys.forEach((x,i)=>x.v=i%2?1:0);M.forEach(x=>{if(x.P)x.v=0});
   const ny=M.filter(x=>x.v===1).length,nn=M.filter(x=>x.v===0).length;const nay=M.find(x=>x.P);
   // make yeas one fewer than the Nays so the player's Nay decides it
   const need=nn-1-ny;if(need>0){const f=M.filter(x=>!x.P&&x.v===0).slice(0,need);f.forEach(x=>x.v=1)}if(need<0){const f=M.filter(x=>!x.P&&x.v===1).slice(0,-need);f.forEach(x=>x.v=0)}
   const before=relPeek(sp);relUpdate(M,b,false);return {d:relPeek(sp)-before,why:(sp.mem||[]).map(e=>e.t).join("|"),ny:M.filter(x=>x.v===1).length,nn:M.filter(x=>x.v===0).length}})()`);
  assert.ok(r.d <= -5, "the sponsor is clearly angry: " + JSON.stringify(r));
  assert.match(r.why, /decided the vote/);
});
test("a rivalry reads in order: the player's gesture is logged before its consequence, and the card has no stray spaces", () => {
  const g = game();
  const r = J(g, `(()=>{const m=members(pch()).find(x=>!x.P&&x.p!=G.me.p);m.yrs=5;m.mem=[];remember(m,"betray",-14,"you broke your word",0);relOf(m);
   const s=STY.rvl.mk(m);const a=sxAskOf(s);const body=a.body;
   let got=null;for(let i=0;i<40&&!got;i++){const t=STY.rvl.mk(m);t.log=[];STY.rvl.act(t,"meet");if(t.d.tr)got=t}
   if(!got)return {body,none:1};const out="";
   return {body,logged:(got.log||[]).map(l=>l.t),out}})()`);
  assert.equal(r.none,undefined,"a truce was reached within 40 tries");
  assert.doesNotMatch(r.body, /\s{2,}/);
  assert.ok(!r.logged.some(t => /agreed to a truce/.test(t)), "act() must not log the consequence before the engine logs the player's action");
});
