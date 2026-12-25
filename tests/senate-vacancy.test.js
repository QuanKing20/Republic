"use strict";
// How a state fills a U.S. Senate vacancy (Pew Research Center 2024, Wikipedia 2025): special election only, same-party appointment, party list, or free appointment.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const world = () => { const g = load(); g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Vacancy QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}'); for (let i = 0; i < 2; i++) g.run("tick()"); return g; };
const J = (g, c) => JSON.parse(g.run(`JSON.stringify(${c})`));
test("the table has the states the sources name", () => {
  const t = J(world(), "SVAC");
  for (const st of ["KY", "ND", "RI", "WI"]) assert.equal(t[st], "S", st + " fills a Senate vacancy by special election only");
  for (const st of ["AZ", "NV", "OK", "OR"]) assert.equal(t[st], "P", st + " requires a same-party appointee");
  for (const st of ["HI", "MD", "MT", "NC", "WV", "WY", "UT"]) assert.equal(t[st], "L", st + " appoints from a party list");
  for (const st of ["OH", "TX", "CA", "NY"]) assert.equal(t[st], undefined);
});
test("a special-election state never gets a gubernatorial appointee; a same-party state gets one of the departed senator's party", () => {
  const g = world();
  const r = J(g, `(()=>{const sen=members("USS").find(x=>!x.P&&x.st==G.home);const o={};
    G.gov=Object.assign({},G.gov,{P:0,p:sen.p=="D"?"R":"D"});
    for(const st of ["WI","AZ","OH"]){G.home=st;sen.st=st;const sc=mdSucceed(sen,"USS");o[st]=sc?{p:sc.w.p,app:!!sc.app,how:sc.how}:null}
    return {o,senp:sen.p,govp:G.gov.p}})()`);
  assert.equal(r.o.WI, null, "Wisconsin: special election only");
  assert.notEqual(r.senp, r.govp, "the fixture has a governor of the other party");
  assert.ok(r.o.AZ, "Arizona produced an appointee");
  assert.equal(r.o.AZ.p, r.senp, "Arizona: same party as the departed senator");
  assert.match(r.o.AZ.how, /as the law requires/);
  assert.ok(r.o.OH, "Ohio produced an appointee");
  assert.equal(r.o.OH.p, r.govp, "Ohio: the governor appoints freely, so a governor of the other party takes the seat");
});
