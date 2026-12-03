"use strict";
// Institutions: four chambers (State House/Senate, U.S. House/Senate) with persistent members, leaders,
// committees, and a real bill procedure (committee -> calendar -> floor -> other chamber -> conference -> executive -> override).
const CHN={SH:"State House",SS:"State Senate",USH:"U.S. House",USS:"U.S. Senate"},OFFCH={0:"SH",3:"SS",4:"USH",5:"USS"},CHOFF={SH:0,SS:3,USH:4,USS:5},SLOTS={SH:3,SS:3,USH:3,USS:2},CHALL=["SH","SS","USH","USS"];
const COMS=[["fin","Finance & Revenue"],["lab","Labor & Human Services"],["edu","Education"],["hlt","Health"],["inf","Infrastructure"],["hou","Housing"]],CAT2COM={edu:"edu",hlt:"hlt",inf:"inf",wel:"lab",hou:"hou"};
const TYCOM={tax:"fin",bracket:"fin",credit:"fin",exempt:"fin",repeal:"fin",mw:"lab",reg:"lab",rentcap:"hou",housing:"hou"},FISC=["tax","bracket","credit","exempt","sp","program","grant","housing"];
const NUMF=["d","per","budget","total","amt","cap","lvl"];
let IX=null;
const FEDQ=c=>c[0]=="U",members=ch=>ch=="SH"?G.leg:ch=="SS"?G.sen:ch=="USH"?G.USH:G.USS,pch=()=>OFFCH[G.off]||null;
const chs=f=>f?["USH","USS"]:(G.home=="NE"?["SH"]:["SH","SS"]),oth=ch=>chs(FEDQ(ch)).find(c=>c!=ch)||null;
const who=id=>{if(id==0)return G.leg[0];if(!IX){IX=new Map();for(const c of CHALL)for(const m of members(c))if(m.id)IX.set(m.id,m)}return IX.get(id)};
const nmOf=id=>(who(id)||{nm:"unknown"}).nm,cmte=(ch,id)=>G.cm[ch].find(c=>c.id==id),cmName=id=>COMS.find(c=>c[0]==id)[1],h0=()=>G.S[G.home];
function nmem(dl,p0){const p=p0||((dl+gs()*4)>0?"D":"R");return{id:G.pid++,nm:pick(FN)+" "+pick(LN),p,ideo:cl((p=="D"?-.45:.45)+gs()*.27,-1,1),amb:rnd(),loy:rnd(),int:rnd(),rsk:rnd(),yrs:Math.floor(rnd()*8),cash:20+rnd()*30,rel:0,mem:[],cat:pick(Object.keys(CATS)),dl,sc:0}}
function apportion(){const ids=Object.keys(G.S),seats={};ids.forEach(i=>seats[i]=1);
 for(let k=ids.length;k<435;k++){let b=null,bv=-1;for(const i of ids){const n=seats[i],v=G.S[i].pop/Math.sqrt(n*(n+1));if(v>bv){bv=v;b=i}}seats[b]++}return seats}
function initInst(){G.pid=G.pid||1000;G.ap=apportion();G.ev={};G.USH=[];G.USS=[];G.sen=[];G.bills=[];G.done=[];G.act={};G.ld={};G.cm={};G.floor=[];G.recon=-9;G.pcm=null;
 const ids=Object.keys(G.S),h=h0();ids.forEach((id,i)=>{const s=G.S[id];G.ev[id]=G.ap[id]+2;
  for(let k=0;k<G.ap[id];k++)G.USH.push(Object.assign(nmem(s.lean+gs()*10),{st:id,dist:k+1}));
  [i%3,(i+1)%3].forEach(c=>G.USS.push(Object.assign(nmem(s.lean+gs()*7),{st:id,cls:c})))});
 if(G.home!="NE"){const N=cl(Math.round(G.leg.length*.36),20,50);for(let i=0;i<N;i++)G.sen.push(Object.assign(nmem(h.lean+gs()*12),{dist:i+1}))}
 G.prs=G.prs||{nm:pick(FN)+" "+pick(LN),p:G.n.pp,ideo:(G.n.pp=="D"?-.4:.4)+gs()*.15,int:.5};
 IX=null;CHALL.forEach(organize);G.inst=1}
