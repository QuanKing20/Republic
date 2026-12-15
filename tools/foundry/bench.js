"use strict";
const {root,fs,path,cp,git,check}=require("./core");
const tasks=require("../dev/eval/tasks.json").cases;
function bench(arm){
 const start=performance.now(),map=arm==="brief"?require("../dev/brief").briefing:arm==="foundry"?require("./knowledge").brief:null;
 const cases=tasks.map(({id,subject,expected})=>{
  const t=performance.now();let files,text;
  if(map){
   const r=arm==="brief"?map(root,subject,{files:4,maxChars:1700}):map(subject);
   files=r.files;text=r.text;
  }else{
   // Same occurrence ranking as bench-brief. No label or commit message body in queries.
   const terms=subject.toLowerCase().match(/[a-z0-9_$]{2,}/g)||[];
   const scored=fs.readdirSync(path.join(root,"src")).filter(n=>n.endsWith(".js")).sort().map(n=>{
    const data=fs.readFileSync(path.join(root,"src",n),"utf8").toLowerCase();
    return ["src/"+n,terms.reduce((a,x)=>a+data.split(x).length-1,0)];
   });
   files=scored.filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0]);text=files.join("\n");
  }
  const hits=files.filter(f=>expected.includes(f));
  return {id,expected,files,chars:text.length,ms:+(performance.now()-t).toFixed(2),first:files.findIndex(f=>expected.includes(f))+1,
   recall:hits.length/expected.length,precision:hits.length/4,full:+(hits.length===expected.length)};
 });
 const mean=k=>+(cases.reduce((s,v)=>s+v[k],0)/cases.length).toFixed(4);
 return {arm,ms:Math.round(performance.now()-start),peakKiB:process.resourceUsage().maxRSS,
  summary:Object.fromEntries(["chars","recall","precision","full"].map(k=>[k,mean(k)])),cases};
}
function compare(){
 const pinned="bb2565e98630fe09d45a91f805a30e91587cc55d";
 check(git("diff","--name-only",pinned,"--","src","tools/dev","index.html")==="","Benchmark inputs changed");
 return {revision:git("rev-parse","HEAD"),node:process.version,platform:process.platform,attempts:1,
  arms:["literal","brief","foundry"].map(k=>JSON.parse(cp.execFileSync(process.execPath,[__filename,k],{cwd:root,encoding:"utf8"})))};
}
if(require.main===module)console.log(JSON.stringify(bench(process.argv[2])));
module.exports={compare};
