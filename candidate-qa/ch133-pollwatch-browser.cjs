"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview"),server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47997});
const rows=[],errors=[],stage=path.join(__dirname,"../tools/combined/ch133-age-corrections");
(async()=>{await server.listen();const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{
 for(const [width,height] of [[1280,800],[1920,1080]]){
  const p=await browser.newPage({viewport:{width,height}});p.on("pageerror",e=>errors.push(String(e)));
  try{
   await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
   await p.evaluate(()=>{newGame({st:"OH",pt:"D",sd:42,nm:"Avery Reed",start:"office",age:48});G.intro=0;MN.on=0;G.n.q++;G.pw=[];pwRecord();G.pw[0].nid=99;G.pw[0].fav=98;G.pw[0].unf=1;G.n.q++;G.camp=buildContest("pres",NEXTY());G.run="pres";G.camp.ph="gen";G.camp.nom[G.me.p]=G.me;G.camp.nom.R=G.camp.hop.R[0];cs(G.camp,G.me).nid=31;tab="News";PWV=1;render()});
   for(const mode of ["original","A","B","C","D"]){
    const data=await p.evaluate(mode=>{Preview.press=mode;PWV=1;render();const main=document.querySelector("main.view");const value=main.querySelector(mode==="original"?".pwc b":mode==="A"||mode==="B"?".mp-facts strong":".ca-facts strong");return {value:value?.textContent,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,viewOverflow:main.scrollWidth-main.clientWidth,save:saveText(),rng:R}},mode);
    assert.equal(data.value,"31%",mode+" estimates not prior poll");assert(data.overflow<=3&&data.viewOverflow<=3,mode+" fit");
    if(mode!=="original"){
      const metric=mode==="A"||mode==="B"?'[data-mp="metric"][data-value="nid"]':'[data-ca="metric"][data-v="nid"]';
      await p.locator(metric).click();assert((await p.locator("main.view").innerText()).includes("Two published readings are needed for a trend."));
    }
    const after=await p.evaluate(()=>({save:saveText(),rng:R}));assert.equal(after.save,data.save);assert.equal(after.rng,data.rng);
    if(process.env.STUDIO_SHOTS){fs.mkdirSync(process.env.STUDIO_SHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.STUDIO_SHOTS,"ch133-pollwatch-"+mode+"-"+width+".png")})}
    rows.push({mode,width,height,value:data.value,overflow:data.overflow,viewOverflow:data.viewOverflow});
   }
   if(width===1280)for(const {file} of JSON.parse(fs.readFileSync(path.join(stage,"manifest.json"))).proposals){
    const dims=await p.evaluate(async b64=>{const im=new Image();im.src="data:image/webp;base64,"+b64;await im.decode();return [im.naturalWidth,im.naturalHeight]},fs.readFileSync(path.join(stage,file)).toString("base64"));
    assert.deepEqual(dims,[1120,1400],file);
   }
  }finally{await p.close()}
 }
}finally{await browser.close();await new Promise(r=>server.server.close(r))}
assert.deepEqual(errors,[]);assert.equal(rows.length,10);fs.writeFileSync("ch133-pollwatch-receipt.json",JSON.stringify({rows,errors,stageDecoded:3},null,2));console.log("PASS 10 desktop presentation/geometry probes, three staged WebP decodes");
})().catch(e=>{console.error(e);server.server.close();process.exitCode=1});
