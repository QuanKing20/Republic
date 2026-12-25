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
