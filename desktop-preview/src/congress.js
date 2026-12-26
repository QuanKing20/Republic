"use strict";
// Institutions: four chambers (State House/Senate, U.S. House/Senate) with persistent members, leaders,
// committees, and a real bill procedure (committee -> calendar -> floor -> other chamber -> conference -> executive -> override).
const CHN={SH:"State House",SS:"State Senate",USH:"U.S. House",USS:"U.S. Senate"},OFFCH={0:"SH",3:"SS",4:"USH",5:"USS"},CHOFF={SH:0,SS:3,USH:4,USS:5},SLOTS={SH:3,SS:3,USH:3,USS:2},CHALL=["SH","SS","USH","USS"];
const COMS=[["fin","Finance & Revenue"],["lab","Labor & Human Services"],["edu","Education"],["hlt","Health"],["inf","Infrastructure"],["hou","Housing"]],CAT2COM={edu:"edu",hlt:"hlt",inf:"inf",wel:"lab",hou:"hou"};
// appropriations only: a line-item veto strikes spending items, never tax, credit or exemption provisions (Wisconsin's wider partial veto is a documented simplification)
const APPR=["sp","program","grant","housing"];
const TYCOM={tax:"fin",bracket:"fin",credit:"fin",exempt:"fin",repeal:"fin",mw:"lab",reg:"lab",rentcap:"hou",housing:"hou"},FISC=["tax","bracket","credit","exempt","sp","program","grant","housing"];
const NUMF=["d","per","budget","total","amt","cap","lvl"];
let IX=null;
const FEDQ=c=>c[0]=="U",members=ch=>ch=="SH"?G.leg:ch=="SS"?G.sen:ch=="USH"?G.USH:G.USS,pch=()=>OFFCH[G.off]||null;
const chs=f=>f?["USH","USS"]:(G.home=="NE"?["SH"]:["SH","SS"]),oth=ch=>chs(FEDQ(ch)).find(c=>c!=ch)||null;
const who=id=>{if(id==0)return G.me;if(!IX){IX=new Map();for(const c of CHALL)for(const m of members(c))if(m.id)IX.set(m.id,m)}return IX.get(id)||(G.pool||{})[id]};
const nmOf=id=>(who(id)||{nm:"unknown"}).nm,cmte=(ch,id)=>G.cm[ch].find(c=>c.id==id),cmName=id=>COMS.find(c=>c[0]==id)[1],h0=()=>G.S[G.home];
function nmem(dl,p0,pf){const p=p0||((dl+gs()*4)>0?"D":"R");return dec({id:G.pid++,nm:pick(FN)+" "+pick(LN),p,ideo:pf?ideoFor(p,dl):cl((p=="D"?-.45:.45)+gs()*.27,-1,1),amb:rnd(),loy:rnd(),int:rnd(),rsk:rnd(),yrs:Math.floor(rnd()*8),cash:20+rnd()*30,rel:0,mem:[],cat:pf?pick(DK.find(k=>k.k==pf.ar).pri):pick(Object.keys(CATS)),dl,sc:0,ar:pf?pf.ar:undefined})}
// House seats by state under the 2020 census apportionment, in force for the 2022 to 2030 elections (electoral votes are these plus two). A game with the 50 states uses the official
// table; if the state list ever differs, the same method (equal proportions, 2 U.S.C. 2a) runs on the game's populations. Source: Census Bureau, "Apportionment Data" (2020);
// the electoral votes agree with the 2024 results table (Wikipedia "2024 United States presidential election"). docs/research/state-lean-2024.md
const HOUSE2020={AL:7,AK:1,AZ:9,AR:4,CA:52,CO:8,CT:5,DE:1,FL:28,GA:14,HI:2,ID:2,IL:17,IN:9,IA:4,KS:4,KY:6,LA:6,ME:2,MD:8,MA:9,MI:13,MN:8,MS:4,MO:8,MT:2,NE:3,NV:4,NH:2,NJ:12,NM:3,NY:26,NC:14,ND:1,OH:15,OK:5,OR:6,PA:17,RI:2,SC:7,SD:1,TN:9,TX:38,UT:4,VT:1,VA:11,WA:10,WV:2,WI:8,WY:1};
// Each state's two Senate seats belong to two of the three classes (Constitution, Article I, section 3; senate.gov "Classes of senators"). Class 1 is up in 2030, 2036, 2042;
// class 2 in 2032, 2038, 2044; class 3 in 2028, 2034, 2040. `cls` is 0 for class 3, 1 for class 1 and 2 for class 2 (clsOf(year)). The 2026 specials (Ohio and Florida,
// class 3 seats vacated by Vance and Rubio) are over when the game opens in 2027; those seats return to the ballot in 2028.
const SENCL={AL:[2,3],AK:[2,3],AZ:[1,3],AR:[2,3],CA:[1,3],CO:[2,3],CT:[1,3],DE:[1,2],FL:[1,3],GA:[2,3],HI:[1,3],ID:[2,3],IL:[2,3],IN:[1,3],IA:[2,3],KS:[2,3],KY:[2,3],LA:[2,3],ME:[1,2],MD:[1,3],MA:[1,2],MI:[1,2],MN:[1,2],MS:[1,2],MO:[1,3],MT:[1,2],NE:[1,2],NV:[1,3],NH:[2,3],NJ:[1,2],NM:[1,2],NY:[1,3],NC:[2,3],ND:[1,3],OH:[1,3],OK:[2,3],OR:[2,3],PA:[1,3],RI:[1,2],SC:[2,3],SD:[2,3],TN:[1,2],TX:[1,2],UT:[1,3],VT:[1,3],VA:[1,2],WA:[1,3],WV:[1,2],WI:[1,3],WY:[1,2]};
function apportion(){const ids=Object.keys(G.S);if(ids.length==50&&ids.every(i=>HOUSE2020[i]))return{...HOUSE2020};const seats={};ids.forEach(i=>seats[i]=1);
 for(let k=ids.length;k<435;k++){let b=null,bv=-1;for(const i of ids){const n=seats[i],v=G.S[i].pop/Math.sqrt(n*(n+1));if(v>bv){bv=v;b=i}}seats[b]++}return seats}
// The 2030 census is taken on 1 April 2030 and the new apportionment, delivered by the end of that year, first governs the 2032 elections (U.S. Constitution, Article I, section 2; 2 U.S.C. 2a).
// There is no official count yet, so the game applies a published projection: the January 2026 projections by the American Redistricting Project and Carnegie Mellon's Jonathan Cervas,
// built on Census Bureau 2025 population estimates and reported by the Deseret News (see docs/research/reapportionment-2030.md). They give ranges for Florida (+2 to +4), New York (-1 to -2)
// and Illinois (-1 to -2); the lower end of each is used so that the House stays at 435 seats. A projection, not a count: it is listed as a simplification.
const PROJ2030={TX:4,FL:2,AZ:1,GA:1,ID:1,NC:1,UT:1,CA:-4,NY:-1,IL:-1,MN:-1,PA:-1,WI:-1,OR:-1,RI:-1};
// Electoral votes follow the new count from the start of 2032 (the 2032 presidential election uses them); the House map changes at the 2032 election itself, so every member elected in 2030
// serves out the term they won (the game replaces every House seat at the November election) and nobody loses a seat early.
function reappEV(){G.rc=1;if(!G.ap)return;for(const id in PROJ2030){if(!G.S[id]||G.ap[id]==null)continue;G.ap[id]=Math.max(1,G.ap[id]+PROJ2030[id]);G.ev[id]=G.ap[id]+2}}
// Called as the 2032 House election is held: the slots of eliminated districts are retired and reassigned to the new seats of the gaining states, then districts are renumbered.
// The player's own seat and the seat the player is contesting are never taken.
function reapp2030(){G.rb=1;if(!G.ap||!G.USH||!G.USH.length)return;const have={},gain=[],lose=[],ch=[],keep=G.camp&&G.camp.seat;G.USH.forEach(m=>{have[m.st]=(have[m.st]||0)+1});
 for(const id in G.ap){const w=G.ap[id],h=have[id]||0;if(w>h)for(let k=h;k<w;k++)gain.push({id,dist:k+1});else if(w<h)lose.push(...G.USH.filter(m=>m.st==id&&!m.P&&m!==keep).sort((a,b)=>b.dist-a.dist).slice(0,h-w).map(m=>({id,m})))}
 if(gain.length!=lose.length)return;
 const pfs={},used={};for(const g of gain)(pfs[g.id]=pfs[g.id]||distBuild(G.S[g.id].lean,gain.filter(x=>x.id==g.id).length,g.id));
 lose.forEach((x,i)=>{const g=gain[i],k=used[g.id]=(used[g.id]||0)+1,pf=pfs[g.id][k-1],at=G.USH.indexOf(x.m);if(at<0)return;
  retire(x.m,"redistricted",`District eliminated in the 2030 redistricting (${x.id} lost a seat)`);
  G.USH[at]=noUndef(Object.assign(nmem(pf.dl,null,pf),{st:g.id,dist:g.dist}));chron(G.USH[at],`Elected to a new House seat created by the 2030 census (${g.id})`)});
 const d0=(G.USH.find(m=>m.P)||{}).dist;
 for(const id in G.ap){if(have[id]==G.ap[id])continue;ch.push(`${id} ${G.ap[id]>have[id]?"+":"\u2212"}${Math.abs(G.ap[id]-have[id])}`);G.USH.filter(m=>m.st==id).sort((a,b)=>a.dist-b.dist).forEach((m,i)=>{m.dist=i+1})}
 const pm=G.USH.find(m=>m.P);
 if(pm&&have[pm.st]!==G.ap[pm.st]){const nm=typeof sn=="function"?sn(pm.st):pm.st,dn=G.ap[pm.st]-have[pm.st],d1=pm.dist,old=d0;
  if(pm.dst)pm.dst.no=d1;const body=`${nm} ${dn>0?"gains":"loses"} ${Math.abs(dn)} House seat${Math.abs(dn)==1?"":"s"} and now has ${G.ap[pm.st]}. Your district is kept${d1!==old?`; the new map numbers it District ${d1} (it was District ${old})`:` as District ${d1}`}. ${dn<0?"Members whose districts were eliminated leave the House at the 2032 election, and the map is redrawn around them. The game keeps your own district’s makeup as it was.":"The new districts go to the other members of the delegation."}`;
  if(typeof post=="function")post("camp",{key:"census2030",sub:"info",t:"The new congressional map takes effect",body});
  if(typeof news=="function")news(`${nm} redraws its House districts`,body)}
 IX=null;if(typeof organize=="function")organize("USH");
 if(typeof alog=="function")alog("census","The new House map is used for the 2032 elections: "+ch.join(", ")+".",{w:3,st:G.home})}
function reappNews(){G.ra=1;news("The 2030 census moves House seats","Texas gains four seats, Florida two, and Arizona, Georgia, Idaho, North Carolina and Utah one each; California loses four, and New York, Illinois, Minnesota, Pennsylvania, Wisconsin, Oregon and Rhode Island one each. The new districts and electoral votes apply from the 2032 elections (the game uses a published projection, not a count).")}
function initInst(){G.pid=G.pid||1000;G.ap=apportion();G.ev={};G.USH=[];G.USS=[];G.sen=[];G.bills=[];G.done=[];G.act={};G.ld={};G.cm={};G.floor=[];G.recon=-9;G.pcm=null;
 const ids=Object.keys(G.S),h=h0();ids.forEach((id,i)=>{const s=G.S[id];G.ev[id]=G.ap[id]+2;
  {const pf=distBuild(s.lean,G.ap[id],id);for(let k=0;k<G.ap[id];k++)G.USH.push(Object.assign(nmem(pf[k].dl,null,pf[k]),{st:id,dist:k+1}))}
  (SENCL[id]?SENCL[id].map(n=>[,1,2,0][n]):[i%3,(i+1)%3]).forEach(c=>G.USS.push(Object.assign(nmem(s.lean+gs()*7),{st:id,cls:c})))});
 if(G.home!="NE"){const N=SIZES[G.home][1],LW=legReal(G.home,"S",N),pf0=distBuild(h.lean,N,G.home),pf=LW?legShift(pf0,LW.D):pf0,LP=LW?legParties(pf,LW.D):null;for(let i=0;i<N;i++)G.sen.push(Object.assign(nmem(pf[i].dl,LP?LP[i]:null,pf[i]),{dist:i+1}))}
 G.prs=G.prs||{nm:pick(FN)+" "+pick(LN),p:G.n.pp,ideo:(G.n.pp=="D"?-.4:.4)+gs()*.15,int:.5};
 IX=null;CHALL.forEach(organize);G.inst=1}
