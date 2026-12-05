"use strict";
// Independently authored ChatGPT playtest. No existing Claude planner or strategy is used.
// Natural career: only ordinary player-facing actions, no direct edits to game state.
const {load}=require("../../tests/harness.js"),fs=require("node:fs");
const result={tested:"c7b435c562fd366e23ed7b38127bb34b685cc4bd",careers:[],controlled:[],browser:null};
const log=x=>console.log(JSON.stringify(x));
const view=g=>g.run("({q:G.n.q,date:dt(),office:OFF(),off:G.off,run:G.run,cap:G.cap,cash:Math.round(G.cash),approval:appr(),nameID:Math.round(G.me.nid||fame()),standing:standing(),campaign:G.camp?{k:G.camp.k,ph:G.camp.ph,yr:G.camp.yr,fl:G.camp.fl,dead:G.camp.dead}:null,lawCount:(G.me.acc||[]).length})");
function setup(cfg){
 const g=load();
 const app=g.run("lkRand("+cfg.sd+",2)");
 g.run("newGame("+JSON.stringify({...cfg,app})+")");return g;
}
function natural(cfg,limit){
 const g=setup(cfg),r=g.run,rec={cfg,mode:"natural: interface action functions; no state edits",milestones:[],decisions:[],actions:{},elections:[],errors:[],drafts:[],screens:[]};
 const count=(k)=>rec.actions[k]=(rec.actions[k]||0)+1;
 const call=(k,code)=>{count(k);return r(code)};
 const show=()=>{const v=view(g);rec.milestones.push(v);log({career:cfg.nm,...v});};
 const screen=tab=>{r("tab="+JSON.stringify(tab)+";render()");const html=g.els.app.innerHTML;return{tab,chars:html.length,buttons:(html.match(/<button\b/g)||[]).length}};
 show();r("render=function(){}");let prev=r("G.off");
 for(let q=0;q<limit;q++){
  try{
   const s=view(g);
   if(s.off<0&&s.run==="none"&&r("filingOpen()&&avail('seat',NEXTY()).ok&&!eligP('seat')")){
    call("ballot prep", "(()=>{let n=0;while(G.cap>1&&!legal('seat').ok&&n++<3){const a=balRoute('seat');if(a.b.sig&&!a.ok)balDrive('seat');else if(a.b.fee&&G.cash<a.b.fee)fund();else break;}if(legal('seat').ok&&viab('seat').s>=.45)setRun('seat')})()");
   }
   const items=r("openI().filter(i=>i.k!='sx'&&i.opts&&i.opts.some(o=>!o.lock)).map(i=>({id:i.id,k:i.k,t:i.t,opts:i.opts.filter(o=>!o.lock).map(o=>({id:o.id,l:o.l||o.t||o.id}))}))");
   for(const it of items.slice(0,4)){
    if(r("G.cap")<1)break;
    const o=it.opts.find(x=>["accept","yes","y","mend","reach","ok","call"].includes(x.id))||it.opts.find(x=>/support|accept|approve/i.test(x.l))||it.opts[0];
    call("inbox:"+it.k,"inboxAct("+it.id+","+JSON.stringify(o.id)+")");
    if(rec.decisions.length<20)rec.decisions.push({q,title:it.t,chosen:o.l});
   }
   for(let n=0;n<3&&r("G.cap")>1;n++){
    const ss=r("sxOpen().filter(s=>s.sc==G.home&&s.pend).map(s=>({id:s.id,k:s.k,a:sxLiveAsk(s)})).filter(x=>x.a&&x.a.opts.some(o=>!o.lock)).map(x=>({id:x.id,k:x.k,t:x.a.t,opts:x.a.opts.filter(o=>!o.lock).map(o=>({id:o.id,l:o.l||o.id}))}))");
    const x=ss.find(x=>x.k==="gra")||ss.find(x=>x.k==="grd")||ss.find(x=>x.k==="out")||ss[0];if(!x)break;
    const pref=x.k==="out"?(q%3===0?["party","camp","chair","door"]:q%3===1?["door","meet","adv","party"]:["camp","party","meet"]):["coal","pet","speak","vol","walk","plan","end","open","stand","g1","g2","ed","press"];
    const o=pref.map(k=>x.opts.find(o=>o.id===k)).find(Boolean)||x.opts.find(o=>o.id!=="ign");if(!o)break;
    call("story:"+x.k+":"+o.id,"sxDo("+x.id+","+JSON.stringify(o.id)+")");
    if(rec.decisions.length<20)rec.decisions.push({q,title:x.t,chosen:o.l});
   }
   if(r("G.off>=0&&filingOpen()&&(!G.camp||G.camp.dead||G.camp.k=='seat')")){
    const target=r("['pres','gov','uss','ush','ss'].find(k=>avail(k,NEXTY()).ok&&!eligP(k)&&viab(k).s>=.65&&legal(k).ok)||null");
    if(target)call("declare:"+target,"setRun("+JSON.stringify(target)+")");
   }
   if(r("G.off>=0&&G.cap>0")&&q%3===0){
    const bills=[["School Improvement Act","Spend $120 million on schools."],["Road Maintenance Act","Spend $80 million on roads."],["Health Access Act","Spend $90 million on health care."],["Tax Relief Act","Cut sales tax by 0.3 points."]],b=bills[Math.floor(q/3)%bills.length];
    const before=r("G.bid");r("TXT="+JSON.stringify("Title: "+b[0]+"\n"+b[1])+";dfSplit();tab='Draft';an()");
    const analyzed=r("DR?{n:DR.P.length,bad:DR.bad.map(x=>x.why),ready:dfReady()}:null");
    call("introduce","intro()");rec.drafts.push({q,title:b[0],analyzed,filed:r("G.bid")>before});
   }
   if(r("G.off>=0&&G.cap>0")){
    call("negotiate","(()=>{const b=G.bills.find(b=>b.sp.id==0&&b.st!='dead'&&b.st!='law'&&b.st!='exec');if(!b)return;const bb=bv(b,b.ver[b.ch]||b.p),m=members(b.ch).filter(m=>!m.P&&G.met[m.id]!=G.n.q).map(m=>[m,V(m,bb)]).filter(x=>x[1]>-.5&&x[1]<.4).sort((a,b)=>b[1]-a[1])[0];if(m){talk(m[0].id,b.id);const o=G.cv&&G.cv.opts&&G.cv.opts.find(o=>o.id=='ask'||o.id.startsWith('fix:'));if(o)cvAct(o.id)}})()");
   }
   if(r("G.camp&&!G.camp.dead&&inRace(G.camp)")){
    if(r("G.cap>0&&G.cash<50"))call("fund","fund()");
    if(r("G.cap>0"))call("town hall","outreach()");
    if(r("G.cap>0"))call("debate prep","prepDebate()");
    if(r("G.cap>0"))call("appearance","appear('s')");
    if(r("G.cash>30"))call("field","fieldBuy(0)");
   }else if(r("G.cap>0"))call("fund","fund()");
   call("advance","nq(1)");
   if(r("G.en&&!G.en.seen")){
    const en=r("({year:G.en.yr,winner:G.en.w,office:G.en.k,player:G.en.pl,consequence:G.en.cons})");if(en.player)rec.elections.push(en);
    r("enSkip();enClose()");
   }
   if(r("G.off")!==prev){prev=r("G.off");show()}else if((q+1)%8===0)show();
  }catch(e){rec.errors.push({q,message:String(e),stack:e.stack?.slice(0,500)});break;}
 }
 rec.final=view(g);const a=r("saveText()");rec.save={loaded:r("loadText("+JSON.stringify(a)+")"),bytes:a.length,identical:false};rec.save.identical=a===r("saveText()");
 const b=r("saveText()");
 if(a!==b){
  const diffs=[];let differences=0;
  function diff(x,y,p){if(Object.is(x,y))return;if(!x||!y||typeof x!=="object"||typeof y!=="object"||Array.isArray(x)!==Array.isArray(y)){differences++;if(diffs.length<25)diffs.push({path:p,before:JSON.stringify(x)?.slice(0,140),after:JSON.stringify(y)?.slice(0,140)});return;}for(const k of new Set([...Object.keys(x),...Object.keys(y)]))diff(x[k],y[k],p+"."+k)}
  diff(JSON.parse(a),JSON.parse(b),"save");rec.save.differences=differences;rec.save.examples=diffs;
 }
 rec.finalAfterReload=view(g);
 const c=r("saveText()");rec.save.secondLoaded=r("loadText("+JSON.stringify(c)+")");rec.save.secondIdentical=c===r("saveText()");
 // Restore real renderer from a fresh harness and load the exact career, then traverse all game views.
 const vis=load();vis.run("loadText("+JSON.stringify(a)+")");
 for(const t of ["Office","Stories","State","Economy","Justice","Energy","Legislature","People","Draft","Laws","Elections","News","Executive","Courts","History"]){
  try{vis.run("MN.on=0;tab="+JSON.stringify(t)+";render()");let h=vis.els.app.innerHTML;rec.screens.push({tab:t,chars:h.length,buttons:(h.match(/<button\b/g)||[]).length})}catch(e){rec.screens.push({tab:t,error:String(e)})}
 }
 rec.presidentialReadiness=g.run("ready('pres')");
 return rec;
}
function controlled(office){
 const g=setup({st:"OH",pt:"D",sd:314,start:"office",se:"comp",nm:"Controlled Tester",ix:-40,age:45,pri:["edu","hlt"]}),r=g.run,rec={mode:"CONTROLLED: initial office deliberately assigned",office,actions:[],errors:[]};
 try{
  r("G.off="+(office==="Governor"?1:2)+";setExec('"+(office==="Governor"?"gov":"pres")+"',G.me);G.me.P=1;syncSeat();refreshDist();CHALL.forEach(organize);G.cap=slotMax()");
  r("render=function(){}");
  let before=r("G.bid");r("TXT='Title: Education Investment Act\\nSpend $120 million on schools.';dfSplit();tab='Draft';an();intro()");
  rec.actions.push({kind:"executive legislative request",filed:r("G.bid")>before,provisions:r("DR&&DR.P")});
  const legalBefore=r("legal('pres')");
  for(let i=0;i<8;i++){if(i%3===0)r("if(exLv())xOrder('permit',null)");r("nq(1)");if(r("G.en&&!G.en.seen"))r("enSkip();enClose()");}
  rec.final=view(g);rec.legalBefore=legalBefore;
 }catch(e){rec.errors.push(String(e))}
 return rec;
}
for(const cfg of [{st:"OH",pt:"R",sd:314,start:"citizen",se:"comp",nm:"Morgan Ellis",ix:40,age:32,bg:"teacher",pri:["edu","inf","hlt"]},{st:"PA",pt:"D",sd:271,start:"office",se:"comp",nm:"Alex Rivera",ix:-40,age:42,bg:"teacher",pri:["edu","hlt","hou"]}]){
 try{const rec=natural(cfg,cfg.nm==="Alex Rivera"?64:48);result.careers.push(rec);log({completed:cfg.nm,final:rec.final,errors:rec.errors,save:rec.save,elections:rec.elections,drafts:rec.drafts,screens:rec.screens,decisions:rec.decisions,readiness:rec.presidentialReadiness});}catch(e){result.careers.push({cfg,error:String(e),stack:e.stack?.slice(0,900)});log(result.careers.at(-1))}
}
for(const office of ["Governor","President"]){try{const x=controlled(office);result.controlled.push(x);log(x)}catch(e){log({office,error:String(e)})}}
fs.mkdirSync("qa-report/independent",{recursive:true});
fs.writeFileSync("qa-report/independent/engine.json",JSON.stringify(result,null,2));
