const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const idle = (g, q) => { for (let i = 0; i < q; i++) g.run("tick(1);G.inbox=[];G.cap=4"); };

test("M13 almanac: the world keeps a record with people, kinds and weights, bounded in size", () => {
  const g = newGame("OH", "D", 5); idle(g, 24);
  const A = JSON.parse(g.run("JSON.stringify(G.al)"));
  assert.ok(A.ev.length >= 25, "an idle world still makes history: " + A.ev.length);
  for (const k of ["state", "law", "elect"]) assert.ok(A.ev.some(e => e.k == k), "records " + k);
  assert.ok(A.ev.every(e => e.t && e.q >= 0 && e.w >= 1 && e.w <= 3 && Array.isArray(e.ids)));
  assert.ok(A.ev.some(e => e.ids.length), "entries name the people involved");
  for (let i = 0; i < 1200; i++) g.run(`alog('state','Entry number ${i}',{w:${i % 7 ? 1 : 2}})`);
  assert.ok(g.run("G.al.ev.length") <= 1000, "history is bounded");
  assert.ok(g.run("G.al.ev.filter(e=>e.w>=2).length") > 100, "notable entries outlive minor ones");
});

test("M13 other states: governors act on their own beliefs and change their own state's model", () => {
  const g = newGame("OH", "D", 11); idle(g, 2);
  const st = "NY", s0 = JSON.parse(g.run(`JSON.stringify({tax:G.S.${st}.tx.inc,reg:G.S.${st}.reg,mw:G.S.${st}.mw})`)); // a state that has an income tax to raise or cut (Texas has none)
  // an activist governor with a friendly legislature raises the income tax; a market-minded one cuts it
  const run = (side, ideo) => { const g2 = newGame("OH", "D", 11); idle(g2, 2);
    return g2.run(`(()=>{const s=G.S.${st},m=who(G.sx.gv.${st});m.ideo=${ideo};m.p='${side?"R":"D"}';const L=alLeg('${st}');L.p=m.p;L.m=.6;delete m.pos;
      const p=posOf(m);for(let i=0;i<POLN;i++)p[i]=0;p[POLX.tax]=${side?2:-2};m.cat='';const before=s.tx.inc;let n=0;for(let i=0;i<40&&s.tx.inc==before;i++){G.n.q++;alAgenda('${st}',m,s)}return [before,s.tx.inc]})()`) };
  const left = run(0, -.9), right = run(1, .9);
  assert.ok(left[1] > left[0], "an activist governor raises the tax: " + left);
  assert.ok(right[1] < right[0], "a market governor cuts the tax: " + right);
});

test("M13 other states: divided government blocks and compromises; same party label, different agendas", () => {
  const g = newGame("OH", "D", 6); idle(g, 1);
  const r = g.run(`(()=>{const out={law:0,grid:0},areas={};for(const st of Object.keys(G.S)){if(st==G.home)continue;const m=who(G.sx.gv[st]),L=alLeg(st);m.p='D';L.p='R';L.m=.1;const n0=(G.al.sa[st]||[]).length;for(let k=0;k<6;k++){G.n.q++;alAgenda(st,m,G.S[st])}for(const a of (G.al.sa[st]||[]).slice(0,(G.al.sa[st]||[]).length-n0+0)){if(a.r=='gridlock')out.grid++;else if(a.r=='law')out.law++;areas[a.a]=1}}return{...out,areas:Object.keys(areas).length}})()`);
  assert.ok(r.grid > 20, "a hostile legislature often blocks the governor: " + JSON.stringify(r));
  assert.ok(r.law > 10, "compromises still pass: " + JSON.stringify(r));
  assert.ok(r.areas >= 6, "Democratic governors pursue many different agendas, not one party platform: " + r.areas);
});

test("M13 other states: legislatures change hands with the national mood and the record shows it", () => {
  const g = newGame("OH", "D", 9); idle(g, 40);
  const A = JSON.parse(g.run("JSON.stringify(G.al)"));
  assert.ok(A.ev.some(e => /win the .* legislature/.test(e.t)), "legislatures flip");
  assert.ok(Object.keys(A.lg).length >= 40, "every state has a legislature");
  const ds = Object.values(A.lg).filter(l => l.p == "D").length; assert.ok(ds > 8 && ds < 42, "control does not collapse to one party: " + ds);
});