// ---- leadership and committees
function leadSc(M,p){const cau=M.filter(m=>m.p==p),s=cau.map(m=>m.ideo).sort((x,y)=>x-y),md=s[Math.floor(s.length/2)]||0,a=cau.length?cau.reduce((q,x)=>q+(x.P?0:x.rel),0)/cau.length/10:0;return m=>.5*m.yrs+3*m.amb-3*Math.abs(m.ideo-md)+(m.P?a:0)-2*(m.bot||0)}
function organize(ch){const M=members(ch);if(!M.length){G.ld[ch]=null;G.cm[ch]=[];return}
 const cnt=p=>M.filter(m=>m.p==p).length,maj=cnt("D")>cnt("R")?"D":cnt("R")>cnt("D")?"R":(FEDQ(ch)?G.n.pp:G.gov.p),mn=maj=="D"?"R":"D",med=a=>{const s=a.map(m=>m.ideo).sort((x,y)=>x-y);return s[Math.floor(s.length/2)]||0};
 const pick1=p=>{const cau=M.filter(m=>m.p==p),sc=leadSc(M,p);return cau.slice().sort((a,b)=>sc(b)-sc(a)||a.id-b.id)[0]};
 const lm=G.lov&&G.lov[ch]&&M.find(m=>m.id==G.lov[ch]&&m.p==maj);if(G.lov&&G.lov[ch]&&!lm)delete G.lov[ch];
 const pv=G.ld[ch],ldr=(lm||pick1(maj)||M[0]).id,same=pv&&pv.lead==ldr&&pv.maj==maj&&pv.q0!=null;
 G.ld[ch]={maj,lead:ldr,min:(pick1(mn)||M[0]).id,seats:{D:cnt("D"),R:cnt("R")},q0:same?pv.q0:G.n.q,s0:same?pv.s0:+(cnt(maj)/M.length).toFixed(3),cq:pv?pv.cq:undefined};
 const size=Math.max(5,Math.ceil(M.length/3)),ms=cnt(maj)/M.length,mq=Math.min(size-1,Math.max(1,Math.round(size*ms))),pc=G.pcm||[];
 const used={c:new Set(),r:new Set()};G.cm[ch]=COMS.map(([id,nm],ci)=>{const aff=m=>(CAT2COM[m.cat]==id?3:0)+(id=="fin"?.25*m.yrs+m.amb:.1*m.yrs)+1.5*hn(m.id,ci+7)+(m.P&&pc.includes(id)?20:0)-2.5*(m.bot||0),
   top=(p,n)=>M.filter(m=>m.p==p).sort((a,b)=>aff(b)-aff(a)||a.id-b.id).slice(0,n);
  const a=top(maj,mq),b=top(mn,size-mq),sen=(l,u)=>{const s=l.slice().sort((x,y)=>y.yrs+.5*y.amb-x.yrs-.5*x.amb||x.id-y.id);return s.find(m=>!u.has(m.id))||s[0]};
  const ch0=sen(a,used.c),rk=sen(b,used.r);if(ch0)used.c.add(ch0.id);if(rk)used.r.add(rk.id);
  return{id,nm,mem:a.concat(b).map(m=>m.id),chair:sxChairs(ch,id,a,(ch0||{}).id),rank:(rk||{}).id}})}
const isIn=(ch,C,id)=>C.mem.includes(id);
// ---- bills
const bv=(b,P)=>({...b,p:P,i:bi(P),iz:bz(P),def:stat(h0(),P)/rev(h0())});
function scaleP(P,f){return P.map(p=>{const q={...p};if(f==1)return q;
 for(const k of NUMF)if(typeof q[k]=="number"&&k!="cap"&&k!="lvl")q[k]=+(q[k]*f).toFixed(2);
 q.sz=+((p.sz==null?1:p.sz)*f).toFixed(3);if(q.t=="housing")q.units=Math.max(1,Math.round(q.units*f));if(q.t=="rentcap")q.cap=Math.min(15,+(q.cap/f).toFixed(1));
 if(q.lvl!=null&&p.d!=null){const a=p.lvl-p.d,lo=q.t=="mw"?LIM.mw[0]:0;q.lvl=Math.max(lo,+(a+q.d).toFixed(2));q.d=+(q.lvl-a).toFixed(2)}return q})}
function commOf(b){const c={};b.p.forEach(p=>{const k=TYCOM[p.t]||CAT2COM[p.k||p.area]||"fin";c[k]=(c[k]||0)+1});return Object.keys(c).sort((a,b2)=>c[b2]-c[a]||(a<b2?-1:1))[0]}
const log=(b,ch,ev,t)=>{b.hist.push({q:dt(),ch,ev,t});if(b.sp.id==0&&!b.req&&!["intro","rally","amend","conference vote"].includes(ev))digest(`${b.t}: ${t.length>230?t.slice(0,227)+"…":t}`)};
function fileBill(b,ch,req){b.org=b.ch=ch;b.lvl=FEDQ(ch)?"F":"S";b.st="committee";b.cm=commOf(b);b.age=0;b.hn=0;b.pass={};b.ver={};b.hist=[];b.rc=[];b.cal=0;b.cf=0;b.req=req?1:0;b.q0=dt();b.qn=G.n.q;b.p.forEach(p=>p.o=1);b.cmt={};b.am=0;b.att=b.sp.id==0&&!req?.55:1;
 const ld=G.ld[ch],C=cmte(ch,b.cm);b.fast=b.sp.id==C.chair||b.sp.id==ld.lead||req?1:0;
 log(b,ch,"intro",`Introduced in the ${CHN[ch]} by ${nmOf(b.sp.id)} (${b.sp.p})${req?`, at the request of the ${FEDQ(ch)?"President":"Governor"}`:""}; ${FEDQ(ch)?"referred":"read the first time (by title) and referred"} to the ${C.nm} Committee.`);G.bills.push(b);return b}
function kill(b,ch,why){b.st="dead";b.why=why;b.end=G.n.q;log(b,ch,"dead",why);if(b.cos)wrFail(b);if(b.sp.id&&!b.req&&!/lost its sponsor/.test(why))learnFrom(b);if(b.sp.id==0)news(`${b.t} dies in the ${CHN[ch]}`,why);
 if(b.sp.id==0&&!b.req&&!/lost its sponsor/.test(why)){G.trk=(G.trk||0)-.6;pub("fail",-.5,`Your ${b.t} failed in the ${CHN[ch]}`);post("fail",{key:"f"+b.id,bill:b.id,t:`“${b.t}” failed`,body:why,why:"A failed bill can be reintroduced with what you learned: the hearing record, the objections and any deals carry over as lessons, not votes. Allies remember who kept fighting.",dl:3,opts:[{id:"refile",l:"Reintroduce it (1 slot)"},{id:"ok",l:"Move on"}]})}}
// ROLL CALLS (docs/research/legislative-procedure.md). Each member is recorded as Yea (1), Nay (0), Present (2) or Not Voting (3).
// Present counts toward a quorum but not toward a majority of those voting; Not Voting counts for neither. Congress passes bills by a majority of those
// voting with a quorum (a majority of the membership) present; most state constitutions instead require a majority of ALL members elected, so there a
// Present vote or an absence works like a Nay. Cloture needs 60 Yeas (three-fifths of senators sworn). Overrides need two-thirds of those voting (federal)
// or of the members elected (states).
const tally=(M,yes)=>{const t={D:[0,0],R:[0,0]};M.forEach(m=>{if(m.v===2||m.v===3||!t[m.p])return;t[m.p][1]++;if(yes.has(m.id))t[m.p][0]++});return t},ts=t=>`D ${t.D[0]}–${t.D[1]-t.D[0]}, R ${t.R[0]}–${t.R[1]-t.R[0]}`,
 isFedCh=ch=>ch=="USH"||ch=="USS",
 // does a vote carry? simple majority rules by chamber
 // does a vote carry? Congress: quorum and Yeas over Nays. States: a majority of members elected (PASSP: of members present, with a quorum)
 quorum=r=>r.y+r.n+r.p>=Math.floor(r.M.length/2)+1,
 carried=(ch,r)=>isFedCh(ch)?(quorum(r)&&r.y>r.n):PASSP[G.home]?(quorum(r)&&r.y>=Math.floor((r.y+r.n+r.p)/2)+1):r.y>=Math.floor(r.M.length/2)+1,
 // Senate: the Vice President votes only on a tie and only when a quorum is present; no tie-break on cloture or overrides
 vpTie=(ch,r,b)=>ch=="USS"&&quorum(r)&&r.y==r.n&&r.y>0,
 vpYea=(b,bb)=>{const v=typeof vpOf=="function"?vpOf():null,gap=Math.abs((v?v.ideo:G.prs?G.prs.ideo:0)-bb.i);return gap<.45||(b.sp.p==(v?v.p:G.n.pp)&&gap<1)},
 ovRule=ch=>isFedCh(ch)?[2,3,"p"]:(OVR[G.home]||[2,3,"e"]),
 ovLab=ch=>{const [a,d,bs]=ovRule(ch);return(a==1?"a majority":a==3?"three-fifths":"two-thirds")+(bs=="p"?" of those present and voting":isFedCh(ch)?"":" of the members elected")},
 overrides=(ch,r)=>{const [a,d,bs]=ovRule(ch);if(bs=="p")return quorum(r)&&r.y+r.n>0&&r.y*d>=(r.y+r.n)*a;const len=r.M.length;return r.y>=(a==1?Math.floor(len/2)+1:Math.ceil(len*a/d))},
 rcNote=r=>(r.p||r.nv?` (${[r.p?r.p+" Present":"",r.nv?r.nv+" Not Voting":""].filter(Boolean).join(", ")})`:"");
function ballots(M,bb,b){const yes=new Set(),L={y:[],n:[],p:[],nv:[]},V=[];
 for(const m of M){let v;if(m.P){const a=G.act["v"+b.id],d=G.dl.find(x=>x.st=="open"&&x.by=="me"&&x.bill==b.id);v=a!==undefined?a:d?(d.side==0?0:1):vote(G.me,bb)>0?1:0}
  else{v=vote(m,bb)>0?1:0;if(v&&b.cmt&&b.cmt[m.id]>0&&m.p!=b.sp.p&&(1-m.int)*.45>hn(m.id,b.id+.5))v=0}
  V.push([m,v])}
 // attendance: ordinary absences are rare, and leaders get everyone to the floor when the count is close; a few members vote Present instead of Nay
 const ya=V.filter(x=>x[1]==1).length,close=Math.abs(2*ya-V.length)<=Math.max(4,V.length*.06),rate=close?.008:.03;
 for(const [m,v0] of V){let v=v0;
  if(!m.P){if(hn(m.id*1.37,b.id*5+G.n.q)<rate)v=3;else if(v==0&&hn(m.id*.71,b.id*7+G.n.q)<.012)v=2}
  m.v=v;if(v==1){yes.add(m.id);L.y.push(m.id)}else if(v==2)L.p.push(m.id);else if(v==3)L.nv.push(m.id);else L.n.push(m.id)}
 b._bl=L;return yes}
function notable(b){return b.sp.id==0||b.lvl=="F"&&b.req}
// a favor called in (world.js) is settled by the vote itself: a Yea keeps the debtor's word, a Nay breaks it
function favSettle(M,b){for(const f of (G.fav||[]).slice()){if(f.bill!=b.id||f.called==null)continue;const m=M.find(z=>z.id==f.c),sp=who(f.d);if(!m||m.v==3||!sp)continue;if(m.v==1)favPaid(f,b,sp,m);else if(m.v==0)favBroken(f,b,sp,m)}}
function relUpdate(M,b,yes){settle(M,b,yes);recVote(M,b,yes);favSettle(M,b);cauVote(M,b,yes);grpVote(M,bv(b,b.ver[b.ch]||b.p),yes);
 // Not Voting means no position was taken; Present is a position, but it is neither support nor opposition
 if(b.sp.id==0){for(const m of M)if(!m.P&&m.v!==3){const y=m.v===1,pr=m.v===2,close=Math.abs(m.ideo-b.i)<.6;
  if(b.cmt&&b.cmt[m.id]>0&&!y){remember(m,"betray",0,"",b.id);brokeBy(m,b)}
  else remember(m,"vote",y?3:pr?(close?-1:-.3):(close?-2:-.5),`${y?"voted for":pr?"voted Present on":"voted against"} your ${b.t}`,b.id)}}
 else{const me=M.find(m=>m.P);if(!me)return;const sp=who(b.sp.id),pv=me.v,w=pv===1?"for":pv===2?"Present on":"against";if(b.fv)pub("vote",pv===1?.3:pv===2?0:-.2,`You voted ${w} ${b.t}`);
  if(sp&&!sp.P){const close=Math.abs(G.me.ideo-b.i)<.6;remember(sp,"vote",pv===1?2:pv===2?(close?-.6:-.2):(close?-1.5:-.5),`you voted ${w} their ${b.t}`,b.id);
  // a Nay that decided the roll call is remembered far longer than one more vote on the losing side
  if(pv===0){const c=v=>M.filter(m=>m.v===v).length,r0={M,y:c(1),n:c(0),p:c(2),nv:c(3)},r1={...r0,y:r0.y+1,n:r0.n-1};if(!carried(b.ch,r0)&&carried(b.ch,r1))remember(sp,"slight",-6,`your Nay decided the vote and killed their ${b.t}`,b.id)}}}}
