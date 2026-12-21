"use strict";
// Campaign lifecycle review (2026-12-14). The prompt "Supporters urge you to run again" must behave the same way the Elections tab does, in every
// state a campaign can be in when it is answered: holding a nomination, inside a live primary, or with no campaign at all.
// Fixtures are CONTROLLED (the player is put out of office with G.off=-1 and given funds); everything after that goes through setRun, tick and inboxAct.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");

const J = (g, c) => JSON.parse(g.run(`JSON.stringify((()=>{${c}})())`) ?? "null");
const T = g => { g.run("tick()"); g.run("try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}"); };
function mk(run, seed = 41, cash = 400) {
  const g = newGame("OH", "D", seed); g.run("render=function(){}");
  // CH66: a former officeholder is a challenger in the new cycle and must qualify; give the fixture fresh signatures.
  g.run(`G.off=-1;G.me.held=1;G.cash=${cash};G.me.gr=G.me.gr||{sig:0,acc:[],ev:{}};G.me.gr.sig=100;syncSeat();setRun(${JSON.stringify(run)})`); return g;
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

// Campaign stability closure (2026-12-15): D1-D5 and the adjacent other-office decline path.
test("accepting as the own-seat nominee keeps the nomination on the ballot with accurate wording and no new announcement", () => {
  const g = nominee("seat"), before = camp(g), id = prompt(g);
  const digBefore = J(g, `return (G.dig||[]).filter(x=>/You announced a comeback campaign\\./.test(x.t||"")).length`);
  g.run(`inboxAct(${id},'yes')`);
  assert.deepEqual(camp(g), before, "own-seat nomination, run state and campaign are unchanged");
  const it = item(g, id); assert.equal(it.st, "done");
  assert.match(it.res, /nomination/, "the record names the nomination");
  assert.match(it.res, /name stays on the November ballot/);
  assert.doesNotMatch(it.res, /announced your candidacy/i);
  const digAfter = J(g, `return (G.dig||[]).filter(x=>/You announced a comeback campaign\\./.test(x.t||"")).length`);
  assert.equal(digAfter, digBefore, "no new comeback announcement is recorded");
  T(g); assert.equal(camp(g).camp.nom, true, "still the nominee a quarter later");
});

test("accepting after the filing deadline keeps the filing deadline reason when render() runs and clears msg", () => {
  // Unlike mk(), this fixture leaves the real render() in place: render0() resets msg="" after the toast, which is
  // why the Node test with a stubbed render() missed the lost refusal reason (PR #265 D2).
  const g = newGame("OH", "D", 41);
  g.run(`G.off=-1;G.me.held=1;G.cash=9000;syncSeat();setRun('none')`);
  for (let i = 0; i < 5; i++) T(g);
  assert.equal(J(g, "return G.n.q%4>=1&&NEXTY()==Y0()"), true, "fixture: the filing deadline is behind us");
  const id = prompt(g);
  g.run(`inboxAct(${id},'yes')`);
  assert.equal(camp(g).run, "none", "no candidacy was created");
  const it = item(g, id); assert.equal(it.st, "done");
  assert.match(it.res, /filing deadline for this year’s election has passed/, "the refusal reason survives rendering");
  assert.doesNotMatch(it.res, /not a candidate for your old seat/);
});

test("no run prompt is generated after the filing deadline; the next cycle can still post one", () => {
  const g = mk("none", 41, 9000);
  g.run("G.n.q=6;G.inbox=G.inbox.filter(i=>i.k!=='run')");
  assert.equal(J(g, "return {filingOpen:filingOpen(),nexty:NEXTY(),y0:Y0()}.filingOpen"), false, "fixture: 2028 Q3 filing is closed");
  g.run("const _r=rnd;rnd=()=>0.9;try{genOut()}finally{rnd=_r}");
  assert.equal(J(g, "return G.inbox.filter(i=>i.k=='run'&&i.st=='open').length"), 0, "no prompt while filing is closed");
  g.run("G.n.q=8;const _r2=rnd;rnd=()=>0.9;try{genOut()}finally{rnd=_r2}");
  const it = J(g, "const i=G.inbox.find(i=>i.k=='run'&&i.st=='open');return i?{yr:i.yr,nexty:NEXTY()}:null");
  assert.ok(it, "a prompt for the next cycle is still generated");
  assert.equal(it.yr, 2030); assert.equal(it.nexty, 2030);
});

test("a run prompt expires at the filing deadline even while the player runs for another office, and future-cycle prompts stay open", () => {
  const g = mk("none", 41, 9000);
  for (let i = 0; i < 4; i++) T(g);
  assert.equal(J(g, "return G.n.q%4==0&&NEXTY()==Y0()"), true, "fixture: 2028 Q1, before the deadline");
  const id1 = prompt(g);
  const id2 = J(g, `return post('run',{key:'runFuture',yr:NEXTY()+4,t:'Supporters urge you to run again',body:'x',why:'y',dl:3,opts:[{id:'yes',l:'y'},{id:'no',l:'n'}],pri:1}).id`);
  g.run("setRun('ush')");
  assert.equal(camp(g).run, "ush", "fixture: the player declared for U.S. House");
  T(g);
  assert.equal(J(g, "return G.n.q%4>=1&&NEXTY()==Y0()"), true, "fixture: the filing deadline has passed");
  const a = item(g, id1), b = item(g, id2);
  assert.equal(a.st, "expired"); assert.match(a.res, /filing deadline/);
  assert.equal(b.st, "open", "a prompt for a later cycle is not ended by this deadline");
  assert.equal(camp(g).run, "ush", "the other-office campaign is untouched");
});

test("accepting while in a live primary for another office discloses that campaign is set aside with the return window", () => {
  const g = mk("ush", 41, 9000), before = camp(g), id = prompt(g);
  assert.equal(before.camp.k, "ush"); assert.equal(before.camp.ph, "prim");
  g.run(`inboxAct(${id},'yes')`);
  const c = camp(g);
  assert.equal(c.run, "seat"); assert.equal(c.camp.k, "seat"); assert.equal(c.camp.ph, "prim");
  assert.ok(c.cst.includes("2028ush"), "the other primary is kept recoverably");
  const it = item(g, id);
  assert.match(it.res, /set aside/); assert.match(it.res, /U\.S\. House/);
  assert.match(it.res, /filing deadline/); assert.match(it.res, /return to it/);
  assert.equal(J(g, "return !!(G.cst&&G.cst['2028ush']&&!G.cst['2028ush'].dead)"), true);
});

test("declining while in a live primary for another office leaves that campaign untouched and says so", () => {
  const g = mk("ush", 41, 9000), before = camp(g), id = prompt(g);
  g.run(`inboxAct(${id},'no')`);
  assert.deepEqual(camp(g), before, "run, live primary and stashes are unchanged");
  const it = item(g, id); assert.equal(it.st, "done");
  assert.match(it.res, /U\.S\. House/);
  assert.match(it.res, /not affected|continues|unchanged/);
  assert.doesNotMatch(it.res, /withdrew/i);
  T(g);
  const c = camp(g); assert.equal(c.run, "ush"); assert.equal(c.camp.k, "ush"); assert.equal(c.camp.ph, "prim");
});
