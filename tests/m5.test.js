const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = (st = "OH", pt = "D", seed = 21) => { const g = newGame(st, pt, seed); g.run("lbills=function(){};scandal=function(){};G.bills=[]"); return g; };
const P = (g, t) => g.run(`parse(${JSON.stringify(t)},G.S.OH).P`);
const file = (g, t, ch = "SH") => { g.run(`TXT=${JSON.stringify(t)};ICH=${JSON.stringify(ch)};an();intro()`); return g.run("G.bills[G.bills.length-1]"); };
const CHEAP = "Raise sales tax by 0.2 points";

test("witness selection cannot be farmed for momentum", () => {
  const g = fresh(); const b = file(g, CHEAP); g.run(`G.bills[0].hd=G.n.q+1;G.bills[0].att=.55`);
  const w = g.run("witCands(G.bills[0],G.bills[0].p)[0].id");
  for (let i = 0; i < 30; i++) g.run(`setWit(${b.id},${JSON.stringify(w)})`);
  assert.equal(g.run("G.bills[0].att"), .55);
});
test("a negotiated fix must answer the stated objection (an audit office does not settle a funding objection)", () => {
  const g = fresh(); g.run("align=function(){}");
  const b = file(g, "Pay $20000 a year to every veteran");
  const m = g.run(`(()=>{for(const m of members('SH').filter(m=>!m.P)){m.ideo=.8;m.p="R";m.ties={};const o=objOf(m,G.bills[0],G.bills[0].p);if(o.key=="fiscal"){globalThis.__o=o;return{id:m.id}}}return null})()`);
  assert.ok(m, "some conservative member objects that the spending is not paid for");
  const o = g.run("__o");
  const fx = g.run(`fixesFor(who(${m.id}),G.bills[0],G.bills[0].p,${JSON.stringify(o.key)}).map(f=>f.a.kind)`);
  assert.ok(!fx.includes("audit"), "audit does not address an unpaid-for objection: " + fx);
  // keyed fixes improve the very term they claim to answer
  for (const f of g.run(`fixesFor(who(${m.id}),G.bills[0],G.bills[0].p,${JSON.stringify(o.key)})`)) assert.ok(f.gain > 0);
});
test("schedule, staff and budget replace political capital", () => {
  const g = fresh(); g.run("render=function(){}"); assert.equal(g.run("typeof G.cap"), "number");
  const m = g.run("members('SH').find(m=>!m.P)"), b = file(g, CHEAP);
  g.run(`who(${m.id}).rel=0;who(${m.id}).mem=[]`); const c0 = g.run("G.cap");
  g.run(`talk(${m.id},${b.id})`); assert.equal(g.run("G.cap"), c0 - 1, "a stranger costs a schedule slot");
  const m2 = g.run("members('SH').filter(m=>!m.P)[1]"); g.run(`who(${m2.id}).rel=50`); g.run(`talk(${m2.id},${b.id})`); assert.equal(g.run("G.cap"), c0 - 1, "a friend takes your call for free");
  g.run(`talk(${m.id},${b.id})`); assert.match(g.run("msg"), /already given you time/);
  // amendment fees come from the office budget
  const bud = g.run("G.bud"); g.run("G.bills[0].st='committee';offerAm(G.bills[0].id,amendOpts(G.bills[0],G.bills[0].p)[0].id)"); assert.ok(g.run("G.bud") < bud);
  g.run("G.bud=0"); const am = g.run("G.bills[0].am"); g.run("offerAm(G.bills[0].id,amendOpts(G.bills[0],G.bills[0].p)[0].id)"); assert.equal(g.run("G.bills[0].am"), am, "no budget, no amendment");
  // staff: more slots and bills, paid from the budget
  assert.equal(g.run("fileMax()"), 2); g.run("hire()"); assert.equal(g.run("fileMax()"), 3); assert.equal(g.run("slotMax()"), 5);
  g.run("G.stf=3;G.bud=0;budgetTick()"); assert.equal(g.run("G.stf"), 2, "unaffordable staff resign");
  g.run("G.fl=fileMax()"); assert.equal(g.run("canFile()"), false);
});
test("saves from before this milestone migrate", () => {
  const g = fresh(); const o = JSON.parse(g.run("saveText()")); o.v = 5; delete o.G.stf; delete o.G.bud; delete o.G.fl; delete o.G.met;
  g.run(`loadText(${JSON.stringify(JSON.stringify(o))})`); assert.equal(g.run("G.stf"), 0); assert.ok(g.run("G.bud") > 0); assert.equal(g.run("typeof canFile()"), "boolean");
});
test("esc is safe to apply twice", () => {
  const g = fresh(); assert.equal(g.run(`esc(esc("Fish & Chips <b>"))`), "Fish &amp; Chips &lt;b&gt;");
});
test("portraits are deterministic, varied and escaped", () => {
  const g = fresh(); const a = g.run("portrait(G.USH[3],64)"), a2 = g.run("portrait(G.USH[3],64)");
  assert.equal(a, a2); assert.match(a, /<svg/); assert.notEqual(a, g.run("portrait(G.USH[4],64)"));
  assert.ok(!g.run(`portrait({id:9,nm:"<img onerror=x>",p:"D",yrs:3},40)`).includes("<img"));
  const set = new Set(); for (let i = 0; i < 30; i++) set.add(g.run(`portrait(G.USH[${i}],40)`).length > 0 && g.run(`portrait(G.USH[${i}],40)`)); assert.equal(set.size, 30);
});
test("the US map has every state and DC with real geometry", () => {
  const g = fresh(); assert.equal(g.run("Object.keys(MAPD).length"), 51);
  for (const id of g.run("Object.keys(G.S)")) assert.ok(g.run(`MAPD[${JSON.stringify(id)}].d.length>40`), id);
  const svg = g.run("usMap({click:'selSt'})"); assert.equal((svg.match(/<path /g) || []).length, 51); assert.match(svg, /data-id="OH"/);
});
test("chamber hemicycle seats every member and each seat is selectable", () => {
  const g = fresh();
  for (const ch of ["SH", "SS", "USH", "USS"]) { const svg = g.run(`hemi("${ch}",{})`), n = g.run(`members("${ch}").length`); assert.equal((svg.match(/<g class="seat(?: |")/g) || []).length, n, ch); assert.match(svg, /openPro\(/); }
  g.run("openPro(G.USH[5].id)"); const html = g.el("app").innerHTML; assert.match(html, /class="drawer( nw)?"/); assert.match(html, new RegExp(g.run("G.USH[5].nm")));
  g.run("closeDw()"); assert.ok(!/class="drawer/.test(g.el("app").innerHTML));
});
test("dossiers: bio, career, relationships, and a recorded voting record", () => {
  const g = newGame("OH", "D", 9); g.run("scandal=function(){}");
  for (let i = 0; i < 20; i++) g.run("tick(1)");
  const m = g.run("members('SH').find(m=>m.vr&&m.vr.length&&allyOf(m))"); assert.ok(m, "floor votes are recorded on members");
  const html = g.run(`proH(who(${m.id}))`); assert.match(html, /Recent votes/); assert.match(html, /(YEA|NAY|PRESENT|NOT VOTING)</); assert.match(html, /Career/);
  assert.ok(g.run(`bioOf(who(${m.id}))`).length > 60); assert.ok(g.run(`careerOf(who(${m.id})).length`) >= 1);
  assert.ok(!/\ba [aeiou]/.test(g.run(`bioOf(who(${m.id}))`).split(" first won")[0].replace(/ [Aa] [aeiou]\w*, /, "")));
  assert.ok(g.run(`allyOf(who(${m.id}))`));
  assert.match(g.run("proH(G.me)"), /you/);
});
test("NPCs make deals, whip against the player, and feud on their own", () => {
  const g = newGame("OH", "D", 12); g.run("scandal=function(){}");
  for (let i = 0; i < 40; i++) g.run("tick(1)");
  const kinds = new Set(g.run("(G.buzz||[]).map(b=>b.k)")); assert.ok(kinds.has("deal") || kinds.has("favor"), "logrolling happens: " + [...kinds]); assert.ok(kinds.has("feud"), "feuds start: " + [...kinds]);
  assert.ok(g.run("(G.buzz||[]).length") > 5); assert.ok(g.run("G.buzz.length") <= 80);
  const g2 = fresh("OH", "D", 31); g2.run("CHALL.forEach(c=>members(c).forEach(m=>{if(!m.P)m.rel=0}))");
  const b = file(g2, "Raise the income tax by 3 points on incomes over $100,000. Spend $300 million on welfare.");
  let whipped = false; for (let i = 0; i < 12 && !whipped; i++) { g2.run("G.bills.forEach(b=>{if(b.sp.id==0)b.att=1;b.wq=0});tick(1)"); whipped = g2.run("G.buzz&&G.buzz.some(x=>x.k=='whip')"); }
  assert.ok(whipped, "the opposition works against a player's controversial bill");
  assert.ok(g2.run("Object.values(G.bills[0].cmt||{}).some(v=>v<0)"));
});
test("a feud costs the sponsor votes", () => {
  const g = fresh(); const M = g.run("members('SH').filter(m=>!m.P)"), a = M[0], c = M[1];
  const b = file(g, CHEAP); g.run(`(()=>{const sp=who(${a.id});G.bills[0].sp={id:sp.id,p:sp.p}})()`);
  const v0 = g.run(`V(who(${c.id}),bv(G.bills[0],G.bills[0].p))`); g.run(`who(${c.id}).fd=${a.id}`); const v1 = g.run(`V(who(${c.id}),bv(G.bills[0],G.bills[0].p))`);
  assert.ok(v1 < v0 - .4);
});
test("the platform holds you to your word", () => {
  const g = fresh(); g.run("G.plat=['hou']"); const a0 = g.run("appr()");
  g.run("G.n.q=3;platTick()"); assert.ok(g.run("appr()") < a0, "ignored platform costs approval"); assert.ok(g.run("G.inbox.some(i=>/platform/.test(i.t))"));
  g.run("togglePlat('edu');togglePlat('wel');togglePlat('inf')"); assert.equal(g.run("G.plat.length"), 3);
});
test("the press frames the same story differently by outlet", () => {
  const g = newGame("OH", "D", 4); for (let i = 0; i < 20; i++) g.run("tick(1)");
  const x = { h: "State law: Minimum Wage Act", b: "Sponsor Pat Lee (R). raise minimum wage" };
  g.run(`G.news.unshift(${JSON.stringify(x)})`);
  const a = g.run(`framed(${JSON.stringify(x)},"her")`), c = g.run(`framed(${JSON.stringify(x)},"dis")`), l = g.run(`framed(${JSON.stringify(x)},"led")`);
  assert.equal(l.h, x.h); assert.notEqual(a.h, c.h);
  for (const o of ["led", "her", "dis"]) { g.run(`NWS="${o}";tab="News";render()`); assert.ok(g.el("app").innerHTML.includes(g.run(`OUT.${o}.n`))); }
});
test("character creation: map selection, backgrounds with real effects, and an opening briefing", () => {
  const g = newGame("OH", "D", 3); g.run("G=null;MN.on=1;MN.v=\"new\";MN.step=4;NG.st=\"AL\";render()"); const html = g.el("app").innerHTML;
  assert.match(html, /Where will you serve/); assert.match(html, /data-id="AL"/); assert.match(html, /Step 5 of 6/);
  g.run("ngState('TX')"); assert.equal(g.run("NG.st"), "TX");
  const h = newGame("OH", "D", 3); h.el("bg").value = "teacher"; h.run("newGame()");
  assert.equal(h.run("G.me.bg"), "teacher"); assert.ok(h.run("G.grp.tea.rel") >= 20); assert.equal(h.run("G.me.exp"), "edu"); assert.ok(h.run("G.intro"));
  assert.match(h.el("app").innerHTML, /First day in office/);
  assert.ok(h.run("BGS.length") >= 6);
});
test("every screen renders cleanly at every office", () => {
  for (const off of [0, 3, 4, 5, 1, 2, -1]) {
    const g = newGame("OH", "D", 5); g.run(`G.off=${off};syncSeat();for(let i=0;i<3;i++)tick(1)`);
    for (const t of ["Office", "Legislature", "People", "Draft", "State", "Laws", "Elections", "News"]) { g.run(`tab=${JSON.stringify(t)};render()`); const h = g.el("app").innerHTML; assert.ok(h.length > 500 && !/undefined|NaN/.test(h), `${t} at office ${off}`); }
  }
});

test("simultaneous platform misses become one item naming every issue", () => {
  const g = fresh(); g.run("G.plat=['hou','edu'];G.n.q=3;platTick()");
  const its = g.run("G.inbox.filter(i=>i.st=='open'&&/platform/i.test(i.t))");
  assert.equal(its.length, 1, "one reminder, not one per promise");
  assert.match(its[0].t, /housing and education/, "the title names every missed promise");
  assert.match(its[0].body, /housing/); assert.match(its[0].body, /education/);
  assert.doesNotMatch(its[0].body, /undefined|NaN/, "no broken text");
});