// ---- committee
// A press buys a session of urgency, not permanent immunity: work the bill, its chair, or the public in the last two quarters
// and the leader and committee chair treat it as live. Older saves that only carry the old flag keep it until they are worked.
const pressOK=b=>b.pq!=null?G.n.q-b.pq<=2:!!b.pressed;
// A bill that passed one chamber needs a member of the other chamber to manage it. The best-placed supporter (a committee
// member with seniority) takes it on, and their standing with the chair is what gets a hostile committee to hold a hearing.
// A bill that passes one chamber needs a member of the other chamber to manage it, whether or not the player sponsored it:
// the second chamber is where most bills die, and a bill with no manager there has nobody to ask its committee for a hearing.
// The player chooses among the best-placed supporters; an NPC's bill simply gets the best-placed one.
function carryPick(b,o){if(!b||b.req||b.carry||!o||!members(o).length)return null;
 const bb=bv(b,b.ver[o]||b.p),C=cmte(o,b.cm),M=members(o).filter(m=>!m.P),onC=m=>!!(C&&C.mem.includes(m.id));
 const sup=M.filter(m=>V(m,bb)>.05).sort((x,y)=>(onC(y)-onC(x))||((y.yrs+2*y.amb)-(x.yrs+2*x.amb))||x.id-y.id);
 const car=sup[0];if(!car)return null;b.carry=car.id;if(!(b.cos||[]).includes(car.id))b.cos=(b.cos||[]).concat([car.id]);
 if(b.sp.id!=0){log(b,o,"carry",`${nm2(car)} agreed to manage ${nm2(who(b.sp.id)||{nm:"the sponsor"})}’s bill in the ${CHN[o]}${onC(car)?` (${C.nm} Committee)`:""}.`);return car}
 const alts=sup.slice(0,3);
 log(b,o,"carry",`${nm2(car)} agreed to carry the bill in the ${CHN[o]}${onC(car)?` (${C.nm} Committee)`:""}.`);
 post("carry",{key:"cy"+b.id,bill:b.id,ch:o,t:`Your ${b.t} needs a carrier in the ${CHN[o]}`,body:`“${b.t}” passed the ${CHN[b.org]} and now sits in the ${CHN[o]}, where you do not vote. ${nm2(car)} has agreed to manage it. The member who carries it decides how hard it is pushed in a chamber where you have no vote.`,why:"A committee member can talk a hostile chair into a hearing; a member with no standing on that committee cannot. Choose a carrier with seniority, or one who already agrees with the bill.",alts:alts.map(m=>({id:m.id,nm:m.nm,p:m.p,cm:onC(m)?1:0,v:+V(m,bb).toFixed(2),yrs:m.yrs||0})),opts:alts.map(m=>({id:"c"+m.id,l:`${nm2(m)}${onC(m)?" (committee)":""}`})).concat([{id:"staff",l:`Keep ${nm2(car)}`}]),dl:3,pri:3});
 return car}
// The carrier's standing with the chair is the second chamber's real gate: a bill whose committee chair opposes it can still
// get a hearing if the member carrying it is senior, on the committee, and trusted enough to ask.
function carryVouch(b,ch,chair){if(!b.carry||!chair||chair.P)return 0;const car=who(b.carry),C=cmte(ch,b.cm);
 if(!car||car.P||!C||!C.mem.includes(car.id))return 0;
 if(hs(car.id,b.id+G.n.q*7)>=.18+.07*((car.yrs||0)+3*(car.amb||0))+.05*(car.int||.5))return 0;
 log(b,ch,"carry",`${nm2(car)} vouched for the bill with Chair ${chair.nm} (${chair.p}), who set a hearing.`);return 1}
// Whipping is the floor manager's real job: the member who carries a bill asks undecided colleagues for their vote, and starts
// with anyone who owes them a favor. A commitment won here is stored where every other vote commitment lives (b.cmt), so the
// vote model reads it like any other deal, and a collected favor is settled by the roll call itself (favSettle). Deterministic:
// hs/hn only, so a manager's standing, not luck, decides who can be moved.
function carryWhip(b,ch){const car=who(b.carry);if(!b.carry||!car||car.P||b.req||b.st!="calendar"||!members(ch).some(m=>m.id==car.id))return 0;
 const M=members(ch).filter(m=>!m.P&&m.id!=car.id),bb=bv(b,b.ver[ch]||b.p);
 // targets: colleagues still within reach of a yes who have not taken a position on this bill yet; debtors come first
 const pool=M.filter(m=>!(b.cmt&&b.cmt[m.id])).map(m=>({m,v:V(m,bb),debt:favDebt(m,car)})).filter(x=>x.debt||(x.v>-.4&&x.v<.25))
  .sort((x,y)=>(!!y.debt-!!x.debt)||(y.v-x.v)||x.m.id-y.m.id).slice(0,2);
 let won=0;
 for(const x of pool){const m=x.m,p=x.debt?.82:cl(.10+.34*cl((x.v+.4)/.65,0,1)+(m.p==car.p?.14:0)+(m.fac==car.fac?.08:0)+mdTie(m,car)[0]+.012*((car.yrs||0)+(m.yrs||0)),0,.55);
  if(hs(m.id*13+car.id,b.id+G.n.q*7)>p)continue;
  b.cmt=b.cmt||{};b.cmt[m.id]=1;won++;
  if(x.debt){x.debt.called=G.n.q;x.debt.bill=b.id;log(b,ch,"whip",`${nm2(car)} called in a favor from ${nm2(m)}, who promised a Yea on the floor.`);if(b.sp.id==0)buzz("whip",`${nm2(car)} collects a favor from ${nm2(m)} for “${b.t}” in the ${CHN[ch]}.`,[car.id,m.id])}
  else{log(b,ch,"whip",`${nm2(car)} worked the floor and won ${nm2(m)}’s commitment for the vote.`);if(b.sp.id==0)buzz("whip",`${nm2(car)} is managing “${b.t}” in the ${CHN[ch]} and has ${nm2(m)}’s vote.`,[car.id,m.id])}}
 return won}
// A chair weighs a bill from the other party more kindly when members of the chair's own party have signed it: two such co-sponsors ease most of the penalty (bipartisan cosponsorship is associated with committee action for minority-party members too: Harbridge-Yong, Volden and Wiseman, Center for Effective Lawmaking)
const coRelief=(b,c)=>.09*Math.min(2,(b.cos||[]).filter(id=>{const m=id?who(id):null;return m&&!m.P&&m.p==c.p}).length),
 chairOK=(c,b,k)=>c&&(c.P?G.act["h"+b.id]!==0&&(G.act["h"+b.id]===1||vote(G.me,bv(b,b.p))>k):vote(c,bv(b,b.ver[b.ch]||b.p))+(c.p==b.sp.p?.25:-.15+coRelief(b,c))+(b.fast?.3:0)>k);
function stepCommittee(b){const ch=b.ch,C=cmte(ch,b.cm),chair=who(C.chair),M=C.mem.map(who).filter(Boolean),mine=b.sp.id==0&&!b.req;
 if(b.age>8)return kill(b,ch,`Stalled in the ${C.nm} Committee for two years with no action; the session ended.`);
 if(mine&&!b.dn&&b.age>=2&&dieIn(b)<=3&&typeof dyingNote=="function")dyingNote(b,chair,C);
 if(!b.hn){const waive=b.pass[b.org]&&ch!=b.org;
  if(b.hd&&G.n.q<b.hd)return;
  if(!b.hd){
   if(!waive&&!chairOK(chair,b,0)&&!carryVouch(b,ch,chair)){b.hs=(b.hs||0)+1;
    // Bottling a bill that most of the chamber supports has a cost even for a chair: their own colleagues lose patience.
    // Only a second refusal counts, so one difficult chair does not turn the whole caucus against itself overnight.
    if(b.hs>=2&&b.sp.p==chair.p){const M3=members(ch),br=bv(b,b.ver[ch]||b.p),y0=yesN(M3,b,b.ver[ch]||b.p);
     if(y0>Math.floor(M3.length*.6)){const sore=M3.filter(m=>!m.P&&m.p==chair.p&&V(m,br)>.2).slice(0,4);
      // the record belongs to the chair, not to the player: the chair's own side is the disappointed party, and nothing here
      // is a memory of the player (which is what remember() stores). It is a public obstruction on the chair's record, and
      // leadSc/organize weigh it when the caucus next chooses leaders and committee chairs.
      if(sore.length){chair.bot=(chair.bot||0)+1;for(const m of sore)chron(m,`Chair ${chair.nm} held up “${b.t}”, which most of our side supported`);
       buzz("chair",`${nm2(chair)} is holding up “${b.t}”, which ${y0} members support; colleagues on their own side are losing patience.`,[chair.id])}}}
    // A committee chair is not the only route to the floor. When the majority's own bill has the votes and the chair has
    // refused twice, the majority leader places it on the calendar directly, the way Senate Rule XIV lets the leader
    // bypass committee and the Speaker does in the House. The bill still has to win a floor majority; it just cannot be buried.
    const LD=G.ld[ch],L=LD&&who(LD.lead),MP=b.ver[ch]||b.p;
    if(b.hs>=2&&!mine&&L&&!L.P&&b.sp.p==LD.maj){const M2=members(ch),y=yesN(M2,b,MP);
     if(y>Math.floor(M2.length/2)&&vote(L,bv(b,MP))>-0.1){b.st="calendar";b.cal=0;b.lref=1;b.att=Math.max(b.att||0,.4);
      log(b,ch,"calendar",`Chair ${chair.nm} (${chair.p}) declined a hearing a second time, so ${L.nm} (${LD.maj}) placed the bill directly on the calendar without committee action; ${y} of ${M2.length} members support it.`);
      buzz("leader",`${nm2(L)} bypassed the ${C.nm} Committee to put “${b.t}” on the calendar, where ${y} members back it.`,[L.id]);return}}
    if(mine&&b.hs==1&&typeof chairNote=="function")chairNote(b,chair,C);
    if(b.hs==1||b.hs%4==0)log(b,ch,"hearing",`Chair ${chair.nm} (${chair.p}) declined to schedule a hearing${b.sp.p!=chair.p?" on an opposing party’s bill":""}; the bill is stalled in the ${C.nm} Committee.${mine?" Meet the chair or build support among committee members to change that.":""}`);return}
   if(mine&&!waive&&!b.fast&&(b.att||0)<.3&&chair.rel<25&&!pressOK(b)){b.ix=(b.ix||0)+1;if(b.ix==1&&typeof idleNote=="function")idleNote(b,chair,C);if(b.ix==1||b.ix%3==0)log(b,ch,"idle",`No momentum: you have not pressed this bill lately, so Chair ${chair.nm} has other priorities. Talk to the chair or committee members to get it scheduled.`);return}
   if(mine&&!waive&&!b.fast){b.hd=G.n.q+1;log(b,ch,"hearing",`Chair ${chair.nm} set a hearing for next quarter (${qlab(b.hd)}). You can choose the witnesses.`);
    post("hear",{key:"h"+b.id,bill:b.id,t:`Hearing on your ${b.t}`,body:`${["Chair "+chair.nm+" ("+chair.p+") will hold the hearing next quarter","The hearing is set: "+chair.nm+" ("+chair.p+") scheduled it for next quarter",chair.nm+" ("+chair.p+") has put the hearing on the committee's calendar for next quarter"][Math.floor(hn(b.id,3)*3)%3]}. You may invite up to three witnesses; the chair adds one of their own.`,why:"Testimony moves members. A witness backed by the state’s own projections can win votes; an overstated claim can backfire.",dl:1,opts:[{id:"go",l:"Choose witnesses"},{id:"staff",l:"Let staff choose"}],pri:2});return}}
  b.hn=1;holdHearing(b,b.ver[ch]||b.p,C,M,chair,waive);if(!b.fast&&!waive)return}
 if(!chairOK(chair,b,-.3)){log(b,ch,"markup",`Chair ${chair.nm} (${chair.p}) refused to hold a markup.`);return}
 const V0=b.ver[ch]||b.p,need=Math.floor(M.length/2)+1,orig=yesN(M,b,V0);let P2=V0,names=[];
 if(orig<need){const c=compromise(b,V0,M,need);P2=c.P;names=c.names}
 const y=yesN(M,b,P2);
 if(y>=need){if(P2!==V0)b.am=(b.am||0)+names.length;b.ver[ch]=P2;b.st="calendar";b.cal=0;b.att=Math.max(b.att||0,.5);/* a committee majority reporting a bill is itself momentum: the bill must not look abandoned the week after */log(b,ch,"markup",`${names.length?names.join(" ")+" ":""}Markup: ${C.nm} Committee voted ${y}–${M.length-y} to report the bill to the floor${isFedCh(ch)?"":"; second reading, and the bill is placed on the calendar"}.`)}
 else kill(b,ch,`${C.nm} Committee ${y*2==M.length?`tied ${y}–${y}, so the motion to report failed`:`voted ${y}–${M.length-y} against reporting`}; no compromise amendment (budget offset, means-test, pilot, audits, local projects) could win a majority.`)}
