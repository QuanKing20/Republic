"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview"),server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47998});
const rows=[],errors=[];
(async()=>{await server.listen();const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{
 for(const [width,height] of [[1280,800],[1920,1080]]){
  const p=await browser.newPage({viewport:{width,height}});p.on("pageerror",e=>errors.push(String(e)));
  try{
   await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
   const k=width===1280?"ss":"ush";await p.evaluate(k=>{newGame({st:"OH",pt:"D",sd:42,nm:"Avery Reed",start:"office",age:48});G.intro=0;MN.on=0;G.n.q++;G.pw=[];pwRecord();G.pw[0].nid=99;G.pw[0].fav=98;G.pw[0].unf=1;G.n.q++;G.camp=buildContest(k,NEXTY());G.run=k;G.camp.ph="gen";G.camp.nom[G.me.p]=G.me;G.camp.nom.R=G.camp.hop.R[0];cs(G.camp,G.me).nid=31;tab="News";PWV=1;render()},k);
   const expected=await p.evaluate(()=>{const s=G.camp.seat;return sn(s.st||G.camp.st)+(G.camp.k==="ss"?" State Senate district ":" U.S. House district ")+s.dist});
   for(const mode of ["original","A","B","C","D"]){
    const data=await p.evaluate(mode=>{Preview.press=mode;PWV=1;render();const main=document.querySelector("main.view");const value=main.querySelector(mode==="original"?".pwc b":mode==="A"||mode==="B"?".mp-facts strong":".ca-facts strong");const section=mode==="original"?[...main.querySelectorAll(".c")].find(e=>e.querySelector("h3")?.textContent.includes("Ballot test:")):main;const votes=[...section.querySelectorAll(mode==="original"?".pwr > b":mode==="A"||mode==="B"?".mp-vote strong":".ca-vote strong")].map(e=>Number(e.textContent.replace("%","")));return {votes,scope:pwRace().scope,visible:main.innerText,value:value?.textContent,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,viewOverflow:main.scrollWidth-main.clientWidth,save:saveText(),rng:R}},mode);
    assert.equal(data.votes.length,3,mode+" each ballot row");assert.equal(data.votes.reduce((a,v)=>a+v,0),100,mode+" balanced display");assert.equal(data.scope,expected);assert(data.visible.includes(expected),mode+" scope shown");assert.equal(data.value,"31%",mode+" estimates not prior poll");assert(data.overflow<=3&&data.viewOverflow<=3,mode+" fit");
    if(mode!=="original"){
      const metric=mode==="A"||mode==="B"?'[data-mp="metric"][data-value="nid"]':'[data-ca="metric"][data-v="nid"]';
      await p.locator(metric).click();assert((await p.locator("main.view").innerText()).includes("Two published readings are needed for a trend."));
    }
    const after=await p.evaluate(()=>({save:saveText(),rng:R}));assert.equal(after.save,data.save);assert.equal(after.rng,data.rng);
    if(process.env.STUDIO_SHOTS){fs.mkdirSync(process.env.STUDIO_SHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.STUDIO_SHOTS,"ch137-poll-display-"+mode+"-"+width+".png")})}
    rows.push({mode,width,height,scope:data.scope,value:data.value,overflow:data.overflow,viewOverflow:data.viewOverflow});
   }

  }finally{await p.close()}
 }
}finally{await browser.close();await new Promise(r=>server.server.close(r))}
assert.deepEqual(errors,[]);assert.equal(rows.length,10);fs.writeFileSync("ch137-poll-display-receipt.json",JSON.stringify({rows,errors,districtScopes:2},null,2));console.log("PASS 10 desktop district scope, exact display total and geometry probes");
})().catch(e=>{console.error(e);server.server.close();process.exitCode=1});
