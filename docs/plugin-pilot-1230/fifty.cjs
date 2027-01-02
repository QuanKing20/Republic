"use strict";
// Run with --baseline to record the previous packaged build, then without it
// to check the candidate against those exact seeded careers. No real saves.
const fs = require("node:fs"), path = require("node:path"), assert=require("node:assert/strict");
const {chromium} = require("playwright");
const baseline=process.argv[2]==="--baseline";
const replay=process.argv[2]==="--replay";
const output=path.resolve(__dirname,"../../../Federalis-Fifty-QA");
const root=path.resolve(__dirname,baseline||replay?"../../../Federalis-Deep-QA/unpacked/desktop-preview":"../../desktop-preview");
const game=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{testPort:30693,desktop:true});
// Each state gets one incumbent and one grassroots path. Alternate parties
// across starts to avoid testing incumbency with just one party.
const states="AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
assert.equal(new Set(states).size,50);
const cases=states.flatMap((st,i)=>["D","R"].map((pt,j)=>{
  const k=i*2+j;
  return {st,pt,sd:13001+k,start:i%2===j?"office":i%4<2?"organizer":"citizen",
    se:["safe","comp","up"][k%3],strategy:["first","last","rotate"][(k+Math.floor(i/3))%3],
    ix:(pt==="D"?-1:1)*(15+(k*7)%50),age:26+(k*5)%43};
}));
const horizon=8,checkpoints=[4];
const reference=path.join(output,"fifty-baseline.json");
const report={receipt:game.receipt,mode:baseline?"baseline":replay?"repeatability":"comparison",passed:false,runs:[],errors:[]};
const started=Date.now();
// One row per path, for filtering and comparing runs without parsing JSON.
// All columns are fixed identifiers, enum values or numeric simulation outputs.
function writeTable(file,report){
  const rows=[["inventory","reference","state","party","seed","start","district","strategy","age","ideology",
    "quarters","saves","resolved_decisions","election_nights","player_contests","player_wins",
    "opening_office","closing_office","final_laws","final_cash","home_unemployment_pct","population_millions"]];
  for(const {cfg,samples,continuedAt,decisions,elections} of report.runs){
    const end=samples.at(-1),races=elections.filter(e=>e.personal);
    rows.push([report.receipt.hash,report.baseline?.hash||"",cfg.st,cfg.pt,cfg.sd,cfg.start,cfg.se,cfg.strategy,
      cfg.age,cfg.ix,end.quarter,continuedAt.length,decisions,elections.length,races.length,
      races.filter(e=>e.winner==="Alex Field").length,samples[0].office,end.office,end.laws,end.cash,
      end.homeUnemployment,end.homePopulation]);
  }
  fs.writeFileSync(file.replace(/\.json$/,".csv"),rows.map(row=>row.join(",")).join("\n")+"\n");
}
async function career(browser,cfg){
  const ctx=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  try{
    const p=await ctx.newPage();
    p.setDefaultTimeout(25000);
    p.on("pageerror",e=>report.errors.push(cfg.st+": "+e.message));
    p.on("response",res=>{if(res.status()>=400)report.errors.push(cfg.st+": "+res.status()+" "+new URL(res.url()).pathname)});
    const ready=()=>p.waitForFunction(()=>typeof SB!=="undefined"&&SB.ready&&!SB.busy&&MN.on);
    await p.goto(game.origin);
    await ready();
    await p.evaluate(cfg=>{
      MN.on=0;startFresh();newGame({...cfg,nm:"Alex Field",bg:"teacher",pri:["edu","hlt"]});G.intro=0;
    },cfg);
    const snapshot=()=>p.evaluate(()=>({
      quarter:G.n.q,date:dt(),state:G.home,party:G.me.p,office:G.off,randomState:R,
      cash:G.cash,liveBills:G.bills.length,laws:G.laws.length,inflation:G.n.inf,
      unemployment:G.n.u,policyRate:G.n.r,growth:G.n.gg,
      held:["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length+Number(!!G.gov?.P)+Number(!!G.prs?.P),
      billIds:new Set(G.bills.map(b=>b.id)).size,
      homeUnemployment:G.S[G.home].u,homePopulation:G.S[G.home].pop,
      invalidStates:Object.keys(G.S).filter(st=>{const x=G.S[st];return !Number.isFinite(x.pop)||x.pop<=0||!Number.isFinite(x.u)||x.u<0||x.u>100}),
      election:G.en&&!G.en.none&&!G.en.seen?{year:G.en.yr,kind:G.en.k,party:G.en.wp,winner:G.en.w,
        personal:!!G.en.pl,pct:G.en.fr.at(-1)?.pct,share:G.en.myShare??null}:null
    }));
    const samples=[await snapshot()];
    assert.equal(samples[0].party,cfg.pt);
    assert.equal(samples[0].office,cfg.start==="office"?0:-1);
    const actions=[],elections=[];
    for(let q=1;q<=horizon;q++){
      const action=await p.evaluate(strategy=>{
        if(G.en&&!G.en.seen)enClose();
        const item=openI().find(it=>it.opts?.length&&!["run","camp"].includes(it.k));
        let choice=null;
        if(item){
          const idx=strategy==="last"?item.opts.length-1:strategy==="rotate"?(G.n.q+1)%item.opts.length:0;
          choice={quarter:G.n.q,kind:item.k,option:item.opts[idx].id};
          inboxAct(item.id,choice.option);
          choice.resolved=item.st==="done";
        }
        tick(1);
        return choice;
      },cfg.strategy);
      if(action)actions.push(action);
      const sample=await snapshot();
      assert.equal(sample.quarter,q);
      assert.equal(sample.state,cfg.st);
      for(const field of ["cash","office","randomState","liveBills","laws","inflation","unemployment","policyRate","growth"])
        assert.ok(Number.isFinite(sample[field]),cfg.st+" "+q+" "+field);
      samples.push(sample);
      assert.ok(sample.cash>=0&&sample.held<=1,cfg.st+" invalid balance or concurrent offices");
      assert.deepEqual(sample.invalidStates,[],cfg.st+" invalid state data at "+q);
      assert.equal(sample.billIds,sample.liveBills,"duplicate active bill ID");
      assert.ok(sample.unemployment>=0&&sample.unemployment<=100);
      if(sample.election){
        const e=sample.election;
        assert.ok(e.winner&&e.party&&e.pct===100,"incomplete final election return: "+JSON.stringify(e));
        assert.ok(e.share===null||Number.isFinite(e.share)&&e.share>=0&&e.share<=100);
        elections.push({quarter:q,...e});
      }
      if(checkpoints.includes(q)){
        await p.waitForFunction(()=>!SB.pending&&!SB.busy);
        assert.ok(await p.evaluate(async()=>!!(await sv("A",1))),cfg.st+" save failed");
        await p.waitForFunction(()=>!SB.pending&&!SB.busy);
        await p.reload();await ready();
        await p.getByRole("button",{name:/^Continue/}).click();
        await p.waitForFunction(()=>G&&!MN.on&&!SB.busy);
        assert.deepEqual(await snapshot(),sample,cfg.st+" changed after Continue");
      }
    }
    return {cfg,decisions:actions.filter(a=>a.resolved).length,actions,elections,continuedAt:checkpoints,samples};
  }finally{await ctx.close()}
}
(async()=>{
  fs.mkdirSync(output,{recursive:true});
  await game.listen();
  try{
    const browser=await chromium.launch();
    try{
      report.chromium=browser.version();
      const workers=5;
      for(let i=0;i<cases.length;i+=workers){
        const results=await Promise.allSettled(cases.slice(i,i+workers).map(c=>career(browser,c)));
        console.log("Careers through",i+results.length,results.map(r=>r.status==="fulfilled"?r.value.cfg.st+r.value.cfg.pt:r.reason.message));
        for(const r of results)if(r.status==="fulfilled")report.runs.push(r.value);else report.errors.push(String(r.reason.stack||r.reason));
      }
      assert.deepEqual(report.errors,[]);
      assert.equal(report.runs.length,cases.length);
      report.totals={
        states:new Set(report.runs.map(r=>r.cfg.st)).size,careers:report.runs.length,
        quarters:report.runs.length*horizon, saves:report.runs.length*checkpoints.length,
        decisions:report.runs.reduce((n,r)=>n+r.decisions,0),
        elections:report.runs.reduce((n,r)=>n+r.elections.length,0),
        playerContests:report.runs.flatMap(r=>r.elections).filter(e=>e.personal).length
      };
      assert.equal(report.totals.states,50);
      assert.ok(report.totals.decisions>0);
      assert.ok(report.totals.elections>0&&report.totals.playerContests>0);
      if(!baseline){
        const prior=JSON.parse(fs.readFileSync(reference,"utf8"));
        assert.ok(prior.passed,"baseline must pass");
        assert.equal(prior.runs.length,report.runs.length);
        report.baseline=prior.receipt;
        for(const [i,r] of report.runs.entries())assert.deepEqual(JSON.parse(JSON.stringify(r)),prior.runs[i],"gameplay results changed in "+r.cfg.st+r.cfg.pt);
      }
      report.passed=true;
    }finally{await browser.close()}
  }finally{game.server.close();game.server.closeAllConnections()}
})().catch(e=>{console.error(e);report.failure=e.message;process.exitCode=1}).finally(()=>{
  report.seconds=(Date.now()-started)/1000;
  const file=baseline?reference:replay?path.join(output,"fifty-repeatability.json"):path.join(output,"fifty-"+game.receipt.hash.slice(0,8)+".json");
  fs.writeFileSync(file,JSON.stringify(report,null,2)+"\n");
  if(report.passed)writeTable(file,report);
  console.log(file, report.passed,report.seconds,report.totals);
});