const me0=m=>m?"you":"a member";
// ---- discharge petitions (House Rule XV, clause 2)
// A bill the leadership will not call can still reach the floor if a majority signs a discharge petition. It is a House
// procedure: the Senate has none, so no petition is modeled there. Signatures are collected over quarters, not in one
// afternoon, and only from members who would vote Yea and are not wholly in the majority leadership's hands. A petition
// is never filed on a bill a majority would not pass — that would be theater.
function dischargeStep(){const M=members("USH");if(!M.length)return;const need=Math.floor(M.length/2)+1,ld=G.ld.USH,L=ld&&who(ld.lead);
 for(const b of G.bills){if(b.ch!="USH"||b.st!="calendar"||b.req||b.disch||!b.sp.id||(b.cal||0)<2)continue;
  const bb=bv(b,b.ver.USH||b.p),y=M.filter(m=>!m.P&&vote(m,bb)>0);if(y.length<need)continue;
  if(!b.dp){if(hs(b.id,G.n.q+71)>.4)continue;b.dp={q:G.n.q,s:[],need}}
  const willing=y.filter(m=>!b.dp.s.includes(m.id)&&!(L&&!L.P&&m.p==ld.maj&&(m.loy||.5)>.7));
  if(!willing.length)continue;const take=Math.max(1,Math.round(willing.length/3)),fresh=willing.slice(0,take),first=!b.dp.s.length;
  fresh.forEach(m=>b.dp.s.push(m.id));
  if(first)fresh.forEach(m=>chron(m,`Signed the discharge petition on “${b.t}”`));
  log(b,"USH","discharge",`Discharge petition on “${b.t}”: ${b.dp.s.length} of ${need} signatures (${fresh.length} added this quarter).`);
  if(b.dp.s.length>=need){b.disch=1;b.att=Math.max(b.att||0,.5);
   log(b,"USH","discharge",`The petition reached ${b.dp.s.length} signatures, a majority of the House, so “${b.t}” is called up over the leadership’s objection.`);
   buzz("discharge",`A discharge petition forced “${b.t}” onto the ${CHN.USH} floor with ${b.dp.s.length} signatures${L&&!L.P?`, over ${nm2(L)}’s objection`:``}.`,[b.sp.id,...(L&&!L.P?[L.id]:[])])}}}
// ---- floor
// An open promise of your vote on a bill decides it unless you choose otherwise (ballots), so the vote card must say so.
function myPledge(b){const d=(G.dl||[]).find(x=>x.st=="open"&&x.by=="me"&&x.bill==b.id&&x.mid&&(x.k=="trade"||x.k=="vote"||x.k=="pledge")),m=d&&who(d.mid);if(!m)return"";const yea=d.side==undefined||d.side==1;
 return`You promised ${nmOf(m.id)} your ${yea?"Yea":"Nay"} on it: “Follow your instincts” keeps that promise, and a different vote breaks it.`}
function schedule(ch){const cal=G.bills.filter(b=>b.st=="calendar"&&b.ch==ch);if(!cal.length)return;const ld=G.ld[ch],L=who(ld.lead),M=members(ch),maj=M.filter(m=>m.p==ld.maj),out=[];
 for(const b of cal){const bb=bv(b,b.ver[ch]||b.p);let yes=0,majorityYes=0;
  // Vote strength is deterministic and does not change between these counts.
  // Count the entire chamber and its majority caucus in the same traversal.
  for(const m of M){if(!m.P&&vote(m,bb)>0){yes++;if(m.p==ld.maj)majorityYes++}}
  const all=yes/Math.max(1,M.length),ym=majorityYes/Math.max(1,maj.length),lv=L.P?vote(G.me,bb):vote(L,bb);
  // Model a majority-backed calendar call-up outside the U.S. House; its separate petition still requires signatures.
  const disch=G.act["d"+b.id]&&all>=.5||!!b.disch||(ch!="USH"&&b.cal>=6&&all>=.6),a=L.P?G.act["f"+b.id]:undefined;
  // A broadly supported bill is not "abandoned" because its sponsor took a quarter off: the leader's urgency test applies only
  // while the count is genuinely uncertain. (A bill reported 32-1 by committee then waited out on the calendar under the older rule.)
  // Momentum fades each quarter, but the fact that the sponsor has pressed the bill does not: a bill that was worked once must not
  // be treated as abandoned because the member spent the next quarter on something else.
  const mine=b.sp.id==0&&!b.req,idle=mine&&!pressOK(b)&&(b.att||0)<.3&&L.rel<25&&b.sp.id!=ld.lead;b.idle=idle?1:0;const ok=a!==undefined?a==1:(b.lref||(lv>-.1&&(ym>=.5||b.req)))&&!idle;b.sc={ym:+ym.toFixed(2),all:+all.toFixed(2),lv:+lv.toFixed(2)};
  if(disch&&!ok)b.disch=1;if(ok||disch)out.push([disch&&!ok?9:(ym+lv+(b.req?.4:0)+(b.sp.id==ld.lead?.3:0)),b])}
 out.sort((a,b)=>b[0]-a[0]||a[1].id-b[1].id).slice(0,SLOTS[ch]).forEach(x=>{const b=x[1];
  const w0=b.sp.id!=0&&pch()==ch&&!b.fv&&!b.disch?whipN(b,ch):null,contested=w0&&w0.y>=w0.tot*.38&&w0.y<=w0.tot*.62&&G.inbox.filter(i=>i.k=="vote"&&i.st=="open").length<2;
  if(contested){b.fv=G.n.q+1;log(b,ch,"calendar",`A close floor vote is set for next quarter (${w0.y} Yea, ${w0.n} Nay, ${w0.u} undecided).`);post("vote",{key:"v"+b.id,bill:b.id,ch,t:`Close vote next quarter: ${b.t}`,body:`${nmOf(b.sp.id)} (${b.sp.p}) sponsors it: ${b.p.map(p=>D(p,h0())).join("; ")}. The count is ${w0.y} Yea, ${w0.n} Nay, ${w0.u} undecided; your own instinct is ${V(G.me,bv(b,b.ver[ch]||b.p))>0?"to vote Yea":"to vote Nay"}. ${myPledge(b)?myPledge(b)+" ":""}${isFedCh(ch)?"Only Yeas and Nays count toward the majority; a Present vote helps neither side.":"A majority of all members elected is required, so an abstention or absence works like a Nay."}`,why:"Your vote may decide it. The sponsor remembers how you vote, and interest groups keep score.",dl:1,opts:[{id:"y",l:"Vote Yea"},{id:"n",l:"Vote Nay"},{id:"p",l:"Vote Present"},{id:"auto",l:"Follow your instincts"}],pri:3});return}
  if(b.sp.id==0&&!b.req&&!b.fv&&!b.disch){b.fv=G.n.q+1;const w=whipN(b,ch);log(b,ch,"calendar",`The leader set a floor vote for next quarter. Current count: ${w.y} Yea, ${w.n} Nay (${w.u} undecided; ${w.need} needed).`);
   post("floor",{key:"fl"+b.id,bill:b.id,t:`Floor vote next quarter: ${b.t}`,body:`${["The leader has put your bill on the calendar","The chamber votes next quarter","The calendar is set for a floor vote"][Math.floor(hn(b.id,5)*3)%3]}: ${w.y} Yea, ${w.n} Nay, ${w.u} undecided; ${w.need} needed. Use the quarter to win the undecided or fix objections; a leader pulls a vote from the schedule if nobody is pressing for the bill.`,why:"This is your last chance to change the outcome: the vote happens when you advance time.",dl:1,opts:[{id:"go",l:"Whip the vote"},{id:"ok",l:"Let it ride"}],pri:3});return}
  b.sched=1})}
function chamberVote(b,ch,P,kind,need){const M=members(ch),bb=bv(b,P),yes=ballots(M,bb,b),L=b._bl,y=L.y.length,n=L.n.length,p=L.p.length,nv=L.nv.length,t=tally(M,yes);
 const rc={q:dt(),ch,kind,y,n,p,nv,t:ts(t)};b.rc.push(rc);b.rcl={ch,kind,y:[...L.y],n:[...L.n],p:[...L.p],nv:[...L.nv]};if(b.rc.length>12)b.rc.shift();return{yes,y,n,p,nv,t,M,rc}}
// House floor paths (CRS 98-314, House Practice): broadly supported bills move under suspension of the rules (40 minutes, no amendments, two thirds of those voting); the rest need a special rule from the Rules Committee and then a majority
const suspOK=r=>quorum(r)&&r.y+r.n>0&&r.y*3>=(r.y+r.n)*2,fpath=b=>b.ch=="USH"&&!b.disch?(b.sc&&b.sc.all>=.7&&!b.susp?"susp":"rule"):null;
function floor(b){const ch=b.ch,V=b.ver[ch]||b.p,ld=G.ld[ch],path=fpath(b);b.sched=0;const r=chamberVote(b,ch,V,path=="susp"?"suspension":"passage"),tie=path=="susp"?false:vpTie(ch,r,b)&&vpYea(b,bv(b,V)),pass=path=="susp"?suspOK(r):carried(ch,r)||tie;
 if(path=="susp"&&!pass){b.susp=1;relUpdate(r.M,b,r.yes);log(b,ch,"calendar",`Failed under suspension of the rules: Yeas ${r.y}, Nays ${r.n}${rcNote(r)} (${ts(r.t)}); two thirds of those voting were needed. The bill returns to the calendar and may come up again under a special rule from the Rules Committee, which needs only a majority.`);b.st="calendar";return}
 if(ch=="USS"&&r.y<60&&!b.clo){const nays=r.M.filter(m=>m.v===0),np=nays.filter(m=>m.p=="D").length*2>=nays.length?"D":"R";
  {
   if(r.y>=60){b.clo=1;log(b,ch,"cloture",`Cloture invoked, Yeas ${r.y}, Nays ${r.n}${rcNote(r)} (60 Yeas needed).`)}
   else{b.cf++;log(b,ch,"cloture",`Cloture failed, Yeas ${r.y}, Nays ${r.n}${rcNote(r)}: 60 Yeas were needed and ${r.n} senators (${np}) sustained a filibuster (${ts(r.t)}).`);
    const fisc=V.filter(p=>FISC.includes(p.t));
    if(pass&&fisc.length&&b.p.some(p=>FISC.includes(p.t))/* a budget vehicle as filed: a grant added later to win cloture does not make a defense or regulatory bill reconcilable */&&b.sp.p==ld.maj&&G.n.q-G.recon>=4&&!(ld.lead==0&&G.act["r"+b.id]===0)){const R=chamberVote(b,ch,fisc,"reconciliation");
     const rtie=vpTie(ch,R,b)&&vpYea(b,bv(b,fisc));if(carried(ch,R)||rtie){G.recon=G.n.q;const st=V.filter(p=>!FISC.includes(p.t)).map(p=>p.t);relUpdate(R.M,b,R.yes);
      log(b,ch,"reconciliation",`Budget reconciliation avoids the filibuster (simple majority). The Byrd rule ${st.length?"struck non-budget provisions ("+st.join(", ")+")":"left every provision intact"}; passed, Yeas ${R.y}, Nays ${R.n}.${rtie&&!carried(ch,R)?" The Vice President voted Yea to break the tie.":""}`);return afterPass(b,ch,fisc)}}
    // Rule XXII in practice: a leader who is short of 60 can still find the last votes by accepting an amendment the
    // holdouts want (a time agreement in the real Senate does the same work). compromise() returns the smallest amendment
    // that reaches 60; the bill then waits for another vote, so nothing passes on fewer than 60 Yeas.
    if(!b.cdeal&&r.y>=46){const d=compromise(b,V,r.M,60);
     if(d.names.length&&yesN(r.M,b,d.P)>=60){const clean=d.names.map(s=>s.replace(/[.;]+$/,"")),nm0=clean[0];
      if(b.sp.id==0&&!b.req){for(const it of G.inbox)if(it.k==="floor"&&it.sub==="clot"&&it.bill===b.id&&it.st==="open"){it.st="expired";it.end=G.n.q;it.res="A newer cloture proposal replaced this offer."}b.cdoffer={P:d.P,names:clean,attempt:b.cf,base:JSON.stringify(V)};post("floor",{key:"clot"+b.id+":"+b.cf,sub:"clot",bill:b.id,attempt:b.cf,pri:2,dl:3,why:`Cloture failed, Yeas ${r.y}, Nays ${r.n}.`,t:"An amendment could win cloture on your bill",body:`${nm0}. The majority leader can hold the Senate long enough to vote again if the bill is amended to this text. Accepting changes what you filed; holding leaves the filibuster standing and the bill short of 60 Yeas.`,opts:[{id:"take",l:"Accept the amendment"},{id:"hold",l:"Hold the text"}]})}
      else{b.cdeal=1;b.ver[ch]=d.P.map(p=>({...p}));log(b,ch,"cloture",`The majority leader accepted an amendment to win cloture: ${clean.join("; ")}.`);pub("floor",.3,`Senate leaders amended ${b.t} to break a filibuster`)}}}
    if(b.cf>=3)kill(b,ch,`Abandoned after ${b.cf} failed cloture votes; the minority could block with 41 votes.`);return}}}
 relUpdate(r.M,b,r.yes);
 if(!pass){kill(b,ch,`Failed on the ${CHN[ch]} floor: Yeas ${r.y}, Nays ${r.n}${rcNote(r)} (${ts(r.t)}).${vpTie(ch,r,b)?` ${vpName()} voted Nay on the tie.`:quorum(r)||!isFedCh(ch)?"":" No quorum was present."}${b.sp.id==0?" Your colleagues rejected your bill.":""}`);return}
 log(b,ch,"passage",`Passed the ${CHN[ch]}${isFedCh(ch)?"":" on third reading"}${path=="susp"?" under suspension of the rules (40 minutes of debate, no amendments, two thirds needed)":path=="rule"?" under a special rule from the Rules Committee":""}: Yeas ${r.y}, Nays ${r.n}${rcNote(r)} (${ts(r.t)}).${tie&&!carried(ch,r)?" The Vice President voted Yea to break the tie.":""}${b.disch?(ch=="USH"?" Brought up by discharge petition.":" Brought up over the leadership’s objection."):""}`);afterPass(b,ch,V)}
