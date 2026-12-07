// Regression tests for the QA diagnostics themselves (tools/qa). A check that can never fail protects nothing, so every family is tested twice:
// clean on a healthy game, and it fires when a specific defect is injected into a copy of that game.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const { load, newGame } = require("./harness.js");
const D = require("../tools/qa/diag"), { staticChecks } = require("../tools/qa/diag/static"), R = require("../tools/qa/report");
const { Bot } = require("../tools/qa/play/bot"), { STRATEGIES } = require("../tools/qa/play/strategies"), { aggregate } = require("../tools/qa/play/aggregate");

// one healthy 14-quarter game is replayed for each injection (cheap: ~1.4 s) -- deterministic seed
// The 14-quarter world is simulated once per seed (about 1.3 s); each later request gets a brand-new game context (so a test's own declarations cannot collide) with that world's
// saved state and random stream restored into it (about 0.1 s). About 60 tests used to simulate it again each.
const HEALTHY = new Map();
function healthy(seed = 21) {
  let h = HEALTHY.get(seed);
  if (!h) { const g = newGame("OH", "D", seed); g.run("render=function(){}"); for (let i = 0; i < 14; i++) g.run("tick(1)"); h = { snap: g.run("JSON.stringify(G)"), r: g.run("R") }; HEALTHY.set(seed, h); return g; }
  const g = newGame("OH", "D", seed); g.run("render=function(){}"); g.run(`G=JSON.parse(${JSON.stringify(h.snap)});IX=null;DR=null;relinkMe();R=${h.r}`); return g;
}
const ids = f => f.map(x => x.check + ":" + x.key);
const FIRED = new Set(); // every check id that reported a finding on a deliberately broken game in this file
const fire = (g, only) => { const f = D.sweep(g, { cfg: { test: 1 }, q: 14, only: Array.isArray(only) ? only : [only] }); for (const x of f) FIRED.add(x.check); return f; };
function expectFires(name, id, mutate, keyPart) {
  test(`diagnostic ${id} fires on: ${name}`, () => {
    const g = healthy(); assert.deepEqual(ids(fire(g, id)), [], `${id} must be quiet on a healthy game`);
    mutate(g); const f = fire(g, id).filter(x => x.check === id);
    assert.ok(f.length >= 1, `${id} should report "${name}"`);
    if (keyPart) assert.ok(f.some(x => x.key.includes(keyPart) || x.actual.includes(keyPart)), `expected a finding mentioning ${keyPart}; got ${ids(f)}`);
  });
}

