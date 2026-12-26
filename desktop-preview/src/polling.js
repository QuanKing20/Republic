"use strict";
// Public opinion the way pollsters measure it (see docs/research/polling.md). Four different things:
//   name identification (do voters know you), favorability (among those who do), job approval (only for someone who holds office),
//   and the ballot test (who would they vote for). They move independently; a private citizen has no job approval.
// Everything here is deterministic (hn) and never consumes rnd() or creates people, so it is safe to call while rendering.
const PWF=[["Tri-County Research",1.2],["Capitol Survey Group",-1.0],["Midlands Institute",.4],["Granite Opinion Lab",-.5],["Voter Panel Network",.9]];
const pwSeed=()=>G.home.charCodeAt(0)*31+G.home.charCodeAt(1)*7+((G.me&&G.me.nm)||"").length;
const pwJob=()=>G.off>=0;
const pwNum=(k)=>{const q=G.n.q,s=pwSeed();return hn(s+k,q*3.1)+hn(s+k*2,q*5.7+1)-1};
const pwStock=()=>{const C=G.camp;return C&&C.k&&inRace(C)?C.cs?.[G.me.id]:null};
function pwNid(){const me=G.me,s=pwStock();return cl(s?s.nid:(me.nid!=null?me.nid:fame()),1,99)}
// favorability among those who know you: reputation, groups, the district's partisanship, and (for office holders) job performance
function pwFavAmong(){const me=G.me,s=pwStock(),f=s?s.fav:(me.fav||0),gr=Object.values(G.grp||{}),mean=gr.length?gr.reduce((a,g)=>a+g.rel,0)/gr.length:0,dl=me.dst&&Number.isFinite(me.dst.dl)?me.dst.dl:h0().lean,al=cl((me.p=="D"?1:-1)*dl*.1,-3,3);
 return cl(50+f*.5+mean*.12+al+(pwJob()?(appr()-50)*.5:0),20,82)}
function pwTrue(){const nid=pwNid(),fa=pwFavAmong();return{nid,fav:nid*fa/100,unf:nid*(100-fa)/100,nev:100-nid,favA:fa,job:pwJob()?appr():null}}
// ---- which race a poll measures: office, election year, constituency and phase are kept apart (a poll of one race is never averaged with another)
// the office the player holds or would next contest
const pwKey=()=>G.off==1?"gov":G.off==2?"pres":G.off>=0?({SS:"ss",USH:"ush",USS:"uss"}[pch()]||"seat"):"seat";
// A held office uses the player’s own term calendar, not eligibility to enter that office.
function pwYear(k){if(G.off>=0&&k===pwKey())return seatYr();const y0=NEXTY();for(let y=y0;y<y0+12;y++){let a=null;try{a=avail(k,y)}catch(e){}if(a&&a.ok)return y}return y0}
// A challenger may contest a seat other than their present/home district. Use
// the recorded contest seat, not the player's current constituency. The SH
// model identifies non-player seats by chamber slot rather than district.no.
// Held-seat labels remain stable; old published poll records are never rewritten.
function pwScopeOf(k,C=null){
 if(k==="pres")return "Nationwide";
 if(k==="gov"||k==="uss")return sn(C&&C.st||G.home);
 const seat=C&&C.seat;
 if(seat&&!seat.P&&seat!==G.me){
  const state=sn(seat.st||C.st||G.home);
  if(k==="seat"){const i=G.leg.findIndex(m=>m===seat||m.id===seat.id);if(i>=0)return state+" State House seat "+(i+1);return state+" State House seat (unmapped)";}
  if(k==="ss"||k==="ush"){const label=k==="ss"?" State Senate district":" U.S. House district";return state+label+(Number.isInteger(seat.dist)&&seat.dist>0?" "+seat.dist:" (unmapped)");}
 }
 return G.me.dst&&G.me.dst.nm?G.me.dst.nm:sn(G.home);
}
// the person who holds the office being measured, if that is somebody other than the player (the player is never their own opponent)
function pwIncumbent(k,yr){const key=k||pwKey();if(G.off>=0&&key===pwKey())return null;let i=null;try{i=incOf(key,yr||pwYear(key))}catch(e){}return i&&!i.P?i:null}
function pwRace(){const C=G.camp;if(C&&!C.dead&&C.k&&inRace(C)){const k=contestOffice(C),scope=pwScopeOf(k,C);return{k,C,opp:mainOpp(C),yr:C.yr,ph:C.ph,scope,rk:[k,C.yr,scope,C.ph].join("|")}}
 const k=pwKey(),yr=pwYear(k);return{k,C:null,opp:pwIncumbent(k,yr),yr,ph:"pre",scope:pwScopeOf(k),rk:[k,yr,pwScopeOf(k),"pre"].join("|")}}