function afterPass(b,ch,V){b.pass[ch]=1;b.ver[ch]=V;const o=oth(ch);
 if(ch==b.org&&o&&members(o).length){delete G.act["v"+b.id];b.ch=o;b.st="committee";b.age=0;b.hn=0;b.hd=0;b.fv=0;b.ix=0;b.clo=0;b.cf=0;b.ver[o]=V.map(p=>({...p}));b.cmt={};b.tst={};log(b,o,"transfer",`Sent to the ${CHN[o]}.`);if(typeof vetoNote=="function")vetoNote(b,o);
  // a companion bill with identical provisions already waiting in that chamber is set aside: the chamber takes up the bill the other chamber passed
  {const mine=b.sp.id==0&&!b.req,done=G.bills.find(x=>x!==b&&x.st=="exec"&&(provNear(x.p,V)||provNear((x.ver&&x.ver[x.ch])||x.p,V)));
   if(done&&!mine){kill(b,o,`Set aside: an identical bill has already passed both chambers (${done.t}).`);return}
   // a twin is the same measure as it arrived, as it was filed, or as the bill that arrived was filed: a floor amendment in the first
   // chamber does not let an identical second-chamber bill survive alongside it (BL-004).
   for(const x of G.bills.filter(x=>x!==b&&x.ch==o&&["committee","calendar","conference"].includes(x.st)&&!(x.sp.id==0&&!x.req)&&(provNear(x.ver[o]||x.p,V)||provNear(x.p,V)||provNear(x.p,b.p)))){kill(x,o,`Set aside: the ${CHN[ch]} passed an identical bill (${b.t}) and the ${CHN[o]} took that one up instead.`);log(b,o,"companion",`${x.sp.id?nmOf(x.sp.id)+"’s":"A"} identical companion bill was set aside in favor of this one.`)}}carryPick(b,o);return}
 carryPick(b,o);
 if(o&&ch!=b.org&&JSON.stringify(b.ver[b.org])!=JSON.stringify(V)){b.st="conference";log(b,ch,"transfer",`The ${CHN[ch]} passed a different version; a conference committee is needed.`);return}
 b.st="exec";b.fin=V}
function conference(b){const a=b.ver[b.org],o=oth(b.org),B=b.ver[o],Cs=[b.org,o].map(c=>{const C=cmte(c,b.cm),ms=members(c);return[who(C.chair),who(C.rank),...ms.filter(m=>C.mem.includes(m.id)).sort((x,y)=>Math.abs(x.ideo)-Math.abs(y.ideo)).slice(0,2)].filter(Boolean)}),conf=[...new Set(Cs.flat())];
 const key=p=>[p.t,p.k||"",p.area||"",p.cat||"",p.above||"",p.below||""].join("|"),mb=new Map(),used=new Set(),pairs=new Map(),P=[],lone=[],drop=[];
 // Repeated provisions in one category are separate measures. Reserve unchanged
 // occurrences first, then match the remaining occurrences in chamber order.
 const sig=p=>JSON.stringify(Object.keys(p).sort().map(k=>[k,p[k]]));
 B.forEach((p,j)=>{const k=key(p);if(!mb.has(k))mb.set(k,[]);mb.get(k).push(j)});
 const pair=(i,j)=>{pairs.set(i,j);used.add(j)},bs=B.map(sig);
 a.forEach((p,i)=>{const s=sig(p),j=(mb.get(key(p))||[]).find(j=>!used.has(j)&&bs[j]===s);if(j!==undefined)pair(i,j)});
 a.forEach((p,i)=>{if(pairs.has(i))return;const j=(mb.get(key(p))||[]).find(j=>!used.has(j));if(j!==undefined)pair(i,j)});
 a.forEach((p,i)=>{if(pairs.has(i)){const q=B[pairs.get(i)],m={...p};for(const f of NUMF)if(typeof p[f]=="number"&&typeof q[f]=="number")m[f]=+((p[f]+q[f])/2).toFixed(2);if(p.units)m.units=Math.max(1,Math.round((p.units+q.units)/2));P.push(m)}else{P.push(p);lone.push(p)}});
 B.forEach((q,j)=>{if(!used.has(j)){P.push(q);lone.push(q)}});
 const yes=conf.filter(m=>m.P?vote(G.me,bv(b,P))>0:vote(m,bv(b,P))>0).length;
 let final=P;if(lone.length&&yes*2<=conf.length){final=P.filter(p=>!lone.includes(p));drop.push(...lone.map(p=>p.t))}
 log(b,b.ch,"conference",`Conference committee (${conf.length} conferees) agreed on a compromise averaging both versions${drop.length?`; dropped provisions in only one version (${drop.join(", ")})`:""}.`);
 if(!final.length)return kill(b,b.ch,"Conference produced an empty bill.");
 for(const c of [b.org,o]){const r=chamberVote(b,c,final,"conference report");settle(r.M,b,r.yes);/* a promise made after the first floor vote is tested by the conference report, the last vote the member casts on the bill */if(!carried(c,r)){return kill(b,c,`The conference report failed in the ${CHN[c]}: Yeas ${r.y}, Nays ${r.n}${rcNote(r)}.`)}
  if(c=="USS"&&r.y<60&&r.n>=41-r.nv&&b.sp.p!=G.ld[c].maj){return kill(b,c,`The conference report was filibustered in the Senate: cloture failed, Yeas ${r.y}, Nays ${r.n}.`)}
  log(b,c,"conference vote",`Conference report adopted by the ${CHN[c]}: Yeas ${r.y}, Nays ${r.n}${rcNote(r)} (${ts(r.t)}).`)}
 b.fin=final;b.ver[b.ch]=final;b.st="exec"}
// ---- executive
const exOf=b=>b.lvl=="F"?G.prs:G.gov,xgap=(x,bb)=>Math.abs(x.ideo-(bb.iz==null?bb.i:bb.iz)),vetoes=(x,b,bb)=>xgap(x,bb)>1.4||(x.p!=b.sp.p&&xgap(x,bb)>1.0),
 // An executive does not pick a fight that the last roll call in every chamber already shows would be lost: the passage vote cleared the override threshold by more than
 // the band within which members could still change their minds (the same band the signature desk's override forecast calls "close").
 // Votes to spare over the override threshold plus the band, in one chamber on its last passage roll call (negative: short of it, null: no roll call yet).
 ovMar=(b,c)=>{const r=[...(b.rc||[])].filter(z=>z.ch==c&&z.kind!="override").pop();if(!r)return null;const [a,d,bs]=ovRule(c),len=r.y+r.n+(r.p||0)+(r.nv||0),band=Math.max(3,Math.round(len*.03));
  return bs=="p"?r.y-((r.y+r.n)*a/d+band):r.y-((a==1?Math.floor(len/2)+1:Math.ceil(len*a/d))+band)},
 ovSafe=b=>{const f=b.lvl=="F",cs=chs(f).filter(c=>members(c).length);if(!cs.length)return false;return cs.every(c=>{const m=ovMar(b,c);return m!==null&&m>=0})};
// The executive desk: what signing or vetoing does to the people who carried a bill. A promise to sign someone's bill (a "sign" deal) is kept or broken here, and the
// sponsor remembers the decision. Only the player's own decisions are recorded; the sponsor of an executive request is the leadership carrying it, not a grievance.
// What a governor's or President's decision does beyond the bill itself: the members who voted on its last roll call remember whether the executive
// signed or vetoed what they voted for or against, and the groups the bill is about move the way they would for a legislator's own vote (grpVote).
// Weights are below the sponsor's. Nothing here touches approval directly: it reaches later votes through V() and elections through group standing.
function deskEcho(b,sign){const L=b.rcl;if(!L||b.req)return;let ny=0,nn=0;
 const say=(ids,w,t)=>{let n=0;for(const id of ids||[]){if(id==0||id==(b.sp&&b.sp.id))continue;const m=who(id);if(!m||m.P)continue;remember(m,"vote",w,t,b.id);n++}return n};
 ny=say(L.y,sign?.5:-1.5,sign?`you signed ${b.t}, which they voted for`:`you vetoed ${b.t}, which they voted for`);
 nn=say(L.n,sign?-.5:.8,sign?`you signed ${b.t}, which they voted against`:`you vetoed ${b.t}, which they voted against`);
 const x=bx(bv(b,b.fin)),gl=[];for(const g in x.gs){const st=x.gs[g];if(Math.abs(st)>=.5&&G.grp[g]){const d=(sign==(st>0)?2:-2)*Math.abs(st);G.grp[g].rel=cl(G.grp[g].rel+d,-100,100);gl.push(`${GNAME(g)} ${d>0?"gained":"lost"} standing with you`)}}
 digest(`${sign?"You signed":"You vetoed"} ${b.t}: ${ny} members who voted for it and ${nn} who voted against it will remember that${gl.length?`; ${gl.slice(0,2).join("; ")}`:""}.`)}
function deskTell(b,sign){const sp=b.sp&&b.sp.id?who(b.sp.id):null;
 for(const d of G.dl.filter(x=>x.st=="open"&&x.k=="sign"&&x.bill==b.id&&x.by=="me"))closeDeal(d,sign,sign?"":"vetoed");
 if(sign&&b.vt){pub("press",-.3,`You signed ${b.t} after threatening a veto`);if(sp&&!sp.P)remember(sp,"note",1,"you backed down from your veto threat",b.id)}
 if(sp&&!sp.P&&!b.req){if(sign)remember(sp,"help",2.5,`you signed their ${b.t}`,b.id);else remember(sp,"slight",-5,`you vetoed their ${b.t}`,b.id)};deskEcho(b,sign)}
// The desk decision as a memorable moment: a veto (the player's own, or one of the player's bill) and the player's signature on someone else's bill.
function deskMoment(b,kind,f,x,ovr,rs,cs){const ex=f?"President":"Governor",who=b.sp.id==0?"you":nmOf(b.sp.id),vt=((b.rcl&&b.rcl.y)||[]).length;const rc=(b.rc||[]).filter(r=>r.kind!="override").slice(-2).map(r=>`${CHN[r.ch]} ${r.y}–${r.n}`).join("; ");
 if(kind=="veto"){const mine=G.off==(f?2:1);
  moment("veto"+b.id,mine?"You vetoed it":"Your bill was vetoed",b.t,[[mine?"Your decision:":"Who vetoed it:",mine?`you returned ${b.t} to the ${CHN[b.ch]} unsigned.`:`${ex} ${x.nm} (${x.p}) returned ${b.t} unsigned.`],rc?["The vote it passed by:",rc+"."]:null,[mine?"Whose bill:":"Sponsor:",who=="you"?"yours.":who+" carried it."],ovr?["The override:",`${rs.map((r,i)=>CHN[cs[i]]+" "+r.y+"–"+r.n).join("; ")}. The veto was overridden and the bill became law anyway.`]:["The override:",`${rs.map((r,i)=>CHN[cs[i]]+" "+r.y+"–"+r.n).join("; ")}; ${ovLab(cs[0])} needed in each chamber. The veto stands and the bill is dead.`],mine?["What next:","Members who voted for it, and the groups it was for, will remember. The sponsor will not forget it either."]:["What next:","You may refile a changed bill, or take the argument to voters."]])}
 else{const o=provSig(b.fin);moment("law"+b.id,"You signed it into law",b.t,[["Your decision:",`you signed ${b.t} as ${ex}.`],["What it does:",b.fin.map(p=>D(p,h0(),f)).slice(0,4).join("; ")+"."],b.ilv?["Your line-item veto:",b.ilvo?`you struck ${b.ilvt}, and the legislature voted to restore it, so it stands.`:`you struck ${b.ilvt}. The legislature could not muster ${ovLab(chs(false)[0])} in each chamber to restore it.`]:null,rc?["The vote it passed by:",rc+"."]:null,["Sponsor:",who=="you"?"yours.":who+" carried it."],["What next:","Provisions take effect as scheduled; watch the Laws and Economy tabs, and a court challenge is possible."]])}}
