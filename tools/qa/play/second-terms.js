"use strict";
// How often a President wins a second term, over a full four-year first term. Usage:
//   node tools/qa/play/second-terms.js <none|rand|please|full> <first seed> <last seed + 1> [time limit in ms]
// The player is a two-term governor who is made to win the presidency in the game's own election (its result is tilted, once), so the term starts on
// Inauguration Day with everything a real career has. From then on nothing is tilted. Every kind of player uses the campaign plans.
// A career ends at the vote: `quarters` says how many were served, and tests/president-approval-spread.test.js fails if that is less than a full term. The ways to play:
// Seed 0 is skipped: the game reads it as "no seed" and takes one from the clock.
//   none   answers no card          rand  answers every card at random
//   please gives the answer whose card promises the most approval
//   full   as please, and sends Congress a bill on the promised issue, settles the budget and asks Congress about troops abroad
const STATES = ["OH", "PA", "GA", "MI", "NC", "CO", "TX", "CA", "MN", "WI", "NY", "FL"];
const FULL_TERM = 16; // quarters served when the voters decide, the first and the voting quarter included
const setup = (sd, mode) => `(()=>{MN.on=0;startFresh();newGame({st:"${STATES[sd % 12]}",pt:"${sd % 2 ? "R" : "D"}",sd:${sd},nm:"Rae Alder",start:"office",age:50,se:"comp",bg:"lawyer",pri:["edu"]});G.intro=0;render=()=>{};window.confirm=()=>true;
 const me=G.me,mode="${mode}";G.yrs=8;setExec("gov",me,"won");G.off=1;syncSeat();exStale();me.nid=80;
 const real=termsOf;termsOf=(C,o)=>{const r=real(C,o);if(C&&C.k=="pres"&&r&&r.x)r.x.flow.sh=cl(r.x.flow.sh+(me.p=="D"?18:-18),0,100);return r};
 for(let i=0;i<9&&G.off!=2;i++){me.pet={pres:999999};if(!G.camp||G.camp.k!="pres"){try{cdAsk("pres");cdFile("pres")}catch(e){}}const c=G.camp;if(c&&c.k=="pres"){if(c.hop&&c.ph!="gen")c.hop[me.p]=[me];c.dl=me.p=="D"?45:-45;const s=cs(c,me);s.nid=97;s.fav=45}G.inbox=[];G.mm=[];if(G.en)enClose();G.cap=4;tick(1)}
 termsOf=real;if(G.off!=2)return 0;
 let rn=${sd}*7;
 const pleasing=(pre,id,os)=>{let b=null,bw=-1e9;for(const o of os){if(o.lock||CXNAV.has(o.id))continue;let w=0;try{const x=chxNow(pre+":"+id+":"+o.id),s=(L)=>(L||[]).filter(f=>f.t=="pub").reduce((a,f)=>a+(+f.w||0),0);w=s(x.sure)+.5*s(x.may)}catch(e){}if(w>bw){bw=w;b=o}}return b};
 const pick=(pre,id,os)=>{if(mode!="rand")return pleasing(pre,id,os);const L=os.filter(o=>!o.lock&&!CXNAV.has(o.id));return L.length?L[(rn++*5+id+G.n.q*3)%L.length]:null};
 const duties=()=>{const B=G.ex.bud;if(B&&B.l==="F"&&B.st!=="done")try{bSubmit();for(let i=0;i<6&&B.dem&&B.dem.length;i++)bAccept(0)}catch(e){}
  if(G.n.q%4<=1)for(const c of G.plat||[]){if([...G.bills,...G.done].some(b=>b.req&&b.qn!=null&&G.n.q-b.qn<4&&b.p&&bx(b).iss.has(c)))continue;try{ICH="USH";TTL="";TXT="Spend $5 billion on "+({edu:"education",hlt:"healthcare",inf:"infrastructure",hou:"housing"}[c]||"education")+".";an();intro()}catch(e){}}};
 globalThis.stTurn=()=>{G.cap=4;if(mode!="none"){if(mode=="full")duties();
  for(const s of sxOpen().slice()){const a=sxStatus(s).a;if(!a||G.cap<=0)continue;const o=(mode=="full"&&s.k==="frc"&&s.d.res==="deploy"&&a.opts.find(o=>o.id===(s.d.wp===3?"recall":"auth")&&!o.lock))||pick("s",s.id,a.opts);if(o)try{sxDo(s.id,o.id)}catch(e){}}
  for(const it of G.inbox.slice()){if(it.st!="open"||it.k=="sx"||!officeInboxItem(it))continue;const o=pick("i",it.id,it.opts);if(o)try{inboxAct(it.id,o.id)}catch(e){}}}
  G.mm=[];if(G.en)enClose();G.cap=4;tick(1)};return 1})()`;
// Plays one career to its second presidential election. {won, nominated, approval on election day, approval by quarter, quarters served, what moved approval}
function secondTerm(load, sd, mode) {
  const g = load(); if (!g.run(setup(sd, mode))) return null;
  return JSON.parse(g.run(`(()=>{const me=G.me,q0=G.n.q,byQ=[];let nominated=false,approval=0,why=[];
   for(let i=0;i<20;i++){me.pet={pres:999999};if(!G.camp||G.camp.k!="pres"){try{cdAsk("pres");cdFile("pres")}catch(e){}}const c=G.camp;
    if(c&&c.k=="pres"&&!c.dead){for(const x of campPlans(c)||[])if(!x.done&&!x.none&&G.cap>0)try{campPlanDo(x.k)}catch(e){}if(c.ph=="gen"){const N=(c.nom||{})[me.p];nominated=!!N&&(N===me||!!N.P)}}
    approval=Math.round(appr());byQ.push(approval);why=G.pub.map(e=>[e.k,+wt(e).toFixed(2),e.q,e.t]);const q=G.n.q;stTurn();
    if(G.off!=2||q-q0+1>=${FULL_TERM})return JSON.stringify({won:G.off==2,nominated,approval,byQ,quarters:q-q0+1,voteQ:q,why})}
   return "null"})()`));
}
module.exports = { secondTerm, FULL_TERM };
if (require.main === module) {
  const { previewLoader } = require("./preview-load"), [mode, a, b, ms] = process.argv.slice(2), load = previewLoader(process.env.ROOT), t0 = Date.now(), R = [];
  for (let sd = Math.max(1, +a); sd < +b && Date.now() - t0 < (+ms || 6e5); sd++) { const r = secondTerm(load, sd, mode); if (r) { R.push(r); console.log("R " + JSON.stringify({ sd, ...r })); } }
  const s = R.map(r => r.approval).sort((x, y) => x - y);
  console.log(mode, "careers", R.length, "won again", R.filter(r => r.won).length, "not nominated", R.filter(r => !r.nominated).length, "approval low/middle/high", s[0], s[s.length >> 1], s[s.length - 1], "quarters served", [...new Set(R.map(r => r.quarters))].join());
}
