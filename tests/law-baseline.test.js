"use strict";
// The Laws tab shows the rules already in force, read live from the state model (never a copy) and apart from enacted laws.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function game(st) {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st, pt: "D", sd: 3, nm: "Tester", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0`);
  return run;
}
test("the baseline panel shows the state's own current numbers, separate from enacted laws", () => {
  const run = game("OH");
  const html = run("vLaws()");
  assert.match(html, /Rules in force today in Ohio/);
  assert.match(html, /Not a law you passed/);
  const v = JSON.parse(run(`JSON.stringify({inc:G.S.OH.tx.inc,sal:G.S.OH.tx.sal,mw:G.S.OH.mw})`));
  assert.ok(html.includes(`<b>${run(`f1(${v.inc})`)}%</b><small>Income tax`), "income tax is the state's value");
  assert.ok(html.includes(`<b>${run(`f1(${v.sal})`)}%</b><small>Sales tax`));
  assert.ok(html.includes(`<b>$${run(`f2(${v.mw})`)} an hour</b><small>Minimum wage`));
  assert.ok(html.indexOf("Rules in force today") < html.indexOf("Enacted laws in Ohio"), "with nothing enacted the rules in force come first, apart from the register");
});
test("the baseline follows the state model when it changes, and terms follow the election calendar", () => {
  const run = game("VT");
  run(`G.S.VT.tx.inc=7.25;G.S.VT.mw=12.5`);
  const html = run("vLaws()");
  assert.ok(html.includes("<b>7.3%</b><small>Income tax") || html.includes("<b>7.2%</b><small>Income tax"), "shows the changed income tax");
  assert.ok(html.includes("$12.50 an hour"));
  assert.match(html, /<b>Two-year<\/b><small>Governor’s term/, "Vermont governors serve two years");
});

test("the People banner shows the chamber's real leaders, and drawing it changes nothing", () => {
  const run2 = game("OH");
  run2(`tab="People"`);
  const state0 = run2("JSON.stringify(G)");
  const html = run2(`banner("People")`);
  assert.equal(run2("JSON.stringify(G)"), state0, "rendering must not mutate the game");
  const names = JSON.parse(run2(`JSON.stringify((()=>{const ch=chOf(G.me)||"SH",ld=G.ld[ch];return [who(ld.lead).nm,who(ld.min).nm]})())`));
  assert.match(html, /class="people-strip"/);
  for (const n of names) assert.ok(html.includes(`data-t="${n}"`), n + " is in the strip");
  assert.ok((html.match(/class="ps"/g) || []).length >= 3);
});
