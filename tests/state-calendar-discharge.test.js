"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
// Controlled calendar fixture: leader opposes; counted supporters are known, not randomized.
function callup(ch, waited, share) {
  const g = newGame("OH", "D", 8);
  return g.run(`(()=>{G.bills=[];G.act={};const {ch,waited,share}=__qaData,M=members(ch),leader=G.ld[ch].lead;
    const voters=M.filter(m=>!m.P&&m.id!==leader),yes=new Set(voters.slice(0,Math.ceil(M.length*share)).map(m=>m.id));
    V=m=>yes.has(m.id)?1:-1;
    const sponsor=voters[0],b=fileBill(mkB("Calendar Callup Test Act",[{t:"sp",k:"inf",d:90}],sponsor,h0(),G.bid++),ch);
    b.st="calendar";b.cal=waited;b.lref=0;b.fv=1;schedule(ch);
    return {scheduled:!!b.sched,disch:!!b.disch,petition:!!b.dp,support:b.sc.all};})()`, { ch, waited, share });
}
for (const ch of ["SH","SS","USS"]) {
  test(`${ch}: six-quarter majority call-up schedules but does not enact`,()=>{
    const r=callup(ch,6,.6);assert.equal(r.scheduled,true);assert.equal(r.disch,true);assert.equal(r.petition,false);
  });
  test(`${ch}: neither premature nor minority-backed calendar call-up`,()=>{
    assert.equal(callup(ch,5,.6).scheduled,false);
    assert.equal(callup(ch,6,.4).scheduled,false);
  });
}
test("U.S. House retains its separate discharge petition",()=>{
  const r=callup("USH",8,.75);assert.equal(r.scheduled,false);assert.equal(r.disch,false);assert.equal(r.petition,false);
});
