const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../desktop-preview');(async()=>{
const app=require(root+'/tools/runtime-profile/launch.cjs').start(root,{desktop:true,testPort:49363});await app.listen();const b=await chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||undefined,args:['--no-sandbox']});try{
for(const [width,height,ts] of [[1440,900,100],[1280,720,125],[1024,576,100]]){
const p=await b.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(app.url);
await p.evaluate(ts=>{newGame({st:"OH",pt:"D",sd:45123,ix:-40,se:"comp",nm:"Poll QA",start:"office",pri:["edu","hlt"]});MN.on=0;G.intro=0;G.inbox=[];const r=pwRace();G.n.q+=4;const q=G.n.q,mk=(q,you,opp,other,und)=>({q,p:0,n:400,moe:4.9,nid:65,fav:35,unf:30,job:51,you,opp,und,k:r.k,rk:r.rk,yr:r.yr,ph:r.ph,sc:r.scope,f:[["Poll QA","D",you,1],["Main rival","R",opp],["Leading rival","I",other]]});G.pw=[mk(q-2,29,20,45,6),mk(q-1,99,20,45,5),mk(q,30,20,45,5)];stSet("ts",ts,true);},ts);
for(const mode of ['A','B','C','D']){
await p.evaluate(m=>{Preview.press=m;PWV=1;tab="News";render()},mode);
const kind=mode==='A'||mode==='B'?'mp':'ca',v=kind==='mp'?'data-value':'data-v';
for(const section of ['detail','records','overview']){
await p.locator('[data-'+kind+'="section"]['+v+'="'+section+'"]').first().click();
const result=await p.evaluate(()=>{const m=document.querySelector('main.view');return {over:m.scrollWidth-m.clientWidth,body:m.innerText.includes('Leading rival'),bad:document.documentElement.scrollWidth-innerWidth};});
assert.ok(result.body,mode+' '+section+' candidate vanished');assert.equal(result.bad,0);assert.equal(result.over,0);
if(section==='detail'){assert.match(await p.locator('main.view').innerText(),/Multiple candidates: no two-candidate race rating/);assert.doesNotMatch(await p.locator('main.view').innerText(),/Race rating: Safe/);}
console.log(width,height,ts,mode,section,'OK')
}}
assert.deepEqual(errors,[]);await p.close();}
}finally{await b.close();app.server.close();app.server.closeAllConnections()}})().catch(e=>{console.error(e);process.exitCode=1})
