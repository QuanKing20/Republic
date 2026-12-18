"use strict";
const {DesktopBot:Bot}=require("../play/desktop-bot"),{STRATEGIES}=require("../play/strategies");
const assert=require("node:assert/strict"),fs=require("node:fs");
const hash=s=>require("node:crypto").createHash("sha256").update(s).digest("hex");
// CH39 selective policy only. No experimental rules.
function act(b,i,strategy){
 if(STRATEGIES[strategy])STRATEGIES[strategy].quarter(b,i);
 else if(strategy==="selective"){
  // Work the same legislative agenda, but take cases only with matching active legislation.
  const answer=b.answerInbox;
  b.answerInbox=function(policy){
   return answer.call(this,it=>it.k!=="con"?policy(it):this.g.run(`(()=>{
    const x=G.inbox.find(i=>i.id===__qaData),c=G.con.find(c=>c.id===x.cid);
    return c&&G.cap>1&&G.bills.some(b=>b.sp.id===0&&!b.req&&b.qn>=G.n.q-1&&b.p.some(p=>(p.k||p.area)===c.iss))?"help":null;
   })()`,it.id));
  };
  try{STRATEGIES.statesman.quarter(b,i)}finally{b.answerInbox=answer}
 }else b.answerInbox(it=>it.k==="con"&&it.opts.includes(strategy)&&!it.lk.includes(strategy)?strategy:null);
}
const a=new Bot({st:"NV",pt:"D",sd:391057,se:"comp",start:"office",age:45});
const state=b=>b.g.run("({q:G.n.q,office:G.off,ICH,eligible:introOpts(),draft:draftCh()})");
const save=b=>b.g.run("saveText()");
const out={cfg:{...a.cfg,app:undefined},timeline:[],continuation:[]};
for(let i=0;i<16;i++){
 act(a,i,"selective");
 if(i===14&&process.env.CH41_DIR)fs.writeFileSync(process.env.CH41_DIR+"/pre",save(a));
 a.tick();out.timeline.push(state(a));
}
const t=save(a),b=new Bot({...a.cfg});
if(process.env.CH41_DIR)fs.writeFileSync(process.env.CH41_DIR+"/post",t);
assert(b.g.run("loadText(__qaData)",t));assert.equal(save(b),t);
b.lastEn=b.g.run("G.en&&{yr:G.en.yr,k:G.en.k}");
out.reload={sha256:hash(t),live:state(a),loaded:state(b)};
for(let i=16;i<19;i++){
 const row=[a,b].map(bot=>{
  const calls=[],file=bot.file;
  bot.file=function(...args){const before=state(this),ok=file.apply(this,args);calls.push({args,before,ok,message:this.g.run("msg")});return ok};
  act(bot,i,"selective");bot.file=file;bot.tick();assert.deepEqual(bot.errors,[]);
  return {calls,hash:hash(save(bot))};
 });
 out.continuation.push({q:i+1,live:row[0],loaded:row[1],equal:save(a)===save(b)});
}
console.log(JSON.stringify(out,null,2));
assert.equal(out.reload.live.office,4);
assert(out.continuation.every(r=>r.equal));
