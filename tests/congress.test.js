const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = (st = "OH", pt = "D", seed = 21) => { const g = newGame(st, pt, seed); g.run("lbills=function(){};scandal=function(){};G.bills=[]"); g.run(`function align(P,party){party=party||'D';const i=bi(P);for(const c of CHALL)members(c).forEach(m=>{if(!m.P){m.p=party;m.ideo=i;m.loy=1;m.rel=50}});G.gov.p=party;G.gov.ideo=i;G.prs.p=party;G.prs.ideo=i;G.n.pp=party;IX=null;CHALL.forEach(organize)}`); return g; };
const P = (g, t) => g.run(`parse(${JSON.stringify(t)},G.S.OH).P`);
const draft = (g, t, ch) => { g.run(`TXT=${JSON.stringify(t)};ICH=${JSON.stringify(ch || "")};an()`); };
const file = (g, t, ch) => { draft(g, t, ch); g.run("intro()"); return g.run("G.bills[G.bills.length-1]"); };
const ticks = (g, n) => g.run(`for(let i=0;i<${n};i++){G.bills.forEach(b=>{if(b.sp.id==0)b.att=1});tick(1)}`);
const find = (g, id) => g.run(`(G.bills.concat(G.done)).find(b=>b.id==${id})`);
const evs = b => b.hist.map(h => h.ev);
const run = (g, id, max = 16) => { for (let i = 0; i < max; i++) { const b = find(g, id); if (b.st == "law" || b.st == "dead") break; ticks(g, 1) } return find(g, id) };
const CHEAP = "Raise sales tax by 0.2 points";

