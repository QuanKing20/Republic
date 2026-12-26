"use strict";
// Local-only development profile. Historical root source/evidence remains untouched.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),http=require("node:http"),cp=require("node:child_process"),assert=require("node:assert/strict");
const MANIFEST_PIN="5fc111229b987c3ad87436100008113d411da6b7692ce77fc16cfc612a8ac5bc";
const IMPORT_PIN="6af981a84ba3616018970466fd823d3dfa6f8650774416a1e44c5df6ee6f36ae";
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
const gitBlob=b=>crypto.createHash("sha1").update(Buffer.from("blob "+b.length+"\0")).update(b).digest("hex");
function lf(b){
 const t=b.toString("utf8");assert.ok(Buffer.from(t,"utf8").equals(b),"Invalid UTF-8 runtime source");
 assert.ok(!/\r(?!\n)/.test(t),"Lone CR runtime source");
 const n=(t.match(/\n/g)||[]).length,c=(t.match(/\r\n/g)||[]).length;
 assert.ok(c===0||c===n,"Mixed line endings in runtime source");
 return c?Buffer.from(t.replace(/\r\n/g,"\n"),"utf8"):b
}
const types={".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".ico":"image/x-icon",".woff":"font/woff",".woff2":"font/woff2",".ttf":"font/ttf",".txt":"text/plain; charset=utf-8"};
const textExt=new Set([".html",".js",".css",".json",".svg",".txt"]);
function readSafe(root,relative){
 if(!relative||relative.includes("\\")||relative.split("/").some(x=>!x||x==="."||x===".."||x.startsWith(".")))throw Error("Unsafe profile path: "+relative);
 let p=root;
 for(const part of relative.split("/")){p=path.join(p,part);if(fs.lstatSync(p).isSymbolicLink())throw Error("Symlink rejected: "+relative)}
 const rel=path.relative(root,fs.realpathSync(p));if(!rel||rel.startsWith(".."+path.sep)||path.isAbsolute(rel)||!fs.statSync(p).isFile())throw Error("Unsafe profile file: "+relative);
 return fs.readFileSync(p)
}
const INVENTORY_SHA="f1a4e4114a5f1bee76f87013e7d44ba0223cc2483128bc6a4b0dc7e9b82a6a97";
// Included in the portable launcher at build time. All runtime bytes are
// allowlisted at build time, then rechecked before binding the loopback port.
function assertDependencies(files){
 const origin="http://localhost",check=(owner,ref)=>{
  if(!ref||ref.startsWith("#"))return;
  const url=new URL(ref,origin+owner);
  if(url.origin===origin)assert.ok(files.has(decodeURIComponent(url.pathname)),"Unlisted "+owner.slice(1)+" dependency: "+url.pathname);
 };
 const page=files.get("/index.html").bytes.toString("utf8").replace(/<!--[\s\S]*?-->/g,"");
 for(const [tag] of page.matchAll(/<(?:script|link|img|source|audio|video)\b[^>]*>/gi)){
  for(const m of tag.matchAll(/\s(?:src|href|poster)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi))check("/index.html",m[1]||m[2]||m[3]);
 }
 for(const [name,{bytes}] of files){
  if(!name.endsWith(".css"))continue;
  const css=bytes.toString("utf8").replace(/\/\*[\s\S]*?\*\//g,"");
  for(const m of css.matchAll(/url\(\s*(?:"([^"]+)"|'([^']+)'|([^\s)]+))\s*\)/gi))check(name,m[1]||m[2]||m[3]);
  for(const m of css.matchAll(/@import\s+(?:"([^"]+)"|'([^']+)')/gi))check(name,m[1]||m[2]);
 }
 // Scene artwork is selected dynamically by scenes.js; HTML/CSS scanning alone
 // cannot detect a valid-looking inventory that omits a catalog image.
 const scenePath="/assets/scenes/index.js",scene=files.get(scenePath);
 if(scene){
  const match=scene.bytes.toString("utf8").match(/const SCENE_PAINT\s*=\s*(\{[\s\S]*?\});/);
  assert.ok(match,"Invalid scene catalog");
  const catalog=JSON.parse(match[1]);
  for(const [key,entry] of Object.entries(catalog)){
   assert.ok(/^[a-z0-9-]+$/.test(key)&&entry&&entry.file===key+".webp","Invalid scene catalog entry: "+key);
   const name="/assets/scenes/"+entry.file;
   check(scenePath,entry.file);
   const bytes=files.get(name).bytes;
   assert.equal(bytes.length,entry.bytes,"Scene catalog byte size mismatch: "+key);
   assert.equal(sha(bytes),entry.sha256,"Scene catalog hash mismatch: "+key);
  }
 }
}
function snapshot(root, profileDir) {
 const raw = readSafe(profileDir, "inventory.json");
 assert.equal(sha(raw), INVENTORY_SHA, "Changed package inventory");
 const manifest = JSON.parse(raw), files = new Map();
 for (const [name, digest] of Object.entries(manifest)) {
  const bytes = readSafe(root, name);
  assert.equal(sha(bytes), digest, "Missing or changed package file: " + name);
  files.set("/" + name, {bytes, type: types[path.extname(name)]});
 }
 // A valid inventory hash alone cannot detect omitted entry-page or stylesheet dependencies.
 assertDependencies(files);
 return {m:{port:47725}, files, receipt:{files:files.size, hash:INVENTORY_SHA}};
}
function start(root,{baseLine=false,ui=true,worker=true,power="off",desktop=false,profileDir=__dirname,testPort}={}){
 assert.ok(typeof baseLine==="boolean"&&typeof ui==="boolean"&&typeof worker==="boolean"&&["off","partition","scalar","hybrid"].includes(power),"Invalid runtime options");
if(desktop)assert.equal(power,"off","Desktop uses original arithmetic");
 if(baseLine)assert.ok(ui&&worker&&power==="off","Baseline uses unmodified file/storage behaviour");
 const snap=snapshot(root,profileDir,{baseline:baseLine}),port=testPort??(baseLine?snap.m.baselinePort:snap.m.port);
 assert.ok(Number.isInteger(port)&&port>=1024&&port<=65535,"Invalid port");
 const host="127.0.0.1:"+port,origin="http://"+host,query=baseLine?"":"?storage=idb&saveworker="+(worker?"1":"0")+(ui?"&tfui=1":"")+"&pid75=1&ch80=1&ch79=on&ch76=on&ch70c=B&ch70h=A&ch67l=A&ch67s=B&ch59=on&ch59v=A&elx=1&ofx=1&ch89=1&ch57cat=1&ch92=1&ch94=1&ch95=1&ch96=1&ch97=1&ch98=1&ch100=1&ch101=1&ch102=1&ch103=1&ch104=1&ch105=1&ch106=1&ch107=1&ch109=1&techsave=1",url=origin+"/index.html"+query;
 // Only the verified HTML's boot scripts may run inline. The classic UI
 // still uses event-handler attributes, kept separate from script elements.
 const html=snap.files.get("/index.html").bytes.toString("utf8").replace(/\r\n?/g,"\n");
 const boot=[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m=>
  "'sha256-"+crypto.createHash("sha256").update(m[1]).digest("base64")+"'");
 const security={"X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Referrer-Policy":"no-referrer","Cache-Control":"no-store","Content-Security-Policy":"default-src 'self'; script-src 'self'; script-src-elem 'self' "+boot.join(" ")+"; script-src-attr 'unsafe-inline'; frame-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"};
 const server=http.createServer((req,res)=>{
  if(req.headers.host!==host||req.headers.origin&&req.headers.origin!==origin){res.writeHead(403,security);res.end();return}
  if(!["GET","HEAD"].includes(req.method)){res.writeHead(405,{...security,Allow:"GET, HEAD"});res.end();return}
  try{
   // Match only allowlisted path; do not resolve anything from the live filesystem.
   const rawPath=req.url.split("?")[0],p=decodeURIComponent(rawPath);
   if(!p.startsWith("/")||p.includes("\\")||p.includes("\0")||p.split("/").some(x=>x==="."||x===".."||x.startsWith(".")))throw Error("Forbidden path");
   // A bookmark to the bare index must not silently disable the configured default.
   // Explicit qualified/rollback URLs remain supported for intentional QA.
   if(p==="/"||p==="/index.html"){
    const params=new URLSearchParams(req.url.includes("?")?req.url.slice(req.url.indexOf("?")+1):"");
    // Restoring a previous default tab bypasses the root redirect.
    // Rollback must also disable the worker when saveworker is absent.
    const target=new URL(url),nat=params.get("nat");
    if(!desktop&&params.get("storage")==="local")target.searchParams.set("storage","local");
    if(nat!==null&&/^[012]$/.test(nat))target.searchParams.set("nat",nat);
    // Design choices are safe presentation options; never carry storage, worker
    // or arithmetic flags from a stale bookmark.
    for(const [key,allowed] of Object.entries({look:["dusk","ink","studio","original"],leg:["original","M1","M2","A","B"],graphics:["off"]})){
     const value=params.get(key);if(allowed.includes(value))target.searchParams.set(key,value);
    }
    if(p==="/"||params.toString()!==target.searchParams.toString()){
     res.writeHead(302,{...security,Location:target.href});res.end();return
    }
   }
   if(p==="/favicon.ico"){res.writeHead(204,security);res.end();return}
   const file=snap.files.get(p);if(!file)throw Error("Unlisted path");
   res.writeHead(200,{...security,"Content-Type":file.type,"Content-Length":file.bytes.length});res.end(req.method==="HEAD"?undefined:file.bytes)
  }catch(e){res.writeHead(404,security);res.end()}
 });
 return {url,origin,receipt:snap.receipt,server,listen:()=>new Promise((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",()=>{server.removeListener("error",reject);resolve(url)})})}
}
module.exports={start,snapshot,assertDependencies};