// Line-item veto: 44 states let the governor strike items from a spending bill; Indiana, Nevada, New Hampshire, North Carolina, Rhode Island and Vermont do not, and the President
// has none (Clinton v. City of New York, 1998). Sources: Ballotpedia, "Line item veto authority"; NPR on the 1998 ruling (read 2026-12-25). Simplification: only appropriations
// (APPR provisions: sp, program, grant, housing) can be struck, and a struck item is not put to an override vote.
const NOILV=new Set(["IN","NV","NH","NC","RI","VT"]),hasILV=st=>!NOILV.has(st);
function itemVeto(b,x,P,signing){if(b.lvl=="F"||!hasILV(G.home)||P.length<2)return null;
 const struck=P.filter(p=>APPR.includes(p.t)&&vetoes(x,b,bv(b,[p]))),R=P.filter(p=>!struck.includes(p));
 return struck.length&&R.length&&(signing||!vetoes(x,b,bv(b,R)))?{struck,R}:null}
// Strike the items, sign the rest, then let the legislature vote on putting the struck items back (the same override rule as a whole-bill veto: ovRule of each chamber).
function ilvApply(b,x,struck,R,P,mine){const cs=chs(false).filter(c=>members(c).length),rs=cs.map(c=>chamberVote(b,c,struck,"override")),ovr=rs.every((r,i)=>overrides(cs[i],r));
 b.ilv=struck.length;const who1=mine?"You":"Governor "+x.nm,list=struck.map(p=>D(p,h0())).join("; ");b.ilvt=(struck.length==1?"the item to ":"these items: ")+list;
 if(ovr){b.fin=P;b.ilvo=1;log(b,b.ch,"override",`${who1} struck ${b.ilvt}; the legislature overrode the line-item veto (${rs.map((r,i)=>CHN[cs[i]]+", Yeas "+r.y+", Nays "+r.n).join("; ")}; ${ovLab(cs[0])} needed in each chamber), so the items stand.`);news(`Legislature restores items vetoed by ${mine?G.me.nm:x.nm}`,`${struck.length} line-item veto${struck.length==1?"":"es"} overridden in ${b.t}.`)}
 else{b.fin=R;log(b,b.ch,"veto",`${who1} signed the bill after a line-item veto: struck ${b.ilvt}. The override failed (${rs.map((r,i)=>CHN[cs[i]]+", Yeas "+r.y+", Nays "+r.n).join("; ")}; ${ovLab(cs[0])} needed in each chamber).`);news(`${mine?G.me.nm:x.nm} line-item vetoes ${b.t}`,`${struck.length} item${struck.length==1?"":"s"} struck from the bill.`)}
 return !ovr}
// the spending items in a bill awaiting the player governor's signature that a line-item veto could strike (indices into the bill's provisions)
const ilvItems=b=>b.lvl=="F"||!hasILV(G.home)||(b.fin||[]).length<2?[]:b.fin.map((p,i)=>APPR.includes(p.t)?i:-1).filter(i=>i>=0);
function execStep(b){const f=b.lvl=="F",x=exOf(b),P=b.fin,bb=bv(b,P),mine=G.off==(f?2:1),a=G.act["x"+b.id];let sign;
 if(mine){if(a===undefined&&!b.wait){b.wait=1;log(b,b.ch,"exec",`Awaiting your decision as ${f?"President":"Governor"}.`);return}sign=a!==undefined?a==1:vote(G.me,bb)>0;deskTell(b,sign)}
 else{const prom=G.dl.find(d=>d.st=="open"&&d.k=="sign"&&d.bill==b.id&&d.by=="them");sign=prom?true:!(vetoes(x,b,bb)&&!ovSafe(b));if(prom)closeDeal(prom,true,"signed as the executive promised");
  const iv=itemVeto(b,x,P,sign);if(iv){sign=true;ilvApply(b,x,iv.struck,iv.R,P,false)}}
 if(sign&&mine&&!f){const pick=(G.act["i"+b.id]||[]).filter(i=>ilvItems(b).includes(i)),struck=pick.map(i=>P[i]);if(struck.length&&struck.length<P.length)ilvApply(b,x,struck,P.filter((p,i)=>!pick.includes(i)),P,true)}
 if(sign){const own=b.sp.id==0&&!b.req||b.req;lawOf(b,false);if(mine&&!own)deskMoment(b,"sign",f,x);return}
 log(b,b.ch,"veto",`${f?"President":"Governor"} ${mine?"you":x.nm} (${mine?G.me.p:x.p}) vetoed the bill (ideology gap ${f2(xgap(x,bb))}).`);
 const cs=chs(f).filter(c=>members(c).length),rs=cs.map(c=>chamberVote(b,c,P,"override"));
 const ovr=rs.every((r,i)=>overrides(cs[i],r));
 if(ovr){log(b,b.ch,"override",`Veto overridden: ${rs.map((r,i)=>CHN[cs[i]]+", Yeas "+r.y+", Nays "+r.n).join("; ")} (${ovLab(cs[0])} needed in each chamber).`);lawOf(b,true)}
 else{kill(b,b.ch,`Veto sustained: override failed (${rs.map((r,i)=>CHN[cs[i]]+", Yeas "+r.y+", Nays "+r.n).join("; ")}; ${ovLab(cs[0])} needed in each chamber).`);news(`${b.t} vetoed`,b.why)}
 if(mine||(b.sp.id==0&&!b.req))deskMoment(b,"veto",f,x,ovr,rs,cs)}
function lawOf(b,ov){if(b.cos)wrLaw(b);const f=b.lvl=="F",P=b.fin,bill={...b,p:P};if(b.sp.id==0&&!b.req||b.req){/* the player's own bill, or the legislative request of the player as Governor or President (sponsored by a legislative ally): both are the player's accomplishment */const x=bx(bv(b,P)),h=h0(),xr=!!b.req,spn=xr?nmOf(b.sp.id):"";G.trk=(G.trk||0)+1.5;(G.me.acc=G.me.acc||[]).push({q:G.n.q,t:b.t,iss:[...x.iss],ch:b.ch,...(xr?{ex:1,by:spn}:{})});pub("law",3,xr?`Your administration’s ${b.t} became law`:`Your ${b.t} became law`);if((G.plat||[]).some(k=>x.iss.has(k)))pub("platform",1.2,`Your ${b.t} delivered on a platform promise`);if(x.tup>0)pub("tax",-Math.min(5,.9*x.tup),`Your ${b.t} raised taxes`);G.snap.push({q:G.n.q,t:b.t,iss:[...x.iss],u:h.u,pov:h.pov,h:h.h,nu:G.n.u,id:b.id,gs:grpLaw(x,xr),ie:f?null:indNow(),fi:f?null:fiNow(),hq:f?null:hhNow(),vy:((b.rcl&&b.rcl.y)||[]).filter(id=>id).slice(0,120),pt:f?null:trSlope(),o0:f?null:othersAvg(),bv:f?null:lgVals()});const first=!G.ms.some(x=>x.k=="law1");milestone("law1",xr?`Your first legislative request became law: ${b.t}`:`Your first bill became law: ${b.t}`);{const rcs=(b.rc||[]).filter(r=>r.kind!="override").slice(-3),allies=((b.rcl&&b.rcl.y)||[]).map(id=>who(id)).filter(m=>m&&!m.P&&m.rel>=5).slice(0,3).map(m=>m.nm),plat=[...x.iss].filter(k=>(G.plat||[]).includes(k)).map(k=>CATS[k]||k);
 moment("law"+b.id,first?"Your first law":"Signed into law",b.t,[...(xr?[["Whose agenda:",`You asked for it as ${f?"President":"Governor"}; ${spn} carried it through the ${CHN[b.ch]} as sponsor. It counts as your accomplishment and as theirs.`]]:[]),["What it does:",P.map(p=>D(p,h0(),f)).slice(0,4).join("; ")+"."],(()=>{const o=provSig(b.p),n=provSig(P);return o==n?null:["Changed from your draft:",`the final text differs from what you introduced (${P.map(p=>D(p,h0(),f)).slice(0,3).join("; ")}). Check the Laws tab before assuming it does what you intended.`]})(),rcs.length?["The vote:",rcs.map(r=>`${CHN[r.ch]} ${r.y}–${r.n}`).join("; ")+(ov?" (veto overridden)":"")+"."]:null,["The road:",`${Math.max(1,G.n.q-(b.qn||G.n.q))} quarter${G.n.q-(b.qn||G.n.q)==1?"":"s"} from filing to signature${b.am?`, with ${b.am} amendment${b.am==1?"":"s"} along the way`:""}.`],allies.length?["Who carried it with you:",allies.join(", ")+" will remember."]:null,plat.length?["A promise kept:",`you pledged action on ${plat.join(" and ")}. Voters will notice.`]:null,["What next:","Watch the Economy and Laws tabs: effects phase in as provisions take effect, and a court challenge is possible."]])}((b.rcl&&b.rcl.y)||[]).forEach(id=>{const m=who(id);if(m&&!m.P)remember(m,"help",3,`stood with you to pass ${b.t}`,b.id)})}
 if(ov&&b.sp.id==0)milestone("ovr",`Congress or the legislature overrode a veto on ${b.t}`);b.st="law";b.why=`Became law${ov?" over a veto":""}${b.why?"":""}.`;
 log(b,b.ch,"law",`Signed into law by the ${f?"President":"Governor"}${ov?" (veto overridden)":""}.`);
 G.laws.unshift({q:dt(),t:(f?"[Federal] ":"")+b.t,fed:f?1:0});alLaw(b,f,P);
 const refs=[];if(f){const slim={...bill,p:P.map(({note,...p})=>p)},fid=G.lid;for(const id in G.S){const s=G.S[id];s.laws=s.laws||[];refs.push([id,enact(s,id==G.home?bill:slim,"[Federal] "+b.t,G.n.q,fid).id])}}else{const h=h0();h.laws=h.laws||[];refs.push([G.home,enact(h,bill,b.t,G.n.q).id])}
 const audit=(G.snap||[]).find(x=>x.id===b.id);if(audit){audit.lawRef=refs.find(([st])=>st===G.home)?.[1]??null;audit.scope=f?"F":"S";audit.state=G.home;}
 // A state law the player did not sponsor still changes the state the player represents, so it gets the same measured
 // record as the player's own (office.js npcLawReview). A federal law cannot be measured against other states; alLaw
 // records it in the world history instead.
 else if(!f){const xn=bx(bv(b,P)),hn2=h0(),vote=((b.rcl&&b.rcl.y)||[]).includes(0)?1:((b.rcl&&b.rcl.n)||[]).includes(0)?-1:0,
  lref=refs.find(([st])=>st===G.home);
  (G.nlaws=G.nlaws||[]).push({q:G.n.q,t:b.t,id:b.id,iss:[...xn.iss],sp:{id:b.sp.id,p:b.sp.p,nm:nmOf(b.sp.id)},ch:b.ch,gs:xn.gs,mine:vote,
   state:G.home,scope:"S",lawRef:lref?lref[1]:null,u:hn2.u,pov:hn2.pov,h:hn2.h,nu:G.n.u,ie:indNow(),fi:fiNow(),hq:hhNow(),pt:trSlope(),o0:othersAvg(),bv:lgVals()});
  if(G.nlaws.length>24){const i=G.nlaws.findIndex(z=>z.done);G.nlaws.splice(i>=0?i:0,1)}}
 if(typeof ctLaw=="function")ctLaw(b,refs,P,f?"F":"S");
   digest(`${f?"Federal":"State"} law enacted: ${b.t}`);
  // The law is the same event; the headline is not. Three established phrasings, chosen deterministically.
  const lh=f?[`Federal law: ${b.t}`,`Congress sends “${b.t}” to the president`,`“${b.t}” clears Congress`][b.id%3]:[`State law: ${b.t}`,`${sn(G.home)} enacts “${b.t}”`,`“${b.t}” becomes law in ${sn(G.home)}`][b.id%3];
  news(lh,`Sponsor ${nmOf(b.sp.id)} (${b.sp.p}). ${capFirst(P.map(p=>D(p,h0(),f)).join("; "))}. ${b.hist.filter(e=>/passage|cloture|conference|reconciliation/.test(e.ev)).map(e=>e.t).join(" ")}`)}
