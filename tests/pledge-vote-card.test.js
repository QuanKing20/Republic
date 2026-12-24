"use strict";
// The close-vote card must tell the player about an open promise of their vote on that bill.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function setup() { const g = load(); g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Pledge QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}'); for (let i = 0; i < 3; i++) g.run("tick()"); return g; }
const J = (g, c) => JSON.parse(g.run(`JSON.stringify(${c})`));
test("a promised vote is named, with the side, on the vote card text", () => {
  const g = setup();
  const r = J(g, `(()=>{const m=members(pch()).find(x=>!x.P&&x.id);const b={id:991,t:"Test Act"};G.dl=G.dl||[];const none=myPledge(b);mkDeal({k:"trade",by:"me",mid:m.id,bill:991,t:"vote for Test Act",side:1});const yea=myPledge(b);G.dl.find(d=>d.bill==991).side=0;return {none,yea,nay:myPledge(b),nm:m.nm}})()`);
  assert.equal(r.none, "");
  assert.match(r.yea, /promised .* your Yea on it/);
  assert.match(r.nay, /your Nay on it/);
});
test("a closed promise is not mentioned", () => {
  const g = setup();
  const r = J(g, `(()=>{const m=members(pch()).find(x=>!x.P&&x.id);const b={id:992,t:"T"};mkDeal({k:"trade",by:"me",mid:m.id,bill:992,t:"vote for T",side:1});G.dl.find(d=>d.bill==992).st="kept";return myPledge(b)})()`);
  assert.equal(r, "");
});
