"use strict";
// States open in balance on their real figures: unemployment holds near its real rate for the first quarters, and a state well above the federal minimum wage is not rolled back to it.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function game(sd) {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st: "OH", pt: "D", sd, nm: "T", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0`);
  return run;
}
test("with nothing changed, California, Texas and South Dakota stay within half a point of their real unemployment for two quarters", () => {
  const run = game(5);
  const real = { CA: 5.0, TX: 4.3, SD: 2.0 };
  for (let q = 0; q < 2; q++) run("tick(1)");
  for (const [st, u] of Object.entries(real)) assert.ok(Math.abs(run(`G.S.${st}.u`) - u) < 0.5, `${st} ${run(`G.S.${st}.u`)} against ${u}`);
});
test("Florida keeps its $15 minimum wage through eight quarters in six different worlds", () => {
  for (const sd of [7, 8, 9, 10, 11, 12]) {
    const run = game(sd);
    for (let q = 0; q < 8; q++) run("tick(1)");
    assert.ok(run("G.S.FL.mw") >= 15, `seed ${sd}: ${run("G.S.FL.mw")}`);
  }
});
test("a save made before the settled start (a state with only a fixed offset s.uc) keeps that offset", () => {
  const run = game(5);
  const step = uc => Number(run(`(()=>{const c=JSON.parse(JSON.stringify(G.S.OH));delete c.ucs;delete c.uq;c.uc=${uc};const R0=R;stepS(c,{});R=R0;return c.u})()`));
  const d = step(2) - step(0);
  assert.ok(Math.abs(d - .35 * 2) < .05, `a fixed offset of 2 moves the quarter's unemployment by about 0.7: ${d}`);
});
test("New York and Oregon open on their statewide minimum wages, not the New York City and Portland rates", () => {
  const run = game(5);
  assert.equal(run("G.S.NY.mw"), 16);
  assert.equal(run("G.S.OR.mw"), 15.55);
});