test("M13 named members write the bills their own beliefs favor", () => {
  const g = newGame("OH", "D", 4);
  const r = g.run(`(()=>{const M=members('USH').filter(m=>!m.P).slice(0,160),titles={},ok={n:0,t:0};for(const m of M){const b=genBill(G.S.OH,m.ideo,m);titles[b.t]=(titles[b.t]||0)+1;if(b.ag!=null){ok.t++;if(beliefTerm(m,pvOf(b.p))[0]>0)ok.n++}}return{kinds:Object.keys(titles).length,ok}})()`);
  assert.ok(r.kinds >= 5, "many different bills across 160 members: " + r.kinds);
  assert.ok(r.ok.t > 30 && r.ok.n == r.ok.t, "a signature-issue bill always pushes in its author's direction: " + JSON.stringify(r.ok));
});

test("M13 currents: coalitions form around shared beliefs and cross party lines", () => {
  const g = newGame("OH", "D", 3); idle(g, 2);
  const bl = JSON.parse(g.run("JSON.stringify(alBlocs())"));
  assert.ok(bl.l.length >= 3 && bl.l.every(b => b.n >= 5));
  assert.ok(bl.l.some(b => b.d > 0 && b.r > 0), "at least one coalition contains both parties");
});

test("M13 conversations: the opening lines cite what really happened between you and their own record", () => {
  const g = newGame("OH", "D", 5); idle(g, 3);
  const r = g.run(`(()=>{const b=G.bills.find(b=>b.sp.id!=0)||(()=>{const x=genBill(G.S.OH,0,{id:-1,p:'D'});return x})();const m=members('SH').find(m=>!m.P);const P=b.ver&&b.ver[b.ch]||b.p,bb=bv(b,P);
    const none=ctxLines(m,b,bb).join(' ');m.mem=[];remember(m,'help',12,'you stood with the Rural Roads Caucus on “Bridge Repair Act”',0);const some=ctxLines(m,b,bb).join(' ');return{none,some}})()`);
  assert.match(r.some, /Rural Roads Caucus on “Bridge Repair Act”/, "cites the real memory");
  assert.doesNotMatch(r.none, /Rural Roads/);
});

