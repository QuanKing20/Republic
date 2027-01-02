"use strict";
// Focused contracts for the consolidated Graphics Recovery 08 comparison package. These tests read only
// repository sources and run the shipped preview adapter in a vm; they never fetch Git objects or need dist/.
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const ROOT=path.resolve(__dirname,".."),Q=path.join(ROOT,"tools/qa/comparison");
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
test("preview adapter exposes five ordered design fields and exact v2 presets",()=>{
 const {P}=adapter();
 assert.deepEqual(plain(P.fields),["opening","shell","elections","press","legislature"]);
 assert.deepEqual(plain(P.presets),{dusk:["C","A","C","A","A"],ink:["A","A","A","A","A"],studio:["B","B","B","B","B"],original:["original","original","original","original","original"]});
 for(const k of Object.keys(P.presets)){const q=adapter("?look="+k).P;for(const f of q.fields)assert.equal(q[f],q.presets[k][q.fields.indexOf(f)],k+" "+f);}
 assert.deepEqual(plain([...P.fields.map(k=>P[k])]),plain(P.presets.dusk),"default launcher preset is suggested dark");
 assert.equal(P.lgIndex("original"),0);assert.equal(P.lgIndex("M1"),1);assert.equal(P.lgIndex("M2"),2);assert.equal(P.lgIndex("A"),3);assert.equal(P.lgIndex("B"),4);assert.equal(P.lgIndex("bogus"),0);
});
test("URL query overrides preset values and ignores invalid choices",()=>{
 const {P}=adapter("?look=studio&leg=M2&elections=C&el=A&press=B&shell=original&opening=original");
 assert.equal(P.opening,"original");assert.equal(P.shell,"original");assert.equal(P.elections,"C");assert.equal(P.press,"B");assert.equal(P.legislature,"M2");
 const bad=adapter("?look=missing&leg=ZZ&elections=nope").P;
 assert.deepEqual(plain([bad.opening,bad.shell,bad.elections,bad.press,bad.legislature]),plain(bad.presets.dusk));
});
test("comparisonStorage uses only the compare06 namespace and leaves normal keys untouched",()=>{
 const {storage,store}=adapter("","rps1");
 store.set("rps1","normal");store.set("federalis.compare05.rps1","older");store.set("federalis.compare06.rps1","current");
 assert.equal(storage.getItem("rps1"),"current");
 storage.setItem("rps2","two");storage.removeItem("rps1");
 assert.equal(store.get("rps1"),"normal");assert.equal(store.get("federalis.compare05.rps1"),"older");assert.equal(store.get("federalis.compare06.rps1"),undefined);assert.equal(store.get("federalis.compare06.rps2"),"two");
});
test("previous preview saves stay isolated until an explicit import copies one",()=>{
 const seeded={"federalis.compare05.rps2":"save-2","federalis.compare05.rpm2":JSON.stringify({nm:"Earlier Career",off:"State Representative",when:"Q2 2027",ts:77})};
 const {P,store}=adapter("",seeded);
 assert.equal(store.get("federalis.compare06.rps2"),undefined,"loading the adapter never auto-imports");
 assert.deepEqual(plain([...P.previousSlots()]),[{slot:"2",nm:"Earlier Career",off:"State Representative",when:"Q2 2027",ts:77}]);
 assert.equal(P.importPrevious("2"),true);
 assert.equal(store.get("federalis.compare06.rps2"),"save-2");assert.equal(store.get("federalis.compare06.rpm2"),seeded["federalis.compare05.rpm2"]);
 assert.equal(store.get("federalis.compare05.rps2"),"save-2","the earlier preview copy stays intact");
 assert.equal(P.importPrevious("9"),false);assert.equal(P.importPrevious("3"),false,"missing earlier slot cannot import");
 store.set("federalis.compare05.rpsA","auto-save");
 assert.deepEqual(plain([...P.previousSlots()].map(s=>s.slot)),["A","2"]);
 const unnamed=[...P.previousSlots()].find(s=>s.slot==="A");
 assert.deepEqual(plain(unnamed),{slot:"A",nm:"Saved career",off:"",when:"",ts:0});
});
test("builder pins exact released design revisions and composes all scoped hooks",()=>{
 const b=read("build.py");
 for(const pin of ["f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f","b24a51ba4a0dc5ec372cd41e6d6800541801fc90","145e968aa46f916a3ae4a51c2b2bff29cf031a03","b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa"])assert.ok(b.includes(pin),pin);
 assert.match(b,/#272 Executive is intentionally pending/);
 assert.match(b,/'status':'excluded_pending_review'/);
 assert.match(b,/if changed\('270','273',\['src','index\.html'\]\)!= \{'src\/elections\.css','src\/elections\.js'\}/);
 assert.match(b,/if changed\('264','274',\['src','index\.html'\]\)!= \{'index\.html','src\/legislature\.css','src\/legislature\.js','src\/menu\.js','src\/ui\.js'\}/);
 assert.match(b,/electionsBannerH\(\)/,"preserves the #270/#273 Elections masthead hook over #274 menu.js");
 assert.match(b,/LGX\.openRoutine\(this\)/);
 assert.match(b,/openBreakdown\(el\)[\s\S]*openRoutine\(el\)[\s\S]*openRecord\(el\)/);
 assert.match(b,/'preview':'federalis\.compare06\.'/);
 assert.match(b,/'previousPreview':'federalis\.compare05\.'/);
 for(const f of ["preview.js","preview.css","install.js"])assert.ok(b.includes(f),f);
});
test("start gallery exposes presets, five Legislature designs and ownership limits",()=>{
 const s=read("start.html");
 assert.match(s,/Graphics comparison V2/);
 for(const k of ["dusk","original","ink","studio"])assert.ok(s.includes(`["${k}"`),k);
 for(const k of ["M1","M2","A","B"])assert.ok(s.includes(`["${k}"`),k);
 assert.match(s,/\?look=dusk/);
 assert.match(s,/federalis\.compare06/);assert.match(s,/federalis\.compare05/);
 assert.match(s,/Import previous preview save/);assert.match(s,/Executive alternatives remain pending release and independent review/);
 assert.match(s,/Career holdout remains blocked/);assert.match(s,/REVISION_ID/);
 assert.equal((s.match(/<dialog /g)||[]).length,1,"one lightbox dialog");
});
test("package and verification scripts require one direct ZIP, exact pins and 58 gallery images",()=>{
 const b=read("bundle.py"),v=read("verify.cjs");
 assert.match(b,/federalis-graphics-comparison-v2/);
 assert.match(b,/if sp\.check_output\(\['git','status','--porcelain'\]\)\.strip\(\): raise ValueError\('Uncommitted changes'\)/);
 assert.match(b,/\.zip'\) or data\.startswith\(b'PK\\x03\\x04'\)/);
 assert.match(b,/for w in \[1280,1440\]:/);
 assert.match(b,/for m in presets:/);
 assert.match(b,/for page in scenes:/);
 assert.match(b,/for leg in \['original','M1','M2','A','B'\]:/);
 assert.match(b,/ZipFile\(dest,'x'\)/);
 assert.match(b,/MANIFEST\.json/);assert.match(b,/sha256=\{k:hashlib\.sha256/);
 assert.match(v,/federalis-graphics-comparison-v2/);
 assert.match(v,/m\.inputs\.pins\["273"\],"f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f"/);
 assert.match(v,/m\.inputs\.pins\["274"\],"b24a51ba4a0dc5ec372cd41e6d6800541801fc90"/);
 assert.match(v,/m\.inputs\.pending\["272"\]\.status,"excluded_pending_review"/);
 assert.match(v,/m\.payloadFiles,Object\.keys\(m\.sha256\)\.length\+1/);
 assert.match(v,/imgs\.length===4&&legs\.length===5/);
 assert.match(v,/for\(const leg of \["original","M1","M2","A","B"\]\)/);
});
test("browser evidence scripts cover the combined design groups and real actions",()=>{
 const c=read("check.cjs"),m=read("mix.cjs"),e=read("engage.cjs"),t=read("measure.cjs");
 for(const x of [c,m,e,t])assert.match(x,/legislature|Legislature/i);
 for(const k of ["original","M1","M2","A","B"])assert.ok(c.includes(`"${k}"`)||c.includes(`'${k}'`),`check covers ${k}`);
 assert.match(c,/legacy #264 save import roundtrip/);assert.match(c,/slot roundtrip/);assert.match(c,/compare06/);
 assert.match(c,/fund\(\)/);assert.match(c,/advance a quarter|#bar button\.big/);assert.match(c,/previous preview imported explicitly/);
 assert.match(c,/Export career to file/);assert.match(c,/main\.view/);assert.match(c,/axe\.run/);
 assert.match(e,/openRoutine/);assert.match(e,/offerAm|Amend the bill/);assert.match(e,/\.lgx-caucus button/);assert.match(e,/adBuy/);
 assert.match(e,/map opens with real paths/);assert.match(e,/projection follows real vote/);assert.match(e,/no campaign-hq scene art/);
 assert.match(m,/Preview\.legislature/);assert.match(m,/Preview\.elections/);assert.match(m,/Preview\.press/);
});
