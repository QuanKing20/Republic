"use strict";
// Campaign lifecycle review (2026-12-14). The prompt "Supporters urge you to run again" must behave the same way the Elections tab does, in every
// state a campaign can be in when it is answered: holding a nomination, inside a live primary, or with no campaign at all.
// Fixtures are CONTROLLED (the player is put out of office with G.off=-1 and given funds); everything after that goes through setRun, tick and inboxAct.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");

const J = (g, c) => JSON.parse(g.run(`JSON.stringify((()=>{${c}})())`) ?? "null");
const T = g => { g.run("tick()"); g.run("try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}"); };
function mk(run, seed = 41, cash = 400) {
  const g = newGame("OH", "D", seed); g.run("render=function(){}");
  g.run(`G.off=-1;G.me.held=1;G.cash=${cash};syncSeat();setRun(${JSON.stringify(run)})`); return g;
}
const prompt = g => J(g, `const it=post('run',{key:'run'+G.n.q,yr:calNext("seat")||NEXTY(),t:'Supporters urge you to run again',body:'x',why:'y',dl:3,opts:[{id:'yes',l:'y'},{id:'no',l:'n'}],pri:1});return it.id`);
const item = (g, id) => J(g, `const i=G.inbox.find(i=>i.id==${id});return {st:i.st,res:i.res}`);
const camp = g => J(g, `const C=G.camp;return {q:G.n.q,run:G.run,cst:Object.keys(G.cst||{}),camp:C&&{k:C.k,ph:C.ph,yr:C.yr,dead:!!C.dead,inRace:!!inRace(C),nom:!!(C.nom&&C.nom[G.me.p]===G.me)}}`);
// win the primary at the first opportunity: a strong player holds the nomination from the first quarter of the election year
function nominee(run, cash) {
  const g = mk(run, 41, cash);
  g.run("const s=cs(G.camp,G.me);s.nid=90;s.fav=50;s.ad=50;s.gnd=50");
  for (let i = 0; i < 8 && !J(g, "return !!(G.camp&&G.camp.ph=='gen'&&inRace(G.camp))"); i++) T(g);
  const c = camp(g); assert.equal(c.camp && c.camp.nom, true, "fixture: the player holds the nomination"); return g;
}

test("declining while holding the nomination keeps the player on the ballot and says so", () => {
  const g = nominee("seat"), before = camp(g), id = prompt(g);
  g.run(`inboxAct(${id},'no')`);
  assert.deepEqual(camp(g), before, "campaign and run state untouched");
  const it = item(g, id); assert.equal(it.st, "done");
  assert.match(it.res, /nomination/, "the record names the nomination");
  assert.doesNotMatch(it.res, /stayed out/i, "the player did not stay out of anything");
  T(g); assert.equal(camp(g).camp.nom, true, "still the nominee a quarter later");
});

test("declining inside a live primary withdraws the campaign and it does not reopen", () => {
  const g = mk("seat"), id = prompt(g);
  assert.equal(camp(g).camp.ph, "prim", "fixture: a live primary");
  g.run(`inboxAct(${id},'no')`);
  const c = camp(g); assert.equal(c.run, "none"); assert.equal(c.camp, null);
  assert.match(item(g, id).res, /withdrew/i);
  for (let i = 0; i < 3; i++) T(g);
  assert.equal(camp(g).camp, null, "no campaign opens by itself afterwards");
});

test("declining with no campaign changes nothing", () => {
  const g = mk("none"), before = camp(g), id = prompt(g);
  g.run(`inboxAct(${id},'no')`);
  assert.deepEqual(camp(g), before);
  assert.equal(item(g, id).res, "You stayed out of it.");
});

test("accepting while holding the nomination for another office does not replace that campaign", () => {
  // found in review: the old handler set G.run='seat' directly, and the next tick swapped the live general-election campaign for a new primary
  const g = nominee("ush", 9000), before = camp(g), id = prompt(g);
  assert.equal(before.camp.k, "ush");
  g.run(`inboxAct(${id},'yes')`);
  assert.deepEqual(camp(g), before, "nomination, run kind and campaign are unchanged");
  assert.match(item(g, id).res, /nomination/);
  T(g);
  const c = camp(g); assert.equal(c.camp.k, "ush"); assert.equal(c.camp.ph, "gen"); assert.equal(c.camp.nom, true);
});

test("accepting after the filing deadline is refused with the reason, as on the Elections tab", () => {
  const g = mk("none");
  for (let i = 0; i < 5; i++) T(g);
  assert.equal(J(g, "return G.n.q%4>=1&&NEXTY()==Y0()"), true, "fixture: the election year's filing deadline is behind us");
  const id = prompt(g);
  g.run(`inboxAct(${id},'yes')`);
  assert.equal(camp(g).run, "none", "no candidacy was created");
  assert.match(item(g, id).res, /filing deadline/);
  T(g); assert.equal(camp(g).camp, null, "no campaign appears afterwards");
});

test("accepting in time still announces the candidacy and charges the same filing as the Elections tab", () => {
  const g = mk("none");
  const id = prompt(g); g.run(`inboxAct(${id},'yes')`);
  const c = camp(g); assert.equal(c.run, "seat"); assert.equal(c.camp.inRace, true);
  assert.equal(item(g, id).res, "You announced your candidacy.");
  assert.equal(J(g, "return G.camp.fl"), 1, "filed through the ballot-access rules");
});

test("a prompt left open after the filing deadline expires instead of offering a run that cannot happen", () => {
  const g = mk("none");
  for (let i = 0; i < 4; i++) T(g);
  const id = prompt(g);
  T(g);
  const it = item(g, id); assert.equal(it.st, "expired"); assert.match(it.res, /filing deadline/);
});

test("a stale 'stay out' answer cannot make an officeholder sit out their own re-election", () => {
  const g = newGame("OH", "D", 41); g.run("render=function(){}");
  const id = prompt(g);
  assert.equal(J(g, "return G.off>=0"), true, "fixture: the player holds office");
  g.run(`inboxAct(${id},'no')`);
  assert.equal(J(g, "return G.me.nr||null"), null, "no sit-out recorded");
  assert.equal(camp(g).run, "seat");
  assert.equal(item(g, id).res, "You hold office again.");
});
