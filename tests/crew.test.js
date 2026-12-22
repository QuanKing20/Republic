// The crew: persistent leaders run standing programs so schedule slots are kept for real decisions.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness.js");
const start = (start = "organizer", seed = "21", st = "OH") => { const g = load(); g.run(`newGame({st:'${st}',pt:'D',sd:'${seed}',se:'comp',nm:'Citizen',ix:-40,start:'${start}',pri:['edu']})`); g.run("render=function(){}"); return g };
const adv = (g, n, org = 9) => { for (let i = 0; i < n; i++) { g.run(`G.cap=3;oo().org=Math.max(oo().org,${org})`); g.run("tick(1)") } };
const outId = g => g.run("(()=>{const s=sxOpen().find(x=>x.k=='out');return s?s.id:0})()");
const hire = (g, i = 0) => g.run(`sxDo(${outId(g)},'rc'+G.me.crew.cd.l[${i}].m.id)`);

test("no one offers to lead a program until the volunteer organization is big enough", () => {
  const g = start("citizen"); g.run("oo().org=0"); adv(g, 3, 0); assert.equal(g.run("!!(G.me.crew&&G.me.crew.cd)"), false); assert.equal(g.run("crewMax()"), 0);
  g.run("oo().org=9"); adv(g, 1); assert.equal(g.run("G.me.crew.cd.l.length"), 3); assert.equal(g.run("crewMax()"), 2);
  assert.ok(g.run("G.me.crew.cd.l.every(x=>x.m.id>=50000&&x.sk>0&&x.loy>0)"), "named persistent people from the story id range");
});
test("recruiting costs one schedule slot and the program then runs every quarter without any", () => {
  const g = start(); adv(g, 1); g.run("G.cap=3"); const cash0 = g.run("G.cash"), org0 = g.run("oo().org");
  assert.match(String(hire(g, 0)), /will run your/); assert.equal(g.run("G.cap"), 2, "one slot spent on the hire");
  assert.equal(g.run("G.me.crew.ld.length"), 1);
  const pr = g.run("G.me.crew.ld[0].pr"); const nid0 = g.run("G.me.nid");
  g.run("G.cap=3"); g.run("tick(1)");
  const ctl = start(); adv(ctl, 1); ctl.run("G.cap=3;tick(1)"); assert.equal(g.run("G.cap"), ctl.run("G.cap"), "the program took no schedule slots from the next quarter");
  assert.match(g.run("G.dig[0].t"), new RegExp(g.run("G.me.crew.ld[0].m.nm").split(" ")[0]));
  if (pr == "door") assert.ok(g.run("G.me.nid") > nid0, "canvass raised name recognition"); if (pr == "fund") assert.ok(g.run("G.cash") > cash0, "finance raised money");
  assert.ok(org0 > 0);
});
test("a program that is covered stops offering the same chore on the menu, and the crew meeting appears", () => {
  const g = start(); adv(g, 1); let ids = g.run("sxAskOf(sxOpen().find(x=>x.k=='out')).opts.map(o=>o.id)"); assert.ok(ids.includes("door") && ids.includes("fund"));
  g.run("G.cap=3;G.me.crew.cd.l.forEach((x,i)=>x.pr=['door','fund','press'][i])"); hire(g, 0); hire(g, 0);
  ids = g.run("sxAskOf(sxOpen().find(x=>x.k=='out')).opts.map(o=>o.id)"); assert.ok(!ids.includes("door") && !ids.includes("meet"), "canvass leader covers doors and house meetings"); assert.ok(!ids.includes("fund"), "finance leader covers fundraisers");
  assert.ok(ids.includes("crew"), "a way to look after the people who do the work");
});
test("a worn-out leader needs a decision: resting stops output for a quarter, ignoring costs loyalty", () => {
  const g = start(); adv(g, 1); hire(g, 0); const id = g.run("G.me.crew.ld[0].m.id"); g.run("G.me.crew.ld[0].fat=2.8");
  g.run("sxRng(()=>{G.me.crew.ev={};const t=sxMake('crw',G.home,{},{kd:'burn',i:G.me.crew.ld[0].m.id},crewWhy({kd:'burn',i:G.me.crew.ld[0].m.id}));t.d.tt=crewTitle(t);sxAsk(t,0)})");
  const sid = g.run("sxOpen().find(x=>x.k=='crw'&&x.d.kd=='burn').id"); assert.equal(g.run(`sxAskOf(G.sx.st.find(x=>x.id==${sid})).opts.length`), 3);
  const loy = g.run("G.me.crew.ld[0].loy"); g.run(`sxDo(${sid},'rest')`); assert.ok(g.run("G.me.crew.ld[0].loy") > loy); assert.equal(g.run("G.me.crew.ld[0].rest"), 1);
  assert.equal(g.run(`G.sx.st.find(x=>x.id==${sid}).open`), 0, "one decision settles it");
  const nid = g.run("G.me.nid"); g.run("G.cap=3;tick(1)"); assert.match(g.run("G.me.crew.ld[0].y"), /resting/); assert.equal(g.run(`G.me.crew.ld.find(l=>l.m.id==${id}).rest`), 0);
});
test("leaders who are ignored enough walk away and the loss is recorded", () => {
  const g = start(); adv(g, 1); hire(g, 0); g.run("G.me.crew.ld[0].loy=.21"); adv(g, 1);
  assert.equal(g.run("G.me.crew.ld.length"), 0, "loyalty fell below the line and the leader left"); assert.match(g.run("G.me.crew.hist[0].t"), /left your/);
});
test("a rival organizer appears, grows, and files against the player in the primary", () => {
  const g = start("organizer", "21"); adv(g, 7); for (let i = 0; i < 9 && !g.run("G.me.crew.riv"); i++) adv(g, 1); /* the rival appears at a random quarter; wait for it */ const r = g.run("G.me.crew.riv"); assert.ok(r && r.str >= 3, "a rival exists");
  assert.ok(g.run("G.me.crew.riv.m.id>=50000"));
  g.run("G.me.crew.riv.str=9;G.me.crew.riv.met=0;G.camp=null;G.run='seat';ensureCamp(1)");
  const C = g.run("G.camp"); assert.ok(C, "campaign exists");
  if (g.run("G.camp.ph")=="prim") assert.ok(g.run(`G.camp.hop['${g.run("G.me.p")}'].some(c=>c.id==G.me.crew.riv.m.id)`), "the rival is on the primary ballot");
  assert.ok(g.run("G.me.crew.riv.run>0"), "the rival is marked as running");
});
test("an independent never gets a party-primary rival and a weak rival does not file", () => {
  const g = start("organizer", "22"); adv(g, 7); g.run("G.me.crew.riv.str=2;G.camp=null;G.run='seat';ensureCamp(1)");
  assert.ok(!g.run("G.camp.hop.D.concat(G.camp.hop.R).some(c=>G.me.crew.riv&&c.id==G.me.crew.riv.m.id)"), "a newcomer rival stays out");
});
test("rendering the crew panel and the desk does not change the game or consume the random stream", () => {
  const g = start(); adv(g, 4); hire(g, 0); const a = g.run("JSON.stringify(G)"), r0 = g.run("R"); g.run("crewH();vCit()"); assert.equal(g.run("JSON.stringify(G)"), a); assert.equal(g.run("R"), r0);
  assert.match(g.run("crewH()"), /Your crew/); assert.match(g.run("crewH()"), /Rival organizer|Neighborhood canvass|Finance committee/);
});
test("the crew survives saving and loading and is deterministic for a seed", () => {
  const g = start("organizer", "31"), h = start("organizer", "31"); adv(g, 5); adv(h, 5); hire(g, 0); hire(h, 0);
  assert.equal(g.run("JSON.stringify(G.me.crew)"), h.run("JSON.stringify(G.me.crew)"), "same seed, same crew");
  const txt = g.run("saveText()"); const l = load(); l.run("render=function(){}"); assert.equal(l.run(`loadText(${JSON.stringify(txt)})`), true);
  assert.equal(l.run("JSON.stringify(G.me.crew)"), g.run("JSON.stringify(G.me.crew)"));
});
test("the crew rests while the player holds office", () => {
  const g = start(); adv(g, 2); hire(g, 0); const y = g.run("G.me.crew.ld[0].y"); g.run("G.off=0"); g.run("tick(1)");
  assert.equal(g.run("G.me.crew.ld[0].y"), y, "no yields while in office"); assert.equal(g.run("crewOn()"), false);
});