// the polls that belong to the race now being measured (records saved before this existed fall back to the office)
const pwHere=(R)=>(G.pw||[]).filter(x=>x.rk?x.rk==R.rk:x.k==R.k);
// Match the election result’s population-weighted popular-vote model, without revealing hidden election-day noise.
function pwNationalShares(C){const st={};for(const id of Object.keys(G.S))if(id!=="DC")st[id]=shareOf(C,{st:id,dl:G.S[id].lean,poll:1});st.DC=shareOf(C,{st:"DC",dl:78,poll:1});return contestPopularShares(C,{st})}
// the field: every candidate with a share of the whole sample, and the undecided
// A successful independent petition changes the ballot line without changing party membership.
function pwBallot(R=pwRace(),t=pwTrue()){const me=G.me,h=h0(),indep=me.aff=="I"||!!(R.C&&R.C.ind===me),sgn=me.p=="D"?1:-1;
 const dl=R.k=="gov"||R.k=="uss"?G.S[G.home].lean:R.k=="pres"?0:me.dst&&Number.isFinite(me.dst.dl)?me.dst.dl:h.lean,nm=x=>x&&x.nm?x.nm:"";let cands=[],und,src="model",prim=false;
 const nat=R.C&&R.C.k==="pres"&&(R.C.ph!=="prim"||indep);
 if(R.C){const C=R.C;src="race";und=cl((100-t.nid)*.2+3,3,28);
  if(C.ph=="prim"&&!indep){const L=C.hop[me.p]||[],sc=L.map(c=>[c,pScore(C,c,me.p)]),T=sc.reduce((x,y)=>x+Math.exp(y[1]/1.5),0)||1;prim=true;und=cl(und+10,12,38);
   cands=sc.map(x=>({id:x[0].id,nm:nm(x[0]),p:x[0].p,aff:x[0].aff,you:x[0]===me,sh:100*Math.exp(x[1]/1.5)/T}))}
  else{const p=nat?{V:pwNationalShares(C)}:pollOf(C,C.k=="pres"?{st:G.home,dl:G.S[G.home].lean}:{}),V=p.V||{D:p.sh/100,R:1-p.sh/100,I:0},D=cand(C,"D"),Rr=cand(C,"R");
   if(D)cands.push({id:D.id,nm:nm(D),p:"D",you:D===me,sh:V.D*100});if(Rr)cands.push({id:Rr.id,nm:nm(Rr),p:"R",you:Rr===me,sh:V.R*100});if(C.ind)cands.push({id:C.ind.id,nm:nm(C.ind),p:"I",you:C.ind===me,sh:V.I*100})}}
 else{const inc=R.opp,mi=G.off>=0&&!inc,n=t.nid/100,oNid=mi?22:inc?cl(60+(inc.yrs||2)*3,60,92):85,oFav=mi?50:inc?cl(52+(inc.rel!=null?inc.rel*.1:0)+Math.min(6,(inc.yrs||2)*.6),40,70):55,jobAdj=mi&&pwJob()?(appr()-50)*.2:0;
  und=cl((100-t.nid)*.3+4,4,40);
  if(indep){const iS=cl(2+.3*t.nid*t.favA/55,2,34),d=cl(50+dl/2,8,92),dS=(100-iS)*d/100,rS=100-iS-dS,ip=inc&&!inc.P?inc.p:null;
   cands=[{nm:me.nm,p:"I",you:true,sh:iS},{nm:ip=="D"?nm(inc):"Democratic nominee",p:"D",sh:dS+(ip=="D"?2:0)},{nm:ip=="R"?nm(inc):"Republican nominee",p:"R",sh:rS+(ip=="R"?2:0)}];const tot=cands.reduce((x,y)=>x+y.sh,0);cands.forEach(c=>c.sh=c.sh/tot*100)}
  else{prim=!mi&&!!(inc&&inc.p==me.p);const party=prim?50:cl(50+sgn*dl/2,8,92),
   you=n*(.55*party+.45*(t.favA+jobAdj))+(1-n)*(.55*party*(1-(oNid/100)*.3)),opn=n*(.55*(100-party)+.45*(100-t.favA-jobAdj))+(1-n)*(.55*(100-party)+(mi?0:.45*oFav*(oNid/100))),m=you/(you+opn)*100;
   cands=[{nm:me.nm,p:me.p,you:true,sh:m},{nm:inc?nm(inc):mi?"Challenger (none has filed yet)":"Incumbent",p:inc?inc.p:me.p=="D"?"R":"D",id:inc&&inc.id,sh:100-m}]}}
 const tot=cands.reduce((x,y)=>x+y.sh,0)||1,sc=1-und/100;cands.forEach(c=>c.sh=c.sh/tot*100);
 const mine=cands.find(c=>c.you),others=cands.filter(c=>!c.you).sort((x,y)=>y.sh-x.sh),top=R.C&&!(nat&&indep)?R.opp:null,main=(top&&others.find(c=>c.id==top.id))||others[0]||null;
 const two=mine?mine.sh:0;cands.forEach(c=>c.sh=c.sh*sc);
 return{you:mine?mine.sh:0,opp:main?main.sh:0,und,two,src,oppP:nat&&indep?(main?cand(R.C,main.p):null):R.opp||(main&&main.id?who(main.id):null),mainOpp:main,field:cands,k:R.k,yr:R.yr,ph:R.ph,scope:R.scope,rk:R.rk,prim:prim}}
