// Duplicate detection compares complete normalized provisions: genuinely different bills pass, true duplicates are blocked.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const fresh = () => { const g = newGame("OH", "D", 21); g.run("lbills=function(){};scandal=function(){};G.bills=[]"); return g };
const sig = (g, t) => g.run(`provSig(parse(${JSON.stringify(t)},G.S.OH).P)`);
test("provisions that differ in timing, duration, amount or level have different signatures", () => {
  const g = fresh();
  const a = sig(g, "Raise the minimum wage to $9.50 an hour starting next year");
  assert.notEqual(a, sig(g, "Raise the minimum wage to $9.50 an hour"), "start delay matters");
  assert.notEqual(a, sig(g, "Raise the minimum wage to $9.75 an hour starting next year"), "level matters");
  assert.notEqual(sig(g, "Cut corporate tax by 1 point for 3 years"), sig(g, "Cut corporate tax by 1 point for 2 years"), "duration matters");
  assert.notEqual(sig(g, "Raise sales tax by 0.2 points"), sig(g, "Raise sales tax by 0.3 points"), "amount matters");
});
test("identical provisions have the same signature however the sentence is worded", () => {
  const g = fresh();
  const a = sig(g, "Raise sales tax by 0.2 points");
  assert.ok(a.length > 10 && a.includes("0.2"), "the reference text produced a real provision: " + a);
  for (const t of ["Increase the sales tax by 0.2 percentage points", "Raise the sales tax by 0.2 points.", "RAISE SALES TAX BY 0.2 POINTS"]) assert.equal(sig(g, t), a, t);
  assert.notEqual(sig(g, "Raise sales tax by 0.3 points"), a, "a different amount is a different bill");
});
test("a decimal written without its leading zero keeps its size (.2 is 0.2, never 2)", () => {
  const g = fresh();
  const a = sig(g, "Raise sales tax by 0.2 points");
  assert.equal(sig(g, "Raise sales tax by .2 points"), a);
  assert.equal(sig(g, "Raise the sales tax by .2 points. Cut corporate tax by 1 point"), sig(g, "Raise the sales tax by 0.2 points. Cut corporate tax by 1 point"));
  assert.equal(g.run(`parse("Raise the minimum wage by $.50",G.S.OH).P[0].d`), g.run(`parse("Raise the minimum wage by $0.50",G.S.OH).P[0].d`));
});
test("a different bill is filed, and the true duplicate is refused with a reason", () => {
  const g = fresh(); g.run("render=function(){};G.cap=9;G.bud=99999");
  const file = t => { g.run(`TXT=${JSON.stringify(t)};ICH='';an()`); g.run("DR.acc=1;G.cap=9;G.fl=0;intro()"); return g.run("G.bills.filter(b=>b.sp.id==0).length") };
  const n1 = file("Raise the minimum wage to $9.50 an hour starting next year");
  assert.equal(n1, 1);
  const n2 = file("Raise the minimum wage to $9.50 an hour"); assert.equal(n2, 2, "different start date is a different bill");
  const n3 = file("Raise the minimum wage to $9.50 an hour"); assert.equal(n3, 2, "the exact same provisions are blocked");
  assert.match(g.run("msg"), /already have/);
});
test("members' own bills are never duplicates of a bill already moving in the same chamber (BL-004)", () => {
  const g = newGame("OH", "D", 91); g.run("render=function(){}");
  for (let i = 0; i < 14; i++) g.run("tick(1)");
  // Compare the version each chamber is actually considering. Two bills introduced with the same text in different
  // chambers and then amended differently (a House version cut in half, a Senate version given a funding source) are
  // not duplicates in effect, and the game lets both move. Introduced text alone is the wrong key for this invariant.
  const dup = g.run(`(()=>{const seen={},d=[];for(const b of G.bills.filter(b=>['committee','calendar','conference'].includes(b.st))){const k=b.ch+'|'+provSig((b.ver&&b.ver[b.ch])||b.p);if(seen[k])d.push(b.t+' '+b.ch);seen[k]=1}return JSON.stringify(d)})()`);
  assert.equal(dup, "[]");
});
