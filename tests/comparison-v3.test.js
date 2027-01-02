"use strict";
// Focused contracts for the consolidated Graphics Recovery 10 comparison V3 package. These tests read repository
// sources and run the shipped preview adapter in a vm; they never fetch Git objects or need dist/.
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const ROOT=path.resolve(__dirname,".."),Q=path.join(ROOT,"tools/qa/comparison-v3");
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
test("preview adapter exposes six ordered design fields and exact V3 presets",()=>{
 const {P}=adapter();
 assert.deepEqual(plain(P.fields),["opening","shell","elections","press","legislature","executive"]);
 assert.deepEqual(plain(P.presets),{
  dusk:["C","A","C","A","A","a"],ink:["A","A","A","A","A","a"],
  studio:["B","B","B","B","B","b"],original:["original","original","original","original","original","original"]
 });
 for(const k of Object.keys(P.presets)){const q=adapter("?look="+k).P;for(const f of q.fields)assert.equal(q[f],q.presets[k][q.fields.indexOf(f)],k+" "+f);}
 assert.deepEqual(plain([...P.fields.map(k=>P[k])]),plain(P.presets.dusk),"default launcher preset is suggested dark");
 assert.equal(P.lgIndex("original"),0);assert.equal(P.lgIndex("M1"),1);assert.equal(P.lgIndex("M2"),2);assert.equal(P.lgIndex("A"),3);assert.equal(P.lgIndex("B"),4);assert.equal(P.lgIndex("bogus"),0);
});
test("URL query overrides six fields, accepts lowercase Executive values and ignores invalid choices",()=>{
 const {P}=adapter("?look=studio&leg=M2&elections=C&el=A&press=B&shell=original&opening=original&executive=B");
 assert.equal(P.opening,"original");assert.equal(P.shell,"original");assert.equal(P.elections,"C");assert.equal(P.press,"B");assert.equal(P.legislature,"M2");assert.equal(P.executive,"b");
 const q=adapter("?exg=a&el=A").P;assert.equal(q.executive,"a");assert.equal(q.elections,"A");
 const orig=adapter("?executive=original").P;assert.equal(orig.executive,"original");
 const bad=adapter("?look=missing&leg=ZZ&elections=nope&executive=z").P;
 assert.deepEqual(plain([bad.opening,bad.shell,bad.elections,bad.press,bad.legislature,bad.executive]),plain(bad.presets.dusk));
});
test("comparisonStorage uses only compare07 and leaves normal, compare06 and compare05 keys untouched",()=>{
 const {storage,store}=adapter("","rps1");
 store.set("rps1","normal");store.set("federalis.compare05.rps1","older");store.set("federalis.compare06.rps1","v2");
 assert.equal(storage.getItem("rps1"),null);
 storage.setItem("rps1","current");storage.setItem("rps2","two");storage.removeItem("rps1");
 assert.equal(store.get("rps1"),"normal");assert.equal(store.get("federalis.compare05.rps1"),"older");assert.equal(store.get("federalis.compare06.rps1"),"v2");
 assert.equal(store.get("federalis.compare07.rps2"),"two");assert.equal(store.get("federalis.compare07.rps1"),undefined);
});
test("previous preview saves stay isolated until an explicit import copies one from compare06 or compare05",()=>{
 const seeded={
  "federalis.compare06.rps2":"save-v2","federalis.compare06.rpm2":JSON.stringify({nm:"V2 Preview Career",off:"State Representative",when:"Q2 2027",ts:12345}),
  "federalis.compare05.rps3":"save-v1","federalis.compare05.rpm3":JSON.stringify({nm:"Earlier Preview Career",off:"State Senator",when:"Q3 2028",ts:54321})
 };
 const {P,store}=adapter("",seeded);
 assert.equal(store.get("federalis.compare07.rps2"),undefined,"loading the adapter never auto-imports");
 const slots=plain([...P.previousSlots()]);
 assert.deepEqual(slots.map(s=>s.ns),["federalis.compare06.","federalis.compare05."]);
 assert.deepEqual(slots.map(s=>s.slot),["2","3"]);
 assert.equal(slots[0].label,"V2 preview (compare06)");assert.equal(slots[0].nm,"V2 Preview Career");
 assert.equal(slots[1].label,"Earlier preview (compare05)");assert.equal(slots[1].off,"State Senator");
 assert.equal(P.importPrevious("federalis.compare06.","2"),true);
 assert.equal(store.get("federalis.compare07.rps2"),"save-v2");assert.equal(store.get("federalis.compare07.rpm2"),seeded["federalis.compare06.rpm2"]);
 assert.equal(store.get("federalis.compare06.rps2"),"save-v2","compare06 copy stays intact");
 assert.equal(P.importPrevious("federalis.compare05.","3"),true);
 assert.equal(store.get("federalis.compare07.rps3"),"save-v1");assert.equal(store.get("federalis.compare05.rps3"),"save-v1","compare05 copy stays intact");
 assert.equal(P.importPrevious("federalis.compare05.","9"),false);
 assert.equal(P.importPrevious("federalis.compare07.","2"),false,"current namespace is not an import source");
 store.set("federalis.compare05.rpsA","auto-save");
 assert.deepEqual(plain([...P.previousSlots()].map(s=>s.slot)),["2","A","3"]);
 assert.deepEqual(plain([...P.previousSlots()].find(s=>s.slot==="A")),{ns:"federalis.compare05.",label:"Earlier preview (compare05)",slot:"A",nm:"Saved career",off:"",when:"",ts:0});
});
test("builder pins exact released V3 inputs, scopes #277 and composes load order and overlays",()=>{
 const b=read("build.py");
 for(const pin of ["f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f","b24a51ba4a0dc5ec372cd41e6d6800541801fc90","7b9081342c17b983a06c089bed1fee769e2ca600","46a26c2a475d695bd3ae1c12295c306f1a5f65be"])assert.ok(b.includes(pin),pin);
 assert.match(b,/'status':'superseded_by_277'/);
 assert.match(b,/'status':'excluded_pending_release_and_review'/);
 assert.match(b,/if changed\('279','277',\['src','index\.html'\]\)!= \{'src\/career\.js','src\/office\.js','src\/exgov\.css','src\/exgov\.js'\}:/);
 assert.match(b,/for f in \['office\.js','career\.js'\]:/);
 assert.match(b,/src\/exgov\.css/);assert.match(b,/src\/exgov\.js/);
 assert.match(b,/for name in \['preview\.js','preview\.css','install\.js','comparison-v3\.css'\]/);
 assert.match(b,/'proto','opening','elections','media','preview','comparison-v3'/);
 assert.match(b,/<script src="src\/exview\.js"><\/script>\\n<script src="src\/exgov\.js"><\/script>/);
 assert.match(b,/for n in \['opening','elections','media','install'\]/);
 assert.match(b,/src\/comparison-v3\.css/);
 assert.match(b,/render-bounding for off-screen Legislature panels|content-visibility/);
 assert.match(b,/'preview':'federalis\.compare07\.'/);
 assert.match(b,/'previousPreviews':\['federalis\.compare06\.','federalis\.compare05\.'\]/);
 assert.match(b,/LGX\.openRoutine\(this\)/);
});
test("overlay CSS keeps #273 untouched, brings actions above the bar at 1280 and bounds off-screen Legislature panels",()=>{
 const c=read("comparison-v3.css");
 assert.match(c,/max-width:\s*1366px/);
 assert.match(c,/#campaign[^{]*\{[^}]*order:\s*-1/);
 assert.match(c,/content-visibility:\s*auto/);
 assert.match(c,/contain-intrinsic-size:\s*auto 340px/);
 const b=read("build.py");
 assert.match(b,/changed\('270','273',\['src','index\.html'\]\)!= \{'src\/elections\.css','src\/elections\.js'\}/);
});
test("start gallery exposes presets, five Legislature choices, three Executive choices and pending night status",()=>{
 const s=read("start.html");
 assert.match(s,/Graphics comparison V3/);
 for(const k of ["dusk","original","ink","studio"])assert.ok(s.includes(`["${k}"`),k);
 for(const k of ["M1","M2","A","B"])assert.ok(s.includes(`["${k}"`),k);
 for(const k of ["original","a","b"])assert.ok(s.includes(`["${k}"`),k);
 assert.match(s,/\?look=dusk/);
 assert.match(s,/federalis\.compare07/);assert.match(s,/federalis\.compare06/);assert.match(s,/federalis\.compare05/);
 assert.match(s,/Import previous preview save/);
 assert.match(s,/1280×720 Elections comparison puts campaign actions first/);
 assert.match(s,/FB2's Election Night successor remains pending release and independent security\/QA review/);
 assert.match(s,/Career holdout remains blocked/);assert.match(s,/REVISION_ID/);
 assert.equal((s.match(/<dialog /g)||[]).length,1,"one lightbox dialog");
 assert.match(s,/data-exec=/);assert.match(s,/Screens\/\$\{size\.value\}-exec-\$\{key\}\.jpg/);
});
test("package and verification scripts require one direct V3 ZIP, exact pins and 72 gallery images",()=>{
 const b=read("bundle.py"),v=read("verify.cjs");
 assert.match(b,/federalis-graphics-comparison-v3/);
 assert.match(b,/if sp\.check_output\(\['git','status','--porcelain'\]\)\.strip\(\): raise ValueError\('Uncommitted changes'\)/);
 assert.match(b,/\.zip'\) or data\.startswith\(b'PK\\x03\\x04'\)/);
 assert.match(b,/scenes=\['title','office','elections','press','poll','executive','legislature'\]/);
 assert.match(b,/for w in \[1280,1440\]:/);
 assert.match(b,/for m in presets:/);assert.match(b,/for page in scenes:/);
 assert.match(b,/for leg in \['original','M1','M2','A','B'\]:/);
 assert.match(b,/for ex in \['original','a','b'\]:/);
 assert.match(b,/ZipFile\(dest,'x'\)/);
 assert.match(b,/MANIFEST\.json/);assert.match(b,/sha256=\{k:hashlib\.sha256/);
 assert.match(v,/federalis-graphics-comparison-v3/);
 assert.match(v,/m\.inputs\.pins\["277"\],"7b9081342c17b983a06c089bed1fee769e2ca600"/);
 assert.match(v,/m\.inputs\.pins\["279"\],"46a26c2a475d695bd3ae1c12295c306f1a5f65be"/);
 assert.match(v,/m\.inputs\.pending\["278-successor"\]\.status,"excluded_pending_release_and_review"/);
 assert.match(v,/m\.payloadFiles,Object\.keys\(m\.sha256\)\.length\+1/);
 assert.match(v,/imgs\.length===4&&legs\.length===5&&ex\.length===3/);
 assert.match(v,/a\[data-look\][^;]*count\(\),4/);assert.match(v,/a\[data-leg\][^;]*count\(\),5/);assert.match(v,/a\[data-exec\][^;]*count\(\),3/);
 assert.match(v,/for\(const ex of \["original","a","b"\]\)/);
 assert.match(v,/dialog applies Executive change in place/);
});
test("browser evidence scripts cover all six design groups, 1280 actions, Executive controls and contrast",()=>{
 const c=read("check.cjs"),m=read("mix.cjs"),e=read("engage.cjs"),t=read("measure.cjs"),x=read("executive-perf.cjs"),k=read("contrast.cjs"),lp=read("legislature-perf.cjs");
 for(const z of [c,m,e,t])assert.match(z,/legislature|Legislature/i);
 for(const key of ["original","M1","M2","A","B"])assert.ok(c.includes(`"${key}"`)||c.includes(`'${key}'`),`check covers ${key}`);
 for(const key of ["original","a","b"])assert.ok(c.includes(`"${key}"`)||c.includes(`'${key}'`),`check covers Executive ${key}`);
 assert.match(c,/federalis-graphics-comparison-v3/);
 assert.match(c,/legacy #264 save import roundtrip/);assert.match(c,/slot roundtrip/);
 assert.match(c,/actionVisibility/);assert.match(c,/visible===av\.buttons/);
 assert.match(c,/campaign actions visible above command bar at 1280/);
 assert.match(c,/compare07/);assert.match(c,/compare06/);assert.match(c,/compare05/);
 assert.match(c,/compare06 preview imported explicitly/);assert.match(c,/compare05 preview imported explicitly/);assert.match(c,/Export career to file/);
 assert.match(c,/execFixture/);assert.match(c,/assertExecShape/);assert.match(c,/exec-"/);assert.match(c,/axe\.run/);
 assert.match(m,/Preview\.executive/);assert.match(m,/execSeen/);assert.match(m,/xg-a/);assert.match(m,/xg-b/);
 assert.match(e,/xgt-orders/);assert.match(e,/xgt-desk/);assert.match(e,/xgt-cabinet/);assert.match(e,/xgt-budget/);
 assert.match(e,/ordc/);assert.match(e,/Replace opens a real vacancy/);assert.match(e,/Nominate records the nominee/);
 assert.match(e,/budget step changes the real request/);assert.match(e,/ArrowRight/);
 assert.match(e,/injected failure/);assert.match(e,/original screen is shown/);assert.match(e,/read-only Executive/);
 assert.match(e,/save\/load round trip restores the same game/);assert.match(e,/map opens with real paths/);assert.match(e,/projection follows real vote/);
 assert.match(x,/federalis-executive-perf-v3/);assert.match(k,/federalis-comparison-contrast-v3/);assert.match(k,/screen:"executive-"\+mode/);assert.match(lp,/federalis-legislature-perf-v3/);
});
