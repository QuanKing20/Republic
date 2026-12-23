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
function manifest(profileDir){
 const raw=lf(readSafe(fs.realpathSync(profileDir),"manifest.json"));assert.equal(sha(raw),MANIFEST_PIN,"Runtime profile manifest pin mismatch");
 const m=JSON.parse(raw);assert.equal(m.schema,"republic.runtime-profile/1");
 // The original manifest still authenticates all historical base files.
 // Verify the import profile before applying the successor overlays.
 const next=lf(readSafe(fs.realpathSync(profileDir),"manifest-import.json"));
 assert.equal(sha(next),IMPORT_PIN,"Import profile manifest pin mismatch");
 const imports=JSON.parse(next);
 assert.equal(imports.schema,"republic.import-profile/1");
 assert.equal(imports.parentSha256,MANIFEST_PIN);
 // Worker recovery and Continue ordering retain the original base pins.
 m.files["src/save-browser.js"].overlaySha256="ecf100a65140d2863d87765ab00924851cf23520e191b668d9a72e0791e6debe";
 m.files["src/menu.js"].overlaySha256="67863c98e69e253ec4dece29ebf80854e32ac3e39834b49cfb32335aadb31e7d";
 // Extend the verified profile in memory. Keep its original manifest and
 // historical save adapter intact for baseline and package comparisons.
 m.files["src/save-store.js"]={
  baseSha256:"bdcfe747eabfdb47e9ad331fd13f7883d5889b547e60417ee40bf92066fb1333",
  overlaySha256:"55b601210abe302ccbfa430efe1f4be12b1a2a046d32dd30dfd92fa69a86757c"
 };
 return m
}
function snapshot(root,profileDir=__dirname,{baseline=false}={}){
 root=fs.realpathSync(root);profileDir=fs.realpathSync(profileDir);
 const m=manifest(profileDir);
 const git=(...args)=>cp.execFileSync("git",["-C",root,...args],{maxBuffer:16*1024*1024});
 const head=git("rev-parse","HEAD").toString().trim();assert.match(head,/^[\da-f]{40}$/,"Requires SHA-1 repository checkout");
 const records=git("ls-tree","-r","-z","HEAD","--","index.html","src","assets").toString("utf8").split("\0").filter(Boolean);
 const files=new Map(),inventory={};let total=0;
 for(const record of records){
  const match=/^(\d+) (\w+) ([a-f0-9]{40})\t(.+)$/.exec(record);assert.ok(match,"Invalid Git tree entry");
  const [,mode,type,hash,k]=match,ext=path.extname(k).toLowerCase();
  if(k!=="index.html"&&!k.startsWith("src/")&&!k.startsWith("assets/"))throw Error("Unexpected runtime path");
  // Do not serve unrelated project data, secret files, nested HTML, or unknown extensions.
  if(!types[ext]||ext===".html"&&k!=="index.html"||k.split("/").some(x=>x.startsWith(".")))continue;
  assert.ok(type==="blob"&&["100644","100755"].includes(mode),"Non-regular runtime file: "+k);
  assert.ok(!files.has("/"+k),"Duplicate runtime file: "+k);
  const raw=readSafe(root,k),bytes=gitBlob(raw)===hash?raw:textExt.has(ext)&&gitBlob(lf(raw))===hash?lf(raw):null;
  assert.ok(bytes,"Uncommitted or corrupted runtime file: "+k+" (commit changes or use a clean checkout)");
  let served=bytes;
  if(k==="index.html")assert.equal(sha(lf(bytes)),m.indexSha256,"Historical index pin mismatch");
  if(m.files[k]){
   const pin=m.files[k];assert.equal(sha(lf(bytes)),pin.baseSha256,"Historical base pin mismatch: "+k);
   const overlay=lf(readSafe(profileDir,"overlay/"+path.basename(k)));assert.equal(sha(overlay),pin.overlaySha256,"Overlay pin mismatch: "+k);
   if(!baseline)served=overlay;
  }
  total+=served.length;assert.ok(total<=192*1024*1024,"Runtime snapshot exceeds memory budget");
  files.set("/"+k,{bytes:served,type:types[ext]});inventory[k]={base:hash,served:sha(served)}
 }
 assert.ok(files.has("/index.html"),"Missing root index");
 for(const k of [...Object.keys(m.files),"src/save-store.js","src/save-worker.js","src/main.js"])assert.ok(files.has("/"+k),"Missing required runtime source: "+k);
 // Reject missing index dependency before opening a browser.
 for(const [,k] of files.get("/index.html").bytes.toString("utf8").matchAll(/(?:src|href)="((?:src|assets)\/[^"]+)"/g))assert.ok(files.has("/"+k),"Missing runtime dependency: "+k);
 assert.equal(git("rev-parse","HEAD").toString().trim(),head,"Checkout changed during snapshot");
 const fingerprint=sha(Buffer.from(JSON.stringify(Object.entries(inventory).sort(([a],[b])=>a.localeCompare(b)))));
 return {m,files,receipt:{head,baseline,files:files.size,bytes:total,hash:fingerprint,inventory}}
}
function start(root,{baseLine=false,ui=true,worker=true,power="off",desktop=false,profileDir=__dirname,testPort}={}){
 assert.ok(typeof baseLine==="boolean"&&typeof ui==="boolean"&&typeof worker==="boolean"&&["off","partition","scalar","hybrid"].includes(power),"Invalid runtime options");
if(desktop)assert.equal(power,"off","Desktop uses original arithmetic");
 if(baseLine)assert.ok(ui&&worker&&power==="off","Baseline uses unmodified file/storage behaviour");
 const snap=snapshot(root,profileDir,{baseline:baseLine}),port=testPort??(baseLine?snap.m.baselinePort:snap.m.port);
 assert.ok(Number.isInteger(port)&&port>=1024&&port<=65535,"Invalid port");
 const host="127.0.0.1:"+port,origin="http://"+host,query=baseLine?"":"?storage=idb&saveworker="+(worker?"1":"0")+(ui?"&tfui=1":"")+(power==="off"?"":"&tfpower="+power),url=origin+"/index.html"+query;
 const security={"X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Referrer-Policy":"no-referrer","Cache-Control":"no-store","Content-Security-Policy":"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"};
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
    const staleProfile=desktop&&!ui&&!worker&&params.get("storage")==="idb"&&
     (params.get("saveworker")!=="0"||params.has("tfui")||params.has("tfpower"));
    if(p==="/"||(!baseLine&&!params.has("storage"))||staleProfile){
     // Carry only the game's validated national view through the launch redirect.
     const target=new URL(url),nat=params.get("nat");
     if(nat!==null&&/^[012]$/.test(nat))target.searchParams.set("nat",nat);
     res.writeHead(302,{...security,Location:target.href});res.end();return
    }
   }
   const file=snap.files.get(p);if(!file)throw Error("Unlisted path");
   res.writeHead(200,{...security,"Content-Type":file.type,"Content-Length":file.bytes.length});res.end(req.method==="HEAD"?undefined:file.bytes)
  }catch(e){res.writeHead(404,security);res.end()}
 });
 return {url,origin,receipt:snap.receipt,server,listen:()=>new Promise((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",()=>{server.removeListener("error",reject);resolve(url)})})}
}
function parseArgs(a){assert.ok(a.length===new Set(a).size&&a.every(x=>["--baseline","--no-ui","--sync","--power=off","--power=partition","--power=scalar","--power=hybrid"].includes(x))&&a.filter(x=>x.startsWith("--power=")).length<=1,"Options: --baseline OR --no-ui --sync --power=off|partition|scalar|hybrid");return {baseLine:a.includes("--baseline"),ui:!a.includes("--no-ui"),worker:!a.includes("--sync"),power:a.find(x=>x.startsWith("--power="))?.split("=")[1]||"off"}}
if(require.main===module){try{const lab=start(path.resolve(__dirname,"../.."),parseArgs(process.argv.slice(2)));lab.listen().then(url=>console.log("Republic isolated repository runtime profile; dedicated test profile only. Original source retained.\n"+url+"\nSnapshot "+lab.receipt.hash+" ("+lab.receipt.files+" files)")).catch(e=>{console.error(e.message);process.exitCode=1})}catch(e){console.error(e.message);process.exitCode=1}}
module.exports={start,snapshot,parseArgs,manifest,sha,gitBlob};
