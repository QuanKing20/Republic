"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const root=path.resolve(__dirname,"..");
const digest=bytes=>crypto.createHash("sha256").update(bytes).digest("hex");
const filled=x=>typeof x==="string" && !!x.trim() && !/^(pending|unknown|tbd|hold)$/i.test(x.trim());
function directory(dir,prefix="",files=new Map()){
  if(!fs.lstatSync(dir).isDirectory())throw Error("Expected a staging directory");
  for(const item of fs.readdirSync(dir,{withFileTypes:true})){
    const name=prefix+item.name, full=path.join(dir,item.name);
    if(item.isDirectory())directory(full,name+"/",files);
    else if(item.isFile())files.set(name,fs.readFileSync(full));
    else throw Error("Unsupported release entry "+name);
  }
  return files;
}
function inspect(files,records,use,day=new Date().toISOString().slice(0,10)){
  if(!["game","trailer","stream","album","promotion"].includes(use)||!files.size)throw Error("Missing release scope or empty package");
  const issues=[];
  for(const [name,bytes] of files){
    const record=records[name];
    const fail=msg=>issues.push(name+" — "+msg);
    if(!record||record.status!=="approved"){fail("waiting for approval");continue;}
    if(record.sha256!==digest(bytes))fail("version changed");
    if(![record.source,record.evidence,record.rightsReviewer,record.qualityReviewer,record.qa].every(filled)||
      record.rightsReviewer===record.qualityReviewer)fail("missing evidence or independent review");
    if(!Array.isArray(record.uses)||!record.uses.includes(use)||record.territory!=="worldwide")fail("scope");
    const exp=record.expires;
    if(exp!=="perpetual" && !(typeof exp==="string" && /^\d{4}-\d\d-\d\d$/.test(exp) &&
      Number.isFinite(Date.parse(exp)) && new Date(exp).toISOString().slice(0,10)===exp && exp>=day))fail("expiry");
    if(record.credit!==null && !(filled(record.credit)&&files.get("CREDITS.txt")?.toString().split(/\r?\n/).includes(record.credit)))fail("credit");
    if(/(?:^|\/)score\.js$|\.(wav|ogg|mp3|m4a|flac|opus|aac|mid|webm)$/i.test(name)||record.music===true){
      if(!filled(record.composition)||!filled(record.master))fail("composition or recording");
      const cues=name.endsWith("score.js")?["record","canvass","river","hours","oath","edition","porch","chambers","count","responses"]:["track"];
      for(const cue of cues){
        const row=record.reviews?.[cue];
        if(!row||!filled(row.evidence)||!Number.isFinite(row.score)||row.score<90||row.score>100||
          !Number.isInteger(row.listeners)||row.listeners<3||row.technical!==true)fail("review "+cue);
      }
    }
  }
  return issues;
}
function enforce(files,use){
  const records=JSON.parse(fs.readFileSync(path.join(root,"docs/asset-clearance.json"),"utf8"));
  const issues=inspect(files,records,use);
  if(issues.length)throw Error("Release blocked. "+issues.length+" unresolved checks across "+files.size+" files.\n"+issues.slice(0,8).join("\n"));
  console.log("Asset clearance passed",use,files.size);
}
if(require.main===module){
  try{
    const [target,use]=process.argv.slice(2);
    if(target==="desktop"){
      const {execFileSync}=require("node:child_process");
      const {out:dir}=JSON.parse(execFileSync(process.execPath,[path.join(root,"tools/dev/portrait-desktop.cjs"),"--build-only"],{encoding:"utf8"}));
      const snap=require(path.join(dir,"tools/runtime-profile/launch.cjs")).snapshot(dir,path.join(dir,"tools/runtime-profile"));
      enforce(new Map([...snap.files].map(([name,file])=>[name.slice(1),file.bytes])),use);
    }else enforce(directory(target),use);
  }catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={inspect,enforce,directory};
