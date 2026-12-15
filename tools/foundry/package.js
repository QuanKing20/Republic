"use strict";
const {clean,fs,path,root,cp,check,git,snapshot,hash,folder,exact}=require("./core");
const {readZip,entryData,structure}=require("../qa/package-acceptance");
function safe(name,buf){
 check(!/\.zip$/i.test(name)&&!/^504b(?:0304|0506|0708)/.test(buf.subarray(0,4).toString("hex")),"Nested archive");
 check(/^Republic\/(?:index\.html|HOW_TO_PLAY\.txt|src\/[\w./-]+\.(?:css|js)|assets\/[\w./-]+\.(?:webp|js|json))$/.test(name)&&
  !name.split("/").some(x=>!x||x==="."||x===".."),"Unexpected runtime path");
}
function pack(task,sha){
 check(clean()===exact(sha),"Only the independently selected clean HEAD can be packaged");
 const dir=folder(task,true),tree=snapshot(sha);
 try{
  fs.mkdirSync(path.join(tree.tmp,"tools"));
  fs.copyFileSync(path.join(root,"tools/package.js"),path.join(tree.tmp,"tools/package.js"));
  cp.execFileSync(process.execPath,["tools/package.js"],{cwd:tree.tmp});
  const source=path.join(tree.tmp,"dist/Republic.zip"),zip=fs.readFileSync(source);
  const entries=readZip(zip),files={};
  for(const entry of entries){const b=entryData(zip,entry);safe(entry.name,b);files[entry.name]=hash(b)}
  const bad=structure(entries,entryData(zip,entries.find(x=>x.name==="Republic/index.html")).toString());
  check(!bad.length,bad.join(", "));
  const bundle=path.join(dir,"Republic.zip");
  const manifest={revision:sha,tree:git("rev-parse","HEAD^{tree}"),entry:"Republic/index.html",files};
  fs.writeFileSync(path.join(dir,"manifest.json"),JSON.stringify(manifest,null,2),{flag:"wx"});
  cp.execFileSync(process.env.PYTHON||"python",["-I",path.join(__dirname,"wrap.py"),source,dir]);
  check(clean()===sha,"Source moved");
  return {dir,revision:sha,count:entries.length,sha256:hash(fs.readFileSync(bundle)),status:"structure only; browser acceptance required"};
 }finally{tree.cleanup()}
}
module.exports={safe,pack};