// ---- leadership and committees
function organize(ch){const M=members(ch);if(!M.length){G.ld[ch]=null;G.cm[ch]=[];return}
 const cnt=p=>M.filter(m=>m.p==p).length,maj=cnt("D")>cnt("R")?"D":cnt("R")>cnt("D")?"R":(FEDQ(ch)?G.n.pp:G.gov.p),mn=maj=="D"?"R":"D",med=a=>{const s=a.map(m=>m.ideo).sort((x,y)=>x-y);return s[Math.floor(s.length/2)]||0};
 const pick1=p=>{const cau=M.filter(m=>m.p==p),md=med(cau),sc=m=>.5*m.yrs+3*m.amb-3*Math.abs(m.ideo-md)+(m.P?cau.reduce((a,x)=>a+(x.P?0:x.rel),0)/cau.length/10:0);return cau.slice().sort((a,b)=>sc(b)-sc(a)||a.id-b.id)[0]};
 G.ld[ch]={maj,lead:(pick1(maj)||M[0]).id,min:(pick1(mn)||M[0]).id,seats:{D:cnt("D"),R:cnt("R")}};
 const size=Math.max(5,Math.ceil(M.length/3)),ms=cnt(maj)/M.length,mq=Math.min(size-1,Math.max(1,Math.round(size*ms))),pc=G.pcm||[];
 G.cm[ch]=COMS.map(([id,nm],ci)=>{const aff=m=>(CAT2COM[m.cat]==id?3:0)+(id=="fin"?.25*m.yrs+m.amb:.1*m.yrs)+1.5*hn(m.id,ci+7)+(m.P&&pc.includes(id)?20:0),
   top=(p,n)=>M.filter(m=>m.p==p).sort((a,b)=>aff(b)-aff(a)||a.id-b.id).slice(0,n);
  const a=top(maj,mq),b=top(mn,size-mq),sen=l=>l.slice().sort((x,y)=>y.yrs+.5*y.amb-x.yrs-.5*x.amb||x.id-y.id)[0];
  return{id,nm,mem:a.concat(b).map(m=>m.id),chair:(sen(a)||{}).id,rank:(sen(b)||{}).id}})}
const isIn=(ch,C,id)=>C.mem.includes(id);
// ---- bills
const bv=(b,P)=>({...b,p:P,i:bi(P),def:stat(h0(),P)/rev(h0())});
function scaleP(P,f){return P.map(p=>{const q={...p};if(f==1)return q;
 for(const k of NUMF)if(typeof q[k]=="number"&&k!="cap"&&k!="lvl")q[k]=+(q[k]*f).toFixed(2);
 if(q.t=="housing")q.units=Math.max(1,Math.round(q.units*f));if(q.t=="rentcap")q.cap=Math.min(15,+(q.cap/f).toFixed(1));
 if(q.lvl!=null&&p.d!=null)q.lvl=+(q.lvl-p.d+q.d).toFixed(2);return q})}
function commOf(b){const c={};b.p.forEach(p=>{const k=TYCOM[p.t]||CAT2COM[p.k||p.area]||"fin";c[k]=(c[k]||0)+1});return Object.keys(c).sort((a,b2)=>c[b2]-c[a]||(a<b2?-1:1))[0]}
const log=(b,ch,ev,t)=>b.hist.push({q:dt(),ch,ev,t});
function fileBill(b,ch,req){b.org=b.ch=ch;b.lvl=FEDQ(ch)?"F":"S";b.st="committee";b.cm=commOf(b);b.age=0;b.hn=0;b.pass={};b.ver={};b.hist=[];b.rc=[];b.cal=0;b.cf=0;b.req=req?1:0;b.q0=dt();
 const ld=G.ld[ch],C=cmte(ch,b.cm);b.fast=b.sp.id==C.chair||b.sp.id==ld.lead||req?1:0;
 log(b,ch,"intro",`Introduced in the ${CHN[ch]} by ${nmOf(b.sp.id)} (${b.sp.p})${req?`, at the request of the ${FEDQ(ch)?"President":"Governor"}`:""}; referred to the ${C.nm} Committee.`);G.bills.push(b);return b}
