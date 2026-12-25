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
  assert.equal(run("offPay(0)"), null, "state legislators' pay is unsourced, so no figure is invented");
  assert.equal(run("offPay(3)"), null);
  assert.equal(run("Object.keys(GOVPAY).length"), 50);
});
test("the Office screen states the pay for offices that have a sourced figure and says nothing for the others", () => {
  const us = game("OH", 4);
  assert.match(us("payTxt(4)"), /^Pay of the office: \$174,000 a year \(Members of Congress\)\.$/);
  assert.match(us("officeStaffH()"), /<p class="m office-pay">Pay of the office: \$174,000 a year/);
  const gov = game("TX", 1);
  assert.match(gov("officeStaffH()"), /Pay of the office: \$153,750 a year \(the governor of /);
  assert.doesNotMatch(game("OH", 0)("officeStaffH()"), /Pay of the office/, "no invented figure for a state legislator");
});
