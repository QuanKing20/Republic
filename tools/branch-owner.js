"use strict";
// Cooperative branch ownership. The first-parent marker is shared via a normal
// fast-forward push. Each clone keeps its own receipt outside tracked files.
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process");
const {randomUUID,createHash}=require("node:crypto");
const cwd=path.resolve(__dirname,"..");
const git=(...args)=>cp.execFileSync("git",args,{cwd,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
const digest=s=>createHash("sha256").update(s).digest("hex");
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
function lane(){
  const ref=git("symbolic-ref","HEAD"), branch=ref.replace(/^refs\/heads\//,"");
  check(ref.startsWith("refs/heads/")&&branch.includes("/")&&!/^(main|master|release|production|chatgpt\/integrated-alpha|chatgpt\/playable-integration-candidate)(\/|$)/i.test(branch),"Use an isolated development branch");
  const key=digest(branch),dir=git("rev-parse","--absolute-git-dir");
  return {branch,ref,key,dir,file:path.join(dir,"federalis-owner-"+key+".json"),head:git("rev-parse","HEAD")};
}
function marker(l){
  check(git("rev-parse","--is-shallow-repository")==="false","Ownership requires full branch history");
  const prefix="Federalis-Writer-v1 "+l.key+" ";
  const line=git("log","--first-parent","-1","--format=%s","--grep=^"+prefix);
  if(!line)return null;
  check(line.startsWith(prefix),"Invalid writer record");
  const info=JSON.parse(line.slice(prefix.length));
  check(["claim","release"].includes(info.action)&&info.branch===l.branch&&info.owner&&info.id,"Invalid ownership history");
  return info.action==="claim"?info:null;
}
function remote(l){
  const output=git("ls-remote","--refs","origin",l.ref);
  if(!output)return "";
  const [oid,ref]=output.split(/\s+/);
  check(ref===l.ref&&/^[a-f0-9]{40,64}$/.test(oid),"Ambiguous remote head");
  return oid;
}
function verify(l,owner){
  const record=marker(l);
  check(record,"Claim this branch before writing a checkpoint");
  check(owner===record.owner&&fs.existsSync(l.file),"Reserved by "+record.owner+". Use a separate branch or request handoff.");
  const receipt=JSON.parse(fs.readFileSync(l.file,"utf8"));
  check(receipt.id===record.id&&receipt.owner===owner,"Receipt differs from current owner");
  const tip=remote(l);
  check(tip&&tip===receipt.tip,"Remote moved or disappeared. Fetch and inspect before continuing.");
  git("merge-base","--is-ancestor",tip,l.head);
  return receipt;
}
function install(l,record){fs.writeFileSync(l.file,JSON.stringify(record)+"\n",{mode:0o600,flag:"wx"})}
function publish(l,sha){
  check(git("symbolic-ref","HEAD")===l.ref,"Branch changed during checkpoint");
  git("push","--porcelain","origin",sha+":"+l.ref);
  check(remote(l)===sha,"Remote changed after publication");
}
function change(l,o){
  const claim=!!o.claim,owner=claim?o.claim:o.owner;
  check(typeof owner==="string"&&/^[A-Za-z0-9][A-Za-z0-9_.-]{1,63}$/.test(owner),"Use a distinct owner/session label");
  check(!git("status","--porcelain"),"Claim or release only from a clean worktree");
  const old=marker(l);
  if(claim){
    check(!old,"Already claimed by "+old?.owner);
    const tip=remote(l);
    check(o.new===true?!tip:tip===l.head,"Remote moved or missing. Use --new only for a new branch.");
    check(!fs.existsSync(l.file),"Existing receipt requires review");
  }else{
    check(verify(l,owner).tip===l.head,"Publish outstanding work before release");
  }
  const data={action:claim?"claim":"release",branch:l.branch,owner,id:claim?randomUUID():old.id};
  const msg="Federalis-Writer-v1 "+l.key+" "+JSON.stringify(data);
  const sha=git("commit-tree",git("rev-parse",l.head+"^{tree}"),"-p",l.head,"-m",msg);
  publish(l,sha);
  git("update-ref",l.ref,sha,l.head);
  if(claim)install(l,{...data,tip:sha});else fs.unlinkSync(l.file);
  console.log(data.action,owner,l.branch,sha);
}
function guarded(o,callback){
  const l=lane(),lock=path.join(l.dir,"federalis-checkpoint.lock");
  fs.mkdirSync(lock);
  try{
    if(o.claim||o.release){
      check(!(o.claim&&o.release)&&!o.note&&!o.files.length&&!o.all&&!o.push,"Claim and release are separate operations");
      change(l,o);return 0;
    }
    const receipt=verify(l,o.owner);
    if(o.verify){console.log("owner",receipt.owner,l.branch,receipt.tip);return 0}
    check(!git("diff","--cached","--name-only"),"Unrelated staged changes must be committed separately");
    check(!git("status","--porcelain","--","docs/CHECKPOINT.json","docs/CHECKPOINT.md"),"Uncommitted checkpoint records require recovery");
    for(const file of o.files){
      const rel=path.relative(cwd,path.resolve(cwd,file));
      check(rel&&!rel.startsWith("..")&&!path.isAbsolute(rel)&&fs.lstatSync(path.join(cwd,rel)).isFile(),
        "--files accepts only individual files inside the worktree");
    }
    const status=callback(l,receipt);
    if(!status&&o.push){
      const sha=git("rev-parse","HEAD");
      verify(l,o.owner);
      git("merge-base","--is-ancestor",l.head,sha);
      publish(l,sha);
      fs.writeFileSync(l.file+".tmp",JSON.stringify({...receipt,tip:sha})+"\n",{mode:0o600});
      fs.renameSync(l.file+".tmp",l.file);
      console.log("Published",sha);
    }
    return status;
  }finally{fs.rmdirSync(lock)}
}
module.exports={guarded};
