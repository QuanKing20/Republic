"use strict";
// Research only. No runtime edits, imports or save writes; inspect actual disposable fixture.
// Maximum cardinality bipartite matching; all edges use the game's actual compatibility predicate.
const {chromium}=require("playwright"),fs=require("fs"),path=require("path"),{pathToFileURL}=require("url"),crypto=require("crypto");
const [entry,out,archive]=process.argv.slice(2);
const PIN="f00cde7906c24d0929bd3f50ddd6188b319dd38fd6274fabab4e94842f57a4be";
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
if(!archive||sha(fs.readFileSync(archive))!==PIN)throw Error("wrong exact CH91 archive");
const root=path.resolve(entry,"../.."),manifest=JSON.parse(fs.readFileSync(path.join(root,"CH91-MANIFEST.json"),"utf8"));
for(const [file,digest] of Object.entries(manifest.files)){const f=path.resolve(root,file);if(!f.startsWith(root+path.sep)||sha(fs.readFileSync(f))!==digest)throw Error("candidate member mismatch: "+file)}

const query="?pid75=1&ch80=1&ch79=on&ch76=on&ch70c=B&ch70h=A&ch67l=A&ch67s=B&ch59=on&ch59v=A&elx=1&ofx=1&ch89=1";
const PANEL=[["OH",7],["OH",19],["OH",43],["TX",7],["CA",19],["NH",43]];
// No greedy failure masquerading as lack of inventory: augment alternating paths to a maximum matching.
function maximum(rows, reserved=[]) {
 const block=new Set(reserved), owner=new Map();
 const adj=new Map(rows.map(r=>[r.id,r.edges.filter(a=>!block.has(a))]));
 function augment(id,seen) {for(const a of adj.get(id)){if(seen.has(a))continue;seen.add(a);if(!owner.has(a)||augment(owner.get(a),seen)){owner.set(a,id);return true}}return false;}
 for(const row of [...rows].sort((a,b)=>adj.get(a.id).length-adj.get(b.id).length||a.id-b.id))augment(row.id,new Set());
 const assigned=new Set(owner.values()), gaps=rows.filter(r=>!assigned.has(r.id));
 if(assigned.size!==owner.size||[...owner].some(([a,id])=>!adj.get(id).includes(a)))throw Error("invalid matching");
 // Independently verify no augmenting path remains; this certifies maximal cardinality, not minimal appearance cost.
 const visitedRows=new Set(gaps.map(r=>r.id)),visitedAssets=new Set(),q=[...visitedRows];
 while(q.length){const id=q.shift();for(const a of adj.get(id)){if(visitedAssets.has(a))continue;visitedAssets.add(a);if(!owner.has(a))throw Error("augmenting path remains");const next=owner.get(a);if(!visitedRows.has(next)){visitedRows.add(next);q.push(next)}}}
 const cover=rows.length-visitedRows.size+visitedAssets.size;if(cover!==owner.size)throw Error("matching/cover certificate mismatch");
 const profiles={};for(const r of gaps){const k="presentation "+r.g+" / skin "+r.sk;profiles[k]=(profiles[k]||0)+1;}
 return {matched:owner.size,missing:gaps.length,coverCertificate:cover,oneOptimalUnmatchedProfile:profiles,unmatchedIds:gaps.map(r=>r.id),pairs:[...owner].map(([asset,id])=>({id,asset})).sort((a,b)=>a.id-b.id)};
}
function selftest(){let r=maximum([{id:1,g:0,sk:0,edges:["a","b"]},{id:2,g:0,sk:0,edges:["a"]}]);if(r.matched!==2)throw Error("alternating path");if(maximum([{id:1,g:0,sk:0,edges:["a"]},{id:2,g:0,sk:0,edges:["a"]}]).matched!==1)throw Error("capacity");if(maximum([{id:1,g:0,sk:0,edges:["a"]}],["a"]).matched!==0)throw Error("reserved");}
(async()=>{selftest();const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||"/tmp/chromium",headless:true,args:["--no-sandbox"]}),cases=[];try{
for(const [st,seed] of PANEL){const ctx=await b.newContext({viewport:{width:1440,height:900},offline:true});try{const p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(String(e)));await p.goto(pathToFileURL(path.resolve(entry)).href+query);const x=await p.evaluate(({st,seed})=>{
 newGame({st,pt:"D",sd:seed,ix:-40,se:"comp",nm:"Capacity QA",start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;PRO=null;tab="Legislature";render();
 const before=JSON.stringify([G,R]),roster=pid75Roster(),visible=new Set(members(pch()).filter(m=>!m.P&&m.id>0).map(m=>m.id));
 const rows=roster.filter(([,id])=>visible.has(id)).map(([,id,m])=>{const a=lookOf(m);return{id,g:a.g??0,sk:a.sk??3,edges:PFL.filter(e=>pfCompatible(a,e)).map(e=>e.i),assigned:pfPick(m)?.i||null}});
 const all=roster.map(([tier,id,m])=>{const a=lookOf(m);return {id,g:a.g??0,sk:a.sk??3,edges:PFL.filter(e=>pfCompatible(a,e)).map(e=>e.i),assigned:pfPick(m)?.i||null,tier}});
 const prominent=all.filter(r=>r.tier===0&&!visible.has(r.id)&&r.assigned).map(r=>r.assigned);
 return {st,seed,rows,all,player:pid75Player(),prominent,library:PFL.length,world:pid75Stats(),stateUnchanged:before===JSON.stringify([G,R])};
 },{st,seed});
 const actual=x.rows.filter(r=>r.assigned).length;const reserved=[...(x.player?[x.player]:[]),...x.prominent];const chambers=maximum(x.rows,x.player?[x.player]:[]),keepProminent=maximum(x.rows,reserved);
 const all=maximum(x.all,x.player?[x.player]:[]);
 if(!x.stateUnchanged||errors.length||new Set(x.rows.filter(r=>r.assigned).map(r=>r.assigned)).size!==actual)throw Error("fixture failed");
 // Observed assignments need not satisfy compatibility if they were historically established; report rather than silently fix.
 const incompatible=x.rows.filter(r=>r.assigned&&!r.edges.includes(r.assigned)).map(r=>r.id);
 cases.push({st,seed,rows:x.rows.length,library:x.library,world:x.world,actual,playerReserved:x.player,prominentReserved:[...new Set(x.prominent)].length,incompatible,optimistic:chambers,keepingProminent:keepProminent,worldOptimistic:all,unchanged:x.stateUnchanged,errors});
 }finally{await ctx.close()}}
 }finally{await b.close()}
 const r={version:1,archiveSha256:PIN,manifestMembersVerified:Object.keys(manifest.files).length,entrySha256:crypto.createHash("sha256").update(fs.readFileSync(entry)).digest("hex"),panel:PANEL,query,meaning:"Fresh fixture diagnostic; hypothetical matching only, no face changes. Upper bound with player, and player plus assigned non-chamber prominent faces reserved. Full world bound includes all roster identities. Not visual approval; compatibility is existing game metadata only. Unmatched profile is one optimum, not unique.",cases};fs.writeFileSync(out,JSON.stringify(r,null,2));console.table(cases.map(c=>({state:c.st,seed:c.seed,rows:c.rows,actual:c.actual,max:c.optimistic.matched,keepProminent:c.keepingProminent.matched,minimumNew:c.keepingProminent.missing,world:c.world.roster,worldMax:c.worldOptimistic.matched,incompatible:c.incompatible.length})));
})().catch(e=>{console.error(e);process.exit(1)});
