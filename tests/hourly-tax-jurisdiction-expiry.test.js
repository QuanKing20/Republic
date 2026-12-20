const test = require('node:test'), assert = require('node:assert/strict');
const { newGame } = require('./harness.js');
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8, `${a} != ${b}`);
function start(st='OH',party='D',seed=42){
  const g=newGame(st,party,seed); g.run('render=function(){}'); return g;
}
function overlap(g,k='inc'){
  g.run(`globalThis.taxKey=${JSON.stringify(k)};globalThis.fKey=FTK[taxKey];globalThis.initialFederal=h0().ftx[fKey];globalThis.initialState=h0().tx[taxKey];globalThis.tempFederal=enact(h0(),{t:'[Federal] Temporary tax',p:[{t:'tax',k:taxKey,d:2,len:4}]},null,G.n.q).id;globalThis.absoluteState=enact(h0(),{t:'State tax',p:[{t:'tax',k:taxKey,d:1,lvl:initialState+1}]},null,G.n.q).id`);
}
function active(g){
  near(g.run('h0().ftx[fKey]'),g.run('initialFederal+2'));
  near(g.run('h0().tx[taxKey]'),g.run('initialState+1'));
  assert.equal(g.run('h0().laws.find(l=>l.id===tempFederal).items[0].st'),'active');
  assert.equal(g.run('h0().laws.find(l=>l.id===tempFederal).items[0].out.superseded'),undefined);
}
function expired(g){
  near(g.run('h0().ftx[fKey]'),g.run('initialFederal'));
  near(g.run('h0().tx[taxKey]'),g.run('initialState+1'));
  assert.equal(g.run('h0().laws.find(l=>l.id===tempFederal).st'),'expired');
}
test('permanent state income tax cannot end a temporary federal tax',()=>{
  const g=start(); overlap(g); active(g); g.run('sched(h0(),3)'); active(g); g.run('sched(h0(),4)'); expired(g);
});
test('state and federal sales/excise, corporate and property taxes remain separate',()=>{
  for(const k of ['sal','corp','prop']){const g=start('TX','R',21);overlap(g,k);active(g);g.run('sched(h0(),4)');expired(g);}
});
test('a permanent state tax still supersedes a temporary state tax of the same type',()=>{
  const g=start();g.run(`globalThis.stateBase=h0().tx.inc;globalThis.oldTax=enact(h0(),{t:'Temporary state tax',p:[{t:'tax',k:'inc',d:2,len:4}]},null,0);enact(h0(),{t:'Permanent state tax',p:[{t:'tax',k:'inc',d:1,lvl:stateBase+1}]},null,1)`);
  assert.equal(g.run('oldTax.items[0].st'),'ended');assert.equal(g.run('oldTax.items[0].out.superseded'),1);g.run('sched(h0(),4)');near(g.run('h0().tx.inc'),g.run('stateBase+1'));
});
test('shared wage floor retains existing supersession behavior',()=>{
  const g=start();g.run(`globalThis.wageBase=h0().mw;globalThis.oldWage=enact(h0(),{t:'[Federal] Temporary wage',p:[{t:'mw',d:1,len:4}]},null,0);enact(h0(),{t:'Permanent wage',p:[{t:'mw',d:2,lvl:wageBase+2}]},null,1)`);
  assert.equal(g.run('oldWage.items[0].out.superseded'),1);g.run('sched(h0(),4)');near(g.run('h0().mw'),g.run('wageBase+2'));
});
test('state tax repeal does not affect the federal tax expiration',()=>{
  const g=start();overlap(g);g.run('repealLaw(h0(),absoluteState);sched(h0(),4)');near(g.run('h0().ftx.inc'),g.run('initialFederal'));near(g.run('h0().tx.inc'),g.run('initialState'));
});
test('delayed absolute state tax preserves federal schedule on implementation',()=>{
  const g=start();g.run(`globalThis.initialFederal=h0().ftx.inc;globalThis.initialState=h0().tx.inc;globalThis.tempFederal=enact(h0(),{t:'[Federal] Temporary tax',p:[{t:'tax',k:'inc',d:2,len:4}]},null,0).id;enact(h0(),{t:'State delayed tax',p:[{t:'tax',k:'inc',d:1,lvl:initialState+1,dl:2}]},null,0);sched(h0(),2);sched(h0(),4)`);near(g.run('h0().ftx.inc'),g.run('initialFederal'));near(g.run('h0().tx.inc'),g.run('initialState+1'));
});
test('actual saved careers preserve independent expirations through real quarterly ticks',()=>{
  for(const [st,p,seed] of [['OH','D',42],['TX','R',21]]){
    const g=start(st,p,seed);g.run('tick(true);tick(true)');overlap(g);active(g);
    g.run('globalThis.taxSave=saveText();globalThis.taxStart=G.n.q;globalThis.taxR=R');
    g.run('for(let i=0;i<4;i++)tick(true)');expired(g);g.run('globalThis.expectedTaxSave=saveText()');
    assert.equal(g.run('loadText(taxSave)'),true);active(g);assert.equal(g.run('R===taxR'),true);
    g.run('for(let i=0;i<4;i++)tick(true)');expired(g);assert.equal(g.run('saveText()===expectedTaxSave'),true);
  }
});
