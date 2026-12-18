"use strict";
// Found by the 2026-12 desk gameplay audit (career `networker VT D 161`, governor primary 2034): after losing a primary the
// Elections tab still read "On the ballot: Governor — Filing is behind you; the campaign below decides the result", offered
// "Withdraw from the race", and the office card invited ballot access. The campaign object lives until November, but the
// player is no longer a candidate. The screen must say so on the filed card, the office card and the detail pane.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");

const flat = h => String(h).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

// A real primary, resolved on a fresh game: the player's campaign stocks are set to nothing, so the stronger field wins.
// VT's governor is on the 2028 ballot (two-year term), so the contest is a real one and `avail` is open.
function primaryGame(lose) {
  const g = newGame("VT", "D", 41); g.run("render=function(){}");
  const out = JSON.parse(g.run(`(()=>{G.cash=200;G.run="gov";const C=buildContest("gov",NEXTY(),{npc:0});G.camp=C;CD.sel="gov";CD.ask=null;
    const live={legal:legal("gov").ok,avail:avail("gov",NEXTY()).ok,view:cdView(),detail:detailH("gov",NEXTY()),card:candCard("gov",NEXTY()),inRace:inRace(C)};
    let lost=null;
    if(__qaData.lose){const s=cs(C,G.me);s.nid=0;s.fav=-60;s.ad=0;s.gnd=0;s.end=0;primResolve(C);
      lost={out:C.out,ph:C.ph,nom:C.nom[G.me.p]&&C.nom[G.me.p].nm,view:cdView(),detail:detailH("gov",NEXTY()),card:candCard("gov",NEXTY()),inRace:inRace(C)}}
    return JSON.stringify({live,lost})})()`, { lose }));
  return { g, ...out };
}

test("a live campaign still reads as a candidacy (the normal case the fix must not break)", () => {
  const { live } = primaryGame(false);
  assert.equal(live.avail, 1, "the governorship is on the ballot");
  assert.equal(live.legal, true, "the player can qualify");
  assert.equal(live.inRace, true, "the game agrees the player is in the race");
  assert.match(live.view, /On the ballot: Governor/, "the filed card names the race");
  assert.match(flat(live.detail), /You are a declared candidate/);
  assert.match(flat(live.card), /Running/, "the office card says the player is running");
  assert.doesNotMatch(live.view, /Not on the November ballot/);
});

test("a lost primary is not a candidacy: the filed card tells the truth and offers no withdrawal", () => {
  const { lost } = primaryGame(true);
  assert.equal(lost.out, "primary", "fixture: the player lost the primary");
  assert.equal(lost.inRace, false, "the player is no longer in the race");
  assert.ok(lost.nom, "a nominee carries the party");
  const view = flat(lost.view);
  assert.match(view, /Not on the November ballot/);
  assert.match(view, new RegExp(`You lost the Democratic primary for Governor\\. ${lost.nom} is the Democratic nominee\\.`));
  assert.doesNotMatch(view, /On the ballot:/, "the false claim is gone");
  assert.doesNotMatch(view, /Withdraw from the race/, "there is nothing left to withdraw");
  assert.match(view, /You keep your State Representative seat/, "the player still holds the seat they had");
  assert.match(view, /carry into the next race/, "the consequence is stated");
});

test("the office card and detail pane stop inviting a declaration after a lost primary", () => {
  const { lost } = primaryGame(true);
  const card = flat(lost.card), detail = flat(lost.detail);
  assert.match(card, /Not on the ballot/, "the card tag is honest");
  assert.doesNotMatch(card, /Filing fee needed|Ballot access needed|Signatures needed/, "no ballot access is offered for a race that is over");
  assert.match(card, /You lost the Democratic primary/);
  assert.match(detail, /Your campaign for this office is over/);
  assert.match(detail, /not on the November ballot/);
  assert.doesNotMatch(detail, /You are a declared candidate/);
  assert.doesNotMatch(detail, /Declare candidacy/, "no button that can only fail");
  assert.match(detail, /You keep your State Representative seat/);
});

test("the office grid offers no withdrawal and records no sit-out after a lost primary", () => {
  const { g } = primaryGame(true);
  const grid = flat(g.run(`(()=>{CD.open=true;return cdView()})()`));
  assert.equal(g.run("!!G.me.nr"), false, "rendering the grid records no sit-out decision");
  assert.doesNotMatch(grid, /Withdraw from the race/, "there is no campaign to withdraw");
  assert.doesNotMatch(grid, /Not seeking re-election/, "no sit-out card that would record a decision about the next election");
  assert.match(grid, /you are not on the November ballot/, "the grid says the race is over");
  // and a live campaign still offers the withdrawal it should
  const live = primaryGame(false).g;
  const liveGrid = flat(live.run(`(()=>{CD.open=true;return cdView()})()`));
  assert.match(liveGrid, /Setting aside your filed campaign/, "a live filed campaign can still be set aside");
});

