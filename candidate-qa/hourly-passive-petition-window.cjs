"use strict";
// Controlled seeded citizen careers, using the packaged desktop gameplay modules.
// Run: node candidate-qa/hourly-passive-petition-window.cjs desktop-preview
const modules=["util","data","calendar","congress","story","stories","candidacy","grassroots","campaign","contest","crew","career"];
function suite(){
 function render(){} function fame(){return 10}
 const results=[],controls=[],metrics=[];
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+" != "+JSON.stringify(b))};
 const check=(name,f)=>{try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}};
 for(const [home,p,seed] of [["OH","D",42],["TX","R",43]]){
 const fq0=h=>{const g=G;G={cal:1};const v=filQ(h);G=g;return v};
 function fixture(q=4){R=seed;G={home,cal:1,off:-1,n:{q:q+fq0(home)},cap:3,cash:20,run:"none",leg:[{id:2,nm:"Incumbent",p:p==="D"?"R":"D",dl:0}],sen:[],USH:[],USS:[],grp:{},sx:{st:[{k:"grd",open:1}]},me:{id:0,cit:1,p,nid:15,fav:0,oo:{org:8,gnd:0,end:0,roles:[]},gr:{sig:0,acc:[],ev:{gra:4,grb:1,grc:1,grd:1}}}};msg=""}
 const doors=()=>crewYield({pr:"door",m:{id:4,nm:"Test Volunteer"}},.5);
 const snap=()=>JSON.stringify({G,R});
 check(home+" open final filing quarter retains both yields",()=>{fixture();eq(filingLeft(),0);grTick();eq(petHave("seat"),5);doors();eq(petHave("seat"),22);eq(R,seed);eq(G.cap,3);controls.push(snap())});
 check(home+" closed filing quarter blocks story accrual",()=>{fixture(5);eq(filingLeft(),null);grTick();metrics.push([home,"closed story",petHave("seat")]);eq(petHave("seat"),0);eq(R,seed)});
 check(home+" closed filing quarter preserves canvass benefits but no signatures",()=>{fixture(5);doors();metrics.push([home,"closed crew",petHave("seat")]);const g=G.me.gr;delete G.me.gr;controls.push(snap());G.me.gr=g;eq(petHave("seat"),0);eq(G.me.oo.org,8.45);eq(R,seed);eq(G.cap,3)});
 check(home+" reached target blocks both sources",()=>{fixture();const n=grSigNeed();G.me.gr.sig=n;grTick();doors();eq(petHave("seat"),n)});
 check(home+" collection may cross target without truncation",()=>{fixture();const n=grSigNeed();G.me.gr.sig=n-1;grTick();eq(petHave("seat"),n+4);doors();eq(petHave("seat"),n+4)});
 check(home+" filed active race blocks stale story",()=>{fixture();G.run="seat";grTick();doors();eq(petHave("seat"),0)});
 check(home+" filed suspended race blocks both sources",()=>{fixture();G.cst={"2028seat":{k:"seat",yr:2028,ch:"SH",fl:1,ph:"gen",nom:{[p]:G.me}}};eq(balRoute("seat").route,"filed");grTick();doors();eq(petHave("seat"),0)});
 check(home+" legacy citizen without petition metadata closed canvass stays compatible",()=>{fixture(5);delete G.me.gr;doors();eq(G.me.gr,undefined);eq(R,seed)});
 check(home+" legal crew can initialize legacy petition metadata",()=>{fixture();delete G.me.gr;doors();eq(petHave("seat"),17);eq(R,seed);controls.push(snap())});
 check(home+" deadline transition deterministic across serialized reload",()=>{fixture();const initial=snap();const run=()=>{grTick();doors();G.n.q++;grTick();doors();return snap()};const a=run();const v=JSON.parse(initial);G=v.G;R=v.R;const b=run();eq(a,b);eq(petHave("seat"),22);eq(R,seed)});
 }
 return {results,controls,metrics};
}
function run(read){return new Function(modules.map(read).join("\n;\n")+"\nreturn ("+suite.toString()+")();")()}
module.exports=run;
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),root=process.argv[2]||"desktop-preview";const {results,metrics}=run(m=>fs.readFileSync(path.join(root,"src",m+".js"),"utf8"));for(const r of results)console.log((r.pass?"PASS ":"FAIL ")+r.name+(r.error?" — "+r.error:""));console.log(JSON.stringify(metrics));console.log(results.filter(r=>r.pass).length+"/"+results.length+" passed");if(results.some(r=>!r.pass))process.exitCode=1;}
