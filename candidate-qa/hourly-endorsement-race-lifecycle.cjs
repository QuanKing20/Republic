"use strict";
// Focused desktop-runtime regression. Run: node candidate-qa/hourly-endorsement-race-lifecycle.cjs desktop-preview
// Loads real contest, career and story modules; world/news/render hooks are controlled fixtures.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=process.argv[2]||"desktop-preview";
const files=["util","contest","career","story","stories","grassroots"];
const source=files.map(f=>fs.readFileSync(path.join(root,"src",f+".js"),"utf8")).join("\n");
const cases=vm.runInNewContext(source+`
function dt(){return "Q"} function sn(st){return st} function render(){}
function post(k,o){const it={k,st:"open",...o};G.inbox.push(it);return it}
function alog(){} function news(){} function GNAME(k){return k}
function who(id){return G.pool[id]} function remember(){}
const checks=[],eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(m+": "+JSON.stringify(a)+" != "+JSON.stringify(b))};
function check(name,fn){try{checks.push({name,ok:true,detail:fn()})}catch(e){checks.push({name,ok:false,detail:String(e)})}}
function fixture(home="OH",party="D",seed=42){
 R=seed;G={home,n:{q:5},off:-1,run:"seat",cap:3,cash:10,plat:["edu","hlt"],me:{id:0,P:1,p:party,cit:1,nid:40,gr:{sig:100,acc:[],ev:{}},oo:{org:10,gnd:0,end:0,roles:[]}},grp:{tea:{rel:100},hos:{rel:100}},pool:{},inbox:[],sx:{r:seed,sid:1,st:[],hist:[],jr:[],cl:{}}};
 G.camp={id:7,k:"seat",ch:"SH",yr:2028,ph:"prim",hop:{D:[],R:[]},nom:{D:null,R:null},cs:{0:{nid:40,end:0,fav:0}},player:true};G.camp.hop[party].push(G.me);
 const s=STY.grf.mk();sxAsk(s,0);return s
}
function snapshot(){return JSON.stringify({G,R})}
function restore(x){const v=JSON.parse(x);G=v.G;R=v.R;if(G.camp){const p=G.me.p;G.camp.hop[p]=G.camp.hop[p].map(m=>m.id===0?G.me:m);if(G.camp.nom[p]?.id===0)G.camp.nom[p]=G.me;if(G.camp.ind?.id===0)G.camp.ind=G.me}}
function refused(s){const before=snapshot(),r=sxDo(s.id,"g1");eq(r,"","stale story action");eq(snapshot(),before,"no state or RNG changes");eq(sxAskOf(s),null,"no stale choices");return {cash:G.cash,cap:G.cap,endorsement:G.camp?.cs[0].end}}
check("live primary retains actual endorsement and costs",()=>{const s=fixture(),r=sxDo(s.id,"g1");if(!r.includes("endorsed you"))throw Error(r);eq([G.cash,G.cap,G.camp.cs[0].end,G.grp.tea.rel,R],[19,2,.7,100,42],"live outcome");return [G.cash,G.cap,G.camp.cs[0].end]});
check("Ohio primary defeat cannot collect endorsement",()=>{const s=fixture();G.camp.out="primary";return refused(s)});
check("Texas defeated general-election campaign cannot collect endorsement",()=>{const s=fixture("TX","R",43);G.camp.ph="gen";G.camp.nom.R={id:8,p:"R"};G.camp.out="general";return refused(s)});
check("withdrawal immediately removes stale action",()=>{const s=fixture();G.run="none";G.camp=null;return refused(s)});
check("replacement race cannot consume previous interview",()=>{const s=fixture();G.camp.id=8;return refused(s)});
check("elected player cannot collect old challenger endorsement",()=>{const s=fixture();G.off=0;G.me.held=1;return refused(s)});
check("quarter closes stale story and retires inbox",()=>{const s=fixture();G.camp.out="primary";G.n.q++;const before=[G.cash,G.cap,G.sx.r,R];STY.grf.step(s);eq([s.open,s.pend,G.inbox[0].st],[0,0,"done"],"story closed");eq([G.cash,G.cap,G.sx.r,R],before,"no costs or RNG");return G.sx.hist[0].out});
check("legacy saved active interview still works; legacy loss blocked",()=>{const s=fixture();delete s.d.race;const saved=snapshot();const result=sxDo(s.id,"g1");if(!result.includes("endorsed you"))throw Error(result);restore(saved);G.camp.out="primary";return refused(G.sx.st[0])});
check("live general election and serialized fixture replay unchanged",()=>{const s=fixture("TX","R",43);G.camp.ph="gen";G.camp.nom.R=G.me;const saved=snapshot();const first=sxDo(s.id,"g1"),next=snapshot();if(!first)throw Error("eligible action missing");restore(saved);eq(sxDo(s.id,"g1"),first,"replayed result");eq(snapshot(),next,"exact replay");eq(R,43,"main RNG unchanged");return first});
checks;
` ,{});
for(const c of cases)console.log((c.ok?"PASS ":"FAIL ")+c.name+" — "+JSON.stringify(c.detail));
const passed=cases.filter(c=>c.ok).length;console.log(passed+"/"+cases.length+" passed");
if(passed!==cases.length)process.exitCode=1;
