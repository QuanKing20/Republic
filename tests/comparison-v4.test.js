"use strict";
// Focused contracts for the consolidated Graphics Recovery 12 comparison V4 package. These tests read repository
// sources and run the shipped preview adapter in a vm; they never fetch Git objects or need dist/.
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const ROOT=path.resolve(__dirname,".."),Q=path.join(ROOT,"tools/qa/comparison-v4");
const read=n=>fs.readFileSync(path.join(Q,n),"utf8");
const plain=x=>JSON.parse(JSON.stringify(x));
function adapter(search="",seeded={}){
 const store=new Map(Object.entries(seeded));
 const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
 const sandbox={window:{localStorage},location:{search},URLSearchParams,console};
 vm.createContext(sandbox);
 vm.runInContext(read("preview.js")+"\nglobalThis.__Preview=Preview;globalThis.__Storage=comparisonStorage;",sandbox,{filename:"preview.js"});
 return {P:sandbox.__Preview,storage:sandbox.__Storage,store};
}
test("preview adapter exposes seven ordered design fields and exact V4 presets",()=>{
 const {P}=adapter();
 assert.deepEqual(plain(P.fields),["opening","shell","elections","press","legislature","executive","night"]);
 assert.deepEqual(plain(P.presets),{
  dusk:["C","A","C","A","A","a","A"],ink:["A","A","A","A","A","a","A"],
  studio:["B","B","B","B","B","b","B"],original:["original","original","original","original","original","original","original"]
 });
 for(const k of Object.keys(P.presets)){const q=adapter("?look="+k).P;for(const f of q.fields)assert.equal(q[f],q.presets[k][q.fields.indexOf(f)],k+" "+f);}
 assert.deepEqual(plain([...P.fields.map(k=>P[k])]),plain(P.presets.dusk),"default launcher preset is suggested dark");
 assert.equal(P.lgIndex("original"),0);assert.equal(P.lgIndex("M1"),1);assert.equal(P.lgIndex("M2"),2);assert.equal(P.lgIndex("A"),3);assert.equal(P.lgIndex("B"),4);assert.equal(P.lgIndex("bogus"),0);
});
test("URL query overrides seven fields, accepts Night aliases and ignores invalid choices",()=>{
 const {P}=adapter("?look=studio&leg=M2&elections=C&el=A&press=B&shell=original&opening=original&executive=B&night=b");
 assert.equal(P.opening,"original");assert.equal(P.shell,"original");assert.equal(P.elections,"C");assert.equal(P.press,"B");assert.equal(P.legislature,"M2");assert.equal(P.executive,"b");assert.equal(P.night,"B");
 for(const [qs,want] of [["?night=A","A"],["?ng=a","A"],["?night=b","B"],["?ng=FINAL","A"],["?night=original","original"],["?night=base","original"],["?ng=default","original"],["?night=","A"],["?night=z","A"]])assert.equal(adapter(qs).P.night,want,qs);
 const q=adapter("?exg=a&el=A&ng=A").P;assert.equal(q.executive,"a");assert.equal(q.elections,"A");assert.equal(q.night,"A");
 const orig=adapter("?executive=original").P;assert.equal(orig.executive,"original");
 const bad=adapter("?look=missing&leg=ZZ&elections=nope&executive=z&night=QQ").P;
 assert.deepEqual(plain([bad.opening,bad.shell,bad.elections,bad.press,bad.legislature,bad.executive,bad.night]),plain(bad.presets.dusk));
});
test("comparisonStorage uses compare08 only and leaves normal, compare07, compare06 and compare05 keys untouched",()=>{
 const {storage,store}=adapter("","rps1");
 store.set("rps1","normal");store.set("federalis.compare05.rps1","older");store.set("federalis.compare06.rps1","v2");store.set("federalis.compare07.rps1","v3");
 assert.equal(storage.getItem("rps1"),null);
 storage.setItem("rps1","current");storage.setItem("rps2","two");storage.removeItem("rps1");
 assert.equal(store.get("rps1"),"normal");assert.equal(store.get("federalis.compare05.rps1"),"older");assert.equal(store.get("federalis.compare06.rps1"),"v2");assert.equal(store.get("federalis.compare07.rps1"),"v3");
 assert.equal(store.get("federalis.compare08.rps2"),"two");assert.equal(store.get("federalis.compare08.rps1"),undefined);
});
test("previous preview saves stay isolated until an explicit import copies compare07, compare06 or compare05",()=>{
 const seeded={
  "federalis.compare07.rps1":"save-v3","federalis.compare07.rpm1":JSON.stringify({nm:"V3 Preview Career",off:"State Representative",when:"Q2 2027",ts:12345}),
  "federalis.compare06.rps2":"save-v2","federalis.compare06.rpm2":JSON.stringify({nm:"V2 Preview Career",off:"State Representative",when:"Q3 2027",ts:23456}),
  "federalis.compare05.rps3":"save-v1","federalis.compare05.rpm3":JSON.stringify({nm:"Earlier Preview Career",off:"State Senator",when:"Q3 2028",ts:54321})
 };
 const {P,store}=adapter("",seeded);
 assert.equal(store.get("federalis.compare08.rps1"),undefined,"loading the adapter never auto-imports");
 const slots=plain([...P.previousSlots()]);
 assert.deepEqual(slots.map(s=>s.ns),["federalis.compare07.","federalis.compare06.","federalis.compare05."]);
 assert.deepEqual(slots.map(s=>s.slot),["1","2","3"]);
 assert.equal(slots[0].label,"V3 preview (compare07)");assert.equal(slots[0].nm,"V3 Preview Career");
 assert.equal(slots[1].label,"V2 preview (compare06)");assert.equal(slots[1].off,"State Representative");
 assert.equal(slots[2].label,"Earlier preview (compare05)");assert.equal(slots[2].off,"State Senator");
 for(const [ns,slot,label,prefix] of [["federalis.compare07.","1","V3 Preview Career","07"],["federalis.compare06.","2","V2 Preview Career","06"],["federalis.compare05.","3","Earlier Preview Career","05"]]){
  assert.equal(P.importPrevious(ns,slot),true,"import "+ns);
  assert.equal(store.get("federalis.compare08.rps"+slot),seeded[ns+"rps"+slot]);
  assert.equal(store.get("federalis.compare08.rpm"+slot),seeded[ns+"rpm"+slot]);
  assert.equal(store.get("federalis.compare"+prefix+".rps"+slot),seeded[ns+"rps"+slot],"earlier copy stays intact");
  assert.equal(store.get("federalis.compare"+prefix+".rpm"+slot),seeded[ns+"rpm"+slot],"earlier meta stays intact");
 }
 assert.equal(P.importPrevious("federalis.compare05.","9"),false);
 assert.equal(P.importPrevious("federalis.compare08.","1"),false,"current namespace is not an import source");
 store.set("federalis.compare05.rpsA","auto-save");
 assert.deepEqual(plain([...P.previousSlots()].map(s=>s.slot)),["1","2","A","3"]);
 assert.deepEqual(plain([...P.previousSlots()].find(s=>s.slot==="A")),{ns:"federalis.compare05.",label:"Earlier preview (compare05)",slot:"A",nm:"Saved career",off:"",when:"",ts:0});
});
test("builder pins exact V4 inputs including released #281 runtime only and composes Night load order",()=>{
 const b=read("build.py");
 for(const pin of ["aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df","7b9081342c17b983a06c089bed1fee769e2ca600","b24a51ba4a0dc5ec372cd41e6d6800541801fc90","c0f9bac6d27e95f2192f725cfd7cf8c4e6f2de96"])assert.ok(b.includes(pin),pin);
 assert.match(b,/'status':'superseded_by_277'/);
 assert.match(b,/'status':'superseded_by_281'/);
 assert.match(b,/'status':'integrated_preview_only_runtime'/);
 assert.ok(b.includes('79e732ca06a77dc5ec2020216ad8f72ecd5db10e'),'#284 security closure pin');
 assert.match(b,/changed\('281','284',\['src','index\.html'\]/);
 assert.match(b,/changed\('264','281',\['src','index\.html'\]\)!= \{\'index\.html\',\'src\/night\.css\',\'src\/nightview\.js\'\}/);
 assert.match(b,/for f in \['src\/nightview\.js','src\/night\.css'\]:/);
 assert.match(b,/Branch runtime differs from #281/);
 assert.match(b,/for name in \['preview\.js','preview\.css','install\.js','comparison-v4\.css'\]/);
 assert.match(b,/'preview':'federalis\.compare08\.'/);
 assert.match(b,/'previousPreviews':\['federalis\.compare07\.','federalis\.compare06\.','federalis\.compare05\.'\]/);
 assert.match(b,/'nightIntegration':/);
 assert.match(b,/comparison-v4\.css short-desktop refinement keeps presidential A final result and Continue above the fold at 1280x720/);
 assert.match(b,/focus visibility fix in install\.js/);
 assert.ok(b.includes('<script src="src/hq.js"></script>'));
 assert.ok(b.includes('src/nightview.js'));
 assert.ok(b.includes('src/night.css'));
 assert.match(b,/nightview\.js/);
 assert.match(b,/night\.css/);
});
test("overlay CSS scopes render-bounding to panel bodies, keeps campaign actions first and refines short presidential Night A",()=>{
 const c=read("comparison-v4.css"),i=read("install.js");
 assert.match(c,/\.lgx \.lgx-panel > :not\(summary\)\s*\{\s*content-visibility:\s*auto;\s*contain-intrinsic-size:\s*auto 340px;?\s*\}/);
 assert.doesNotMatch(c,/\.lgx \.lgx-panel\s*\{[^}]*content-visibility:\s*auto/,"whole details panel must stay in the accessibility tree");
 assert.match(c,/max-width:\s*1366px/);
 assert.match(c,/#campaign[^{]*\{[^}]*order:\s*-1/);
 assert.match(c,/max-height:\s*780px/);
 assert.match(c,/\.night\.nv-a \.nva-pres \.broadcast-result\s*\{/);
 assert.match(i,/if\(typeof G!=="undefined"&&G\)\{MN\.on=1;mnLoad\(s\.slot\);\}else mnLoad\(s\.slot,1\);/,"import from previous preview while in a career shows the real confirmation");
 assert.match(i,/a\.scrollIntoView\(\{block:"nearest",inline:"nearest"\}\)/,"focused Night control is scrolled into view");
 assert.match(i,/const baseRender=window\.render;/);
 assert.match(i,/window\.__NIGHT_VARIANT__=Preview\.night==="original"\?"":Preview\.night;/);
});
test("start gallery exposes presets, five Legislature choices, three Executive choices and three Night choices safely",()=>{
 const s=read("start.html");
 assert.match(s,/Graphics comparison V4/);
 for(const k of ["dusk","original","ink","studio"])assert.ok(s.includes(`["${k}"`),k);
 for(const k of ["M1","M2","A","B"])assert.ok(s.includes(`["${k}"`),k);
 for(const k of ["original","a","b"])assert.ok(s.includes(`["${k}"`),k);
 for(const k of ["a","b"])assert.ok(s.includes(`["${k}","`),k);
 assert.match(s,/\?look=dusk/);
 assert.match(s,/Election night designs/);
 assert.match(s,/Screens\/"\+sizeKey\+"-night-"\+key\+"\.jpg/);
 assert.match(s,/for\(const \[key,title,desc\] of NIGHT_ENTRIES\)/);
 assert.match(s,/setAttribute\("data-"\+dataKey,dataValue\)/);
 assert.match(s,/federalis\.compare08/);assert.match(s,/federalis\.compare07/);assert.match(s,/federalis\.compare06/);assert.match(s,/federalis\.compare05/);
 assert.match(s,/Import previous preview save/);
 assert.match(s,/FB2's desktop security closure \(#284, 79e732ca\) is released externally/);
 assert.match(s,/Production security clearance requires owner integration of #284/);
 assert.match(s,/Career holdout remains blocked/);
 assert.match(s,/REVISION_ID/);
 assert.equal((s.match(/<dialog /g)||[]).length,1,"one lightbox dialog");
 assert.match(s,/<dialog id="dialog" aria-label="Screenshot">/);
 assert.doesNotMatch(s,/innerHTML\s*=|insertAdjacentHTML|eval\(/,"gallery DOM is built with escaped createElement/textContent only");
});
test("bundle and verification scripts require one direct V4 ZIP, exact pins, Night runtime and 86 gallery images",()=>{
 const b=read("bundle.py"),v=read("verify.cjs");
 assert.match(b,/federalis-graphics-comparison-v4/);
 assert.match(b,/if sp\.check_output\(\['git','status','--porcelain'\]\)\.strip\(\): raise ValueError\('Uncommitted changes'\)/);
 assert.match(b,/k\.lower\(\)\.endswith\('\.zip'\) or data\.startswith\(b'PK\\x03\\x04'\)/);
 assert.match(b,/scenes=\['title','office','elections','press','poll','executive','legislature','night'\]/);
 assert.match(b,/for w in \[1280,1440\]:/);
 assert.match(b,/for night in \['original','a','b'\]:/);
 assert.match(b,/assert assets\.get\(f'Screens\/\{w\}-night-\{night\}\.jpg'\)/);
 assert.match(b,/sources\['securityClosure'\]\['status'\]=='released_external'/);
 assert.match(b,/ZipFile\(dest,'x'\)/);
 assert.match(b,/MANIFEST\.json/);assert.match(b,/sha256=\{k:hashlib\.sha256/);
 assert.match(v,/federalis-graphics-comparison-v4/);
 assert.match(v,/m\.inputs\.pins\["283"\],"aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df"/);
 assert.match(v,/m\.inputs\.pins\["281"\],"c0f9bac6d27e95f2192f725cfd7cf8c4e6f2de96"/);
 assert.match(v,/m\.inputs\.pending\["281"\]\.status,"integrated_preview_only_runtime"/);
 assert.match(v,/m\.inputs\.pins\["284"\],"79e732ca06a77dc5ec2020216ad8f72ecd5db10e"/);
 assert.match(v,/m\.inputs\.securityClosure\.status,"released_external"/);
 assert.match(v,/m\.inputs\.pending\["278"\]\.status,"superseded_by_281"/);
 assert.match(v,/m\.payloadFiles,Object\.keys\(m\.sha256\)\.length\+1/);
 assert.match(v,/imgs\.length===4&&legs\.length===5&&ex\.length===3&&nights\.length===3/);
 assert.match(v,/a\[data-night\][^;]*count\(\),3/);
 assert.match(v,/Preview\.fields\.length===7/);
 assert.match(v,/flagged base tooling is excluded/);
 assert.match(v,/for\(const key of \["original","a","b"\]\)/);
 assert.match(v,/dialog applies Election night change in place/);
});
test("browser evidence scripts cover Night, content-visibility review, imports, contrast and performance",()=>{
 const c=read("check.cjs"),m=read("mix.cjs"),e=read("engage.cjs"),n=read("night.cjs"),cv=read("content-visibility.cjs"),k=read("contrast.cjs"),lp=read("legislature-perf.cjs"),x=read("executive-perf.cjs");
 assert.match(c,/federalis-graphics-comparison-v4/);
 for(const key of ["original","M1","M2","A","B"])assert.ok(c.includes(`"${key}"`)||c.includes(`'${key}'`),`check covers ${key}`);
 for(const key of ["original","a","b"])assert.ok(c.includes(`"${key}"`)||c.includes(`'${key}'`),`check covers Executive ${key}`);
 for(const key of ["original","A","B"])assert.ok(c.includes(`"${key}"`)||c.includes(`'${key}'`),`check covers Night ${key}`);
 assert.match(c,/compare07/);assert.match(c,/compare06/);assert.match(c,/compare05/);
 assert.match(c,/compare07 preview imported explicitly/);assert.match(c,/compare06 preview loaded after confirmation/);assert.match(c,/compare05 preview imported explicitly/);
 assert.match(c,/Replace your current career/);
 assert.match(c,/nightFixture/);assert.match(c,/assertNightShape/);assert.match(c,/mountNight/);assert.match(c,/axe\.run/);
 assert.match(c,/campaign actions visible above command bar at 1280/);
 assert.match(c,/legacy #264 save import roundtrip/);assert.match(c,/slot roundtrip/);
 assert.match(m,/federalis-graphics-comparison-v4/);assert.match(m,/Preview\.night/);assert.match(m,/nightSeen/);assert.match(m,/nightSameQuarter/);
 assert.match(m,/Preview\.executive/);assert.match(m,/execSeen/);
 assert.match(e,/federalis-graphics-comparison-v4/);assert.match(e,/xgt-orders/);assert.match(e,/xgt-desk/);assert.match(e,/Replace opens a real vacancy/);
 assert.match(n,/federalis-graphics-comparison-night-v4/);
 for(const key of ["seatWin","seatLoss","houseWin","houseLoss","govWin","senateWin","presWin","presLoss","primaryLoss","uncontested"])assert.ok(n.includes(key),`night gate covers ${key}`);
 assert.match(n,/Next report advances one batch/);assert.match(n,/Skip jumps to final/);assert.match(n,/Continue marks the night seen/);
 assert.match(n,/You won this race/);assert.match(n,/You lost this race/);assert.match(n,/eliminated in the primary/);assert.match(n,/270 to win/);
 assert.match(n,/Tab\/Shift\+Tab stay inside \.night dialog/);assert.match(n,/focus moves to Continue after final report/);
 assert.match(n,/night render is state-pure/);assert.match(n,/A next quarter save equals Original/);
 assert.match(n,/\[1280,720,1\],\[1440,900,1\],\[1920,1080,1\],\[2560,1600,1\.25\]/);
 assert.match(n,/focused Continue fully visible/);
 assert.match(cv,/federalis-content-visibility-review-v4/);
 assert.match(cv,/Accessibility\.queryAXTree/);assert.match(cv,/all panel summaries remain in the accessibility tree before scrolling/);
 assert.match(cv,/every focused control is visible, hit-testable and has a focus indicator/);
 assert.match(cv,/keyboard focus reaches controls in initially off-screen panels/);
 assert.match(cv,/Tab walk covers every reachable focusable control/);
 assert.match(cv,/layout-shift/);assert.match(cv,/contentvisibilityautostatechange/);
 assert.match(cv,/content-visibility:visible!important/);
 assert.match(k,/federalis-comparison-contrast-v4/);assert.match(k,/screen:"executive-"\+mode/);assert.match(k,/night-"\+\w+\+"-/);
 assert.match(k,/rootSel:".night",scrollSel:".night",night:true/);
 assert.match(x,/federalis-executive-perf-v4/);assert.match(lp,/federalis-legislature-perf-v4/);
 assert.match(lp,/fullP95Ms/);assert.match(lp,/fullP99Ms/);
});
