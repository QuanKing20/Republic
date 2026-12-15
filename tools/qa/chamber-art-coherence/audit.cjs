"use strict";
// FB2 CHAMBER 02 — read-only asset and screenshot inventory. Writes docs/chamber-art-coherence/inventory.json.
// No asset, simulation or source file is changed. Exact references: path, bytes, SHA-256, dimensions, provenance.
const fs=require("fs"),path=require("path"),crypto=require("crypto"),vm=require("vm");
const ROOT=path.resolve(__dirname,"../../..");
const OUT=path.join(ROOT,"docs/chamber-art-coherence/inventory.json");
fs.mkdirSync(path.dirname(OUT),{recursive:true});
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
const rel=p=>path.relative(ROOT,p).replace(/\\/g,"/");
function encodedSize(p){const b=fs.readFileSync(p);if(b.length<30||b.subarray(0,4).toString()!=="RIFF"||b.subarray(8,12).toString()!=="WEBP")return null;const t=b.subarray(12,16).toString();if(t==="VP8X")return {width:1+b.readUIntLE(24,3),height:1+b.readUIntLE(27,3)};if(t==="VP8 "){const off=b.indexOf(Buffer.from([0x9d,0x01,0x2a]));if(off>=0)return {width:b.readUInt16LE(off+3)&0x3fff,height:b.readUInt16LE(off+5)&0x3fff}}if(t==="VP8L"){const n=b.readUInt32LE(21);return {width:(n&0x3fff)+1,height:((n>>14)&0x3fff)+1}}return null}
function scan(dir){let files=0,bytes=0;const dirs=[];if(!fs.existsSync(dir))return {files,bytes,dirs};for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory()){const s=scan(p);files+=s.files;bytes+=s.bytes;dirs.push({name:e.name,files:s.files,bytes:s.bytes})}else if(e.isFile()){files++;bytes+=fs.statSync(p).size}}return {files,bytes,dirs}}
const catalog=vm.runInNewContext(fs.readFileSync(path.join(ROOT,"assets/scenes/index.js"),"utf8")+"\nSCENE_PAINT;",Object.create(null),{timeout:2000});
const provenance=JSON.parse(fs.readFileSync(path.join(ROOT,"assets/scenes/candidate-provenance.json"),"utf8"));
const provBy=Object.fromEntries(provenance.assets.map(a=>[a.key,a]));
const scenes=[];
for(const [key,m] of Object.entries(catalog)){
 const p=path.join(ROOT,"assets/scenes",m.file);
 const bytes=fs.readFileSync(p),dims=encodedSize(p);
 scenes.push({
  key,file:rel(p),width:m.width,height:m.height,bytes:m.bytes,sha256:m.sha256,
  manifestMatches:bytes.length===m.bytes&&sha(bytes)===m.sha256,
  decodedDimensions:dims,
  provenance:provBy[key]?{sourceSha256:provBy[key].sourceSha256,reviewScore:provBy[key].score,issues:provBy[key].issues}:null
 });
}
const portraitDir=path.join(ROOT,"assets/portraits"),wipDir=path.join(ROOT,"assets/portraits_wip");
const portraits=fs.readdirSync(portraitDir).filter(f=>/\.webp$/i.test(f));
const portraitBytes=portraits.reduce((n,f)=>n+fs.statSync(path.join(portraitDir,f)).size,0);
const wip=fs.existsSync(wipDir)?fs.readdirSync(wipDir):[];
const screens=scan(path.join(ROOT,"qa/screenshots"));
const shotFiles=[];
(function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(e.isFile())shotFiles.push(p)}})(path.join(ROOT,"qa/screenshots"));
const relScreensNeedle=/\b(election|elections|press|news|poll|pollwatch|poll-watch)\b|election|press|news|poll/i;
const relevant=shotFiles.filter(p=>relScreensNeedle.test(path.relative(path.join(ROOT,"qa/screenshots"),p))).map(p=>({file:rel(p),bytes:fs.statSync(p).size,mtime:fs.statSync(p).mtime.toISOString()})).sort((a,b)=>a.file.localeCompare(b.file));
const officeProvenance=provenance.assets.map(a=>({key:a.key,sourceSha256:a.sourceSha256,reviewScore:a.score,issues:a.issues}));
const used={
 elections:{context:"Elections (D · Chamber Console, E · Chamber Folio — no scene plate)",key:null,file:null,reference:null,excluded:{key:"campaign-hq",file:"assets/scenes/campaign-hq.webp",reason:"Owner previously rejected campaign-hq.webp as mismatched; pixel inspection shows a bright generic training room with blank corkboards and party-colour board, no campaign-specific cues and no fit with the dark Chamber C reference. No existing Elections plate has demonstrated fit; both treatments stay plate-free."}},
 press:{context:"Press front page (C · Chamber Gallery)",key:"news-room",file:"assets/scenes/news-room.webp",reference:scenes.find(s=>s.key==="news-room")},
 pollWatch:{context:"Poll Watch (C · Chamber Gallery)",key:"news-room",file:"assets/scenes/news-room.webp",reference:scenes.find(s=>s.key==="news-room"),note:"No poll-specific plate exists in assets/scenes; used as the labeled newsroom research desk."}
};
const out={
 schema:"republic-chamber-art-inventory-v1",
 generatedAt:new Date().toISOString(),
 base:"aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df",
 cReference:{pin:"266",head:"9c2b61e0a7c558863b8dfaa62545a84e3a303156",file:"tools/qa/opening/opening.css",selector:".op-C",tokens:{paper:"#10151c",panel:"#1b2128",ink:"#fff4d9",soft:"#d3cabb",line:"#59554e",accent:"#f4cd85",inverse:"#261a10"},displaySerif:"Georgia",uiSans:"Segoe UI"},
 sceneManifest:{file:"assets/scenes/index.js",count:scenes.length,totalBytes:scenes.reduce((n,s)=>n+s.bytes,0),allManifestHashesMatch:scenes.every(s=>s.manifestMatches),assets:scenes},
 sceneProvenance:{file:"assets/scenes/candidate-provenance.json",schema:provenance.schema,base:provenance.base,reviewModel:provenance.reviewModel,digest:provenance.digest,gate:provenance.gate,assets:officeProvenance,note:"Scores are local VL review scores and do not constitute owner visual approval."},
 portraits:{dir:"assets/portraits",webpCount:portraits.length,bytes:portraitBytes,wipDir:"assets/portraits_wip",wipCount:wip.length,wipBytes:scan(wipDir).bytes,note:"Portraits are character art (500 WebP files in assets/portraits plus 1 WIP file), not scene plates; our overlay uses the existing portrait() helper only."},
 screenshots:{
  dir:"qa/screenshots",aliasedPath:"QA/screenshots (same directory on Windows case-insensitive filesystem)",
  files:screens.files,bytes:screens.bytes,topLevelDirs:screens.dirs.sort((a,b)=>b.files-a.files).slice(0,20),
  relevantCount:relevant.length,
  relevantFiles:relevant.slice(0,80),
  comparisonGallery:"dist/Comparison/Screens (generated by verification, not tracked source); docs/comparison-1215-v3 records prior V3 evidence"
 },
 usedArt:used,
 gaps:[
  {context:"Elections",finding:"The current baseline and Elections A/B/C draw no decorative scene art; the baseline elections-masthead art was removed. campaign-hq.webp is the only semantically named Elections plate, but pixel inspection shows a bright generic training room with blank corkboards and no campaign-specific cues; the owner previously rejected it as mismatched, so it is not used. No existing plate has demonstrated fit.",recommendation:"Keep both new Elections treatments plate-free (D Chamber Console portrait-led, E Chamber Folio typographic). Do not restore campaign-hq.webp. Commission or source a reviewed Elections-specific plate before any Elections art treatment; no approval inferred. No change to A/B/C."},
  {context:"Press / Poll Watch",finding:"news-room.webp is a broadcast/polling studio, not a print newsroom. No poll-specific data plate exists in assets/scenes.",recommendation:"Use news-room.webp as a labeled newsroom/research desk in Gallery; keep Folio typographic; do not present it as a specific election or poll result."},
  {context:"National map",finding:"national-atlas.webp is an office/globe scene, not a map; the working map is inline SVG/atlas data, not a scene asset.",recommendation:"Keep real map/atlas data; do not use national-atlas.webp as a map thumbnail."},
  {context:"Provenance",finding:"candidate-provenance.json covers 10 scene assets and marks final visual approval pending; owner approval is not inferred beyond Opening C.",recommendation:"Record provenance and gaps; request owner review before any production promotion."}
 ]
};
fs.writeFileSync(OUT,JSON.stringify(out,null,2)+"\n");
console.log(rel(OUT),scenes.length,scenes.every(s=>s.manifestMatches),portraits.length,screens.files,relevant.length);
