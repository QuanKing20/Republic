"use strict";
// Desktop-only strict-launcher test. No actual career saves are touched.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright-core");
const root=fs.realpathSync(path.resolve(__dirname,"../desktop-preview"));
const start=require(root+"/tools/runtime-profile/launch.cjs").start;
const before=process.argv.includes("--baseline");
const out=process.env.POLL_SHOTS;
(async()=>{
 const app=start(root,{desktop:true,testPort:49359});await app.listen();
 const browser=await chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"]});
 try {
  for(const viewport of [{width:1440,height:900},{width:1024,height:576}]){
   const p=await browser.newPage({viewport}),errors=[];
   p.on("pageerror",e=>errors.push(e.message));p.on("response",r=>{if(r.status()>=400)errors.push(r.status()+" "+r.url())});
   await p.goto(app.url);await p.waitForFunction(()=>typeof newGame==="function");
   const result=await p.evaluate(()=>{
    newGame({st:"OH",pt:"D",sd:45123,ix:-40,se:"comp",nm:"Poll QA",start:"office",pri:["edu","hlt"]});
    MN.on=0;G.intro=0;G.inbox=[];G.n.q+=4;
    const race=pwRace(), mk=(q,f,und,you,opp)=>({q,p:0,n:400,moe:4.9,nid:65,fav:35,unf:30,job:51,you,opp,und,k:race.k,rk:race.rk,yr:race.yr,ph:race.ph,sc:race.scope,f,accounting:1});
    const multi=mk(G.n.q,[["Poll QA","D",30,1],["Main rival","R",20],["Leading rival","I",45]],5,30,20);
    const two=mk(G.n.q,[["Poll QA","D",55,1],["Main rival","R",35]],10,55,35);
    const invalid=mk(G.n.q-1,[["Poll QA","D",99,1],["Main rival","R",20]],5,99,20); delete invalid.accounting;
    window.__pollFixture={multi,two,invalid,multi2:{...multi,q:multi.q-2,you:29,f:[["Poll QA","D",29,1],["Main rival","R",20],["Leading rival","I",45]],und:6}};
    const before=JSON.stringify(G),rng=R;
    const rating=pwRating([multi]),twoRating=pwRating([two]),mixed=pwRating([two,multi]);
    const stack=pwStack([[33.4,"red","A"],[33.3,"blue","B"],[33.3,"gray","C"]]);
    const old=()=>Object.keys(CATS).map(k=>{const mail=(G.con||[]).filter(c=>c.iss==k).length,sal=(G.sal||{})[k]||0,laws=(G.me.acc||[]).filter(x=>x.iss&&x.iss.includes(k)).length;return{k,v:mail+sal*2+(G.plat||[]).includes(k)*.5,mail,laws,plat:(G.plat||[]).includes(k)}}).sort((x,y)=>y.v-x.v);
    const canon=a=>JSON.stringify(a.map(x=>[x.k,x.v,x.mail,x.laws,x.plat]));
    const equal=typeof pwIssueRows==="function"?canon(old())===canon(pwIssueRows()):null;
    const readonly=before===JSON.stringify(G)&&rng===R;
    const originalCon=G.con,originalAcc=G.me.acc,keys=Object.keys(CATS);
    G.con=Array.from({length:1500},(_,i)=>({iss:keys[i%keys.length]}));
    G.me.acc=Array.from({length:400},(_,i)=>({iss:[keys[i%keys.length],keys[i%keys.length],keys[(i+3)%keys.length]]}));
    G.me.acc.push({iss:"edu"},{iss:["not-a-category"]},{});
    const benchEqual=typeof pwIssueRows==="function"?canon(old())===canon(pwIssueRows()):null, samples=[];
    if(typeof pwIssueRows==="function"){
     const batch=fn=>{const t=performance.now();let sum=0;for(let i=0;i<250;i++)sum+=fn()[0].v;return {ms:performance.now()-t,sum}};
     for(let i=0;i<7;i++){const [a,b]=i%2?[batch(pwIssueRows),batch(old)]:[batch(old),batch(pwIssueRows)];samples.push(i%2?[b,a]:[a,b]);}
    }
    G.con=originalCon;G.me.acc=originalAcc;
    G.pw=[window.__pollFixture.multi2,invalid,multi];PWV=1;tab="News";Preview.press="A";render();
    return {rating,twoRating,mixed,stack,equal,benchEqual,readonly,samples};
   });
   if(before){console.log("BASELINE",JSON.stringify({viewport,rating:result.rating,stack:result.stack}));assert.equal(result.rating.w,"Safe");assert.match(result.stack,/A 33%, B 33%, C 33%/);await p.close();continue;}
   assert.equal(result.rating,null);assert.equal(result.mixed,null);assert.equal(result.twoRating.w,"Safe");
   assert.match(result.stack,/A 34%, B 33%, C 33%/);
   assert.ok(result.equal&&result.benchEqual&&result.readonly);
   const med=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
   assert.ok(result.samples.every(([a,b])=>a.sum===b.sum));
   const metrics={old:med(result.samples.map(x=>x[0].ms)),new:med(result.samples.map(x=>x[1].ms))};
   const tests=[];
   for(const mode of ["A","B","C","D","original"]){
    await p.evaluate(m=>{Preview.press=m;PWV=1;tab="News";render()},mode);
    if(mode!=="original"){
     const sel=mode==="A"||mode==="B"?'[data-mp="metric"][data-value="you"]':'[data-ca="metric"][data-v="you"]';
     await p.locator(sel).first().click();
     const chart=mode==="A"||mode==="B"?".mp-chart":".ca-chart";
     const svg=p.locator(chart+" svg").first();await svg.waitFor();
     assert.equal(await svg.locator("circle").count(),4,"only two valid observations per series "+mode);
     assert.equal(await svg.locator("g line").count(),0,"invalid poll must break trend "+mode);
     assert.doesNotMatch(await svg.innerHTML(),/99%/);
    }
    const body=await p.locator("main.view").innerText();assert.match(body,/Multiple candidates: no two-candidate race rating/);
    const standing=p.locator(".pw-standing").first();assert.match(await standing.innerText(),/15 points behind/);assert.match(await standing.innerText(),/Top rival 45%/);
    assert.doesNotMatch(body,/Safe you|Race rating: Safe/);assert.match(body,/Leading rival/);
    const bounds=await p.evaluate(()=>({doc:document.documentElement.scrollWidth,view:innerWidth,main:document.querySelector("main.view").scrollWidth,mainWidth:document.querySelector("main.view").clientWidth}));
    assert.ok(bounds.doc<=bounds.view+1,JSON.stringify(bounds));
    assert.ok(bounds.main<=bounds.mainWidth+1,mode+" "+JSON.stringify(bounds));
    if(out){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,viewport.width+"-"+mode+".png")});}
    tests.push({mode,bounds});
   }
   await p.evaluate(()=>{G.pw=[window.__pollFixture.two];Preview.press="A";PWV=1;render()});
   assert.match(await p.locator(".mp-rating").innerText(),/Safe you/);
   assert.deepEqual(errors,[]);console.log("PASS",JSON.stringify({viewport,metrics,tests,readonly:result.readonly,errors}));await p.close();
  }
 }finally{await browser.close();app.server.close();app.server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
