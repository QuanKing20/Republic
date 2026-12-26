"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {runtime,ROOT}=require("./lib/desktop-runtime");
const source=["career","candidacy","calendar"].map(m=>fs.readFileSync(path.join(ROOT,"src",m+".js"),"utf8")).join("\n");
// Isolated rules exercise with boundary adapters for world construction and UI.
// The full native-runtime seeded regressions below cover the real career and save codec.
const adapters="\nlet G,R=42,msg=\"\",notes=[];\nconst cl=(v,a,b)=>Math.max(a,Math.min(b,v)),appr=()=>50,MINAGE={seat:21,ss:25,ush:25,uss:30,gov:30,pres:35},HQN={mgr:[]},sn=x=>x,kn=x=>x,plAge=()=>45,eligP=()=>null,eligPerm=()=>false,render=()=>{},post=(...a)=>notes.push(a),news=()=>{},pch=()=>({0:\"SH\",3:\"SS\",4:\"USH\",5:\"USS\"}[G.off]||null),members=()=>G.leg,seatUp=(o,y)=>seatUpC(G.home,pch()||\"SH\",y,G.me),Y0=()=>2027+Math.floor(G.n.q/4),NEXTY=()=>G.n.q<8?2028:2030,contestOffice=C=>C.k===\"seat\"?({SS:\"ss\",USH:\"ush\",USS:\"uss\"}[C.ch]||\"seat\"):C.k,\ncrewRivalEnter=()=>{},wrSlate=()=>{},h0=()=>({}),cs=(C,m)=>C.cs[m.id]||(C.cs[m.id]={}),raceSeat=()=>G.leg[0],recruitSeat=()=>G.leg[0];\nfunction buildContest(k,yr){return{id:++G.cid,k,yr,st:G.home,ch:\"SH\",ph:\"prim\",hop:{D:[],R:[]},ind:G.me,cs:{},log:[],fl:0}}\n";
const suite="\nconst cases=[];\nfunction check(label,fn){try{const v=fn();cases.push([label,!!v])}catch(e){cases.push([label,false,String(e)])}}\nfunction fixture(home,p,seed,off=0,k=\"seat\"){R=seed;notes=[];const me={id:0,P:1,p,aff:\"I\",nm:\"QA\",nid:20,fav:0};G={home,off,cal:2,run:k,me,leg:[off===0?me:{id:4,p}],sen:[],USS:[],n:{q:0},cash:0,cap:3,yrs:2,cm:{},ld:{},cid:1};G.n.q=(2028-2027)*4+filQ(home,2028)+1;G.camp={id:1,k,yr:2028,st:home,ch:k===\"seat\"?\"SH\":\"GOV\",ph:\"prim\",hop:{D:[],R:[]},ind:me,cs:{},log:[],fl:0};return G.camp}\nfor(const [home,p,seed] of [[\"FL\",\"D\",42],[\"NH\",\"R\",43]]){\nconst tag=home+\" \"+p+\" \";\ncheck(tag+\"missed filing ends automatic run\",()=>{fixture(home,p,seed);campTick();return G.run===\"none\"&&!G.camp&&G.me.nr?.missed===1&&notes.length===1});\ncheck(tag+\"no late declaration after fundraising\",()=>{fixture(home,p,seed);campTick();G.cash=10;const saved=JSON.stringify(G),rng=R;const why=setRun(\"seat\");return /deadline/.test(why)&&JSON.stringify(G)===saved&&R===rng});\ncheck(tag+\"legacy marker blocks same-race declaration\",()=>{fixture(home,p,seed);balDeadline(G.camp);G.run=\"seat\";G.cash=10;const saved=JSON.stringify(G),rng=R;const why=setRun(\"seat\");return /deadline/.test(why)&&JSON.stringify(G)===saved&&R===rng});\ncheck(tag+\"legacy marker normalizes on campaign tick\",()=>{fixture(home,p,seed);balDeadline(G.camp);G.run=\"seat\";ensureCamp();return G.run===\"none\"&&!G.camp&&notes.length===1});\ncheck(tag+\"citizen missed marker prevents repeat\",()=>{fixture(home,p,seed,-1);balDeadline(G.camp);G.cash=0;return kindFor(2028)===\"none\"});\ncheck(tag+\"higher office missed marker prevents repeat\",()=>{fixture(home,p,seed,0,\"gov\");G.me.nr={yr:2028,q:G.n.q,missed:1};return kindFor(2028)===\"none\"});\ncheck(tag+\"same live filed race unchanged\",()=>{fixture(home,p,seed);G.camp.fl=1;const saved=JSON.stringify(G),rng=R;return setRun(\"seat\")===\"\"&&JSON.stringify(G)===saved&&R===rng});\ncheck(tag+\"voluntary sit-out still dated\",()=>{fixture(home,p,seed);G.me.nr={yr:2028,q:3};return kindFor(2028)===\"none\"&&kindFor(2030)===\"seat\"});\ncheck(tag+\"next-cycle legal campaign allowed\",()=>{fixture(home,p,seed);G.me.nr={yr:2028,q:G.n.q,missed:1};return kindFor(2030)===\"seat\"});\ncheck(tag+\"party-backed incumbent filing still succeeds\",()=>{fixture(home,p,seed);G.me.aff=\"D\";const C=G.camp;return balFile(C)&&C.fl===1&&C.pty>0&&G.cash===0});\ncheck(tag+\"old save replay blocks same declaration\",()=>{fixture(home,p,seed);balDeadline(G.camp);G.cash=10;G=JSON.parse(JSON.stringify(G));const saved=JSON.stringify(G),rng=R;const why=setRun(\"seat\");return /deadline/.test(why)&&JSON.stringify(G)===saved&&R===rng});\n}\nreturn cases;";
const cases=new Function(adapters+"\n"+source+"\n"+suite)();
for(const [name,passed,error] of cases)test("filing "+name,()=>assert.ok(passed,error));

for(const [st,pt,sd] of [["FL","D",42],["NH","R",43]])test("seeded "+st+" independent incumbent cannot refile after deadline, including reload",()=>{
 const run=runtime(ROOT);
 run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0;G.en=null",{st,pt,sd,nm:"Deadline QA",start:"office",age:45,se:"comp"});
 assert.equal(run("G.off"),0);
 run('G.me.aff="I";delete G.me.nr;G.run="seat";G.camp=null;ensureCamp();G.cash=0;G.camp.fl=0;G.n.q=(G.camp.yr-2027)*4+filQ(G.home,G.camp.yr)+1;campTick()');
 assert.equal(run("G.run"),"none");
 assert.equal(run("G.camp"),null);
 assert.equal(run("G.me.nr.missed"),1);
 assert.equal(run("filingOpen()"),false);
 run("G.cash=10");
 const snap=run("saveText()"),rng=run("R"),q=run("G.n.q");
 assert.match(run('setRun("seat")'),/deadline/);
 assert.equal(run("saveText()"),snap);
 assert.equal(run("R"),rng);
 assert.equal(run("loadText("+JSON.stringify(snap)+")"),true);
 assert.match(run('setRun("seat")'),/deadline/);
 assert.equal(run("G.camp"),null);
 assert.equal(run("G.run"),"none");
 assert.equal(run("G.cash"),10);
 assert.equal(run("G.n.q"),q);
 assert.equal(run("R"),rng);
});
