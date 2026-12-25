"use strict";
// A button that spends a schedule slot says so before the click (first-hour playtest: "Meet the chair" did not), and the first-day
// checklist only says "Done." for the platform step once all three issues are chosen.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const fresh = () => { const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:5,nm:"Dana Whitfield",start:"office",age:40,se:"comp"});MN.on=0`); return run; };
test("the platform step is not 'Done.' while a pick is still open", () => {
  const run = fresh();
  const step = n => { run(`G.plat=${JSON.stringify(["edu", "hlt", "inf"].slice(0, n))}`); return run("fdSteps()").split('<div class="step').filter(Boolean)[0]; };
  assert.doesNotMatch(step(0), /Done\./);
  const two = step(2); assert.doesNotMatch(two, /Done\./); assert.match(two, /2 of 3/);
  assert.match(step(3), /Done\./);
});
test("the chair inbox button names its slot while the chair does not yet trust you, and not afterwards", () => {
  const run = fresh();
  const r = JSON.parse(run(`JSON.stringify((()=>{const m=members(pch()).find(x=>!x.P);const it={k:"chair",mid:m.id,bill:1,opts:[{id:"talk",l:"Meet the chair"}]};
   m.rel=0;const a=optL(it,it.opts[0]);m.rel=40;const b=optL(it,it.opts[0]);m.rel=0;G.met={[m.id]:G.n.q};const c=optL(it,it.opts[0]);return{a,b,c}})())`));
  assert.equal(r.a, "Meet the chair (1 slot)"); assert.equal(r.b, "Meet the chair"); assert.equal(r.c, "Meet the chair", "already met this quarter: no second charge");
});
test("every executive and co-sponsor button that takes a slot says so", () => {
  const fs = require("node:fs"), src = f => fs.readFileSync(ROOT + "/src/" + f, "utf8");
  assert.match(src("alliance.js"), /Sign on as a co-sponsor \(1 slot\)/);
  assert.match(src("alliance.js"), /Ask\$\{relOf\(x\.m\)<30\?" \(1 slot\)":""\}/);
  assert.match(src("screens.js"), /Sign \(1 slot\)<\/button>/);
  for (const l of ["Order a review (1 slot)", "Answer the charges publicly (1 slot)", "Mount a public defense (1 slot)"]) assert.ok(src("exec.js").includes(l), l);
  assert.ok(src("office.js").includes("Ask what it would take (1 slot)"));
});
