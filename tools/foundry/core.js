"use strict";
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process"),crypto=require("node:crypto");
const root=path.resolve(__dirname,"../..");
function check(value,msg){if(!value)throw Error(msg)}
const hash=b=>crypto.createHash("sha256").update(b).digest("hex");
const git=(...args)=>cp.execFileSync("git",args,{cwd:root,encoding:"utf8",stdio:["ignore","pipe","pipe"],maxBuffer:8<<20}).trim();
function exact(sha){
 check(typeof sha==="string"&&/^[a-f0-9]{40}$/.test(sha),"Expected a full 40-character lowercase commit SHA, got "+JSON.stringify(String(sha).slice(0,45))+" (branch names and short SHAs are refused; use git rev-parse)");
 let found="";try{found=git("rev-parse","--verify",sha+"^{commit}")}catch{}
 check(found===sha,"Commit "+sha.slice(0,12)+" is not in this clone. Try: git fetch --unshallow origin, or git fetch origin "+sha);
 return sha;
}
// Windows device names (CON, NUL, COM1 ...) are invalid file names there with or without an extension.
const reserved=/^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\..*)?$/i;
function id(s){check(typeof s==="string"&&/^[a-z][a-z0-9-]{1,48}$/.test(s)&&!reserved.test(s),"Invalid run name: use 2-49 lowercase letters, digits or hyphens, starting with a letter, and not a Windows device name (con, nul, aux, prn, com1, lpt1)");return s}
function file(s){check(typeof s==="string"&&/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,110}$/.test(s)&&!s.endsWith(".")&&!reserved.test(s),"Unsafe filename: letters, digits, dot, dash and underscore only, not a Windows device name");return s}
function read(dir,name,max=2<<20){
 const p=path.join(dir,file(name)),s=fs.lstatSync(p);
 check(s.isFile()&&s.size>0&&s.size<=max,"Missing, linked or oversized evidence");
 return fs.readFileSync(p);
}
function folder(task,create=false){
 let d=root;
 for(const [i,part] of ["qa-report","foundry",id(task)].entries()){
  d=path.join(d,part);
  if(create&&(!fs.existsSync(d)||i===2))fs.mkdirSync(d);
  check(fs.lstatSync(d).isDirectory(),"Unsafe evidence directory");
 }
 return d;
}
function clean(){
 check(!git("status","--porcelain","--untracked-files=normal"),"Commit or move pending work first");
 return git("rev-parse","HEAD");
}
function snapshot(sha){
 exact(sha);
 const os=require("node:os"),tmp=fs.mkdtempSync(path.join(os.tmpdir(),"rep-foundry-"));
 const cleanup=()=>fs.rmSync(tmp,{recursive:true,force:true});
 try{
  const targets=["index.html","src","assets"];
  const files=git("ls-tree","-r",sha,"--",...targets).split("\n");
  check(files.every(l=>/^100(?:644|755) blob /.test(l)),"Unexpected links or submodules");
  const archive=path.join(tmp,"sources.tar");
  cp.execFileSync("git",["archive","--format=tar","-o",archive,sha,"--",...targets],{cwd:root});
  // Relative names and cwd: GNU tar (Git for Windows) reads "C:\\x.tar" as host:file, bsdtar does not care.
  cp.execFileSync("tar",["-xf","sources.tar"],{cwd:tmp});fs.unlinkSync(archive);
  return {tmp,cleanup};
 }catch(e){cleanup();throw e}
}
module.exports={fs,path,cp,root,check,hash,git,exact,id,file,read,folder,clean,snapshot};
