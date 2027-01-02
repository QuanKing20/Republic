const test = require("node:test");
const assert = require("node:assert/strict");
const {newGame} = require("./desktop-hourly-harness");

function decision(margin=2, seed=1) {
  const {run}=newGame("MI","D",721);
  run('G.off=1;syncSeat();G.S.MI.res=2000; let t=STY.clo.mk("MI",1); sxAsk(t,0)');
  assert.ok(run('sxDo(t.id,"inc")'));
  run('G.n.q+=3; let z=G.S.MI.ec.ind[1]; z.d=1; z.m='+margin+'; R='+seed+'; STY.clo.step(t); sxAsk(t,0)');
  return run;
}

test("a partial layoff is not a departure in the refund prompt or news",()=>{
  const run=decision();
  assert.equal(run("t.d.res.k"),"down");
  const title=run("sxAskOf(t).t");
  assert.ok(title.includes(run('t.d.res.lost.toLocaleString()')));
  assert.equal(run("G.inbox.find(it=>it.id===t.askId).t"),title);
  assert.doesNotMatch(title,/left|closed|moved/i);
  assert.ok(run('G.sx.pr.filter(x=>x.sid===t.id&&x.q===G.n.q).every(x=>!x.h.includes("leaves"))'));
});

test("waiving recovery closes both choices permanently, including after reload",()=>{
  const run=decision();
  const before=run('sxRes("MI")');
  assert.ok(run('sxDo(t.id,"let")'));
  assert.ok(run('!t.pend&&!sxAskOf(t)'));
  assert.ok(run('loadText(JSON.stringify({G,R,v:SAVE_VER}))'));
  run('t=G.sx.st.find(x=>x.id===t.id); sxAsk(t,0)');
  assert.equal(run('sxDo(t.id,"claw")'),"");
  assert.equal(run('sxDo(t.id,"let")'),"");
  assert.equal(run('sxRes("MI")'),before);
  assert.ok(run('G.n.q+=4; STY.clo.step(t); !t.open'));
});

for(const [kind,seed,word] of [["move",2,/mov/i],["close",1,/clos/i]]){
  test(kind+" names the outcome and pays a refund at most once",()=>{
    const run=decision(0,seed);
    assert.equal(run('t.d.res.k'),kind);
    assert.match(run('sxAskOf(t).t'),word);
    assert.ok(run('let before=sxRes("MI"); sxDo(t.id,"claw")'));
    assert.ok(run('let after=sxRes("MI"); after>before && after<=before+t.d.waste'));
    assert.ok(run('!sxDo(t.id,"let")&&!sxDo(t.id,"claw")&&sxRes("MI")===after'));
  });
}

test("Work Share inbox follows the available slots and cash without rewriting the receipt",()=>{
  const {run}=newGame("MI","D",721);
  run('G.off=1;syncSeat();G.n.q=25; indTick(); let t=G.sx.st.find(x=>x.k==="sec"); G.S.MI.res=2000; sxAsk(t,0); let it=G.inbox.find(x=>x.id===t.askId), prior=JSON.stringify(it)');
  assert.match(run("itemH(it)"),/'recruitShare'/);
  assert.doesNotMatch(run("G.cap=0; itemH(it)"),/'recruitShare'/);
  assert.doesNotMatch(run("G.S.MI.res=0; itemH(it)"),/'share'|'tax'|'train'/);
  assert.match(run("itemH(it)"),/cannot cover/);
  assert.match(run("G.cap=1; itemH(it)"),/'recruitShare'/);
  assert.match(run("G.S.MI.res=2000; itemH(it)"),/'share'/);
  assert.ok(run("JSON.stringify(it)===prior"));
  assert.ok(run('inboxAct(it.id,"share"); it.st==="done" && t.d.aid===3'));
});

test("an employer offer can become affordable after the inbox card arrived",()=>{
  const {run}=newGame("MI","D",721);
  run('G.off=1;syncSeat();G.S.MI.res=0; let t=STY.clo.mk("MI",1); sxAsk(t,0); let it=G.inbox.find(x=>x.id===t.askId)');
  assert.doesNotMatch(run("itemH(it)"),/'retain'/);
  assert.match(run("G.S.MI.res=2000; itemH(it)"),/'retain'/);
  assert.ok(run('inboxAct(it.id,"retain");t.d.escrow===t.d.need'));
  assert.doesNotMatch(run("itemH(it)"),/'inc'|'retain'/);
});

for (const card of ["itemH(it)","sxDecH(t)"]) {
  test(card+" blocks a stale renewal click and charges only the refreshed quote",()=>{
    const {run}=newGame("MI","D",721);
    run('G.off=1;syncSeat();G.n.q=25; indTick(); let t=G.sx.st.find(x=>x.k==="sec"); G.S.MI.res=2000; sxAsk(t,0); sxDo(t.id,"train"); G.n.q+=4; STY.sec.step(t)');
    run('let z=G.S.MI,old=z.tx.inc; z.tx.inc-=1; sxAsk(t,0); let it=G.inbox.find(x=>x.id===t.askId), before=sxRes("MI")');
    const click=()=>run(card).match(/onclick="([^"]*'ext'[^"]*)"/)[1];
    const stale=click();
    run('z.tx.inc=old');
    const current=click();
    assert.notEqual(stale,current);
    run(stale);
    assert.ok(run('before===sxRes("MI")&&it.st==="open"'));
    run(current);
    assert.ok(run('Math.abs(before-sxRes("MI")-secM(t.d))<1e-7&&it.st==="done"'));
  });
}

