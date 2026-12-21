// Regression: appellate restoration must reactivate the law scheduler.
// Run: node candidate-qa/hourly-court-restoration-expiry.cjs desktop-preview
"use strict";
function run(read){
 const source=["util.js","data.js","helpers.js","economy.js","policy.js","courts.js"].map(read).join("\n");
 return new Function(source+"\n"+(function suite(){
 const results=[];const check=(name,fn)=>{try{if(!fn())throw Error("assertion failed");results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}};
 for(const [home,party,seed] of [["OH","D",42],["TX","R",43]]){
 const init=(P)=>{R=seed;const wage=10+Math.floor(rnd()*4);G={home,off:0,me:{p:party},n:{q:0,pp:party},S:{[home]:{mw:wage,laws:[]}},lid:1};const s=G.S[home],L=enact(s,{p:P},"Temporary Wage Act",0);return {s,L,wage,c:{id:1,refs:[[home,L.id]]}}};
 const mixed=()=>init([{t:"mw",d:2,len:2},{t:"mw",d:3,len:8}]);
 const quarter=q=>{G.n.q=q;sched(G.S[home],q)};
 check(home+" mixed law returns to active after appeal",()=>{const {s,L,wage,c}=mixed();ctSet(c,[1],"void");quarter(2);if(L.st!=="expired"||s.mw!==wage)return false;quarter(3);ctSet(c,[1],"act");return L.st==="active"&&L.items[1].st==="active"&&s.mw===wage+3});
 check(home+" restored temporary provision ends at its original sunset",()=>{const {s,L,wage,c}=mixed();ctSet(c,[1],"void");quarter(2);quarter(3);ctSet(c,[1],"act");quarter(8);return L.st==="expired"&&L.items[1].st==="ended"&&s.mw===wage});
 check(home+" entirely struck law overturned after sunset stays expired",()=>{const {s,L,wage,c}=init([{t:"mw",d:3,len:2}]);ctSet(c,[0],"void");if(L.st!=="struck")return false;quarter(3);ctSet(c,[0],"act");return L.st==="expired"&&L.items[0].st==="ended"&&s.mw===wage});
 check(home+" entirely struck law restored before sunset",()=>{const {s,L,wage,c}=init([{t:"mw",d:3,len:8}]);ctSet(c,[0],"void");quarter(3);ctSet(c,[0],"act");return L.st==="active"&&s.mw===wage+3});
 check(home+" concurrent block prevents restoration until both cases lift",()=>{const {s,L,wage,c}=mixed(),other={...c,id:2};ctSet(c,[1],"void");ctSet(other,[1],"enj");quarter(2);ctSet(c,[1],"act");if(L.items[1].st!=="enj"||s.mw!==wage)return false;ctSet(other,[1],"act");quarter(8);return L.items[1].st==="ended"&&L.st==="expired"&&s.mw===wage});
 check(home+" repeal cannot be undone by an appellate decision",()=>{const {s,L,wage,c}=mixed();ctSet(c,[1],"void");repealLaw(s,L.id);quarter(3);ctSet(c,[1],"act");return L.st==="repealed"&&s.mw===wage&&L.items.every(i=>i.st!=="active")});
 check(home+" ordinary law expiration unchanged",()=>{const {s,L,wage}=mixed();quarter(2);quarter(8);return L.st==="expired"&&s.mw===wage});
 check(home+" delayed provision restored before commencement",()=>{const {s,L,wage,c}=init([{t:"mw",d:3,dl:4,len:4}]);ctSet(c,[0],"void");quarter(2);ctSet(c,[0],"act");if(L.st!=="active"||L.items[0].st!=="pending"||s.mw!==wage)return false;quarter(4);if(s.mw!==wage+3)return false;quarter(8);return s.mw===wage&&L.st==="expired"});
 check(home+" serialized replay preserves result and random state",()=>{const {c,wage}=mixed();ctSet(c,[1],"void");quarter(2);const save=JSON.stringify(G),r=R;const replay=()=>{quarter(3);ctSet(c,[1],"act");quarter(8);return JSON.stringify(G)};const first=replay();G=JSON.parse(save);R=r;const second=replay();return first===second&&R===r&&G.S[home].mw===wage});
 }
 return results;
 }).toString()+"\nreturn suite();")();
}
module.exports=run;
if(require.main===module){const fs=require('node:fs'),path=require('node:path'),root=process.argv[2]||'desktop-preview';const results=run(p=>fs.readFileSync(path.join(root,'src',p),'utf8'));for(const r of results)console.log((r.pass?'PASS ':'FAIL ')+r.name+(r.error?' '+r.error:''));console.log(results.filter(r=>r.pass).length+'/'+results.length+' passed');if(results.some(r=>!r.pass))process.exitCode=1;}
