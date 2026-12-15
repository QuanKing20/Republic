// Interleaved runs on one browser and a single shared frozen save (Elections, Press and Legislature).
const fs=require("fs"),path=require("path"),{pathToFileURL}=require("url");
(async()=>{
 const b=await require("playwright").chromium.launch({args:["--disable-gpu"]});
 try{
  const cases=[],out={};
  for(const look of ["original","ink","studio","dusk"]){
   const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
   await p.goto(pathToFileURL(path.resolve("dist/Comparison/Game/index.html")).href+"?look="+look);
   await p.evaluate(t=>{if(!loadText(t))throw Error("import");MN.on=0;render()},fs.readFileSync(process.env.LEGACY,"utf8"));
   cases.push({look,p});
  }
  for(let i=0;i<4;i++){
   for(const {look,p} of cases){
    const data=await p.evaluate(()=>{
     const result={};
     const state=saveText();
     for(const k of [["Elections","Elections"],["News","Press"],["Legislature","Legislature"]]){
      tab=k[0];render();const rows=[];
      for(let j=0;j<17;j++){
       const t=performance.now();render();void document.body.offsetHeight;
       if(j>=4)rows.push(performance.now()-t);
      }
      result[k[1]]=rows;
     }
     if(saveText()!==state)throw Error("changed save");
     return result;
    });
    for(const [k,samples] of Object.entries(data))(out[look+k]??=[]).push(...samples);
   }
   cases.push(cases.shift());
  }
  for(const [k,v] of Object.entries(out)){
   v.sort((a,b)=>a-b);out[k]={n:v.length,median:+v[26].toFixed(2),p95:+v[49].toFixed(2)};
  }
  if(process.env.LOG)fs.writeFileSync(process.env.LOG,JSON.stringify(out,null,2)+"\n");
  console.log(JSON.stringify(out,null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