test("the Work Share press feed drops the initial slump reactions at review",()=>{
  const {run}=newGame("MI","D",721);
  run('G.off=1;syncSeat();G.n.q=25; STY.clo.mk("MI",1); indTick(); let t=G.sx.st.find(x=>x.k==="sec"); G.S.MI.res=2000; sxAsk(t,0)');
  assert.ok(run('sxDo(t.id,"share")'));
  const news=run('G.n.q+=4; G.S.MI.ec.ind[t.d.i].d=1.2; STY.sec.step(t); G.sx.pr.filter(x=>x.sid===t.id&&x.q===G.n.q)');
  assert.ok(news.length>1);
  for(const x of news){
    assert.match(x.d,/restored full shifts/);
    assert.doesNotMatch(x.d,/struggling|slow to help/);
  }
});

test("district priorities agree across visits, drafting and a challenger campaign",()=>{
  const {run}=newGame("MI","D",721);
  run('let districts=new Map(distBuild(0,500,"MI").map(d=>[d.nm,d]))');
  assert.equal(run("districts.size"),21);
  assert.ok(run('Array.from(districts.values()).every(d=>{G.me.dst=d;return hoIssues()[0]===districtProfile(d).pri[0]})'));
  for(const site of ["Flint area","East Lansing area","Dearborn area"]){
    run('G.me.dst=districts.get("'+site+'")');
    assert.ok(run('starterIdeas().length>0&&starterIdeas().every(x=>x.near===districtProfile(G.me.dst).pri.includes(x.cat))'),site);
  }
  run('citizenStart("citizen"); let race=buildContest("seat",2028)');
  assert.ok(run('race.miSite===G.me.dst.miSite&&townPlan(race).k===districtProfile(G.me.dst).pri[0]'));
  assert.ok(run('!buildContest("seat",2028,{npc:true}).miSite&&!buildContest("gov",2030).miSite'));
});

test("supplier risk requires a Michigan governor and weak orders, and survives reload",()=>{
  const {run}=newGame("MI","D",721);
  run('let z=G.S.MI.ec.ind[1]; z.m=IND[1][4]; z.d=.95; const supplier=()=>STY.clo.scan().find(x=>x.key==="cloMI1")');
  assert.equal(run("supplier()"),undefined);
  assert.equal(run("G.off=1;syncSeat();z.d=1; supplier()"),undefined);
  assert.equal(run("z.d=.95; let site=G.me.dst0.miSite; delete G.me.dst0.miSite; supplier()"),undefined);
  assert.ok(run('G.me.dst0.miSite=site; let rng=R; supplier() && rng===R'));
  assert.ok(run('let t=supplier().go(); t.d.contractGap>0&&t.d.contractGap<=.3&&t.d.drv==="demand"'));
  assert.match(run("t.why"),/missed order/);
  run('G.S.MI.res=2000; sxAsk(t,0)');
  assert.ok(run('sxDo(t.id,"retain")'));
  assert.ok(run('loadText(JSON.stringify({G,R,v:SAVE_VER}))'));
  assert.ok(run('t=G.sx.st.find(x=>x.id===t.id); t.d.contractGap===.3'));
  assert.ok(run('G.n.q+=3; STY.clo.step(t); Math.abs(t.d.settlement.paid+t.d.settlement.refund-t.d.need)<1e-6'));
});

test("unchanged non-Michigan industry risk still requires the statewide threshold",()=>{
  const {run}=newGame("OH","D",721);
  run('G.off=1;syncSeat();let z=G.S.OH.ec.ind[1]; z.m=IND[1][4]; z.d=.95; const supplier=()=>STY.clo.scan().find(x=>x.key==="cloOH1")');
  assert.equal(run("supplier()"),undefined);
  assert.ok(run('z.m=3; let t=supplier().go(); !t.d.contractGap && !t.why.includes("missed order")'));
});

test("a missed order uses the supplier payroll without inflating employment or weakening the reserve rule",()=>{
  const {run}=newGame("MI","D",721);
  run('G.off=1;syncSeat();let z=G.S.MI.ec.ind[1]; z.m=IND[1][4]; z.d=.95; let firm=sxNewBiz("MI",1); G.sx.biz.filter(b=>b.st==="MI"&&b.ind===1).forEach(b=>b.emp=b===firm?2400:1800)');
  run('let t=STY.clo.scan().find(x=>x.key==="cloMI1").go()');
  assert.equal(run("t.d.jobs"),2400);
  assert.equal(run("firm.emp"),2400);
  assert.equal(run("t.d.need"),45);
  assert.ok(run('G.S.MI.res=134/G.S.MI.pop; sxAskOf(t).opts.find(o=>o.id==="retain").lock'));
  assert.ok(run('G.S.MI.res=136/G.S.MI.pop; sxAsk(t,0); sxDo(t.id,"retain")'));
  assert.ok(run('Math.abs(sxRes("MI")-91)<1e-6'));
});
