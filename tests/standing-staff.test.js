// A governor or President inherits a standing office; legislators do not.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const reach = (g, k) => { for (let q = 0; q < 60; q++) { if (!JSON.parse(g.run("JSON.stringify(G.camp||null)")) && g.run("G.off") < (k === "ush" ? 4 : 99) && k === "ush") g.run(`(()=>{const r0=render;render=()=>{};window.confirm=()=>true;try{G.me.age0=60;G.cap=9;for(let i=0;i<8;i++)fund();cdAsk("ush");cdFile("ush");G.me.fav=70;G.me.nid=95;if(G.camp&&G.camp.k=="ush")G.camp.dl=40}finally{render=r0}})()`);
  g.run("tick();G.en=null"); if (k === "ush" && g.run("G.off") === 4) return true; } return false; };
test("a newly elected representative starts with no hired staff (legislators build their own office)", () => {
  const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:301,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  assert.ok(reach(g, "ush")); assert.equal(g.run("G.stf||0"), 0);
});
test("the standing staff for executives is defined and fits the staff limit", () => {
  const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:301,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  assert.equal(g.run("OFFSTF[1]"), 2); assert.equal(g.run("OFFSTF[2]"), 3); assert.ok(g.run("OFFSTF[2]<=STAFFMAX"));
});
test("being sworn in as governor or president puts the standing staff on the payroll, keeping any larger staff already hired; losing the seat clears it", () => {
  for (const [off, n] of [[1, 2], [2, 3]]) {
    const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:301,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0;render=function(){}`);
    g.run(`G.off=${off};G.stf=0;G.bud=0;officeStaffing()`); assert.equal(g.run("G.stf"), n); assert.equal(g.run("G.bud"), g.run(`OFFB[${off}]`));
    g.run("G.stf=4;officeStaffing()"); assert.equal(g.run("G.stf"), 4);
    g.run("G.off=-1;officeStaffing()"); assert.equal(g.run("G.stf"), 0); assert.equal(g.run("G.bud"), 0);
  }
});
test("the top bar names an executive's figures for what they are, and leaves legislators' unchanged", () => {
  const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:301,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0;render=function(){}`);
  assert.equal(g.run("budLabel()"), "Office budget"); assert.equal(g.run("staffLabel()"), "Office staff"); assert.equal(g.run("staffVal()"), "0");
  g.run("G.off=2;G.stf=3;G.bud=60"); assert.equal(g.run("budLabel()"), "Discretionary fund"); assert.equal(g.run("staffLabel()"), "Senior aides"); assert.equal(g.run("staffVal()"), "3 of 4");
  assert.match(g.run("staffTip()"), /Several hundred more staff work in the White House Office/); assert.match(g.run("budTip()"), /White House/);
  g.run("G.off=1;G.stf=2"); assert.match(g.run("staffTip()"), /governor’s office staff/); assert.equal(g.run("staffVal()"), "2 of 4");
});
test("the aides an office comes with add no schedule slots; hired aides still do", () => {
  const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:7,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  g.run("G.off=2;G.stf=3"); assert.equal(g.run("slotMax()"), 4); assert.equal(g.run("fileMax()"), 2);
  g.run("G.stf=4"); assert.equal(g.run("slotMax()"), 5);
  g.run("G.off=1;G.stf=2"); assert.equal(g.run("slotMax()"), 4);
  g.run("G.off=4;G.stf=2"); assert.equal(g.run("slotMax()"), 6);
});
test("a U.S. Representative's top bar says the figures are the part they direct, not the whole office", () => {
  const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:7,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  g.run("G.off=4"); assert.equal(g.run("budLabel()"), "Office funds you direct"); assert.equal(g.run("staffLabel()"), "Added staff");
  assert.match(g.run("budTip()"), /\$1\.93 million/); assert.match(g.run("staffTip()"), /18 permanent staff/);
  g.run("G.off=0"); assert.equal(g.run("budLabel()"), "Office budget"); assert.equal(g.run("staffLabel()"), "Office staff");
});
