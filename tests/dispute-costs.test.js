"use strict";
// A governor's defiance puts three choices on the President's desk, and a state ordered by Washington has three of its own.
// Each now says what it costs and risks before the click; the legal limits quoted are ICA (CRS R48432) and NFIB v. Sebelius (2012).
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
test("the President's defiance card says what suing and withholding cost and risk, with the legal limits", () => {
  const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:5,nm:"Dana Whitfield",start:"office",age:50,se:"comp"});MN.on=0;G.inbox=[];setExec('pres',{nm:G.me.nm,p:'D',ideo:0,int:50,id:0,P:1},"defeated");G.off=2;G.gov.p="R"`);
  run("briefItem(\"F\",\"dispF\",null)"); const it = JSON.parse(run(`JSON.stringify(G.inbox.find(i=>i.sub=="dispF"))`));
  assert.ok(it, "the dispute card is posted");
  const L = Object.fromEntries(it.opts.map(o => [o.id, o.l]));
  assert.match(L.sue, /no slot.*courts decide.*you can lose/); assert.match(L.cut, /8% of housing and 4% of welfare funds for four quarters.*lawsuit is likely/); assert.match(L.talk, /1 slot/);
  assert.match(it.why, /Impoundment Control Act/); assert.match(it.why, /NFIB v\. Sebelius/); assert.match(it.why, /Legal authority for this order: about \d+%/);
  const real = Math.round(+run('ordAuth("F","hou",false,"fed").v') * 100); assert.ok(it.why.includes(`about ${real}%`), "the figure is the order's real authority");
});
test("the same figures are what the withholding order really does", () => {
  const src = require("node:fs").readFileSync(ROOT + "/src/exec.js", "utf8");
  assert.match(src, /d:-Math\.round\(s\.b\.hou\*\.08\),len:4/); assert.match(src, /d:-Math\.round\(s\.b\.wel\*\.04\),len:4/);
});
test("the state's card for an order from Washington also prices suing", () => {
  assert.match(require("node:fs").readFileSync(ROOT + "/src/exec.js", "utf8"), /Sue the federal government \(no slot; the courts decide, and you can lose\)/);
});
