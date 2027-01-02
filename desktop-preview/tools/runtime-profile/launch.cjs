"use strict";
// Local-only development profile. Historical root source/evidence remains untouched.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),http=require("node:http"),cp=require("node:child_process"),assert=require("node:assert/strict");
const {PLAY_SETTINGS}=require("../../src/play-settings.js"); // the one list, shared with index.html opened by double-click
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
const types={".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".svg":"image/svg+xml",".webp":"image/webp",".ogg":"audio/ogg",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".ico":"image/x-icon",".woff":"font/woff",".woff2":"font/woff2",".ttf":"font/ttf",".txt":"text/plain; charset=utf-8"};
const textExt=new Set([".html",".js",".css",".json",".svg",".txt"]);
function readSafe(root,relative){
 if(!relative||relative.includes("\\")||relative.split("/").some(x=>!x||x==="."||x===".."||x.startsWith(".")))throw Error("Unsafe profile path: "+relative);
 let p=root;
 for(const part of relative.split("/")){p=path.join(p,part);if(fs.lstatSync(p).isSymbolicLink())throw Error("Symlink rejected: "+relative)}
 const rel=path.relative(root,fs.realpathSync(p));if(!rel||rel.startsWith(".."+path.sep)||path.isAbsolute(rel)||!fs.statSync(p).isFile())throw Error("Unsafe profile file: "+relative);
 return fs.readFileSync(p)
}
const INVENTORY_SHA="3ee27ffea5561baaacce70fbe8b042220bf28666d20ffad05b11a021c2485974";
// Included in the portable launcher at build time. All runtime bytes are
// allowlisted at build time, then rechecked before binding the loopback port.
function snapshot(root, profileDir) {
 const raw = readSafe(profileDir, "inventory.json");
 assert.equal(sha(raw), INVENTORY_SHA, "Changed package inventory");
 const manifest = JSON.parse(raw), files = new Map();
 for (const [name, digest] of Object.entries(manifest)) {
  const bytes = readSafe(root, name);
  assert.equal(sha(bytes), digest, "Missing or changed package file: " + name);
  files.set("/" + name, {bytes, type: types[path.extname(name)]});
 }
 return {m:{port:47725}, files, receipt:{files:files.size, hash:INVENTORY_SHA}};
}
function start(root,{trail:trailFile=null,baseLine=false,ui=true,worker=true,power="off",desktop=false,profileDir=__dirname,testPort}={}){
 assert.ok(typeof baseLine==="boolean"&&typeof ui==="boolean"&&typeof worker==="boolean"&&["off","partition","scalar","hybrid"].includes(power),"Invalid runtime options");
if(desktop)assert.equal(power,"off","Desktop uses original arithmetic");
 if(baseLine)assert.ok(ui&&worker&&power==="off","Baseline uses unmodified file/storage behaviour");
 const snap=snapshot(root,profileDir,{baseline:baseLine}),port=testPort??(baseLine?snap.m.baselinePort:snap.m.port);
 assert.ok(Number.isInteger(port)&&port>=1024&&port<=65535,"Invalid port");
 const host="127.0.0.1:"+port,origin="http://"+host,query=baseLine?"":"?"+PLAY_SETTINGS.replace("saveworker=1","saveworker="+(worker?"1":"0")).replace(ui?"":"&tfui=1",""),url=origin+"/index.html"+query;
 const security={"X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Referrer-Policy":"no-referrer","Cache-Control":"no-store","Content-Security-Policy":"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"};
 // A background game ends by itself when the tab that used it has been gone for a while, so closing the black window never matters and nothing is left behind.
 // A small local trail (time, event, build, reason; nothing personal) so a stopped game can always be explained afterwards.
 const trail=msg=>{if(!trailFile)return;try{let old="";try{old=fs.readFileSync(trailFile,"utf8")}catch(e){}if(old.length>60000)old=old.slice(-30000);fs.writeFileSync(trailFile,old+new Date().toISOString()+"  build "+INVENTORY_SHA.slice(0,8)+"  pid "+process.pid+"  "+msg+"\n")}catch(e){}};
 if(trailFile){process.once("exit",c=>trail("process ended (code "+c+")"));for(const sg of ["SIGINT","SIGTERM","SIGHUP"])process.once(sg,()=>{trail("stopped by signal "+sg+" (the window or program that started it was closed or interrupted)");process.exit(0)});process.on("uncaughtException",e=>{trail("recovered from an error: "+String(e&&e.message).slice(0,200))})}
 let seen=false,lastPage=Date.now();
 const server=http.createServer((req,res)=>{
  if(req.headers.host!==host||req.headers.origin&&req.headers.origin!==origin){res.writeHead(403,security);res.end();return}
  // Copies sent before the name Federalis call this address /__republic/ and mark themselves the same way. They must still be able to ask and to stop this game.
  const route=req.url.split("?")[0].replace(/^\/__republic\//,"/__federalis/"),old=req.url.startsWith("/__republic/"),mark=k=>req.headers["x-"+(old?"republic":"federalis")+"-"+k];
  if(route==="/__federalis/status"&&mark("page")==="1"){seen=true;lastPage=Date.now()}
  // Status lets a page or a second launcher tell which build is running. Stop is for a second launcher only: it needs a custom header and
  // accepts an Origin header only when it is this server's own page (the in-game Exit), so no other web page can switch the game off. It never touches saves (they live in the browser).
  if(route==="/__federalis/status"&&["GET","HEAD"].includes(req.method)){const body=JSON.stringify({app:old?"republic":"federalis",build:INVENTORY_SHA.slice(0,8),files:snap.files.size,stop:true});res.writeHead(200,{...security,"Content-Type":types[".json"],"Content-Length":Buffer.byteLength(body)});res.end(req.method==="HEAD"?undefined:body);return}
  if(route==="/__federalis/stop"&&req.method==="POST"){
   if(mark("stop")!=="1"||req.headers.origin&&req.headers.origin!==origin){res.writeHead(403,security);res.end();return}
   trail("stop requested (Exit in the game, or --stop)");res.writeHead(200,security);res.end("stopping",()=>{server.close();if(server.closeAllConnections)server.closeAllConnections();if(desktop)setTimeout(()=>process.exit(0),200).unref()});return
  }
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
 // A sleeping laptop pauses every timer: after waking, give the open tab time to check in before judging that it is gone.
 const idle=(idleMs,firstMs)=>{let tick=Date.now();const every=Math.min(30000,Math.max(100,idleMs/4));return setInterval(()=>{const now=Date.now(),slept=now-tick>every*3;tick=now;if(slept){lastPage=now;trail("woke from sleep; waiting for the tab to check in");return}const gone=Date.now()-lastPage;if(seen?gone>idleMs:gone>firstMs){trail(seen?"no game tab for "+Math.round(gone/60000)+" minutes; ended on its own":"no game tab ever opened; ended on its own");server.close();if(server.closeAllConnections)server.closeAllConnections();process.exit(0)}},every)};
 return {url,origin,receipt:snap.receipt,server,idle,listen:()=>new Promise((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",()=>{server.removeListener("error",reject);trail("started");resolve(url)})})}
}
module.exports={start,snapshot,INVENTORY_SHA};
