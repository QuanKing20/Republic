// Offline scheduling only. Renderers write to staging, never the game directory.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sha=b=>require('crypto').createHash('sha256').update(b).digest('hex');
function plan(ids,inspect){
 const result={need:[],review:[],ready:[],blocked:[]};
 for(const id of ids){
  const missing=[],review=[];
  for(const stages of ['adg','bcef']){
   for(const s of stages){
    const name=id+s+'.webp',status=inspect(name);
    if(status==='missing'||status==='reject')missing.push(name);
    else if(status!=='pass')review.push(name);
   }
   if(missing.length||review.length)break;
  }
  result.need.push(...missing);result.review.push(...review);
  result[missing.length||review.length?'blocked':'ready'].push(id);
 }
 return result;
}
function audit(dir,verdicts,ids){
 return plan(ids,name=>{
  const file=path.join(dir,name);
  if(!fs.existsSync(file))return 'missing';
  const v=verdicts[name];
  if(!v||v.sha256!==sha(fs.readFileSync(file)))return 'unreviewed';
  return v.status;
 });
}
module.exports={plan,audit};
if(require.main===module){
 const [dir,decision,metadata]=process.argv.slice(2);
 assert(dir,'node queue.cjs <stage-folder> [verdicts.json] [cast.json]');
 const people=metadata?JSON.parse(fs.readFileSync(metadata)):require('./cast.json');
 const ids=people.map(x=>x.i);
 assert(ids.every(x=>/^[a-zA-Z][a-zA-Z0-9_]{1,31}$/.test(x))&&new Set(ids).size===ids.length);
 console.log(JSON.stringify(audit(dir,decision?JSON.parse(fs.readFileSync(decision)):{},ids),null,2));
}