function kill(b,ch,why){b.st="dead";b.why=why;log(b,ch,"dead",why);if(b.sp.id==0)news(`${b.t} dies in the ${CHN[ch]}`,why)}
const tally=(M,yes)=>{const t={D:[0,0],R:[0,0]};M.forEach(m=>{const v=yes.has(m.id);t[m.p][1]++;if(v)t[m.p][0]++});return t},ts=t=>`D ${t.D[0]}–${t.D[1]-t.D[0]}, R ${t.R[0]}–${t.R[1]-t.R[0]}`;
function ballots(M,bb,b){const yes=new Set(),me=G.leg[0];for(const m of M){let v;if(m.P){const a=G.act["v"+b.id];v=a!==undefined?a:vote(me,bb)>0?1:0}else v=vote(m,bb)>0?1:0;m.v=v;if(v)yes.add(m.id)}return yes}
function notable(b){return b.sp.id==0||b.lvl=="F"&&b.req}
function relUpdate(M,b,yes){const me=G.leg[0];if(b.sp.id==0){for(const m of M)if(!m.P){m.rel=cl(m.rel+(yes.has(m.id)?3:-2),-100,100);m.mem.push(`${dt()}: ${yes.has(m.id)?"backed":"opposed"} your ${b.t}`);if(m.mem.length>3)m.mem.shift()}}
 else{const sp=who(b.sp.id),v=yes.has(0);if(sp&&!sp.P&&M.some(m=>m.P)){sp.rel=cl(sp.rel+(v?4:-3),-100,100);sp.mem.push(`${dt()}: you voted ${v?"for":"against"} their ${b.t}`);if(sp.mem.length>3)sp.mem.shift()}}}
// ---- committee
const chairOK=(c,b,k)=>c&&(c.P?G.act["h"+b.id]!==0&&(G.act["h"+b.id]===1||vote(G.leg[0],bv(b,b.p))>k):vote(c,bv(b,b.ver[b.ch]||b.p))+(c.p==b.sp.p?.25:-.15)+(b.fast?.3:0)>k);
function stepCommittee(b){const ch=b.ch,C=cmte(ch,b.cm),chair=who(C.chair),M=C.mem.map(who).filter(Boolean),V=b.ver[ch]||b.p;
 if(b.age>8)return kill(b,ch,`Stalled in the ${C.nm} Committee for two years with no action; the session ended.`);
 if(!b.hn){const waive=b.pass[b.org]&&ch!=b.org;
  if(!waive&&!chairOK(chair,b,0)){b.hs=(b.hs||0)+1;if(b.hs==1||b.hs%4==0)log(b,ch,"hearing",`Chair ${chair.nm} (${chair.p}) declined to schedule a hearing${b.sp.p!=chair.p?" on an opposing party's bill":""}; the bill is stalled in the ${C.nm} Committee.`);return}
  b.hn=1;const bb=bv(b,V),y=M.filter(m=>vote(m,bb)>0).length;
  log(b,ch,"hearing",waive?`Hearing waived: the ${CHN[b.org]} already passed it.`:`Hearing held by Chair ${chair.nm}. Budget score: $${Math.round(stat(h0(),V))} per person a year net cost, ideology ${sg(bb.i)}; ${y} of ${M.length} committee members lean yes.`);
  if(!b.fast&&!waive)return}
 if(!chairOK(chair,b,-.3)){log(b,ch,"markup",`Chair ${chair.nm} (${chair.p}) refused to hold a markup.`);return}
 const cand=[[1,V]];[.75,.5,.25].forEach(f=>cand.push([f,scaleP(V,f)]));
 const pa=G.act["a"+b.id],ps=G.act["s"+b.id],mine=M.some(m=>m.P);
 if(mine&&ps!=null&&V[ps])cand.splice(1,0,["strike",V.filter((_,i)=>i!=ps)]);
 if(mine&&pa)cand.splice(1,0,[pa,scaleP(V,pa)]);
 const ys=P=>M.filter(m=>m.P?vote(G.leg[0],bv(b,P))>0:vote(m,bv(b,P))>0).length,need=Math.floor(M.length/2)+1,orig=ys(V);let pick2=cand[0],amd="";
 if(orig<need||(mine&&(pa||ps!=null))){const ok=cand.filter(c=>ys(c[1])>=need&&ys(c[1])>=(c[0]==1?0:orig));if(ok.length)pick2=(mine&&(pa||ps!=null)&&ok.find(c=>c[0]==pa||c[0]=="strike"))||ok[0]}
 if(pick2[0]!=1)amd=pick2[0]=="strike"?`Amendment (offered by ${me0(mine)}) struck provision ${ps+1}. `:`Amendment cut the bill to ${Math.round(pick2[0]*100)}% scale to win a committee majority. `;
 const y=ys(pick2[1]);delete G.act["a"+b.id];delete G.act["s"+b.id];
 if(y>=need){b.ver[ch]=pick2[1];b.st="calendar";b.cal=0;log(b,ch,"markup",`${amd}Markup: ${C.nm} Committee voted ${y}–${M.length-y} to report the bill to the floor.`)}
 else kill(b,ch,`${C.nm} Committee voted ${y}–${M.length-y} against reporting; no amended version (100/75/50/25% scale) could win a majority.`)}
