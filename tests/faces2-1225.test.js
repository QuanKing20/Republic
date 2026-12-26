"use strict";
// Faces and maps only where they tell the player something: law sponsors (only where the game kept one), press stories, value maps from real per-state numbers.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function game(seed, q) {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st: "OH", pt: "D", sd: seed, nm: "Dana Whitfield", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[]`);
  for (let i = 0; i < q; i++) {
    run("G.mm=[];if(G.en)enClose();G.inbox=[];tick(1)");
    assert.equal(run("G.n.q"), i + 1, "simulation must advance one quarter");
  }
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
test("over many careers, a face beside a story or headline is the person the title names, or carries their name beside it", () => {
  let cards = 0, named = 0, byName = 0, rows = 0;
  for (const [seed, q] of [[3, 10], [5, 14], [9, 18], [12, 22], [21, 26], [30, 16], [44, 20], [57, 24], [61, 12]]) {
    const run = game(seed, q);
    const out = JSON.parse(run(`JSON.stringify((()=>{
      const res=[],html=cpStoriesH();
      for(const li of html.split('<li class="cps-card').slice(1)){
        const pid=(li.match(/data-pid="(\\d+)"/)||[])[1],title=((li.match(/<b>([^<]*)<\\/b>/)||[])[1]||""),wn=(li.match(/class="cps-who">([^<]*)</)||[])[1]||"";
        const p=pid?who_(+pid):null;res.push({pid,title,who:wn,nm:p?p.nm:null})}
      const rows=[];for(const x of (G.news||[]).slice(0,60)){const a=cpNamed(x.h);rows.push({h:x.h,nm:a?a.nm:null,any:null})}
      return {res,rows}})())`.replace("who_(", "who(")));
    for (const r of out.res) {
      if (!r.pid) continue; cards++;
      const titleNames = r.title.includes(r.nm);
      if (titleNames) named++;
      else { byName++; assert.ok(r.who.startsWith(r.nm), `seed ${seed}: face of ${r.nm} on "${r.title}" has no name beside it (${r.who})`); }
    }
    for (const r of out.rows) { rows++; if (r.nm) assert.ok(r.h.includes(r.nm), `seed ${seed}: headline face ${r.nm} is not named in "${r.h}"`); }
  }
  assert.ok(cards >= 10, "enough story cards were checked: " + cards);
  assert.ok(rows >= 50, "enough headlines were checked: " + rows);
});
test("the energy briefing and the justice brief state the live numbers in short sentences, pipeline on its own line", () => {
  const run = game(5, 6);
  const out = JSON.parse(run(`JSON.stringify((()=>{const s=G.S[G.home],E=s.en,b=enBrief(s),j=jxBrief(s);return {b,j,p:Math.round(E.p*10)/10,bill:Math.round(E.bill).toLocaleString("en-US"),rm:Math.round(E.rm*100),v:Math.round(s.jx.O.v)}})())`));
  const lines = out.b.split("\n");
  assert.ok(lines.length >= 2 && /pipeline|Nothing is being built/.test(lines[1]), "the pipeline note is its own line");
  assert.ok(lines[0].includes(`${out.p.toFixed(1)}¢ per kWh ($${out.bill} a year)`), "price and bill from the model");
  assert.ok(lines[0].includes(`Spare peak capacity is ${out.rm}%`), "spare capacity from the model");
  assert.ok(/^Violent crime is \d+ per 100,000 residents/.test(out.j) && out.j.includes(String(out.v)), "justice leads with the live violent-crime rate");
  assert.ok(!/released are back within three years/.test(out.j), "figures already on the page are not repeated");
});
test("the energy briefing starts every sentence with a capital in all fifty states", () => {
  const run = game(5, 4);
  const bad = JSON.parse(run(`JSON.stringify(Object.keys(G.S).map(id=>{const s=G.S[id];if(!s.en)return id+": no grid";const b=enBrief(s);const mix=b.split("\\n")[0];const m=mix.split(". ").filter(x=>x&&!/^[A-Z]/.test(x));return m.length?id+": "+m.join("|"):null}).filter(Boolean))`));
  assert.deepEqual(bad, []);
  assert.ok(run("Object.keys(G.S).length") === 50);
});
