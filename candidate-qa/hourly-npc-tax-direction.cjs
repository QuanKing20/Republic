"use strict";
// Run: node candidate-qa/hourly-npc-tax-direction.cjs desktop-preview
// Controlled two-state seeded legislative careers; fiscal aggregates deliberately set to trigger NPC policy.
function run(read){
 const src=["util","pack","data","helpers","parser","policy","economy","econ","fiscal"].map(m=>read(m+".js")).join("\n;\n");
 return new Function(src+"\n"+(function suite(){
const results=[],controls=[],metrics=[];
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function check(name,fn){try{if(!fn())throw Error("assertion failed");results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}}
function fixture(home,p,seed,high,rates){
 R=seed;G={home,off:0,me:{id:0,p,P:1},n:{q:4,pp:p,mood:0},S:{},lid:1,ld:{USH:{maj:p},USS:{maj:p}},news:[],F:{dfx:1,ndx:1,dpt:high?150:60,def:high?8:1,deals:0,rev:{tot:10},gdp:100}};
 for(const [i,st] of ["OH","TX"].entries()){G.S[st]=mk(RAW.split(",").find(a=>a.startsWith(st+":")));Object.assign(G.S[st].ftx,rates[i])}R=seed;
}
const rates=()=>Object.values(G.S).map(s=>[s.ftx.inc,s.ftx.corp,s.ftx.pay]),headline=()=>G.news.map(x=>x.h),body=()=>G.news.map(x=>x.b).join(" "),snap=()=>JSON.stringify({G,R});
const same=(a,b)=>Math.abs(a-b)<1e-9;
for(const [home,p] of [["OH","D"],["TX","R"]]){
 check(home+" low-rate tax cut cannot raise income tax",()=>{fixture(home,p,4,false,[{inc:2},{inc:0}]);const pre=rates();fedPolitics();metrics.push({home,case:"low debt",before:pre,after:rates(),R});return eq(rates(),pre)&&!headline().includes("Tax cut passes on a smaller deficit")});
 check(home+" mixed low/ordinary rates respect actual cut",()=>{fixture(home,p,4,false,[{inc:2},{inc:12}]);fedPolitics();return rates()[0][0]===2&&same(rates()[1][0],11.6)&&headline().includes("Tax cut passes on a smaller deficit")});
 check(home+" ordinary low-debt rate and budget policy unchanged",()=>{fixture(home,p,4,false,[{inc:12},{inc:15}]);fedPolitics();controls.push(snap());return same(rates()[0][0],11.6)&&same(rates()[1][0],14.6)&&headline().includes("Tax cut passes on a smaller deficit")});
 check(home+" deficit deal cannot lower above-band taxes",()=>{fixture(home,p,1,true,[{inc:55,corp:55,pay:40},{inc:60,corp:60,pay:45}]);const pre=rates();fedPolitics();metrics.push({home,case:"deficit deal",before:pre,after:rates(),R});return eq(rates(),pre)&&G.F.deals===1&&G.F.dfx<1&&G.F.ndx<1&&!body().includes("higher taxes")});
 check(home+" mixed deficit deal preserves high rates and raises ordinary rates",()=>{fixture(home,p,1,true,[{inc:55,corp:20,pay:40},{inc:15,corp:55,pay:20}]);const pre=rates();fedPolitics();const post=rates();return post[0][0]===55&&post[0][1]>pre[0][1]&&post[0][2]===40&&post[1][0]>pre[1][0]&&post[1][1]===55&&post[1][2]>pre[1][2]&&body().includes("higher taxes")});
 check(home+" ordinary deficit deal stays unchanged",()=>{fixture(home,p,1,true,[{inc:15,corp:20,pay:20},{inc:18,corp:24,pay:21}]);fedPolitics();controls.push(snap());return G.F.deals===1&&rates()[0][0]>15&&rates()[0][1]>20&&rates()[0][2]>20});
 check(home+" upper bands clamp only a rate being increased",()=>{fixture(home,p,1,true,[{inc:49.9,corp:44.9,pay:33.9},{inc:50,corp:45,pay:34}]);fedPolitics();controls.push(snap());return eq(rates(),[[50,45,34],[50,45,34]])});
 check(home+" packed save reload replays tax adjustment and RNG",()=>{fixture(home,p,1,true,[{inc:55,corp:55,pay:40},{inc:15,corp:20,pay:20}]);const save=packText(snap());fedPolitics();const first=snap(),r=rnd();const z=JSON.parse(unpackText(save));G=z.G;R=z.R;fedPolitics();return snap()===first&&rnd()===r&&rates()[0][0]===55});
 check(home+" already resolved federal budget remains untouched",()=>{fixture(home,p,1,true,[{inc:55},{inc:2}]);G.ex={bd:{F2028:1}};const a=snap();fedPolitics();controls.push(snap());return snap()===a});
 check(home+" above-band cut stays at 0.4 points",()=>{fixture(home,p,4,false,[{inc:60},{inc:41}]);fedPolitics();return same(rates()[0][0],59.6)&&same(rates()[1][0],40.6)});
 check(home+" below-band increases stay proportional",()=>{fixture(home,p,1,true,[{inc:0,corp:0,pay:0},{inc:1,corp:2,pay:3}]);const pre=rates();fedPolitics();return rates().every((row,i)=>row.every((v,j)=>same(v,pre[i][j]+[2.5,1.5,.4][j]*5.5/6)))});
 check(home+" off-cycle quarter remains unchanged",()=>{fixture(home,p,4,false,[{inc:2},{inc:0}]);G.n.q=5;const a=snap();fedPolitics();controls.push(snap());return snap()===a});
}
return {results,controls,metrics};
}).toString()+"\nreturn suite();")();
}
module.exports=run;
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),root=process.argv[2]||"desktop-preview";const o=run(m=>fs.readFileSync(path.join(root,"src",m),"utf8"));for(const x of o.results)console.log((x.pass?"PASS ":"FAIL ")+x.name+(x.error?" "+x.error:""));console.log(JSON.stringify(o.metrics));console.log(o.results.filter(x=>x.pass).length+"/"+o.results.length+" passed");if(o.results.some(x=>!x.pass))process.exitCode=1;}
