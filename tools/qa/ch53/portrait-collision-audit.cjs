"use strict";
// Read-only diagnostic for the actual built game's portrait allocator and People roster.
// This is not a browser or a beauty score. The UI captures must still be reviewed by humans.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");
const root = path.resolve(process.argv[2] || ".");
const strict = process.argv.includes("--strict");
const panel = [["OH",42],["OH",417],["PA",42],["TX",42],["CA",42],["NE",42]];
// Same core order as tests/harness.js; read exact payload from the selected game, including portrait manifest before allocator.
// Browser-only startup, UI overlays and presentation decorators are intentionally not executed.
const core = "util pack data mapdata helpers parser policy economy econ macro fiscal justice energy politics congress calendar office alliance sim art look paint pface beliefs world mind campaign contest career candidacy exec courts ui drafting screens hq nightview story stories govui econui justui storyui grassroots crew projects energyui foreign polling pollwatch help encyc almanac natview scenes menu legview exdesk exview save-store save-browser".split(" ").map(n=>"src/"+n+".js");
core.splice(core.indexOf("src/pface.js"),0,"assets/portraits/index.js");
const fileSha = p => crypto.createHash("sha256").update(fs.readFileSync(path.join(root,p))).digest("hex");
function createGame() {
 const els = {}, storage = {};
 const ctx = vm.createContext({console,Date,Math,JSON,document:{getElementById:id=>els[id]||(els[id]={id,value:"",innerHTML:"",style:{}})},localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>{storage[k]=String(v)}}});
 for (const p of core) vm.runInContext(fs.readFileSync(path.join(root,p),"utf8"),ctx,{filename:p});
 vm.runInContext("render=function(){};$(\"st\").value=\"OH\"",ctx);
 return ctx;
}
function summarize(rows, key, requireUnbrokenFile=false) {
 const groups = new Map();
 for(const r of rows) {
  if (!r[key]) continue;
  if(requireUnbrokenFile&&!fs.existsSync(path.join(root,"assets/portraits",r.file+".webp")))throw Error("Missing painted portrait: "+r.file);
  if(!groups.has(r[key]))groups.set(r[key],[]);
  groups.get(r[key]).push({id:r.id,name:r.name});
 }
 const painted = rows.filter(r=>r[key]).length;
 return {people:rows.length,painted,unique:groups.size,repeatAssignments:painted-groups.size,unpainted:rows.length-painted,collisions:[...groups].filter(([,g])=>g.length>1).map(([asset,people])=>({asset,people}))};
}
const rows = [];
for(const [state,seed] of panel){
 const ctx=createGame();
 ctx.__fixture={state,seed};
 vm.runInContext('newGame({st:__fixture.state,pt:"D",sd:__fixture.seed,ix:-40,se:"comp",nm:"Tester",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;PCH="SH";PPF="all";PRF="all";PSORT="role";',ctx);
 const r=JSON.parse(vm.runInContext(`JSON.stringify((()=>{const p=peopleResults(), f=m=>({name:m.nm,id:m.id,file:pfFile(m),identity:pfPick(m)?.i??null,relationship:relLbl(m)});return {chamber:p.ch,visible:p.M.map(f),all:p.matches.map(f),catalog:PFL.length}})())`,ctx));
 rows.push({state,seed,chamber:r.chamber,catalog:r.catalog,visibleImage:summarize(r.visible,"file",true),visibleIdentity:summarize(r.visible,"identity"),rosterImage:summarize(r.all,"file",true),rosterIdentity:summarize(r.all,"identity"),unknownRelationshipLabels:r.visible.filter(x=>x.relationship==="has not dealt with you").length});
}
const sums=key=>rows.reduce((s,r)=>s+r[key].repeatAssignments,0);
const failures=rows.filter(r=>r.visibleIdentity.repeatAssignments>0).map(r=>({state:r.state,seed:r.seed,repeats:r.visibleIdentity.repeatAssignments}));
const report={schema:"republic-portrait-collision-audit/1",scope:"Q0 State House/NE unicameral, leadership-first People results; core VM only, not browser",files:{"src/pface.js":fileSha("src/pface.js"),"src/screens.js":fileSha("src/screens.js"),"assets/portraits/index.js":fileSha("assets/portraits/index.js")},panel:rows,summary:{visiblePeople:rows.reduce((s,r)=>s+r.visibleIdentity.people,0),exactImageRepeatAssignments:sums("visibleImage"),identityRepeatAssignments:sums("visibleIdentity"),visibleIdentityCollisionCases:failures.length,unknownRelationshipLabels:rows.reduce((s,r)=>s+r.unknownRelationshipLabels,0)},proposedGate:{name:"No painted identity repeated in the default visible roster",passes:failures.length===0,failures,caveat:"A text/initials fallback is allowed only with identity continuity and a separate visual approval; this audit merely measures the current allocator."}};
console.log(JSON.stringify(report,null,2));
if(strict&&failures.length)process.exitCode=1;
