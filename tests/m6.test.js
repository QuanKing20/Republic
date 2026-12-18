const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = (seed = 21, st = "OH", pt = "D") => { const g = newGame(st, pt, seed); g.run("lbills=function(){};scandal=function(){};G.bills=[]"); return g; };
// a player who has earned the right to run for anything below the presidency
const earn = (g, hi = 2) => g.run(`(()=>{const me=G.me;me.acc=[1,2,3,4,5].map(i=>({q:0,t:"Law "+i,iss:["edu"],ch:"SH"}));G.yrs=12;me.hi=${hi};me.nid=60;CHALL.flatMap(members).filter(m=>!m.P&&m.p==me.p).slice(0,20).forEach(m=>remember(m,"help",90,"t",0));CHALL.forEach(c=>{const l=G.ld[c];[l.lead,l.min].forEach(id=>{const m=who(id);if(m&&!m.P)remember(m,"help",90,"t",0)})})})()`);
const tickN = (g, n) => { for (let i = 0; i < n; i++) g.run("tick(1)"); };
const campFor = (g, k) => { earn(g); g.run(`G.run='${k}';G.camp=null;ensureCamp()`); return g; };
const J = (g, c) => g.run(c);

test("presidential results respond to campaign money: same seed, $0 versus $1 million", () => {
  const go = cash => { const g = fresh(6); earn(g); g.run("tick(1);G.run='pres';ensureCamp()"); for (let i = 0; i < 7; i++) g.run(`G.cash=${cash};tick(1)`); return g; };
  const a = go(0), b = go(1000), ra = a.run("G.P.res"), rb = b.run("G.P.res");
  assert.equal(Object.keys(ra).length, 51);
  const diff = Object.keys(ra).filter(k => Math.abs(ra[k] - rb[k]) > 1e-9).length;
  assert.equal(diff, 51, "every state moves when the campaign has money");
  assert.ok(b.run("G.P.res.OH") > a.run("G.P.res.OH"), "money helps the player's side");
});
test("targeted spending beats the same money spread nationally, in the state it targets", () => {
  const g = campFor(fresh(8), "pres"); g.run("G.cash=5000");
  const sh = () => J(g, "shareOf(G.camp,{st:'OH',dl:G.S.OH.lean,poll:1}).sh"), s0 = sh();
  g.run("adBuy('rec',1,'OH')"); const s1 = sh(); assert.ok(s1 > s0 + .2, `targeted ad lifts Ohio (${s0} -> ${s1})`);
  const g2 = campFor(fresh(8), "pres"); g2.run("G.cash=5000"); const a0 = J(g2, "shareOf(G.camp,{st:'OH',dl:G.S.OH.lean,poll:1}).sh");
  g2.run(`adBuy('rec',1,'nat')`); const nat = J(g2, "shareOf(G.camp,{st:'OH',dl:G.S.OH.lean,poll:1}).sh") - a0;
  assert.ok(nat > 0, `a national buy also helps Ohio (${nat})`); assert.ok(s1 - s0 > nat, `but the same tier aimed at Ohio helps Ohio more (${s1 - s0} vs ${nat})`);
});
test("every campaign activity costs something and changes something", () => {
  const g = campFor(fresh(14), "ush"); g.run("G.cash=500;G.cap=5"); const st = () => J(g, "(()=>{const s=cs(G.camp,G.me);return{cash:G.cash,cap:G.cap,ad:s.ad,gnd:s.gnd,fav:s.fav,nid:s.nid,pr:s.pr.s,end:s.end,prep:s.prep,rev:G.camp.rev,abs:G.camp.abs}})()");
  let a = st(); g.run("adBuy('rec',1)"); let b = st(); assert.ok(b.cash < a.cash && b.ad > a.ad && b.nid > a.nid, "ads cost money, build exposure and recognition");
  a = b; g.run("fieldBuy(1)"); b = st(); assert.ok(b.cash < a.cash && b.gnd > a.gnd, "field work builds organization");
  a = b; g.run("appear('s')"); b = st(); assert.equal(b.cap, a.cap - 1); assert.ok(b.pr > a.pr, "an appearance costs a slot and builds local presence");
  a = b; g.run("outreach()"); b = st(); assert.equal(b.cap, a.cap - 1); assert.ok(b.rev > a.rev && b.fav > a.fav);
  a = b; g.run("prepDebate();prepDebate();prepDebate()"); b = st(); assert.equal(b.prep, 2, "debate prep is capped");
  g.run("G.cash=1"); a = st(); g.run("adBuy('rec',2)"); b = st(); assert.equal(b.cash, a.cash, "you cannot spend money you do not have"); assert.equal(b.ad, a.ad);
  g.run("G.cap=0"); a = st(); g.run("appear('u')"); assert.equal(st().pr, a.pr, "no free days on the trail");
});
test("exposure fades but recognition lasts: timing matters", () => {
  const g = campFor(fresh(15), "ush"); g.run("G.cash=900"); g.run("adBuy('rec',2)"); const s0 = J(g, "cs(G.camp,G.me)"), ad0 = s0.ad, nid0 = s0.nid;
  tickN(g, 2); const s1 = J(g, "cs(G.camp,G.me)"); assert.ok(s1.ad < ad0 * .4, "ad exposure decays quickly"); assert.ok(s1.nid > nid0 * .8, "name recognition mostly persists");
});
test("a record you delivered persuades; effort alone barely does", () => {
  const g = fresh(9); g.run("render=function(){}"); assert.equal(g.run("theme().kind"), "none"); const c0 = g.run("theme().cred");
  g.run("G.me.eff={edu:3}"); assert.equal(g.run("theme().kind"), "tried"); const c1 = g.run("theme().cred");
  g.run("G.me.acc=[{q:0,t:'Schools Act',iss:['edu'],ch:'SH'}]"); assert.equal(g.run("theme().kind"), "delivered"); const c2 = g.run("theme().cred");
  assert.ok(c0 < c1 && c1 < c2 && c2 >= 1);
  // filing a bill is effort, not an accomplishment
  const g2 = fresh(9); g2.run("TXT='Spend $200 million on schools';ICH='SH';an();intro()"); assert.equal(g2.run("(G.me.acc||[]).length"), 0); assert.ok(Object.values(g2.run("G.me.eff")).some(v => v > 0));
  g2.run("G.plat=['edu'];G.me.eff={}"); assert.equal(g2.run("promises()[0].st"), "nothing"); g2.run("G.me.eff={edu:1}"); assert.equal(g2.run("promises()[0].st"), "tried");
  g2.run("G.me.acc=[{q:1,t:'x',iss:['edu'],ch:'SH'}]"); assert.equal(g2.run("promises()[0].st"), "delivered");
});
test("a contrast ad backfires when the opponent has no real weakness", () => {
  const g = campFor(fresh(16), "ush"); g.run("G.cash=900");
  const opp = g.run("(()=>{const C=G.camp,o=C.hop[G.me.p=='D'?'R':'D'][0];o.sc=0;o.yrs=6;o.int=.9;o.cash=60;o.ideo=G.me.ideo>0?.3:-.3;C.dl=-o.ideo*40;C.ph='gen';C.nom[o.p]=o;C.nom[G.me.p]=G.me;return o.id})()");
  const f0 = g.run("cs(G.camp,G.me).fav"), o0 = g.run(`cs(G.camp,who(${opp})).fav`); g.run("adBuy('att',1)");
  assert.ok(g.run("cs(G.camp,G.me).fav") < f0, "a cheap shot costs you favorability"); assert.ok(g.run(`cs(G.camp,who(${opp})).fav`) > o0 - 1.5);
  g.run(`who(${opp}).sc=1`); const o1 = g.run(`cs(G.camp,who(${opp})).fav`); g.run("adBuy('att',1)"); assert.ok(g.run(`cs(G.camp,who(${opp})).fav`) < o1 - 1, "a real scandal makes the contrast land");
});
test("polls are uncertain and explain movement without revealing hidden terms", () => {
  const g = campFor(fresh(17), "ush"); const p = g.run("pollOf(G.camp)");
  assert.ok(p.moe >= 4 && p.moe <= 7); g.run("HQ().pol=1"); assert.ok(g.run("pollOf(G.camp).moe") < p.moe, "a pollster sharpens the polls");
  const names = g.run("shareOf(G.camp,{poll:1}).P.map(x=>x[0])"); for (const hidden of ["Late deciders", "Turnout"]) assert.ok(!names.includes(hidden), hidden + " is hidden from polls");
  const real = g.run("shareOf(G.camp,{}).P.map(x=>x[0])"); assert.ok(real.includes("Late deciders"), "but it is in the real vote");
  g.run("G.cash=900;snapTerms=snapTerms;G.camp.snap=snapTerms(G.camp);adBuy('rec',2)"); assert.ok(g.run("moved(G.camp)").some(x => /Advertising|Favorability/.test(x[0])), "poll movement is explained by named causes");
});
test("defeated and retired politicians keep their identity, history and relationships", () => {
  const g = fresh(18); const m = g.run("members('SH').find(m=>!m.P)"); g.run(`(()=>{const m=who(${m.id});remember(m,"help",8,"you saved their bill",0);m.p="R";m.dl=100;m.amb=1;m.yrs=1;m.sc=0;m.mem.length;G.leg.forEach(x=>{if(x!==m&&!x.P)x.dl=0})})()`);
  for (let i = 0; i < 8 && g.run(`!!members('SH').find(x=>x.id==${m.id})`); i++) g.run("chamberRace('SH',()=>0,'R')");
  assert.ok(g.run(`!members('SH').find(x=>x.id==${m.id})`), "the member was replaced within a few cycles");
  assert.ok(g.run(`!!G.pool[${m.id}]`)); assert.equal(g.run(`who(${m.id}).nm`), m.nm); assert.ok(g.run(`who(${m.id}).out.how`) in { defeated: 1, retired: 1 });
  assert.ok(g.run(`who(${m.id}).mem.length`) >= 1, "memories survive"); assert.ok(g.run(`who(${m.id}).car.length`) >= 1, "career history is recorded");
});
test("seat holders keep one id for life; newcomers get new ones; leaving office never erases anyone", () => {
  const g = fresh(19), ids0 = new Set(g.run("members('SH').map(m=>m.id)")), m = g.run("members('SH').find(m=>!m.P)");
  g.run(`(()=>{const m=who(${m.id}),M=members('SH'),i=M.indexOf(m);retire(m,'defeated','Lost',null);seatIn(M,i,{w:freshFor('SH',m.dl,m.p)},{dl:m.dl},'SH')})()`);
  const ids1 = g.run("members('SH').map(m=>m.id)"); assert.ok(!ids1.includes(m.id), "the old holder is gone from the chamber"); assert.equal(g.run(`who(${m.id}).nm`), m.nm, "but still resolves");
  assert.equal(new Set(ids1).size, ids1.length, "ids stay unique"); assert.equal(ids1.filter(i => !ids0.has(i)).length, 1, "the newcomer has a brand-new id");
});
test("comebacks: a defeated politician can return to the same seat with history intact", () => {
  const g = fresh(20), M = g.run("members('SH')"), m = g.run("members('SH').find(m=>!m.P)");
  g.run(`(()=>{const m=who(${m.id}),M=members('SH'),i=M.indexOf(m);m.amb=.9;retire(m,'defeated','Lost',null);M[i]=freshFor('SH',m.dl,m.p);G.n.q+=8})()`);
  assert.ok(g.run(`comebacks(who(${m.id}).p,'SH').some(c=>c.id==${m.id})`), "eligible to run again");
  g.run(`(()=>{const M=members('SH'),i=M.findIndex(x=>x.dl==${m.dl}&&!x.P),o=who(${m.id});seatIn(M,i,{w:o,back:1},{dl:o.dl},'SH')})()`);
  assert.ok(g.run(`members('SH').some(x=>x.id==${m.id})`)); assert.ok(!g.run(`!!G.pool[${m.id}]`)); assert.ok(g.run(`who(${m.id}).car.some(c=>/Comeback/.test(c.t))`));
});
test("over a long career the ladder produces named transitions and returns", () => {
  const g = newGame("OH", "D", 3); g.run("scandal=function(){}"); tickN(g, 44);
  assert.ok(g.run("former().length") > 30, "a pool of former officials builds up"); assert.ok(g.run("G.pid") > 1100, "newcomers have new identities");
  assert.ok(g.run("CHALL.some(c=>members(c).some(m=>(m.car||[]).some(e=>/Moved up|Comeback/.test(e.t))))") || g.run("former().some(m=>(m.car||[]).some(e=>/Moved up|Comeback|Became/.test(e.t)))"), "politicians move between offices");
  assert.ok(g.run("G.gov.id>0&&G.prs.id>0")); assert.equal(g.run("who(G.gov.id)===G.gov"), true);
});
test("higher office is a matter of viability, not permission: law bars, inexperience only hurts", () => {
  const g = fresh(22); g.run("render=function(){}"); assert.equal(g.run("ready('gov').ok"), false, "a newcomer is not ready for governor");
  const o = g.run("runOpts(2030)"); assert.ok(o.some(x => x[0] == "gov" && x[2] && x[2].length), "the readiness report says what is missing");
  assert.ok(["Long shot", "Underdog"].includes(g.run("viab('gov').lbl")));
  earn(g, 2); assert.ok(g.run("ready('gov').ok")); assert.ok(g.run("ready('uss').ok")); assert.equal(g.run("ready('pres').ok"), true);
  assert.ok(["Strong contender", "Competitive"].includes(g.run("viab('gov').lbl")), "a record raises viability");
  const h = fresh(22); earn(h, 0); h.run("G.me.acc=[];"); assert.equal(h.run("ready('ush').ok"), false, "no laws: not ready");
  assert.equal(h.run("ready('seat').ok"), 1, "your own seat is always yours to defend");
});
test("a contested primary is decided by campaign activity and reported round by round", () => {
  const g = campFor(fresh(23), "ush"), me = "G.me"; g.run("tick(1)");
  g.run(`(()=>{const C=G.camp,p=G.me.p,r=freshFor('USH',C.dl,p);r.nm='Dana Rival';regCand(C,r);C.hop[p]=[G.me,r];cs(C,r).nid=90;cs(C,r).end=3;cs(C,r).gnd=90;cs(C,r).fav=30})()`);
  const before = g.run("pScore(G.camp,G.me,G.me.p)"); g.run("G.cash=900;G.cap=5;adBuy('rec',2);fieldBuy(2);appear('s');askEnd(endTargets()[0]?endTargets()[0].id:0)"); assert.ok(g.run("pScore(G.camp,G.me,G.me.p)") > before, "activity moves your standing");
  g.run("G.camp.ph='prim';primResolve(G.camp)"); const C = g.run("({nom:G.camp.nom[G.me.p].nm,rounds:G.camp.prim[G.me.p].rounds.length,out:G.camp.out,ph:G.camp.ph})"); assert.equal(C.ph, "gen"); assert.equal(C.rounds, 1);
  assert.ok(g.run("G.news.some(n=>/primary/i.test(n.h))"));
});
test("losing a primary offers an independent run; a third party splits the vote by ideology", () => {
  const g = campFor(fresh(24, "PA"), "ush"); g.run("G.cash=900");
  g.run(`(()=>{const C=G.camp,p=G.me.p,r=freshFor('USH',C.dl,p);regCand(C,r);C.hop[p]=[G.me,r];cs(C,r).nid=99;cs(C,r).end=3;cs(C,r).fav=50;cs(C,G.me).nid=5;cs(C,G.me).fav=-40;C.ph='prim';primResolve(C)})()`);
  assert.equal(g.run("G.camp.out"), "primary"); const it = g.run("G.inbox.find(i=>i.k=='camp'&&i.sub=='ind')"); assert.ok(it, "a defeated candidate with money is offered an independent run");
  g.run(`campAct(G.inbox.find(i=>i.sub=='ind'),'yes')`); assert.equal(g.run("G.camp.ind===G.me"), true); assert.equal(g.run("G.camp.out"), null);
  const h = campFor(fresh(25), "gov"); h.run("G.camp.ph='gen';G.camp.nom.D=G.camp.hop.D[0];G.camp.nom.R=G.camp.hop.R[0]");
  const x0 = h.run("shareOf(G.camp,{poll:1}).V"); h.run("(()=>{const C=G.camp,i=freshFor('USS',0,'D');i.p='I';i.ideo=-.6;C.ind=regCand(C,i);cs(C,i).nid=60})()");
  const x1 = h.run("shareOf(G.camp,{poll:1}).V"); assert.ok(x1.I > .02); assert.ok(Math.abs(x1.D + x1.R + x1.I - 1) < 1e-9);
  assert.ok(x0.D - x1.D > x0.R - x1.R, "a left-leaning independent takes more from the left");
});
test("campaigning has a price in governing: missed days are attacked", () => {
  const g = campFor(fresh(26), "ush"); g.run("G.cash=0;G.cap=9;tick(1)"); g.run("G.cap=9;appear('u');appear('s');appear('r')"); assert.ok(g.run("G.camp.abs") >= 3); g.run("G.camp.ph='gen';G.camp.atk=1;G.camp.nom[G.me.p]=G.me;G.camp.nom[G.me.p=='D'?'R':'D']=G.camp.hop[G.me.p=='D'?'R':'D'][0]");
  g.run("for(let i=0;i<30&&!G.inbox.some(x=>x.sub=='atk');i++){G.camp.atk=1;campEvents(G.camp)}"); const it = g.run("G.inbox.find(x=>x.sub=='atk')"); assert.ok(it, "the opponent attacks absence"); const f0 = g.run("cs(G.camp,G.me).fav");
  g.run(`G.cap=3;campAct(G.inbox.find(x=>x.sub=='atk'),'town')`); assert.ok(g.run("cs(G.camp,G.me).fav") > f0); assert.equal(g.run("G.cap"), 2);
});
test("campaign staff are real people with salaries; unaffordable staff leave", () => {
  const g = campFor(fresh(27), "ush"); g.run("G.cash=500"); g.run("hqHire('mgr');hqHire('pol')"); assert.equal(g.run("HQ().mgr+HQ().pol"), 2); assert.ok(g.run("G.cash") < 500);
  g.run("G.cash=0;tick(1)"); assert.equal(g.run("HQ().mgr+HQ().pol"), 0, "no unfunded staff remain"); const p0 = g.run("HQ().pol"); g.run("G.cash=50;hqHire('pol')"); assert.notEqual(g.run("HQ().pol"), p0, "hiring toggles");
});
test("election night shows reporting progress, a result and its consequences", () => {
  const g = campFor(fresh(28), "ush"); g.run("render=function(){}");
  g.run("(()=>{const C=G.camp;C.hid.nz=60*(G.me.p=='D'?1:-1);C.hop[G.me.p]=[G.me]})()"); for (let i = 0; i < 8 && !g.run("G.en"); i++) g.run("G.cash=300;tick(1)");
  const en = g.run("G.en"); assert.ok(en && en.fr.length >= 5 && en.fr.at(-1).pct == 100); assert.ok(en.fr[0].pct < en.fr.at(-1).pct); assert.ok(en.cons.length > 20);
  g.run("render=function(){};G.en.t=0"); const h0 = g.run("nightH()"); assert.match(h0, /precincts reporting/i); assert.match(h0,/aria-valuenow="0"/); g.run("electionReportStep()"); assert.ok(g.run("G.en.t")===1); g.run("enSkip()"); const h1 = g.run("nightH()"); assert.match(h1, /wins/); assert.match(h1, /Continue/);
  g.run("enClose()"); assert.equal(g.run("nightH()"), "");
});
test("a presidential night reports states in order with a running electoral count", () => {
  const g = fresh(29); earn(g); g.run("tick(1);G.run='pres';ensureCamp()"); for (let i = 0; i < 8 && !g.run("G.en"); i++) g.run("G.cash=900;tick(1)");
  const en = g.run("G.en"); assert.equal(en.k, "pres"); assert.ok(en.fr.length >= 8); assert.ok(en.fr.at(-1).ev.D + en.fr.at(-1).ev.R + en.fr.at(-1).ev.I == 538);
  g.run("G.en.t=99;render()"); assert.match(g.el("app").innerHTML, /class="night(?:\s[^"]*)?"/);
});
test("the campaign headquarters renders in every phase of an election year", () => {
  const g = fresh(30); earn(g); g.run("G.run='ush';render=function(){}");
  for (let i = 0; i < 9; i++) { g.run("tick(1)"); g.run("G.en&&(G.en.seen=1)"); const h = g.run("vE()"); assert.ok(h.length > 1500 && !/undefined|NaN/.test(h), `HQ at ${g.run("dt()")}: ${(h.match(/.{40}(undefined|NaN).{20}/) || [""])[0]}`); }
  g.run("PCH='FORMER'"); const p = g.run("vP()"); assert.match(p, /Former officeholders/); assert.ok(!/undefined|NaN/.test(p));
  const fm = g.run("former()[0]"); assert.ok(fm, "someone has left office by now"); assert.match(g.run(`proH(who(${fm.id}))`), new RegExp(fm.nm));
});
test("saves keep identities and campaigns; v6 saves migrate", () => {
  const g = campFor(fresh(31), "ush"); g.run("G.cash=300;adBuy('rec',1);tick(1)");
  const txt = g.run("saveText()"), h = fresh(31); assert.equal(h.run(`loadText(${JSON.stringify(txt)})`), true);
  assert.equal(h.run("G.camp.hop[G.me.p].filter(c=>!c.P).every(c=>c===who(c.id))"), true, "candidates are the canonical people after loading");
  assert.equal(h.run("G.camp.seat===who(G.camp.seat.id)||G.camp.seat.P"), true);
  assert.equal(h.run("G.leg.indexOf(G.me)"), g.run("G.leg.indexOf(G.me)")); assert.notEqual(h.run("G.leg.indexOf(G.me)"), -1, "after loading, the chamber seat is the live player object");
  tickN(h, 8); tickN(g, 8); assert.equal(h.run("G.off"), g.run("G.off")); assert.equal(h.run("Object.keys(G.pool).length"), g.run("Object.keys(G.pool).length"), "a loaded campaign plays out exactly like the same game played straight through"); assert.equal(h.run("JSON.stringify(G.n)"), g.run("JSON.stringify(G.n)"));
  const o = JSON.parse(txt); o.v = 6; delete o.G.pool; delete o.G.hq; delete o.G.camp; delete o.G.cid; o.G.me.acc = undefined; const k = fresh(31);
  assert.equal(k.run(`loadText(${JSON.stringify(JSON.stringify(o))})`), true); assert.ok(k.run("typeof G.pool=='object'&&Object.keys(G.pool).length>=1")); assert.equal(k.run("G.hq.mgr"), 0); assert.ok(k.run("Array.isArray(G.me.acc)"));
});
test("independent and third-party candidates appear in executive races and may win", () => {
  const g = fresh(32); let seen = 0, won = 0;
  for (let i = 0; i < 24; i++) { const r = g.run("(()=>{const C=npcRun('gov',2030);return{ind:!!C.ind,w:C.res.w,p:C.res.winner.p,flag:C.res.winner.ind||0,Vi:C.res.V.I}})()"); if (r.ind) { seen++; assert.ok(r.Vi > .01); } if (r.w == "I") { won++; assert.equal(r.flag, 1, "an independent winner is flagged as one"); } }
  assert.ok(seen >= 2, "independents are a regular feature (" + seen + ")");
  assert.ok(won <= seen, "only races with an independent can have an independent winner");
});
test("a governor who wins the presidency is replaced as governor; term limits are enforced", () => {
  const g = fresh(33); const gv = g.run("G.gov"); g.run("G.gov.tm=2;G.gov.amb=.9");
  const hs = g.run("hopefuls('gov',G.gov.p,3).map(m=>m.id)"); assert.ok(!hs.includes(gv.id), "a term-limited governor cannot run again");
  g.run("setExec('pres',G.gov)"); assert.notEqual(g.run("G.gov.id"), gv.id); assert.equal(g.run(`who(${gv.id}).now`), "President"); assert.equal(g.run("G.prs.id"), gv.id);
  g.run("setExec('pres',mkExec('President','D',0),'defeated')"); assert.ok(g.run(`who(${gv.id}).out.how`) == "defeated"); assert.ok(g.run(`!who(${gv.id}).now`));
});
test("losing office is not the end: the player keeps their record and can run again", () => {
  const g = fresh(34); g.run("render=function(){}"); g.run("G.run='seat';G.me.acc=[{q:0,t:'A Law',iss:['edu'],ch:'SH'}]");
  g.run("(()=>{ensureCamp();const C=G.camp;C.hid.nz=-60*(G.me.p=='D'?1:-1)})()"); for (let i = 0; i < 8 && g.run("G.off")==0; i++) g.run("tick(1)");
  assert.equal(g.run("G.off"), -1, "lost the seat"); assert.equal(g.run("G.me.acc.length"), 1, "the record survives"); assert.ok(g.run("G.me.car.some(c=>/Lost/.test(c.t))")); assert.equal(g.run("G.me.lost"), 1);
  assert.ok(g.run("members('SH').every(m=>!m.P)")); const winner = g.run("G.me.car.length"); assert.ok(winner >= 1);
  // the winner of your old seat is a named person who remembers you
  assert.ok(g.run("CHALL.flatMap(members).some(m=>m.rv&&m.mem.some(e=>e.k=='rival'))"), "the person who took your seat remembers you as a rival");
  // CH66: no next-cycle campaign opens by itself after a defeat; the player declares and qualifies again.
  g.run("tick(1);ensureCamp()"); assert.equal(g.run("G.camp"), null, "no automatic campaign after losing the seat"); assert.equal(g.run("G.run"), "none");
  g.run("G.me.gr=G.me.gr||{sig:0,acc:[],ev:{}};G.me.gr.sig=grSigNeed();setRun('seat')"); assert.ok(g.run("G.camp&&G.camp.k=='seat'&&G.camp.yr==2030"), "you can run again at the next election after qualifying"); assert.ok(g.run("runOpts(2030).some(o=>o[0]=='seat')"));
});
test("opposing campaigns spend and act on their own", () => {
  const g = campFor(fresh(35), "ush"); g.run("G.camp.ph='gen';const o=G.camp.hop[G.me.p=='D'?'R':'D'][0];G.camp.nom[o.p]=o;G.camp.nom[G.me.p]=G.me");
  const o = g.run("(()=>{const C=G.camp,o=C.nom[G.me.p=='D'?'R':'D'];return o.id})()"); const s0 = g.run(`cs(G.camp,who(${o})).sp`);
  tickN(g, 3); assert.ok(g.run(`cs(G.camp,who(${o})).sp`) > s0, "the opponent buys ads and organizes without being told to");
  assert.ok(["attack", "ground", "frontrunner", "air"].includes(g.run(`cs(G.camp,who(${o})).st`)));
});