const me0=m=>m?"you":"a member";
// ---- floor
function schedule(ch){const cal=G.bills.filter(b=>b.st=="calendar"&&b.ch==ch);if(!cal.length)return;const ld=G.ld[ch],L=who(ld.lead),M=members(ch),maj=M.filter(m=>m.p==ld.maj),out=[];
 for(const b of cal){const bb=bv(b,b.ver[ch]||b.p),all=M.filter(m=>!m.P&&vote(m,bb)>0).length/Math.max(1,M.length),ym=maj.filter(m=>!m.P&&vote(m,bb)>0).length/Math.max(1,maj.length),lv=L.P?vote(G.leg[0],bb):vote(L,bb);
  const disch=G.act["d"+b.id]&&all>=.5||(b.cal>=6&&all>=.6),a=L.P?G.act["f"+b.id]:undefined;
  const ok=a!==undefined?a==1:lv>-.1&&(ym>=.5||b.req);b.sc={ym:+ym.toFixed(2),all:+all.toFixed(2),lv:+lv.toFixed(2)};
  if(disch&&!ok)b.disch=1;if(ok||disch)out.push([disch&&!ok?9:(ym+lv+(b.req?.4:0)+(b.sp.id==ld.lead?.3:0)),b])}
 out.sort((a,b)=>b[0]-a[0]||a[1].id-b[1].id).slice(0,SLOTS[ch]).forEach(x=>x[1].sched=1)}
function chamberVote(b,ch,P,kind,need){const M=members(ch),bb=bv(b,P),yes=ballots(M,bb,b),y=yes.size,n=M.length-y,t=tally(M,yes);
 const rc={q:dt(),ch,kind,y,n,t:ts(t)};b.rc.push(rc);b.rcl={ch,kind,y:[...yes],n:M.filter(m=>!yes.has(m.id)).map(m=>m.id)};if(b.rc.length>12)b.rc.shift();return{yes,y,n,t,M,rc}}
