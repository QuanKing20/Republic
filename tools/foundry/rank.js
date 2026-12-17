"use strict";
// File ranking for task briefs: inverse-document-frequency weighted term counts plus a file-name match.
// Independent review (docs/foundry-review/REPORT.md): on a fresh 60-case holdout this reached recall@4 0.55 against
// 0.30 for the dependency-map search and 0.20 for raw occurrence counts, in about 10 ms and no dependency map.
const {fs,path,hash}=require("./core");
const tok=s=>s.toLowerCase().match(/[a-z0-9_$]{2,}/g)||[];
// Keep one worktree. Recheck bytes on every query, even on equal-size edits
// with restored mtimes. Reuse term frequencies only for identical input.
let cache;
function corpus(root){
 const dir=path.resolve(root,"src");
 const names=fs.readdirSync(dir).filter(n=>n.endsWith(".js")).sort();
 const raw=Object.create(null),text=Object.create(null),df=Object.create(null);
 let unchanged=cache?.dir===dir&&cache.names.length===names.length;
 for(const n of names){
  const file=path.join(dir,n);
  if(!fs.lstatSync(file).isFile())throw Error("Expected regular source file");
  const bytes=fs.readFileSync(file);raw[n]=hash(bytes);text[n]=bytes;
  if(unchanged&&cache.raw[n]!==raw[n])unchanged=false;
 }
 if(unchanged)return cache;
 for(const n of names){
  text[n]=text[n].toString("utf8").toLowerCase();
  for(const t of new Set(text[n].match(/[a-z0-9_$]{2,}/g)||[]))df[t]=(df[t]||0)+1;
 }
 cache={dir,names,text,raw,df};return cache;
}
const count=(hay,needle)=>{let n=0,i=hay.indexOf(needle);while(i>=0){n++;i=hay.indexOf(needle,i+needle.length)}return n};
function rankFiles(root,query,limit=4){
 const {names,text,df}=corpus(root),terms=[...new Set(tok(query))];
 const rows=names.map(n=>{
  let score=0;const hit=[];
  for(const t of terms){
   const tf=count(text[n],t);if(!tf&&!n.includes(t))continue;
   const w=Math.log(1+names.length/(1+(df[t]||0)));
   score+=w*Math.log(1+tf);
   if(n.replace(/\.js$/,"")===t||(t.length>3&&n.includes(t)))score+=3*w;
   if(tf)hit.push([t,tf,w]);
  }
  return {file:"src/"+n,score,terms:hit.sort((a,b)=>b[2]*Math.log(1+b[1])-a[2]*Math.log(1+a[1])).slice(0,3).map(x=>x[0]+"×"+x[1])};
 }).filter(r=>r.score>0).sort((a,b)=>b.score-a.score||(a.file<b.file?-1:1));
 return rows.slice(0,limit);
}
// Declarations whose NAME contains a query term, so a reader can open the file at the right line.
function anchors(root,file,query,limit=3){
 const terms=tok(query).filter(t=>t.length>3),src=fs.readFileSync(path.join(root,file),"utf8").split("\n"),out=[];
 for(let i=0;i<src.length&&out.length<limit;i++){
  const m=/^\s*(?:async\s+)?(?:function\s+(\w+)|(?:const|let|var)\s+(\w+)\s*=)/.exec(src[i]);
  const name=m&&(m[1]||m[2]);
  if(name&&terms.some(t=>name.toLowerCase().includes(t)))out.push(name+":"+(i+1));
 }
 return out;
}
function testsFor(root,file,query,limit=3){
 const dir=path.join(root,"tests");if(!fs.existsSync(dir))return [];
 const stem=path.basename(file,".js"),terms=tok(query).filter(t=>t.length>3);
 return fs.readdirSync(dir).filter(n=>n.endsWith(".test.js")&&(n.includes(stem)||terms.some(t=>n.includes(t)))).sort().slice(0,limit).map(n=>"tests/"+n);
}
module.exports={rankFiles,anchors,testsFor,tok};