// Read-only display apportionment for unpublished estimates. Retain original
// floating model shares and all recorded sample data; show integers totaling 100.
function pwDisplayBallot(b){
 const rows=b.field.map(c=>Number.isFinite(c.sh)&&c.sh>0?c.sh:0);
 rows.push(Number.isFinite(b.und)&&b.und>0?b.und:0);
 const total=rows.reduce((a,v)=>a+v,0);
 if(!total)rows[rows.length-1]=100;
 const denominator=total||100,quotas=rows.map(v=>v*100/denominator),shares=quotas.map(Math.floor);
 const rank=quotas.map((v,i)=>({i,r:v-shares[i]})).sort((a,b)=>b.r-a.r||a.i-b.i);
 const remaining=100-shares.reduce((a,v)=>a+v,0);
 for(let n=0;n<remaining;n++)shares[rank[n].i]++;
 const field=b.field.map((c,i)=>({...c,sh:shares[i]}));
 const mine=b.field.findIndex(c=>c.you),other=b.field.indexOf(b.mainOpp);
 return {...b,field,und:shares.at(-1),you:mine<0?0:shares[mine],opp:other<0?0:shares[other]};
}
// the sample behind a poll
function pwSample(R=pwRace()){const wide=["gov","pres","uss"].includes(R.k),n=wide?800:400;return{n,moe:Math.round(196*Math.sqrt(.25/n)*10)/10}}
// one published poll for this quarter (kept in G.pw, an optional field)
// CH106: deterministic sample accounting, versioned per newly recorded poll.
function pw106On(){return typeof document!=="undefined"&&document.documentElement.dataset.ch106==="1"}
function pw106Allocate(field,undecided,playerAmongDecided,main){
 const n=field.length,weights=field.map(c=>Number.isFinite(c.sh)&&c.sh>0?c.sh:0),mine=field.findIndex(c=>c.you);
 const other=weights.map((v,i)=>i===mine?0:v),total=other.reduce((a,b)=>a+b,0);
 let und=Math.round(Math.min(100,Math.max(0,Number.isFinite(undecided)?undecided:100)));
 if(!n||!weights.some(x=>x>0))und=100;
 const decided=100-und,player=mine<0?0:total===0?decided:Math.min(decided,Math.max(0,decided*(Number.isFinite(playerAmongDecided)?playerAmongDecided:0)/100));
 const quotas=weights.map((v,i)=>i===mine?player:total?(decided-player)*v/total:0);
 const shares=quotas.map(Math.floor),order=quotas.map((v,i)=>({i,r:v-shares[i]})).sort((a,b)=>b.r-a.r||a.i-b.i);
 const remainder=decided-shares.reduce((a,b)=>a+b,0);
 if(remainder<0||remainder>n)throw new Error("poll accounting remainder");
 for(let i=0;i<remainder;i++)shares[order[i].i]++;
 const f=field.map((c,i)=>c.you?[c.nm,c.p,shares[i],1]:[c.nm,c.p,shares[i]]);
 const opponents=field.map((c,i)=>i).filter(i=>i!==mine&&!field[i].you);
 let opp=opponents.find(i=>field[i]===main);
 if(opp===undefined)opp=opponents.sort((a,b)=>shares[b]-shares[a]||a-b)[0];
 return{accounting:1,f,you:mine<0?0:shares[mine],opp:opp===undefined?0:shares[opp],und};
}
function pw106Total(x){return Array.isArray(x?.f)&&Number.isFinite(x.und)&&x.f.every(c=>Number.isFinite(c[2]))?x.f.reduce((a,c)=>a+c[2],x.und):null}
// Validate a published field once. The named opponent need not lead it.
function pwFieldCheck(x){
 if(!Array.isArray(x?.f)||!Number.isFinite(x.und)||x.und<0||x.und>100)return null;
 let total=x.und,players=0,matched=false,strongest=-1;
 for(const c of x.f){
  if(!Array.isArray(c)||!Number.isFinite(c[2])||c[2]<0||c[2]>100)return null;
  total+=c[2];
  if(c[3]){
   if(++players>1||c[2]!==x.you)return null;
  }else{
   if(c[2]===x.opp)matched=true;
   strongest=Math.max(strongest,c[2]);
  }
 }
 if(total!==100||players!==1||(strongest>=0&&!matched))return null;
 return {strongest};
}
function pw106Contest(x){return x?.f?.length>1&&!!pwFieldCheck(x)}
function pwStanding(x){
 if(!pw106On()||!(x?.f?.length>2))return "";
 const field=pwFieldCheck(x);
 if(!field)return "";
 const gap=+(x.you-field.strongest).toFixed(2);
 const label=gap===0?"Tied for first":Math.abs(gap)+(Math.abs(gap)===1?" point":" points")+(gap>0?" ahead":" behind");
 return `<div class="pw-standing"><strong>${label}</strong><span>Latest poll · You ${x.you}% · Top rival ${field.strongest}%</span></div>`;
}