function floor(b){const ch=b.ch,V=b.ver[ch]||b.p,ld=G.ld[ch];b.sched=0;const r=chamberVote(b,ch,V,"passage"),pass=r.y>r.n||(ch=="USS"&&r.y==r.n&&b.sp.p==G.n.pp);
 if(ch=="USS"&&r.n>=41&&!b.clo){const nays=r.M.filter(m=>!r.yes.has(m.id)),np=nays.filter(m=>m.p=="D").length*2>=nays.length?"D":"R",gap=Math.abs(nays.reduce((a,m)=>a+m.ideo,0)/nays.length-bv(b,V).i);
  if(np!=b.sp.p||gap>.35){
   if(r.y>=60){b.clo=1;log(b,ch,"cloture",`Cloture invoked ${r.y}–${r.n} (60 needed); ${r.n} opposed.`)}
   else{b.cf++;log(b,ch,"cloture",`Cloture failed ${r.y}–${r.n}: 60 votes were needed and ${r.n} senators (${np}) sustained a filibuster (${ts(r.t)} yes).`);
    const fisc=V.filter(p=>FISC.includes(p.t));
    if(pass&&fisc.length&&b.sp.p==ld.maj&&G.n.q-G.recon>=4&&!(ld.lead==0&&G.act["r"+b.id]===0)){const R=chamberVote(b,ch,fisc,"reconciliation");
     if(R.y>R.n){G.recon=G.n.q;const st=V.filter(p=>!FISC.includes(p.t)).map(p=>p.t);relUpdate(R.M,b,R.yes);
      log(b,ch,"reconciliation",`Budget reconciliation avoids the filibuster (simple majority). The Byrd rule ${st.length?"struck non-budget provisions ("+st.join(", ")+")":"left every provision intact"}; passed ${R.y}–${R.n}.`);return afterPass(b,ch,fisc)}}
    if(b.cf>=3)kill(b,ch,`Abandoned after ${b.cf} failed cloture votes; the minority could block with 41 votes.`);return}}}
 relUpdate(r.M,b,r.yes);
 if(!pass){kill(b,ch,`Failed on the ${CHN[ch]} floor ${r.y}–${r.n} (${ts(r.t)} yes).${b.sp.id==0?" Your colleagues rejected your bill.":""}`);return}
 log(b,ch,"passage",`Passed the ${CHN[ch]} ${r.y}–${r.n} (${ts(r.t)} voted yes).${b.disch?" Brought up by discharge petition.":""}`);afterPass(b,ch,V)}
function afterPass(b,ch,V){b.pass[ch]=1;b.ver[ch]=V;const o=oth(ch);
 if(ch==b.org&&o&&members(o).length){b.ch=o;b.st="committee";b.age=0;b.hn=0;b.clo=0;b.cf=0;log(b,o,"transfer",`Sent to the ${CHN[o]}.`);return}
 if(o&&ch!=b.org&&JSON.stringify(b.ver[b.org])!=JSON.stringify(V)){b.st="conference";log(b,ch,"transfer",`The ${CHN[ch]} passed a different version; a conference committee is needed.`);return}
 b.st="exec";b.fin=V}
function conference(b){const a=b.ver[b.org],o=oth(b.org),B=b.ver[o],Cs=[b.org,o].map(c=>{const C=cmte(c,b.cm),ms=members(c);return[who(C.chair),who(C.rank),...ms.filter(m=>C.mem.includes(m.id)).sort((x,y)=>Math.abs(x.ideo)-Math.abs(y.ideo)).slice(0,2)].filter(Boolean)}),conf=[...new Set(Cs.flat())];
 const key=p=>[p.t,p.k||"",p.area||"",p.cat||"",p.above||"",p.below||""].join("|"),mb=new Map(B.map(p=>[key(p),p])),P=[],drop=[];
 for(const p of a){const q=mb.get(key(p));if(q){const m={...p};for(const f of NUMF)if(typeof p[f]=="number"&&typeof q[f]=="number")m[f]=+((p[f]+q[f])/2).toFixed(2);if(p.units)m.units=Math.max(1,Math.round((p.units+q.units)/2));P.push(m);mb.delete(key(p))}else P.push(p)}
 for(const q of mb.values())P.push(q);
 const lone=P.filter(p=>!a.some(x=>key(x)==key(p))||!B.some(x=>key(x)==key(p))),yes=conf.filter(m=>m.P?vote(G.leg[0],bv(b,P))>0:vote(m,bv(b,P))>0).length;
 let final=P;if(lone.length&&yes*2<=conf.length){final=P.filter(p=>!lone.includes(p));drop.push(...lone.map(p=>p.t))}
 log(b,b.ch,"conference",`Conference committee (${conf.length} conferees) agreed on a compromise averaging both versions${drop.length?`; dropped provisions in only one version (${drop.join(", ")})`:""}.`);
 if(!final.length)return kill(b,b.ch,"Conference produced an empty bill.");
 for(const c of [b.org,o]){const r=chamberVote(b,c,final,"conference report");if(!(r.y>r.n)){return kill(b,c,`The conference report failed in the ${CHN[c]} ${r.y}–${r.n}.`)}
  if(c=="USS"&&r.n>=41&&r.y<60&&b.sp.p!=G.ld[c].maj){return kill(b,c,`The conference report was filibustered in the Senate: cloture failed ${r.y}–${r.n}.`)}
  log(b,c,"conference vote",`Conference report adopted by the ${CHN[c]} ${r.y}–${r.n} (${ts(r.t)}).`)}
 b.fin=final;b.ver[b.ch]=final;b.st="exec"}
