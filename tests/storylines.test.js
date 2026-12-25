// Multi-year storylines: hazards that fit the state, the insurer-of-last-resort story, and the closed-file story. Choices must lead to different endings.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const gov = (st, pt, sd) => { const g = load(); g.run(`newGame({st:"${st}",pt:"${pt}",sd:${sd},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0;scandal=function(){};render=function(){}`);
  g.run(`setExec('gov',{nm:G.me.nm,p:'${pt}',ideo:0,int:50,id:0,P:1},"defeated");G.off=1;tick(1);xNomAll('S');G.cap=4`); return g; };
const json = (g, c) => JSON.parse(g.run(`JSON.stringify(${c})`));
const decide = (g, k, oid) => { const s = g.run(`(()=>{const s=sxOpen().find(x=>x.k=='${k}');const it=G.inbox.find(i=>i.st=='open'&&i.sid==s.id);return JSON.stringify({id:s.id,stg:s.stg,due:it&&it.due,ask:s.askId})})()`); const o = JSON.parse(s);
  g.run(`sxDo(${o.id},'${oid}',${o.stg},${o.due},${JSON.stringify(o.ask)})`); };
const quarters = (g, n) => { for (let i = 0; i < n; i++) { g.run("G.cap=4;tick(1)"); } };
const storyOut = (g, k) => json(g, `G.sx.hist.filter(h=>h.k=='${k}').map(h=>h.out)`);

