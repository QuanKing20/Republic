"use strict";
// Controlled seeded state-legislator snapshots; real bill history log and pledge settlement.
// Run: node candidate-qa/hourly-pledge-markup.cjs desktop-preview
const fs=require("node:fs"),path=require("node:path");
const root=process.argv[2]||"desktop-preview";
const modules=["util","data","helpers","calendar","congress","office"];
const src=modules.map(m=>fs.readFileSync(path.join(root,"src",m+".js"),"utf8")).join("\n");
const results=new Function(src+"\n"+String.raw`
const results=[];
function check(name,fn){try{if(!fn())throw Error("assertion failed");results.push([name,true])}catch(e){results.push([name,false,String(e)])}}
function fixture(home,p,seed){
 R=seed;const me={P:1,id:0,p};G={home,off:0,n:{q:4},me,leg:[me],sen:[],USH:[],USS:[],bills:[],done:[],arch:[],dl:[],con:[{id:1,mood:0}],rep:{k:0,b:0},dig:[],pub:[]};
 return mkDeal({k:"pledge",by:"me",mid:0,cid:1,iss:"edu",t:"act on education",due:10});
}
function bill(event,t,k="edu",sp=0,qn=4){
 const b={id:G.bills.length+G.done.length+1,sp:{id:sp},qn,p:[{t:"sp",k,d:1}],hist:[],st:"committee"};G.bills.push(b);
 if(event)log(b,"SH",event,t);return b;
}
const refused="Chair Test (R) refused to hold a markup.";
const accepted="Markup: Education Committee voted 7–4 to report the bill to the floor; second reading, and the bill is placed on the calendar.";
function kept(d){return d.st==="kept"&&G.rep.k===1&&G.rep.b===0&&G.con[0].mood===1.5}
function open(d){return d.st==="open"&&G.rep.k===0&&G.rep.b===0&&G.con[0].mood===0}
function broken(d){return d.st==="broken"&&G.rep.b===1&&G.rep.k===0&&G.con[0].mood===-2}
for(const [home,p,seed] of [["OH","D",42],["TX","R",43]]){
 const tag=home+"/"+p+" ";const f=()=>fixture(home,p,seed);

 for(const event of ["markup","passage","law"]){
  check(tag+"prior Q4 "+event+" cannot settle Q1 pledge",()=>{
   const d=f();G.n.q=3;bill(event,accepted,"edu",0,3);G.n.q=4;pledgesDue();return open(d)&&R===seed;
  });
 }
 check(tag+"prior bill can qualify through fresh passage after reload",()=>{
  f();G.n.q=3;bill("markup",accepted,"edu",0,3);G.n.q=4;
  G=JSON.parse(JSON.stringify(G));G.me=G.leg[0];pledgesDue();if(!open(G.dl[0]))return false;
  G.n.q++;log(G.bills[0],"SH","passage","Passed");pledgesDue();return kept(G.dl[0])&&R===seed;
 });
 check(tag+"late passage cannot rescue expired promise",()=>{
  const d=f();G.n.q=d.due+1;bill("passage","Passed");pledgesDue();return broken(d);
 });
 check(tag+"deadline quarter still counts",()=>{
  const d=f();G.n.q=d.due;bill("markup",accepted);pledgesDue();return kept(d);
 });
 check(tag+"undated legacy event remains compatible",()=>{
  const d=f();delete bill("markup",accepted).hist[0].q;pledgesDue();return kept(d);
 });
 check(tag+"chair refusal cannot fulfill promise",()=>{const d=f();bill("markup",refused);const before=JSON.stringify(G);pledgesDue();return open(d)&&JSON.stringify(G)===before&&R===seed});
 check(tag+"repeated refusals remain open",()=>{const d=f(),b=bill("markup",refused);G.n.q++;log(b,"SH","markup",refused);pledgesDue();return open(d)&&R===seed});
 check(tag+"refusal-only promise breaks at deadline",()=>{const d=f();bill("markup",refused);G.n.q=d.due;pledgesDue();return broken(d)&&R===seed});
 check(tag+"actual committee report fulfills promise",()=>{const d=f();bill("markup",accepted);pledgesDue();return kept(d)&&R===seed});
 check(tag+"refusal followed by successful markup fulfills once",()=>{const d=f(),b=bill("markup",refused);G.n.q++;log(b,"SH","markup",accepted);pledgesDue();pledgesDue();return kept(d)&&R===seed});
 check(tag+"passage remains qualifying",()=>{const d=f();bill("passage","Passed the State House: Yeas 50, Nays 20.");pledgesDue();return kept(d)});
 check(tag+"enactment in completed docket remains qualifying",()=>{const d=f(),b=bill("law","Signed into law by the Governor.");G.done.push(G.bills.pop());pledgesDue();return kept(d)});
 check(tag+"unrelated and NPC bills do not qualify",()=>{const d=f();bill("markup",accepted,"hlt");bill("markup",accepted,"edu",3);pledgesDue();return open(d)});
 check(tag+"hearing alone does not qualify",()=>{const d=f();bill("hearing","Hearing held.");pledgesDue();return open(d)});
 check(tag+"legacy markup without text preserves original behavior",()=>{const d=f(),b=bill("markup",accepted);delete b.hist[0].t;pledgesDue();return kept(d)});
 check(tag+"already settled historical pledge remains untouched",()=>{const d=f();bill("markup",refused);closeDeal(d,true);G.con[0].mood+=1.5;const before=JSON.stringify(G);pledgesDue();return kept(d)&&JSON.stringify(G)===before});
 check(tag+"JSON round trip preserves rejection and subsequent legitimate outcome",()=>{f();bill("markup",refused);const snap=JSON.stringify(G),rng=R;const run=()=>{pledgesDue();const wasOpen=open(G.dl[0]);G.n.q++;log(G.bills[0],"SH","markup",accepted);pledgesDue();return [wasOpen,kept(G.dl[0]),JSON.stringify(G),R]};const a=run();G=JSON.parse(snap);G.me=G.leg[0];R=rng;const b=run();return a[0]&&a[1]&&a[3]===rng&&JSON.stringify(a)===JSON.stringify(b)});
}
return results;
`)();
for(const [name,ok,error] of results)console.log((ok?"PASS ":"FAIL ")+name+(error?" — "+error:""));
console.log(results.filter(x=>x[1]).length+"/"+results.length+" passed");
if(results.some(x=>!x[1]))process.exitCode=1;