// ---- executive
const exOf=b=>b.lvl=="F"?G.prs:G.gov,vetoes=(x,b,bb)=>Math.abs(x.ideo-bb.i)>1.15||(x.p!=b.sp.p&&Math.abs(x.ideo-bb.i)>.8);
function execStep(b){const f=b.lvl=="F",x=exOf(b),P=b.fin,bb=bv(b,P),mine=G.off==(f?2:1),a=G.act["x"+b.id];let sign;
 if(mine){if(a===undefined&&!b.wait){b.wait=1;log(b,b.ch,"exec",`Awaiting your decision as ${f?"President":"Governor"}.`);return}sign=a!==undefined?a==1:vote(G.leg[0],bb)>0}
 else sign=!vetoes(x,b,bb);
 if(sign)return lawOf(b,false);
 log(b,b.ch,"veto",`${f?"President":"Governor"} ${mine?"you":x.nm} (${mine?G.leg[0].p:x.p}) vetoed the bill (ideology gap ${f2(Math.abs(x.ideo-bb.i))}).`);
 const cs=chs(f).filter(c=>members(c).length),rs=cs.map(c=>chamberVote(b,c,P,"override"));
 if(rs.every(r=>r.y*3>=(r.y+r.n)*2)){log(b,b.ch,"override",`Veto overridden: ${rs.map((r,i)=>CHN[cs[i]]+" "+r.y+"–"+r.n).join("; ")} (two-thirds needed).`);lawOf(b,true)}
 else{kill(b,b.ch,`Veto sustained: override failed (${rs.map((r,i)=>CHN[cs[i]]+" "+r.y+"–"+r.n).join("; ")}; two-thirds needed).`);news(`${b.t} vetoed`,b.why)}}
function lawOf(b,ov){const f=b.lvl=="F",P=b.fin,bill={...b,p:P};b.st="law";b.why=`Became law${ov?" over a veto":""}${b.why?"":""}.`;
 log(b,b.ch,"law",`Signed into law by the ${f?"President":"Governor"}${ov?" (veto overridden)":""}.`);
 G.laws.unshift({q:dt(),t:(f?"[Federal] ":"")+b.t,fed:f?1:0});
 if(f){const slim={...bill,p:P.map(({note,...p})=>p)};for(const id in G.S){const s=G.S[id];s.laws=s.laws||[];enact(s,id==G.home?bill:slim,"[Federal] "+b.t,G.n.q)}}else{const h=h0();h.laws=h.laws||[];enact(h,bill,b.t,G.n.q)}
 news(`${f?"Federal law":"State law"}: ${b.t}`,`Sponsor ${nmOf(b.sp.id)} (${b.sp.p}). ${P.map(p=>D(p,h0())).join("; ")}. ${b.hist.filter(e=>/passage|cloture|conference|reconciliation/.test(e.ev)).map(e=>e.t).join(" ")}`)}
function procTick(){G.slots={};CHALL.forEach(schedule);
 for(const b of [...G.bills]){if(b.st=="committee"){b.age++;stepCommittee(b)}else if(b.st=="calendar"){if(b.sched)floor(b);else{b.cal++;if(b.cal==1||b.cal==5)log(b,b.ch,"calendar",`Not scheduled: ${leaderWhy(b)}`);if(b.cal>8)kill(b,b.ch,`Never reached the floor: ${leaderWhy(b)}`)}}
  else if(b.st=="conference")conference(b);else if(b.st=="exec")execStep(b)}
 for(const id in G.S)if(id!=G.home){const s=G.S[id];if(s.laws&&s.laws.length)s.laws=s.laws.filter(L=>L.st=="active")}
 const keep=[];for(const b of G.bills){if(b.st=="dead"||b.st=="law"){delete b.ver;G.done.unshift(b)}else keep.push(b)}G.bills=keep;G.done=G.done.slice(0,40);
 for(const k in G.act){const id=+k.slice(1);if(!G.bills.some(b=>b.id==id))delete G.act[k]}}
