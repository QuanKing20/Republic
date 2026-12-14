"use strict";
const fs=require("node:fs"),path=require("node:path"),{pathToFileURL}=require("node:url");
const {chromium}=require("playwright");
async function measure(){
  const code=fs.readFileSync(path.resolve(process.argv[2],"src/pack.js"),"utf8");
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--disable-gpu"]});
  const rows=[];
  try {
    for(const [st,pt,sd] of [["PA","D",8],["NE","R",1]]){
      const page=await browser.newPage({viewport:{width:1440,height:900}});
      await page.goto(pathToFileURL(path.resolve("dist/Republic/index.html")).href);
      await page.addScriptTag({content:"window.pilot=(()=>{"+code+"\nreturn {packText,unpackText}})()"});
      await page.evaluate(opts=>{
        newGame(opts);G.intro=0;tab="Office";render();
        window.stock={packText,unpackText};
      },{st,pt,sd,nm:"Profile Tester",ix:pt==="D"?-40:40,start:"office",se:"comp",pri:["edu","hlt"]});
      for(let q=1;q<=200;q++){
        const row=await page.evaluate(({st,q})=>{
          window.packText=stock.packText;
          tick(1);
          if(G.n.q!==q)throw Error("stalled at "+q);
          const r={st,q},check=q===1||q%20===0;
          const expected=check?saveText():null;
          for(const key of q%2?["stock","pilot"]:["pilot","stock"]){
            window.packText=window[key].packText;
            const t=performance.now(),ok=sv("A",1),elapsed=performance.now()-t;
            const raw=slotRaw("A");
            if(!ok||!raw)throw Error("save failed");
            r[key]=[+elapsed.toFixed(2),raw.length];
            if(key==="stock")r.packed=isPacked(raw);
            if(check){
              if(isPacked(raw)!==(expected.length>=SAVE_PACK_AT)||
                 window[key==="stock"?"pilot":"stock"].unpackText(raw)!==expected)throw Error("decode mismatch");
              r.crossRead=true;
            }
          }
          window.packText=stock.packText;
          G.intro=0;if(G.en)G.en.seen=1;G.mm=[];render();
          return r;
        },{st,q});
        rows.push(row);
        if(q%20===0)console.error(st,q);
      }
      await page.close();
    }
    console.log(JSON.stringify({browser:browser.version(),units:["ms","stored JS code units"],rows}));
  }finally{await browser.close()}
}
measure().catch(e=>{console.error(e);process.exitCode=1});
