"use strict";
// Promises to vote are judged by the recorded roll call, not by what anyone hoped. A member who
// votes Yea on a bill they promised to back keeps their word; a Nay breaks it; Not Voting leaves the
// promise open; a bill decided without a recorded vote leaves it unresolved, with that reason stated.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness");
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const BILL = id => `{id:${id},t:"Water Bond Act",sp:{id:0,p:G.me.p},p:[],i:0,cmt:{},ver:{},rc:[]}`;

test("a member's promise is settled by the recorded roll call and nothing else", () => {
  const g = newGame("OH", "D", 14);
  const r = J(g, `(()=>{
    const b=${BILL(910001)};
    const M=members("SH"),o=M.find(m=>!m.P);
    const deal={id:1,st:"open",by:"them",mid:o.id,bill:b.id,t:"vote for the Water Bond Act"};G.dl.push(deal);
    const c=chamberVote(b,"SH",[],"passage");relUpdate(c.M,b,c.yes);
    return {v:o.v,st:deal.st,end:deal.end,codes:c.M.map(m=>m.v),recorded:!!b.rcl,rc:b.rc.length,
      count:{y:c.rc.y,n:c.rc.n,p:c.rc.p,nv:c.rc.nv}}})()`);
  assert.equal(r.recorded, true, "the vote leaves a roll-call record on the bill");
  assert.equal(r.rc, 1, "one recorded roll call");
  assert.ok(r.codes.every(v => [0, 1, 2, 3].includes(v)), "four codes only");
  const want = r.v === 1 ? "kept" : r.v === 0 ? "broken" : "open";
  assert.equal(r.st, want, `member voted ${r.v}; the promise is ${want}`);
  if (r.st !== "open") assert.ok(r.end != null, "a settled promise is dated");
  assert.ok(r.count.y + r.count.n + r.count.p + r.count.nv > 0, "the record carries the count");
});

test("the player's promise is judged by the player's own recorded vote, both directions", () => {
  const g = newGame("OH", "D", 14);
  const r = J(g, `(()=>{
    const out={};
    for(const code of [1,0,2]){
      const b={id:920000+code,t:"Water Bond Act",sp:{id:0,p:G.me.p},p:[],i:0,cmt:{},ver:{},rc:[]};
      const back={id:10+code,st:"open",by:"me",bill:b.id,side:1,t:"back the Water Bond Act"};
      const stop={id:20+code,st:"open",by:"me",bill:b.id,side:0,t:"oppose the Water Bond Act"};
      G.dl.push(back,stop);G.act["v"+b.id]=code;
      const c=chamberVote(b,"SH",[],"passage");relUpdate(c.M,b,c.yes);
      const me=c.M.find(m=>m.P);
      out[code]={recorded:me.v,back:back.st,stop:stop.st};
    }
    return out})()`);
  assert.equal(r[1].recorded, 1);
  assert.equal(r[1].back, "kept", "a Yea keeps a promise to back the bill");
  assert.equal(r[1].stop, "broken", "a Yea breaks a promise to oppose it");
  assert.equal(r[0].back, "broken");
  assert.equal(r[0].stop, "kept", "a Nay keeps a promise to oppose it");
  assert.equal(r[2].back, "broken", "Present neither keeps nor satisfies a vote promise");
  assert.equal(r[2].stop, "broken");
});

test("a bill decided without a recorded vote leaves the promise unresolved and says why", () => {
  const g = newGame("OH", "D", 14);
  const r = J(g, `(()=>{
    const b=${BILL(930001)},M=members("SH"),o=M.find(m=>!m.P);
    const d={id:31,st:"open",by:"them",mid:o.id,bill:b.id,t:"vote for the Water Bond Act"};
    G.dl.push(d);b.st="law";G.done.push(b);pledgesDue();
    return {st:d.st,why:d.why||"",recorded:!!b.rcl,end:d.end}})()`);
  assert.equal(r.recorded, false, "no roll call in this fixture");
  assert.equal(r.st, "void", "not called kept or broken without evidence");
  assert.match(r.why, /without the recorded vote/);
  assert.equal(r.end, g.run("G.n.q"), "the end is dated");
});

test("an archived bill does not void a live promise on another bill", () => {
  const g = newGame("OH", "D", 14);
  const r = J(g, `(()=>{
    const live=${BILL(940001)},old=${BILL(940002)},M=members("SH"),o=M.find(m=>!m.P);
    G.bills.push(live);G.arch.push(old);
    const d={id:41,st:"open",by:"them",mid:o.id,bill:live.id,t:"vote for the Water Bond Act"};
    G.dl.push(d);pledgesDue();return d.st})()`);
  assert.equal(r, "open", "the promise waits for its own bill's vote");
});

test("election night shows the legislative-record term only when the experiment switch is on", () => {
  const g = newGame("OH", "D", 14);
  const off = g.run("pollEx('pres').map(t=>t[0])");
  assert.ok(!off.includes("Legislative record"), "default build: no record term");
  const on = g.run("(()=>{ELX=1;const a=pollEx('pres').map(t=>t[0]);ELX=0;return a})()");
  assert.ok(on.includes("Legislative record"), "ELX 1: the term is present and can be explained");
});
