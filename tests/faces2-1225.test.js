"use strict";
// Faces and maps only where they tell the player something: law sponsors (only where the game kept one), press stories, value maps from real per-state numbers.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function game(seed, q) {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st: "OH", pt: "D", sd: seed, nm: "Dana Whitfield", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[]`);
  for (let i = 0; i < q; i++) run("try{G.mm=[];if(G.en)enClose();G.inbox=[];tick(1)}catch(e){}");
  return run;
}
test("a law names its sponsor only where the game recorded one, and never for executive orders", () => {
  const run = game(5, 6);
  const out = JSON.parse(run(`JSON.stringify((()=>{const h=G.S[G.home];const l={id:900001,title:"Probe Act",items:[],q:0};h.laws.push(l);
    const none=lawSponsorOf(l);const mem=members(pch()).find(m=>!m.P);
    (G.nlaws=G.nlaws||[]).push({lawRef:900001,state:G.home,sp:{id:mem.id,p:mem.p,nm:mem.nm}});
    const named=lawSponsorOf(l),html=lawSponsorH(l,26);
    const ord={id:900002,ord:1,title:"Order",items:[],q:0};(G.nlaws).push({lawRef:900002,state:G.home,sp:{id:mem.id,p:mem.p,nm:mem.nm}});
    const own={id:900003,title:"Mine",items:[],q:0};(G.snap=G.snap||[]).push({lawRef:900003,state:G.home,id:-5});
    return {none:none===null,id:named&&named.m&&named.m.id,mid:mem.id,face:html.includes('data-pid="'+mem.id+'"'),said:html.includes("Sponsored by "+mem.nm),ord:lawSponsorOf(ord)===null,you:lawSponsorOf(own).you}})())`));
  assert.equal(out.none, true);
  assert.equal(out.id, out.mid);
  assert.equal(out.face, true);
  assert.equal(out.said, true);
  assert.equal(out.ord, true);
  assert.equal(out.you, true);
});
test("the value map colours every state from the model's own number and reading it changes nothing", () => {
  const run = game(5, 6);
  const before = run("JSON.stringify(G)").length;
  const out = JSON.parse(run(`JSON.stringify({u:cpValMapH(k=>G.S[k].u,v=>v.toFixed(1)+"%","u","Unemployment rate by state.").length,e:cpValMapH(k=>G.S[k].en&&G.S[k].en.p,v=>v.toFixed(1),"e","Price.").length,
    lo:(()=>{const h=cpValMapH(k=>G.S[k].u,v=>v.toFixed(1)+"%","u","cap");const f=h.match(/fill="rgb\\([^)]*\\)"/g)||[];return new Set(f).size})(),
    econ:cpEconH().includes("cp-valmap"),energy:cpEnergyH().includes("cp-valmap"),bad:cpValMapH(k=>NaN,v=>v,"x","y")})`));
  assert.ok(out.u > 1000 && out.e > 1000);
  assert.ok(out.lo > 10, "states differ in colour because their numbers differ");
  assert.equal(out.econ, true);
  assert.equal(out.energy, true);
  assert.equal(out.bad, "");
  assert.equal(run("JSON.stringify(G)").length, before, "drawing did not change the game");
  const other = game(5, 6); assert.equal(run("rnd()"), other("rnd()"), "drawing consumed no random numbers");
});
