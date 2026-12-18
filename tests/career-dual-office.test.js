"use strict";
// Found by the natural-career matrix (networker, NY, Democrat, seed 32, quarter 118): a sitting governor who won a U.S. Senate race was a Senator and the
// Governor at once (diag pos.unique, critical). The seat branch of the player's election now vacates the governorship first (the party fields a successor).
// A loss leaves the governor in office. (The fixture governor carries me.hi=2 as a natural one does; the readiness checklist now counts in party nominations.) Which seed wins depends on the world, so each state tries a few seeds and the test requires that a win occurred.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js"), { asGov } = require("./m14b-helpers.js");

function attempt(st, sd) {
  const g = newGame(st, "D", sd); g.run("render=function(){}"); asGov(g);
  /* the game starts the player in the state House; a governor has no legislative seat, so the fixture gives it to a newcomer */
  g.run("(()=>{const i=G.leg.findIndex(m=>m.P);if(i>=0)G.leg[i]=freshFor('SH',G.leg[i].dl,G.me.p);IX=null})()");
  let ok = false;
  for (let i = 0; i < 60 && !ok; i++) { ok = g.run("avail('uss',NEXTY()).ok&&!govUpC(G.home,NEXTY())&&G.off==1"); if (!ok) g.run("tick(1)"); }
  if (!ok) return null;
  return JSON.parse(g.run(`JSON.stringify((()=>{G.me.nid=100;G.me.fav=60;G.me.yrs=10;/* a natural governor has me.hi=2 (the fixture skips the election that sets it) */G.me.hi=2;G.run='uss';ensureCamp(true);const yr=G.camp.yr;campElection(yr,[],0);
    const held=[members('SH').some(m=>m.P),members('SS').some(m=>m.P),members('USH').some(m=>m.P),members('USS').some(m=>m.P),!!(G.gov&&G.gov.P),!!(G.prs&&G.prs.P)].filter(Boolean).length;
    return{off:G.off,held,gov:G.gov&&{P:!!G.gov.P,p:G.gov.p},me:G.me.p}})())`));
}
for (const st of ["NY", "FL", "VA"]) {
  test(`${st}: a governor who wins a Senate seat leaves the governorship; a governor who loses keeps it; nobody holds two offices`, () => {
    let won = null, lost = null;
    for (let sd = 30; sd < 44 && !(won && lost); sd++) { const r = attempt(st, sd); if (!r) continue; r.sd = sd; if (r.off == 5) won = won || r; else lost = lost || r; }
    assert.ok(won, "fixture: some seed wins the Senate race");
    assert.equal(won.held, 1, "a winner holds exactly one office: " + JSON.stringify(won));
    assert.equal(won.gov.P, false, "the governorship passed to someone else");
    assert.equal(won.gov.p, won.me, "the successor is of the player's party");
    if (lost && lost.off == 1) { assert.equal(lost.held, 1); assert.equal(lost.gov.P, true, "a governor who loses the Senate race is still governor"); }
  });
}
