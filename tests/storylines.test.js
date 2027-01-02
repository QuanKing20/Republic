// Multi-year storylines: hazards that fit the state, the insurer-of-last-resort story, and the closed-file story. Choices must lead to different endings.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const gov = (st, pt, sd) => { const g = load(); g.run(`newGame({st:"${st}",pt:"${pt}",sd:${sd},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0;scandal=function(){};render=function(){}`);
  g.run(`setExec('gov',G.me,"defeated");G.off=1;syncSeat();tick(1);xNomAll('S');G.cap=4`); return g; };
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
// The governor must hold the legislature for the department head to be confirmed (Ohio's real 2024 chambers are Republican), so this fixture is a Republican governor.
test("closing an investigation as governor opens the closed-file story; as anyone else it does not", () => {
  const g = gov("OH", "R", 862); g.run("const a=agOf('S','jus'),h=headOf(a);post('exec',{key:'enT',sub:'enf',ag:'jus',mid:h.id,ev:.5,off:OFFS[0],t:'x',body:'x',opts:[{id:'drop',l:'x'}],dl:2,l:'S'})");
  const it = json(g, "G.inbox.find(i=>i.sub=='enf')"); g.run(`inboxAct(${it.id},'drop')`); assert.ok(g.run("sxOpen().some(s=>s.k=='bur')"));
});
test("storylines survive a save and load", () => {
  const g = gov("FL", "R", 870); g.run("G.S.FL.risk=0;for(let i=0;i<40&&!sxOpen().some(s=>s.k=='ins');i++){G.ex.dis.length=0;exDisaster('FL','Hurricane',3.1)}"); decide(g, "ins", "freeze");
  const txt = g.run("saveText()"); const h = load(); assert.ok(h.run(`loadText(${JSON.stringify(txt)})`)); quarters(h, 5); assert.equal(h.run("sxOpen().find(s=>s.k=='ins').stg"), 1);
});

