"use strict";
// Autonomous art QA. Default requires a real local model and calibrated evidence.
// --structural-only is an inexpensive CI gate, never a claim that model quality passed.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),{pathToFileURL}=require("node:url");
const ROOT=path.resolve(__dirname,"../../.."),OUT=path.join(ROOT,"qa-report","visual-style"),MODEL=process.env.REPUBLIC_STYLE_MODEL||"qwen3-vl:4b-instruct",URL="http://127.0.0.1:11434/api/chat";
const DIM=["paintedCoherence","environmentCredibility","textureDetail","paletteCoherence","cartoonSeverity"];
const SCHEMA={type:"object",additionalProperties:false,required:[...DIM,"reason"],properties:{...Object.fromEntries(DIM.map(k=>[k,{type:"integer",minimum:0,maximum:100}])),reason:{type:"string",minLength:1,maxLength:600}}};
function valid(x){return !!x&&Object.keys(x).length===DIM.length+1&&DIM.every(k=>Number.isInteger(x[k])&&x[k]>=0&&x[k]<=100)&&typeof x.reason==="string"&&x.reason.trim().length>0&&x.reason.length<=600}
function judge(x){if(!valid(x))throw Error("Vision model returned invalid rubric");const score=(x.paintedCoherence+x.environmentCredibility+x.textureDetail+x.paletteCoherence)/4;return {score,pass:score>=70&&x.cartoonSeverity<=25&&x.paintedCoherence>=65&&x.environmentCredibility>=65}}
function consensus(a,b){const A=judge(a),B=judge(b);const spread=Math.max(...DIM.map(k=>Math.abs(a[k]-b[k])));return {pass:A.pass&&B.pass&&spread<=25,spread,ratings:[a,b],scores:[A.score,B.score]}}
function calibration(positive,negative){return positive.pass&&!negative.pass&&negative.ratings.every(r=>r.cartoonSeverity>=45)}
function selfTest(){const good={paintedCoherence:85,environmentCredibility:85,textureDetail:80,paletteCoherence:85,cartoonSeverity:10,reason:"fixture"},bad={...good,cartoonSeverity:90,paintedCoherence:20};assert.equal(judge(good).pass,true);assert.equal(judge(bad).pass,false);assert.equal(consensus(good,bad).pass,false);assert.equal(calibration(consensus(good,good),consensus(bad,bad)),true);assert.equal(calibration(consensus(good,good),consensus(good,good)),false);assert.throws(()=>judge({...good,cartoonSeverity:"10"}));console.log("Visual rubric self-test passed (synthetic scores only).")}
const hash=b=>crypto.createHash("sha256").update(b).digest("hex");
async function rate(candidate,references,second=false){
 const prompt="You are an independent visual QA examiner for a mature political strategy game. The first "+references.length+" images are ORIGINAL painted character reference art; the FINAL image is the candidate ENVIRONMENT only. Compare the artistic rendering, not subject matter. Assess painterly coherence with the existing portraits, credible contemporary surroundings, visible material/light/texture, restrained matching palette, and cartoon severity (flat vector cutouts, toy-like geometry, childish illustrative scenery). Do not penalize stylization itself. A neutral UI surface is not evidence of a painted environment. No text/face identity judgments. Score each integer 0..100; cartoonSeverity 100 means clearly childish/flat; the four other scores 100 mean excellent. "+(second?"Independently look for specific mismatched visual evidence; do not award a pass merely for dark colors.":"Evaluate concrete rendering evidence, not whether the scene is political.")+" Return the JSON schema only.";
 const res=await fetch(URL,{method:"POST",headers:{"content-type":"application/json"},signal:AbortSignal.timeout(120000),body:JSON.stringify({model:MODEL,stream:false,format:SCHEMA,options:{temperature:0,seed:second?23:17,num_predict:512},messages:[{role:"user",content:prompt,images:[...references,candidate].map(b=>b.toString("base64"))}]})});
 if(!res.ok)throw Error("Local vision request failed: "+res.status);
 const result=await res.json(),x=JSON.parse(result.message.content);if(!valid(x))throw Error("Invalid structured vision response");return x;
}
async function evaluate(candidate,refs){return consensus(await rate(candidate,refs),await rate(candidate,[...refs].reverse(),true))}
async function run(){
 selfTest();const structuralOnly=process.argv.includes("--structural-only"),report={mode:structuralOnly?"structural-only":"calibrated-vision",model:structuralOnly?null:MODEL,structural:[],vision:[],calibration:null,status:"blocked",limitations:["Scores are provisional, not a validated universal art classifier.","Repeated calls to the same model are not independent models.","Only rendered decorative environments are evaluated; no portrait modifications."]};
 fs.mkdirSync(OUT,{recursive:true});let browser;
 try{
 const {execFileSync}=require("node:child_process");report.commit=execFileSync("git",["rev-parse","HEAD"],{cwd:ROOT,encoding:"utf8"}).trim();report.assetManifestSha256=hash(fs.readFileSync(path.join(ROOT,"assets/scenes/index.js")));
 const {chromium}=require("playwright");browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on("pageerror",e=>errors.push(e.message));await page.goto(pathToFileURL(path.join(ROOT,"index.html")).href);
 await page.evaluate(()=>{ST.pf=1;newGame({st:"OH",pt:"D",sd:42,nm:"Style QA",ix:-30,start:"office",se:"comp",pri:["edu","hlt"]});G.intro=0;render()});
 // Test every gameplay tab; reject legacy scene SVGs, NOT functional SVG icons/maps/portraits.
 const tabs=await page.evaluate(()=>TABS.map(t=>t[0]));
 for(const name of tabs){
 await page.evaluate(n=>{tab=n;PRO=null;render();scrollTo(0,0)},name);
 const findings=await page.evaluate(()=>({legacy:document.querySelectorAll(".scene>svg.bgs,.command-office>svg.bgs,.xhero>svg.scene").length,painted:[...document.querySelectorAll(".scene-paint")].map(e=>e.dataset.scene||null),text:document.querySelector("main.view")?.innerText.length||0}));
 report.structural.push({screen:name,...findings});assert.equal(findings.legacy,0,"Rejected decorative vector scene on "+name);assert.ok(findings.text>0,"Empty screen "+name);
 }
 // Controlled executive scene and all role asset mappings.
 for(const off of [-1,0,1,2]){
 await page.evaluate(off=>{newGame({st:"OH",pt:"D",sd:42,nm:"Style QA",ix:-30,start:off===-1?"citizen":"office",se:"comp",pri:["edu","hlt"]});G.intro=0;if(off===1||off===2){G.off=off;setExec(off===2?"pres":"gov",G.me);G.me.P=1;syncSeat();refreshDist();CHALL.forEach(organize);G.cap=slotMax()}tab="Office";render()},off);
 const legacy=await page.locator(".scene>svg.bgs,.command-office>svg.bgs,.xhero>svg.scene").count();assert.equal(legacy,0);report.structural.push({screen:"Office role "+off,legacy});
 }
 assert.deepEqual(errors,[]);report.structuralPassed=true;
 if(structuralOnly){report.status="structural-pass-vision-not-run";return}
 const tags=await fetch("http://127.0.0.1:11434/api/tags",{signal:AbortSignal.timeout(5000)});if(!tags.ok)throw Error("Local model inventory unavailable");const models=(await tags.json()).models||[],entry=models.find(m=>m.name===MODEL||m.model===MODEL);if(!entry||typeof entry.digest!=="string"||!entry.digest)throw Error("Required local vision model missing");report.modelDigest=entry.digest;
 // Raw approved original portraits, sampled across different identities (never retrained/overwritten).
 await page.evaluate(()=>{tab="People";PCH="SH";render();scrollTo(0,0)});
 const paths=await page.locator(".person-card img.pt").evaluateAll(els=>els.slice(0,3).map(e=>e.getAttribute("src")));
 assert.equal(paths.length,3,"Missing original portrait references");
 const refs=[];for(const p of paths){assert.match(p,/^assets\/portraits\/[a-zA-Z0-9_-]+\.webp$/);const f=path.join(ROOT,p);refs.push(fs.readFileSync(f))}
 // Render retired People vector in an isolated test fixture only, never as live game UI.
 await page.evaluate(()=>{const e=document.createElement("div");e.id="style-negative";e.style.cssText="position:fixed;left:0;top:0;width:1100px;height:220px;z-index:99999;background:#141b24";e.innerHTML=sceneArt("people",17);const svg=e.querySelector("svg");svg.style.cssText="width:100%;height:100%";document.body.append(e)});
 const neg=await page.locator("#style-negative").screenshot();await page.locator("#style-negative").evaluate(e=>e.remove());fs.writeFileSync(path.join(OUT,"negative-legacy-people.png"),neg);
 const manifest=await page.evaluate(()=>typeof SCENE_PAINT==="undefined"?{}:SCENE_PAINT);
 const required=["citizen-office","legislative-office","governor-office","president-office"];
 for(const k of required)assert.equal(manifest[k]?.file,k+".webp","Missing required painted reference: "+k);
 const positive=fs.readFileSync(path.join(ROOT,"tools/qa/style-reference/positive/governor-office.webp"));
 const p=await evaluate(positive,refs),n=await evaluate(neg,refs);report.calibration={positive:p,negative:n,pass:calibration(p,n)};
 assert.equal(report.calibration.pass,true,"Model failed known-good/known-bad calibration; block promotion");
 // All four environments, plus actual rendered header crops from four role-specific office screens.
 // Governor calibration sample is explicitly labeled, not held-out evidence.
 for(const k of required){
 const b=fs.readFileSync(path.join(ROOT,"assets/scenes",k+".webp")),result=await evaluate(b,refs);report.vision.push({kind:"asset",key:k,sha256:hash(b),calibrationSample:k==="governor-office",...result});
 }
 for(const off of [-1,0,1,2]){
 await page.evaluate(off=>{newGame({st:"OH",pt:"D",sd:42,nm:"Style QA",ix:-30,start:off===-1?"citizen":"office",se:"comp",pri:["edu","hlt"]});G.intro=0;if(off===1||off===2){G.off=off;setExec(off===2?"pres":"gov",G.me);G.me.P=1;syncSeat();refreshDist();CHALL.forEach(organize);G.cap=slotMax()}tab="Office";render()},off);
 const im=page.locator(".command-office img.scene-paint");await im.evaluate(i=>i.decode());await page.locator(".command-office img.scene-paint.is-ready").waitFor();
 // Save the actual gameplay screenshot as proof; classify just the displayed background image,
 // so labels, buttons and portrait graphics do not distort the art classifier.
 const key=await im.getAttribute("data-scene"),shot=await page.locator(".command-office").screenshot();fs.writeFileSync(path.join(OUT,key+"-rendered.png"),shot);
 const expected=await im.evaluate(e=>({src:e.getAttribute("src"),w:e.naturalWidth,h:e.naturalHeight}));assert.equal(expected.src,"assets/scenes/"+key+".webp");assert.ok(expected.w>0&&expected.h>0);report.structural.push({screen:key,decoded:true,renderedScreenshot:hash(shot)});
 }
 report.repairQueue=report.vision.filter(r=>!r.pass).map(r=>({key:r.key,sha256:r.sha256,action:"regenerate-environment-and-retest",instructions:"Preserve existing portraits and career identities. Replace only this environmental illustration. Match the original painted portrait materials, understated palette, credible contemporary political room, natural directional light and textured rendering. No people, labels, statistics, icons or baked UI.",evidence:r.ratings.map(x=>x.reason),scores:r.scores}));
 fs.writeFileSync(path.join(OUT,"repair-queue.json"),JSON.stringify(report.repairQueue,null,2)+"\n");
 assert.equal(report.vision.length,required.length,"Every required environment must have been rated; an empty list would pass `every` vacuously");
 assert.ok(report.vision.every(r=>r.pass),"One or more painted assets failed the style gate");
 report.status="calibrated-vision-pass";
 }catch(e){report.error=String(e);process.exitCode=1}
 finally{if(browser)await browser.close();fs.writeFileSync(path.join(OUT,"report.json"),JSON.stringify(report,null,2)+"\n");console.log("VISUAL STYLE:",JSON.stringify(report))}
}
if(require.main===module){if(process.argv.includes("--self-test"))selfTest();else run().catch(e=>{console.error(e);process.exitCode=1})}
module.exports={judge,consensus,calibration,valid};