// Preserve law records needed by an unresolved court proceeding, including queued challenges.
function pruneOtherStateLaws(){
 const refs=new Map(),keep=x=>{for(const [sid,lid] of x.refs||[]){if(!refs.has(sid))refs.set(sid,new Set());refs.get(sid).add(lid)}};
 if(G.ct){for(const c of G.ct.cs||[])if(c.st!="closed")keep(c);for(const x of G.ct.pend||[]){keep(x);if(x.src=="order"){const o=(G.ex&&G.ex.ord||[]).find(o=>o.id==x.ord);if(o)keep(o)}}}
 for(const id in G.S)if(id!=G.home){const s=G.S[id],r=refs.get(id);if(s.laws&&s.laws.length)s.laws=s.laws.filter(L=>L.st=="active"||(r&&r.has(L.id)))}
}
// ---- legislative sessions (docs/research/legislative-procedure.md, "Session clock"): a bill that has not become law when its session ends is dead and must be refiled.
// U.S. bills die at the end of the two-year Congress (January of odd years). In states, the Book of the States (Council of State Governments, 2023, table 3.14) lists
// whether bills carry over between years: those that carry live to the end of the two-year session; the others lose every pending bill at the end of each annual session.
// New Jersey and Virginia carry from even to odd years (NCSL, via MultiState 2027 session chart). Montana, Nevada, North Dakota and Texas meet in odd years only.
// Delaware and Pennsylvania are carry states here although the 2023 table marks them otherwise (two-year General Assemblies; FiscalNote 2025 list): to verify.
const CARRY=new Set("AK CA DE GA HI IL IA KS ME MA MI MN NE NH NJ NY NC OH OK PA SC TN VT VA WA WI".split(" "));
function sessCfg(b){if(b.lvl=="F")return[8,0];const s=G.home;if(CARRY.has(s))return s=="NJ"||s=="VA"?[8,4]:[8,0];return["MT","NV","ND","TX"].includes(s)?[8,0]:[4,0]}
// quarters until this bill's session ends (1 = this is the last quarter it can pass in); older saves without a filing quarter keep the nine-quarter rule
function sessLeft(b){if(b.qn==null)return Math.max(1,9-(b.age||0));const[len,off]=sessCfg(b);return(Math.floor((G.n.q-off)/len)+1)*len+off-G.n.q}
// A real floor schedule takes weeks, a game quarter takes a season, and bills move one stage per quarter. So the end-of-session rush is modelled directly: a bill that
// advanced a stage in the last quarter is carried across the boundary (leaders finish what is moving); one that has sat for two quarters dies with the session.
// Only bills that never reached a hearing are cut by the session clock: a strict clock on every stage cut laws from about 16% to 2% of bills in 12 scripted careers.
function sessEnded(b){if(b.qn==null)return false;const[len,off]=sessCfg(b);if(Math.floor((b.qn-off)/len)>=Math.floor((G.n.q-off)/len))return false;return G.n.q-(b.lm==null?b.qn:b.lm)>=2}
function sessMark(b){const k=b.ch+"|"+b.st+"|"+Object.keys(b.pass||{}).length+"|"+(b.sched?1:0);if(b.ps==null){b.ps=k;return}if(b.ps!==k){b.ps=k;b.lm=G.n.q}}
const sessName=b=>b.lvl=="F"?"Congress":"legislative session";
// quarters until the bill dies if nothing changes: the session end for a bill that never got a hearing, the nine-quarter ceiling otherwise
const dieIn=b=>b.hn?Math.max(1,9-(b.age||0)):Math.min(sessLeft(b),Math.max(1,9-(b.age||0)));
function procTick(){G.slots={};
 // the floor managers work their chambers before the leaders count: a commitment won here is in the tally the leader reads
 for(const b of G.bills)if(b.st=="calendar"&&b.carry)carryWhip(b,b.ch);
 dischargeStep();
 CHALL.forEach(schedule);
 for(const b of [...G.bills]){sessMark(b);if(b.st=="committee"&&!b.hn&&sessEnded(b)){kill(b,b.ch,`The ${sessName(b)} ended with the bill still in the ${(cmte(b.ch,b.cm)||{nm:"committee"}).nm} Committee without a hearing; a bill that has not been heard when the session ends dies and must be filed again.`);continue}
  if(b.st=="committee"){b.age++;stepCommittee(b)}else if(b.st=="calendar"){if(b.sched)floor(b);else if(b.fv&&b.fv>G.n.q){}else{b.cal++;if(b.cal==1||b.cal==5)log(b,b.ch,"calendar",`${b.fv?"Taken off the floor schedule":"Not scheduled"}: ${leaderWhy(b)}`);if(b.cal==1&&b.idle&&typeof calendarNote=="function")calendarNote(b);if(b.cal>8)kill(b,b.ch,`Never reached the floor: ${leaderWhy(b)}`)}}
  else if(b.st=="conference")conference(b);else if(b.st=="exec")execStep(b)}
 mergeTwins()
 pruneOtherStateLaws()
 const keep=[];for(const b of G.bills){if(b.st=="dead"||b.st=="law"){delete b.ver;G.done.unshift(b)}else keep.push(b)}G.bills=keep;if(G.cv&&(!G.bills.some(b=>b.id===G.cv.bid)||!who(G.cv.mid)))G.cv=null;for(const b of G.done.slice(60))G.arch.unshift(slimB(b));G.done=G.done.slice(0,60);if(G.arch.length>800)G.arch.length=800;
 voidDeals();
 for(const k in G.act){const id=+k.slice(1);if(!G.bills.some(b=>b.id==id))delete G.act[k]}}
const slimB=b=>({id:b.id,t:b.t,sp:b.sp,st:b.st,why:b.why,q0:b.q0,lvl:b.lvl,org:b.org,hist:b.sp.id==0?b.hist:b.hist.filter(e=>/passage|law|veto|override|dead/.test(e.ev)),hr:b.sp.id==0?b.hr:undefined,p:b.p,rc:[],slim:1});
function leaderWhy(b){if(b.idle)return`No momentum: the leader sees no urgency because you have not pressed the bill. Lobby the leader or colleagues.`;const ld=G.ld[b.ch],L=who(ld.lead),s=b.sc||{};return `${CHN[b.ch]} ${ld.maj=="D"?"Democratic":"Republican"} leader ${L.P?"you":L.nm} did not schedule it (leader support ${sg(s.lv||0)}, ${Math.round((s.ym||0)*100)}% of the majority caucus in favor${b.sp.p!=ld.maj?"; sponsor is in the minority party":""}).`}
// Committees and negotiated amendments change bills independently, so two bills can converge on the same text in one chamber (as amended there). Duplicates are never left running:
// the chamber takes up one and sets the other aside. A bill that has already cleared the floor and waits in conference or for the executive is always the one kept. Otherwise the player's own
// bill is never the one set aside for another sponsor's (an identical twin of it is), an executive request is next, and then the older bill. Two of the player's own identical bills keep the older.
function mergeTwins(){const seen=[],late=b=>b.st=="conference"||b.st=="exec",own=b=>b.sp.id==0&&!b.req,ver=b=>(b.ver&&b.ver[b.ch])||b.p;
 for(const b of G.bills){if(!LIVE_ST.includes(b.st))continue;const f=seen.find(x=>x.ch==b.ch&&provNear(ver(x),ver(b)));
  if(!f){seen.push(b);continue}if(late(f)&&late(b))continue;
  const keep=late(f)?f:late(b)?b:own(f)&&!own(b)?f:own(b)&&!own(f)?b:f.req&&!b.req?f:b.req&&!f.req?b:f.id<b.id?f:b,drop=keep===f?b:f;seen[seen.indexOf(f)]=keep;
  kill(drop,drop.ch,`Set aside: it became ${provSig(ver(keep))==provSig(ver(drop))?"identical":"nearly identical"} to ${own(keep)&&own(drop)?"your bill ":""}“${keep.t}” (bill ${keep.id}) already in the ${CHN[drop.ch]}, which the chamber took up instead.`)}}
// ---- generation of ordinary legislative business
// a bill identical to one already moving through the chamber (as introduced or as amended, including one that has passed and waits for the executive) adds nothing: no one files it
const LIVE_ST=["committee","calendar","conference","exec"];
function liveTwin(ch,P,skip){return G.bills.find(b=>b!==skip&&b.ch==ch&&LIVE_ST.includes(b.st)&&(provNear(b.p,P)||provNear((b.ver&&b.ver[b.ch])||b.p,P)))||null}
function billDup(ch,P,skip){return!!liveTwin(ch,P,skip)}
// a sponsor whose bill failed remembers it (m.try): a few quarters later the same sponsor may bring back a narrower version, the way real members do, scaled down each time (at most three tries)
// why a bill failed decides what its sponsor takes from it (BL-037): a bill that never got a hearing is not a bad bill, a few votes short is not a reason to shrink it, and a veto is about the executive, not the text
function failCause(b,why){const w=String(why||"");
 if(/Stalled in the|Never reached the floor/.test(w))return{k:"stall"};
 if(/Committee (tied|voted)/.test(w))return{k:"cmte"};
 if(/cloture|filibuster/i.test(w))return{k:"cloture"};
 if(/Veto sustained/.test(w))return{k:"veto"};
 const r=/Yeas (\d+), Nays (\d+)/.exec(w);if(r){const y=+r[1],n=+r[2],t=y+n,mg=t?(n-y)/t:1;return{k:mg<=.08?"narrow":"wide",mg:+mg.toFixed(2)}}
 return{k:"other"}}
function learnFrom(b){const sp=who(b.sp.id);if(!sp||sp.P||!sp.id||(b.rn||0)>=3||!b.org||!b.p||!b.p.some(p=>typeof p.d=="number"&&p.d!=0)||!members(b.org).some(m=>m.id==sp.id))return;const c=failCause(b,b.why),ex=b.lvl=="F"?G.prs:G.gov;sp.try={t:b.t,p:b.p.map(x=>({...x})),ag:b.ag,def:b.def,ch:b.org,q:G.n.q,n:(b.rn||0)+1,c,ex:ex&&(ex.id!=null?ex.id:ex.nm),lv:b.lvl}}
function narrower(P,f){return f>=1?P.map(p=>({...p})):P.map(p=>{
 if(typeof p.d!="number"||p.d==0)return{...p};
 const d=p.d*f,q={...p,d:Math.abs(p.d)>=10?Math.round(d):+d.toFixed(2)};
 // An absolute target must shrink along with the advertised change.
 // Otherwise the refiling votes on a smaller proposal but enacts the old level.
 if(q.lvl!=null){const start=p.lvl-p.d,lo=q.t==="mw"?LIM.mw[0]:0;q.lvl=Math.max(lo,+(start+q.d).toFixed(2));q.d=+(q.lvl-start).toFixed(2)}
 return q;
})}
// the response to each cause: quarters before trying again, how much of the bill to keep, and how likely the sponsor is to try at all
const RFC={stall:{wait:8,f:1,pr:.8,say:"unchanged, after it never got a hearing"},cmte:{wait:4,f:.85,fix:1,say:"reworked to answer the committee’s objections"},narrow:{wait:3,f:1,pr:2.2,say:"unchanged: it fell only a few votes short"},wide:{wait:8,f:.5,pr:.6,say:"in a pared-down form after a heavy defeat"},cloture:{wait:4,f:.75,bip:1,say:"to win 60 votes"},veto:{wait:6,f:1,exec:1,say:"now that the executive has changed"},other:{wait:3,f:.6,say:"in a narrower form"}};
function refiles(){const out=[];for(const ch of CHALL){const M=members(ch);for(const m of M){const t=m.try;if(!m.id||m.P||!t||t.ch!=ch)continue;if(G.n.q-t.q>24){delete m.try;continue}
   const c=t.c||{k:"other"},R=RFC[c.k]||RFC.other;if(G.n.q-t.q<R.wait)continue;
   if(c.k=="wide"&&c.mg>.55){delete m.try;chron(m,`Gave up on “${t.t}” after it was heavily defeated`);continue}
   if(hn(m.id,G.n.q+17)>(.015+.05*((m.loy||.5)+(m.amb||.5))/2)*(R.pr||1))continue;
   if(R.exec){const ex=t.lv=="F"?G.prs:G.gov,id=ex&&(ex.id!=null?ex.id:ex.nm);if(id==t.ex&&G.n.q-t.q<16)continue}
   let P=narrower(t.p,R.f);if(R.fix)P=P.map(p=>["program","credit","exempt"].includes(p.t)&&!p.cap?{...p,cap:40000}:p);
   const nb=Object.assign(mkB(t.t,P,{id:m.id,p:m.p},h0(),G.bid++),{ag:t.ag,rn:t.n,def:(t.def||0)*(R.f<1?R.f:1)});if(billDup(ch,nb.p)){delete m.try;continue}delete m.try;
   let who2="";if(R.bip){const bb=bv(nb,nb.p),o=M.filter(x=>!x.P&&x.p!=m.p&&x.id!=m.id).map(x=>({x,v:V(x,bb)})).sort((a,b)=>b.v-a.v||a.x.id-b.x.id)[0];if(o&&o.v>-.3){nb.cos=[o.x.id];who2=` with ${nm2(o.x)} (${o.x.p}) as co-sponsor`}}
   fileBill(nb,ch);buzz("refile",`${nm2(m)} brings back “${t.t}” ${R.say}${who2}${t.n>1?` (try ${t.n+1})`:""}.`,[m.id]);out.push(nb);break}}return out}
