"use strict";
// What each office pays: members of Congress $174,000, the President $400,000 (plus a $50,000 expense allowance), governors by state; state legislators are not sourced and show no figure.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const game = (st, off) => {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame({st:"${st}",pt:"D",sd:5,nm:"T",start:"office",age:40,se:"comp"});G.intro=0;MN.on=0;G.off=${off}`);
  return run;
};
test("offices pay their holders the sourced figures", () => {
  const run = game("OH", 0);
  assert.equal(run("offPay(4).amt"), 174000); assert.equal(run("offPay(5).amt"), 174000);
  assert.equal(run("offPay(2).amt"), 400000); assert.match(run("offPay(2).extra"), /\$50,000 expense allowance/);
  assert.equal(run('offPay(1,"OH").amt'), 171059); assert.equal(run('offPay(1,"CA").amt'), 224020); assert.equal(run('offPay(1,"ME").amt'), 70000); assert.equal(run('offPay(1,"NY").amt'), 250000);
  assert.equal(run('offPay(0,"CA").amt'), 128215); assert.equal(run('offPay(0,"NY").amt'), 142000); assert.equal(run('offPay(0,"TX").amt'), 7200); assert.equal(run('offPay(0,"NH").amt'), 100);
  assert.equal(run('offPay(3,"VA").amt'), 18000, "Virginia's Senate and House differ"); assert.equal(run('offPay(0,"VA").amt'), 17640); assert.equal(run('offPay(0,"WA").amt'), 61997); assert.equal(run('offPay(3,"WA").amt'), 60191);
  for (const st of ["KY", "MT", "NV", "ND", "UT", "VT", "WY", "ME"]) assert.equal(run(`offPay(0,"${st}")`), null, st + " pays by the day or by term year, so no single annual figure is invented");
  assert.equal(run("Object.keys(LEGPAY).length"), 40);
  assert.equal(run("Object.keys(GOVPAY).length"), 50);
});
test("the Office screen states the pay for offices that have a sourced figure and says nothing for the others", () => {
  const us = game("OH", 4);
  assert.match(us("payTxt(4)"), /^Pay of the office: \$174,000 a year \(Members of Congress\)\.$/);
  assert.match(us("officeStaffH()"), /Your own pay<\/small>.{0,80}\$174,000 a year \(Members of Congress\)/);
  const gov = game("TX", 1);
  assert.match(gov("officeStaffH()"), /Your own pay<\/small>.{0,80}\$153,750 a year \(the governor of /);
  assert.match(game("OH", 0)("officeStaffH()"), /Your own pay<\/small>.{0,80}\$71,098 a year \(Ohio legislators\)/);
  assert.doesNotMatch(game("WY", 0)("officeStaffH()"), /Your own pay/, "Wyoming pays by the day: no invented annual figure");
});
test("wording: New Hampshire says its $100 once, and New Mexico does not show a $0 salary", () => {
  assert.equal(game("NH", 0)("payTxt(0)"), "Pay of the office: $100 a year (New Hampshire legislators).");
  const nm = game("NM", 0)("payTxt(0)");
  assert.match(nm, /^Pay of the office: no annual salary \(New Mexico legislators; New Mexico pays a daily allowance; voters approved a salary on November 3, 2026, and it starts with the legislature seated in 2029\)\.$/);
  const later = game("NM", 0); later("G.n.q=8"); assert.match(later("payTxt(0)"), /\$68,000 a year \(New Mexico legislators, equal to the median household income of the state\)/);
  assert.doesNotMatch(nm, /\$0/);
});
