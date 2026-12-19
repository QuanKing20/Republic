"use strict";
// Dedicated local-only CH108 candidate. No migration, uploads, or arbitrary file serving.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),http=require("node:http"),assert=require("node:assert/strict");
const sha=x=>crypto.createHash("sha256").update(x).digest("hex"),port=47720,manifestPin="__MANIFEST_PIN__";
function start(root,{testPort=port,worker=true}={}){
 assert.ok(Number.isInteger(testPort)&&testPort>=1024&&testPort<=65535);
 root=fs.realpathSync(root);
 const read=k=>{const f=path.join(root,k);assert.ok(!fs.lstatSync(f).isSymbolicLink()&&fs.realpathSync(f).startsWith(root+path.sep),"unsafe "+k);return fs.readFileSync(f)};
 const raw=read("CH108-RUNTIME-GAME.json");assert.equal(sha(raw),manifestPin,"manifest pin mismatch");
 const manifest=JSON.parse(raw);assert.equal(manifest.schema,"republic.ch108.game/1");
 const files=new Map();
 for(const [k,h] of Object.entries(manifest.files)){
  assert.ok(k.startsWith("Game/")&&!k.includes("..")&&!k.includes("\\"));
  const bytes=read(k);assert.equal(sha(bytes),h,k);
  files.set("/"+k.slice(5),{bytes,type:({".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".webp":"image/webp",".png":"image/png",".svg":"image/svg+xml",".woff2":"font/woff2",".json":"application/json",".jpg":"image/jpeg",".ico":"image/x-icon"})[path.extname(k)]||"application/octet-stream"});
 }
 const host="127.0.0.1:"+testPort,origin="http://"+host,url=origin+"/index.html"+manifest.query+"&techsave=1"+(worker?"&saveworker=1":"");
 const server=http.createServer((req,res)=>{
  if(req.headers.host!==host||req.headers.origin&&req.headers.origin!==origin){res.writeHead(403);res.end();return}
  if(!["GET","HEAD"].includes(req.method)){res.writeHead(405,{"Allow":"GET, HEAD"});res.end();return}
  try{const u=new URL(req.url,origin);if(u.origin!==origin)throw Error("origin");const p=decodeURIComponent(u.pathname);
   if(p==="/"){res.writeHead(302,{Location:url});res.end();return}
   const f=files.get(p);if(!f)throw Error("not listed");
   res.writeHead(200,{"Content-Type":f.type,"Content-Length":f.bytes.length,"X-Content-Type-Options":"nosniff","Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY"});res.end(req.method==="HEAD"?undefined:f.bytes);
  }catch(e){res.writeHead(404);res.end()}
 });
 return{url,server,listen:()=>new Promise((resolve,reject)=>{server.once("error",reject);server.listen(testPort,"127.0.0.1",()=>{server.removeListener("error",reject);resolve(url)})})};
}
if(require.main===module){try{assert.ok(process.argv.slice(2).every(x=>x==="--sync"),"only optional --sync is allowed");const lab=start(__dirname,{worker:!process.argv.includes("--sync")});lab.listen().then(url=>console.log("CH108 isolated test career only. Open in a dedicated browser profile; no automatic save transfer. Leave this terminal running until saving finishes.\n"+url)).catch(e=>{console.error(e.message);process.exitCode=1})}catch(e){console.error(e.message);process.exitCode=1}}
module.exports={start,port};
