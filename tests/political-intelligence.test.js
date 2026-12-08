"use strict";
// Political intelligence for the automated player, and the committee guidance it exposed as an interface gap.
// These tests must be able to fail: every assertion names a count or a sentence that a regression would change.
const test = require("node:test"), assert = require("node:assert/strict");
const { load } = require("./harness.js");
const { Bot } = require("../tools/qa/play/bot");
const { STRATEGIES } = require("../tools/qa/play/strategies");
const I = require("../tools/qa/lab/intel");

const mk = (st, pt, sd, start = "office", age = 45) => new Bot({ st, pt, sd, start, se: "comp", age, nm: "QA Player" }, { label: "test" });

test("intel: a bill the committee chair would bury is ranked below one that can actually move", () => {
  const b = mk("OH", "D", 3), r = I.rank(b.call("intel.scan", I.SCAN()), {});
  assert.ok(r.length >= 8, "candidates were scored: " + r.length);
  const education = r.find(x => x.text === "Spend $40 million on education.");
  const roads = r.find(x => x.nm === "Roads and Bridges Act");
  assert.ok(education && roads, "both bills were parsed");
  assert.equal(education.chairOk, 0, "the Education chair would not schedule a hearing for this member's schools bill");
  assert.equal(education.pass, false, "and that bill is therefore not passable today");
  assert.equal(roads.chairOk, 1, "the Transportation committee chair would");
  assert.equal(roads.pass, true, "the roads bill can reach the floor and pass");
  assert.ok(roads.score > education.score, `roads ${roads.score} outranks education ${education.score}`);
});

test("intel: the ranking surface names the gate that actually failed (committee, floor, other chamber, veto)", () => {
  const b = mk("TX", "R", 5), r = I.rank(b.call("intel.scan", I.SCAN()), {});
  const c = r.find(x => x.chairOk === 0);
  assert.ok(c, "at least one candidate is blocked by its chair");
  assert.ok("cmF" in c && "y" in c && "tot" in c && "p2" in c && "veto" in c, "each candidate carries committee, floor, second-chamber and veto readings");
});

test("intel: a failed bill is remembered and its text is not filed again", () => {
  const b = mk("OH", "D", 3), brain = I.of(b);
  // file a deliberately doomed bill (a large tax increase in a Republican chamber) and let the game kill it
  b.file("Spend $10 million on education.", "Doomed Schools Act");
  assert.ok(b.call("live", "G.bills.some(x=>x.sp.id==0&&x.t=='Doomed Schools Act')"), "the bill was filed");
  brain.observe();
  const chosen = brain.file({ maxLive: 3 });
  assert.notEqual(chosen && chosen.nm, "Doomed Schools Act", "the failing text is not chosen again");
});

test("intel: meetings are only held with members whose vote is actually in play", () => {
  const b = mk("OH", "D", 3), brain = I.of(b);
  const chosen = brain.file({ maxLive: 3 });
  assert.ok(chosen, "a bill was filed");
  const bill = brain.bills()[0];
  const t = brain.targets(bill.id);
  assert.ok(t.length > 0, "there are persuadable members");
  const actionable = t.filter(x => x.act);
  assert.ok(actionable.length > 0, "at least one member can be moved this quarter");
  assert.equal(t[0].act, 1, "actionable members come first, so a slot is never spent on a member with nothing to offer");
  for (const x of actionable) assert.ok(x.v > -0.95 && x.v < 0.45, `${x.nm} (${x.v}) is close enough to be worth a slot`);
  for (const x of t) assert.ok(typeof x.oty === "string", `${x.nm} carries the stated objection when there is one`);
});

test("intel: a career with the strategist enacts laws, records deals and does not run out of campaign money", () => {
  const S = STRATEGIES.strategist, b = new Bot({ st: "OH", pt: "D", sd: 8, start: S.start, se: S.se, age: S.age, nm: "QA Player" }, { label: "t" });
  for (let i = 0; i < 40 && !b.crashed; i++) { S.quarter(b, i); b.tick(); }
  const laws = b.call("laws", "(G.me.acc||[]).length") || 0;
  const deals = b.call("deals", "G.dl.filter(d=>d.st=='kept'||d.st=='open').length") || 0;
  const cash = b.call("cash", "G.cash") || 0;
  assert.ok(laws >= 2, `laws enacted: ${laws}`);
  assert.ok(deals >= 5, `deals recorded: ${deals}`);
  assert.ok(cash >= 10, `cash kept after the last election: ${cash}`);
  assert.deepEqual(b.errors.map(e => e.actual.slice(0, 120)), [], "no exceptions during the career");
});

