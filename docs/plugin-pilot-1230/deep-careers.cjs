"use strict";
// Run with --baseline to record the previous packaged build, then without it
// to check the candidate against those exact seeded careers. No real saves.
const fs = require("node:fs"), path = require("node:path"), assert=require("node:assert/strict");
const {chromium} = require("playwright");
const baseline=process.argv[2]==="--baseline";
const replay=process.argv[2]==="--replay";
const output=path.resolve(__dirname,"../../../Federalis-Deep-QA");
const root=path.resolve(__dirname,baseline||replay?"../../../Federalis-Wide-QA/unpacked/desktop-preview":"../../desktop-preview");
const game=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{testPort:30666,desktop:true});
const cases=[
  ["OH","D",21,"office","comp","first"],
  ["TX","R",7,"office","safe","last"],
  ["PA","D",31,"organizer","up","rotate"],
  ["NE","R",407,"citizen","safe","first"],
  ["CA","D",212,"office","up","rotate"],
  ["FL","R",301,"office","comp","first"],
  ["MI","D",207,"citizen","comp","last"],
  ["GA","R",110,"organizer","safe","rotate"],
  ["VA","D",19,"office","safe","last"],
  ["NY","R",421,"office","up","rotate"],
  ["WI","D",82,"office","comp","first"],
  ["AZ","R",602,"office","safe","last"]
].map(([st,pt,sd,start,se,strategy],i)=>({st,pt,sd,start,se,strategy,ix:(pt==="D"?-1:1)*(20+i*3),age:30+i*2}));
const horizon=24,checkpoints=[8,16];
const reference=path.join(output,"deep-careers-baseline.json");
const report={receipt:game.receipt,mode:baseline?"baseline":replay?"repeatability":"comparison",passed:false,runs:[],errors:[]};
const started=Date.now();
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
    return {cfg,decisions:actions.length,actions,elections,continuedAt:checkpoints,samples};
  }finally{await ctx.close()}
}
(async()=>{
  fs.mkdirSync(output,{recursive:true});
  await game.listen();
  try{
    const browser=await chromium.launch();
    try{
      report.chromium=browser.version();
      for(let i=0;i<cases.length;i+=3){
        const results=await Promise.allSettled(cases.slice(i,i+3).map(c=>career(browser,c)));
        console.log("Careers through",i+results.length,results.map(r=>r.status==="fulfilled"?r.value.cfg.st:r.reason.message));
        for(const r of results)if(r.status==="fulfilled")report.runs.push(r.value);else report.errors.push(String(r.reason.stack||r.reason));
      }
      assert.deepEqual(report.errors,[]);
      assert.equal(report.runs.length,cases.length);
      report.totals={
        quarters:report.runs.length*horizon, saves:report.runs.length*checkpoints.length,
        decisions:report.runs.reduce((n,r)=>n+r.decisions,0),
        elections:report.runs.reduce((n,r)=>n+r.elections.length,0),
        playerContests:report.runs.flatMap(r=>r.elections).filter(e=>e.personal).length
      };
      assert.ok(report.totals.elections>0&&report.totals.playerContests>0);
      if(!baseline){
        const prior=JSON.parse(fs.readFileSync(reference,"utf8"));
        assert.ok(prior.passed,"baseline must pass");
        report.baseline=prior.receipt;
        for(const [i,r] of report.runs.entries())assert.deepEqual(JSON.parse(JSON.stringify(r)),prior.runs[i],"gameplay results changed in "+r.cfg.st);
      }
      report.passed=true;
    }finally{await browser.close()}
  }finally{game.server.close();game.server.closeAllConnections()}
})().catch(e=>{console.error(e);report.failure=e.message;process.exitCode=1}).finally(()=>{
  report.seconds=(Date.now()-started)/1000;
  const file=baseline?reference:replay?path.join(output,"deep-careers-repeatability.json"):path.join(output,"deep-careers-"+game.receipt.hash.slice(0,8)+".json");
  fs.writeFileSync(file,JSON.stringify(report,null,2)+"\n");
  console.log(file, report.passed,report.seconds,report.runs.map(r=>[r.cfg.st,r.decisions,r.samples.at(-1).date]));
});
