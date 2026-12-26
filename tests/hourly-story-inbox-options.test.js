"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {runtime,ROOT}=require("./lib/desktop-runtime");
const modules=["util","data","helpers","congress","office","story","stories","contest","crew"];
const source=modules.map(m=>fs.readFileSync(path.join(ROOT,"src",m+".js"),"utf8")).join("\n");
const cases=new Function(source+"\n"+"\nfunction render(){}\nfunction sn(st){return st}\nfunction alog(){}\nfunction fame(){return 10}\nlet SXV=null;\nconst cases=[];\nfunction check(label,fn){try{if(!fn())throw Error(\"assertion failed\");cases.push([label,true])}catch(e){cases.push([label,false,String(e)])}}\nfunction fixture(home,p,seed,kd=\"poach\",cap=3){\n R=seed;\n const l={m:{id:101,nm:\"Field Leader\",p,rel:0,mem:[]},pr:\"door\",sk:.8,loy:.8,fat:0,rest:0,since:15};\n G={home,off:-1,cap,n:{q:20},me:{id:0,P:1,p,cit:1,nid:25,fav:0,oo:{org:12},crew:{ld:[l],cm:101,riv:{m:{id:102,nm:\"Rival\",p,job:\"organizer\"},str:10},hist:[],ev:{}}},sx:{r:seed+987654,hist:[],st:[],halt:null,sid:3},iid:3,inbox:[],dig:[],grp:{},bills:[],done:[]};\n const s={id:1,k:\"crw\",sc:home,q:19,stg:0,open:1,pend:0,ign:0,t:\"Crew story\",why:\"A rival courts your field leader.\",d:{kd,i:101,rid:102,tt:\"Crew story\"},log:[],act:[],cast:{}};\n G.sx.st.push(s);sxAsk(s,0);return s;\n}\nconst item=()=>G.inbox[0], id=l=>item().opts.find(o=>o.l===l).id;\nconst click=l=>inboxAct(item().id,id(l));\nconst completed=()=>G.me.crew.ld.length===0&&G.me.crew.cm===0&&Math.abs(G.me.crew.riv.str-11.2)<1e-9&&G.inbox[0].st===\"done\"&&!G.sx.st[0].open;\nfor(const [home,p,seed] of [[\"OH\",\"D\",42],[\"TX\",\"R\",43]]){\n const tag=home+\"/\"+p+\" \";\n check(tag+\"unique options\",()=>{fixture(home,p,seed);return new Set(item().opts.map(o=>o.id)).size===item().opts.length});\n check(tag+\"navigation preserves simulation\",()=>{fixture(home,p,seed);const before=JSON.stringify(G),rng=R;click(\"Open the case file\");return JSON.stringify(G)===before&&R===rng&&tab===\"Stories\"&&SXV===1});\n check(tag+\"wish well executes consequence\",()=>{fixture(home,p,seed);const rng=R,srng=G.sx.r;click(\"Wish them well\");return completed()&&G.cap===3&&R===rng&&G.sx.r===srng&&G.sx.st[0].act[0].id===\"go\"});\n check(tag+\"full schedule still allows wish well\",()=>{fixture(home,p,seed,\"poach\",0);click(\"Wish them well\");return completed()&&G.cap===0});\n check(tag+\"JSON replay of decision\",()=>{fixture(home,p,seed);const snap=JSON.stringify(G),rng=R;click(\"Wish them well\");const after=JSON.stringify(G);G=JSON.parse(snap);R=rng;click(\"Wish them well\");return completed()&&after===JSON.stringify(G)&&R===rng});\n check(tag+\"legacy ambiguous receipt opens safely then resolves\",()=>{fixture(home,p,seed);item().opts.find(o=>o.l===\"Open the case file\").id=\"go\";const crew=JSON.stringify(G.me.crew),rng=R;click(\"Open the case file\");if(JSON.stringify(G.me.crew)!==crew||R!==rng||!G.sx.st[0].open||id(\"Open the case file\")===id(\"Wish them well\"))return false;G=JSON.parse(JSON.stringify(G));click(\"Wish them well\");return completed()});\n check(tag+\"unrelated burnout navigation unchanged\",()=>{fixture(home,p,seed,\"burn\");const before=JSON.stringify(G);click(\"Open the case file\");return id(\"Open the case file\")===\"go\"&&JSON.stringify(G)===before});\n check(tag+\"unrelated burnout decision unchanged\",()=>{fixture(home,p,seed,\"burn\");inboxAct(item().id,\"rest\");return G.me.crew.ld[0].rest===1&&G.me.crew.ld[0].loy===.86&&!G.sx.st[0].open});\n check(tag+\"personal appeal still costs one slot\",()=>{fixture(home,p,seed);inboxAct(item().id,\"keep\");return G.cap===2&&!G.sx.st[0].open&&item().st===\"done\"});\n check(tag+\"retired rival cannot be poached\",()=>{fixture(home,p,seed);G.me.crew.riv.gone=20;const crew=JSON.stringify(G.me.crew),rng=R;click(\"Wish them well\");return JSON.stringify(G.me.crew)===crew&&R===rng});\n}\nreturn cases;\n")();
for(const [name,passed,error] of cases)test("story inbox "+name,()=>assert.ok(passed,error));
for(const [st,pt,sd] of [["OH","D",42],["TX","R",43]])test("seeded citizen "+st+" poaching choice survives save/load",()=>{
 const run=runtime(ROOT);
 run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0;G.camp=null",{st,pt,sd,nm:"Crew QA",start:"citizen",age:45});
 assert.equal(run("G.off"),-1);
 const receipt=run(`(()=>{
  G.cap=3;G.me.crew={ld:[],cd:null,riv:null,cm:0,hist:[],ev:{}};
  const c=G.me.crew;
  const l=sxRng(()=>crewMk("vet","door"));c.ld.push(l);c.cm=l.m.id;l.loy=.8;
  const r=sxRng(()=>crewRival());r.str=10;
  const s=sxMake("crw",G.home,{}, {kd:"poach",i:l.m.id,rid:r.m.id,tt:"Crew story"},"A rival courts your field leader.");
  sxAsk(s,0);return s.askId;
 })()`);
 const snap=run("saveText()"),rng=run("R"),storyRng=run("G.sx.r");
 const observe=()=>JSON.parse(run(`JSON.stringify((()=>{
  const it=G.inbox.find(i=>i.id===${receipt}),s=G.sx.st.find(s=>s.id===it.sid);
  return {remaining:G.me.crew.ld.length,manager:G.me.crew.cm,str:G.me.crew.riv.str,cap:G.cap,open:s.open,status:it.st,action:s.act.at(-1)?.id??null,rng:R,srng:G.sx.r};
 })())`));
 const click=label=>run(`(()=>{const it=G.inbox.find(i=>i.id===${receipt});inboxAct(it.id,it.opts.find(o=>o.l===__qaData).id)})()`,label);
 click("Open the case file");assert.equal(run("saveText()"),snap);
 click("Wish them well");
 const expected=observe();
 assert.deepEqual(expected,{remaining:0,manager:0,str:11.2,cap:3,open:0,status:"done",action:"go",rng,srng:storyRng});
 assert.equal(run("loadText("+JSON.stringify(snap)+")"),true);
 click("Wish them well");assert.deepEqual(observe(),expected);
});