function pwRecord(){if(!G||!G.me||!G.home)return;G.pw=G.pw||[];const q=G.n.q;if(G.pw.length&&G.pw[G.pw.length-1].q==q)return;
 const t=pwTrue(),race=pwRace(),b=pwBallot(race,t),sm=pwSample(race),pi=(q+pwSeed())%PWF.length,he=PWF[pi][1],nz=(k)=>pwNum(k)*sm.moe*.9,nzn=(k)=>pwNum(k)*sm.moe*.55;
 const nid=cl(Math.round(t.nid+nzn(1)),1,99),fa=cl(t.favA+nzn(2)*1.2,10,90),you=cl(b.two+nz(3)+he,2,98),und=cl(b.und+nzn(4),2,45),sc=1-und/100;
 const oth=b.field.filter(c=>!c.you),ot=oth.reduce((x,y)=>x+y.sh,0)||1,f=b.field.map(c=>c.you?[c.nm,c.p,Math.round(you*sc),1]:[c.nm,c.p,Math.round((100-you)*sc*c.sh/ot)]);
 const exact=pw106On()?pw106Allocate(b.field,und,you,b.mainOpp):null;
 G.pw.push({q,p:pi,n:sm.n,moe:sm.moe,nid,fav:Math.round(nid*fa/100),unf:Math.round(nid*(100-fa)/100),job:t.job!=null?cl(Math.round(t.job+nzn(5)),5,95):null,you:Math.round(you*sc),opp:Math.round((100-you)*sc*(b.mainOpp?b.mainOpp.sh/ot:1)),und:Math.round(und),k:b.k,rk:b.rk,yr:b.yr,ph:b.ph,sc:b.scope,f,...(exact||{})});if(G.pw.length>60)G.pw.shift()}
const pwAvg=(f,n=3,rows=pwHere(pwRace()))=>{const L=rows.slice(-n);return L.length?L.reduce((a,x)=>a+f(x),0)/L.length:null};
// Cook-style race rating from the polling average: the cut points are a documented simplification
function pwRating(rows=pwHere(pwRace())){const P=rows.slice(-3);if(!P.length||P.some(x=>Array.isArray(x.f)&&(x.f.length!==2||x.f.filter(c=>!!c[3]).length!==1))||(pw106On()&&!P.every(pw106Contest)))return null;const und=P.reduce((a,x)=>a+x.und,0)/P.length,m=P.reduce((a,x)=>a+(x.you-x.opp)/Math.max(1,x.you+x.opp)*100,0)/P.length,a=Math.abs(m);let w=a<3?"Toss-up":a<8?"Lean":a<15?"Likely":"Safe";if(w=="Safe"&&und>=20)w="Likely";return{m,a,lab:w=="Toss-up"?"Toss-up":`${w} ${m>=0?"you":"opponent"}`,w,who:m>=0?"you":"your opponent"}}
// A pairwise normalized margin cannot rate a three-way field. Keep published
// shares and the historical samples intact, and explain why the grade is absent.
function pwMultiField(rows){return rows.slice(-3).some(x=>Array.isArray(x.f)&&x.f.length>2)}
// All desktop press variants apply the same published ballot accounting gate.
function pw106Chartable(x,k){return (k!=="opp"||x?.f?.length>1)&&!!pwFieldCheck(x)}
// Chart lines, legend and accessible table must agree. Keep this render-local
// because a loaded career can replace or change any historical sample.
function pwChartGate(rows,ballot){
 if(!ballot||!pw106On())return ()=>true;
 const valid=new Set(rows.filter(x=>pw106Chartable(x,"you")));
 return (x,k)=>valid.has(x)&&(k!=="opp"||x.f.length>1);
}
// the job approval line shown wherever approval used to be assumed
const pwJobTxt=()=>pwJob()?appr()+"%":"No job rating";