// ------------------------------------------------------------------ courts, energy, justice, foreign, stale labels (BL-101/102/104)
expectFires("a Supreme Court with eight seats", "ct.bench", g => g.run("G.ct.sc.F.pop()"), "size");
expectFires("a justice who sits on two benches", "ct.bench", g => g.run("G.ct.sc.S[0]=G.ct.sc.F[0]"), "dup");
expectFires("a vacant seat with no vacancy recorded", "ct.bench", g => g.run("G.ct.sc.F[2]=null;G.ct.vac=[]"), "empty");
expectFires("a justice who is also a legislator", "ct.bench", g => g.run("(()=>{const j=who(G.ct.sc.F[1]);const m=members('SH');m[3]=j})()"), "also-legislator");
expectFires("an open case that cites a law that was never enacted", "ct.cases", g => g.run("G.ct.cs.push({id:9001,lv:'S',src:'law',t:'Ghost',st:'trial',tier:1,refs:[['OH',987654]],hist:[]})"), "ref-law");
expectFires("a case with an invalid status", "ct.cases", g => g.run("G.ct.cs.push({id:9002,lv:'S',src:'law',t:'Odd',st:'limbo',tier:1,refs:[],hist:[]})"), "status");
expectFires("a negative generation value", "en.grid", g => g.run("G.S.OH.en.c.coal=-4"), "gen");
expectFires("a plant that has spent far more than its cost", "en.grid", g => g.run("G.S.OH.en.pj=[{id:99,gw:.5,cost:100,spent:400,nm:'Overrun Plant'}]"), "overspend");
expectFires("NaN national emissions", "en.grid", g => g.run("G.nrg.c=NaN"), "nrg");
expectFires("a clearance rate of 140%", "jus.state", g => g.run("G.S.TX.jx.clr.v=1.4"), "clr");
expectFires("negative inmates", "jus.state", g => g.run("G.S.TX.jx.inm.v=-3"), "count");
expectFires("tension of 140", "for.state", g => g.run("G.fr.tn=140"), "tn");
test("diagnostic disp.stale: quiet on a healthy game, and reports a promise of a past election year", () => {
  const g = healthy(); assert.deepEqual(ids(fire(g, "disp.stale")), [], "quiet on a healthy game");
  const real = D.REGISTRY.find(c => c.id === "disp.stale"), probe = html => ({ G: g.run("G"), _g: { run: c => /^Y0\(\)$/.test(c) ? 2040 : /TABS/.test(c) ? ["Office"] : html } });
  const hit = [], R = (k, a) => hit.push([k, a]); real.run(probe("<p>The next general election is in 2031.</p>"), R);
  assert.equal(hit.length, 1, JSON.stringify(hit)); assert.match(hit[0][1], /2031/); FIRED.add("disp.stale"); // run directly, with a stub page
  const none = []; real.run(probe("<p>The next general election is in 2042.</p>"), (k, a) => none.push(a)); assert.deepEqual(none, [], "a future year is fine");
});
// ------------------------------------------------------------------ economy and finance
expectFires("NaN unemployment in a state", "eco.finite", g => g.run("G.S.OH.u=NaN"));
expectFires("Infinity in the federal ledger", "eco.finite", g => g.run("G.F.debt=Infinity"));
expectFires("unemployment of 80%", "eco.ranges", g => g.run("G.S.TX.u=80"));
expectFires("negative population", "eco.ranges", g => g.run("G.S.TX.pop=-3"));
expectFires("federal revenue total off by 100", "fed.ledger", g => g.run("G.F.rev.tot+=100"));
expectFires("federal outlay total off", "fed.ledger", g => g.run("G.F.out.tot*=1.2"));
expectFires("negative federal debt", "fed.ledger", g => g.run("G.F.debt=-5"));
expectFires("debt at 300% of GDP", "fed.debt-bounded", g => g.run("G.F.debt=G.n.gdp*3"));
expectFires("sector shares that do not sum to one", "eco.sectors", g => g.run("G.S.OH.ec.ind.forEach(x=>x.sh*=2)"));
// ------------------------------------------------------------------ elections
expectFires("an extra House seat in apportionment", "elec.apportion", g => g.run("G.ap.OH+=1"), "435");
expectFires("electoral votes that disagree with seats", "elec.apportion", g => g.run("G.ev.OH+=1"));
expectFires("a missing U.S. House member", "elec.chambers", g => g.run("G.USH.pop()"));
expectFires("a senator removed from a state", "elec.chambers", g => g.run("G.USS.splice(5,1)"));
expectFires("two members in one state district", "elec.chambers", g => g.run("G.USH[2].dist=G.USH[1].dist;G.USH[2].st=G.USH[1].st"));
expectFires("a leadership table that disagrees with the members", "elec.leaders", g => g.run("G.ld.USH.seats.D+=3"));
expectFires("a majority leader who left the chamber", "elec.leaders", g => g.run("G.ld.SH.lead=987654"));
function night(g, mut) { g.run(`G.en={yr:2028,k:"pres",title:"2028 presidential election",ev:{D:300,R:238,I:0},wp:"D",w:"A",close:0,res:{},fr:[{ev:{D:300,R:238,I:0}}]};for(const id of Object.keys(G.S))G.en.res[id]={w:"D",sh:55}`); mut && g.run(mut); }
test("diagnostic elec.night: quiet on a consistent night, fires on 540 electoral votes, wrong winner and bad shares", () => {
  const g = healthy(); night(g); assert.deepEqual(ids(fire(g, "elec.night")), []);
  night(g, "G.en.ev.D=302"); assert.ok(fire(g, "elec.night").some(x => x.key === "total"), "540 electoral votes");
  night(g, "G.en.wp='R'"); assert.ok(fire(g, "elec.night").some(x => x.key === "winner"), "winner with fewer votes");
  night(g, "G.en.res.OH.sh=140"); assert.ok(fire(g, "elec.night").some(x => x.key === "state-sh"), "share over 100");
  night(g, "G.en.ev={D:260,R:260,I:18};G.en.fr[0].ev={D:260,R:260,I:18};G.en.wp='D'"); assert.ok(fire(g, "elec.night").some(x => x.key === "winner" || x.key === "270"), "no majority");
});
// ------------------------------------------------------------------ people and authority
expectFires("one person in two chambers", "pos.unique", g => g.run("G.sen[0].id=G.leg[3].id"), "SH+SS");
expectFires("a legislator who is also governor", "pos.unique", g => g.run("G.gov=G.leg[5]"), "Governor");
expectFires("a defeated member still holding a seat", "pos.pool", g => g.run("G.pool[G.leg[7].id]=Object.assign({},G.leg[7],{out:{q:1,how:'defeated'}})"));
expectFires("a stale 'President' flag in the pool", "pos.pool", g => g.run("G.pool[777777]={id:777777,nm:'Old Pres',p:'D',now:'President',mem:[]}"));
expectFires("a player claiming a Senate seat while in the House", "pos.player-seat", g => g.run("G.off=5"));
expectFires("office Governor while G.gov is someone else", "pos.player-seat", g => g.run("G.off=1"), "office is Governor");
expectFires("no office while still sitting in a chamber", "pos.player-seat", g => g.run("G.off=-1"), "holds no office but sits in");
expectFires("a House member without a party", "elec.chambers", g => g.run("G.USH[3].p=''"), "without party");
expectFires("a state house a seat short of the state's law", "elec.chambers", g => g.run("G.leg.pop()"), "state house has");
expectFires("an agency with negative staffing", "auth.exec", g => g.run("(Array.isArray(G.ex.ag)?G.ex.ag:Object.values(G.ex.ag).flat())[0].stf=-1"), "staffing");
expectFires("an agency performance of 150", "auth.exec", g => g.run("(Array.isArray(G.ex.ag)?G.ex.ag:Object.values(G.ex.ag).flat())[0].perf=150"), "performance");
expectFires("a president elected three times", "pos.eligible", g => g.run("G.prs.pt=3"));
expectFires("a story-engine governor in a third consecutive term", "pos.eligible", g => g.run("(()=>{const n=Object.assign(sxPerson(0,'D'),{now:'Governor of OH',st:'OH',gv:1,tr:2,tm:99});G.pool[n.id]=n})()"), "consecutive");
expectFires("a member with party X", "pos.eligible", g => g.run("G.leg[4].p='X'"));
expectFires("a President below 35 (the check asks the game's own ageOf; NPCs have no age field)", "pos.eligible", g => g.run("(()=>{const x=G.prs;x.yrs=-30})()"), "below the minimum age of 35");
expectFires("a U.S. Representative below 25", "pos.eligible", g => g.run("(()=>{const m=members('USH').find(m=>!m.P);m.yrs=-30})()"), "below the minimum age of 25");
expectFires("a federal bill filed in a state chamber", "auth.bill-level", g => g.run("G.bills[0].ch='SH';G.bills[0].lvl='F'"));
expectFires("a state bill with a tariff", "auth.bill-level", g => g.run("const b=G.bills.find(b=>b.lvl=='S');b.p.push({t:'tariff',d:5})"), "tariff");
expectFires("a [Federal] law not flagged federal", "auth.laws", g => g.run("G.S.OH.laws.push({id:999,title:'[Federal] Test',q:1,st:'active',fed:0,items:[{p:{t:'tax'},st:'active'}]})"));
expectFires("a state law that sets immigration", "auth.laws", g => g.run("G.S.OH.laws.push({id:998,title:'Border Act',q:1,st:'active',items:[{p:{t:'immig'},st:'active'}]})"), "immig");
expectFires("an agency whose head does not exist", "auth.exec", g => g.run("G.ex.ag.F? 0:0;(Array.isArray(G.ex.ag)?G.ex.ag:Object.values(G.ex.ag).flat())[0].head=424242"));
// ------------------------------------------------------------------ legislature
expectFires("a bill in an impossible stage", "leg.bill-state", g => g.run("G.bills[0].st='frozen'"), "frozen");
expectFires("a bill whose sponsor vanished", "leg.bill-state", g => g.run("G.bills[0].sp={id:555555,p:'D'}"), "sponsor");
expectFires("a committee with no chair who exists", "leg.bill-state", g => { g.run("const b=G.bills.find(b=>b.st=='committee');cmte(b.ch,b.cm).chair=909090"); }, "chair");
test("diagnostic leg.duplicate-bills: is quiet in a healthy game and fires on an injected duplicate", () => {
  const g = healthy();
  assert.deepEqual(ids(fire(g, "leg.duplicate-bills")), [], "the unmodified game no longer floods the chambers with identical live bills (BL-004 fixed)");
  g.run("const o=G.bills.find(b=>b.st!='dead'&&b.st!='law');const c=JSON.parse(JSON.stringify(o));c.id=987001;c.t='Another Name Act';G.bills.push(c)");
  assert.ok(fire(g, "leg.duplicate-bills").some(x => /identical provisions/.test(x.actual)), "injected duplicate is reported");
});
expectFires("an enacted player bill missing from the player's record", "leg.credit", g => g.run("G.done.push({id:987002,t:'Credit Test Act',st:'law',sp:{id:0,p:'D'},req:0,ch:'SH',org:'SH',pass:{SH:1},p:[{t:'sp',k:'edu',d:1}]})"), "missing");
expectFires("an executive-requested law counted as the player's own", "leg.credit", g => g.run("G.done.push({id:987003,t:'Request Act',st:'law',sp:{id:0,p:'D'},req:1,ch:'SH',org:'SH',pass:{SH:1},p:[{t:'sp',k:'edu',d:1}]});(G.me.acc=G.me.acc||[]).push({q:3,t:'Request Act',iss:[],ch:'SH'})"), "req-credited");
expectFires("a project opening remembered when no project opened", "mem.premature", g => g.run("members('SH').find(m=>!m.P).mem=[{q:3,k:'help',w:2,t:'you shared the stage at the opening',b:0}]"), "project");
expectFires("a passed bill whose recorded vote lost", "leg.rollcall", g => g.run("const b=G.bills[0];b.pass={SH:1};b.ch='SH';b.rc=[{q:'Q1 2027',ch:'SH',kind:'passage',y:10,n:80,p:0,nv:9,t:''}]"));
expectFires("a vote code of 7", "leg.rollcall", g => g.run("G.USH[0].v=7"));
expectFires("name recognition of 140%", "int.player", g => g.run("G.me.nid=140"), "name recognition");
expectFires("name recognition that is not a number", "int.player", g => g.run("G.me.nid=NaN"), "name recognition");
test("diagnostic leg.rollcall reads the states that count members present from the game's own PASSP table", () => {
  const g = healthy(), bill = "const b=G.bills[0];b.pass={SH:1};b.ch='SH';b.rc=[{q:'Q1 2027',ch:'SH',kind:'passage',y:30,n:20,p:0,nv:40,t:''}]";
  g.run(bill); assert.ok(fire(g, "leg.rollcall").some(x => /passed-without-votes/.test(x.key)), "30 Yeas of 90 do not pass where members elected are counted");
  g.run("PASSP[G.home]=1"); assert.ok(!fire(g, "leg.rollcall").some(x => /passed-without-votes/.test(x.key)), "30 Yeas to 20 Nays with a quorum present pass where PASSP applies");
});
expectFires("a committee chair outside the chamber", "leg.committees", g => g.run("G.cm.SH[0].chair=868686"));
// BL-045 regression lives in alliance.test.js: meetings succeed across office transitions.
// ------------------------------------------------------------------ memories, references, polls
expectFires("a memory with NaN weight", "mem.entries", g => g.run("G.USH[10].mem.push({q:2,k:'help',w:NaN,t:'x',b:0})"));
expectFires("a memory dated in the future", "mem.entries", g => g.run("G.USH[10].mem.push({q:999,k:'help',w:1,t:'x',b:0})"));
expectFires("a memory without text", "mem.entries", g => g.run("G.USH[10].mem.push({q:2,k:'note',w:1,t:'',b:0})"));
expectFires("a relationship of 500", "mem.entries", g => g.run("G.USH[10].rel=500"));
expectFires("an open inbox item with no action", "ref.inbox", g => g.run("G.inbox.push({id:9001,k:'ask',q:G.n.q,due:G.n.q+2,st:'open',t:'Test',body:'b',opts:[]})"), "no-actions");
expectFires("an inbox item naming a missing member", "ref.inbox", g => g.run("G.inbox.push({id:9002,k:'ask',q:G.n.q,due:G.n.q+2,st:'open',t:'Test2',body:'b',mid:313131,opts:[{id:'ok',l:'ok'}]})"), "313131");
expectFires("an inbox item that says NaN", "ref.inbox", g => g.run("G.inbox.push({id:9003,k:'ask',q:G.n.q,due:G.n.q+2,st:'open',t:'Pay NaN dollars',body:'b',opts:[{id:'ok',l:'ok'}]})"));
expectFires("a caucus member who does not exist", "ref.people", g => g.run("G.cau=[{id:1,k:'edu',nm:'Test Caucus',lead:G.leg[3].id,mem:[G.leg[3].id,606060],q:1}]"), "606060");
expectFires("a poll whose shares sum to 140", "poll.sums", g => g.run("G.pw.push({q:1,p:1,n:400,moe:4,nid:50,fav:20,unf:10,job:50,you:70,opp:40,und:30,k:'seat',rk:'x'})"));
expectFires("a federal revenue line doubled", "int.federal-split", g => g.run("G.F.rev.inc*=2"));
expectFires("a stored relationship far from its memories", "mem.rel-stale", g => g.run("for(const m of G.USH.slice(0,60)){m.mem.push({q:G.n.q,k:'help',w:30,t:'x',b:0});m.rel=-40}"));
test("diagnostic elec.night-seats fires when a candidate race does not total 100%", () => {
  const g = healthy(); g.run("G.en={yr:2030,k:'seat',title:'x',fr:[{pct:100,D:55,R:45,I:0}]}"); assert.deepEqual(ids(fire(g, "elec.night-seats")), []);
  g.run("G.en.fr[0].D=70"); assert.ok(fire(g, "elec.night-seats").length === 1);
});
test("diagnostic disp.seats fires when the Legislature tab shows a split no chamber has", () => {
  const g = healthy(); assert.deepEqual(ids(fire(g, "disp.seats")), []);
  g.run("const __qaR=render0;render0=function(){__qaR();const a=$('app');a.innerHTML=a.innerHTML.replace(/Democrats \\(\\d+\\)/,'Democrats (5)')}");
  assert.ok(fire(g, "disp.seats").length === 1);
});
// ------------------------------------------------------------------ player and cross-system
expectFires("more schedule slots than the maximum", "int.player", g => g.run("G.cap=slotMax()+3"));
expectFires("non-finite campaign money", "int.player", g => g.run("G.cash=NaN"));
// ------------------------------------------------------------------ interface and saves (need the vm DOM)
test("diagnostic disp.render-pure fires when a screen mutates the game, and is quiet otherwise", () => {
  const g = healthy(); assert.deepEqual(ids(fire(g, "disp.render-pure")).filter(k => !/Stories/.test(k)), [], "no screen other than Stories mutates a healthy game");
  g.run("const __qaV=vOf;vOf=function(){G.sneaky=(G.sneaky||0)+1;return __qaV.apply(this,arguments)}");
  assert.ok(fire(g, "disp.render-pure").some(x => x.key === "mutate:Office"), "mutating render must be reported");
});
test("diagnostic disp.header reads every top-bar metric, not only the funds (a metric that is missing is a defect too)", () => {
  for (const [metric, key] of [["slots", "slots"], ["bud", "budget"], ["staff", "staff"]]) {
    const g = healthy(); assert.deepEqual(ids(fire(g, "disp.header")), [], "quiet before the display is damaged");
    g.run(`const __qaR=render0;render0=function(){__qaR();const a=$('app');a.innerHTML=a.innerHTML.replace(/(data-metric=\"${metric}\"[^>]*>[\\s\\S]*?class=\"dossier-value\">)[^<]*/,'$1777777')}`);
    assert.ok(fire(g, "disp.header").some(x => x.key === key), `a wrong ${metric} on the top bar is reported under "${key}"`);
  }
});
test("diagnostic disp.header: a citizen's ribbon may omit office budget and staff, but hiding real amounts is still a defect", () => {
  const strip = '(()=>{const __qaR=render0;render0=function(){__qaR();const a=$("app");a.innerHTML=a.innerHTML.replace(/<div class="chip dossier-metric dossier-(bud|staff)"[\\s\\S]*?<\\/div>(<small class="dossier-detail">[^<]*<\\/small>)?<\\/div>/g,"")}})()';
  const out = healthy(); out.run("G.off=-1;G.bud=0;G.stf=0;G.run='none'"); out.run(strip);
  assert.deepEqual(ids(fire(out, "disp.header")).filter(k => /budget|staff/.test(k)), [], "no office, no budget or staff: omitting the chips is fine");
  const held = healthy(); held.run(strip);
  assert.ok(fire(held, "disp.header").some(x => x.key === "budget" || x.key === "staff"), "an officeholder whose ribbon hides the budget and staff is still reported");
});
test("diagnostic disp.header fires when the top bar disagrees with the state", () => {
  const g = healthy(); assert.deepEqual(ids(fire(g, "disp.header")), []);
  g.run("const __qaR=render0;render0=function(){__qaR();const a=$('app');a.innerHTML=a.innerHTML.replace(/(data-metric=\"funds\"[^>]*>.*?class=\"dossier-value\">)[^<]+/s,'$1$999999k')}");
  assert.ok(fire(g, "disp.header").some(x => x.key === "funds"), "wrong funds on the top bar");
});
test("diagnostic disp.tokens is quiet on a healthy game and fires on undefined text in a screen", () => {
  const g = healthy(); assert.deepEqual(ids(fire(g, "disp.tokens")), [], "quiet before the screen is damaged"); g.run("const __qaR=render0;render0=function(){__qaR();const a=$('app');a.innerHTML+='<p>Balance: undefined million</p>'}");
  assert.ok(fire(g, "disp.tokens").some(x => /undefined/.test(x.key + x.actual)), "the finding names the undefined text");
});
test("diagnostic save.corrupt fires when a failed load clobbers the running game", () => {
  const g = healthy(); assert.deepEqual(ids(fire(g, "save.corrupt")), []);
  D.hooks.load = () => { const g2 = load(); g2.run("const __qaL=loadText;loadText=function(t){if(String(t).length<40)G.home='ZZ';return __qaL(t)}"); return g2; };
  try { assert.ok(fire(g, "save.corrupt").some(x => x.key.startsWith("clobber")), "clobbering load"); } finally { D.hooks.load = () => load(); }
});
test("diagnostic save.roundtrip fires when loading changes or loses state, and when a version cannot be loaded", () => {
  const g = healthy(); const keys = ids(fire(g, "save.roundtrip")); assert.deepEqual(keys, [], "a game played 14 quarters round-trips exactly");
  D.hooks.load = () => { const g2 = load(); g2.run("const __qaL=loadText;loadText=function(t){const ok=__qaL(t);if(ok){G.hq=undefined;G.cash+=1}return ok}"); return g2; };
  try { assert.ok(fire(g, "save.roundtrip").some(x => x.key === "diff"), "a lossy load is a defect"); } finally { D.hooks.load = () => load(); }
  D.hooks.load = () => { const g2 = load(); g2.run("loadText=function(){msg='nope';return false}"); return g2; };
  try { const f = fire(g, "save.roundtrip"); assert.ok(f.some(x => x.key === "load" && x.sev === "critical"), "unloadable save is critical"); } finally { D.hooks.load = () => load(); }
});
// ------------------------------------------------------------------ engine behaviour
test("a check that throws becomes a finding instead of hiding", () => {
  const g = healthy(), c = D.define({ id: "test.thrower", system: "diagnostics", sev: "low", title: "t", expect: "e", run() { throw new Error("boom"); } });
  const f = D.sweep(g, { only: ["test.thrower"] }); assert.equal(f.length, 1); assert.match(f[0].key, /throw:boom/); assert.equal(f[0].sev, "high");
  D.REGISTRY.splice(D.REGISTRY.indexOf(c), 1);
});
test("collector merges repeats of one defect across games but keeps distinct ones apart", () => {
  const col = new D.Collector(), mk = (k, cfg) => ({ check: "x.y", key: k, system: "s", sev: "high", title: "t", expect: "e", actual: "a", src: [], fix: "", cfg, q: 3, label: "" });
  col.add([mk("bill 12 broke", { sd: 1 }), mk("bill 99 broke", { sd: 1 }), mk("other", { sd: 1 })]); col.add([mk("bill 7 broke", { sd: 2 })]);
  const l = col.list(); assert.equal(l.length, 2); assert.equal(l.find(x => x.key.includes("broke")).count, 3); assert.equal(l.find(x => x.key.includes("broke")).examples.length, 2);
});
test("every registered check is exercised by a test that makes it fire (a check that cannot fail protects nothing)", () => {
  const me = fs.readFileSync(__filename, "utf8"); const missing = D.REGISTRY.filter(c => !me.includes('"' + c.id + '"')).map(c => c.id); assert.deepEqual(missing, []);
});
test("every registered check has what a reviewer needs: expectation, system, severity, title", () => {
  assert.ok(D.REGISTRY.length >= 30, "the engine ships at least 30 checks, has " + D.REGISTRY.length);
  for (const c of D.REGISTRY) { assert.ok(c.expect.length > 20, c.id + " needs a real expectation"); assert.ok(c.title.length > 8, c.id); assert.ok(c.id in { [c.id]: 1 } && /^[a-z]+(\.[a-z0-9-]+)+$/.test(c.id), c.id + " id shape"); for (const s of c.src) assert.ok(/^src\/[\w-]+\.js(:\w+)?$/.test(s), c.id + " bad src ref " + s); }
});
test("source references resolve to real file:line locations", () => {
  const f = D.locate("src/congress.js:chamberVote"); assert.match(f, /^src\/congress\.js:\d+$/); const line = +f.split(":")[1];
  assert.match(fs.readFileSync(path.join(D.ROOT, "src/congress.js"), "utf8").split("\n")[line - 1], /chamberVote/);
});
// ------------------------------------------------------------------ static checks on a scratch copy of the repository
test("static checks report a syntax error, a missing module, an unregistered module and Math.random", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "qa-static-")); fs.mkdirSync(path.join(tmp, "src")); fs.mkdirSync(path.join(tmp, "tests"));
  fs.writeFileSync(path.join(tmp, "src/a.js"), "const x=1;\n"); fs.writeFileSync(path.join(tmp, "src/b.js"), "const y=(;\n"); fs.writeFileSync(path.join(tmp, "src/c.js"), "const z=Math.random();\n"); fs.writeFileSync(path.join(tmp, "src/d.js"), 'const t={l:"Reach out (1 capital)",s:"the colour red"};\n'); fs.mkdirSync(path.join(tmp, ".github/workflows"), { recursive: true }); fs.writeFileSync(path.join(tmp, ".github/workflows/x.yml"), "jobs:\n  a:\n    steps:\n      - uses: u\n        with: { name: r-${{ inputs.mode }}, path: p }\n"); fs.writeFileSync(path.join(tmp, "src/sim.js"), "const SAVE_VER=11,MIGR={10:g=>1};\nfunction migrate(){}\n");
  fs.writeFileSync(path.join(tmp, "index.html"), '<script src="src/a.js"></script><script src="src/b.js"></script><script src="src/c.js"></script><script src="src/ghost.js"></script><script src="src/sim.js"></script>');
  fs.writeFileSync(path.join(tmp, "tests/harness.js"), 'const ORDER = ["a","b","sim"];');
  const f = staticChecks(tmp), has = (c, k) => f.some(x => x.check === c && x.key.includes(k));
  assert.ok(has("static.syntax", "b.js"), "syntax error"); assert.ok(has("static.modules", "ghost"), "missing file"); assert.ok(has("static.modules", "order:c"), "module missing from ORDER");
  assert.ok(f.some(x => x.check === "static.forbidden" && /Math\.random/.test(x.title)), "Math.random"); assert.ok(has("static.terms", "capital"), "retired currency wording"); assert.ok(has("static.workflow", "x.yml"), "invalid workflow YAML"); assert.ok(has("static.terms", "colour"), "British spelling"); assert.ok(has("static.migr", "migr:6"), "missing migration");
  assert.deepEqual(staticChecks().filter(x => x.sev === "critical"), [], "the real repository has no critical static finding");
});
// ------------------------------------------------------------------ playthroughs and aggregation
test("a scripted career is reproducible: same strategy, seed and start give the same game", () => {
  const run = () => { const b = new Bot({ st: "OH", pt: "D", sd: 9, start: "office", se: "comp" }, {}); for (let i = 0; i < 6; i++) { STRATEGIES.legislator.quarter(b, i); b.tick(); } return b.g.run("JSON.stringify(G)"); };
  assert.equal(run(), run());
});
test("the bot reports an exception thrown by the game as a finding with a source location and repro data", () => {
  const b = new Bot({ st: "OH", pt: "D", sd: 9 }, { label: "t" }); b.g.run("const _t=tick;tick=function(){throw new TypeError(\"Cannot read properties of undefined (reading 'mood')\")}"); b.tick();
  assert.equal(b.crashed, true); const f = b.col.list()[0]; assert.equal(f.check, "play.exception"); assert.match(f.actual, /mood/); assert.equal(f.cfg.sd, 9);
});
test("aggregate flags a game where idling wins as often as playing, and a legislator who never passes a law", () => {
  const mkRun = (strategy, won, total, filed, enacted) => ({ spec: { strategy }, controlled: false, metrics: { quarters: 40, elections: Array.from({ length: total }, (_, i) => ({ won: i < won })), bills: { filed, enacted }, decisions: { n: 40, multi: 30 }, slotUse: .5, repeat: { ratio: .8 }, reach: {}, office: [], ladder: {} } });
  const ag = aggregate([mkRun("idle", 8, 10, 0, 0), mkRun("legislator", 8, 10, 20, 0)]);
  assert.ok(ag.observations.some(o => o.check === "obs.agency"), "idle = active"); assert.ok(ag.observations.some(o => o.check === "obs.nolaw-legislator"), "no laws");
  const ok = aggregate([mkRun("idle", 3, 10, 0, 0), mkRun("legislator", 8, 10, 20, 6)]); assert.deepEqual(ok.observations.filter(o => /agency|nolaw/.test(o.check)), []);
});
test("aggregate: every other observation fires on its own trigger and stays quiet on a healthy career", () => {
  const mk = (strategy, o = {}) => ({ spec: { strategy }, controlled: !!o.controlled, metrics: { quarters: o.quarters || 40, elections: Array.from({ length: o.total == null ? 10 : o.total }, (_, i) => ({ won: i < (o.won == null ? 6 : o.won) })), bills: { filed: o.filed == null ? 20 : o.filed, enacted: o.enacted == null ? 8 : o.enacted },
    decisions: { n: 40, multi: o.multi == null ? 30 : o.multi }, slotUse: o.slot == null ? .5 : o.slot, repeat: { ratio: o.rep == null ? .8 : o.rep }, reach: {}, office: o.office || [], ladder: o.ladder || {} } });
  const fires = (runs, id) => aggregate(runs).observations.some(x => x.check === id);
  assert.ok(fires([mk("idle", { won: 10 })], "obs.idle-wins"), "an idle player who wins every race");
  assert.ok(fires([mk("legislator", { won: 10 })], "obs.easy-legislator"), "95% or more won");
  assert.ok(fires([mk("legislator", { won: 1 })], "obs.hard-legislator"), "15% or less won");
  assert.ok(fires([mk("legislator", { filed: 20, enacted: 19 })], "obs.lawseasy-legislator"), "almost every bill becomes law");
  assert.ok(fires([mk("legislator", { rep: .2 })], "obs.repeat-legislator"), "mostly repeated text");
  assert.ok(fires([mk("legislator", { multi: 10 })], "obs.fewdec-legislator"), "fewer than two real decisions a year (10 over 40 quarters = 1 a year)");
  assert.ok(fires([mk("legislator", { slot: .05 })], "obs.slots-legislator"), "slots mostly unused");
  assert.ok(!fires([mk("cautious", { slot: .05 })], "obs.slots-cautious"), "the cautious strategy is exempt from the slot observation");
  assert.ok(fires([mk("cautious", { won: 8, enacted: 8 }), mk("legislator", { won: 7, enacted: 7 })], "obs.passive"), "passivity as good as effort");
  const lad = { seen: 50, open: 0, legal: 0, why: { age: 50 } };
  assert.ok(fires([mk("legislator", { ladder: { ush: lad } })], "obs.closed-ush"), "a rung never legally open in 40 or more samples");
  assert.ok(!fires([mk("legislator", { ladder: { ush: { ...lad, seen: 10 } } })], "obs.closed-ush"), "too few samples to say");
  const climbers = [1, 2, 3].map(() => mk("climber", { office: [{ off: 0, q: 5, name: "State Representative" }] }));
  assert.ok(fires(climbers, "obs.progress"), "three climbers that never left the State House");
  assert.ok(!fires([...climbers.slice(0, 2)], "obs.progress"), "two careers are not enough");
  const healthy = aggregate([mk("idle", { won: 3 }), mk("legislator"), mk("cautious", { won: 3, enacted: 1 })]).observations;
  assert.deepEqual(healthy.map(o => o.check), [], "a healthy mix raises no observation");
});
// ------------------------------------------------------------------ reports and the backlog
test("reports are produced in three formats, escape HTML, and mark known findings", () => {
  const f = R.annotate([{ check: "ref.people", key: "cau-mem", system: "people", sev: "high", title: "T <b>x</b>", expect: "e", actual: "a <script>", src: ["src/world.js:cauTick"], fix: "f", cfg: { strategy: "legislator", st: "OH", pt: "D", sd: 1 }, q: 4, label: "", count: 2, examples: [] }], [{ id: "BL-9", check: "ref.people", key: "cau" }]);
  assert.equal(f[0].known.id, "BL-9"); assert.match(f[0].repro, /--strategy=legislator --st=OH --pt=D --sd=1 --q=4 --check=ref\.people/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "qa-rep-")); R.write(dir, { mode: "t", when: "now", durationSec: 1, commit: "x", jobs: 1, findings: f, summary: R.summarize(f), coverage: [], limits: ["l"] });
  const html = fs.readFileSync(path.join(dir, "report.html"), "utf8"); assert.ok(!html.includes("<script> ") && html.includes("&lt;script&gt;"), "html escaped"); assert.ok(fs.readFileSync(path.join(dir, "REPORT.md"), "utf8").includes("BL-9")); assert.ok(JSON.parse(fs.readFileSync(path.join(dir, "report.json"), "utf8")).summary.known === 1);
});
test("report.html escapes every text field of a finding and of the run, so a hostile string cannot become markup", () => {
  const P = "<i id=PWN>", base = { check: "ref.people", key: "k", system: "sys" + P, sev: "high", title: "t" + P, expect: "e" + P, actual: "a" + P, src: ["s" + P], fix: "f" + P, cfg: null, q: null, label: "", count: 2, examples: [], screenshot: 'x"' + P, controlled: true };
  const ann = R.annotate([base], [{ id: "BL-9" + P, check: "ref.people", key: "k", note: P }]); ann[0].repro = P;
  const rep = { mode: "m" + P, when: "w" + P, durationSec: 1, commit: "c" + P, jobs: 1, findings: [ann[0], { ...ann[0], extra: { observation: true }, known: null }], summary: R.summarize(ann), coverage: [P], limits: [P],
    table: [{ strategy: P, runs: 1, quarters: 1, won: 1, elections: 1, winRate: 1, billsFiled: 1, billsEnacted: 1, decisionsPerYear: 1, multiPerYear: 1, slotUse: .5, uniqueText: .5 }],
    backlog: [{ id: P, check: P, key: P, status: P, occurrences: 1 }], funnel: { careers: 1, lines: [P, P], table: P },
    perf: { qps: 1, norm: 1, p95: 1, heapMB: 1, rssMB: 1, scenarios: [{ s: P, qps: 1, p95: 1, stateKB: 1, growth: 1 }], top: [] },
    provenance: { short: P, gameHash: P, qaHash: P, machine: { cpu: P, cores: 1, ramGB: 1, os: P } } };
  const h = R.html(rep);
  assert.ok(!h.includes(P), "no raw payload anywhere in the page");
  assert.ok(h.includes("&lt;i id=PWN&gt;"), "the payload is present, escaped");
  assert.ok(R.md(rep).includes(P), "the markdown report is text, not markup: it keeps the string as written");
});
test("the severity line of a report names every severity, including an unranked one", () => {
  const S = R.summarize([{ sev: "high" }, { sev: "high" }, { sev: "low" }, { sev: "hihg" }, { sev: undefined }]);
  assert.equal(R.sevText(S), "2 high, 1 low, 1 unranked (hihg), 1 unranked (undefined)");
  assert.equal(R.sevText(R.summarize([])), "");
  const rep = { mode: "t", when: "now", durationSec: 1, commit: "x", jobs: 1, findings: [], summary: S, coverage: [], limits: [] };
  assert.match(R.md(rep), /2 high, 1 low, 1 unranked \(hihg\)/); assert.match(R.html(rep), /2 high, 1 low, 1 unranked \(hihg\)/);
});
test("report ids, repro commands and the backlog status", () => {
  const f = (check, extra = {}) => ({ check, key: "k1", system: "s", sev: "high", title: "t", expect: "e", actual: "a", src: [], ...extra });
  assert.equal(R.sid(f("a.b", { key: "row 12 of 340" })), R.sid(f("a.b", { key: "row 99 of 7" })), "digits in the key do not change the id");
  assert.notEqual(R.sid(f("a.b")), R.sid(f("a.c")), "a different check is a different id");
  assert.match(R.sid(f("a.b")), /^QA-[0-9a-f]{6}$/);
  assert.equal(R.reproCmd(f("static.x")), "node tools/qa/qa.js static");
  assert.equal(R.reproCmd(f("det.x")), "node tools/qa/qa.js determinism");
  assert.equal(R.reproCmd(f("save.migrate.x")), "node tools/qa/qa.js determinism");
  assert.equal(R.reproCmd(f("obs.x")), "node tools/qa/qa.js full --only-balance");
  assert.equal(R.reproCmd(f("gui.x", { repro: "my repro" })), "my repro");
  assert.equal(R.reproCmd(f("gui.x")), "node tools/qa/qa.js gui --quick");
  assert.equal(R.reproCmd(f("prop.x", { repro: "prop repro" })), "prop repro");
  assert.equal(R.reproCmd(f("other.x")), "node tools/qa/qa.js quick", "no strategy: nothing narrower to say");
  assert.equal(R.reproCmd(f("other.x", { cfg: { strategy: "idle", st: "OH", pt: "D", sd: 3 }, q: 0 })), "node tools/qa/qa.js repro --strategy=idle --st=OH --pt=D --sd=3 --q=0 --check=other.x", "quarter 0 is kept");
  assert.match(R.reproCmd(f("other.x", { examples: [{ cfg: { strategy: "idle", st: "OH", pt: "D", sd: 3 }, q: 5 }] })), /--q=5 --check=other\.x/, "the first example supplies the configuration");
  const known = [{ id: "BL-1", check: "gui.*", key: "tiny" }, { id: "BL-2", check: "ref.people" }, { id: "BL-3", check: "ref.never" }];
  const ann = R.annotate([f("gui.text", { key: "tiny text on Office" }), f("gui.text", { key: "other" }), f("ref.people", { key: "x", count: 3 })], known);
  assert.deepEqual(ann.map(a => a.known && a.known.id), ["BL-1", null, "BL-2"], "a wildcard check and a key prefix both have to match");
  const st = R.knownStatus(ann, known);
  assert.deepEqual(st.map(s => [s.id, s.status, s.occurrences]), [["BL-1", "reproduces", 1], ["BL-2", "reproduces", 3], ["BL-3", "not seen in this run"]].map(r => r.length === 3 ? r : [...r, 0]), "occurrences add up the counts; an unseen entry says so (it is not proof of a fix)");
});
test("every known issue points at an item in docs/BACKLOG.md, and no backlog id is missing from the list", () => {
  const known = JSON.parse(fs.readFileSync(path.join(__dirname, "../tools/qa/known-issues.json"), "utf8")).issues, md = fs.readFileSync(path.join(__dirname, "../docs/BACKLOG.md"), "utf8");
  for (const k of known) { assert.ok(md.includes(k.id), `${k.id} must be described in docs/BACKLOG.md`); assert.ok(D.REGISTRY.some(c => c.id === k.check) || /^(play|det|tool|obs|prop|lab)\./.test(k.check) || /^gui\./.test(k.check) || /^static\./.test(k.check), `${k.id}: unknown check ${k.check}`); }
});

