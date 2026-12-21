// Historical saves created before #530 can contain an expired law with a restored live item.
"use strict";
const fs=require("node:fs"),path=require("node:path");
const root=process.argv[2]||"desktop-preview";
const source=["util.js","data.js","helpers.js","economy.js","policy.js","courts.js"].map(p=>fs.readFileSync(path.join(root,"src",p),"utf8")).join("\n");
const results=new Function(source+"\n"+(function suite(){
 const results=[];
 const check=(name,fn)=>{try{if(!fn())throw Error("assertion failed");results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}};
 for(const [home,party,seed] of [["OH","D",42],["TX","R",43]]){
  const init=P=>{R=seed;const wage=10+Math.floor(rnd()*4);G={home,off:0,me:{p:party},n:{q:0,pp:party},S:{[home]:{mw:wage,laws:[]}},lid:1};const s=G.S[home],L=enact(s,{p:P},"Temporary Wage Act",0);return {s,L,wage,c:{id:1,refs:[[home,L.id]]}}};
  const quarter=q=>{G.n.q=q;sched(G.S[home],q)};
  const oldActive=()=>{const {s,L,wage,c}=init([{t:"mw",d:2,len:2},{t:"mw",d:3,len:8}]);ctSet(c,[1],"void");quarter(2);quarter(3);ctSet(c,[1],"act");L.st="expired";return {wage}};
  const reload=()=>{G=JSON.parse(JSON.stringify(G));const s=G.S[home];return {s,L:s.laws[0]}};
  check(home+" old restored active item becomes schedulable without double applying",()=>{const {wage}=oldActive(),{s,L}=reload(),r=R;quarter(4);return L.st==="active"&&L.items[1].st==="active"&&s.mw===wage+3&&R===r});
  check(home+" old restored active item expires at original sunset",()=>{const {wage}=oldActive(),{s,L}=reload(),r=R;quarter(8);quarter(9);return L.st==="expired"&&L.items[1].st==="ended"&&s.mw===wage&&R===r});
  check(home+" overdue restored item ends on first resumed quarter",()=>{const {wage}=oldActive(),{s,L}=reload();quarter(12);return L.st==="expired"&&s.mw===wage});
  check(home+" pending restored item waits then activates once and ends once",()=>{const {s,L,wage,c}=init([{t:"mw",d:3,dl:4,len:4}]);ctSet(c,[0],"void");quarter(2);ctSet(c,[0],"act");L.st="expired";const k=reload();quarter(3);if(k.L.st!=="active"||k.s.mw!==wage||k.L.items[0].st!=="pending")return false;quarter(4);quarter(5);if(k.s.mw!==wage+3)return false;quarter(8);return k.s.mw===wage&&k.L.st==="expired"});
  check(home+" fully ended law never resurrects",()=>{const {s,L,wage}=init([{t:"mw",d:3,len:2}]);quarter(2);const raw=JSON.stringify(L);quarter(9);return JSON.stringify(L)===raw&&s.mw===wage});
  check(home+" repealed law stays repealed",()=>{const {s,L,wage}=init([{t:"mw",d:3,len:8}]);repealLaw(s,L.id);const raw=JSON.stringify(L);quarter(9);return JSON.stringify(L)===raw&&s.mw===wage});
  check(home+" fully struck provision not restored by scheduler",()=>{const {s,L,wage,c}=init([{t:"mw",d:3,len:8}]);ctSet(c,[0],"void");const raw=JSON.stringify(L);quarter(9);return JSON.stringify(L)===raw&&s.mw===wage});
  check(home+" stale enjoined item stays blocked until court lifts",()=>{const {s,L,wage,c}=init([{t:"mw",d:3,len:8}]);ctSet(c,[0],"enj");L.st="expired";const k=reload();quarter(3);if(k.L.st!=="active"||k.L.items[0].st!=="enj"||k.s.mw!==wage)return false;ctSet(c,[0],"act");quarter(8);return k.L.st==="expired"&&k.s.mw===wage});
  check(home+" exact deterministic replay of old save",()=>{const {wage}=oldActive();const save=JSON.stringify(G),r=R;const replay=()=>{quarter(4);quarter(8);return JSON.stringify(G)};const a=replay();G=JSON.parse(save);R=r;return a===replay()&&G.S[home].mw===wage&&R===r});
 }
 return results;
}).toString()+"\nreturn suite();")();
for(const r of results)console.log((r.pass?"PASS ":"FAIL ")+r.name+(r.error?" "+r.error:""));
console.log(results.filter(r=>r.pass).length+"/"+results.length+" passed");
if(results.some(r=>!r.pass))process.exitCode=1;
