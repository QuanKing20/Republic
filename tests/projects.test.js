// Sustained community projects: four decisions, real odds, shared or sole credit.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness.js");
const start = (seed = 21) => { const g = load(); g.run(`newGame({st:'OH',pt:'D',sd:${seed},nm:'T',ix:-40,start:'organizer',pri:['edu'],se:'comp'});render=function(){};G.cap=4`); return g };
const out = g => g.run("sxOpen().find(x=>x.k=='out').id"), prj = g => g.run("(()=>{const s=sxOpen().find(x=>x.k=='prj');return s?s.id:0})()");
const pickOpts = (g, id) => g.run(`sxAskOf(G.sx.st.find(x=>x.id==${id})).opts.filter(o=>!o.lock).map(o=>o.id)`);
test("starting a project costs a slot, opens a four-stage story, and the menu then shows it as under way", () => {
  const g = start(); const cap = g.run("G.cap"); g.run(`sxDo(${out(g)},'proj')`); assert.equal(g.run("G.cap"), cap - 1); assert.ok(prj(g), "project story exists");
  assert.equal(g.run("sxOpen().filter(x=>x.k=='prj').length"), 1);
  const o = g.run(`sxAskOf(sxOpen().find(x=>x.k=='out')).opts.find(o=>o.id=='proj')`); assert.match(o.l, /already under way/); assert.ok(o.lock, "cannot start a second project");
});
test("each stage offers different choices and a year of decisions ends in an opening or a stall", () => {
  const g = start(); g.run(`sxDo(${out(g)},'proj')`); const seen = []; 
  for (let st = 0; st < 4; st++) {
    const id = prj(g); assert.ok(id, "story still open at stage " + st); const opts = pickOpts(g, id); assert.ok(opts.length >= 2, "choices at stage " + st); seen.push(opts.join(","));
    g.run("G.cap=4"); g.run(`sxDo(${id},'${opts[0]}')`); g.run("tick(1)"); g.run("G.cap=4"); g.run("tick(1)");
  }
  assert.equal(new Set(seen).size, 4, "the four stages are different decisions");
  assert.equal(prj(g), 0, "the project has ended");
  assert.match(g.run("JSON.stringify(G.sx.hist.find(h=>h.k=='prj'))"), /opened|stalled/);
});
test("choices change the odds: a project that skips every hard conversation fails more often than one that does them", () => {
  const run = (hard) => { let opened = 0; for (let sd = 1; sd <= 24; sd++) { const g = start(sd + 100); g.run("oo().org=8"); g.run(`sxDo(${out(g)},'proj')`);
    for (let st = 0; st < 4; st++) { const id = prj(g); if (!id) break; const o = pickOpts(g, id); const pref = hard ? ["hear", "law", "fund", "kit", "rally", "share"] : ["cut", "push", "own"]; const c = pref.find(x => o.includes(x)) || o[0]; g.run("G.cap=4;G.cash=9"); g.run(`sxDo(${id},'${c}')`); g.run("tick(1)"); g.run("G.cap=4;tick(1)"); }
    if (g.run("(G.me.oo.proj||0)>0")) opened++ } return opened };
  const hard = run(true), easy = run(false); assert.ok(hard > easy + 3, `doing the hard work should open more projects (${hard} vs ${easy})`);
});
test("a project that opens leaves lasting traces: recognition, a group's trust and a recorded achievement", () => {
  const g = start(); g.run("oo().org=14;G.cash=9"); const nid = g.run("G.me.nid"); g.run(`sxDo(${out(g)},'proj')`);
  for (let st = 0; st < 4; st++) { const id = prj(g); if (!id) break; const o = pickOpts(g, id); const c = ["hear", "law", "fund", "kit", "rally", "share"].find(x => o.includes(x)) || o[0]; g.run("G.cap=4;G.cash=9"); g.run(`sxDo(${id},'${c}')`); g.run("tick(1)"); g.run("G.cap=4;tick(1)") }
  if (g.run("(G.me.oo.proj||0)>0")) { assert.ok(g.run("G.me.nid") > nid, "name recognition rose"); assert.ok(g.run("(G.mm||[]).some(m=>/prj/.test(m.k))"), "a memorable moment was recorded"); } else assert.match(g.run("JSON.stringify(G.sx.hist[0])"), /stalled/);
});
