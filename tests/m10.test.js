const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = (seed = 21, st = "OH", pt = "D") => { const g = newGame(st, pt, seed); g.run("lbills=function(){};scandal=function(){};G.bills=[]"); return g; };
const tickN = (g, n) => { for (let i = 0; i < n; i++) g.run("tick(1)"); };
const clear = g => g.run("G.sx.st=[];G.sx.cl={};G.inbox=[]");
const asGov = g => g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,"defeated");G.off=1})()`);
const mkS = (g, call, urg = 0) => g.run(`(()=>{const s=${call};s.t=s.t||STY[s.k].title(s);sxAsk(s,${urg});return s.id})()`);
const story = (g, id) => g.run(`G.sx.st.find(s=>s.id==${id})`);

test("M10 exploit: a public statement cannot be repeated for unlimited reputation and relationship gains", () => {
  const g = fresh(35); clear(g); const id = mkS(g, "STY.clo.mk('OH',1)"); g.run("G.cap=4");
  const pub0 = g.run("G.pub.length"), mem0 = g.run("G.sx.biz.find(b=>b.id==G.sx.st[0].cast.b.id).mem.length");
  for (let i = 0; i < 6; i++) g.run(`sxDo(${id},'urge')`);
  assert.equal(g.run("G.pub.length") - pub0, 1, "only the first statement counts");
  assert.equal(g.run("G.sx.biz.find(b=>b.id==G.sx.st[0].cast.b.id).mem.length") - mem0, 1);
  assert.equal(story(g, id).act.filter(a => /urge/i.test(a.t)).length, 1);
  const a = g.run(`(()=>{const a=sxAskOf(G.sx.st[0]);return a.opts.find(o=>o.id=='urge')})()`); assert.match(a.lock, /already done/);
});

test("M10 audit: no story decision can be repeated within a stage, in any office", () => {
  const bad = [], REP = ["ign", "work"]; let tested = 0;
  for (const [seed, off] of [[3, 0], [7, 1], [11, 0], [13, 1]]) {
    const g = fresh(seed); if (off) asGov(g);
    for (let i = 0; i < 26; i++) {
      g.run("tick(1)");
      for (const [id, k] of g.run("G.sx.st.filter(s=>s.open&&s.pend).map(s=>[s.id,s.k])")) {
        const opts = g.run(`(()=>{const s=G.sx.st.find(x=>x.id==${id});const a=sxAskOf(s);return a?a.opts.filter(o=>!o.lock).map(o=>o.id):[]})()`);
        for (const o of opts) { if (REP.includes(o)) continue;
          const r = g.run(`(()=>{G.cap=9;G.bud=80;const s=G.sx.st.find(x=>x.id==${id});if(!s||!s.open||!s.pend)return null;const stg=s.stg,a0=s.act.length;sxDo(${id},${JSON.stringify(o)});const a1=s.act.length;if(s.stg!=stg||!s.open||!s.pend)return[a1-a0,0];sxDo(${id},${JSON.stringify(o)});return[a1-a0,s.act.length-a1]})()`);
          if (r && r[0] == 1) { tested++; if (r[1] > 0) bad.push(`${seed}/${off} ${k}:${o}`); } } } }
  }
  assert.ok(tested >= 20, "the audit actually exercised decisions: " + tested); assert.deepEqual(bad, []);
});

test("M10 pacing: an urgent employer closure interrupts a four-quarter advance in the quarter it appears", () => {
  const g = fresh(42); clear(g); g.run("(()=>{const s=STY.clo.mk('OH',1);s.t=STY.clo.title(s)})()");
  const q0 = g.run("G.n.q"); g.run("nq(4)");
  assert.equal(g.run("G.n.q") - q0, 1, "advance stopped after one quarter");
  const s = g.run("G.sx.st.find(s=>s.k=='clo')"); assert.ok(s.pend && s.urg, "the closure is waiting for a decision, flagged urgent");
  // slow-burn stories (housing, corruption) do not stop the clock
  const h = fresh(42); clear(h); h.run("G.sx.st.length=0"); h.run("(()=>{const s=STY.hou.mk?STY.hou.mk(G.home,G.S[G.home]):null})()"); 
  const q1 = h.run("G.n.q"); h.run("G.sx.cl={};nq(1)"); assert.ok(h.run("G.n.q") > q1);
});

test("M10 inbox: answering a story notification does not close it while decisions are still pending", () => {
  const g = fresh(36); clear(g); asGov(g); g.run("G.ex.ag.S[0].err=.7;G.ex.ag.S[0].head&&(who(G.ex.ag.S[0].head).int=.1)");
  const id = mkS(g, "STY.cor.mk('S',G.ex.ag.S[0],who(G.ex.ag.S[0].head))"); g.run("G.cap=5");
  const it = g.run("G.inbox.find(i=>i.k=='sx')"); g.run(`inboxAct(${it.id},'meet')`);
  assert.equal(g.run(`G.inbox.find(i=>i.id==${it.id}).st`), "open", "the notification stays open: more can be done");
  assert.equal(story(g, id).pend, 1);
  assert.ok(!g.run(`G.inbox.find(i=>i.id==${it.id}).opts.some(o=>o.id=='meet')`), "the used option disappears from the card");
  g.run(`inboxAct(${it.id},'ign')`); assert.equal(g.run(`G.inbox.find(i=>i.id==${it.id}).st`), "done"); assert.equal(story(g, id).pend, 0);
});

test("M10 jurisdiction: a state legislator cannot summon federal officials; federal recoveries go to the Treasury", () => {
  const g = fresh(37); clear(g); g.run("G.ex.ag.F[0].err=.8;G.ex.ag.F[0].head&&(who(G.ex.ag.F[0].head).int=.1)");
  const id = mkS(g, "STY.cor.mk('F',G.ex.ag.F[0],who(G.ex.ag.F[0].head))"); g.run("G.cap=5");
  assert.ok([0, 3].includes(g.run("G.off")), "a state legislator");
  const a = g.run(`(()=>{const a=sxAskOf(G.sx.st[0]);return a.opts.find(o=>o.id=='hear')})()`); assert.match(a.lock, /Congress|legislature/);
  g.run(`sxDo(${id},'hear')`); assert.ok(!story(g, id).d.push, "the hearing did not happen");
  // a member of Congress can
  const c = fresh(37); clear(c); c.run("G.off=4"); c.run("G.ex.ag.F[0].err=.8;G.ex.ag.F[0].head&&(who(G.ex.ag.F[0].head).int=.1)");
  const i2 = mkS(c, "STY.cor.mk('F',G.ex.ag.F[0],who(G.ex.ag.F[0].head))"); const a2 = c.run(`sxAskOf(G.sx.st[0]).opts.find(o=>o.id=='hear')`); assert.ok(!a2.lock, "Congress may summon federal officials: " + a2.lock);
  // recovered money: federal debt falls, state reserve is untouched
  const m = fresh(38); clear(m); m.run("G.ex.ag.F[0].err=.8;G.ex.ag.F[0].head&&(who(G.ex.ag.F[0].head).int=.1)");
  m.run("(()=>{const s=STY.cor.mk('F',G.ex.ag.F[0],who(G.ex.ag.F[0].head));s.d.guilty=true;s.d.loss=800;sxStage(s,1);s.t0=-9})()");
  const res0 = m.run("G.S.OH.res"), debt0 = m.run("G.F.debt"); m.run("STY.cor.step(G.sx.st[0])");
  assert.equal(m.run("G.S.OH.res"), res0, "state reserves do not receive federal money"); assert.ok(m.run("G.F.debt") < debt0, "federal debt falls");
});

test("M10 conversations: a finished conversation cannot be replayed for free relationship gains", () => {
  const g = fresh(40); g.run("G.cap=5;G.bills=[];TXT='Raise sales tax by 0.2 points';an();intro()"); const b = g.run("G.bills[0]"), m = g.run("members('SH').find(m=>!m.P)");
  g.run(`talk(${m.id},${b.id})`); const opts = g.run("G.cv.opts.map(o=>o.id)"); assert.ok(opts.length);
  g.run(`cvAct('${opts[0]}')`); const r1 = g.run(`who(${m.id}).mem.length`); for (let i = 0; i < 5; i++) g.run(`cvAct('${opts[0]}')`);
  assert.equal(g.run(`who(${m.id}).mem.length`), r1, "repeating the same line adds no memory");
});

test("M10 fiscal: a runaway debt/interest spiral provokes a congressional reckoning instead of compounding for decades", () => {
  const g = fresh(55, "NY"); for (let i = 0; i < 200; i++) g.run("tick(1)");
  const o = g.run("({dpt:G.F.dpt,def:G.F.def,cons:G.F.cons||0})"); assert.ok(o.dpt < 260 && o.def < 16, JSON.stringify(o));
  const h = fresh(55, "NY"); h.run("G.F.debt=G.F.gdp*3.2;tick(1);tick(1)"); assert.ok(h.run("G.F.cons") > 0, "a 300%+ debt makes Congress trim programs");
  assert.ok(h.run("G.F.out.nd") < h.run("G.F.nd0*(G.F.gdp/G.F.gdp0)*G.F.ndx"), "nondefense outlays are actually reduced");
});

test("M10 pacing: votes, hearings and high-priority decisions interrupt a multi-quarter advance", () => {
  const g = fresh(5); clear(g); let stopped = 0;
  for (let n = 0; n < 8; n++) { const q0 = g.run("G.n.q"); g.run("nq(4)"); if (g.run("G.n.q") - q0 < 4) stopped++; g.run("G.inbox.forEach(i=>{if(i.st=='open')i.st='done'});G.sx.st.forEach(s=>s.pend=0)"); }
  assert.ok(stopped >= 1 && stopped <= 7, "some, but not all, year advances are interrupted: " + stopped);
  const h = fresh(5); clear(h); h.run("post('vote',{t:'Vote on a bill',pri:2,dl:1})"); assert.equal(h.run("nqStop().t"), "Vote on a bill");
  h.run("G.inbox=[];post('exec',{t:'Budget due',pri:4,dl:1})"); assert.equal(h.run("nqStop().t"), "Budget due");
  h.run("G.inbox=[];post('ecn',{t:'Briefing',pri:2,dl:1})"); assert.equal(h.run("nqStop()"), null);
});

test("M10 constituents: a person with a real problem at a real agency; help is remembered and can come back", () => {
  const g = fresh(44); clear(g); g.run("G.ex.ag.S[3].perf=40;G.ex.ag.S[3].bk=20");
  const id = mkS(g, "STY.con.mk('S',G.ex.ag.S[3])"); g.run("G.cap=5;G.bud=60");
  const s = story(g, id), c = g.run(`who(${s.cast.c.id})`); assert.ok(c.job && c.id >= 50000, "a persistent person with a job"); assert.match(s.why, /backlog of 20 points/);
  const head = g.run(`G.ex.ag.S[3].head`); assert.ok(g.run(`sxAskOf(G.sx.st[0]).opts.find(o=>o.id=='order').lock`), "a state representative cannot order an agency to expedite");
  g.run(`sxDo(${id},'staff')`); assert.equal(g.run("G.bud"), 50, "staff time costs office money");
  // whether the agency moves the case is a seeded roll; the outcomes are asserted by the sweep in the next test, not by one lucky seed
  // as governor, ordering the case moved is certain but can look like favoritism
  const v = fresh(45); clear(v); asGov(v); const i2 = mkS(v, "STY.con.mk('S',G.ex.ag.S[3])"); v.run(`sxDo(${i2},'order')`); assert.equal(story(v, i2).d.res, 1);
  // ignoring the case has consequences: the constituent goes to the paper
  const w = fresh(46); clear(w); const i3 = mkS(w, "STY.con.mk('S',G.ex.ag.S[3])"); const pub0 = w.run("G.pub.length"); tickN(w, 4);
  assert.ok(w.run("G.sx.pr.some(p=>p.sid==" + i3 + ")"), "the paper ran the story"); assert.ok(w.run(`relOf(who(${w.run("G.sx.st.find(s=>s.id==" + i3 + ").cast.c.id")}))`) < 0 && w.run("G.pub.length") > pub0);
});
test("M10 constituents: a moved case is remembered and closes the story; a case that did not move leaves no goodwill and stays open", () => {
  /* whether the agency acts is a seeded roll (rnd), so the outcome is measured over twenty seeds and BOTH branches must occur: a conditional assert that never ran hid this once (seed 44 never helped) */
  const helpedRows = [], missedRows = [];
  for (let seed = 44; seed < 64; seed++) {
    const g = fresh(seed); clear(g); g.run("G.ex.ag.S[3].perf=40;G.ex.ag.S[3].bk=20");
    const id = mkS(g, "STY.con.mk('S',G.ex.ag.S[3])"); g.run("G.cap=5;G.bud=60"); const cid = story(g, id).cast.c.id, rel0 = g.run(`relOf(who(${cid}))`);
    g.run(`sxDo(${id},'staff')`); let helped = story(g, id).d.res; if (!helped) { g.run("G.cap=5;G.bud=60"); g.run(`sxDo(${id},'call')`); helped = story(g, id).d.res; }
    const rel1 = g.run(`relOf(who(${cid}))`); tickN(g, 2); const open = g.run(`G.sx.st.find(s=>s.id==${id}).open`);
    (helped ? helpedRows : missedRows).push({ seed, rel0, rel1, open });
  }
  assert.ok(helpedRows.length >= 5 && missedRows.length >= 5, `both outcomes occur (helped ${helpedRows.length}, not ${missedRows.length}; measured 11 and 9)`);
  for (const r of helpedRows) { assert.ok(r.rel1 > r.rel0, "seed " + r.seed + ": a helped constituent remembers"); assert.equal(r.open, 0, "seed " + r.seed + ": a resolved case closes the story"); }
  for (const r of missedRows) { assert.equal(r.rel1, r.rel0, "seed " + r.seed + ": no help, no goodwill"); assert.equal(r.open, 1, "seed " + r.seed + ": the case is still open"); }
});

test("M10 presentation: a signed law produces a memorable, escaped moment card with its real consequences", () => {
  const g = fresh(50); g.run("function align(P,party){party=party||'D';const i=bi(P);for(const c of CHALL)members(c).forEach(m=>{if(!m.P){m.p=party;m.ideo=i;m.loy=1;m.rel=50}});G.gov.p=party;G.gov.ideo=i;G.prs.p=party;G.prs.ideo=i;G.n.pp=party;IX=null;CHALL.forEach(organize)}"); g.run("G.cap=5;TXT='Title: <b>Bold</b> Tax Act\\nRaise sales tax by 0.2 points';an();align(DR.P);intro()");
  for (let i = 0; i < 16 && !g.run("G.mm&&G.mm.length"); i++) g.run("G.bills.forEach(b=>{if(b.sp.id==0)b.att=1});tick(1)");
  const m = g.run("G.mm&&G.mm[0]"); assert.ok(m, "law passage queued a moment"); assert.match(m.kicker, /first law/i); assert.ok(m.lines.some(l => /vote/i.test(l[0])) && m.lines.some(l => /What it does/.test(l[0])));
  g.run("G.en=null;render()"); const h = g.el("app").innerHTML; assert.ok(h.includes('class="mm"') && !h.includes("<b>Bold</b>") && h.includes("&lt;b&gt;Bold"), "player text is escaped");
  g.run("mmNext()"); assert.ok(!g.el("app").innerHTML.includes('class="mm"'), "Continue dismisses it");
});

test("M10 desk: a story shown on your desk is not repeated in the inbox list; papers show one headline per story", () => {
  const g = fresh(51); clear(g); mkS(g, "STY.clo.mk('OH',1)"); g.run("G.sx.pr=[];sxCover(G.sx.st[0],'Plant weighs closing','x','y','z')");
  g.run("tab='Office';render()"); const h = g.el("app").innerHTML;
  const needs = h.slice(h.indexOf("Needs your attention")); assert.ok(!/DEVELOPING STORY|Harbor|Apex|Granite/i.test(needs.slice(0, 600)) || !needs.includes("sxDo"), "story decisions are not listed twice");
  const papers = h.slice(h.indexOf("Today’s papers"), h.indexOf("Today’s papers") + 900); assert.equal((papers.match(/class="hd"/g) || []).length, 1, "three outlets, one story, one headline");
});

test("M10 careers: a player who lost their seat gets a rebuilding story whose choices build relationships, not cash", () => {
  const g = fresh(12); g.run("G.off=-1;G.me.lost=1"); clear(g); g.run("G.sx.cl={}");
  for (let i = 0; i < 6 && !g.run("G.sx.st.some(s=>s.k=='out'&&s.open)"); i++) g.run("tick(1)");
  const id = g.run("(G.sx.st.find(s=>s.k=='out'&&s.open)||{}).id"); assert.ok(id, "a rebuilding story appears while out of office"); assert.ok(story(g, id).pend, "with a decision waiting");
  g.run("G.cap=4"); const cash0 = g.run("G.cash"), rel0 = g.run("CHALL.flatMap(members).filter(m=>!m.P&&m.p==G.me.p).reduce((a,m)=>a+relOf(m),0)");
  g.run(`sxDo(${id},'party')`); assert.ok(g.run("CHALL.flatMap(members).filter(m=>!m.P&&m.p==G.me.p).reduce((a,m)=>a+relOf(m),0)") > rel0, "party colleagues remember the work"); assert.equal(g.run("G.cash"), cash0, "no money appears from nowhere");
  g.run(`sxDo(${id},'party')`); assert.equal(story(g, id).act.length, 1, "and it cannot be repeated for free");
  g.run("G.off=0"); g.run("tick(1)"); assert.equal(g.run(`G.sx.st.find(s=>s.id==${id}).open`), 0, "the story ends when you win a seat again");
});

test("M10 honesty: the 'changed from your draft' warning appears only when the text really changed", () => {
  const g = fresh(52); g.run("function align(P,party){party=party||'D';const i=bi(P);for(const c of CHALL)members(c).forEach(m=>{if(!m.P){m.p=party;m.ideo=i;m.loy=1;m.rel=50}});G.gov.p=party;G.gov.ideo=i;G.prs.p=party;G.prs.ideo=i;G.n.pp=party;IX=null;CHALL.forEach(organize)}"); g.run("G.cap=5;TXT='Title: Plain Act\\nRaise sales tax by 0.2 points';an();align(DR.P);intro()");
  for (let i = 0; i < 16 && !g.run("G.mm&&G.mm.length"); i++) g.run("G.bills.forEach(b=>{if(b.sp.id==0)b.att=1});tick(1)");
  const m = g.run("G.mm[0]"), b = g.run("(G.done.concat(G.bills)).find(b=>b.sp.id==0&&b.st=='law')"), same = g.run(`(()=>{const b=(G.done.concat(G.bills)).find(b=>b.sp.id==0&&b.st=='law');return JSON.stringify(b.p.map(p=>[p.t,p.d,p.v,p.len,p.k]))==JSON.stringify(b.fin.map(p=>[p.t,p.d,p.v,p.len,p.k]))})()`);
  assert.equal(m.lines.some(l => /Changed from your draft/.test(l[0])), !same, "warning matches whether the final text differs");
});