// ---- legislators and presidents
const leg = (seed, st = "OH", pt = "D") => { const g = load(); g.run(`newGame({st:"${st}",pt:"${pt}",se:"safe",sd:${seed},nm:"QA",start:"office",age:45});G.intro=0;MN.on=0;scandal=function(){};render=function(){}`); g.run("G.yrs=2;G.cap=4"); return g; };
const asked = (g, k) => g.run(`G.inbox.some(i=>i.st=='open'&&i.sid!=null&&sxOpen().some(s=>s.id==i.sid&&s.k=='${k}'))`);
const until = (g, k, n = 16) => { for (let i = 0; i < n && !asked(g, k); i++) g.run("G.cap=4;tick(1)"); assert.ok(asked(g, k), `a decision of ${k} is waiting`); };
const startSig = (g, tk = true) => { for (let q = 0; q < 200 && !g.run("sxOpen().some(s=>s.k=='sig')"); q++) { g.run("G.n.q++;slTick()"); } const ok = g.run("sxOpen().some(s=>s.k=='sig')"); if (ok && tk) g.run("G.cap=4;tick(1)"); return ok; };
const finishSig = (g, k, work, extra) => { decide(g, "sig", "k_" + k); until(g, "sig"); for (const o of work) decide(g, "sig", o); if (extra) g.run(extra); for (let i = 0; i < 12 && g.run("sxOpen().some(s=>s.k=='sig')"); i++) g.run("G.cap=4;tick(1)"); };
test("signature issue: offered to a legislator after a year, never to a governor, with no random draws", () => {
  const g = leg(900), r0 = g.run("R"), s0 = g.run("G.sx.r"); assert.ok(startSig(g, false), "offered to a legislator"); assert.equal(g.run("R"), r0); assert.equal(g.run("G.sx.r"), s0);
  const gv = gov("OH", "D", 901); for (let q = 0; q < 200; q++) gv.run("G.n.q++;slTick()"); assert.ok(!gv.run("sxOpen().some(s=>s.k=='sig')"), "governors do not get it");
  const fresh = leg(902); fresh.run("G.yrs=.25"); for (let q = 0; q < 200; q++) fresh.run("G.n.q++;slTick()"); assert.ok(!fresh.run("sxOpen().some(s=>s.k=='sig')"), "not in the first year");
});
test("signature issue: a law of yours makes you known for it; nothing at all hands opponents your record", () => {
  const a = leg(903); assert.ok(startSig(a)); const k = json(a, "sxOpen().find(s=>s.k=='sig').d.ks[0]"); const nid0 = a.run("G.me.nid||0");
  finishSig(a, k, ["hear", "coal"], `G.done.push({id:9999,t:'t',sp:{id:0,p:G.me.p},st:'law',p:[{t:SIGK['${k}'].law[0]}]})`); assert.equal(a.run("G.me.sig.out"), "known"); assert.ok(a.run("G.me.nid") > nid0, "name recognition rose");
  const b = leg(903); assert.ok(startSig(b)); finishSig(b, k, [], `SIGK['${k}'].g=(v=>s=>v)(SIGK['${k}'].g(G.S[G.home]))`); assert.equal(b.run("G.me.sig.out"), "failure"); /* the indicator is held still on purpose: this test is about no law and no promised action, not about how fast the state's own housing or jobs numbers drift */
  assert.ok(b.run("(G.pub||[]).some(x=>x.k=='record'&&x.w<0)"), "a negative record entry"); assert.ok(a.run("(G.pub||[]).some(x=>x.k=='record'&&x.w>0)"));
  assert.notEqual(storyOut(a, "sig")[0], storyOut(b, "sig")[0]);
});
test("signature issue: the bill option opens the drafting desk with a parsable bill", () => {
  const g = leg(904); assert.ok(startSig(g)); const k = json(g, "sxOpen().find(s=>s.k=='sig').d.ks[0]"); decide(g, "sig", "k_" + k); until(g, "sig"); decide(g, "sig", "bill");
  const txt = g.run("TXT"); assert.equal(txt, g.run(`SIGK['${k}'].txt()`)); assert.equal(g.run(`parse(${JSON.stringify(txt)},G.S[G.home],false).bad.length`), 0, txt);
});
const withProtege = (seed) => { const g = leg(seed); g.run("G.me.yrs=8");
  g.run(`(()=>{const c=members(pch()).filter(m=>!m.P&&m.p==G.me.p)[0];c.mem=[];G.me.al=G.me.al||{xp:0,pr:[]};G.me.al.pr=[c.id];window.__pid=c.id;slTick()})()`); assert.ok(g.run("sxOpen().some(s=>s.k=='pro')")); return g; };