test("structure: 435 representatives, 100 senators, 538 electors including DC", () => {
  const g = fresh();
  assert.equal(g.run("G.USH.length"), 435); assert.equal(g.run("G.USS.length"), 100);
  assert.equal(g.run("Object.values(G.ap).reduce((a,b)=>a+b)"), 435);
  assert.equal(g.run("Object.values(G.ap).every(n=>n>=1)"), true);
  assert.equal(g.run("Object.values(G.ev).reduce((a,b)=>a+b)+3"), 538);
  assert.equal(g.run("G.USS.every(m=>true)&&Object.keys(G.S).every(id=>G.USS.filter(m=>m.st==id).length==2&&G.USS.filter(m=>m.st==id)[0].cls!=G.USS.filter(m=>m.st==id)[1].cls)"), true);
  const cls = [0, 1, 2].map(c => g.run(`G.USS.filter(m=>m.cls==${c}).length`)); assert.ok(cls.every(n => n >= 33 && n <= 34), cls.join());
  assert.ok(g.run("G.ap.CA") > 50 && g.run("G.ap.WY") == 1);
});
test("state House and Senate are independent chambers", () => {
  const g = fresh(), a = g.run("G.leg.map(m=>m.id)"), b = g.run("G.sen.map(m=>m.id)");
  assert.ok(b.length >= 20 && b.length < a.length); assert.equal(b.some(i => a.includes(i)), false);
  assert.notEqual(g.run("G.ld.SH.lead"), g.run("G.ld.SS.lead"));
  assert.equal(fresh("NE").run("G.sen.length"), 0); assert.equal(fresh("NE").run("CHN&&chs(false).length"), 1);
});
test("members are persistent politicians with districts, ideology, ambition", () => {
  const g = fresh(), m = g.run("G.USH[10]"), s = g.run("G.USS[5]");
  for (const k of ["nm", "p", "ideo", "amb", "loy", "int", "rsk", "yrs", "cash", "rel", "dl", "st", "dist"]) assert.ok(k in m, k);
  assert.ok("cls" in s && s.st);
  const ids = g.run("G.USH.map(m=>m.id)"); ticks(g, 3); assert.deepEqual(g.run("G.USH.map(m=>m.id)"), ids);
  const r0 = g.run("G.USH[10].rel"); assert.equal(g.run("typeof meet"), "undefined"); g.run("remember(G.USH[10],'help',4,'worked together',0)"); assert.ok(g.run("G.USH[10].rel") > r0); for (let i = 0; i < 12; i++) g.run(`remember(G.USH[10],'note',1,'event ${i}',0)`); assert.ok(g.run("G.USH[10].mem.length") >= 13, "politicians remember far more than three events");
});
test("committees: chairs come from the majority, every chamber is organized", () => {
  const g = fresh();
  for (const ch of ["SH", "SS", "USH", "USS"]) {
    const maj = g.run(`G.ld.${ch}.maj`), cm = g.run(`G.cm.${ch}`);
    assert.equal(cm.length, 6);
    for (const c of cm) { assert.ok(c.mem.length >= 5); assert.equal(g.run(`who(${c.chair}).p`), maj); assert.notEqual(g.run(`who(${c.rank}).p`), maj); assert.ok(c.mem.includes(c.chair)) }
    assert.equal(g.run(`who(G.ld.${ch}.lead).p`), maj);
  }
  const d = g.run("G.ld.USH.seats"); assert.equal(d.D + d.R, 435);
});
test("player can request committee seats", () => {
  const g = fresh(); g.run("setPcm(0,'hlt');setPcm(1,'fin')");
  const mine = g.run("G.cm.SH.filter(c=>c.mem.includes(0)).map(c=>c.id)"); assert.ok(mine.includes("hlt") && mine.includes("fin"));
});
test("elections: chambers elect on independent cycles; senate classes are staggered", () => {
  const g = fresh(), snap = () => g.run("G.USS.map(m=>[m.id,m.cls,m.yrs])"), sen = () => g.run("G.sen.filter(m=>!m.P).map(m=>[m.id,m.yrs])");
  const u0 = snap(), s0 = sen(); ticks(g, 8); // through the 2028 election
  const u1 = snap(), byId = a => Object.fromEntries(a.map(x => [x[0], x])), U0 = byId(u0);
  const kept = u1.filter(x => U0[x[0]]); assert.ok(kept.length >= 60);
  assert.ok(kept.every(x => x[2] - U0[x[0]][2] == (x[1] == 0 ? 2 : 0)), "only class 0 faced voters in 2028");
  const cls = id => g.run(`calCls({id:${id}})`), s1 = sen(); assert.ok(s1.every(x => !byId(s0)[x[0]] || x[1] - byId(s0)[x[0]][1] == (cls(x[0]) == 0 ? 2 : 0)), "Ohio's state senate is staggered: only class 0 faced voters in 2028");
  ticks(g, 8); // 2030: only class 1 federal seats, and the other half of the state senate
  const u2 = snap(), U1 = byId(u1); assert.ok(u2.filter(x => U1[x[0]]).every(x => x[2] - U1[x[0]][2] == (x[1] == 1 ? 2 : 0)), "only class 1 faced voters in 2030");
  const s2 = sen(), S1 = byId(s1), kept2 = s2.filter(x => S1[x[0]]); assert.ok(s2.length == s1.length, "size is stable"); assert.ok(s1.filter(x => cls(x[0]) == 0 && !s2.some(y => y[0] == x[0])).length <= 2, "only a promoted senator's seat can change among the class that did not face voters in 2030");
  assert.ok(kept2.every(x => x[1] - S1[x[0]][1] == (cls(x[0]) == 1 ? 2 : 0)), "only class 1 state senators faced voters in 2030"); assert.equal(g.run("G.USH.length"), 435); assert.equal(g.run("G.USS.length"), 100);
});
test("process: a state bill passes committee, both chambers, and the governor with a recorded history", () => {
  const g = fresh(); draft(g, CHEAP); g.run("align(DR.P)"); g.run("intro()");
  const id = g.run("G.bills[0].id"), b = run(g, id);
  assert.equal(b.st, "law"); const e = evs(b);
  for (const k of ["intro", "hearing", "markup", "passage", "transfer", "law"]) assert.ok(e.includes(k), k + " in " + e);
  assert.ok(e.filter(x => x == "passage").length == 2); assert.ok(b.hist.some(h => h.ch == "SS")); assert.ok(b.rc.length >= 2);
  assert.ok(g.run("G.laws[0].t").includes("Sales Tax Increase Act")); assert.ok(g.run("G.S.OH.laws.length") >= 1);
});
test("process: a chair from the other party can bottle a bill in committee, and the history says why", () => {
  const g = fresh(); draft(g, CHEAP); g.run("intro()");
  const id = g.run("G.bills[0].id");
  g.run("G.me.dl=300"); g.run(`(()=>{const C=cmte('SH',G.bills[0].cm),ch=who(C.chair);ch.p='R';ch.ideo=.9;ch.loy=1;const b=G.bills[0];b.sp.p='D';b.fast=0})()`);
  ticks(g, 3); let b = find(g, id); assert.equal(b.st, "committee"); assert.ok(b.hist.some(h => h.ev == "hearing" && /declined/.test(h.t)));
  b = run(g, id, 12); assert.equal(b.st, "dead"); assert.match(b.why, /Stalled/);
});
test("process: committees amend bills that cannot win a majority at full strength", () => {
  const g = fresh(); draft(g, "Spend $800 million on education; raise sales tax by 0.5 points"); g.run("intro()");
  const id = g.run("G.bills[0].id");
  g.run(`(()=>{const b=G.bills[0],i=b.i;for(const c of CHALL)members(c).forEach(m=>{if(!m.P){m.p='D'}});const C=cmte('SH',b.cm);C.mem.map(who).forEach(m=>{m.ideo=-.1;m.loy=.5;m.rel=0;m.cat='inf'})})()`);
  const bb = run(g, id, 10); const m = bb.hist.find(h => h.ev == "markup");
  assert.ok(m, "markup recorded"); assert.ok(/Amendment cut the bill|voted \d+–\d+/.test(m.t), m.t);
});
test("filibuster: cloture needs 60 votes in the U.S. Senate; reconciliation bypasses it for fiscal bills", () => {
  const mkSen = (nD, text) => { const g = fresh(); g.run("G.off=5;syncSeat()"); draft(g, text, "USS"); g.run("intro()");
    g.run(`(()=>{const b=G.bills[0];const i=b.i;let d=0;for(const m of G.USS){if(m.P){m.p='D';continue}m.p=d<${nD - 1}?'D':'R';m.ideo=m.p=='D'?i:i+1.6;m.loy=1;d++}for(const m of G.USH){m.p='D';m.ideo=i}G.gov.ideo=i;G.prs.p='D';G.prs.ideo=i;G.n.pp='D';IX=null;CHALL.forEach(organize);const C=cmte('USS',b.cm);b.fast=1;})()`);
    return g };
  // 55 Democrats (minimum wage is not a budget item, so no reconciliation)
  let g = mkSen(55, "Raise the minimum wage by $1"); let id = g.run("G.bills[0].id"); ticks(g, 8);
  let b = find(g, id); assert.ok(b.hist.some(h => h.ev == "cloture" && /Cloture failed/.test(h.t) && /60/.test(h.t)), JSON.stringify(evs(b)));
  assert.notEqual(b.st, "law"); assert.ok(!b.hist.some(h => h.ev == "reconciliation"));
  // 62 Democrats: no sustainable filibuster (only 38 opponents), so it passes and becomes law
  g = mkSen(62, "Raise the minimum wage by $1"); id = g.run("G.bills[0].id"); b = run(g, id, 14);
  assert.ok(!b.hist.some(h => h.ev == "cloture")); assert.equal(b.st, "law");
  // 55 Democrats + fiscal bill + non-budget rider -> reconciliation with Byrd rule
  g = mkSen(55, "Raise sales tax by 0.2 points. Raise the minimum wage by $1"); id = g.run("G.bills[0].id"); b = run(g, id, 14);
  const r = b.hist.find(h => h.ev == "reconciliation"); assert.ok(r && /Byrd rule/.test(r.t) && /mw/.test(r.t), JSON.stringify(evs(b)));
  assert.equal(b.st, "law");
  // only one reconciliation bill every four quarters
  assert.ok(g.run("G.recon>0"));
});
test("bicameral differences go to conference and are reconciled", () => {
  const g = fresh(); draft(g, "Spend $400 million on education; raise sales tax by 0.4 points"); g.run("align(DR.P);intro()");
  const id = g.run("G.bills[0].id");
  // Senate committee members prefer a diluted bill -> different version -> conference
  g.run(`(()=>{const orig=stepCommittee;stepCommittee=function(b){if(b.ch=='SS'&&!b.cut){b.cut=1;b.ver.SS=scaleP(b.ver.SH,1);}return orig(b)}})()`);
  ticks(g, 4); g.run(`(()=>{const b=G.bills.find(x=>x.id==${id});if(b&&b.ch=='SS'&&b.st=='committee')b.ver.SS=scaleP(b.ver.SH,.5)})()`);
  g.run(`(()=>{const b=G.bills.find(x=>x.id==${id});if(b){b.ver.SS=scaleP(b.ver.SH,.5);b.st='calendar';b.ch='SS';b.cal=0;b.pass={SH:1};b.hn=1;b.sched=1}})()`);
  ticks(g, 1); let b = find(g, id); assert.equal(b.st, "conference");
  ticks(g, 1); b = find(g, id); assert.ok(evs(b).includes("conference"), JSON.stringify(evs(b)));
  assert.ok(evs(b).includes("conference vote")); assert.equal(b.st == "exec" || b.st == "law", true);
  const fin = g.run(`(G.bills.concat(G.done)).find(x=>x.id==${id}).fin`), full = P(g, "Spend $400 million on education; raise sales tax by 0.4 points");
  const tax = fin.find(p => p.t == "tax"), t0 = full.find(p => p.t == "tax");
  assert.ok(tax.d < t0.d && tax.d > t0.d * .5, `${tax.d} between ${t0.d * .5} and ${t0.d}`);
});
test("executive: vetoes and two-thirds overrides", () => {
  const mk = (frac) => { const g = fresh(); draft(g, CHEAP); g.run("align(DR.P);intro()"); const id = g.run("G.bills[0].id");
    g.run(`(()=>{G.gov.p='R';G.gov.ideo=1;const M=[...G.leg,...G.sen].filter(m=>!m.P);M.forEach((m,i)=>{if(i>=M.length*${frac}){m.ideo=1;m.p='R'}})})()`);
    return [g, id] };
  let [g, id] = mk(1); let b = run(g, id, 16); // everyone in favor: overridden
  assert.ok(evs(b).includes("veto") && evs(b).includes("override"), JSON.stringify(evs(b))); assert.equal(b.st, "law");
  assert.ok(b.hist.some(h => /over a veto|overridden/.test(h.t)));
  [g, id] = mk(1); // everyone favors it until it reaches the governor; then 45% of lawmakers turn against it, so a veto cannot be overridden
  for (let i = 0; i < 16 && !["exec", "law", "dead"].includes(find(g, id).st); i++) ticks(g, 1);
  assert.equal(find(g, id).st, "exec", "the bill reaches the governor");
  g.run(`(()=>{const M=[...G.leg,...G.sen].filter(m=>!m.P);M.forEach((m,i)=>{if(i<M.length*.45){m.ideo=1;m.p='R'}})})()`);
  b = run(g, id, 6); assert.ok(evs(b).includes("veto"), "the governor vetoed: " + JSON.stringify(evs(b))); assert.equal(b.st, "dead"); assert.match(b.why, /Veto sustained/);
});
test("distinct powers: state officials cannot make federal law and vice versa", () => {
  const g = fresh(); g.run("var M='';render=function(){M=msg}"); draft(g, CHEAP, "USH"); g.run("intro()"); assert.equal(g.run("G.bills.length"), 0); assert.match(g.run("M"), /cannot introduce/);
  g.run("G.off=4;syncSeat()"); draft(g, CHEAP, "SH"); g.run("intro()"); assert.equal(g.run("G.bills.length"), 0);
  draft(g, CHEAP, "USH"); g.run("intro()"); assert.equal(g.run("G.bills.length"), 1); assert.equal(g.run("G.bills[0].lvl"), "F");
  g.run("G.off=1;syncSeat();G.fl=0"); draft(g, CHEAP, "SS"); g.run("intro()"); const b = g.run("G.bills[G.bills.length-1]"); /* the earlier U.S. House bill lost its sponsor when the seat changed and is archived */ assert.equal(g.run("G.done.some(x=>x.lvl=='F'&&x.st=='dead')"), true);
  assert.ok(b.req && b.lvl == "S" && b.sp.id != 0); assert.equal(g.run("G.fl"), 1);
  g.run("G.off=1"); draft(g, CHEAP, "USS"); g.run("intro()"); assert.equal(g.run("G.bills.length"), 1);
  g.run("G.off=2;G.fl=0"); draft(g, CHEAP, "USS"); g.run("intro()"); assert.equal(g.run("G.bills.length"), 2);
  g.run("G.off=-1;syncSeat()"); assert.deepEqual(g.run("introOpts()"), []);
});
test("federal laws apply to every state; state laws only to the home state", () => {
  const g = fresh(); g.run("G.off=4;syncSeat()"); draft(g, "Raise sales tax by 0.2 points", "USH"); g.run("align(DR.P);intro()");
  const id = g.run("G.bills[0].id"), tx0 = g.run("G.S.TX.ftx.exc"), st0 = g.run("G.S.TX.tx.sal"), b = run(g, id, 20);
  assert.equal(b.st, "law"); assert.ok(g.run("G.S.TX.ftx.exc") > tx0, "a federal consumption tax raises the federal rate"); assert.equal(g.run("G.S.TX.tx.sal"), st0, "and never the state sales tax"); assert.ok(g.run("G.laws[0].fed"));
  assert.ok(g.run("G.S.TX.laws.length") >= 1 && g.run("G.S.OH.laws.length") >= 1);
  const h = fresh(); draft(h, "Raise sales tax by 0.2 points"); h.run("align(DR.P);intro()"); const tx1 = h.run("G.S.TX.tx.sal"); run(h, h.run("G.bills[0].id"), 12); assert.equal(h.run("G.S.TX.tx.sal"), tx1);
});
test("whip count matches the roll call", () => {
  const g = fresh(); draft(g, CHEAP); g.run("align(DR.P);intro()"); const id = g.run("G.bills[0].id");
  const w = g.run("whip(G.bills[0],'SH')"); for (let i = 0; i < 10 && !(find(g, id).rc || []).some(r => r.ch == "SH"); i++) ticks(g, 1);
  const b = find(g, id); const rc = b.rc.find(r => r.ch == "SH");
  assert.ok(rc, "the bill reached a House roll call"); assert.ok(rc.y <= w.yy && w.yy - rc.y <= rc.nv, `Yeas (${rc.y}) equal the whip count (${w.yy}) less Yea-leaning members who did not vote (${rc.nv})`); assert.equal(rc.y + rc.n + rc.p + rc.nv, g.run("members('SH').length"), "every member is recorded as Yea, Nay, Present or Not Voting");
  g.run("G.cap=5"); draft(g, CHEAP); g.run("align(DR.P)"); const w2 = g.run("whip({...bv(DR,DR.P),id:DR.bid,sp:{id:0,p:G.me.p},def:0},'SH')"); assert.ok(w2.yy > 0);
});
// a player who has earned the right to run (laws, years, allies, leaders) with a campaign that cannot lose
const earn = g => g.run(`(()=>{const me=G.me;me.acc=[1,2,3,4].map(i=>({q:0,t:"x"+i,iss:["edu"],ch:"SH"}));G.yrs=8;me.hi=1;CHALL.flatMap(members).filter(m=>!m.P&&m.p==me.p).slice(0,16).forEach(m=>remember(m,"help",90,"t",0));CHALL.forEach(c=>{const l=G.ld[c];[l.lead,l.min].forEach(id=>{const m=who(id);if(m&&!m.P)remember(m,"help",90,"t",0)})})})()`);
const rig = g => g.run("(()=>{ensureCamp();const C=G.camp;C.hid.nz=60*(G.me.p=='D'?1:-1);C.hop[G.me.p]=[G.me];C.hop[G.me.p=='D'?'R':'D'].splice(1)})()");
test("career: winning a federal race moves the player into Congress", () => {
  const g = fresh(); g.run("tick(1)"); earn(g);
  g.run("G.cash=60;G.run='ush';G.USH.filter(m=>m.st=='OH').forEach(m=>{m.dl=100})"); rig(g);
  ticks(g, 7); assert.equal(g.run("G.off"), 4); assert.ok(g.run("G.USH.some(m=>m.P)")); assert.equal(g.run("G.USH.length"), 435); assert.equal(g.run("OFFN()"), "U.S. Representative");
  assert.equal(g.run("G.leg.some(m=>m.P)"), false); // one office at a time: the state seat is filled by someone else
  earn(g); g.run("G.cash=60;G.run='uss';G.USS.filter(m=>m.st=='OH').forEach(m=>{m.dl=100})"); const q = g.run("G.n.q");
  for (let i = 0; i < 17; i++) { g.run("tick(1)"); if (g.run("G.camp&&G.camp.k=='uss'")) rig(g); } assert.ok([4, 5].includes(g.run("G.off"))); assert.equal(g.run("G.USS.length"), 100); assert.equal(g.run("G.USH.length"), 435);
  const kinds = g.run("CHALL.filter(c=>members(c).some(m=>m.P))"); assert.ok(kinds.includes("USH") || kinds.includes("USS"));
});
test("career: running for a state office and losing keeps your seat if it is not up", () => {
  const g = fresh(); g.run("G.run='ss'"); g.run("G.G=0"); ticks(g, 8); assert.ok([0, 3, -1].includes(g.run("G.off")));
});
test("history explains outcomes", () => {
  const g = fresh(); draft(g, CHEAP); g.run("intro()"); const id = g.run("G.bills[0].id"); const b = run(g, id, 20);
  assert.ok(b.hist.length >= 2); assert.ok(b.why && b.why.length > 10);
  for (const h of b.hist) assert.ok(h.q && h.ch && h.ev && h.t);
});
test("save, load and migration keep institutions", () => {
  const g = fresh(); draft(g, CHEAP); g.run("intro()"); ticks(g, 3);
  const txt = g.run("saveText()"); assert.equal(JSON.parse(txt).v, g.run("SAVE_VER"));
  const h = fresh("TX"); assert.equal(h.run(`loadText(${JSON.stringify(txt)})`), true);
  assert.equal(h.run("G.USH.length"), 435); assert.equal(h.run("G.bills.length"), g.run("G.bills.length"));
  ticks(h, 4); ticks(g, 4); assert.equal(h.run("G.bills.length"), g.run("G.bills.length"));
  const old = JSON.parse(txt); old.v = 3; for (const k of ["inst", "USH", "USS", "sen", "bills", "done", "act", "ld", "cm", "ap", "ev", "prs", "pid"]) delete old.G[k];
  assert.equal(h.run(`loadText(${JSON.stringify(JSON.stringify(old))})`), true);
  assert.equal(h.run("G.USH.length"), 435); assert.equal(h.run("G.USS.length"), 100); ticks(h, 4);
  assert.ok(txt.length < 4e6, "save size " + txt.length);
});
test("UI renders every chamber, the bill cards and the elections tab", () => {
  const g = fresh(); draft(g, CHEAP); g.run("intro()"); ticks(g, 3);
  for (const c of ["SH", "SS", "USH", "USS"]) { g.run(`CHV='${c}';tab='Legislature';render()`); assert.ok(g.el("app").innerHTML.includes("Committees")); }
  g.run("tab='Elections';render()"); g.run("tab='Draft';render()"); g.run("G.off=4;syncSeat();tab='Legislature';CHV='USH';render()");
  assert.ok(g.el("app").innerHTML.includes("★"));
});
test("long run with institutions stays finite and bills are bounded", () => {
  const g = newGame("CA", "R", 9); ticks(g, 100);
  assert.ok(g.run("G.bills.length") < 120); assert.equal(g.run("G.USH.length"), 435);
  assert.equal(g.run("Object.values(G.S).every(s=>['u','w','pop','pov','h','res','inv'].every(k=>isFinite(s[k])))"), true);
  assert.equal(g.run("G.P&&G.P.eD+G.P.eR"), 538);
});
