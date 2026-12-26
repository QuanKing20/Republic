"use strict";
// Ordinary ways a player writes a time limit, a start date, an amount or who is covered must reach the same provision as the canonical wording.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const g = previewLoader()();
g.run('newGame({st:"OH",pt:"D",sd:33,nm:"P",start:"office",age:41,se:"safe"});G.intro=0;MN.on=0;render=function(){}');
const P = (t) => JSON.parse(g.run(`JSON.stringify((()=>{const r=parse(${JSON.stringify(t)},G.S[G.home],false);return{p:r.P.map(p=>({t:p.t,len:p.len,until:p.until,dl:p.dl,g:p.g,k:p.k,v:p.v,d:D(p,h0())})),bad:(r.bad||[]).map(b=>b.why||b.r||"")}})())`));
const one = (t) => { const r = P(t); assert.deepEqual(r.bad, [], t + " rejected: " + r.bad.join("; ")); assert.equal(r.p.length, 1, t); return r.p[0]; };
test("a sentence that only limits an earlier provision applies to it (the exact sentence from the bug report)", () => {
  const p = one("Spend $50 million on schools. This program expires in 5 years.");
  assert.equal(p.until, 20); assert.match(p.d, /expiring in 5 years/);
  for (const t of ["Spend $50 million on schools. This program ends after 5 years.", "Spend $50 million on schools. The program will expire in five years.", "Spend $50 million on schools. It expires in 5 years.", "Spend $50 million on schools. This law sunsets in 5 years.", "Spend $50 million on schools. This provision expires after 5 years.", "Spend $50 million on schools, expiring in 5 years."])
    assert.equal(one(t).until, 20, t);
  assert.equal(one("Spend $50 million on schools. The funding lasts 5 years.").len, 20);
  assert.equal(one("Cut sales tax by 1 point. This cut lasts 2 years.").len, 8);
});
test("a start date written before, after or in its own sentence reaches the provision", () => {
  for (const t of ["Beginning in 2 years, spend $20 million on housing.", "Spend $20 million on housing, effective in 2 years.", "Spend $20 million on housing starting in 2 years.", "Spend $20 million on housing. This takes effect in 2 years."])
    assert.equal(one(t).dl, 8, t);
  assert.equal(one("Cut the sales tax by 1 point, starting next year.").dl > 0, true);
  assert.equal(one("Cut sales tax by 1 point. Takes effect immediately.").dl, 0);
});
test("'this act' limits every provision so far; 'this program' only the sentence before; a limit with nothing before it says so", () => {
  const r = P("Spend $50 million on schools. Raise sales tax by 0.2 points. This act expires in 3 years.");
  assert.deepEqual(r.p.map(p => p.until), [12, 12]);
  const q = P("Spend $50 million on schools. Raise sales tax by 0.2 points. This program expires in 3 years.");
  assert.deepEqual(q.p.map(p => p.until), [undefined, 12]);
  const z = P("This program expires in 5 years."); assert.equal(z.p.length, 0); assert.match(z.bad[0], /no earlier provision/);
  const far = P("Spend $50 million on schools. This program expires in 50 years."); assert.equal(far.p[0].until, undefined, "limits longer than 20 years are refused and not applied"); assert.match(far.bad[0], /between 1 quarter and 20 years/);
});
test("spelled-out amounts and fractions of a point read as numbers", () => {
  assert.match(one("Allocate fifty million dollars to schools.").d, /\$50 million/);
  assert.match(one("Raise income tax by half a point.").d, /0\.5 points/);
  assert.match(one("Raise income tax by a quarter of a point.").d, /0\.25 points/);
});
test("low-income does not turn a sales-tax exemption into an income-tax one, and 'people over 65' means seniors", () => {
  assert.match(one("Exempt low-income households from the sales tax.").d, /from the sales tax/);
  assert.match(one("Exempt people over 65 from the income tax.").d, /seniors/);
});
test("a start date and an end date in one sentence are both kept, in either order", () => {
  for (const t of ["Spend $20 million on housing, which takes effect in 2 years and expires in 4 years.", "Spend $20 million on housing. It takes effect in 2 years and expires in 4 years.", "Spend $20 million on housing. This expires in 4 years and takes effect in 2 years.", "Spend $20 million on housing, expiring in 4 years and starting in 2 years.", "Spend $20 million on housing, starting in 2 years and expiring in 4 years."]) {
    const p = one(t); assert.equal(p.dl, 8, "start lost: " + t); assert.equal(p.until, 16, "expiry lost: " + t);
  }
  const z = P("It takes effect in 2 years and expires in 4 years."); assert.equal(z.p.length, 0); assert.match(z.bad[0], /no earlier provision/);
});
