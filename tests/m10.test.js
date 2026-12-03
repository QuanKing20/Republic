const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = (seed = 21, st = "OH", pt = "D") => { const g = newGame(st, pt, seed); g.run("lbills=function(){};scandal=function(){};G.bills=[]"); return g; };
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
  const bad = [], REP = ["ign", "bill", "sup", "cap", "fix", "work"]; let tested = 0;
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
