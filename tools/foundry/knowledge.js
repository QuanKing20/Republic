"use strict";
const {fs,path,root,git,check,exact,folder,cp,hash,id}=require("./core");
const {briefing}=require("../dev/brief");
const data=require("../../docs/foundry/knowledge.json");
const tokens=s=>[...new Set(s.toLowerCase().match(/[a-z0-9]{3,}/g)||[])];
function rank(records,query){
 const q=tokens(query),sets=records.map(r=>tokens(r.tags+" "+r.id));
 return records.map((r,i)=>({r,score:q.reduce((n,t)=>n+(sets[i].includes(t)?Math.log(1+sets.length/sets.filter(s=>s.includes(t)).length):0),0)}))
  .filter(x=>x.score).sort((a,b)=>b.score-a.score).map(x=>x.r);
}
function skill(name){
 check(data.skills.some(s=>s.id===id(name)),"Unknown skill");
 return fs.readFileSync(path.join(root,"skills",name,"SKILL.md"),"utf8");
}
function brief(query){
 check(query.length>1&&query.length<=500&&!/[\x00-\x1f]/.test(query),"Use one short task description without secrets");
 const found=rank(data.skills,query),lessons=rank(data.lessons,query).slice(0,2);
 const skills=(found.length?found:data.skills).slice(0,3).map(x=>x.id);
 const original=briefing(root,query,{maxChars:1700,files:4});
 const refs=lessons.flatMap(x=>x.paths).filter(p=>p.startsWith("src/")&&fs.existsSync(path.join(root,p)));
 const files=[...new Set([...original.files.slice(0,2),...refs,...original.files])].slice(0,4);
 const lines=[original.text,"Suggested sources: "+files.join(", "),"Load on demand: "+skills.join(", ")];
 for(const l of lessons)lines.push(l.note+" ["+l.rev.slice(0,12)+" "+l.paths.join(", ")+"]");
 return {files,skills,text:lines.join("\n").slice(0,2600),revision:original.revision,dirty:original.dirty};
}
const escape=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
function atlas(task){
 const dir=folder(task,true),entries=[];
 for(const a of data.atlas){
  exact(a.rev);
  const src=a.rev+":"+a.path,blob=git("rev-parse",src);
  const buf=cp.execFileSync("git",["show",src],{cwd:root,maxBuffer:12<<20});
  const name=id(a.id)+path.extname(a.path);
  check([".jpg",".png",".webp"].includes(path.extname(name))&&a.approval==="pending","Unreviewed entry");
  fs.writeFileSync(path.join(dir,name),buf,{flag:"wx"});
  entries.push({...a,name,blob,sha256:hash(buf)});
 }
 const cards=entries.map(a=>`<article><h2>${escape(a.title)}</h2><a href="${a.name}"><img loading="lazy" src="${a.name}" alt="${escape(a.title)}"></a><p>${escape(a.keep)}</p><p class="risk">${escape(a.risk)}</p><small>#${a.pr} · ${a.rev.slice(0,12)} · Owner approval pending</small></article>`);
 fs.writeFileSync(path.join(dir,"index.html"),'<!doctype html><html lang="en"><meta charset="utf-8"><title>Republic • Reference desk</title><style>body{background:#101921;color:#f5e9d8;margin:4%;font:16px/1.5 system-ui}h1,h2{font-family:Georgia}main{display:grid;grid-template-columns:1fr 1fr;gap:2em}article{border-top:1px solid #926}img{width:100%;height:22vw;object-fit:contain}small,.risk{color:#ecc290}</style><h1>Republic / Reference desk</h1><p>Open a frame at native size. Gold text marks the tradeoff to investigate.</p><main>'+cards.join("")+'</main></html>',{flag:"wx"});
 fs.writeFileSync(path.join(dir,"atlas.json"),JSON.stringify(entries,null,2),{flag:"wx"});
 return {dir,count:entries.length};
}
module.exports={brief,skill,atlas,data,rank};
