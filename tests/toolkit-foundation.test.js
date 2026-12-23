"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { scan, locate } = require("../tools/dev/intel");
const { minimize } = require("../tools/dev/replay-minimize");
test("advisory map finds symbols and possible tests without reading non-source records", () => {
  const index = scan([{file:"src/vote.js",text:"// function fake(){}\nfunction voteCount(){}\nconst ballot = 1;function finalize(){}"},{file:"tests/roll.test.js",text:"voteCount()"},{file:"assets/private.json",text:"function secret(){}"}]);
  assert.equal(index.symbols.length,3);
  assert.deepEqual(locate(index,"voteCount")[0],{file:"src/vote.js",line:2,name:"voteCount",score:10,suggestedTests:["tests/roll.test.js"]});
  assert.deepEqual(locate(index,"secret"),[]);
  assert.throws(()=>locate(index,""));
});
test("replay removes noise but refuses a different failure signature", async () => {
  const actions = ["noise","open","wrong","noise","close","noise"];
  const result = await minimize(actions, xs => xs.includes("open") && xs.includes("close") ? "target" : xs.includes("wrong") ? "other" : null);
  assert.equal(result.status,"reproduced"); assert.deepEqual(result.actions,["open","close"]); assert.equal(actions.length,6);
});
test("replay handles a zero-action failure and budget limit", async () => {
  const zero = await minimize([1,2,3],()=>"target"); assert.deepEqual(zero.actions,[]);
  const limited = await minimize([1,2,3],xs=>xs.length ? "target" : null,{maxRuns:4}); assert.equal(limited.budgetLimited,true); assert.equal(limited.runs,4);
});
test("replay reports nonreproduction or instability and rejects invalid oracle output", async () => {
  assert.equal((await minimize([],()=>null)).status,"not-reproduced");
  let n=0; assert.equal((await minimize([1],()=>++n===1?"target":null)).status,"unstable");
  await assert.rejects(()=>minimize([],()=>false),/invalid failure signature/);
});
test("caller mutation cannot change the original or the candidate sequence", async () => {
  const actions=[{id:1},{id:2}];
  const r=await minimize(actions,xs=>{const yes=xs.some(x=>x.id===2);xs.forEach(x=>x.id=0);return yes?"target":null;});
  assert.deepEqual(actions,[{id:1},{id:2}]); assert.deepEqual(r.actions,[{id:2}]);
});