test("campaign money is spent when it can still matter, not all year", () => {
  const S = STRATEGIES.strategist, b = new Bot({ st: "OH", pt: "D", sd: 8, start: S.start, se: S.se, age: S.age, nm: "QA Player" }, { label: "t" });
  for (let i = 0; i < 40 && !b.crashed; i++) { S.quarter(b, i); b.tick(); }
  const ad = (b.m.actions.adBuy || 0), fund = (b.m.actions.fund || 0);
  assert.ok(ad > 0, "the campaign did advertise");
  assert.ok(ad <= 12, `advertising waits for the election year (${ad} buys in 10 years, at most two per race)`);
  assert.ok(fund >= 4, `fundraising is continuous (${fund} fundraisers)`);
});

test("a new game built without an ideology value still has a finite player and a real approval rating", () => {
  // A browser driver once passed a config without `ix`; c.ix/100 became NaN, which silently poisoned polls, approval and
  // every election (four lost races with no error). A missing opinion must fall back to the centre, never to NaN.
  const { load } = require("./harness.js");
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:3,nm:"Tester",start:"office",se:"safe",pri:["edu"],bg:"teacher"})`);
  assert.equal(Number.isFinite(g.run("G.me.ideo")), true, "ideology is a number");
  assert.equal(Number.isFinite(g.run("appr()")), true, "approval is a number");
});

test("pressing a bill buys a session of urgency, not permanent immunity", () => {
  // The first fix let a single press exempt a bill from the leader's urgency test forever, which made an abandoned bill
  // look live for years. A press now buys two quarters; after that the bill must be worked again (or have real momentum).
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:8,start:"office",se:"comp",nm:"Tester",age:45});');
  const r = g.run('({fresh:pressOK({pq:G.n.q-1}),edge:pressOK({pq:G.n.q-2}),stale:pressOK({pq:G.n.q-3}),legacy:pressOK({pressed:1}),none:pressOK({})})');
  assert.equal(r.fresh, true, "a bill pressed last quarter is live");
  assert.equal(r.edge, true, "and one pressed two quarters ago still is");
  assert.equal(r.stale, false, "three quarters on, the press no longer counts");
  assert.equal(r.legacy, true, "older saves that only carry the flag keep their behavior");
  assert.equal(r.none, false, "an unworked bill is never treated as pressed");
});

test("NPC favors are real debts: collected when needed, never inverted, and broken ones have consequences", () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:8,start:"office",se:"comp",nm:"Tester",age:45});');
  const r = g.run(`(()=>{const M=members("SH").filter(m=>!m.P),a=M[0],b=M.find(m=>m!==a),bill={t:"Test Act"},int0=a.int;
    G.fav=[{c:a.id,d:b.id,q:G.n.q}];              // a owes b
    favPaid(G.fav[0],bill,b,a);
    const paid={len:G.fav.length,fv:a.fv||0,buzz:(G.buzz||[]).filter(x=>x.k=="favor").length,count:G.favPaid};
    G.fav=[{c:a.id,d:b.id,q:G.n.q}];
    favBroken(G.fav[0],bill,b,a);
    return{paid,len:G.fav.length,wb:a.wb||0,feud:a.fd==b.id&&b.fd==a.id,broke:(G.buzz||[]).filter(x=>x.k=="broke").length,int0,int1:a.int}})()`);
  assert.equal(r.paid.len, 0, "a repaid favor leaves the ledger");
  assert.ok(r.paid.fv > 0 && r.paid.count === 1, "the repayment is counted as support given, not merely forgotten");
  assert.equal(r.len, 0, "a broken favor is removed from the ledger too");
  assert.equal(r.wb, 1, "the member's record of broken commitments grows");
  assert.equal(r.feud, true, "the creditor becomes a rival who votes against their bills");
  assert.ok(r.broke > 0, "the chamber hears about it");
  assert.ok(r.int1 < r.int0, `integrity fell from ${r.int0} to ${r.int1}`);
});

test("over a decade of ordinary business, NPCs collect favors instead of piling them up", () => {
  // Audit finding: with the ledger keyed backwards, 97 favors were recorded and none was ever repaid. A favor nobody can
  // spend is not politics, it is a counter. This checks the real loop: a debt is called in when the creditor needs a vote.
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:8,start:"office",se:"comp",nm:"Tester",age:45});');
  g.run('for(let i=0;i<48;i++)tick(1)');
  const r = g.run('({paid:G.favPaid||0,broken:G.favBroken||0,open:(G.fav||[]).length,deals:(G.buzz||[]).filter(x=>x.k=="deal").length})');
  assert.ok(r.paid >= 1, `favors called in over twelve years: ${JSON.stringify(r)}`);
  assert.ok(r.open <= 60, `the ledger stays at its cap, not unbounded: ${r.open}`);
});

test("a bill that passes one chamber gets a carrier in the other, and the player chooses who", () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:8,start:"office",se:"comp",nm:"Tester",age:45});');
  const r = g.run(`(()=>{const h=G.S[G.home],p=parse("Spend $50 million on roads.",h,false).P;
    const b=mkB("Carrier Test Act",p,{id:0,p:G.me.p},h,G.bid++);fileBill(b,"SH");b.ver.SH=p;b.pass.SH=1;afterPass(b,"SH",p);
    const it=(G.inbox||[]).find(i=>i.k=="carry"&&i.bill==b.id)||null,car=b.carry?who(b.carry):null;
    const other=it?it.alts.find(x=>x.id!=b.carry):null;
    if(it&&other)inboxAct(it.id,"c"+other.id);
    return{ch:b.ch,carry:b.carry,same:b.carry===(other?other.id:b.carry),cos:(b.cos||[]).includes(b.carry),item:!!it,alts:it?it.alts.length:0,nm:car?car.nm:"",st:b.st}})()`);
  assert.equal(r.ch, "SS", "the bill moved to the Senate");
  assert.ok(r.carry, "a member of the second chamber carries it");
  assert.equal(r.cos, true, "the carrier is recorded as a co-sponsor, so their vote is counted");
  assert.equal(r.item, true, "the player is offered the choice of carrier");
  assert.ok(r.alts >= 1 && r.nm, "the offer names real members");
  // and the card the player actually sees names the carrier and offers the executive's price
  const html = g.run('bCard(G.bills.find(x=>x.t=="Carrier Test Act"))');
  assert.match(html, /carried by/, "the bill card names the carrier under the title");
  assert.match(html, /Ask the Governor to sign/, "and offers the signature negotiation while the bill is in the other chamber");
});

test("the executive names a price for a signature, and honoring it binds the signature", () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:8,start:"office",se:"comp",nm:"Tester",age:45});');
  const r = g.run(`(()=>{G.gov={nm:"Gov. Stone",p:"R",ideo:1,int:.6};
    const h=G.S[G.home],p=parse("Raise the income tax by 1.5 points. Spend $20 million on roads.",h,false).P;
    const b=mkB("Price Test Act",p,{id:0,p:G.me.p},h,G.bid++);fileBill(b,"SH");b.ver.SH=p;b.pass.SH=1;b.ch="SS";b.st="calendar";b.ver.SS=p;
    signAsk(b.id);
    const it=(G.inbox||[]).find(i=>i.k=="sign"&&i.bill==b.id)||null;
    if(!it)return{posted:false,msg};
    const n0=(b.ver.SS||p).length;inboxAct(it.id,"a0");
    const deal=(G.dl||[]).find(d=>d.k=="sign"&&d.bill==b.id&&d.st=="open")||null;
    b.fin=b.ver[b.ch]||p;b.st="exec";execStep(b);
    return{posted:true,alts:it.alts.length,amend:(b.ver.SS||p).length!==n0||JSON.stringify(b.ver.SS)!==JSON.stringify(p),deal:!!deal,law:b.st=="law"}})()`);
  assert.equal(r.posted, true, "the executive's office answered with a concrete condition: " + (r.msg || ""));
  assert.ok(r.alts >= 1, "the price is an amendment, not a coin flip");
  assert.equal(r.deal, true, "a promise to sign is recorded with the bill");
  assert.equal(r.law, true, "the promise is kept at the desk: the bill becomes law");
});

test("a bill pressed once keeps moving after its momentum fades", () => {
  // Regression: the leader's urgency test read momentum, which decays 40% a quarter, so a bill that passed committee 32–1 was
  // later called abandoned and died on the calendar while the sponsor worked on other things. Pressing it once is now enough
  // (an unpressed bill still dies: see tests/office.test.js "an idle bill cannot reach law").
  const b = mk("OH", "D", 8);
  b.file("Spend $50 million on roads.", "Roads and Bridges Act");
  const id = b.call("id", `G.bills.find(x=>x.sp.id==0&&x.t=="Roads and Bridges Act").id`);
  for (let i = 0; i < 3; i++) b.tick();
  b.act("fund", "fund()"); b.act("fund", "fund()"); // a public campaign costs $8k
  b.act("rally", `rally(${id})`);
  assert.equal(b.call("pressed", `(()=>{const x=G.bills.find(y=>y.id==${id});return x.pq!=null&&pressOK(x)})()`), true, "the rally registered as pressing the bill");
  let passed = false;
  for (let i = 0; i < 6 && !passed; i++) {
    b.tick();
    passed = !!(b.call("chk", `(()=>{const x=[...G.bills,...G.done,...(G.arch||[])].find(y=>y.t=="Roads and Bridges Act");
      return ((x&&x.hist)||[]).some(e=>e.ev=="passage"&&e.ch=="SH")})()`));
  }
  assert.equal(passed, true, "the State House passed the bill after a single press");
});

test("the drafting desk warns about a hostile committee before the bill is filed", () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:3,start:"office",se:"comp",nm:"Tester",age:45});');
  const h = g.run('TTL="Schools Act";TXT="Spend $40 million on education.";an();rDside()');
  assert.match(h, /The committee gate/);
  assert.match(h, /would <b>not<\/b> schedule a hearing today/);
  assert.match(h, /gavel is held by the other party/);
  // and a bill the chair supports is described truthfully instead
  const h2 = g.run('TTL="Roads Act";TXT="Spend $50 million on roads.";an();rDside()');
  assert.match(h2, /would schedule a hearing today/);
  assert.doesNotMatch(h2, /would <b>not<\/b> schedule/);
});

test("the committee gate shown on the desk matches the game's own chair test", () => {
  const g = load();
  g.run('newGame({st:"TX",pt:"R",sd:5,start:"office",se:"comp",nm:"Tester",age:45});');
  const x = g.run(`(()=>{const h=G.S[G.home],r=parse("Spend $50 million on roads.",h,false);const b={id:1,p:r.P,sp:{id:0,p:G.me.p},i:bi(r.P),def:stat(h,r.P)/rev(h),ver:{SH:r.P}};
    const ch=pch();const gate=dfGate(b,ch);const C=cmte(ch,commOf(b)),chair=who(C.chair);
    return {shown:gate.ok,real:!!chairOK(chair,b,0),y:gate.y,tot:gate.tot}})()`);
  assert.equal(x.shown, x.real, "the desk's answer is the engine's answer");
  assert.ok(x.tot > 0 && Number.isInteger(x.y) && x.y <= x.tot, "the committee count is real");
});

test("congress: when the standing titles are all in force, the wider reservoir keeps filing lawful, varied business", () => {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:8,start:"office",se:"comp",nm:"QA Player",age:45})`);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{
    const h=h0();h.laws=h.laws||[];
    for(const c of BL.slice(0,STANDING))h.laws.push({title:c[0],q:G.n.q,st:"active",fed:0,items:[{st:"active",p:{t:"sp",k:"inf",d:1}}]});
    const out={filed:0,titles:{},stateLaw:[]};
    for(const m of members("SH").filter(x=>!x.P).slice(0,40)){const b=npcBill("SH",m);if(!b)continue;
      out.filed++;out.titles[b.t]=(out.titles[b.t]||0)+1;
      if(b.p.some(p=>["immig","defense","tariff"].includes(p.t)))out.stateLaw.push(b.t)}
    return out})())`));
  assert.ok(r.filed >= 10, "a state chamber with a used-up agenda still has bills to file: " + r.filed);
  assert.equal(r.stateLaw.length, 0, "a state chamber never files immigration, defense or tariff bills: " + r.stateLaw.join(", "));
  assert.ok(Object.keys(r.titles).length >= 3, "the reservoir produces more than one or two titles: " + JSON.stringify(r.titles));
  assert.ok(Object.keys(r.titles).every(t => !/Urban|Wildfire/.test(t)), "no invented title leaks in");
});

test("congress: a Congress that has exhausted the standing titles still files only federal measures", () => {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:8,start:"office",se:"comp",nm:"QA Player",age:45})`);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{
    const s=Object.assign(Object.create(h0()),{mw:14});
    const ex=new Set(BL.slice(0,STANDING).map(c=>c[0]));
    const hard=new Set();for(const c of BL)if(c[3](s).some(p=>FEDNO.includes(p.t)))hard.add(c[0]);
    const out={titles:{},stateOnly:[],fedOnly:0,n:0};
    for(const m of members("USH").filter(x=>!x.P).slice(0,24)){const b=genBill(s,m.ideo,m,ex,hard,"F");if(!b)continue;
      out.n++;out.titles[b.t]=(out.titles[b.t]||0)+1;
      if(b.p.some(p=>FEDNO.includes(p.t)))out.stateOnly.push(b.t);
      if(b.p.some(p=>["immig","defense","tariff"].includes(p.t)))out.fedOnly++}
    return out})())`));
  assert.ok(r.n >= 12, "Congress still files after the reservoir switch: " + r.n);
  assert.equal(r.stateOnly.length, 0, "no police, prison or sentencing provision reaches a federal bill: " + r.stateOnly.join(", "));
  assert.ok(r.fedOnly > 0, "federal-only subjects are available to Congress: " + r.fedOnly);
  assert.ok(Object.keys(r.titles).length >= 3, "federal business varies: " + JSON.stringify(r.titles));
});

test("congress: a chair cannot bury the majority's own bill when the chamber would pass it", () => {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:8,start:"office",se:"comp",nm:"QA Player",age:45})`);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{
    const M=members("SH"),sp=M.find(m=>!m.P);
    M.forEach(m=>{if(!m.P){m.p="D";m.ideo=-.6;m.loy=.9}});
    const b=mkB("Broadband Access Act",[{t:"sp",k:"inf",d:2}],{id:sp.id,p:"D"},h0(),G.bid++);
    fileBill(b,"SH",false);
    const C=cmte("SH",b.cm),chair=who(C.chair);
    chair.p="R";chair.ideo=1.2;chair.loy=1;chair.rel=-20;
    G.ld.SH.maj="D";
    b.hs=1;b.age=1;
    stepCommittee(b);
    const yes=yesN(M,b,b.p);
    return {st:b.st,lref:!!b.lref,hs:b.hs,yes,tot:M.length,why:(b.hist||[]).map(h=>h.ev+":"+h.t).join(" | ")}})())`));
  assert.equal(r.hs, 2, "the chair refused twice: " + r.hs);
  assert.equal(r.lref, true, "the majority leader placed the bill on the calendar: " + r.why);
  assert.equal(r.st, "calendar", "the bill is on the calendar, not dead in committee: " + r.st);
  assert.ok(r.yes > Math.floor(r.tot / 2), `the chamber really would pass it (${r.yes} of ${r.tot})`);
  assert.match(r.why, /without committee action/, "the record explains the route: " + r.why);
});

test("congress: the leadership route is not a way around the majority — a minority bill still dies in committee", () => {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:8,start:"office",se:"comp",nm:"QA Player",age:45})`);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{
    const M=members("SH"),nb=M.find(m=>!m.P&&m.p=="R")||M.find(m=>!m.P);
    M.forEach(m=>{if(!m.P){m.p=m===nb?"R":"D";m.ideo=m===nb?1:-.6;m.loy=.9}});
    const b=mkB("Broadband Access Act",[{t:"sp",k:"inf",d:2}],{id:nb.id,p:"R"},h0(),G.bid++);
    fileBill(b,"SH",false);
    const C=cmte("SH",b.cm),chair=who(C.chair);
    chair.p="D";chair.ideo=1.2;chair.loy=1;chair.rel=-20;
    G.ld.SH.maj="D";
    b.hs=1;b.age=1;
    stepCommittee(b);
    return {st:b.st,lref:!!b.lref,hs:b.hs}})())`));
  assert.equal(r.hs, 2, "the chair refused: " + r.hs);
  assert.equal(r.lref, false, "no leadership referral for the minority party's bill");
  assert.equal(r.st, "committee", "it stays in committee: " + r.st);
});

test("congress: an NPC's bill that crosses chambers gets a floor manager there, without bothering the player", () => {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:8,start:"office",se:"comp",nm:"QA Player",age:45})`);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{
    const a=members("SH").find(m=>!m.P);
    const b=mkB("Rural Roads Act",[{t:"sp",k:"inf",d:1}],{id:a.id,p:a.p},h0(),G.bid++);
    fileBill(b,"SH",false);
    const inbox0=G.inbox.filter(i=>i.k=="carry").length;
    afterPass(b,"SH",b.p);
    return {ch:b.ch,carry:b.carry||null,real:!!(b.carry&&members(b.ch).some(m=>m.id==b.carry)),
      logged:(b.hist||[]).some(x=>x.ev=="carry"),inbox:G.inbox.filter(i=>i.k=="carry").length-inbox0}})())`));
  assert.equal(r.ch, "SS", "the bill moved to the other chamber: " + r.ch);
  assert.ok(r.carry, "a member of the second chamber took it on");
  assert.equal(r.real, true, "the carrier is a sitting member of that chamber");
  assert.equal(r.logged, true, "the arrangement is in the bill's history");
  assert.equal(r.inbox, 0, "an NPC's bill does not create a player decision");
});

test("congress: a chair who bottles a bill most of the chamber supports loses standing with its own side", () => {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:8,start:"office",se:"comp",nm:"QA Player",age:45})`);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{
    const M=members("SH"),sp=M.find(m=>!m.P);
    M.forEach(m=>{if(!m.P){m.p="D";m.ideo=-.6;m.loy=.9;m.mem=[]}});
    const b=mkB("Family Assistance Act",[{t:"sp",k:"wel",d:60},{t:"tax",k:"inc",d:.6}],{id:sp.id,p:"D"},h0(),G.bid++);
    fileBill(b,"SH",false);
    const C=cmte("SH",b.cm),chair=who(C.chair);
    chair.p="D";chair.ideo=1;chair.loy=1;chair.rel=-20;
    G.ld.SH.maj="D";G.ld.SH.lead=chair.id;      // the leader is against it too, so the calendar referral cannot fire
    b.hs=1;b.age=1;
    const rel0=M.reduce((a,m)=>a+relPeek(m),0),mem0=M.reduce((a,m)=>a+(m.mem||[]).length,0);
    stepCommittee(b);
    const rel1=M.reduce((a,m)=>a+relPeek(m),0),mem1=M.reduce((a,m)=>a+(m.mem||[]).length,0);
    const sore=M.filter(m=>!m.P&&(m.car||[]).some(x=>/held up/.test(x.t||"")));
    return {st:b.st,lref:!!b.lref,hs:b.hs,sore:sore.length,yes:yesN(M,b,b.p),tot:M.length,bot:chair.bot||0,rel0,rel1,mem0,mem1,
      buzz:(G.buzz||[]).some(x=>/holding up/.test(x.t||""))}})())`));
  assert.equal(r.hs, 2, "the chair refused twice: " + r.hs);
  assert.equal(r.lref, false, "no referral: the leader opposed it");
  assert.equal(r.st, "committee", "the bill is still bottled: " + r.st);
  assert.ok(r.yes > Math.floor(r.tot * .6), `the chamber clearly supports it (${r.yes} of ${r.tot})`);
  assert.ok(r.sore > 0, "colleagues on the chair's own side carry the obstruction in their record: " + r.sore);
  assert.equal(r.bot, 1, "the obstruction is entered on the chair's record, not the player's: " + r.bot);
  assert.equal(r.rel1, r.rel0, "an NPC-to-NPC fight must not cost the player standing with anyone: " + r.rel0 + " -> " + r.rel1);
  assert.equal(r.mem1, r.mem0, "and it writes no memory of the player: " + r.mem0 + " -> " + r.mem1);
  assert.equal(r.buzz, true, "the obstruction is reported");
});

test("congress: the second chamber's floor manager whips undecided members, starting with a favor owed", () => {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:8,start:"office",se:"comp",nm:"QA Player",age:45})`);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{
    const a=members("SH").find(m=>!m.P);
    const b=mkB("Rural Roads Act",[{t:"sp",k:"inf",d:1}],{id:a.id,p:a.p},h0(),G.bid++);
    fileBill(b,"SH",false);afterPass(b,"SH",b.p);b.st="calendar";
    const ch=b.ch,car=who(b.carry),M=members(ch).filter(m=>!m.P&&m.id!=car.id),bb=bv(b,b.ver[ch]||b.p);
    const debtor=M.filter(m=>!favDebt(m,car)).sort((x,y)=>V(x,bb)-V(y,bb))[0];
    G.fav=[{c:debtor.id,d:car.id,q:G.n.q}];
    const y0=whipN(b,ch).y,cmt0=Object.keys(b.cmt||{}).length;
    let n=0;for(let i=0;i<25&&n==0;i++)n=carryWhip(b,ch);
    const w=whipN(b,ch),committed=Object.keys(b.cmt||{}).map(Number);
    return {ch,car:car.id,n,cmt0,committed,y0,y:w.y,debtCalled:(G.fav[0]||{}).called!=null,
      debtor:debtor.id,gotDebtor:committed.includes(debtor.id),
      real:committed.every(id=>id!=car.id&&members(ch).some(m=>m.id==id)),
      logged:(b.hist||[]).some(x=>x.ev=="whip"),inbox:G.inbox.filter(i=>i.k=="carry").length,
      offChamber:carryWhip({...b,st:"committee"},ch)}})())`));
  assert.equal(r.ch, "SS", "the bill is waiting in the second chamber: " + r.ch);
  assert.equal(r.cmt0, 0, "it started with no commitments there");
  assert.ok(r.n > 0, "the manager won at least one commitment");
  assert.equal(r.gotDebtor, true, "the colleague who owed the manager a favor was the one worked first: " + JSON.stringify(r.committed));
  assert.equal(r.debtCalled, true, "the debt is marked as collected, to be settled by the roll call");
  assert.equal(r.real, true, "no commitment came from the carrier or from outside the chamber");
  assert.ok(r.y > r.y0, `the whip round moved the count (${r.y0} -> ${r.y})`);
  assert.equal(r.logged, true, "the bill's history records the whip round");
  assert.equal(r.offChamber, 0, "a bill not yet on the calendar has no floor to whip");
});

test("congress: a chair's obstruction record counts when the caucus next picks its leader", () => {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:8,start:"office",se:"comp",nm:"QA Player",age:45})`);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{
    const M=members("SH"),p=G.ld.SH.maj,cau=M.filter(m=>m.p==p&&!m.P),sc=leadSc(M,p),a=cau[0];
    const before=sc(a),clean={...a,bot:0},dirty={...a,bot:3};
    const L0=G.ld.SH.lead,lm=who(L0);lm.bot=20;
    organize("SH");
    return {delta:+(before-sc({...a,bot:3})).toFixed(2),cleanSc:+sc(clean).toFixed(2),dirtySc:+sc(dirty).toFixed(2),
      L0,lead:G.ld.SH.lead,me:G.off>=0}})())`));
  assert.equal(r.delta, 6, "three bottled bills cost six points of standing: " + r.delta);
  assert.equal(r.dirtySc, r.cleanSc - 6, "the score falls by exactly the record");
  assert.notEqual(r.L0, 0, "the leader under test is an NPC, so the comparison is about the record");
  assert.notEqual(r.lead, r.L0, "a leader with twenty bottled bills is replaced by the caucus");
});

test("intel: the campaign price list is a real, finite price (it was NaN, so the money reserve never applied)", () => {
  const b = mk("OH", "D", 3), c = b.call("intel.costs", I.COSTS()), real = b.call("price", "adAmt({k:'seat',st:G.home},0)");
  assert.ok(Number.isFinite(real) && real > 0, "the game's own price is a positive number");
  assert.equal(c.ad, real, "an advertisement for the seat is quoted at what adBuy charges at tier 0");
  assert.equal(c.field, real, "a field operation at tier 0 is quoted at the same price (fieldBuy uses adAmt)");
});
