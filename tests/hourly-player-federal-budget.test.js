const test = require('node:test'), assert = require('node:assert/strict');
const { newGame } = require('./harness.js');
function president(st='OH', party='D', seed=42) {
  const g = newGame(st, party, seed);
  g.run("render=function(){};setExec('pres',{nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1},'defeated');G.off=2;G.n.q=2;bOpen();G.ex.bud.req.edu=1");
  return g;
}
function passed(g) {
  g.run('bSubmit()');
  assert.equal(g.run('G.ex.bud.st'), 'done');
  assert.equal(g.run('G.ex.bd.F2028'), 1);
}
function unchanged(g) {
  const before = g.run('saveText()');
  g.run('fedPolitics()');
  assert.equal(g.run('saveText()') === before, true, 'resolved budget must not run NPC finance or consume RNG');
}
test('passed budget survives fiscal rollover after actual chamber approval', () => {
  for (const [st,p,seed] of [['OH','D',42],['TX','R',21]]) {
    const g = president(st,p,seed); passed(g); g.run('G.n.q=4'); unchanged(g);
  }
});
test('resolved-year marker survives replacement of the budget desk record', () => {
  const g=president(); passed(g); g.run('G.n.q=4;G.ex.bud={}'); unchanged(g);
});
test('legacy completed budget without year ledger is honored', () => {
  const g=president(); passed(g); g.run('G.n.q=4;delete G.ex.bd'); unchanged(g);
});
test('pending player budget still reserves its own resolution', () => {
  const g=president(); g.run('G.n.q=4'); unchanged(g);
});
test('unresolved and subsequent fiscal years retain autonomous politics', () => {
  const g=president(); passed(g); g.run('G.n.q=8');
  const before=g.run('R'); g.run('fedPolitics()'); assert.notEqual(g.run('R'),before);
  const h=newGame('OH','D',42); h.run('G.n.q=4;G.ex.bd={S2028:1}');
  const prior=h.run('R'); h.run('fedPolitics()'); assert.notEqual(h.run('R'),prior);
});
test('resolved federal budget survives actual save reload and rollover', () => {
  const g=president(); passed(g); g.run('G.n.q=4');
  g.run('globalThis.budgetSave=saveText()');
  assert.equal(g.run('loadText(budgetSave)'), true);
  assert.equal(g.run('G.ex.bd.F2028'),1); unchanged(g);
});
test('resolved fiscal year is not reopened for a successor President', () => {
  const g=president(); passed(g); g.run('G.n.q=4;G.prs.P=0;G.off=-1'); unchanged(g);
});
