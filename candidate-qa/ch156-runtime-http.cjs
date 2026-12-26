"use strict";
// Strict, full-inventory HTTP byte verification (no temporary profile).
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const root=path.resolve(process.argv[2]||path.join(__dirname,"../desktop-preview")),{start}=require(root+"/tools/runtime-profile/launch.cjs");
const inventory=JSON.parse(fs.readFileSync(root+"/tools/runtime-profile/inventory.json","utf8"));
const digest=b=>crypto.createHash("sha256").update(b).digest("hex");
(async()=>{
 const app=start(root,{desktop:true,testPort:49352});await app.listen();
 try {
  const page=await fetch(app.url);
  const csp=page.headers.get("content-security-policy");
  assert.match(csp,/script-src 'self';/);
  assert.match(csp,/script-src-elem 'self' 'sha256-/);
  assert.match(csp,/connect-src 'self';/);
  assert.match(csp,/object-src 'none';/);
  assert.equal(page.headers.get("x-content-type-options"),"nosniff");
  const html=await page.text();
  for(const [,code] of html.replace(/\r\n?/g,"\n").matchAll(/<script>([\s\S]*?)<\/script>/gi)){
   assert.ok(csp.includes("'sha256-"+crypto.createHash("sha256").update(code).digest("base64")+"'"));
  }
  const entries=Object.entries(inventory),counts={total:0,bytes:0};
  for(let i=0;i<entries.length;i+=8)await Promise.all(entries.slice(i,i+8).map(async ([name,sha])=>{
   const url=name==="index.html"?app.url:app.origin+"/"+name.split("/").map(encodeURIComponent).join("/");
   const response=await fetch(url,{redirect:"manual"});assert.equal(response.status,200,name);
   const b=Buffer.from(await response.arrayBuffer());assert.equal(digest(b),sha,name);
   const type=response.headers.get("content-type")||"";if(name.endsWith(".js"))assert.match(type,/javascript/,name);
   if(name.endsWith(".css"))assert.match(type,/text\/css/,name);
   if(name.endsWith(".webp"))assert.match(type,/image\/webp/,name);
   counts.total++;counts.bytes+=b.length;
  }));
  assert.equal(counts.total,app.receipt.files);
  console.log(JSON.stringify({profile:app.receipt,counts,strict:true,pass:true}));
 }finally{app.server.close();app.server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