test("publish.js writes a report to a results branch of a remote without touching the working tree and keeps one row per mode", () => {
  const fs = require("fs"), os = require("os"), path = require("path"), cp = require("child_process");
  const run = (c, a, o = {}) => cp.execFileSync(c, a, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...o });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pubtest-")), bare = path.join(tmp, "remote.git"), repo = path.join(tmp, "repo");
  run("git", ["init", "--bare", "-q", bare]); fs.mkdirSync(repo); run("git", ["init", "-q", repo]);
  const g = (...a) => run("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: repo });
  fs.writeFileSync(path.join(repo, "a.txt"), "game"); g("add", "-A"); g("commit", "-qm", "init"); g("remote", "add", "origin", bare);
  const rd = path.join(repo, "qa-report", "quick"); fs.mkdirSync(path.join(rd, "screens"), { recursive: true });
  const PV = require("../tools/qa/lab/provenance"), prov = PV.capture("test"); fs.writeFileSync(path.join(rd, "report.json"), JSON.stringify({ mode: "quick", provenance: prov, findings: [{ sev: "high" }, { sev: "low" }] })); fs.writeFileSync(path.join(rd, "REPORT.md"), "# r1"); fs.writeFileSync(path.join(rd, "screens", "x.png"), "png");
  const pub = (...a) => run("node", [path.join(__dirname, "..", "tools", "qa", "publish.js"), ...a], { cwd: repo });
  assert.match(pub("--dir=qa-report/quick"), /pushed quick \(2 findings, 1 screenshots\)/);
  fs.writeFileSync(path.join(rd, "REPORT.md"), "# r2"); pub("--dir=qa-report/quick");
  const rd2 = path.join(repo, "qa-report", "full"); fs.mkdirSync(rd2, { recursive: true }); fs.writeFileSync(path.join(rd2, "report.json"), JSON.stringify({ mode: "full", provenance: prov, findings: [] })); pub("--dir=qa-report/full");
  const show = f => run("git", ["--git-dir", bare, "show", "qa-results:" + f]);
  assert.equal(show("runs/quick/REPORT.md"), "# r2"); assert.ok(/^\| quick \|/m.test(show("LATEST.md")) && /^\| full \|/m.test(show("LATEST.md")));
  assert.equal((show("LATEST.md").match(/^\| quick \|/gm) || []).length, 1, "one row per mode");
  assert.equal(run("git", ["--git-dir", bare, "log", "--oneline", "qa-results"]).trim().split("\n").length, 3);
  assert.throws(() => run("git", ["--git-dir", bare, "show", "qa-results:a.txt"]), "no game source on the results branch");
  assert.equal(g("status", "--porcelain").replace(/.*qa-report.*\n?/g, "").trim(), "", "working tree untouched");
  assert.equal(g("branch", "--list", "qa-results-pub").trim(), "", "no leftover local branch");
  fs.writeFileSync(path.join(rd, "stray.exe"), "x"); assert.throws(() => pub("--dir=qa-report/quick"), /unexpected file/); fs.unlinkSync(path.join(rd, "stray.exe"));
  // history entry with provenance is on the branch
  assert.ok(run("git", ["--git-dir", bare, "ls-tree", "--name-only", "qa-results", "history/"]).includes("history/"), "history written");
  assert.match(show("LATEST.md"), /\| quick \| .* UTC \| [0-9a-f]{7}/, "provenance commit in the table");
  // a report about other source is stale and must not be published (exit 4), unless explicitly forced
  const stale = { ...prov, gameHash: "0000000000000000" }; fs.writeFileSync(path.join(rd, "report.json"), JSON.stringify({ mode: "quick", provenance: stale, findings: [] }));
  const r = cp.spawnSync("node", [path.join(__dirname, "..", "tools", "qa", "publish.js"), "--dir=qa-report/quick"], { cwd: repo, encoding: "utf8" }); assert.equal(r.status, 4); assert.match(r.stderr, /stale/);
  // no provenance at all counts as stale too
  fs.writeFileSync(path.join(rd, "report.json"), JSON.stringify({ mode: "quick", findings: [] })); assert.equal(cp.spawnSync("node", [path.join(__dirname, "..", "tools", "qa", "publish.js"), "--dir=qa-report/quick"], { cwd: repo }).status, 4);
  // an unreachable remote is reported as a publishing failure (exit 6) and recorded
  fs.writeFileSync(path.join(rd, "report.json"), JSON.stringify({ mode: "quick", provenance: prov, findings: [] })); g("remote", "add", "nowhere", path.join(tmp, "missing.git"));
  const r6 = cp.spawnSync("node", [path.join(__dirname, "..", "tools", "qa", "publish.js"), "--dir=qa-report/quick", "--remote=nowhere"], { cwd: repo, encoding: "utf8" }); assert.equal(r6.status, 6, r6.stderr);
  assert.equal(JSON.parse(fs.readFileSync(path.join(repo, "qa-report", "publish-status.json"), "utf8")).ok, false, "failure recorded");
});