const runPro = (g, first, second) => { until(g, "pro"); decide(g, "pro", first); until(g, "pro"); decide(g, "pro", second); for (let i = 0; i < 12 && g.run("sxOpen().some(s=>s.k=='pro')"); i++) g.run("G.cap=4;tick(1)"); };
test("protégé: taking someone on starts a story; standing behind them ends well and telling them to wait ends badly", () => {
  const a = withProtege(910), b = withProtege(910); runPro(a, "spon", "free"); runPro(b, "wait", "press");
  const ea = storyOut(a, "pro")[0], eb = storyOut(b, "pro")[0]; assert.notEqual(ea, eb);
  const cand = (g, tone) => JSON.parse(g.run(`JSON.stringify((()=>{const m=who(window.__pid),k=chType(m);return RSE[k]["${tone}"].map(t=>t.replace(/\\{n\\}/g,m.nm).replace(/\\{prop\\}/g,PROP(m)))})())`));
  assert.ok(cand(a, "warm").some(t => ea.includes(t)), "warm ending in the protégé's own kind: " + ea); assert.ok(cand(b, "cold").some(t => eb.includes(t)), "cold ending: " + eb);
  assert.ok(a.run("relOf(who(window.__pid))") > b.run("relOf(who(window.__pid))") + 10, "standing differs by more than 10");
});
test("protégé: the story ends if the mentoring ends", () => {
  const g = withProtege(911); g.run("G.me.al.pr=[];G.n.q+=1;STY.pro.step(sxOpen().find(s=>s.k=='pro'))"); assert.ok(!g.run("sxOpen().some(s=>s.k=='pro')"));
});
const pres = seed => { const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:${seed},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0;scandal=function(){};render=function(){}`);
  g.run(`setExec('pres',{nm:G.me.nm,p:'D',ideo:0,int:50,id:0,P:1},"defeated");G.off=2;tick(1);xNomAll("F");G.cap=4;elect=function(){}`); return g; };
const runVp = (seed, a, b) => { const g = pres(seed); for (let i = 0; i < 40 && !g.run("sxOpen().some(s=>s.k=='vpa')"); i++) g.run("G.cap=4;tick(1)");
  assert.ok(g.run("sxOpen().some(s=>s.k=='vpa')")); until(g, "vpa"); decide(g, "vpa", a); until(g, "vpa"); decide(g, "vpa", b);
  for (let i = 0; i < 12 && g.run("sxOpen().some(s=>s.k=='vpa')"); i++) g.run("G.cap=4;tick(1)"); return g; };
test("vice president: a real portfolio makes a partner, ceremony and a reminder make a rival, and only a president gets it", () => {
  const good = runVp(920, "port", "back"), bad = runVp(920, "cer", "rem"); assert.equal(good.run("G.me.vpa.out"), "partner"); assert.equal(bad.run("G.me.vpa.out"), "rival");
  assert.notEqual(storyOut(good, "vpa")[0], storyOut(bad, "vpa")[0]);
  const gv = gov("OH", "D", 921); for (let q = 0; q < 100; q++) gv.run("G.n.q++;slTick()"); assert.ok(!gv.run("sxOpen().some(s=>s.k=='vpa')"));
});

test("insurance market story starts without a storm in a hurricane or wildfire state, and never in Ohio", () => {
  const start = (st, pt, sd) => { const g = gov(st, pt, sd); g.run("G.me.insq=undefined"); for (let q = 0; q < 300 && !g.run("sxOpen().some(s=>s.k=='ins')"); q++) g.run("G.n.q++;insMarket()"); return g; };
  const g = start("FL", "R", 930); assert.ok(g.run("sxOpen().some(s=>s.k=='ins')"), "Florida governor"); assert.equal(g.run("sxOpen().find(s=>s.k=='ins').d.mkt"), 1);
  assert.match(g.run("sxOpen().find(s=>s.k=='ins').t"), /insurance market under hurricane risk/);
  for (const [st, pt] of [["OH", "D"], ["KS", "R"], ["AZ", "R"]]) { const x = gov(st, pt, 931); for (let q = 0; q < 300; q++) x.run("G.n.q++;insMarket()"); assert.ok(!x.run("sxOpen().some(s=>s.k=='ins')"), st + ": no documented pullback, no market story without a storm"); }
  const ny = start("NY", "D", 932); assert.match(ny.run("sxOpen().find(s=>s.k=='ins').why"), /the coast and Long Island/, "a milder, area-named version"); assert.doesNotMatch(ny.run("sxOpen().find(s=>s.k=='ins').why"), /no longer pays/);
  const r0 = g.run("R"); g.run("G.me.insq=undefined;sxOpen().forEach(s=>s.k=='ins'&&(s.open=0));for(let i=0;i<30;i++){G.n.q++;insMarket()}"); assert.equal(g.run("R"), r0, "no random draws");
});

test("the candid-interview quote follows the player's record and state instead of one fixed line", () => {
  const q = (acc, b, k, st, id) => { const g = gov(st, "D", 850); return g.run(`G.me.id=${id};G.rep.b=${b};G.rep.k=${k};intQuote(${acc})`); };
  assert.match(q(0, 0, 0, "OH", 1), /prove|law yet|Ohio/);
  assert.match(q(2, 0, 0, "OH", 1), /started|first law|One law/);
  assert.match(q(4, 0, 0, "OH", 1), /record|laws are a start|done a lot/);
  assert.match(q(1, 5, 1, "OH", 1), /record|promised|what I said/, "broken promises change the line");
  for (const acc of [3, 7, 12]) for (let id = 1; id < 60; id++) { const t = q(acc, 0, 0, "OH", id); assert.doesNotMatch(t, /\bThree laws\b/, "no fixed count in the line"); const n = /(\d+) laws/.exec(t); if (n) assert.equal(+n[1], acc, "a quoted count is the real one: " + t); }
  const seen = new Set(); for (let id = 1; id < 40; id++) seen.add(q(0, 0, 0, "OH", id)); assert.ok(seen.size >= 2, "several wordings for the same record");
  assert.ok([...Array(40).keys()].some(id => /Ohio/.test(q(0, 0, 0, "OH", id + 1)) ), "the state name can appear");
  assert.ok([...Array(40).keys()].some(id => /Texas/.test(q(0, 0, 0, "TX", id + 1))), "and it follows the state");
});
test("housing stories start in the player's home state only under real housing stress or with housing on their agenda", () => {
  const g = gov("OH", "D", 851);
  const r = JSON.parse(g.run(`(()=>{const out={};const str=st=>{const z=G.S[st];return(z.ec.hs.rt-1.05)*5+(z.h/H0-1)*4};
    for(const st in G.S){G.S[st].ec.hs.rt=1.3;G.S[st].h=H0*1.3} const home=G.home; const rank=Object.keys(G.S).sort((a,b)=>str(b)-str(a));
    G.S[home].ec.hs.rt=1.16;G.S[home].h=H0*1.15; out.low=STY.hou.scan().some(o=>o.sc===home); G.plat=["hou"]; out.agenda=STY.hou.scan().some(o=>o.sc===home); return JSON.stringify(out)})()`));
  assert.equal(r.low, false, "a mildly stressed state far down the ranking gets no housing story without an agenda");
  assert.equal(r.agenda, true, "a housing plank puts it back");
});

test("budget standoff: needs thin reserves and an opposing legislature, branches, and a state with no line-item veto cannot strike items", () => {
  const g = gov("OH", "D", 860);
  g.run("G.me.budq=undefined;G.n.q=Math.max(G.n.q,8);G.S.OH.res=0");
  g.run("members('SH').filter(m=>!m.P).forEach(m=>{m.p='R'})"); // an opposing house
  let started = false; for (let i = 0; i < 80 && !started; i++) { g.run("G.n.q++;G.me.budq=undefined;budTick()"); started = g.run("sxOpen().some(s=>s.k=='bud')"); }
  assert.ok(started, "starts with thin reserves and a house run by the other party");
  const sid = g.run("sxOpen().find(s=>s.k=='bud').id"), r0 = g.run("sxRes('OH')");
  g.run(`G.cap=4;sxOpen().find(s=>s.id==${sid}).d.way='';STY.bud.act(sxOpen().find(s=>s.id==${sid}),'cut')`);
  assert.ok(g.run("sxRes('OH')") > r0, "cuts raise reserves through the real ledger");
  const a = g.run(`JSON.stringify(STY.bud.ask(Object.assign(sxMake('bud','IN',{},{gap:100,opp:1},'x'),{})))`);
  g.run("G.home='IN'"); const h = g.run("hasIV('IN')"), h2 = g.run("hasIV('OH')"); g.run("G.home='OH'");
  assert.equal(h, false, "Indiana's governor has no line-item veto"); assert.equal(h2, true);
  const none = gov("OH", "D", 861); none.run("G.S.OH.res=1e5"); for (let i = 0; i < 40; i++) none.run("G.n.q++;G.me.budq=undefined;budTick()");
  assert.ok(!none.run("sxOpen().some(s=>s.k=='bud')"), "no standoff while reserves are healthy");
});
test("a governor's main industry story follows the state's own concentration, and the aid changes the model", () => {
  const g = gov("WY", "R", 862); assert.equal(g.run("indLQ().k"), "agr", "Wyoming's concentrated sector is energy and farming");
  const oh = gov("OH", "D", 863); assert.equal(oh.run("indLQ().k"), "mfg");
  g.run("G.me.indq=undefined;G.n.q=Math.max(G.n.q,8)"); for (let i = 0; i < 400 && !g.run("sxOpen().some(s=>s.k=='sec')"); i++) g.run("G.n.q++;G.me.indq=undefined;indTick()");
  assert.ok(g.run("sxOpen().some(s=>s.k=='sec')"), "the story starts");
  const f0 = g.run("G.S.WY.ec.ind[0].f"); g.run("(()=>{const s=sxOpen().find(s=>s.k=='sec');G.S.WY.res=1e3;STY.sec.act(s,'tax')})()");
  assert.ok(g.run("G.S.WY.ec.ind[0].f") > f0, "tax relief raises the sector's output through sxJobs");
});
test("budget standoff runs start to finish in a real career, with and without a line-item veto, and reserves under 6% of revenue are enough to start it", () => {
  for (const [st, pt, iv] of [["CA", "R", true], ["IN", "D", false]]) {
    const g = gov(st, pt, 77); assert.equal(g.run("hasIV(G.home)"), iv);
    const seen = []; let stage1 = false, ended = false;
    const keep = () => { if (g.run("G.off") !== 1) g.run(`setExec('gov',{nm:G.me.nm,p:'${pt}',ideo:0,int:50,id:0,P:1},"defeated");G.off=1`); };
    for (let q = 0; q < 60 && !ended; q++) {
      g.run("G.cap=4;if(G.en)enClose()");
      const o = g.run("(()=>{const s=sxOpen().find(x=>x.k=='bud');if(!s)return null;const it=G.inbox.find(i=>i.st=='open'&&i.sid==s.id);return it?JSON.stringify({id:s.id,stg:s.stg,due:it.due,ask:s.askId}):null})()");
      if (o) { const d = JSON.parse(o); if (d.stg === 1) stage1 = true; seen.push(d.stg); g.run(`sxDo(${d.id},'${d.stg === 0 ? "hold" : "split"}',${d.stg},${d.due},${JSON.stringify(d.ask)})`); }
      g.run("tick(1)"); keep(); if (seen.includes(1) && !g.run("sxOpen().some(s=>s.k=='bud')")) ended = true;
    }
    assert.deepEqual(seen.slice(0, 2), [0, 1], st + ": the first decision, then the deadline decision three quarters later");
    assert.ok(stage1 && ended, st + ": the standoff ends after the second decision");
  }
  const g = gov("OH", "D", 860); g.run("members('SH').filter(m=>!m.P).forEach(m=>{m.p='R'});G.me.budq=undefined;G.n.q=Math.max(G.n.q,8)");
  const R = +g.run("(budR(G.home).rev)"); g.run(`G.S.OH.res=${0.07 * R}/G.S.OH.pop`); let n = 0; for (let i = 0; i < 60; i++) { g.run("G.n.q++;G.me.budq=undefined;budTick()"); n += g.run("sxOpen().some(s=>s.k=='bud')") ? 1 : 0; g.run("sxOpen().filter(s=>s.k=='bud').forEach(s=>s.open=0)"); }
  assert.equal(n, 0, "7% of revenue in reserve is healthy enough");
  g.run(`G.S.OH.res=${0.05 * R}/G.S.OH.pop`); let m = 0; for (let i = 0; i < 60 && !m; i++) { g.run("G.n.q++;G.me.budq=undefined;budTick()"); m = g.run("sxOpen().some(s=>s.k=='bud')") ? 1 : 0; }
  assert.equal(m, 1, "5% of revenue in reserve starts it");
});
test("industry aid is priced to the state: small states can afford the options, and an empty reserve is stated plainly", () => {
  for (const [st, pt, sd] of [["WY", "R", 862], ["NV", "D", 865], ["MI", "D", 866], ["OH", "D", 863]]) {
    const g = gov(st, pt, sd); g.run("G.me.indq=undefined;G.n.q=Math.max(G.n.q,8)"); for (let i = 0; i < 600 && !g.run("sxOpen().some(s=>s.k=='sec')"); i++) g.run("G.n.q++;G.me.indq=undefined;indTick()");
    if (!g.run("sxOpen().some(s=>s.k=='sec')")) continue;
    const r = JSON.parse(g.run(`JSON.stringify((()=>{const z=G.S[G.home],s=sxOpen().find(s=>s.k=='sec'),M=secM(s.d);return{M,rev:Math.round(rev(z)*z.pop),res:Math.round(sxRes(G.home)),opts:STY.sec.ask(s).opts.map(o=>({id:o.id,lock:!!o.lock}))}})())`));
    assert.ok(r.M <= Math.round(r.rev * .02) + 1, st + ": aid is at most 2% of a year's revenue, " + r.M + " of " + r.rev);
    if (r.res >= r.M) assert.ok(!r.opts.find(o => o.id === "tax").lock, st + ": tax relief is open when the reserve covers it");
  }
  const g = gov("WY", "R", 862); g.run("G.me.indq=undefined;G.n.q=Math.max(G.n.q,8)"); for (let i = 0; i < 400 && !g.run("sxOpen().some(s=>s.k=='sec')"); i++) g.run("G.n.q++;G.me.indq=undefined;indTick()");
  g.run("G.S.WY.res=0"); assert.match(g.run("STY.sec.ask(sxOpen().find(s=>s.k=='sec')).why"), /cannot pay for either program/);
  g.run("G.S.WY.res=1e3"); assert.doesNotMatch(g.run("STY.sec.ask(sxOpen().find(s=>s.k=='sec')).why"), /cannot pay/);
});
test("a governor is shown housing and plant-closing stories only for their own state", () => {
  const g = gov("OH", "D", 864);   g.run("for(const st in G.S){G.S[st].ec.hs.rt=1.4;G.S[st].h=H0*1.4}G.S.OH.ec.hs.rt=1.7;G.S.OH.h=H0*1.7");
  const sc = JSON.parse(g.run("JSON.stringify([...STY.hou.scan(),...STY.clo.scan()].map(c=>c.sc))")); assert.ok(sc.length >= 1 && sc.every(x => x === "OH"), JSON.stringify(sc));
});

test("the main-industry story needs a sector that BLS state employment confirms (location quotient 1.2 or more), and the item-veto list has six states", () => {
  const fs = require("fs"), rows = fs.readFileSync(__dirname + "/../docs/research/data/bls-state-industry-2026-11.csv", "utf8").trim().split("\n").slice(1).map(l => l.split(",")), US = rows.find(r => r[0] === "US");
  const col = { agr: 2, mfg: 3, fin: 4, pro: 5, hos: 6 }, lq = (st, k) => { const r = rows.find(x => x[0] === st); return (+r[col[k]] / +r[1]) / (+US[col[k]] / +US[1]); };
  const ok = JSON.parse(load().run("JSON.stringify(INDOK)"));
  for (const [st, k] of Object.entries(ok)) assert.ok(lq(st, k) >= 1.2, st + " " + k + " location quotient " + lq(st, k).toFixed(2));
  assert.ok(lq("CA", "pro") < 1.2, "California's professional services are not concentrated enough in BLS data");
  const ca = gov("CA", "D", 870); assert.equal(ca.run("indLQ()"), null, "an unconfirmed state gets no industry story");
  const mi = gov("MI", "D", 871); assert.equal(mi.run("indLQ().k"), "mfg");
  const none = JSON.parse(load().run('JSON.stringify(["IN","NV","NH","NC","RI","VT","MD","OH"].map(s=>[s,hasIV(s)]))'));
  assert.deepEqual(none.filter(x => !x[1]).map(x => x[0]), ["IN", "NV", "NH", "NC", "RI", "VT"], "Maryland has an item veto over items the legislature adds since the fiscal 2024 budget");
});