test("M13 the History tab renders, filters, searches without re-rendering, and escapes names", () => {
  const g = newGame("OH", "D", 5); idle(g, 12);
  g.run(`alog('law','Fake <img src=x onerror=alert(1)> law',{w:3})`);
  g.run("HSUB='world';tab='History';render()"); const html = g.el("app").innerHTML;
  assert.match(html, /The record/); assert.doesNotMatch(html, /<img src=x onerror/);
  g.run("alSet('f','law')"); assert.ok(!/class="alk" title="Courts"/.test(g.el("app").innerHTML));
  g.run("ALF='all';ALQ='';alSearch('zzzz-nothing')"); assert.match(g.el("al-list").innerHTML, /Nothing matches/);
  g.run("alSearch('')"); assert.match(g.el("al-list").innerHTML, /class="ale/);
  g.run("alSet('s','TX')"); assert.match(g.el("app").innerHTML, /Cares most about/);
});

test("M13 saves: the record survives save and load, and older saves start a fresh one", () => {
  const g = newGame("OH", "D", 5); idle(g, 8); const n = g.run("G.al.ev.length"), txt = g.run("saveText()");
  const h = newGame("OH", "D", 5); assert.equal(h.run(`loadText(${JSON.stringify(txt)})`), true); assert.equal(h.run("G.al.ev.length"), n);
  const o = JSON.parse(txt); delete o.G.al; const k = newGame("OH", "D", 5); assert.equal(k.run(`loadText(${JSON.stringify(JSON.stringify(o))})`), true);
  idle(k, 4); assert.ok(k.run("G.al.ev.length") >= 1);
});

test("M13 independent player: no primary, on the general ballot as an independent with a real vote share", () => {
  // An independent's share is bimodal across worlds (about 6–13% in most, about 28% in the others) and a single seed sat on the 12% line under either calibration of the national
  // economy, so the claim is tested over six worlds: always a real vote (above 3%), and in contention (above 12%) in some of them.
  const shares = [];
  for (const sd of [5, 6, 7, 8, 9, 10]) {
    const g = newGame("OH", "D", sd); g.run("G.me.aff='I';G.me.p='D';G.cash=500;G.yrs=12;G.me.hi=2;G.me.nid=60");
    idle(g, 6); g.run("G.cash=500;ensureCamp(1)");
    assert.equal(g.run("G.camp.ind===G.me"), true, "the player is the independent candidate");
    assert.equal(g.run("G.camp.hop.D.includes(G.me)||G.camp.hop.R.includes(G.me)"), false, "not entered in a party primary");
    assert.equal(g.run("inRace(G.camp)"), true);
    for (let i = 0; i < 4 && !g.run("!!(G.en&&!G.en.seen)"); i++) g.run("tick(1);G.inbox=[];G.cap=4");
    const body = g.run("(G.E||[]).map(e=>e[1]).join(' ')"); assert.match(body, /independent/);
    const m = body.match(/\(independent\) (?:\d+ electoral votes and )?(\d+(?:\.\d+)?)% of the vote/); assert.ok(m, "the independent's share is reported (seed " + sd + ")"); shares.push(+m[1]);
  }
  assert.ok(shares.every(x => x > 3), "a real independent vote in every world: " + shares);
  assert.ok(shares.filter(x => x > 12).length >= 2, "a credible independent share in some worlds: " + shares);
});

test("M13 independents are a real force when voters dislike both parties and the candidate is known and organized", () => {
  const g = newGame("OH", "D", 5); idle(g, 2);
  const r = g.run(`(()=>{const C=buildContest('seat',2028);const I=Object.assign(freshFor(C.ch,0,'D'),{p:'I',aff:'I',ideo:0});C.ind=I;regCand(C,I);const s=cs(C,I),lo={...s};
    const t=()=>indT(C,{},C.nom.D||C.hop.D[0],C.nom.R||C.hop.R[0]).t;const a=t();s.nid=95;s.gnd=90;cs(C,C.hop.D[0]).fav=-50;cs(C,C.hop.R[0]).fav=-50;return{a,b:t()}})()`);
  assert.ok(r.b > r.a * 1.8 && r.b > .35, "name recognition, organization and a disliked field lift an independent into contention: " + JSON.stringify(r));
});

test("M13 fiscal: thirty idle years with other states legislating stay finite and the federal debt does not run away", () => {
  const g = newGame("OH", "D", 33); idle(g, 120);
  const r = JSON.parse(g.run("JSON.stringify({d:G.F.debt/G.F.gdp,ok:isFinite(G.F.debt)&&isFinite(G.F.gdp)&&Object.values(G.S).every(s=>isFinite(s.u)&&isFinite(s.h)&&s.u>0&&s.pop>0)})"));
  assert.ok(r.ok, "everything stays finite"); assert.ok(r.d > .3 && r.d < 2.6, "debt/GDP stays plausible after 30 years: " + r.d);
});

test("M13 wages: federal bills react to the national wage, and a wage-uniformity bill sets a level instead of a stale delta", () => {
  const g = newGame("OH", "D", 8); idle(g, 1);
  const r = g.run(`(()=>{for(const id in G.S)G.S[id].mw=30;G.S.OH.mw=7.3;let n=0;const M=members('USH').filter(m=>!m.P&&m.ideo<-.2);for(let i=0;i<120;i++){const b=npcBill('USH',M[i%M.length]);if(b.t=='Minimum Wage Act')n++}
    const u=BL.find(x=>x[0]=='Wage Uniformity Act'),P=u[3](G.S.OH);const s=G.S.OH;s.mw=19;return{n,lvl:P[0].lvl,floor:MWFLOOR(),d:P[0].d}})()`);
  assert.ok(r.n < 6, "no federal minimum-wage raise when the nation's wages are already high: " + r.n);
  assert.equal(r.lvl, r.floor); assert.ok(r.lvl >= 7.25 && r.lvl < 9, "the uniform wage is an indexed floor: " + r.lvl);
});