test("diagnostic law.ledger-null: fires when an empty law is judged to have worked, stays quiet when the verdict is 'no visible effect'", () => {
  const { ledgerNull } = require("../tools/qa/diag/checks-world.js");
  const stub = v => ["typeof hhNow==\"undefined\"&&(hhNow=()=>({h:[],o:[]}));{const v=__qaData.v;lgStory=()=>({v,g:[\"households gained\"],b:[]})}", { v }]; // [code, data]: the verdict is bound (and captured here, because the binding is gone once the code has run), never spliced into the code
  assert.match(ledgerNull(...stub({ k: "good", l: "Working" })) || "", /a law with no provisions was judged Working 6 in 6 worlds/); FIRED.add("law.ledger-null"); // its helper is run directly
  assert.equal(ledgerNull(...stub({ k: "flat", l: "No visible effect" })), null, "a verdict that claims nothing passes");
  assert.equal(D.REGISTRY.filter(c => c.id === "law.ledger-null").length, 1, "the check is registered once");
});

// A check that is named in this file but never reported anything on a broken game would pass this suite while able to miss every defect. Runs last (node runs a file's tests in order).
test("every diagnostic check has been seen to fire on an injected defect in this file", () => {
  const never = D.REGISTRY.map(c => c.id).filter(id => !FIRED.has(id));
  assert.deepEqual(never, [], "these checks are registered but no test here made them report anything: add an expectFires (or a direct run) for each");
});