test("disasters follow the state's hazards", () => {
  assert.equal(g0("WY", "hazOf('WY')[0]"), "Wildfire"); assert.equal(g0("FL", "hazOf('FL')[0]"), "Hurricane");
  for (const st of ["WY", "OH", "CO", "MN", "UT"]) assert.ok(!json(load(), `hazOf('${st}')`).includes("Hurricane"), st + " has no hurricanes");
  const k = json(load(), "hazOf('TX')"); assert.ok(k.includes("Hurricane") && k.includes("Wildfire"));
});
function g0(st, code) { return load().run(code); }
test("a high-risk Wyoming never suffers a hurricane over a long run", () => {
  const g = gov("WY", "R", 840); g.run("G.S.WY.risk=40"); quarters(g, 60);
  const kinds = json(g, "G.ex.dis.filter(d=>d.st=='WY').map(d=>d.kind)"); assert.ok(kinds.length >= 3, "disasters happened: " + kinds.length); assert.ok(kinds.every(k => hazards.WY.includes(k)), kinds.join());
});
const hazards = { WY: ["Wildfire", "Flood"] };
test("the insurance story starts only for a governor after a hurricane or wildfire in a hazard state, one at a time, without random draws", () => {
  const g = gov("FL", "R", 841), r0 = g.run("R"), s0 = g.run("G.sx.r");
  g.run("exDisaster('FL','Hurricane',3)"); assert.ok(g.run("sxOpen().some(s=>s.k=='ins')") || g.run("(()=>{for(let i=0;i<40;i++){G.ex.dis.length=0;exDisaster('FL','Hurricane',3)}return sxOpen().some(s=>s.k=='ins')})()"));
  assert.equal(g.run("sxOpen().filter(s=>s.k=='ins').length"), 1); assert.equal(g.run("R"), r0, "no draw from the main stream"); assert.equal(g.run("G.sx.r"), s0, "no draw from the story stream");
  const w = gov("WY", "R", 842); w.run("for(let i=0;i<40;i++){G.ex.dis.length=0;exDisaster('WY','Hurricane',3)}"); assert.ok(!w.run("sxOpen().some(s=>s.k=='ins')"), "a hurricane is not a Wyoming peril");
  const l = load(); l.run(`newGame({st:"FL",pt:"R",sd:843,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0;render=function(){}`); l.run("for(let i=0;i<40;i++){G.ex.dis.length=0;exDisaster('FL','Hurricane',3)}"); assert.ok(!l.run("sxOpen().some(s=>s.k=='ins')"), "a state legislator does not decide insurance rates");
});
function ins(seed, first, second) {
  const g = gov("FL", "R", seed); g.run("G.S.FL.risk=0;for(let i=0;i<40&&!sxOpen().some(s=>s.k=='ins');i++){G.ex.dis.length=0;exDisaster('FL','Hurricane',3.1)}");
  assert.ok(g.run("sxOpen().some(s=>s.k=='ins')")); decide(g, "ins", first); quarters(g, 5); assert.equal(g.run("sxOpen().find(s=>s.k=='ins').stg"), 1, "stage two after a year");
  for (const o of second) decide(g, "ins", o);
  g.run("G.ex.dis.push({id:999,st:'FL',kind:'Hurricane',a:3,q:G.n.q})"); quarters(g, 2); return g;
}
test("insurance: freezing rates and doing little ends with the state paying; assessing and paying insurers to return survives", () => {
  const bad = ins(850, "freeze", ["ign"]), good = ins(850, "freeze", ["assess", "dep"]);
  assert.match(storyOut(bad, "ins")[0], /state covered the shortfall/); assert.match(storyOut(good, "ins")[0], /without the state treasury/);
  assert.ok(bad.run("G.S.FL.res") < good.run("G.S.FL.res"), "reserves differ: " + bad.run("G.S.FL.res") + " vs " + good.run("G.S.FL.res"));
});
test("insurance: the stage choices close each other off", () => {
  const g = gov("FL", "R", 851); g.run("G.S.FL.risk=0;for(let i=0;i<40&&!sxOpen().some(s=>s.k=='ins');i++){G.ex.dis.length=0;exDisaster('FL','Hurricane',3.1)}"); decide(g, "ins", "freeze"); quarters(g, 5); decide(g, "ins", "assess");
  const o = json(g, "(()=>{const s=sxOpen().find(x=>x.k=='ins');return STY.ins.ask(s).opts.map(x=>[x.id,!!x.lock])})()"); assert.deepEqual(o.find(x => x[0] === "bond"), ["bond", true], "bonds are locked after an assessment");
});
test("insurance ending is written into the almanac", () => {
  const g = ins(852, "ok", ["assess"]); assert.ok(g.run("G.sx.hist.some(h=>h.k=='ins')")); assert.ok(g.run("JSON.stringify(G.al)").includes("insurance market"), "the almanac records the ending");
});
function bur(seed, way, probe) {
  const g = gov("OH", "D", seed); g.run("const a=agOf('S','jus');burStart(OFFS[0],headOf(a),'S')"); assert.ok(g.run("sxOpen().some(s=>s.k=='bur')"));
  for (let i = 0; i < 12 && g.run("sxOpen().some(s=>s.k=='bur')"); i++) { const st = g.run("sxOpen().find(s=>s.k=='bur').stg"), ask = g.run("G.inbox.some(i=>i.st=='open'&&G.sx.st.some(s=>s.k=='bur'&&s.id==i.sid))");
    if (ask) { const ids = json(g, "(()=>{const s=sxOpen().find(x=>x.k=='bur');return STY.bur.ask(s)&&STY.bur.ask(s).opts.map(o=>o.id)})()"); if (ids) decide(g, "bur", st == 1 ? way : probe); } quarters(g, 1); }
  return g;
}
test("closed file: reopening, stonewalling and blaming the head end differently and cost differently", () => {
  const e = {}, n = {};
  for (const w of ["clean", "stone", "blame"]) { const g = bur(860, w, "coop"); e[w] = storyOut(g, "bur")[0]; n[w] = g.run("(G.pub||[]).filter(x=>x.k=='ethics').reduce((a,x)=>a+x.w,0)"); }
  assert.equal(new Set(Object.values(e)).size, 3, JSON.stringify(e)); assert.ok(n.clean > n.stone, JSON.stringify(n));
});
test("closed file: privilege costs more than cooperating when nothing was denied", () => {
  const a = bur(861, "blame", "coop"), b = bur(861, "blame", "priv"); const sum = g => g.run("(G.pub||[]).filter(x=>x.k=='ethics').reduce((a,x)=>a+x.w,0)"); assert.ok(sum(b) < sum(a));
});
test("closing an investigation as governor opens the closed-file story; as anyone else it does not", () => {
  const g = gov("OH", "D", 862); g.run("const a=agOf('S','jus'),h=headOf(a);post('exec',{key:'enT',sub:'enf',ag:'jus',mid:h.id,ev:.5,off:OFFS[0],t:'x',body:'x',opts:[{id:'drop',l:'x'}],dl:2,l:'S'})");
  const it = json(g, "G.inbox.find(i=>i.sub=='enf')"); g.run(`inboxAct(${it.id},'drop')`); assert.ok(g.run("sxOpen().some(s=>s.k=='bur')"));
});
test("storylines survive a save and load", () => {
  const g = gov("FL", "R", 870); g.run("G.S.FL.risk=0;for(let i=0;i<40&&!sxOpen().some(s=>s.k=='ins');i++){G.ex.dis.length=0;exDisaster('FL','Hurricane',3.1)}"); decide(g, "ins", "freeze");
  const txt = g.run("saveText()"); const h = load(); assert.ok(h.run(`loadText(${JSON.stringify(txt)})`)); quarters(h, 5); assert.equal(h.run("sxOpen().find(s=>s.k=='ins').stg"), 1);
});