// The House is four times the Senate's size; it files proportionately more. The queue cap only stops a runaway (and is
// per chamber, so a full state calendar cannot starve Congress of new business).
function lbills(){if(G.bills.length>96)return;refiles();const plan=[["SH",1],["SS",1],["USH",2],["USS",1]];
 const per=c=>G.bills.filter(b=>(b.ch==c||b.org==c)&&b.st!='dead'&&b.st!='law').length;
 for(const[ch,k]of plan){const M=members(ch).filter(m=>!m.P);if(!M.length||per(ch)>26)continue;for(let i=0;i<k;i++){let r=rnd()*M.reduce((a,m)=>a+m.amb+.1,0),m=M[0];for(const x of M){r-=x.amb+.1;if(r<=0){m=x;break}}{const nb=npcBill(ch,m);if(!nb||billDup(ch,nb.p))continue;fileBill(nb,ch)}}}}
// ---- player seats, introduction
function seatPlayer(ch,target){const M=members(ch),me=G.me,i=M.indexOf(target);if(i<0)return;if(target&&!target.P&&target.id&&!(pool()[target.id]&&pool()[target.id].out))retire(target,"defeated",`Lost the ${CHN[ch]} seat to ${me.nm}`);M[i]=retainSeatClass(noUndef({...me,id:0,P:1,st:target.st,dist:target.dist,cls:target.cls,dl:target.dl,mem:[],cash:0}),target,ch);IX=null}
function unseat(ch){const M=members(ch);const i=M.findIndex(m=>m.P);if(i>=0&&ch!="SH"){const old=M[i];M[i]=retainSeatClass(noUndef(Object.assign(nmem(old.dl),{st:old.st,dist:old.dist,cls:old.cls})),old,ch);IX=null}}
function seatSH(){const me=G.me,i=G.leg.findIndex(m=>m.P);
 if(G.off==0&&i<0){const j=G.leg.map((m,k)=>[Math.abs(m.dl-me.dl),k]).sort((a,b)=>a[0]-b[0])[0][1];{const old=G.leg[j];if(old&&!old.P&&old.id&&!(pool()[old.id]&&pool()[old.id].out))retire(old,"retired",`Gave up the House seat when ${me.nm} took it`);G.leg[j]=retainSeatClass(me,old,"SH");IX=null}}
 else if(G.off!=0&&i>=0){G.leg[i]=retainSeatClass(Object.assign(nmem(me.dl,me.p),{yrs:0}),G.leg[i],"SH");IX=null}}
// A bill does not die because its sponsor changes chambers: a co-sponsor still serving in the bill's own chamber carries it (the same party first, then the warmest tie), and the
// player stays on as a co-sponsor, so the work, the commitments and the deals made on it survive. With no such colleague the bill lost its sponsor and dies.
// the player's own live bills in the current chamber, split by whether a co-sponsor still serving there would carry them if the player left
function leaveRisk(){const c=pch(),live=G.bills.filter(b=>b.sp.id==0&&!b.req&&c&&b.org==c&&!["law","dead","exec"].includes(b.st));
 const ok=b=>{const ms=members(b.org);return (b.cos||[]).some(id=>id&&ms.some(m=>m.id==id&&!m.P))};
 return{ch:c,n:live.length,safe:live.filter(ok).length,lost:live.filter(b=>!ok(b)).map(b=>b.t)}}
function handOff(b){if(!b.cos||!b.cos.length)return false;
 const ms=members(b.org),cand=b.cos.filter(id=>id).map(id=>ms.find(m=>m.id==id&&!m.P)).filter(Boolean);if(!cand.length)return false;
 cand.sort((x,y)=>((y.p==G.me.p)-(x.p==G.me.p))||(y.rel||0)-(x.rel||0)||x.id-y.id);const m=cand[0];
 b.cos=b.cos.filter(id=>id!=m.id);b.cos.push(0);b.sp={id:m.id,p:m.p};
 for(const it of G.inbox)if(it.st=="open"&&it.bill===b.id){it.st="expired";it.end=G.n.q;it.res=`${m.nm} now carries this bill.`}
 remember(m,"ally",2,`took over your ${b.t} when you left the ${CHN[b.org]}`,b.id);
 log(b,b.ch,"handoff",`You left the ${CHN[b.org]}, so ${m.nm} (${m.p}), a co-sponsor, took over sponsorship. You remain on the bill as a co-sponsor.`);
 digest(`${m.nm} took over your ${b.t} when you left the ${CHN[b.org]}.`);return true}
// A chair weighs the sponsor's party (chairOK). When a bill is stuck behind a chair of the other party, the sponsor can ask a willing colleague in the chair's party
// to carry it. The player stays on as a co-sponsor, but the colleague is now the sponsor: the credit, and the later decisions about the bill, are theirs.
function handOverOK(b,m,v){if(!b||!m||m.P||b.sp.id!=0||b.req||b.st!="committee"||pch()!=b.ch||!bottled(b))return false;
 const C=cmte(b.ch,b.cm),chair=C&&who(C.chair);if(!chair||chair.P||chair.id==m.id||m.p!=chair.p||m.p==b.sp.p)return false;
 if(!members(b.ch).some(y=>y.id==m.id)||v<=.05)return false;return chairOK(chair,{...b,sp:{id:m.id,p:m.p}},0)}
function handOver(b,m){const old=b.sp.p;b.cos=(b.cos||[]).filter(id=>id!=m.id);if(!b.cos.includes(0))b.cos.push(0);b.sp={id:m.id,p:m.p};b.hs=0;b.ix=0;
 for(const it of G.inbox)if(it.st=="open"&&it.bill===b.id){it.st="expired";it.end=G.n.q;it.res=`${m.nm} now sponsors this bill.`}
 remember(m,"ally",2,`agreed to sponsor your ${b.t} so the committee chair would hear it`,b.id);
 log(b,b.ch,"handover",`You asked ${m.nm} (${m.p}) to sponsor the bill, because Chair ${who(cmte(b.ch,b.cm).chair).nm} (${who(cmte(b.ch,b.cm).chair).p}) would not hear it from a ${old} sponsor. ${m.nm} is now the sponsor and you remain a co-sponsor.`);
 digest(`${m.nm} now sponsors your ${b.t}; you remain a co-sponsor.`)}
function abandonBills(){const c=pch(),lost=G.bills.filter(b=>b.sp.id==0&&!b.req&&b.st!="exec"&&c!=b.org&&b.st!="law"&&b.st!="dead"&&!handOff(b));for(const b of lost)kill(b,b.ch,G.off<0?`The bill lost its sponsor: your term ended at the election, so no one in the ${CHN[b.org]} carries it.`:`The bill lost its sponsor: you moved to the ${CHN[c]}, so no one in the ${CHN[b.org]} carries it.`);if(lost.length){G.bills=G.bills.filter(b=>!lost.includes(b));for(const b of lost)G.done.unshift(b)}}
function syncSeat(){seatSH();abandonBills();const c=pch();if(c!=="SH")delete G.me.calClass;for(const ch of ["SS","USH","USS"])if(ch!=c)unseat(ch);
 if(c&&c!="SH"&&!members(c).some(m=>m.P)){const me=G.me,pool=members(c).filter(m=>c=="SS"||m.st==G.home).sort((a,b)=>Math.abs(a.dl-me.dl)-Math.abs(b.dl-me.dl));if(pool[0])seatPlayer(c,pool[0])}
 const pm=c&&members(c).find(m=>m.P);if(pm){const me=G.me;Object.assign(pm,{p:me.p,ideo:me.ideo,loy:me.loy,int:me.int,amb:me.amb,nm:me.nm,yrs:me.yrs})}IX=null;refreshDist();CHALL.forEach(organize)}
function introOpts(){const o=G.off;return o==0?["SH"]:o==3?["SS"]:o==4?["USH"]:o==5?["USS"]:o==1?chs(false):o==2?chs(true):[]}
const OFFN=(g=G)=>({0:g.home=="NE"?"State Senator":"State Representative",3:"State Senator",4:"U.S. Representative",5:"U.S. Senator",1:"Governor",2:"President"})[g.off]||(g.me&&g.me.cit&&!g.me.held?(g.me.cit==2?"Community organizer":"Private citizen"):"Former official");
function whip(b,ch){ch=ch||b.ch||introOpts()[0]||"SH";const M=members(ch),yes=M.filter(m=>!m.P&&vote(m,b)>0).length+(pch()==ch?1:0);return{yy:yes,tot:M.length}}
// ---- elections for the other chambers and player career moves
const clsOf=yr=>((yr-2028)/2%3+3)%3,NEXTY=()=>{let y=2027+Math.floor(G.n.q/4);if(G.n.q%4>=3)y++;while(y%2!=0&&!calOdd(G.home,y))y++;return y};
function raceSeat(k,yr){const me=G.me,cl2=(a,b)=>Math.abs(a.dl-me.dl)-Math.abs(b.dl-me.dl);
 // A challenger may target the nearest district actually on the ballot. Keep a reference district when the entire chamber is off-cycle.
 if(k=="ss"){const M=G.sen.filter(m=>!m.P),ballot=M.filter(m=>seatUpC(G.home,"SS",yr,m));return (ballot.length?ballot:M).sort(cl2)[0]}if(k=="ush")return G.USH.filter(m=>m.st==G.home&&!m.P).sort(cl2)[0];
 if(k=="uss")return G.USS.filter(m=>m.st==G.home&&m.cls==clsOf(yr)&&!m.P)[0]}
function runOpts(nx){const o=[],c=pch(),me=G.me,add=(k,l)=>{const r=ready(k);o.push([k,l,r.ok?null:r.items.filter(x=>!x.ok)])};
 o.push(["seat",c?`${CHN[c]} seat (re-election${c=="SS"&&!seatUpC(G.home,"SS",nx,G.me)||c=="SH"&&!seatUpC(G.home,"SH",nx,G.me)||c=="USS"&&!G.USS.find(m=>m.P&&m.cls==clsOf(nx))?" — not on the ballot this cycle":""})`:"State legislative seat"]);
 if(G.sen.length&&seatUpC(G.home,"SS",nx,calSeatM("ss",nx))&&(!c||c=="SH"))add("ss","State Senate");if(nx%2==0&&(!c||c=="SH"||c=="SS"))add("ush","U.S. House");if(raceSeat("uss",nx)&&c!="USS")add("uss","U.S. Senate");
 if(govUpC(G.home,nx))add("gov","Governor");if(nx%4==0)add("pres","President");o.push(["none","Not running"]);return o}

// the player's constituency follows the office (M12 fix): own legislative district, a congressional or senate district, a whole state, or the nation
function refreshDist(keep){const me=G.me;if(!me||!me.P||G.off<0||!G.S[G.home])return;
 // A saved game is a record, not a draft. `keep` (the load path) leaves an existing constituency exactly as stored, even
 // one whose level does not match the office held: re-deriving it here rewrote me.dl/me.ar/me.dst and the district's
 // statewide flag, and that flag decides whether driftDist() draws a random number for the player each election, so a
 // reloaded governor's whole world forked from the same career played without quitting. distSync() reconciles a stale
 // record on the next quarter, in the live game and in the reloaded one alike; only a save with no district at all is
 // built here.
 if(keep&&me.dst)return;
 if(!me.dst0&&me.dst&&!me.dst.lv)me.dst0={...me.dst,dl:me.dl!=null?me.dl:me.dst.dl,ar:me.ar};
 const o=G.off,h=G.S[G.home],c=pch(),sm=c&&c!="SH"?members(c).find(m=>m.P):null;let d;
 if(o==0){if(me.dst0&&me.dst&&me.dst.lv){me.dst={...me.dst0};me.dl=me.dst0.dl;me.ar=me.dst0.ar}return}
 if(sm&&(o==3||o==4)){const k=DK.find(x=>x.k==sm.ar)||DK[1];d={ar:k.k,dl:sm.dl,inc:k.inc,ind:k.ind[(sm.dist||0)%k.ind.length],nm:k.nm[(sm.dist||0)%k.nm.length],no:sm.dist||1,lv:o}}
 else{const w=dkw((URB[G.home]||70)/100),ai=w.indexOf(Math.max(...w)),k=DK[ai],ei=h.ec&&h.ec.ind?h.ec.ind.map(x=>x.e).indexOf(Math.max(...h.ec.ind.map(x=>x.e))):0;
  d={ar:k.k,dl:o==2?0:h.lean,inc:1,ind:Math.max(0,ei),nm:o==2?"the whole nation":"all of "+sn(G.home),sw:o==2?2:1,lv:o}}
 me.dst=d;me.dl=d.dl;me.ar=d.ar;if(sm){sm.dst=d;sm.ar=d.ar}}
// The constituency is derived when the office changes (syncSeat, election night, an executive installed in office), never
// at load. An office that changed in a path which did not rebuild it — an older save, a tool, a story that writes G.off —
// is reconciled at the start of the next quarter, before anything is simulated and before any random number is drawn, so
// the live game and a reloaded copy of it make the same correction at the same moment.
function distSync(){const me=G.me,d=me&&me.dst;if(!me||!me.P||G.off<0||!d||!G.S[G.home])return;
 if(G.off==0){if(d.lv&&me.dst0)refreshDist()}/* a statewide or congressional record returns to the member's own district when that district was kept (BL-028) */
 else if(d.lv!==G.off)refreshDist()}
