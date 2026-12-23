const test=require('node:test'),assert=require('node:assert/strict'),{newGame}=require('./harness.js');
function start(off,seed=42){
 const g=newGame('OH','D',seed);
 g.run(`G.off=${off};syncSeat();G.run='seat';G.camp=null;G.n.q=1;
 globalThis.pm=members(pch()).find(m=>m.P);
 if(G.off===5)pm.cls=clsOf(2028);
 ensureCamp();globalThis.C=G.camp`);
 return g;
}
for(const [off,ch,key,title] of [[0,'SH','seat','State legislative seat'],[3,'SS','ss','State Senate'],[4,'USH','ush','U.S. House'],[5,'USS','uss','U.S. Senate']]){
 test(ch+' route retains incumbent district, calendar and matching campaign prices',()=>{
  const g=start(off);
  assert.equal(g.run('C.ch'),ch);
  assert.ok(g.run("C.seat===G.me&&C.k==='seat'&&inRace(C)"));
  assert.ok(g.run('ensureCamp();G.camp===C'));
  assert.equal(g.run('adAmt(C,1)'),g.run(`adAmt({...C,k:'${key}'},1)`));
  assert.equal(g.run('hqQuote("mgr",C).salary'),g.run(`hqQuote("mgr",{...C,k:'${key}'}).salary`));
  assert.ok(g.run(`C.log.some(x=>x.t.includes(kn('${key}')))`));
  assert.equal(g.run('JSON.stringify(termsOf(C,{poll:true}).x)'),g.run(`JSON.stringify(termsOf({...C,k:'${key}'},{poll:true}).x)`));
  g.run('G.me.nr={yr:2028};ensureCamp()');assert.equal(g.run('G.camp'),null);
 });
 test(ch+' election night, career record, seat and RNG survive replay',()=>{
  const g=start(off);
  g.run('globalThis.old=saveText();globalThis.seed0=R;elect(2028);globalThis.after=saveText()');
  assert.equal(g.run('G.en.title'),'2028 '+title+' election');
  assert.equal(g.run('G.en.k'),key);
  assert.ok(g.run(`G.me.car.some(x=>x.t.includes(kn('${key}')))`));
  assert.ok(g.run(`G.off===(G.en.w===G.me.nm?${off}:-1)`));
  assert.ok(g.run('CHALL.flatMap(members).filter(m=>m.P).length===(G.off>=0?1:0)'));
  assert.ok(g.run('loadText(old)&&R===seed0&&G.camp.seat===G.me'));
  assert.ok(g.run('elect(2028);saveText()===after'));
 });
}
test('Senate off-cycle and a switch to another office keep distinct rules',()=>{
 const g=start(5);g.run('pm.cls=clsOf(2030);ensureCamp()');assert.equal(g.run('G.camp'),null);
 g.run('G.run="ush";ensureCamp()');assert.ok(g.run('G.camp.k==="ush"&&G.camp.ch==="USH"&&G.camp.seat!==G.me'));
});
