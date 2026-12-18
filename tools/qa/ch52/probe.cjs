const path=require("path"),{pathToFileURL}=require("url"),{chromium}=require("playwright"),{boot}=require("./fixture.cjs");
(async()=>{const b=await chromium.launch({args:["--disable-gpu"]});const p=await(await b.newContext({viewport:{width:1440,height:900},offline:true})).newPage();
p.on("pageerror",e=>console.log("ERR",e.message));
await p.goto(pathToFileURL(path.resolve(process.argv[2],"index.html")).href+"?look=dusk&theme=foundation");await p.waitForTimeout(400);
await p.evaluate(s=>(0,eval)("(function(){"+s+"})")(),boot(process.argv[3]||"office",process.argv[4]==="dense"));
for(const t of ["Laws","Justice","Courts"]){await p.evaluate(t=>{tab=t;JSUB="st";CTV="F";render()},t);await p.waitForTimeout(300);
 console.log(t,await p.evaluate(()=>{const v=document.querySelector("main.view");return JSON.stringify({len:v.innerText.length,cls:[...v.querySelectorAll("section,div.c,div.doc")].slice(0,40).map(e=>e.className).join("|")})}));}
console.log(await p.evaluate(()=>JSON.stringify({laws:G.S[G.home].laws.length,cases:G.ct&&G.ct.cs.length,off:G.off,tabs:TABS.map(t=>t[0])})));
await b.close()})();
