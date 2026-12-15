// Rotate order between rounds. render() itself can force layout. Measure only the cost of a subsequent geometry read separately.
const {chromium}=require("playwright"),path=require("node:path"),{pathToFileURL}=require("node:url");
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu"]});
 try{
  const pages=[],samples={},result={};
  for(const mode of ["original","A","B"]){
   const p=await b.newPage({viewport:{width:1440,height:900},offline:true});
   await p.goto(pathToFileURL(path.resolve("dist/Press/sample.html")).href+"?press="+mode);
   await p.evaluate(async()=>{await document.fonts.ready;void document.body.offsetHeight});
   pages.push([mode,p]);samples[mode]=[];
  }
  for(let i=0;i<6;i++){
   for(const [mode,p] of pages){
    const batch=await p.evaluate(()=>{
     const data=[];
     for(let n=0;n<24;n++){
      const t=performance.now();render();const end=performance.now();void document.body.offsetHeight;
      if(n>=4)data.push([end-t,performance.now()-end,performance.now()-t]);
     }
     return data;
    });
    samples[mode].push(...batch);
   }
   pages.push(pages.shift());
  }
  for(const [mode,rows] of Object.entries(samples)){
   const quant=(col,q)=>+rows.map(x=>x[col]).sort((a,b)=>a-b)[Math.ceil(q*rows.length)-1].toFixed(2);
   result[mode]={n:rows.length,render:quant(0,.5),postRenderLayout:quant(1,.5),total:quant(2,.5),p95:quant(2,.95)};
  }
  // Diagnostic only. Omit one section from the returned markup, never change game state.
  for(const [mode,p] of pages){
   if(mode==="original")continue;
   result[mode].probe=await p.evaluate(()=>{
    const root=document.querySelector(".mp"),html=root.outerHTML,probe={};
    for(const selector of ["full",".mp-index",".mp-wire",".mp-chart",".mp-ballot","figure"]){
     const copy=root.cloneNode(true);
     if(selector!=="full"&&!copy.querySelector(selector))continue;
     copy.querySelector(selector==="full"?".no-such-section":selector)?.remove();
     const markup=copy.outerHTML,times=[];
     for(let i=0;i<45;i++){
      const el=document.querySelector(".mp");
      const t=performance.now();el.outerHTML=markup;void document.body.offsetHeight;
      if(i>=5)times.push(performance.now()-t);
     }
     probe[selector]=+times.sort((a,b)=>a-b)[19].toFixed(2);
    }
    document.querySelector(".mp").outerHTML=html;
    return probe;
   });
  }
  console.log(JSON.stringify(result,null,2));
 }finally{await b.close()}
})();
