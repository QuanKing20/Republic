"use strict";
// Public opinion the way pollsters measure it (see docs/research/polling.md). Four different things:
//   name identification (do voters know you), favorability (among those who do), job approval (only for someone who holds office),
//   and the ballot test (who would they vote for). They move independently; a private citizen has no job approval.
// Everything here is deterministic (hn) and never consumes rnd() or creates people, so it is safe to call while rendering.
const PWF=[["Tri-County Research",1.2],["Capitol Survey Group",-1.0],["Midlands Institute",.4],["Granite Opinion Lab",-.5],["Voter Panel Network",.9]];
const pwSeed=()=>G.home.charCodeAt(0)*31+G.home.charCodeAt(1)*7+((G.me&&G.me.nm)||"").length;
const pwJob=()=>G.off>=0;
const pwNum=(k)=>{const q=G.n.q,s=pwSeed();return hn(s+k,q*3.1)+hn(s+k*2,q*5.7+1)-1};
function pwNid(){const C=G.camp,me=G.me;return cl(C&&!C.dead&&C.k?cs(C,me).nid:(me.nid!=null?me.nid:fame()),1,99)}
// favorability among those who know you: reputation, groups, the district's partisanship, and (for office holders) job performance
function pwFavAmong(){const me=G.me,C=G.camp,f=C&&!C.dead&&C.k?cs(C,me).fav:(me.fav||0),gr=Object.values(G.grp||{}),mean=gr.length?gr.reduce((a,g)=>a+g.rel,0)/gr.length:0,dl=me.dst&&Number.isFinite(me.dst.dl)?me.dst.dl:h0().lean,al=cl((me.p=="D"?1:-1)*dl*.1,-3,3);
 return cl(50+f*.5+mean*.12+al+(pwJob()?(appr()-50)*.5:0),20,82)}
function pwTrue(){const nid=pwNid(),fa=pwFavAmong();return{nid,fav:nid*fa/100,unf:nid*(100-fa)/100,nev:100-nid,favA:fa,job:pwJob()?appr():null}}
function pwIncumbent(){try{return incOf("seat",NEXTY())}catch(e){return null}}
// the race being measured: the live campaign if there is one, otherwise the legislative seat in the player's district
function pwRace(){const C=G.camp;if(C&&!C.dead&&C.k&&inRace(C))return{k:C.k,C,opp:mainOpp(C)};return{k:"seat",C:null,opp:null}}
// true ballot test (two-party share for the player, undecided share, opponent)
function pwBallot(){const me=G.me,t=pwTrue(),R=pwRace(),dl=me.dst&&Number.isFinite(me.dst.dl)?me.dst.dl:h0().lean;let mine,opp=R.opp,und,src="model";
 if(R.C){const p=pollOf(R.C,R.k=="pres"?{st:G.home,dl:G.S[G.home].lean}:{});mine=me.p=="D"?p.sh:100-p.sh;src="race";und=cl((100-t.nid)*.2+3,3,28)}
 else{if(!opp)opp=pwIncumbent();const sgn=me.p=="D"?1:-1,prim=!!(opp&&opp.p==me.p&&me.aff!="I"),party=prim?50:cl(50+sgn*dl/2,8,92),inc=opp,incFav=inc?cl(52+(inc.rel!=null?inc.rel*.1:0)+Math.min(6,(inc.yrs||2)*.6),40,70):55,incNid=inc?cl(60+(inc.yrs||2)*3,60,92):85,n=t.nid/100,
  // voters who know you decide on impressions blended with party; the rest fall back on party and on the incumbent's image
  you=n*(.55*party+.45*t.favA)+(1-n)*(.55*party*(1-(incNid/100)*.3)),opn=n*(.55*(100-party)+.45*(100-t.favA))+(1-n)*(.55*(100-party)+.45*incFav*(incNid/100));
  und=cl((100-t.nid)*.3+4,4,40);mine=you/(you+opn)*100}
 const sc=1-und/100;return{you:mine*sc,opp:(100-mine)*sc,und,two:mine,src,oppP:opp,k:R.k,prim:src=="model"&&!!(opp&&opp.p==me.p&&me.aff!="I")}}
// the sample behind a poll
function pwSample(){const wide=G.off==2||pwRace().k=="gov"||pwRace().k=="pres"||pwRace().k=="uss",n=wide?800:400;return{n,moe:Math.round(196*Math.sqrt(.25/n)*10)/10}}
// one published poll for this quarter (kept in G.pw, an optional field)
function pwRecord(){if(!G||!G.me||!G.home)return;G.pw=G.pw||[];const q=G.n.q;if(G.pw.length&&G.pw[G.pw.length-1].q==q)return;
 const t=pwTrue(),b=pwBallot(),sm=pwSample(),pi=(q+pwSeed())%PWF.length,he=PWF[pi][1],nz=(k)=>pwNum(k)*sm.moe*.9,nzn=(k)=>pwNum(k)*sm.moe*.55;
 const nid=cl(Math.round(t.nid+nzn(1)),1,99),fa=cl(t.favA+nzn(2)*1.2,10,90),you=cl(b.two+nz(3)+he,2,98),und=cl(b.und+nzn(4),2,45),sc=1-und/100;
 G.pw.push({q,p:pi,n:sm.n,moe:sm.moe,nid,fav:Math.round(nid*fa/100),unf:Math.round(nid*(100-fa)/100),job:t.job!=null?cl(Math.round(t.job+nzn(5)),5,95):null,you:Math.round(you*sc),opp:Math.round((100-you)*sc),und:Math.round(und),k:b.k});if(G.pw.length>40)G.pw.shift()}
const pwAvg=(f,n=3)=>{const L=(G.pw||[]).slice(-n);return L.length?L.reduce((a,x)=>a+f(x),0)/L.length:null};
// Cook-style race rating from the polling average: the cut points are a documented simplification
function pwRating(){const P=(G.pw||[]).slice(-3).filter(x=>x.k==pwRace().k);if(!P.length)return null;const und=P.reduce((a,x)=>a+x.und,0)/P.length,m=P.reduce((a,x)=>a+(x.you-x.opp)/Math.max(1,x.you+x.opp)*100,0)/P.length,a=Math.abs(m);let w=a<3?"Toss-up":a<8?"Lean":a<15?"Likely":"Safe";if(w=="Safe"&&und>=20)w="Likely";return{m,a,lab:w=="Toss-up"?"Toss-up":`${w} ${m>=0?"you":"opponent"}`,w,who:m>=0?"you":"your opponent"}}
// the job approval line shown wherever approval used to be assumed
const pwJobTxt=()=>pwJob()?appr()+"%":"No job rating";