test("a lost primary stops new hires but lets the player release the staff it still charges for", () => {
  const g = primaryGame(false).g;
  g.run(`G.cash=500;CD.sel="gov";hqHire("mgr",true)`);
  assert.equal(g.run("!!G.hq.mgr"), true, "fixture: a campaign manager is hired");
  const sal = g.run("hqPayroll(G.camp)");
  assert.ok(sal > 0, "the manager carries a salary");
  // lose the primary: payroll keeps running until November
  g.run(`(()=>{const C=G.camp;const s=cs(C,G.me);s.nid=0;s.fav=-60;s.ad=0;s.gnd=0;s.end=0;primResolve(C)})()`);
  assert.equal(g.run("inRace(G.camp)"), false);
  const cash0 = g.run("G.cash");
  g.run("hqPay(G.camp)");
  assert.ok(Math.abs(g.run("G.cash") - (cash0 - sal)) < 1e-6, "the salary is still charged");
  const refused = g.run(`(hqHire("mgr",true),msg)`);
  assert.match(String(refused), /cannot hire/i, "hiring is closed once the race is over");
  assert.equal(g.run("!!G.hq.mgr"), true, "the refused hire changed nothing");
  g.run(`hqHire("mgr",false)`);
  assert.equal(g.run("!!G.hq.mgr"), false, "releasing staff is allowed");
  const cash1 = g.run("G.cash");
  g.run("hqPay(G.camp)");
  assert.equal(g.run("G.cash"), cash1, "no salary is charged after release");
});

test("an independent who lost the primary sees the independent's share, not the party nominee's", () => {
  // Found behind the audit's second false lead (WA/D/198, governor 2044): the campaign card already reads
  // the three-way share, and this guard keeps it that way.
  const g = primaryGame(false).g;
  const r = JSON.parse(g.run(`(()=>{const C=G.camp;const s=cs(C,G.me);s.nid=0;s.fav=-60;s.ad=0;s.gnd=0;s.end=0;primResolve(C);
    C.ind=G.me;C.indN="Independent";C.out=null;C.ph="gen";
    const p=pollOf(C),V=p.V||{},html=vE();
    return JSON.stringify({ind:+(100*(V.I||0)).toFixed(1),dem:+(100*(V.D||0)).toFixed(1),html,mine:inRace(C)})})()`));
  assert.equal(r.mine, true, "the player is on the November ballot as an independent");
  assert.ok(r.ind >= 1, `the independent has a measurable share (${r.ind})`);
  assert.ok(r.dem - r.ind > 10, `the two shares are far apart, so the check can fail (${r.dem} vs ${r.ind})`);
  assert.ok(r.html.includes(`>${r.ind}%<`), `the big number is the independent's share (${r.ind}%)`);
  assert.ok(!r.html.includes(`>${r.dem}%<`), `the party nominee's share is not shown as the player's (${r.dem}%)`);
  assert.match(r.html, /Three-way/);
});

test("the lost race belongs to one office only", () => {
  const { g } = primaryGame(true);
  const other = flat(g.run(`candCard("ush",NEXTY())`));
  assert.doesNotMatch(other, /lost the Democratic primary/, "the U.S. House card is not marked by the governor race");
  assert.doesNotMatch(flat(g.run(`detailH("ush",NEXTY())`)), /Your campaign for this office is over/);
});

test("a nominee's name is escaped on both screens", () => {
  const g = newGame("VT", "D", 41); g.run("render=function(){}");
  const html = g.run(`(()=>{G.run="gov";const C=buildContest("gov",NEXTY(),{npc:0});G.camp=C;const s=cs(C,G.me);s.nid=0;s.fav=-60;s.ad=0;s.gnd=0;s.end=0;
    primResolve(C);C.nom[G.me.p].nm="<img src=x onerror=alert(1)>";return JSON.stringify({v:cdView(),c:candCard("gov",NEXTY())})})()`);
  const { v, c } = JSON.parse(html);
  assert.doesNotMatch(v, /<img/, "the filed card escapes the nominee");
  assert.doesNotMatch(c, /<img/, "the office card escapes the nominee");
  assert.match(v, /&lt;img/, "the name is shown, escaped");
});
