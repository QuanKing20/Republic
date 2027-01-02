"use strict";
// Opt-in child-process instrumentation for developer test ordering. Read-only observation.
const fs=require("node:fs"),path=require("node:path"),Module=require("node:module"),{fileURLToPath}=require("node:url");
const root=process.env.FEDERALIS_IMPACT_ROOT,out=process.env.FEDERALIS_IMPACT_TRACE;
if(root&&out){
 const seen=new Set(),base=path.resolve(root),record=v=>{try{if(v instanceof URL)v=fileURLToPath(v);if(typeof v!=="string"&&!Buffer.isBuffer(v))return;const p=path.resolve(String(v));if(!p.startsWith(base+path.sep))return;const r=path.relative(base,p).split(path.sep).join("/");if(!r.startsWith(".git/")&&!r.startsWith("node_modules/")&&!r.startsWith("resources/"))seen.add(r)}catch(_){}};
 for(const k of ["readFileSync","readFile","openSync","open","createReadStream"]){const f=fs[k];fs[k]=function(v,...a){record(v);return f.call(this,v,...a)}}
 const r=fs.promises.readFile;fs.promises.readFile=function(v,...a){record(v);return r.call(this,v,...a)};
 const resolve=Module._resolveFilename;Module._resolveFilename=function(...a){const p=resolve.apply(this,a);record(p);return p};
 process.on("exit",()=>{try{fs.writeFileSync(path.join(out,process.pid+".json"),JSON.stringify([...seen].sort()))}catch(_){}});
}
