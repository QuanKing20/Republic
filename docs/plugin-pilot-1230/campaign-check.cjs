"use strict";
// Run with --baseline to record the previous packaged build, then without it
// to check the candidate against those exact seeded careers. No real saves.
const fs = require("node:fs"), path = require("node:path"), assert=require("node:assert/strict");
const {chromium} = require("playwright");
const baseline=process.argv[2]==="--baseline";
const replay=process.argv[2]==="--replay";
const output=path.resolve(__dirname,"../../../Federalis-Wide-QA");
const root=path.resolve(__dirname,baseline||replay?"../../../Three-Tracks-QA/extracted/desktop-preview":"../../desktop-preview");
const game=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{testPort:30666,desktop:true});
const cases=[
  {st:"OH",pt:"D",sd:21,start:"office",ix:-40},
  {st:"TX",pt:"R",sd:7,start:"office",ix:40},
  {st:"PA",pt:"D",sd:31,start:"organizer",ix:-15},
  {st:"NE",pt:"R",sd:407,start:"citizen",ix:15}
];
const reference=path.join(output,"campaign-baseline.json");
const report={receipt:game.receipt,mode:baseline?"baseline":replay?"repeatability":"comparison",passed:false,runs:[],errors:[]};
const started=Date.now();
async function career(browser,cfg){
  const ctx=await browser.newContext({viewport:{width:1280,height:720}});
  try{
    const p=await ctx.newPage();
    p.setDefaultTimeout(25000);
    p.on("pageerror",e=>report.errors.push(cfg.st+": "+e.message));
    p.on("response",res=>{if(res.status()>=400)report.errors.push(cfg.st+": "+res.status()+" "+new URL(res.url()).pathname)});
    const ready=()=>p.waitForFunction(()=>typeof SB!=="undefined"&&SB.ready&&!SB.busy&&MN.on);
    await p.goto(game.origin);
    await ready();
    await p.evaluate(cfg=>{
      MN.on=0;startFresh();newGame({...cfg,age:40,se:"comp",nm:"Alex Field",bg:"teacher",pri:["edu","hlt"]});G.intro=0;
    },cfg);
    const snapshot=()=>p.evaluate(()=>({
      quarter:G.n.q,date:dt(),state:G.home,party:G.me.p,office:G.off,randomState:R,
      cash:G.cash,liveBills:G.bills.length,laws:G.laws.length,inflation:G.n.inf,
      unemployment:G.n.u,policyRate:G.n.r,growth:G.n.gg
    }));
    const samples=[await snapshot()];
    let decisions=0;
    for(let q=1;q<=16;q++){
      decisions+=await p.evaluate(()=>{
        if(G.en)enClose();
        const item=openI().find(it=>it.opts?.length&&!["run","camp"].includes(it.k));
        if(item)inboxAct(item.id,item.opts[0].id);
        tick(1);
        return item?1:0;
      });
      const sample=await snapshot();
      assert.equal(sample.quarter,q);
      assert.equal(sample.state,cfg.st);
      for(const field of ["cash","office","randomState","liveBills","laws","inflation","unemployment","policyRate","growth"])
        assert.ok(Number.isFinite(sample[field]),cfg.st+" "+q+" "+field);
      samples.push(sample);
      if(q===8){
        await p.waitForFunction(()=>!SB.pending&&!SB.busy);
        assert.ok(await p.evaluate(async()=>!!(await sv("A",1))),cfg.st+" save failed");
        await p.waitForFunction(()=>!SB.pending&&!SB.busy);
        await p.reload();await ready();
        await p.getByRole("button",{name:/^Continue/}).click();
        await p.waitForFunction(()=>G&&!MN.on&&!SB.busy);
        assert.deepEqual(await snapshot(),sample,cfg.st+" changed after Continue");
      }
    }
    return {cfg,decisions,continuedAt:8,samples};
  }finally{await ctx.close()}
}
(async()=>{
  fs.mkdirSync(output,{recursive:true});
  await game.listen();
  try{
    const browser=await chromium.launch();
    try{
      report.chromium=browser.version();
      for(let i=0;i<cases.length;i+=2){
        const results=await Promise.allSettled(cases.slice(i,i+2).map(c=>career(browser,c)));
        for(const r of results)if(r.status==="fulfilled")report.runs.push(r.value);else report.errors.push(String(r.reason.stack||r.reason));
      }
      assert.deepEqual(report.errors,[]);
      assert.equal(report.runs.length,cases.length);
      if(!baseline){
        const prior=JSON.parse(fs.readFileSync(reference,"utf8"));
        assert.ok(prior.passed,"baseline must pass");
        report.baseline=prior.receipt;
        assert.deepEqual(report.runs,prior.runs,"gameplay results changed from baseline");
      }
      report.passed=true;
    }finally{await browser.close()}
  }finally{game.server.close();game.server.closeAllConnections()}
})().catch(e=>{console.error(e);report.failure=e.message;process.exitCode=1}).finally(()=>{
  report.seconds=(Date.now()-started)/1000;
  const file=baseline?reference:replay?path.join(output,"campaign-repeatability.json"):path.join(output,"campaign-"+game.receipt.hash.slice(0,8)+".json");
  fs.writeFileSync(file,JSON.stringify(report,null,2)+"\n");
  console.log(file, report.passed,report.seconds,report.runs.map(r=>[r.cfg.st,r.decisions,r.samples.at(-1).date]));
});