function leaderWhy(b){const ld=G.ld[b.ch],L=who(ld.lead),s=b.sc||{};return `${CHN[b.ch]} ${ld.maj=="D"?"Democratic":"Republican"} leader ${L.P?"you":L.nm} did not schedule it (leader support ${sg(s.lv||0)}, ${Math.round((s.ym||0)*100)}% of the majority caucus in favor${b.sp.p!=ld.maj?"; sponsor is in the minority party":""}).`}
// ---- generation of ordinary legislative business
function lbills(){if(G.bills.length>60)return;const plan=[["SH",1],["SS",1],["USH",2],["USS",1]];
 for(const[ch,k]of plan){const M=members(ch).filter(m=>!m.P);if(!M.length)continue;for(let i=0;i<k;i++){let r=rnd()*M.reduce((a,m)=>a+m.amb+.1,0),m=M[0];for(const x of M){r-=x.amb+.1;if(r<=0){m=x;break}}fileBill(genBill(h0(),m.ideo,m),ch)}}}
// ---- player seats, introduction
function seatPlayer(ch,target){const M=members(ch),me=G.leg[0],i=M.indexOf(target);if(i<0)return;M[i]={...me,id:0,P:1,st:target.st,dist:target.dist,cls:target.cls,dl:target.dl,mem:[],cash:0};IX=null}
function unseat(ch){const M=members(ch);const i=M.findIndex(m=>m.P);if(i>=0&&ch!="SH"){M[i]=Object.assign(nmem(M[i].dl),{st:M[i].st,dist:M[i].dist,cls:M[i].cls});IX=null}}
function syncSeat(){const c=pch();for(const ch of ["SS","USH","USS"])if(ch!=c)unseat(ch);
 if(c&&c!="SH"&&!members(c).some(m=>m.P)){const me=G.leg[0],pool=members(c).filter(m=>c=="SS"||m.st==G.home).sort((a,b)=>Math.abs(a.dl-me.dl)-Math.abs(b.dl-me.dl));if(pool[0])seatPlayer(c,pool[0])}
 const pm=c&&members(c).find(m=>m.P);if(pm){const me=G.leg[0];Object.assign(pm,{p:me.p,ideo:me.ideo,loy:me.loy,int:me.int,amb:me.amb,nm:me.nm,yrs:me.yrs})}IX=null;CHALL.forEach(organize)}
function introOpts(){const o=G.off;return o==0?["SH"]:o==3?["SS"]:o==4?["USH"]:o==5?["USS"]:o==1?chs(false):o==2?chs(true):[]}
const OFFN=()=>({0:G.home=="NE"?"State Senator":"State Representative",3:"State Senator",4:"U.S. Representative",5:"U.S. Senator",1:"Governor",2:"President"})[G.off]||"Former official";
function whip(b,ch){ch=ch||b.ch||introOpts()[0]||"SH";const M=members(ch),yes=M.filter(m=>!m.P&&vote(m,b)>0).length+(pch()==ch?1:0);return{yy:yes,tot:M.length}}
// ---- elections for the other chambers and player career moves
const clsOf=yr=>((yr-2028)/2%3+3)%3,NEXTY=()=>{const y=2027+Math.floor(G.n.q/4);return y%2==0?(G.n.q%4<3?y:y+2):y+1};
function raceSeat(k,yr){const me=G.leg[0],cl2=(a,b)=>Math.abs(a.dl-me.dl)-Math.abs(b.dl-me.dl);
 if(k=="ss")return G.sen.filter(m=>!m.P).sort(cl2)[0];if(k=="ush")return G.USH.filter(m=>m.st==G.home&&!m.P).sort(cl2)[0];
 if(k=="uss")return G.USS.filter(m=>m.st==G.home&&m.cls==clsOf(yr)&&!m.P)[0]}
function runOpts(nx){const o=[],c=pch(),me=G.leg[0];
 o.push(["seat",c?`${CHN[c]} seat (re-election${c=="SS"&&nx%4!=0||c=="USS"&&!G.USS.find(m=>m.P&&m.cls==clsOf(nx))?" — not on the ballot this cycle":""})`:"State legislative seat"]);
 if(G.sen.length&&nx%4==0&&c!="SS")o.push(["ss","State Senate"]);if(nx%2==0&&c!="USH")o.push(["ush","U.S. House"]);if(raceSeat("uss",nx)&&c!="USS")o.push(["uss","U.S. Senate"]);
 if(nx%4==2)o.push(["gov","Governor"]);if(nx%4==0)o.push(["pres","President"]);o.push(["none","Not running"]);return o}
function electMembers(ch,mood,ps,filt){const M=members(ch),t={D:0,R:0};
 M.forEach((m,i)=>{if(m.P||(filt&&!filt(m)))return;const d=m.p=="D",x=vs({dl:m.dl,ci:d?m.ideo:-.45,oi:d?.45:m.ideo,mood:mood(m),ps,iD:d,iR:!d,sD:d?m.cash:25,sR:d?25:m.cash,ex:m.sc?[["Scandal",d?-3:3]]:[]});
  m.sc=0;m.yrs+=2;m.cash=20+rnd()*30;if(d?x.sh<=50:x.sh>=50){const p=d?"R":"D";M[i]=Object.assign(nmem(m.dl,p),{st:m.st,dist:m.dist,cls:m.cls});t[p]++}});IX=null;return t}
function runFed(yr,mood,out){const me=G.leg[0],iD=me.p=="D",s1=iD?1:-1,k=G.run,fm=m=>.6*G.S[m.st].mood+.4*G.n.mood,cls=clsOf(yr),c=pch(),res={};
 if(yr%4==0&&G.sen.length)res.SS=electMembers("SS",()=>mood,G.gov.p);res.USH=electMembers("USH",fm,G.n.pp);res.USS=electMembers("USS",fm,G.n.pp,m=>m.cls==cls);
 const up=ch=>ch=="SS"?yr%4==0:ch=="USH"?true:ch=="USS"?(members("USS").find(m=>m.P)||{}).cls==cls:false;
 let kind=null,seat=null,inc=false;
 if(k=="seat"&&c&&c!="SH"&&up(c)){kind=c;seat=members(c).find(m=>m.P);inc=true}
 else if(["ss","ush","uss"].includes(k)&&!(k=="ss"&&yr%4!=0)){kind=k.toUpperCase();seat=raceSeat(k,yr)}
 if(kind&&seat){const abandon=c&&c!="SH"&&!inc&&up(c),x=vs({dl:seat.dl,ci:iD?me.ideo:-.45,oi:iD?.45:me.ideo,mood:FEDQ(kind)?.6*G.S[G.home].mood+.4*G.n.mood:mood,ps:FEDQ(kind)?G.n.pp:G.gov.p,iD:inc&&iD,iR:inc&&!iD,sD:iD?G.cash:25,sR:iD?25:G.cash,ex:[["Experience",s1*(cl(G.yrs,0,12)*.3-2)]]}),sh=iD?x.sh:100-x.sh,w=sh>50;
  if(w){if(!inc)seatPlayer(kind,seat);G.off=CHOFF[kind];G.cash=0}else{G.cash=0;if(inc||abandon)G.off=-1}
  out.push([`You ${w?"win":"lose"} the ${CHN[kind]} race with ${f1(sh)}%${w&&!inc?`: you are now a ${OFFN()}`:""}`,why(x.P,s1)])}
 else if(k!="seat"&&["ss","ush","uss"].includes(k))out.push(["Your campaign did not appear on the ballot","The office was not up for election this year."]);
 IX=null;syncSeat();
 for(const ch of ["SS","USH","USS"]){if(!res[ch])continue;const L=G.ld[ch],t=res[ch];news(`${yr} ${CHN[ch]} elections`,`Democrats net ${t.D-t.R>=0?"+":""}${t.D-t.R} seats. The ${CHN[ch]} is now D ${L.seats.D}, R ${L.seats.R} (${L.maj=="D"?"Democratic":"Republican"} majority; leader ${nmOf(L.lead)}).`)}}
