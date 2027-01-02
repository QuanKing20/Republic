"use strict";
// Office layer: persistent relationships built from remembered behavior, factions, interest groups,
// substantive amendments, negotiation (deals/commitments), hearings with testimony, inbox, stories, consequences.
// ---- memory: every relationship is the decayed sum of things that actually happened
const HL={vote:10,help:12,slight:12,betray:30,kept:20,sw:20,end:12,note:8,met:6,breach:14,honey:3,rally:2};
// Relationship memories repeatedly use the same half-life exponent. Memoize
// exact results only; no approximation, no save fields and bounded across careers.
const memoryDecayPower=new Map(),MEMORY_DECAY_LIMIT=512;
function decay(e){
 const exponent=(G.n.q-e.q)/((HL[e.k]||10)*(e.h||1)); // e.h: how long this person holds on to such things (character.js)
 if(!Number.isFinite(exponent))return rPower(.5,exponent);
 const hit=memoryDecayPower.get(exponent);
 if(hit!==undefined)return hit;
 const value=rPower(.5,exponent);
 if(memoryDecayPower.size>=MEMORY_DECAY_LIMIT)memoryDecayPower.delete(memoryDecayPower.keys().next().value);
 memoryDecayPower.set(exponent,value);return value;
}
const wt=e=>e.w*decay(e);
// the same standing as relOf, without storing it: for screens, which must not change the game
function relPeek(m){let s=0;for(const e of m.mem||[])s+=wt(e);return cl(Math.round(s),-100,100)}
function relOf(m){let s=0;for(const e of m.mem||[])s+=wt(e);m.rel=cl(Math.round(s),-100,100);return m.rel}
function remember(m,k,w,t,b){if(!m||m.P)return;if(!t){if(!w)return;t=w<0?"something that went badly between you":"something you did for them"} // a memory with no text cannot be shown or explained (BL-009)
 m.mem=m.mem||[];const e={q:G.n.q,k,w,t,b:b||0};chImprint(m,e);m.mem.push(e);chHarden(m,e);CXREV++;if(CXW&&e.w)CXW.push({id:typeof m.id=="number"?m.id:null,nm:m.nm,w:e.w,tx:t});
 if(m.mem.length>100){m.mem.sort((a,c)=>Math.abs(wt(c))-Math.abs(wt(a)));m.mem.length=70;m.mem.sort((a,c)=>a.q-c.q)}if(k=="betray"&&w<0)m.bt=(m.bt||0)+1;relOf(m)}
// Meetings are counted on the person (m.mt; older saves only know m.chk): someone who has sat down with the player is never said to be a stranger, though a talk that settled nothing leaves no memory.
const relMet=m=>m.mt===1?"has met you once":m.mt===2?"has met you twice":m.mt>2?`has met you ${m.mt} times`:m.chk?"has met you":"";
// m.bt counts broken trust in both directions. Somebody who only ever broke their own promise to the player has not been betrayed; they are uneasy about it.
const relBroke=m=>{const L=(m.mem||[]).filter(e=>e.k=="betray"&&e.t);return L.length>0&&L.every(e=>/^broke their promise /.test(e.t))};
const relLbl=m=>m.bt&&m.rel<0?relBroke(m)?"uneasy after breaking a promise to you":"feels betrayed by you":m.rel>=40?"close ally":m.rel>=15?"friendly":m.rel>-15?(m.rel<=-5?"cool toward you":m.mem&&m.mem.length?"cordial":relMet(m)||"has not dealt with you"):m.rel>-40?"wary of you":"hostile to you";
// The whole country watches a President, so the same news moves a President's job approval further than a governor's or a legislator's. Real Presidents who ran again
// had 32% to 74% approval in June of the election year (docs/research/presidential-reelection.md); without this the game's stayed between 44% and 56%. `m` keeps the
// multiplier on the entry, so rules that read the size of an act (ethicsStanding) can take it out again. Entries in older careers have no `m` and keep their size.
const PRESW=2;
function pub(k,w,t){const m=G.off===2?PRESW:1;w=m>1?+(w*m).toFixed(2):w;CXREV++;if(CXW)CXW.push({pub:1,w,tx:t});G.pub=G.pub||[];G.pub.unshift({q:G.n.q,k,w,t,...(m>1?{m}:{})});if(G.pub.length>150)G.pub.length=150}
// Every President keeps the backing of a core of the party. Gallup's lowest reading ever is 22% (Truman, February 1952), so under PRESLOW each further loss counts for less and none goes below PRESFLOOR.
const PRESLOW=35,PRESFLOOR=20;
const apprLow=x=>G.off===2&&x<PRESLOW?PRESFLOOR+(PRESLOW-PRESFLOOR)*Math.exp((x-PRESLOW)/(PRESLOW-PRESFLOOR)):x;
// The other party's voters are the hard ones to win, so over PRESHIGH each further gain counts for less and none goes above PRESTOP. The best approval a President has taken into
// an election since 1948 is 74% (Johnson, June 1964; docs/research/presidential-reelection.md).
const PRESHIGH=55,PRESTOP=75;
const apprHigh=x=>G.off===2&&x>PRESHIGH?PRESTOP-(PRESTOP-PRESHIGH)*Math.exp((PRESHIGH-x)/(PRESTOP-PRESHIGH)):x;
const appr=()=>cl(Math.round(apprHigh(apprLow(50+(G.pub||[]).reduce((a,e)=>a+wt(e),0)))),5,95);
// Job approval without the economy: the election already counts the economy once ("Economic mood" in vs()), so the "Public record" term reads this.
const apprX=()=>cl(Math.round(50+(G.pub||[]).reduce((a,e)=>a+(e.k=="econ"?0:wt(e)),0)),5,95);
// Voters hold whoever runs an economy to account for it: a governor for the state's, a president for the nation's. Each quarter the sentiment index of that economy (the same
// one the election reads: wages against prices and jobs) is added to approval as an "econ" event. A governor is held less responsible than a president (state economies follow
// the nation, so 0.6 of it). Everyone else is judged on their own record. Pure with respect to random numbers; writes only G.pub. The text appears once a year so the lists stay readable.
function econAppr(){if(G.off!=1&&G.off!=2)return;const gv=G.off==1,s=gv?G.S[G.home]:G.n;if(!s||!Number.isFinite(s.mood))return;const w=+(.5*(gv?.6:1)*s.mood).toFixed(2);if(Math.abs(w)<.05)return;
 const where=gv?sn(G.home):"the nation",ue=`unemployment is ${f1(s.u)}%`+(gv?"":`, inflation ${f1(G.n.inf)}%`);
 pub("econ",w,G.n.q%4==0?(s.mood>=.6?`The economy of ${where} is strong: ${ue}`:s.mood<=-.6?`The economy of ${where} is weak: ${ue}`:`The economy of ${where} is steady: ${ue}`):"")}
// Standing for keeping promises counts only the last six years (credOf), the same window colleagues use when they decide whether to trust a commitment.
// The lifetime tally G.rep is kept for the record, but it must not follow a member forever: a record repaired by keeping your word is repaired.
const word=()=>{const c=credOf();return(c.k+1)/(c.k+c.b*2+2)};
function digest(t,bid){G.dig=G.dig||[];G.dig.unshift(bid==null?{q:dt(),t}:{q:dt(),t,bid});/* bid: the bill it is about; two bills can carry one title */if(G.dig.length>40)G.dig.length=40}
// ---- people: occupations, factions, objectives
const facOf=m=>m.p=="D"?(m.ideo<-.62?"prg":m.ideo<-.3?"mnd":"bld"):(m.ideo>.62?"frd":m.ideo>.3?"mnr":"mod");
function mkObj(m){const a=m.amb,y=m.yrs;
 if(a>.8)return{k:"higher",t:"hopes to move up to higher office"};
 if(a>.55&&y>=3){const com=CAT2COM[m.cat]||"fin";return{k:"chair",com,t:`wants to chair the ${cmName(com)} Committee`}}
 if(m.loy<.4)return{k:"policy",cat:m.cat,t:`is determined to pass ${CATS[m.cat]} reform`};
 return{k:"safe",t:"wants to keep the seat and bring projects home"}}
function dec(m){const dm=m.p=="D",w=JOBS.map(j=>1+(["tea","lab","ten","hos"].includes(j[2])==dm?1.6:0));let r=rnd()*w.reduce((a,b)=>a+b,0),j=JOBS[0];for(let i=0;i<JOBS.length;i++){r-=w[i];if(r<=0){j=JOBS[i];break}}
 m.job=j[0];m.cat=j[1];m.ties={[j[2]]:+(.5+rnd()*.5).toFixed(2)};const g2=GROUPS[Math.floor(rnd()*GROUPS.length)][0];if(!m.ties[g2])m.ties[g2]=+(.2+rnd()*.3).toFixed(2);
 m.fac=facOf(m);m.obj=mkObj(m);m.mem=m.mem||[];m.bt=0;if(typeof bornAt==="function"){bornAt(m,35+Math.floor(hs(m.id,164)*29));lifeFit(m)}return m}
const FNAME=id=>(FACS[id]||["Independent"])[0],GNAME=id=>(GROUPS.find(g=>g[0]==id)||[0,id])[1];
// The possessive of a group or office name: a plural that ends in s takes the apostrophe alone (Builders’), everything else takes ’s (Alliance’s).
const ownOf=n=>/s$/.test(n)?n+"’":n+"’s";
// ---- what a bill does, summarized once per bill version (cached; never stored in saves)
const BXC=new WeakMap();
// A bill version is summarized for every member the vote model asks about, so the summary of a vote clone (bv: same provisions, same deficit)
// is kept for the quarter instead of recomputed per member. Real bills keep their existing per-object cache.
const BXP=new WeakMap();
function bx(b){let x=BXC.get(b);if(x)return x;const P=b.p||[];
 {const c=BXP.get(P);if(c&&c.q===G.n.q&&c.d===(b.def||0)){BXC.set(b,c.x);return c.x}}
 const s=h0(),pc=p=>stat(s,[p]);
 x={tup:0,tcut:0,spend:0,cuts:0,mw:0,reg:0,rc:0,aud:0,fisc:0,sun:0,tgt:0,brd:0,rep:0,iss:new Set(),gs:{},fx:{},fr:{},bad:{}};
 for(const p of P){const c=pc(p),t=p.t;
  if((t=="tax"||t=="bracket")&&p.d>0)x.tup+=p.d*(t=="bracket"?.5:1);else if((t=="tax"||t=="bracket")&&p.d<0)x.tcut-=p.d*(t=="bracket"?.5:1);
  if(c>0)x.spend+=c;if(t=="sp"&&p.d<0)x.cuts++;if(t=="repeal")x.rep=1;if(t=="mw")x.mw+=p.d;if(t=="reg")x.reg+=p.d;if(t=="rentcap")x.rc=1;
  if(p.len!=null&&t!="housing"&&t!="grant"||p.until!=null)x.sun++;
  if(["program","credit","grant","housing"].includes(t)){x.fisc++;if(p.aud)x.aud++}
  if(["program","credit","exempt"].includes(t)){if(p.cap||p.g)x.tgt++;else if(c>0)x.brd=1}
  const k=p.k||p.area;if(CATS[k])x.iss.add(k);if(t=="housing"||t=="rentcap"||t=="reg")x.iss.add("hou");if(t=="mw"||t=="credit"||t=="exempt"||t=="program"&&p.area=="wel")x.iss.add("wel")}
 const d=b.def||0;x.def=d;
 for(const[g]of GROUPS){const[v,r]=gstance(g,P,x,b.lvl==="F"||!!b.ch&&FEDQ(b.ch));x.gs[g]=v;x.bad[g]=r}
 for(const f in FACS){const[v,r]=fstance(f,x,d);x.fx[f]=v;x.fr[f]=r}
 x.pv=pvOf(P,pc);
 // Provisions that pull in opposite directions. The net position above says a tax cut and a tax rise cancel out; the people voting do not see it that way,
 // so what is opposed inside the bill is kept: mix = how much of the bill pulls against the rest overall, cf = the same for each policy area.
 // lean() gives a direction, not a size (a 0.1-point tax rise leans as far as a 2-point one), so each part counts by its size next to the biggest part of the bill.
 if(P.length>1){let L=0,R=0;const up=new Array(POLN).fill(0),dn=new Array(POLN).fill(0),V1=P.map(p=>pvOf([p],pc)),sz=V1.map(v=>v.reduce((t,z)=>t+Math.abs(z),0)),top=Math.max(...sz)||1;
  P.forEach((p,i)=>{const l=-PROV[p.t].lean(p)*1.3*sz[i]/top;if(l>0)R+=l;else L-=l;V1[i].forEach((v,a)=>{if(v>0)up[a]+=v;else dn[a]-=v})});
  const cf=up.map((u,a)=>Math.min(1,u,dn[a]));x.mix=Math.min(1,L,R);if(cf.some(c=>c>0))x.cf=cf}
 BXC.set(b,x);BXP.set(P,{q:G.n.q,d:b.def||0,x});return x}
// interest groups: stance in [-1,1] and the provision text that drives it
function gstance(g,P,x,fed){let v=0,r="";const add=(a,t)=>{v+=a;if(Math.abs(a)>=Math.abs(v)*.5)r=t};
 for(const p of P){const t=p.t,k=p.k||p.area,u=D(p,h0(),fed);
  if(g=="tea"&&(k=="edu"))add(p.d<0?-1:.8,p.d<0?`cuts to schools (“${u}”)`:"more money for schools");
  if(g=="lab"){if(t=="mw")add(p.d>0?.9:-.9,p.d>0?"a higher minimum wage":"a lower minimum wage");if(k=="wel"&&t!="tax")add(p.d<0?-.5:.4,"welfare spending");if(t=="bracket"&&p.d<0&&p.above)add(-.4,"tax cuts for high earners")}
  if(g=="cha"){if(t=="tax"&&p.k=="corp")add(p.d>0?-1:.9,p.d>0?"a higher corporate tax":"a lower corporate tax");if(t=="mw")add(p.d>0?-.8:.6,p.d>0?"a higher minimum wage":"a lower minimum wage");if(t=="reg")add(p.d>0?-.7:.7,p.d>0?"more regulation":"less regulation");if(t=="rentcap")add(-.3,"rent regulation")}
  if(g=="rea"){if(t=="rentcap")add(-1,"rent regulation");if(t=="housing")add(.8,"more homebuilding");if(t=="reg")add(p.d>0?-.7:.8,p.d>0?"more building regulation":"less building regulation");if(t=="tax"&&p.k=="prop")add(p.d>0?-.8:.7,p.d>0?"a higher property tax":"a lower property tax")}
  if(g=="tpa"){if((t=="tax"||t=="bracket")&&p.d>0)add(-1,"a tax increase");if((t=="tax"||t=="bracket")&&p.d<0)add(.8,"a tax cut");if(t=="sp"&&p.d<0)add(.3,"spending cuts")}
  if(g=="hos"&&k=="hlt")add(p.d<0?-1:.9,p.d<0?"healthcare cuts":"more healthcare funding");
  if(g=="sen"){if(t=="program"&&p.g&&/seniors/.test(p.g))add(.8,"benefits for seniors");if(k=="hlt")add(p.d<0?-.6:.4,"healthcare");if(t=="tax"&&p.k=="prop")add(p.d>0?-.5:.6,"property taxes")}
  if(g=="ten"){if(t=="rentcap")add(1,"a rent cap");if(t=="housing")add(.6,"more housing");if(t=="repeal")add(-.4,"repealing a law")}}
 if(["tpa","cha"].includes(g)&&x.def>.012)add(-.5*Math.min(1.5,x.def/.03),"a deficit");
 return[cl(v,-1,1),r]}
// factions: each caucus bloc judges bills by its own doctrine
function fstance(f,x,d){let v=0,r="";const add=(a,t)=>{v+=a;if(Math.abs(a)>=Math.abs(v)*.5)r=t};
 if(f=="prg"){if(x.cuts)add(-.6,"it cuts programs people rely on");if(x.rep)add(-.3,"it repeals existing protections");if(x.mw>0)add(.3,"it raises wages");if(x.rc)add(.3,"it protects renters");if(x.tcut>.4)add(-.3,"it hands out tax cuts")}
 if(f=="mnd"){if(d>.03)add(-.3,"it runs a large deficit")}
 if(f=="bld"){if(d>.004)add(-.9*Math.min(1,d/.05),"it is not paid for");if(x.brd)add(-.2,"benefits are not targeted");if(x.fisc&&!x.aud)add(-.15,"it has no audit safeguards");if(x.aud)add(.2,"it has audit safeguards")}
 if(f=="frd"){if(x.tup>0)add(-.7,"it raises taxes");if(d>.006)add(-.5*Math.min(1,d/.04),"it adds to the deficit");if(x.tcut>0)add(.3,"it cuts taxes");if(x.reg<0)add(.3,"it deregulates");if(x.mw>0)add(-.3,"it mandates higher wages");if(x.sun)add(.15,"it sunsets")}
 if(f=="mnr"){if(d>.01)add(-.5*Math.min(1,d/.04),"it adds to the deficit");if(x.tup>1.5)add(-.4,"it raises taxes a lot");if(x.tcut>0)add(.2,"it cuts taxes");if(x.aud)add(.2,"it has audit safeguards");if(x.sun)add(.15,"it sunsets")}
 if(f=="mod"){if(x.sun)add(.25,"it is a pilot with a sunset");if(x.aud)add(.2,"it has audit safeguards");if(x.tgt)add(.2,"benefits are targeted");if(x.tup>1.5)add(-.3,"it raises taxes a lot");if(d>.02)add(-.3,"it adds to the deficit")}
 return[cl(v,-1,1),r]}
// ---- voting: one place, every term explainable
// A member who gets something they want tied to something they oppose does not call it neutral: losses weigh more than gains. The term is zero for any bill
// whose provisions all pull the same way, so single-topic bills vote exactly as before. docs/research/mixed-bills.md
const SPLITW=[.6,1];
function splitValue(m,x){let t=0;if(x.cf){const p=posOf(m),s=salOf(m);for(let a=0;a<POLN;a++)if(x.cf[a])t+=s[a]*Math.abs(p[a]/2)*x.cf[a]}
 return-(SPLITW[0]*Math.abs(m.ideo)*(x.mix||0)+SPLITW[1]*Math.min(1,.62*t))}
// the provision in the bill that a member likes least, each one judged alone by their ideology and their stated positions
const splitWorst=(m,P)=>{const pos=posOf(m),s=salOf(m),like=p=>pvOf([p],q=>stat(h0(),[q])).reduce((t,v,a)=>t+s[a]*pos[a]/2*v,0)-Math.abs(m.ideo-bi([p]));return P.slice().sort((a,c)=>like(a)-like(c))[0]};
let _v=0,_o=null;const add=(k,a,t)=>{_v+=a;if(_o)_o.push([k,a,typeof t=="function"?t():t])};
function V(m,b,out){const x=bx(b),sp=b.sp;_v=0;_o=out||null;
 add("ideo",.5*(1-1.1*Math.abs(m.ideo-b.i)),"how close the bill is to their overall ideology");
 if(_o){const bt=beliefTerm(m,x.pv);if(bt[0])add("beliefs",bt[0],()=>`their position on ${POL[bt[1]][1].toLowerCase()} (${stLab(bt[1],posOf(m)[bt[1]]).toLowerCase()})`)}
 else{const value=beliefValue(m,x.pv);if(value)add("beliefs",value,null)}
 if(x.mix||x.cf){const c=splitValue(m,x);if(c)add("split",c,()=>`it ties what they want to something they oppose (${D(splitWorst(m,b.p),h0())})`)}
 if(sp.id==0){add("sponsor",.005*m.rel+(m.p==sp.p?.3*m.loy:-.1*m.loy),m.rel<-10?"their strained relationship with you":m.rel>10?"their trust in you":"party ties to you");{const c=typeof mcOf=="function"?mcOf(b):null;if(c&&m.p==c.p&&m.p!=sp.p)add("carrier",.1*(.5+m.loy/2),()=>`${c.nm} of their own party carries it`)}const w=word();if(w<.45)add("word",(w-.5)*.8,"your record of broken commitments")}
 else add("sponsor",(m.p==sp.p?.25:-.25)*(.5+m.loy/2)*(m.aff=="I"?.35:1),m.p==sp.p?"loyalty to the sponsor’s party":"party opposition");
 if(sp.id!=0&&!m.P&&!b.req&&m.aff!="I"){const d=(m.loy==null?.5:m.loy)-.5,pl=PTYS[d>0?1:0]*d*ptyLine(m,b);if(pl)add("party line",pl,()=>(m.loy>.5?"they vote the way their party leader does":"they do not take orders from their party"))}
 if(m.id==sp.id)add("author",1,"authorship");
 if(b.cos&&b.cos.length)cosTerm(m,b,sp,add);
 if(sp.id!=0&&!m.P&&m.gr){const lg=mdLedger(m,sp.id);if(lg)add("grudge",lg*.7,()=>lg<0?`their grudge against the sponsor (${mdLedgerWhy(m,sp.id)})`:`their goodwill toward the sponsor (${mdLedgerWhy(m,sp.id)})`)}
 if(b.req&&G.me&&sp.id!=0){const xp=G.me.p==m.p;add("executive",.006*cl(m.rel||0,-60,60)+(xp?.12*m.loy:-.08*m.loy),()=>(m.rel||0)<-10?`their poor standing with the ${b.lvl=="F"?"President":"Governor"}`:(m.rel||0)>10?`their trust in the ${b.lvl=="F"?"President":"Governor"}`:`${xp?"loyalty to":"distance from"} the ${b.lvl=="F"?"President":"Governor"}’s administration`)}
 if(b.vt&&G.me&&m.p==G.me.p&&sp.id!=0&&!b.req)add("veto",-.55*(.35+.65*m.loy),()=>`the ${b.lvl=="F"?"President":"Governor"}’s veto threat`);
 if(x.iss.has(m.cat))add("issue",.25,()=>`it addresses ${CATS[m.cat]}, the concern in their district`);
 const sal=((G.sal||{})[m.cat]||0);if(sal&&x.iss.has(m.cat))add("issue",.1*sal,"public attention to the issue");
 if(G.sal){let pr=0;x.iss.forEach(k=>pr+=G.sal[k]||0);if(pr>.5)add("pressure",.05*Math.min(3,pr),"public pressure to act")}
 if(sp.id==0&&G.trk)add("record",.04*cl(G.trk,-5,5),G.trk>0?"your record of getting bills passed":"your record of failed bills");
 const df=x.def>0?-4.9*x.def*(m.ideo>0?1.2:.4):0;if(df)add("fiscal",df,"the cost to the budget");
 const fv=x.fx[m.fac]||0;if(fv)add("faction",fv*(.5+.5*m.loy)*.8,()=>`their caucus, the ${FNAME(m.fac)}, objects: ${x.fr[m.fac]}`);
 let gv=0,gt="",gm=0;for(const g in m.ties){const a=(x.gs[g]||0)*m.ties[g]*.45;gv+=a;if(Math.abs(a)>gm){gm=Math.abs(a);gt=g}}if(gv)add("group:"+gt,gv,()=>`the ${GNAME(gt)} ${gv>0?"supports":"opposes"} ${x.bad[gt]||"it"}`);
 if(b.cau)for(const c of G.cau||[]){if(!x.iss.has(c.k))continue;const k=b.cau[c.id];if(k&&c.mem.includes(m.id)&&m.id!=c.lead)add("caucus",k*.4*(.4+.6*m.loy),()=>`the ${c.nm} ${k>0?"backs":"opposes"} it`);else if(k>0&&sp.id==0&&c.mem.includes(0)&&c.mem.includes(m.id))add("caucus",.15,()=>`you and they sit in the ${c.nm}`)}
 if(b.cmt&&b.cmt[m.id])add("commit",b.cmt[m.id]>1?2.6:b.cmt[m.id]>0?1.6:-1.6,b.cmt[m.id]>0?(sp.id==0?"their commitment to you":"their deal with the sponsor"):(sp.id==0?"their promise to oppose":"their pledge to the opposition"));
 if(m.fd!=null&&m.fd==sp.id)add("feud",-.55,"their feud with the sponsor");
 if(sp.id==0&&G.me.exp&&x.iss.has(G.me.exp))add("expert",.15,()=>`your background in ${CATS[G.me.exp]}`);
 if(b.tst&&b.tst[m.id])add("hearing",b.tst[m.id],"testimony at the hearing");
 if(m.rv&&sp.id==0)add("rival",-.5*rivalHeat(m),()=>(m.rel||0)<=-20?"their rivalry with you":"a lingering rivalry from the campaign");
 if(b.lby&&b.lby[m.id])add("lobby",b.lby[m.id],()=>`the ${b.lvl=="F"?"President":"Governor"}’s personal effort on this bill`);
 add("noise",(hn(m.id,b.id)-.5)*.3,"personal judgment");
 // Nobody files a bill they would vote against. Whatever else pulls at them, a sponsor stands behind the text they filed; only a changed text can turn them.
 if(m.id&&sp.id===m.id&&_v<OWNMIN&&asFiled(b))add("own",OWNMIN-_v,"they wrote it, and it is still the bill they filed");
 return _v}
// the text being voted on is the one the sponsor filed: nothing amended, no cloture deal, and not a changed version that is only being tried out
const OWNMIN=.5,asFiled=b=>{if(b.am||b.cdeal)return false;const v=b.ver?Object.values(b.ver):[];return!v.length||v.includes(b.p)};
// Where a member's own party stands on another politician's bill, -1 to 1: read from the party leader's views, the sponsor's party and any side the leader has taken.
// A loyal member is pulled toward it and a member who answers to nobody is pulled the other way; someone of middling loyalty feels nothing beyond the ordinary
// party tie above, so a chamber as a whole votes with its party about as often as before (docs/research/npc-character.md, "Acting differently").
const PTYS=[.6,1.4]; // independents, loyalists: tuned together so that total party voting stays where it was
function ptyLine(m,b){const L=b.ch?chLeader(m,b.ch):null;if(!L||L.id===m.id)return 0;const c=b.cmt&&b.cmt[L.id];if(c)return c>0?1:-1;
 return cl((.5*(1-1.1*Math.abs(L.ideo-b.i))+(L.p==b.sp.p?.19:-.19))/.25,-1,1)}
const vote=(m,b)=>V(m,b);
// A rivalry is as hot as the relationship under it. A campaign opponent starts as a rival, but the mark is only a grudge: it cools with the
// memory behind it (rel), lapses after two years once nothing hostile is left (rivalLapse), and never outlasts a repaired relationship.
const rivalHeat=m=>cl(.4+Math.max(0,-(m.rel||0))/40,.4,1);
function rivalLapse(){const open=new Set((G.sx&&sxOpen?sxOpen():[]).filter(s=>s.k=="rvl"&&s.cast&&s.cast.r).map(s=>s.cast.r.id));
 const all=[...Object.values(pool()),...CHALL.flatMap(members),G.gov,G.prs];
 for(const m of all){if(!m||!m.rv||m.P||open.has(m.id))continue;
  if(m.rvq==null){m.rvq=G.n.q;continue}                      // a mark from an older save: its age starts now
  if(G.n.q-m.rvq>=8&&relOf(m)>-20){m.rv=0;delete m.rvq;chron(m,"The campaign rivalry with the player faded")}}}
// ---- substantive amendments: each one edits real provisions (never just "scale the whole bill")
const sc1=(p,f)=>scaleP([p],f)[0];
// a phrase that is itself in quotation marks, said aloud inside a quotation
const inQ=t=>String(t||"").replace(/“/g,"‘").replace(/”/g,"’");
function amendOpts(b,P){const s=h0(),o=[],/* a bill with one provision has nothing to number */pt=i=>P.length>1?`part ${i+1}`:"it",frc=f=>f==.5?"half":"three quarters",name=p=>D(p,s,b.lvl=="F").replace(/^./,c=>c.toUpperCase()),T=["program","credit","grant","housing","sp","exempt"];
 P.forEach((p,i)=>{const t=p.t,c=stat(s,[p]),dn=name(p);
  if(c>0||t=="rentcap"||t=="mw"){for(const f of[.75,.5])o.push({id:`sc${i}:${f}`,kind:"scale",i,l:`Cut ${pt(i)} to ${frc(f)} of its size`,d:`“${dn}” is cut to ${frc(f)} of its size.`,fn:Q=>Q.map((q,j)=>j==i?sc1(q,f):q)})}
  if((t=="program"||t=="credit"||t=="exempt")&&(!p.cap||p.cap>30000)&&c>0)o.push({id:`mt${i}`,kind:"means",i,l:`Limit ${pt(i)} by income (households under $40,000)`,d:`Eligibility for “${dn}” is limited to households earning under $40,000.`,fn:Q=>Q.map((q,j)=>j==i?{...q,cap:40000}:q)});
  if(["program","credit","grant","housing"].includes(t)&&!p.aud)o.push({id:`au${i}`,kind:"audit",i,l:`Add audits and anti-fraud enforcement${P.length>1?` to ${pt(i)}`:""}`,d:`“${dn}” gains an audit and enforcement office (extra administration, fewer improper payments).`,fn:Q=>Q.map((q,j)=>j==i?{...q,aud:1}:q)});
  if(t!="housing"&&t!="repeal"&&p.len==null&&p.until==null&&(c>0||t=="tax"||t=="mw"||t=="rentcap"))o.push({id:`su${i}`,kind:"sunset",i,l:`Make ${pt(i)} a two-year pilot`,d:`“${dn}” expires after two years unless renewed.`,fn:Q=>Q.map((q,j)=>j==i?{...q,len:8,pil:1}:q)});
  if((c>0||t=="tax"&&p.d>0)&&!(p.dl>=4))o.push({id:`dl${i}`,kind:"delay",i,l:`Start ${pt(i)} one year later`,d:`“${dn}” starts a year later.`,fn:Q=>Q.map((q,j)=>j==i?{...q,dl:(q.dl||0)+4}:q)});
  if(P.length>1&&(!p.o||P.filter(q=>q.o).length>1))o.push({id:`st${i}`,kind:"strike",i,l:`Strike part ${i+1}`,d:`“${dn}” is struck from the bill.`,fn:Q=>Q.filter((_,j)=>j!=i)})});
 const txN=k=>b.lvl=="F"?"federal "+(k=="sal"?"excise":TX[k]):TX[k];if(stat(s,P)>.004*rev(s)){const k=["sal","inc"].filter(kk=>!banWhy(s,{t:"tax",k:kk,d:1})).map(kk=>{const one=-stat(s,[{t:"tax",k:kk,d:1}]),d=Math.min(3,Math.ceil(stat(s,P)/one*20)/20);return{kk,d}});
  k.forEach(({kk,d})=>{const dl=Math.max(0,...P.map(q=>q.dl||0)),j=P.findIndex(p=>p.t=="tax"&&p.k==kk&&p.d>0&&(p.dl||0)==dl&&p.len==null&&p.until==null),up=j<0?0:+(P[j].d+d).toFixed(2);/* a bill that already raises this tax reads as one increase, not two lines for the same tax */
   if(d>0&&j>=0)o.push({id:`of${kk}`,kind:"offset",l:`Pay for it by raising the ${txN(kk)} tax ${f2(up)} points instead of ${f2(P[j].d)}`,d:`The ${txN(kk)} tax increase in the bill goes from ${f2(P[j].d)} to ${f2(up)} points to cover the cost.`,fn:Q=>Q.map((q,i)=>i==j?{...q,d:up}:q)});
   else if(d>0&&!P.some(p=>p.t=="tax"&&p.k==kk&&p.d<0)/* never raise the tax the bill cuts */)o.push({id:`of${kk}`,kind:"offset",l:`Pay for it with a ${f2(d)}-point ${txN(kk)} tax increase`,d:`A ${f2(d)}-point ${txN(kk)} tax increase is added to cover the cost.`,fn:Q=>[...Q,{t:"tax",k:kk,d,dl:Math.max(0,...Q.map(q=>q.dl||0)),sup:"full",f:1}]})})}
 const cat=CATS[b.ec]?b.ec:null;
 for(const ec of Object.keys(CATS))o.push({id:`em:${ec}`,kind:"earmark",cat:ec,l:`Add ${/^[aeiou]/.test(CATS[ec])?"an":"a"} ${CATS[ec]} grant for local projects`,d:`A two-year ${CATS[ec]} grant of about ${usdM(Math.max(2,Math.round(s.pop*6)))} is added for local projects.`,fn:Q=>[...Q,{t:"grant",area:ec,k:ec,total:Math.max(2,Math.round(s.pop*6))*1e6,len:8,dl:0,sup:"partial"}]});
 return o.filter(a=>{const Q=a.fn(P);return Q.length&&!badP(Q)&&!onlyPay(b,Q)})}
function badP(P){const s=h0(),x={tx:{...s.tx},mw:s.mw,reg:s.reg,sp:{...s.sp},dbr:0,pc:0,ex:{},rc:0};for(let i=0;i<P.length;i++){const w=vld({...P[i]},x,Object.assign(Object.create(s),{tx:s.tx,mw:s.mw,reg:s.reg,sp:s.sp}),i);if(w)return w}return null}
// how far an amendment moves the bill's substance (used to pick the least distorting compromise)
const dist=(b,P,Q)=>Math.abs(bi(P)-bi(Q))+Math.abs(P.length-Q.length)*.05+Math.abs(stat(h0(),P)-stat(h0(),Q))/Math.max(50,rev(h0()))*3;
const yesN=(M,b,P)=>{const bb=bv(b,P);return M.filter(m=>m.P?vote(G.me,bb)>0:vote(m,bb)>0).length};
// ---- deals: promises made to and by you are tracked until they are kept or broken
// The ledger records why a promise ended; the news digest must say it too, in one sentence, whatever the outcome.
const dealWhy=w=>{w=String(w||"").trim().replace(/[.]+$/,"");return w?w.charAt(0).toLowerCase()+w.slice(1):""};
function voidNote(ds){const mine=ds.filter(d=>d.by=="me");if(!mine.length)return;
 if(mine.length==1){const w=dealWhy(mine[0].why);digest(`Your promise to ${mine[0].t} ended without a vote${w?`: ${w}`:""}. It counts neither as kept nor as broken.`)}
 else digest(`${mine.length} of your promises ended without a vote and count neither as kept nor as broken (the ledger gives each reason).`)}
// A promise made after you had already chosen how to vote is the newer word: the old choice is dropped, so the promise is not broken without your knowing. A vote card still waiting for an answer says so too.
function voteWord(d){if(d.by!=="me"||d.bill==null||!["trade","vote","pledge"].includes(d.k)||!G.act)return;const k="v"+d.bill,was=G.act[k],w=d.side===0?0:1;if(was!==undefined&&was!==w){delete G.act[k];d.rep=was}
 const b=G.bills.find(x=>x.id==d.bill),c=G.inbox.find(i=>i.k==="vote"&&i.st==="open"&&i.bill==d.bill),t=b&&c&&typeof myPledge==="function"?myPledge(b):"";if(t&&!c.body.includes("You promised "))c.body=c.body.includes("Your own instinct is ")?c.body.replace("Your own instinct is ",t+" Your own instinct is "):t+" "+c.body}
const voteRep=d=>d.rep===undefined?"":` This replaces your earlier choice to vote ${["Nay","Yea","Present"][d.rep]}.`;
function mkDeal(o){G.did=G.did||1;const d={id:G.did++,q:G.n.q,st:"open",...o};if(d.k=="vote"&&d.by=="them"&&d.bill&&d.am==null)d.am=(G.bills.find(x=>x.id==d.bill)||{}).am||0;G.dl.push(d);if(G.dl.length>200)G.dl=G.dl.filter(x=>x.st=="open").concat(G.dl.filter(x=>x.st!="open").slice(-100));voteWord(d);return d}
// A private broken commitment travels along plausible political ties, not through every chamber at random.
// A public breach still affects the general public through pub(); indirect reports do not count as personal betrayals.
function promiseAudience(d,m){
 const pc=pch(),mc=m?chOf(m):"",bill=d.bill&&[...(G.bills||[]),...(G.done||[]),...(G.arch||[])].find(b=>b.id==d.bill),ch=mc||bill?.ch||pc;
 const home=m?.st||G.home,co=(G.cm&&G.cm[ch])||[],ids=new Set(),out=[];
 for(const c of CHALL)for(const x of members(c)){
  if(x.P||x===m||ids.has(x.id))continue;ids.add(x.id);
  const shared=!!ch&&c===ch&&co.some(k=>Array.isArray(k.mem)&&k.mem.includes(x.id)&&k.mem.includes(m?m.id:0));
  const local=(x.st||((c==="SH"||c==="SS")?G.home:null))===home;
  const direct=!!ch&&c===ch,known=(x.mem||[]).some(e=>e.k==="met"||e.k==="help"||e.k==="kept"||e.k==="vote");
  const interest=!!d.grp&&Number(x.ties?.[d.grp]||0)>=.5;
  const score=(shared?4:0)+(direct?2:0)+(local?2:0)+(known?1:0)+(interest?2:0);
  if(!(shared||local||direct&&known||interest&&direct))continue;
  const chance=Math.min(.65,.07*score);
  if(hn(x.id,d.id)>=chance)continue;
  out.push({x,score,w:shared||direct&&local?-2:-1.5});
 }
 return out.sort((a,b)=>b.score-a.score||a.x.id-b.x.id).slice(0,12);
}
// Credibility: the share of the promises you made in the last six years that you kept (Laplace-smoothed, so a new member starts neutral and
// one lapse does not end a career). Colleagues weigh it when you ask for a firm commitment or a co-sponsor, because members who deliver
// are the ones whose requests get answered (Harbridge-Yong, Volden and Wiseman on reciprocity in cosponsorship; Thomson et al. 2017 on pledge
// fulfilment). It decays: only deals closed in the last 24 quarters count, so a broken record can be repaired by keeping your word.
function credOf(){let k=0,b=0;for(const d of G.dl||[]){if(d.by!="me"||(d.end!=null&&G.n.q-d.end>24))continue;if(d.st=="kept")k++;else if(d.st=="broken")b++}return{k,b,c:(k+1)/(k+b+2)}}
// A vote trade or a promised signature is a private understanding: colleagues hear of a breach (promiseAudience), but it is not a public scandal.
// Public pledges to constituents, groups or the electorate keep the full public cost.
const PRIVDEAL=new Set(["trade","vote","sign","favor","cause","legacy"]);
function closeDeal(d,ok,why){if(d.st!="open")return;d.st=ok?"kept":"broken";d.end=G.n.q;d.why=why||"";const m=d.mid?who(d.mid):null;
 if(d.by=="me"){G.rep=G.rep||{k:0,b:0};if(ok){G.rep.k++;if(d.k=="sign"&&typeof pmKept=="function")pmKept(d);if(d.grp&&G.grp[d.grp])G.grp[d.grp].rel=cl(G.grp[d.grp].rel+4,-100,100);if(m)remember(m,"kept",6,`you kept your word: ${d.t}`,d.bill);pub("kept",.8,`You kept your word: ${d.t}`);digest(`You kept your word: ${d.t}${d.why?` (${dealWhy(d.why)})`:""}.`)}
  else{G.rep.b++;if(m)remember(m,"betray",-14,`you broke your word: ${d.t}`,d.bill);pub(PRIVDEAL.has(d.k)?"breach":"betray",PRIVDEAL.has(d.k)?-1:-3,`You broke your word: ${d.t}`);
   const rum=promiseAudience(d,m);rum.forEach(({x,w})=>remember(x,"slight",w,`heard that you broke your word to ${m?m.nm:"a constituency"}`,d.bill));
   if(d.grp)G.grp[d.grp].rel=cl(G.grp[d.grp].rel-12,-100,100);digest(`You broke a commitment: ${d.t}${why?` (${dealWhy(why)})`:""}.${rum.length?` Word reached ${rum.length} politically connected colleague${rum.length===1?"":"s"}.`:" No connected colleague has reacted yet."}`)}}
 else if(m){if(ok){m.kept=(m.kept||0)+1}else{m.wb=(m.wb||0)+1;remember(m,"betray",-8,`broke their promise on your ${d.t}`,d.bill);digest(`${m.nm} broke their commitment to vote for your bill${why?` (${dealWhy(why)})`:""}.${CHWHY.has(m.id)?` ${CHWHY.get(m.id)}`:""}`);CHWHY.delete(m.id)}}}
// relUpdate settles the ledger before checking commitments. Do not charge the same breach twice.
function brokeBy(m,b){const ds=G.dl.filter(x=>x.by=="them"&&x.mid==m.id&&x.bill==b.id),d=ds.find(x=>x.st=="open");if(d)closeDeal(d,false);else if(!ds.some(x=>x.st=="broken"&&x.end==G.n.q))remember(m,"betray",-8,`broke their promise on your ${b.t}`,b.id)}
function settle(M,b,yes){const me=M.some(m=>m.P);
 for(const d of G.dl.filter(x=>x.st=="open"&&x.bill==b.id)){
  if(d.by=="them"){const m=who(d.mid);if(m&&M.includes(m)&&m.v!==3)closeDeal(d,yes.has(m.id))}
  else if(me&&d.by=="me"){const pv=M.find(m=>m.P).v,sup=d.side==undefined||d.side==1;closeDeal(d,sup?pv===1:pv===0)}}}
// ---- relationships of the player to groups
// What you told a group about a bill is remembered until the vote (G.gans, optional, bounded): a listener who then votes their way is credited, a snub that is followed by a vote against them is punished.
function grpAns(it,a){if(!it.bill)return;const L=G.gans=G.gans||[];L.push({b:it.bill,g:it.g,side:it.side,a,q:G.n.q});if(L.length>40)L.shift()}
function grpFollow(me,b){const L=G.gans;if(!L||!L.length||me.v>1)return;const y=me.v===1;
 for(const e of L.filter(z=>z.b==b.id)){const w=y==(e.side>0),gr=G.grp[e.g];if(!gr)continue;
  const d=e.a=="hear"?(w?2:-1):(w?1:-3);gr.rel=cl(gr.rel+d,-100,100);
  {const G0=GNAME(e.g),v=y?"for":"against",hr=e.a=="hear",V=Math.floor(hn(b.id*3+e.g.length,G.n.q)*3);
   digest((w?(hr?[`The ${G0} noted that you voted ${v} “${b.t}” after you heard them out, as they asked.`,`You heard out the ${G0} and then voted ${v} “${b.t}”. They count it in your favor.`,`The ${G0} got its hearing and its vote on “${b.t}”.`]
            :[`The ${G0} did not hear from you, but you voted ${v} “${b.t}” the way they wanted. It softens the snub.`,`You never answered the ${G0}, yet your vote ${v} “${b.t}” went their way.`,`The ${G0} noted a vote ${v} “${b.t}” in their favor, though you had not engaged.`])
         :(hr?[`The ${G0} heard you out and then watched you vote ${v} “${b.t}”, against their position. They will remember it.`,`You promised the ${G0} nothing, but your vote ${v} “${b.t}” went against them after you listened.`,`The ${G0} heard you out, and you voted ${v} “${b.t}” anyway.`]
            :[`The ${G0} did not hear from you, and you voted ${v} “${b.t}” against their position. They noticed both.`,`You ignored the ${G0} and then voted ${v} “${b.t}” against them.`,`The ${G0} got no answer from you, and then a vote against them on “${b.t}”.`]))[V])}}
 G.gans=L.filter(z=>z.b!=b.id)}
function grpVote(M,b,yes){const me=M.find(m=>m.P);if(!me||me.v>1)return;const x=bx(b),y=me.v===1;for(const g in x.gs){const st=x.gs[g];if(Math.abs(st)>=.5){const G0=G.grp[g];G0.rel=cl(G0.rel+(y==(st>0)?3:-3)*Math.abs(st),-100,100)}}}
// ---- conversations: a politician explains where they stand and what it would take
const termV=(m,bb,key)=>{const o=[];V(m,bb,o);return o.filter(p=>p[0]==key).reduce((a,p)=>a+p[1],0)};
// A committee chair who has not scheduled the bill must also pass the chair's own test (chairOK) on the amended text, or "I could vote yes" would promise a hearing the chair still refuses.
function fixesFor(m,b,P,key){const bb=bv(b,P),v0=V(m,bb),t0=key?termV(m,bb,key):0,out=[],C=b.st=="committee"?cmte(b.ch,b.cm):null,hold=!!C&&C.chair==m.id&&!b.hd&&!b.hn;for(const a of amendOpts(b,P)){const Q=a.fn(P),bq=bv(b,Q),v1=V(m,bq);if(v1>v0+.04&&(!key||termV(m,bq,key)>t0+.04))out.push({a,gain:+(v1-v0).toFixed(2),ok:v1>.05&&(!hold||!!chairOK(m,{...b,ver:{...b.ver,[b.ch]:Q}},0)),cost:dist(b,P,Q)})}
 return out.sort((p,q)=>(q.ok-p.ok)||(p.cost-q.cost))}
// The Yeas a bill really needs on the floor. In the U.S. Senate that is 60 to end a filibuster (the same rule floor() applies in congress.js), unless cloture was already invoked or the majority party can take a budget bill through reconciliation, which it can do once a year.
const reconOK=b=>{const ld=G.ld&&G.ld.USS;return!!ld&&!!b.sp&&b.sp.p===ld.maj&&(b.p||[]).some(x=>FISC.includes(x.t))&&((b.ver&&b.ver.USS)||b.p||[]).some(x=>FISC.includes(x.t))&&G.n.q-(G.recon==null?-9:G.recon)>=4&&!(ld.lead===0&&G.act&&G.act["r"+b.id]===0)};
function lineOf(b,ch,need){return ch!=="USS"||b.clo?{n:need,fil:0,t:`${need} needed`}:reconOK(b)?{n:need,fil:0,rec:1,t:`${need} needed through reconciliation, otherwise 60`}:{n:60,fil:1,t:"60 needed to end a filibuster"}}
// whether a commitment survives a change to the text (amend() uses the same test, so the count shown first is the count the change leaves)
const cmtDrops=(b,P,Q,k,mid)=>{if(!(b.cmt[k]>0&&k!=mid&&dist(b,P,Q)>.25))return false;const m=who(+k),t=m&&chType(m);return!(t=="keeper"&&dist(b,P,Q)<=.5)};
function fixAfter(b,Q,m){const P=b.ver[b.ch]||b.p,c={...b.cmt};for(const k of Object.keys(c))if(cmtDrops(b,P,Q,k,m&&m.id))delete c[k];const z={...b,cmt:c,am:(b.am||0)+1/* a sponsor may stop voting for a bill that is no longer the one they filed (asFiled) */,ver:{...b.ver,[b.ch]:Q}};if(m&&!(c[m.id]>0)){const v=V(m,bv(z,Q));if(exLv()?v>lobbyBar(m):v>.05||v>-.1&&m.rel>25)c[m.id]=1}return whipN(z,b.ch)}
// what a change to the text does to the whole chamber, not only to the member asking for it: shown on the button before it is chosen
function fixCount(b,Q,m){const w=whipN(b,b.ch),x=fixAfter(b,Q,m),d=x.yf-w.yf,ln=lineOf({...b,ver:{...b.ver,[b.ch]:Q}},b.ch,x.need);return`${CHN[b.ch]} count: ${x.yf===w.yf?`stays at ${w.yf} Yea`:`${w.yf} Yea now, ${x.yf} after`}${d<=-10&&x.yf<ln.n?". This loses the bill more votes than it wins":""} (${x.u} undecided; ${ln.t}).`}
function objOf(m,b,P){const bb=bv(b,P),parts=[],v=V(m,bb,parts),neg=parts.filter(p=>p[1]<-.1&&p[0]!="ideo"&&p[0]!="noise").sort((a,c)=>a[1]-c[1])[0];
 let k="ideo",txt=chObjTxt(m,bb.i<m.ideo,(b.id||0)+.5);if(neg){const key=neg[0];k=key.split(":")[0];const L=key=="split"?null:vxObj(m,key);txt=L?L[(L.indexOf(vxPick(L,m,(b.id||0)+.5))+vxAsks(m,b))%L.length]:key=="faction"?neg[2].replace(/^their /,"My ")+".":k=="group"?neg[2].replace(/^./,c=>c.toUpperCase())+VXGROUP[chType(m)]:k=="split"?`There is something in this bill for me, but it also asks me to vote for this: ${D(splitWorst(m,P),h0())}.`:txt}
 else if(!bx(bb).iss.has(m.cat)&&m.obj.k=="safe"){k="local";txt=`There’s nothing in it for my district, where ${CATS[m.cat]} is the concern.`}
 return{mid:m.id,k,key:neg?neg[0]:(k=="local"?"issue":"ideo"),txt,v:+v.toFixed(2)}}
// what became of a bill that is no longer before anyone, for someone about to be asked for a vote on it (pure)
function billGone(bid){const b=(G.done||[]).find(x=>x.id==bid);if(!b)return"That bill is no longer before the chamber.";const how=b.st=="law"?"is already law":/veto/i.test((b.st||"")+(b.why||""))?"was vetoed":/session|expired|adjourn/i.test(b.why||"")?"died when the session ended":"failed";return`“${b.t}” ${how}, so there is no vote left to ask for.${b.st=="law"||b.sp.id!==0?"":" You can file it again from Drafting."}`}
function talk(mid,bid){const b=G.bills.find(x=>x.id==bid),m=who(mid);if(m&&!m.P&&!b){msg=billGone(bid)+` You did not take up ${m.nm}’s time.`;return render()}if(!b||!m||m.P)return;
 if(m.out){msg=m.out.how=="died"?`${m.nm} died in ${qlab(m.out.q)}.`:`${m.nm} no longer holds office.`;return render()}
 if(G.off>=1&&G.off<=2&&!(typeof lobbyOk==="function"&&lobbyOk(m,b))){msg="As an executive you do not bargain bill by bill; use the veto, orders and the budget.";return render()}
 {const c=typeof chOf=="function"?chOf(m):null;if(!c||(b.ch&&b.ch!==c)){msg=`${m.nm} does not sit in the chamber where that bill is.`;return render()}}
 if(m.rv&&m.rel<-30){msg=`${m.nm} refuses to meet you; the rivalry has to be dealt with first.`;return render()}
 G.met=G.met||{};if(G.met[m.id]==G.n.q){if(G.cv&&G.cv.mid==mid&&G.cv.bid==bid)return render();msg=`${m.nm} has already given you time this quarter and will not go over it again until next quarter.`;return render()}
 if(m.rel<30){if(G.cap<1){msg="Your schedule is full this quarter. Only people who already trust you take your calls.";return render()}G.cap--}
   G.met[m.id]=G.n.q;if(b.sp.id==0){b.att=cl((b.att||0)+.3,0,1);b.pq=G.n.q}
 const P=b.ver[b.ch]||b.p,bb=bv(b,P),parts=[],v=V(m,bb,parts),hasC=b.cmt&&b.cmt[m.id]>0,cv={mid,bid,lines:[],opts:[],v:+v.toFixed(2),q:G.n.q};
 const say=t=>cv.lines.push(t);{const hi=chOpen(m);if(chPool(m)=="new")vxNewSaid(m,hi);say(`${m.nm}: “${hi}”`)}
 if(hasC){say(`${m.nm}: “${chVoice(m,"end",b.id)}”`);cv.opts.push({id:"thanks",l:"Thank them"})}
 else if(v>.45){say(`${m.nm}: “${chVoice(m,"yes",b.id)}${m.cat&&bx(bb).iss.has(m.cat)?` It speaks to ${CATS[m.cat]}, too.`:""}”`);cv.opts.push({id:"ask",l:"Ask for a firm commitment"},{id:"thanks",l:"Just thank them"})}
 else{const o=objOf(m,b,P);{const bk=o.key=="word"&&vxBroken(m),twice=bk&&vxTold(m,"w"+bk.id),own=["word","sponsor","fiscal"].includes(o.key)&&!twice,L=o.key=="split"?null:own?vxObj(m,o.key):o.k!="local"&&(twice||vxObj(m,"ideo",bb.i<m.ideo).includes(o.txt))&&vxObj(m,"ideo",bb.i<m.ideo),n=m.vxb&&m.vxb[0]===b.id&&m.vxb[1]<G.n.q?(m.vxb[3]||0)+1:0,D=n&&(b.am||0)>m.vxb[2]?1:0; // asked about the same bill again: they say so, and give the same reason in other words (voices.js vxStill)
   if(D)o.txt=vxTurn(m,"same1",VXSAME[chType(m)][1],b.id);else if(n){o.txt=vxStill(m,b,o,bb.i<m.ideo,n,v>.05);cv.again=n}else if(L){if(own&&bk)vxTell(m,"w"+bk.id)/* a broken promise is thrown at the player once, not at every meeting */;o.txt=vxTurn(m,"o:"+(own?o.key:bb.i<m.ideo?"L":"R"),L,b.id)}m.vxb=[b.id,G.n.q,b.am||0,n]}const fx=fixesFor(m,b,P,o.key);cv.obj=o;
  if(!fx.length||!fx.some(f=>f.ok)&&v<-.5){say(`${m.nm}: “${v>.05&&o.key=="ideo"&&!cv.again?chVoice(m,"lean",b.id):o.txt+(cv.again>1||cv.again&&v>.05?"":" "+chVoice(m,v>.05?"lean":"no",b.id))}”`);/* somebody who leans Yea is not asked to keep quiet about a no they never gave */cv.opts.push(v>.05?{id:"thanks",l:"Thank them for hearing you out"}:{id:"soft",l:"Ask them not to work against it"},{id:"leave",l:"Leave it there"});cv.fx=[]}
  else{const best=fx.find(f=>f.ok)||fx[0];say(`${m.nm}: “${o.txt}${best.ok?" "+chVoice(m,"fix")(inQ(best.a.d).replace(/[.]+$/,"").replace(/^(A|Eligibility)\b/,c=>c.toLowerCase()),`${(cmte(b.ch,b.cm)||{}).chair==m.id&&b.st=="committee"&&!b.hd&&!b.hn?"put it on the schedule":"vote yes"}`):cv.again>1?"":" "+chVoice(m,"far")(inQ(best.a.d).replace(/[.]+$/,"").replace(/^(A|Eligibility)\b/,c=>c.toLowerCase()))}”`);
   cv.fx=fx.slice(0,6).map(f=>({id:f.a.id,l:f.a.l,d:f.a.d,ok:f.ok,gain:f.gain,n:fixCount(b,f.a.fn(P),m)}));
   const tr=tradeFor(m),pr=tr?null:tradePress(m);cv.tr=tr?{b:tr.id,t:tr.t}:null;cv.pr=pr?{b:pr.b.id,t:pr.b.t,aid:pr.a.id}:null;if(!tr&&!pr&&tradeStuck(m))say(`${m.nm}: “I would trade votes, but my own bill is stuck in committee and nothing you could vote on would help it until the chair moves it.”`);
   cv.opts.push(...(best.ok?[{id:"fix:"+best.a.id,l:`Accept: ${best.a.l}`,n:fixCount(b,best.a.fn(P),m)}]:[]),{id:"counter",l:"Counteroffer…"},...(pr?[{id:"tradepress",l:`Trade: change their “${pr.b.t}” and back it if they back yours`,n:`To satisfy Chair ${pr.chair.nm}: ${pr.a.d.replace(/[.]+$/,"").replace(/^./,c=>c.toLowerCase())}.`}]:[]),...(tr?[{id:"trade",l:exLv()?`Promise to sign their “${tr.t}” if they back yours`:`Trade: back their “${tr.t}” if they back yours`}]:[]),{id:"leave",l:"Leave it there"})}}
 if(handOverOK(b,m,v))cv.opts.push({id:"handover",l:`Ask ${m.nm} (${m.p}) to sponsor it`,n:`Then Chair ${who(cmte(b.ch,b.cm).chair).nm} will hear it. You stay a co-sponsor; the new sponsor gets the credit.`});
 {const fv=favorOf(m);if(fv&&!hasC){const owed=dealWhy(fv.t.replace(/^return the favor for /,""));
  if(v>-.9){cv.lines.push(`${m.nm}: “I still owe you for ${owed}.”`);cv.opts.unshift({id:"callfav",l:"Call in the favor they owe you"})}
  else cv.lines.push(`${m.nm}: “I still owe you for ${owed}, but I could not vote for this bill even to settle it. Save the favor for another one.”`)}}
 {const cx=ctxLines(m,b,bb);if(cx.length)cv.lines.splice(1,0,`${m.nm}: “${cx.join(" ")}”`)}
 chTalk(cv,m,b,v);G.cv=cv;render();const am=typeof appMain=="function"?appMain():null;if(am)am.scrollTop=0;else if(typeof scrollTo=="function")scrollTo(0,0)}
// A bill whose committee chair has refused a hearing cannot reach any vote, so a promise about the floor vote on it can never be tested.
// It is judged on the chair's own test (chairOK), not only on a refusal already recorded: the chair has not yet said no to a bill they will never hear.
const bottled=b=>{if(b.st!="committee"||b.hd||b.hn)return false;if((b.hs||0)>0)return true;
 if(b.pass&&b.pass[b.org]&&b.ch!=b.org)return false;const C=cmte(b.ch,b.cm),chair=C&&who(C.chair);return !!chair&&!chair.P&&!chairOK(chair,b,0)};
// A trade is only worth making over a bill the player could actually vote on, or sign, and that can still reach a vote. The partner's best such bill is chosen
// (on the calendar before in committee); a legislator in another chamber, or one whose only bills are bottled up, offers no trade.
function tradeFor(m){const xs=!!exLv(),mine=ch=>xs||members(ch).some(y=>y.P),rank=b=>b.st=="calendar"?(b.sched?0:1):b.st=="conference"||b.st=="exec"?(xs?1:9):b.hd||b.hn?2:3;
 return G.bills.filter(x=>x.sp.id==m.id&&x.st!="dead"&&x.st!="law"&&!bottled(x)&&rank(x)<9&&mine(x.ch)).sort((a,c)=>rank(a)-rank(c)||a.id-c.id)[0]}
// When a partner's only bill is bottled up, the player can still trade by reshaping that bill: the first amendment (smallest change) that the chair would accept
// and the sponsor can live with. It goes through the ordinary amendment machinery (amend/amendOpts/V/chairOK), so no promise is a flat bonus: the text really changes.
function tradePress(m){if(exLv())return null;
 for(const x of G.bills){if(x.sp.id!=m.id||!bottled(x)||!members(x.ch).some(y=>y.P))continue;
  const C=cmte(x.ch,x.cm),chair=C&&who(C.chair);if(!chair||chair.P)continue;const P=x.ver[x.ch]||x.p;let best=null;
  for(const a of amendOpts(x,P)){const Q=a.fn(P),tmp={...x,ver:{...x.ver,[x.ch]:Q}};
   if(!chairOK(chair,tmp,0)||V(m,bv(x,Q))<=.05)continue;const cost=dist(x,P,Q);if(!best||cost<best.cost)best={a,cost}}
  if(best)return{b:x,chair,a:best.a}}
 return null}
const favorOf=m=>(G.dl||[]).find(d=>d.st=="open"&&d.k=="favor"&&d.by=="them"&&d.mid==m.id)||null;
// The first time a chair refuses a hearing on the player's own bill, the player is told in the inbox: who, why (the chair's own objection to the text, and party), how long the bill has, and a way to act.
function chairNote(b,chair,C){if(G.off<0||!chair||chair.P)return null;const P=b.ver[b.ch]||b.p,o=objOf(chair,b,P);
 const why=[o&&o.txt?`Their objection: “${o.txt}”`:"",chair.p!=G.me.p?`${chair.nm} belongs to the other party, which makes a chair less willing to move your bill.`:""].filter(Boolean).join(" ");
 return post("chair",{key:"ch"+b.id,mid:chair.id,bill:b.id,ch:b.ch,t:`Chair ${chair.nm} will not schedule “${b.t}”`,
  body:`${chair.nm} (${chair.p}), chair of the ${C.nm} Committee, has declined to hold a hearing on your ${b.t}. ${why} Until the chair acts the bill cannot reach a vote, and it dies ${dieSay(b,dieIn(b))}.`,
  why:"A chair weighs what the bill does, the relationship and the bill's momentum. Meet the chair, or change the bill to answer the objection.",dl:3,opts:[{id:"talk",l:"Meet the chair"},{id:"ok",l:"Noted"}]})}
function idleNote(b,chair,C){if(G.off<0||!chair||chair.P)return null;const left=dieIn(b);
 return post("chair",{key:"ci"+b.id,mid:chair.id,bill:b.id,ch:b.ch,t:`“${b.t}” is waiting in committee`,
  body:`Chair ${chair.nm} (${chair.p}) of the ${C.nm} Committee has not scheduled your ${b.t}. Nobody has pressed for it lately, so it sits behind the chair's own priorities. It dies in ${left} quarter${left==1?"":"s"} when the ${sessName(b)} ends if it has still not had a hearing.`,
  why:"A chair schedules the bills members are asking about. Meeting the chair or the committee's members keeps yours in view.",dl:3,opts:[{id:"talk",l:"Meet the chair"},{id:"ok",l:"Noted"}]})}
// Last-chance notice: a committee bill dies after nine quarters, and the player must hear of it while three quarters are left, whatever the cause.
function dyingNote(b,chair,C){if(G.off<0||!chair||chair.P||b.st!="committee")return null;const left=dieIn(b),
  why=!b.hn?(b.hs?`Chair ${chair.nm} (${chair.p}) has declined to schedule a hearing${b.sp.p!=chair.p?" on an opposing party’s bill":""}`:`Chair ${chair.nm} (${chair.p}) has not scheduled a hearing`):`The ${C.nm} Committee has held its hearing, but Chair ${chair.nm} (${chair.p}) has not called a markup`;
 b.dn=G.n.q;
 return post("chair",{key:"cx"+b.id,mid:chair.id,bill:b.id,ch:b.ch,t:`“${b.t}” will die in committee`,
  body:`${why}. Your ${b.t} dies in ${left} quarter${left==1?"":"s"}${b.hn?"":" when the "+sessName(b)+" ends"} if it is still in the ${C.nm} Committee, and a bill that dies must be filed again from the start.`,
  why:"Meeting the chair, winning members of the committee, or amending the bill toward what the chair will accept are the ways to keep it alive.",dl:3,opts:[{id:"talk",l:"Meet the chair"},{id:"ok",l:"Noted"}],pri:2})}
function calendarNote(b){if(G.off<0||b.sp.id!==0||b.req)return null;if(typeof fbOwn=="function"&&fbOwn(b))return null;const L=who(G.ld[b.ch].lead);if(!L||L.P)return null;
 return post("chair",{key:"cc"+b.id,mid:L.id,bill:b.id,ch:b.ch,t:`“${b.t}” is waiting for a floor vote`,
  body:`${L.nm} (${L.p}), who sets the ${CHN[b.ch]} floor calendar, has not scheduled your ${b.t}. Nobody has pressed for it lately, so it sits behind the leader's own priorities. It dies ${dieSay(b,floorLeft(b))}.`,
  why:"The leader schedules the bills members are asking about, and a meeting costs only a schedule slot. A leader who is against the bill will still not schedule it; the meeting tells you.",dl:3,opts:[{id:"talk",l:`Meet ${L.nm}`},{id:"ok",l:"Noted"}]})}
function tradeStuck(m){return G.bills.some(x=>x.sp.id==m.id&&x.st!="dead"&&x.st!="law"&&bottled(x))}
function amend(b,aid,by,mid){const ch=b.ch,P=b.ver[ch]||b.p,a=amendOpts(b,P).find(x=>x.id==aid);if(!a)return null;const Q=a.fn(P);b.ver[ch]=Q;b.am=(b.am||0)+1;
 for(const k of Object.keys(b.cmt||{}))if(cmtDrops(b,P,Q,k,mid))delete b.cmt[k] // someone who keeps their word stands by it through all but a rewrite
 log(b,ch,"amend",`${by} amendment: ${a.d}`);if(b.sp.id==0){b.att=cl((b.att||0)+.25,0,1);b.pq=G.n.q}
 // a promise of a signature was made on the text as it stood: a substantial rewrite releases the executive from it
 for(const d of G.dl||[])if(d.st=="open"&&d.k=="sign"&&d.bill==b.id&&dist(b,P,Q)>.12){d.st="void";d.end=G.n.q;d.why="The bill changed after the promise."}
 return a}
function cvAct(oid,arg){const cv=G.cv;if(!cv)return;const b=G.bills.find(x=>x.id==cv.bid),m=who(cv.mid);if(!b||!m){G.cv=null;return render()}
 const say=t=>cv.lines.push(t),P=()=>b.ver[b.ch]||b.p;
 if(!cv.opts.length&&oid!="leave")return render(); // a finished conversation cannot be replayed for free relationship gains
 if(oid=="ask"||["trade","tradepress","ch:owe","ch:cause","ch:hold"].includes(oid)){const t=vxMoment(m,oid=="ask"?"ask":"give");if(t)say(`${m.nm}: “${t}”`)}
 if(chAct(oid,cv,m,b)){chAfter(cv,m,b);return render()} // temperament: what a promise costs and how pressure lands (character.js)
 if(oid=="thanks"){remember(m,"help",1,"you thanked them for working with you",b.id);say("You: “Thank you. I appreciate it.”");say(`${m.nm}: “${chVoice(m,"thx",b.id)}”`);cv.opts=[]}
 else if(oid=="soft"){const ok=hn(m.id,b.id+7)<.35+.004*m.rel;remember(m,"slight",ok?0:-1,ok?"":"you kept pushing after they said no",b.id);say("You: “Then at least do not work against it.”");say(`${m.nm}: “${chVoice(m,ok?"softY":"softN",b.id)}”`);cv.opts=[]}
 else if(oid=="leave"){G.cv=null}
 else if(oid=="counter"){cv.pick=1;cv.opts=[{id:"back",l:"Back"}]}
 else if(oid=="back"){cv.pick=0;cv.opts=[{id:"counter",l:"Counteroffer…"},{id:"leave",l:"Leave it there"}]}
 else if(oid.startsWith("fix:")||oid=="offer"){const aid=oid=="offer"?arg:oid.slice(4),a=amendOpts(b,P()).find(x=>x.id==aid);if(!a){say("(That change no longer applies.)");return render()}
  const v1=V(m,bv(b,a.fn(P())));if(v1>.05||(v1>-.1&&m.rel>25)){amend(b,aid,`Negotiated with ${m.nm}:`,m.id);b.cmt=b.cmt||{};b.cmt[m.id]=1;mkDeal({k:"vote",by:"them",mid:m.id,bill:b.id,t:b.t,why:a.d});
   say(`You: “${inQ(a.d)}”`);say(`${m.nm}: “${chVoice(m,"word",b.id)}”`);remember(m,"help",4,`worked out a compromise on your ${b.t} (${a.l})`,b.id);cv.opts=[];cv.pick=0;if(b.cm&&!b.hn&&G.cm[b.ch]&&cmte(b.ch,b.cm).chair==m.id){b.hs=0;log(b,b.ch,"hearing",`Chair ${m.nm} agreed, after meeting you, to give the bill a hearing.`)}digest(`Deal with ${m.nm}: ${a.d}`)}
  else{say(`You: “${a.l}.”`);say(`${m.nm}: “${chVoice(m,"half",b.id)} ${objOf(m,b,a.fn(P())).txt}”`);cv.pick=1;remember(m,"slight",-.5,"turned down a half-measure",b.id)}}
 else if(oid=="handover"){if(!handOverOK(b,m,V(m,bv(b,P()))))say(`${m.nm}: “I cannot take this one.”`);else{handOver(b,m);say(`You: “The chair will not hear it from me. Would you carry it? I will stay on as a co-sponsor.”`);say(`${m.nm}: “I will put my name on it. Do not expect me to give it back.”`)}cv.opts=[]}
 else if(oid=="callfav"){const fv=favorOf(m),need=V(m,bv(b,P()));
  if(fv&&need>-.9){b.cmt=b.cmt||{};b.cmt[m.id]=1;mkDeal({k:"vote",by:"them",mid:m.id,bill:b.id,t:b.t,why:"they repaid a favor"});closeDeal(fv,true,`they repaid it with a commitment on ${b.t}`);say(`You: “I am calling in what you owe me. I need your vote on this.”`);say(`${m.nm}: “A debt is a debt. You have my vote.”`);remember(m,"kept",2,`repaid a favor with a commitment on your ${b.t}`,b.id)}
  else if(fv)say(`${m.nm}: “I owe you, and you know it, but I cannot vote for this bill even so. Ask me for something else.”`);cv.opts=[]}
 else if(oid=="tradepress"){const pr=tradePress(m);if(pr){const tb=pr.b;amend(tb,pr.a.id,`Reshaped for Chair ${pr.chair.nm} at ${m.nm}’s request:`,m.id);tb.hs=0;/* the chair looks at the new text afresh */
   mkDeal({k:"trade",by:"me",mid:m.id,bill:tb.id,t:`vote for ${tb.t}`,side:1});remember(m,"help",3,`you worked their ${tb.t} past the chair’s objection and promised your vote`,tb.id);
   say(`You: “Accept the chair’s change and the bill gets its hearing: ${pr.a.d.replace(/[.]+$/,"").replace(/^./,c=>c.toLowerCase())}. I’ll vote for it.”`);
   const need=V(m,bv(b,P()));if(need>-.9){b.cmt=b.cmt||{};b.cmt[m.id]=1;mkDeal({k:"vote",by:"them",mid:m.id,bill:b.id,t:b.t});say(`${m.nm}: “Then you have my vote.”`)}else say(`${m.nm}: “That helps my bill, but I still can’t vote for yours.”`)}cv.opts=[]}
 else if(oid=="trade"){const tb=tradeFor(m),xs=!!exLv();if(tb){const offered=mkDeal(xs?{k:"sign",by:"me",mid:m.id,bill:tb.id,t:`sign ${tb.t}`}:{k:"trade",by:"me",mid:m.id,bill:tb.id,t:`vote for ${tb.t}`,side:1});b.cmt=b.cmt||{};
   const need=V(m,bv(b,P())),bar=xs&&typeof pmBar=="function"?pmBar(m,tb):-.9;if(need>bar){b.cmt[m.id]=1;mkDeal({k:"vote",by:"them",mid:m.id,bill:b.id,t:b.t});if(xs&&typeof pmHeard=="function")pmHeard(tb);say(xs?`You: “If it reaches my desk, I will sign your ${tb.t}.”`:`You: “I’ll back your ${tb.t}.”`);say(`${m.nm}: “Then you have my vote.”`);remember(m,"help",3,xs?"promised to sign their bill in return for their support":"struck a vote trade with you",b.id)}else{say(`${m.nm}: “${need>-.9&&bar>-.9?"That is not enough for this one. "+(pmOpen(tb).length?"You have promised your signature to others already, and I know what one is worth now.":"My vote on this bill would cost me more than your signature is worth."):"I appreciate it, but I can’t vote for this bill even so."}”`);offered.st="void";offered.end=G.n.q;offered.why="The other member declined the proposed trade."}}cv.opts=[]}
 if(oid!="thanks")chAfter(cv,m,b);render()}
// ---- hearings: witnesses, testimony, objections
function evidence(b,V0){if(b.ev)return b.ev;const h=h0();let ev={du:0,dpov:0,dh:0,have:0};
 try{const{A,B}=proj(h,V0,0,b.t);ev={du:B.u-A.u,dpov:B.pov-A.pov,dh:B.h-A.h,have:1}}catch(e){}ev.good=ev.du<-.05||ev.dpov<-.1||ev.dh<-.02;ev.bad=ev.du>.05||ev.dpov>.1||ev.dh>.02;return ev}
// What a constituent tells a hearing, by the concern they wrote to the office about.
const WITSAY={edu:"Describes what the local schools go without",hlt:"Describes what one illness did to the household budget",inf:"Describes what bad roads and old pipes cost them each month",wel:"Describes the weeks when the paycheck runs out before the month does",hou:"Describes how much of each paycheck goes to rent"};
function witCands(b,V0){const bb=bv(b,V0),x=bx(bb),ev=evidence(b,V0),w=[],net=stat(h0(),V0);
 for(const[g,nm]of GROUPS){const st=x.gs[g];if(Math.abs(st)<.35)continue;const side=st>0?1:-1,sup=side>0?ev.good:ev.bad,t=x.bad[g]||"the bill";
  w.push({id:"g:"+g,nm,g,side,kind:"group",pow:+(.5*(sup?1.25:.55)).toFixed(2),sup:sup?"backed by the projections":ev.have?"claims the projections do not support":"unverified",
   say:side>0?`Supports it because of ${t}${sup?`, pointing to the state’s own projections`:""}.`:`Opposes ${t}, warning of harm${sup?" that the projections partly bear out":" the projections do not show"}.`})}
 w.push({id:"lbo",nm:"Legislative Budget Office",kind:"expert",side:0,pow:.8,sup:"nonpartisan",say:`Scores the bill at a net ${net>0?"cost":"gain"} of ${Math.abs(net)<1?"less than $1":"$"+Math.abs(Math.round(net))} per person a year (${f1(Math.abs(net)/rev(h0())*100)}% of revenue); ${net>0?"the net cost must come from the reserve or cuts":"it raises more than it spends"}.`});
 if(ev.have)w.push({id:"eco",nm:"State economists",kind:"expert",side:ev.good&&!ev.bad?1:ev.bad&&!ev.good?-1:0,pow:.9,sup:"nonpartisan",say:[ev.du,ev.dpov,ev.dh*1].every(x=>Math.abs(x)<.05)?"Expect no change you could measure in jobs, poverty or housing costs within two years.":`Project over two years: unemployment ${sg(ev.du)} points, poverty ${sg(ev.dpov)} points, housing cost ratio ${sg(ev.dh*1)}.`});
 const c=(G.con||[]).find(k=>x.iss.has(k.iss));if(c)w.push({id:"c:"+c.id,nm:`${c.nm}, ${c.job} from ${c.town}`,kind:"resident",side:1,pow:.55,sup:"personal story",iss:c.iss,say:`${WITSAY[c.iss]||"Tells the committee how this has touched their life"}, and asks for a Yea.`});
 return w}
function holdHearing(b,V0,C,M,chair,waive){const cands=witCands(b,V0),by=id=>cands.find(w=>w.id==id);let pick=(b.wit||[]).map(by).filter(Boolean).slice(0,3),staff=0;
 if(!pick.length){staff=1;const f=cands.filter(w=>w.side>0).sort((p,q)=>q.pow-p.pow)[0],e=cands.find(w=>w.id=="lbo"),a=cands.filter(w=>w.side<0).sort((p,q)=>q.pow-p.pow)[0];pick=[f,e,a].filter(Boolean)}
 const cv=vote(chair,bv(b,V0)),opp=cands.filter(w=>(cv<0?w.side<0:w.side>0)&&!pick.includes(w)).sort((p,q)=>q.pow-p.pow)[0];if(opp)pick.push({...opp,byChair:1});
 const tst={};for(const m of M){let t=0;for(const w of pick)t+=w.side*w.pow*(.1+.2*((w.g&&(m.ties||{})[w.g])||0)+(w.iss&&m.cat==w.iss?.12:0));tst[m.id]=+cl(t,-.45,.45).toFixed(2)}
 b.tst=Object.assign(b.tst||{},tst);const bb=bv(b,V0),objs=[];
 for(const m of M){if(m.P)continue;const v=V(m,bb);if(v<.15&&objs.length<8){const o=objOf(m,b,V0);if(o.k!="ideo"||objs.length<3)objs.push(o)}}
 const seen=new Set(),top=objs.filter(o=>{const k=o.k+o.txt;if(seen.has(k))return false;seen.add(k);return true}).slice(0,4);b.obj=top;
 b.hr={q:dt(),c:C.nm,wit:pick.map(w=>({nm:w.nm,side:w.side,say:w.say,sup:w.sup,ch:w.byChair?1:0})),obj:top.map(o=>({nm:nmOf(o.mid),fac:FNAME((who(o.mid)||{}).fac),txt:o.txt})),staff};
 const yc=cntN(M,b,V0),ybT=`${yc.yf} of ${M.length} members lean Yea${yc.u?` and ${yc.u} ${yc.u>1?"are":"is"} undecided`:""}`;
 log(b,b.ch,"hearing",waive?`Hearing waived: the ${CHN[b.org]} already passed it.`:`Hearing before the ${C.nm} Committee (Chair ${chair.nm}). Witnesses: ${pick.map(w=>`${w.nm} (${w.side>0?"for":w.side<0?"against":"neutral"})`).join("; ")}. ${top.length?`Objections: ${top.map(o=>`${nmOf(o.mid)} — “${o.txt}”`).join(" ")} `:""}After testimony ${ybT}.`);
 if(b.sp.id==0){const first=top[0],fm=first?who(first.mid):null;
  post("obj",{key:"obj"+b.id,bill:b.id,t:`${top.length?"Objections to":"No objections to"} your ${b.t}`,body:top.length?`After the hearing, ${top.length} member${top.length>1?"s":""} voiced specific objections. ${fm?`${fm.nm} (${fm.p}) said: “${first.txt}” `:""}On the committee, ${ybT}.`:`No member recorded an objection. On the committee, ${ybT}.`,nt:!top.length&&!yc.u&&yc.yf>=M.length*.75?1:0,/* nothing to answer */why:top.length?"Markup is next. Members who object can be won over with concrete changes, or you can go in with the votes you have.":"Markup is next. You can still work on the members who are not leaning Yea, or go in with the votes you have.",dl:1,opts:[{id:"go",l:"Work the bill"},{id:"ok",l:"Proceed to markup"}]})}}
// ---- negotiation helpers used when an amendment hits committee: compromise by the committee itself
function compromise(b,V0,M,need){let P=V0,names=[];for(let k=0;k<2;k++){const base=yesN(M,b,P);if(base>=need)break;let best=null;
  for(const a of amendOpts(b,P)){const Q=a.fn(P),n=yesN(M,b,Q);if(n>base&&(!best||n>best.n||n==best.n&&dist(b,P,Q)<best.d))best={a,Q,n,d:dist(b,P,Q)}}
  if(!best)break;const bb0=bv(b,P),bb1=bv(b,best.Q),flip=M.filter(m=>!m.P&&V(m,bb0)<=0&&V(m,bb1)>0).sort((p,q)=>q.amb-p.amb)[0]||M[0];
  names.push(`${flip.nm} (${flip.p}, ${FNAME(flip.fac)}) offered an amendment: ${best.a.d}`);P=best.Q}
 return{P,names}}
// ---- setup and upgrade of the office layer (new games and old saves)
const JOBC={wel:["home-care aide","single parent of two","retired postal worker","hotel housekeeper","grocery cashier","food-bank volunteer"],hou:["renter","landlord","restaurant owner","bank teller","line cook","roofer"],edu:["high-school teacher","community-college student","school-bus driver","school librarian","crossing guard"],hlt:["night-shift nurse","retired veteran","pharmacy clerk","dental assistant","ambulance driver"],inf:["truck driver","small-farm owner","machinist","mail carrier","electrician","delivery driver"]};
// one of these for each of the ten people who write: the draw picks a place in the list, and somebody already on the list passes it on to the next job
const jobFor=(k,x)=>{const L=JOBC[k],u=new Set((G.con||[]).map(c=>c.job)),i=Math.max(0,L.indexOf(x));for(let j=0;j<L.length;j++){const y=L[(i+j)%L.length];if(!u.has(y))return y}return Object.values(JOBC).flat().find(y=>!u.has(y))||x};
const TOWN=()=>pick(["Maple","River","Oak","Cedar","Lake","Fair","Green","Stone","Pine"])+pick(["ton","field","ville","port","burg","dale","ford"]);
// What voters care about, for every line that ranks the five issues. Three parts: the steady share of adults who call it a top priority (Pew Research Center, January 2023: health care costs 60,
// education 57, problems of poor people 47, roads, bridges and transit 42; housing 47 is worked out from the June 2026 University of Texas poll, see docs/research/issue-priorities.md), how the state stands on it,
// and the attention it gets now (G.sal, which fades). Pure: it changes nothing and never touches the vote model.
const CAREB={hlt:.60,edu:.57,wel:.47,hou:.47,inf:.42};
function voterCare(k,l){const h=h0(),D=G.ex&&G.ex.ag&&G.ex.ag[l||(G.off===2?"F":"S")],a=D&&D.find(x=>x.id===k);
 return CAREB[k]+(a?cl((62-a.perf)*.004,-.1,.12):0)+(k==="hou"?cl((h.h-5)*.04,-.1,.16):k==="wel"?cl((h.pov-11)*.02,-.08,.12):0)+cl(((G.sal||{})[k]||0)*.12,0,.36)}
const careTop=l=>Object.keys(CATS).sort((a,b)=>voterCare(b,l)-voterCare(a,l));
function issueNow(){const h=h0(),w={hou:.5+Math.max(0,h.h-4.5),wel:.5+Math.max(0,h.pov-9)*.5,edu:.7,hlt:.7,inf:.5+Math.max(0,h.u-5)*.6};for(const k in w)w[k]+=(G.sal[k]||0)*.5;let r=rnd()*Object.values(w).reduce((a,b)=>a+b,0);for(const k in w){r-=w[k];if(r<=0)return k}return"edu"}
function initOffice(){G.me=G.me||G.leg.find(m=>m.P)||G.leg[0];Object.assign(G,{pub:G.pub||[],rep:G.rep||{k:0,b:0},inbox:G.inbox||[],dl:G.dl||[],sto:G.sto||[],dig:G.dig||[],sal:G.sal||{},did:G.did||1,iid:G.iid||1,trk:G.trk||0,arch:G.arch||[],ms:G.ms||[],lov:G.lov||{},snap:G.snap||[],nlaws:G.nlaws||[]});
 G.grp=G.grp||Object.fromEntries(GROUPS.map(g=>[g[0],{rel:0}]));
 if(!G.con){G.con=[];for(let i=0;i<10;i++){const k=issueNow();G.con.push({id:i+1,nm:newName(i+1,G.home),job:jobFor(k,pick(JOBC[k])),town:TOWN(),iss:k,mood:0})}}
 for(const c of CHALL)for(const m of members(c)){if(m.P)continue;if(!m.ties){const m0=m.mem;m.mem=[];dec(m);if(m0&&m0.length)m.mem=m0}
  m.mem=(m.mem||[]).map(e=>typeof e=="string"?{q:G.n.q,k:"old",w:0,t:e,b:0}:e);if(m.mem.length)relOf(m)}
 chairGoal();G.of=1}
// ---- the inbox: only things that need a decision are posted; routine business happens by itself
const OFFK=["ask","grp","obj","vote","hear","floor","fail","sto","carry","sign","chair","vetow","con"];
function post(k,o){if(G.off<0&&OFFK.includes(k))return null;if(o.key&&G.inbox.some(i=>i.key==o.key&&i.st=="open"))return null;const it={id:G.iid++,k,q:G.n.q,due:G.n.q+(o.dl||2),st:"open",...o};for(const f in it)if(it[f]===undefined)delete it[f]; /* a save drops an empty field, so the card never holds one: a reloaded career then matches one that never quit to the letter */ if(k==="exec"&&it.l==null&&it.sub!=="cvote"&&it.sub!=="ctarg"&&typeof exLv==="function")it.l=exLv();if(!Array.isArray(it.opts)||!it.opts.length)it.opts=[{id:"ok",l:"Noted"}];if(it.why==null)it.why="";if(typeof wdPost=="function")wdPost(it);
 // A notice has nothing to decide: it is filed on arrival, kept in the history and written to the digest, and never counts as a decision waiting.
 if(o.nt){it.st="done";it.res=o.res||String(it.body||"");it.end=G.n.q;digest(`${it.t}. ${String(it.body||"").split(/(?<=[.!?])\s/)[0]}`)}
 {const q=k=="ask"&&it.st=="open"&&it.mid&&["trade","endorse","stump"].includes(it.sub)?who(it.mid):null;if(q&&!q.P)it.body=`${it.body} “${chLine(q,it.sub)}”`}
 G.inbox.push(it);if(G.inbox.length>60)G.inbox=G.inbox.filter(i=>i.st=="open").concat(G.inbox.filter(i=>i.st!="open").slice(-20));return it}
// how a constituent ends a letter: each one goes through these in turn
const CONQ=["What are you going to do about it?","Will you do anything about it?","I voted for you. What is the plan?","Who should I be calling, if not you?","I would like an answer that is not a form letter.","Has anyone in your office looked into this?","My neighbors are asking me, and I said I would ask you.","What would you tell my kids?"];
const visibleOpenItem=i=>i.st=="open"&&!(G.off<0&&OFFK.includes(i.k));
// What the player should see first: a decision that closes this quarter and costs something to miss (a signature, a vote, a Senate appointment) comes before a request, a story or a constituent letter.
// Pure; no random numbers. The same ranks order the Office decision queue (deskview.js dkQueue).
const DKRANK={exec:70,vote:65,floor:65,hear:55,obj:55,chair:50,camp:45,ask:40,run:40,sto:35,grp:30,ecn:30,carry:30,fail:25,con:10},
 deskRank=it=>(it.sub=="senapp"?78:(DKRANK[it.k]??20))+5*(it.pri||0)+((it.due-G.n.q)<=1?25:0)+(it.fu?30:0),
 inboxOrder=(a,b)=>deskRank(b)-deskRank(a)||a.due-b.due;
// A whip story about a bill nobody can vote on yet is noise: once the chair has declined a hearing, or the bill has left the floor stages, there is nothing left to whip.
const whipDead=i=>{if(!(i.k=="sto"&&/^wh/.test(i.key||"")))return false;const b=G.bills.find(x=>x.id==i.bill);return!b||!["committee","calendar"].includes(b.st)||(b.st=="committee"&&!b.hn&&!!b.hs)};
// `off` names the office a decision belongs to; an investigation also keeps its offense there (a list), which must not hide it from the desk.
const officeInboxItem=i=>visibleOpenItem(i)&&i.k!="sx"&&!whipDead(i)&&!(i.k=="vote"&&!pch())&&!(i.ch&&i.ch!==pch()&&i.k!=="carry"&&!/^fb/.test(i.sub||""))&&!(i.k=="run"&&G.off>=0)&&!(typeof i.off==="number"&&i.off!==G.off);
const openI=()=>G.inbox.filter(visibleOpenItem).sort(inboxOrder);
function expiredInvitation(it,m){
 return it.k==="ask"&&["mentee","stump","endorse"].includes(it.sub)&&(!m||m.P||m.out?.how==="died");
}
// The price of a response in schedule slots, printed on the button. "Meet the chair" is free once the chair already trusts you (talk() charges below 30).
function optL(it,o){const l=String(o.l);if(it.k=="ask"&&it.sub=="trade"&&o.id=="swap"&&!/slot\)/i.test(l))return l+" (1 slot)";if(it.k=="con"&&!it.sub){const c=G.con.find(x=>x.id==it.cid);if(o.id=="pledge"&&!/six quarters/.test(l))return l+" (a promise due in six quarters)";if(o.id=="ign"&&c)return l+(c.let?" (they had your word once)":(G.sal[c.iss]||0)>1?" (costs standing: it is a live issue here)":" (few people here ask about it)")}
 if(it.k=="grp"&&o.id=="pledge"&&!/vote\)/.test(l))return l+" (a public pledge, judged at the vote)";
 if(it.k=="con"&&o.id=="help"&&!it.sub)return`Have your office take their case (${G.stf>0?"staff time, "+omny(4):"1 slot"})`;if(/slot\)/i.test(l))return l;
 if(o.id==="talk"&&it.k!=="exec"&&it.mid&&it.bill){const m=who(it.mid);if(m&&!m.P&&m.rel<30&&(G.met||{})[m.id]!==G.n.q)return l+" (1 slot)"}
 return l}
function slotInvitation(it){
 return it.k==="ask"&&["mentee","stump","summit","deleg"].includes(it.sub);
}
// A compromise applies only to the live Senate text and the proposal the
// player actually received; a replacement or dead bill cannot be amended.
function clotureOfferClosed(it,b){if(it.k!=="floor"||it.sub!=="clot")return false;
 const d=b?.cdoffer;return !b||!G.bills.includes(b)||b.ch!=="USS"||b.st!=="calendar"||b.clo||b.cdeal||b.sp?.id!==0||!d||
  (it.attempt!=null&&it.attempt!==d.attempt)||(d.base!=null&&d.base!==JSON.stringify(b.ver?.[b.ch]||b.p))}
function inboxAct(id,oid,actor,quote){const it=G.inbox.find(i=>i.id==id);if(!it||it.st!="open")return;const m=it.mid?who(it.mid):null,b=it.bill?(G.bills.find(x=>x.id==it.bill)||G.done.find(x=>x.id==it.bill)||(G.arch||[]).find(x=>x.id==it.bill)):null;let res="";
 if(oid==="bill"&&it.k!=="sx"/* a story's own "bill" answer opens the drafting desk (stories.js) */){if(b&&G.bills.includes(b)){tab="Legislature";CHV=b.ch;G.foc=b.id;return render()}if(b){tab="Laws";return render()}return}
 const done=t=>{it.st="done";it.res=t||res;it.end=G.n.q};
 if(it.sub==="rsfav"){rsFavor(it,oid,m,done);if(it.st==="done"){msg=it.res;render()}return}
 const pending=b&&G.bills.includes(b)&&["committee","calendar","conference"].includes(b.st);
 if(it.sub=="gut"&&/^gut(obj|drop|ok)$/.test(oid)){done(gutAct(it,oid));msg=it.res;return render()}
 if(it.sub=="fbam"&&typeof fbAmendAct=="function"&&(oid=="fbyes"||oid=="fbno")){done(pending?fbAmendAct(it,oid):"The committee has already acted on that bill.");msg=it.res;return render()}
 if(typeof mcAct=="function"&&it.sub=="mccarry"&&MCOPS.has(oid)){done(mcAct(it,oid));msg=it.res;return render()}
 if(typeof mfAct=="function"&&it.sub=="mfold"&&MCOPS.has(oid)){done(mfAct(it,oid));msg=it.res;return render()}
 if(typeof mhAct=="function"&&it.sub=="mhear"&&MCOPS.has(oid)){done(mhAct(it,oid));msg=it.res;return render()}
 if(typeof ltAct=="function"&&/^lt/.test(it.sub||"")&&(LTOPS.has(oid)||/^ltb\d+$/.test(oid))){done(ltAct(it,oid));msg=it.res;return render()}
 if(typeof fbAct=="function"&&/^fb/.test(it.sub||"")&&FBOPS.has(oid)){done(fbAct(it,oid));msg=it.res;return render()}
 if(it.sub=="fbd"&&/^[ts]\d+$/.test(oid)){const bb=G.bills.find(x=>x.id==+oid.slice(1));if(!bb||!FBL[bb.id]){done("That bill is no longer in the other chamber.");msg=it.res;return render()}
  if(oid[0]=="t"){it.st="done";it.res="You went to speak with a member.";tab="Legislature";CHV=bb.ch;G.foc=bb.id;return talk(FBL[bb.id].mid,bb.id)}
  it.st="done";it.res="You asked the executive’s office what it would take.";tab="Legislature";CHV=bb.ch;G.foc=bb.id;return signAsk(bb.id)}
 if((it.sub=="fb"||it.sub=="fbd")&&oid=="ok"){done("Noted. The card returns when a bill reaches its next stage.");msg=it.res;return render()}
 if(false&&it.sub=="fb"&&oid=="ok"){done("Noted. The card returns when the bill reaches its next stage.");msg=it.res;return render()}
 if(clotureOfferClosed(it,b)){done("That cloture compromise is no longer available.");msg=it.res;return render()}
 if((it.k==="vote"&&(!pending||b.st!=="calendar"||pch()!==b.ch||it.ch&&it.ch!==b.ch))||
    (it.k==="ask"&&it.sub==="trade"&&(!pending||!m||m.P||m.out?.how==="died"||pch()!==b.ch||it.ch&&it.ch!==b.ch))||
    (it.k==="grp"&&(!pending||!G.grp[it.g]||pch()!==b.ch||it.ch&&it.ch!==b.ch))){
  done("This legislative decision is no longer available.");msg=it.res;return render()}
 if(it.k=="sx"){return sxInbox(it,oid,done,actor,quote)}
 if(it.sub=="hello"||it.sub=="gap"){(it.sub=="gap"?dlGapAct:dlHelloAct)(it,oid,m,b,done);if(it.st=="done")msg=it.res;return render()}
 if(it.k=="bye"){gbAct(it,oid,m,done);if(it.st=="done")msg=it.res;return render()}
 if(it.k=="priv"){cnAct(it,oid,m,done);if(it.st=="done")msg=it.res;return render()}
 if(it.k=="high"){hoAct(it,oid,m,done);if(it.st=="done")msg=it.res;return render()}
 if(it.sub=="waver"){chWaverAct(it,oid,m,b,done);if(it.st=="done")msg=it.res;return render()}
 if(oid=="signask"&&b){it.st="done";it.res="You asked the executive’s office what it would take.";tab="Legislature";CHV=b.ch;G.foc=b.id;return signAsk(b.id)}
 if(oid=="talk"&&b&&it.mid&&who(it.mid)){it.st="done";it.res=`You went to speak with ${who(it.mid).nm}.`;tab="Legislature";CHV=b.ch;G.foc=b.id;return talk(it.mid,b.id)}
 if(oid=="go"){if(it.sub!=="bud"){it.st="done";it.res="You took it up."}else if(typeof xgBudgetShow==="function")xgBudgetShow();/* the budget reminder stays until the budget is settled */if(it.tab){tab=it.tab;return render()}if(b){tab="Legislature";CHV=b.ch;G.foc=b.id}render();if(b&&it.k==="hear"&&typeof dfShow==="function")dfShow(".wit-pick");return}
 if(it.k=="hear"){if(oid=="staff"){const hb=G.bills.find(x=>x.id==it.bill);if(hb)hb.wst=1;done("Your staff will choose witnesses.")}}
 else if(it.k=="carry")done(carryAct(it,oid))
 else if(it.k=="sign")done(signAct(it,oid))
 else if(it.k=="obj"||it.k=="floor"){
  if(it.sub=="clot"&&b&&b.cdoffer&&b.ch=="USS"){const d=b.cdoffer;b.cdoffer=null;
   if(oid=="take"){b.ver.USS=d.P.map(p=>({...p}));b.cdeal=1;if(gutted(b,d.P))b.gc=1;log(b,"USS","cloture",`You accepted an amendment to win cloture: ${d.names.join("; ")}.`.replace(/\.\.$/,"."));pub("floor",.4,`You amended your ${b.t} to break a filibuster`);done("You accepted the amendment. The Senate can vote on the revised bill.")}
   else{b.cdeal=-1;done("You held your text. The filibuster stands.")}}
  else if(it.k=="obj"){
   const w=b&&["committee","calendar"].includes(b.st)?(()=>{try{return whipN(b,b.ch)}catch(e){return null}})():null;
   done(w?`The chair takes the bill to markup next quarter. Your count stands at ${w.yf} Yeas and ${w.u} undecided; ${w.need} are needed. Objecting members can still be won over by concrete changes.`:"The chair takes the bill to markup next quarter. Objecting members can still be won over by concrete changes.");msg=it.res}
  else if(it.k=="floor"){done("You let it ride. The vote is held when you advance time; the count on the floor is the one you leave it with.");msg=it.res}
  else {done("Noted.");msg="Noted on your record."}}
 else if(it.k=="vote"){if(!pch()){done("You do not sit in that chamber, so there is no vote to cast.");msg=it.res;render();return}if(oid=="y"||oid=="n"||oid=="p")G.act["v"+it.bill]=oid=="y"?1:oid=="p"?2:0;done(oid=="auto"?(typeof myPledge=="function"&&myPledge(G.bills.find(x=>x.id==it.bill)||{})?"You left it to your own judgment, and your promise on this bill stands.":"You left it to your own judgment."):`You decided to vote ${oid=="y"?"Yea":oid=="p"?"Present":"Nay"}.`)}
 else if(it.k=="ask"&&it.sub=="senapp"){senAppDo(it,oid);msg=it.res;return render()}
 else if(it.k=="ask"){
  if(expiredInvitation(it,m)){done("That invitation is no longer available.");msg=it.res;return render()}
  if(slotInvitation(it)){
   // Check capacity before initializing relationship data or starting a meeting cooldown.
   if(oid==="yes"&&G.cap<1){msg="Your schedule is full this quarter.";return render()}
   if(it.sub==="mentee")wrMentee(it,oid,m,done);
   else wrAskAct(it,oid,m,done);
   if(it.st==="done"){msg=it.res;render()}
   return;
  }
  if(oid=="yes"){if(it.sub=="trade"&&b){const pd=mkDeal({k:"trade",by:"me",mid:m.id,bill:b.id,t:`vote for ${b.t}`,side:1});if(it.ob)obSettle(it.ob,true);remember(m,"help",3,`you agreed to back their ${b.t}`,b.id);wordHeard(b,it.op);done(`You promised to vote for ${b.t}.${voteRep(pd)} “${chLine(m,it.ob?"paid":"yes")}”`)}
    else if(it.sub=="endorse"){mkDeal({k:"endorse",by:"me",mid:m.id,yr:it.yr,fromOffice:m.now||"",fromMove:m.mv??null,t:`endorse ${m.nm}`});remember(m,"help",5,"you endorsed their campaign",0);endorseHeard(m,it.rv);done(`You endorsed them. “${chLine(m,"yes")}”`)}}
  // Backing the other contender is the same public promise, made to someone else, in front of the person who asked.
  else if(oid=="riv"&&it.sub=="endorse"){const o=who(it.rv);if(!o||o.P||o.out||(G.dl||[]).some(d=>d.st=="open"&&d.k=="endorse"&&d.mid==o.id)){done("That endorsement is no longer yours to give.");msg=it.res;return render()}
   mkDeal({k:"endorse",by:"me",mid:o.id,yr:it.yr,fromOffice:o.now||"",fromMove:o.mv??null,t:`endorse ${o.nm}`});remember(o,"help",5,"you endorsed their campaign",0);endorseHeard(o,m.id);done(`You endorsed ${o.nm} instead. ${m.nm} found out within the hour.`)}
  else if(oid=="swap"&&b){if(G.cap<1){msg="A swap takes a schedule slot to negotiate, and your schedule is full this quarter. You can still promise your vote outright.";return render()}
   const mine=G.bills.filter(x=>x.sp.id==0&&x.st!="dead"&&x.st!="law"&&x.ch==b.ch).sort((p,q)=>V(m,bv(q,q.ver[q.ch]||q.p))-V(m,bv(p,p.ver[p.ch]||p.p)))[0];
    if(mine&&hidden(V(m,bv(mine,mine.ver[mine.ch]||mine.p))>-.9)){mine.cmt=mine.cmt||{};mine.cmt[m.id]=1;mkDeal({k:"vote",by:"them",mid:m.id,bill:mine.id,t:mine.t});mkDeal({k:"trade",by:"me",mid:m.id,bill:b.id,t:`vote for ${b.t}`,side:1});G.cap--;remember(m,"help",3,"agreed to a vote trade",b.id);wordHeard(b,it.op);done(`Vote trade: you back ${b.t}; ${m.nm} backs your ${mine.t}.`)}
    else{remember(m,"slight",-1,"asked for a trade they could not honor",b.id);done("They could not offer anything on your bills; you declined.")}}
  else{const plain=it.sub=="trade"&&!it.ob&&b&&V(G.me,bv(b,b.ver[b.ch]||b.p))<-.2;remember(m,"slight",plain?-.5:-1.5,`you declined their request (${it.t})`,0);if(it.sub=="endorse"&&it.rv&&who(it.rv))remember(who(it.rv),"help",1.5,`you stayed out of their race against ${m.nm}`,0);{const w=it.sub=="trade"&&it.op&&b?who(it.op):null;if(w&&!w.P)remember(w,"help",2,`you stayed out of the fight over ${b.t} when they asked you to`,b.id)}if(it.ob)obSettle(it.ob,false);done(`You declined. ${m?`“${chLine(m,"no")}” `:""}${plain?"They knew you were against the bill, so they do not hold it against you for long.":"They will remember that you would not help, and it will show the next time you need them."}`)}}
 else if(it.k=="con"){const c=G.con.find(x=>x.id==it.cid);if(!c){done("That constituent request is no longer available.");msg=it.res;return render()}
  if(oid=="pledge"&&G.off<0){done("You hold no office and cannot take up this request.");msg=it.res;render();return}
  if(oid=="pledge"){const w=c.let?0:plWorth(c.iss),plPub=(w,t)=>{if(w)pub("pledge",w,t)},sv=it.lawId!=null?(G.snap||[]).concat(G.nlaws||[]).find(x=>x.id==it.lawId):null;
   if(sv){mkDeal({k:"pledge",by:"me",mid:0,cid:c.id,iss:c.iss,law:sv.id,t:`amend the ${sv.t} for ${c.nm}`,due:G.n.q+6});plPub(w,`You promised ${c.nm} to amend the ${sv.t}`);c.mood+=c.let?.2:.5;done(`You promised to amend the ${sv.t} within a year and a half.`);if(typeof lgFollow=="function")return lgFollow(sv.id,"amend")}
   else{mkDeal({k:"pledge",by:"me",mid:0,cid:c.id,iss:c.iss,t:`act on ${CATS[c.iss]} for ${c.nm}`,due:G.n.q+6});plPub(w,`You promised ${c.nm} action on ${CATS[c.iss]}`);c.mood+=c.let?.3:1;done(c.let?`You gave ${c.nm} your word again. They will believe it when they see it, within a year and a half.`:`You pledged action on ${CATS[c.iss]} within a year and a half.`)}}
  else if(oid=="help"){if(G.off<0){done("You hold no office, so there is no office to take the case.");msg="No office to act.";render();return}if(c.cs){done("Your office is already working on their case.");msg=it.res;return render()}
   // Casework is work: a caseworker's time comes out of the office budget, and with no staff the member does it personally with a schedule slot.
   if(G.stf>0){if((G.bud||0)<4){msg="Your office budget cannot cover another caseworker’s time ("+omny(4)+").";return render()}G.bud-=4}else{if(G.cap<1){msg="Your schedule is full this quarter.";return render()}G.cap--}
   c.cs={q:G.n.q};c.mood+=.5;done("Your office took the case. Expect a report on it next quarter.")}
  else if(oid=="seen"){done("Filed.")}
  else{const let0=!!c.let;c.mood-=let0?1:.3;const live=let0||(G.sal[c.iss]||0)>1;if(live)pub("silence",-.5,`${c.nm} wrote about ${CATS[c.iss]} and heard nothing`);done(let0?`No reply sent. ${c.nm} had your word once and now has silence, and tells people so.`:live?`No reply sent. ${CATS[c.iss][0].toUpperCase()+CATS[c.iss].slice(1)} is a live concern in your district, and word gets around.`:"No reply sent. Nothing rides on this one.")}}
 else if(it.k=="ecn"){ecnAns(it,oid,done)}
 else if(it.k=="grp"){const g=it.g,side=it.side;
  if(oid==="pledge"&&b.sp&&b.sp.id===0&&!b.req){msg="As sponsor you already have a position on this bill.";render();return}
  if(oid=="pledge"){mkDeal({k:"pledge",by:"me",mid:0,bill:b.id,side:side>0?1:0,grp:g,t:`${side>0?"support":"oppose"} ${b.t} (pledge to the ${GNAME(g)})`});G.grp[g].rel=cl(G.grp[g].rel+6,-100,100);done("You made a public pledge.")}
  else if(oid=="hear"){G.grp[g].rel=cl(G.grp[g].rel+1,-100,100);grpAns(it,"hear");done("You heard them out without committing. If you then vote the way they asked, they will notice.")}
  else{const ally=G.grp[g].rel>=20;G.grp[g].rel=cl(G.grp[g].rel-(ally?4:2),-100,100);grpAns(it,"ign");done(ally?"You didn’t engage. A group that counts you as a friend noticed.":"You didn’t engage.")}}
 else if(it.k=="run"){runAnswer(it,oid,done)}
 else if(it.k=="sto"){storyAct(it,oid)}
 else if(it.k=="camp"){return campAct(it,oid)}
 else if(it.k=="exec"){exAct(it,oid,0)}
 else if(it.k=="chair"){const left=b&&b.st=="committee"&&typeof dieIn=="function"?dieIn(b):null;done(b?(left!=null?`You noted it. ${b.t} has about ${left} quarter${left==1?"":"s"} left in committee. Meeting the chair or winning members is how it moves.`:`You noted it. ${b.t} stays where it is until someone acts; its standing is on the Chamber tab.`):"You noted it.");msg=it.res}
 else if(it.k=="fail"){if(oid=="refile"&&b){const r=refile(b);if(r==null)return render();done(r)}else done("You moved on. The bill stays dead, and the failure weighs on your record until you pass one.")}
 render();}
// when you do nothing, the item resolves by default (and sometimes that has a cost)
// The answer to "Supporters urge you to run again". Both answers go through the same rules as the Elections tab (setRun/legal/filing deadline),
// and say what actually happened: a nominee cannot leave the race, a live primary is withdrawn from, and nothing is promised that did not happen.
// The ballot requirement still open for a run at the old seat: {need, have, plan} when signatures are what is missing, else null. Pure.
function runPet(){const r=balRoute("seat");return r&&!r.ok&&r.b&&r.b.sig&&filingOpen()?{need:r.b.sig,have:r.have,plan:balPlan("seat")}:null}
function runDress(it){const p=runPet();if(it.base==null)it.base=it.body;it.body=wdBody(it,it.base+(p?` To get on the ballot you need ${p.need} valid petition signatures and have ${p.have}. ${p.plan}`:it.pet?" You have the signatures you need.":""));
 it.opts=it.opts.filter(o=>o.id!="pet");if(p){it.pet=1;it.opts.unshift({id:"pet",l:"Collect signatures (1 slot)"})}return it}
const fileIn=yr=>filQ(G.home,yr)-(G.n.q-(yr-2027)*4),fileBase=(yr,on)=>`${on?"You are running, but your name is not on the ballot yet.":"You have not entered the race for your old seat."} Filing for the ${yr} election closes ${fileIn(yr)>1?`in ${fileIn(yr)} quarters${runPet()?", and the signatures will take that long":""}`:fileIn(yr)>0?"next quarter":"after this quarter"}.`,
 fileT=yr=>fileIn(yr)>1?"Start collecting now to get on the ballot":"Filing for your old seat is about to close";
// These cards can stay open for several quarters while signatures come in and filing gets closer, so their figures and answers are brought up to date; a card whose question is settled closes.
function runFresh(){if(G.off>=0)return;for(const it of G.inbox){if(it.k!="run"||it.st!="open"||it.base==null)continue;const on=G.run=="seat",file=it.sub=="file";
  if(on&&!runPet()){it.st="done";it.end=G.n.q;it.res=file?"You have the signatures you need, and your name goes on the ballot when filing closes.":"You are running for your old seat.";continue}
  if(file){it.base=fileBase(it.yr,on);it.t=fileT(it.yr);if(it.pl)delete it.pl.t}if(on)it.opts=it.opts.filter(o=>o.id!="yes").map(o=>o.id=="no"?{...o,l:"Withdraw from the race"}:o);runDress(it)}}
function runAnswer(it,oid,done){
 if(G.off>=0){done("You hold office again.");return}
 if(oid=="pet"){const had=petHave("seat");balDrive("seat");if(petHave("seat")==had)return;runDress(it);if(!runPet()&&it.sub=="file"&&G.run=="seat")done(`You have the ${balOf(G.home,"seat").sig} signatures you need, and your name goes on the ballot when filing closes.`);return}
 const C=G.camp&&!G.camp.dead?G.camp:null,nominee=!!(C&&C.ph=="gen"&&inRace(C));
 if(oid=="yes"){if(nominee){done(C.k!="seat"?`You hold the ${PN(G.me.p)} nomination for ${kn(contestOffice(C))}, so you cannot enter another race this year.`:`You hold the ${PN(G.me.p)} nomination for ${kn(contestOffice(C))}, so your name stays on the November ballot.`);return}
  const other=C&&C.k!="seat"&&C.ph=="prim"&&G.run!="none"&&inRace(C)?C:null;
  msg="";const why=setRun("seat")||"";const c=G.camp&&!G.camp.dead?G.camp:null;
  if(G.run=="seat"&&c&&c.k=="seat"&&inRace(c)){done(other?`You announced your candidacy. Your campaign for ${kn(other.k)} is set aside.${filingOpen()?" You may return to it until the filing deadline.":" After the filing deadline you cannot return to it."}`:"You announced your candidacy.");digest("You announced a comeback campaign.")}
  else if(why){msg=why+" This offer stays open until the filing deadline: collect signatures or raise the fee under Elections, then announce.";return}
  else{done("You are not a candidate for your old seat this year.");}
  return}
 if(nominee){done(`You hold the ${PN(G.me.p)} nomination for ${kn(contestOffice(C))}, so your name stays on the November ballot.`);return}
 const otherLive=C&&C.k!="seat"&&G.run!="none"&&inRace(C)?C:null;
 if(otherLive){done(`You declined to run for your old seat. Your campaign for ${kn(otherLive.k)} is not affected.`);return}
 const live=C&&G.run!="none"?C:null;if(G.run!="none")setRun("none");
 done(live?`You withdrew from the race for ${kn(live.k)}.`:"You stayed out of it.")}
// a decision about an election ends with that election, and a prompt to win office back ends when office is held again (CLAUDE.md audit 4: decision items must not outlive their cause)
function staleInbox(){for(const it of G.inbox){if(it.st!="open")continue;const gone=it.yr&&NEXTY()>it.yr?"That election has passed.":it.k=="run"&&G.off>=0?"You hold office again.":it.k=="con"&&!it.sub&&G.off<0?"Your term ended before you answered, so the letter went unanswered.":it.k=="run"&&(it.yr==null||it.yr===NEXTY())&&!filingOpen()?"The filing deadline for this year’s election has passed.":"";if(gone){it.st="expired";it.end=G.n.q;it.res=gone}}}
// When you do nothing the item still resolves, and the resolution is the truth of what the office
// did by default. Each kind states its own outcome; "passed without action" is used only when the
// chamber really acted without you. Decisions the player could have taken are also written to the
// digest, so the desk never loses an item silently.
// A request about a bill ends when that bill leaves the player's chamber: its answers no longer do anything, so it is settled at once by the rule for silence instead of lying open.
function legCardGone(it,b){if(it.k!=="vote"&&it.k!=="grp"&&!(it.k==="ask"&&it.sub==="trade"))return false;
 return!b||!G.bills.includes(b)||!(it.k==="vote"?["calendar"]:["committee","calendar","conference"]).includes(b.st)||pch()!==b.ch||!!it.ch&&it.ch!==b.ch}
function expireInbox(){staleInbox();for(const it of G.inbox)if(it.st=="open"&&it.bill&&it.due>G.n.q&&legCardGone(it,G.bills.find(x=>x.id==it.bill)))it.due=G.n.q;const said=[];
 /* a letter about open posts closes quietly once every post has a name */for(const it of G.inbox)if(it.st=="open"&&it.sub=="cab"&&!((G.ex&&G.ex.nom)||[]).some(n=>n.st==="pick"&&!n.jud&&n.l==it.l)){it.st="done";it.end=G.n.q;it.res=ags(it.l||(G.off===2?"F":"S")).some(a=>!headOf(a))?"Acting officials still run the posts without a confirmed head.":"Every post has a confirmed head."}
 for(const it of G.inbox)if(it.st=="open"&&it.k=="ask"&&it.sub=="senapp"&&(!G.gov||!G.gov.P||G.off!=1)){it.st="expired";senAppDo(it,null)} // office lost: the desk closes
 for(const it of G.inbox){if(it.st!="open"||it.due>G.n.q)continue;it.st="expired";it.end=G.n.q;if(it.k=="ask"&&it.sub=="senapp"){senAppDo(it,null);continue}
  const b=it.bill?(G.bills.find(x=>x.id==it.bill)||G.done.find(x=>x.id==it.bill)||(G.arch||[]).find(x=>x.id==it.bill)):null,bt=b?`“${b.t}”`:"the bill";
  if(it.k=="ask"&&it.sub=="waver"){const m=who(it.mid),d=G.dl.find(x=>x.id==it.did);if(m&&d&&d.st=="open"){chLose(it,b,m);it.res=`You did not answer, and ${m.nm} took the promise back. “${chVoice(m,"bye")}”`}else it.res="That promise is already settled.";continue}
  if(it.k=="bye"){it.res=gbExpire(it,who(it.mid));continue}
  if(it.k=="priv"){it.res=cnExpire(it,who(it.mid));continue}
  if(it.k=="high"){it.res=hoExpire(it,who(it.mid));continue}
  if(it.k=="ask"&&(it.sub=="hello"||it.sub=="gap")){if(it.sub=="hello")G.me.fq=G.n.q+2;/* the next such invitation waits a year */it.res=it.sub=="gap"?"You did not answer, and they looked for votes elsewhere.":"You never found the time, and they ate without you.";continue}
  if(it.k=="ask"){const m=who(it.mid);if(expiredInvitation(it,m)){it.res="That invitation is no longer available.";continue}const ob=it.ob?(G.ob||[]).find(x=>x.id==it.ob&&x.st=="open"):null;
   /* an unanswered favor is one hurt, said as it happened: silence costs what a no costs, never both */if(ob&&!ob.db)obBreak(ob,`you never answered when they asked you to return the favor`);else{if(ob)ob.st="lapsed";if(m)remember(m,"slight",-1,`you never answered their request (${it.t})`,0)}it.res=`${m?m.nm:"They"} noticed that you never answered.`}
  else if(it.k=="con"&&it.sub=="res")it.res="Filed without comment.";
  else if(it.k=="con"){const c=G.con.find(x=>x.id==it.cid);if(c)c.mood-=c.let?1:.3;if(c&&(c.let||(G.sal[c.iss]||0)>1))pub("silence",-.5,`${c.nm} wrote about ${CATS[c.iss]} and heard nothing`);it.res=c?`You did not answer ${c.nm} of ${c.town}; the letter went unanswered.`:"Left unanswered."}
  else if(it.sub=="gut")it.res=b&&b.gut?`You did not answer, so ${bt} goes on as it is now.`:"The bill has already moved on.";
  else if(it.k=="grp"||it.k=="ecn"){if(!G.grp[it.g]||it.k==="grp"&&(!b||!G.bills.includes(b)||!["committee","calendar","conference"].includes(b.st)||pch()!==b.ch||it.ch&&it.ch!==b.ch)){it.res=b?`Your chamber was finished with ${bt} before you answered.`:"That group request is no longer applicable.";continue}G.grp[it.g].rel=cl(G.grp[it.g].rel-1,-100,100);it.res=`You left the ${GNAME(it.g)} unanswered; they read it as a snub.`}
  else if(it.k=="sx"){sxExpire(it);it.res=it.res||"Left unanswered."}
  else if(it.k=="camp"){if(campaignMessageClosed(it)){it.res="This campaign message is no longer applicable."}else{if(it.sub=="atk"){const s=cs(G.camp,G.me);s.fav=cl(s.fav-4,-60,60)}it.res="Left unanswered."}}
  else if(it.k=="hear"){it.res=b&&(b.wit||[]).length?"The witnesses you chose were called.":"Your staff chose the witnesses."}
  else if(it.k=="vote"){it.res=b?`You left the vote on ${bt} to your own judgment; the roll call records it as you would have voted.`:"You left the vote to your own judgment; the roll call records it."}
  else if(it.k=="obj"){it.res=b?`You went into the markup of ${bt} with the votes you had.`:"You went into the markup with the votes you had."}
  else if(it.k=="floor"){if(clotureOfferClosed(it,b)){it.res="That cloture compromise is no longer available.";continue}it.res=b?`You let ${bt} ride without working the count. Whether the vote goes ahead is up to the leader.`:"You let it ride. Whether the vote goes ahead is up to the leader."}
  else if(it.k=="fail"){it.res=b?`You did not act on ${bt}. It stays dead, and the failure stays on your record.`:"You did not act, and the failure stays on your record."}
  else if(it.k=="carry"){it.res=b?`You did not take up carrying ${bt}; it stays with its sponsor.`:"You left the bill with its sponsor."}
  else if(it.k=="sign"){it.res=b?`You did not decide on ${bt} in time; it is signed or vetoed under the ordinary rule, and the record shows it as yours.`:"You did not decide in time; the ordinary rule decides."}
  else if(it.k=="sto")storyAct(it,"auto");else if(it.k=="exec"){it.st="open";exAct(it,"auto",1);if(it.st=="open"){it.st="expired";it.res="The deadline passed; the ordinary rule governs."}}else it.res="The deadline passed and the quarter moved on.";
  if((it.opts||[]).length>1&&it.res&&!/^(Noted|Left unanswered)\.$/.test(wdPlain(it,"res")))/* the quarter report prints this line away from its card, so it has to name the matter itself */said.push(/^(The deadline passed|They |You (did not answer|never|gave no))/.test(wdPlain(it,"res"))?`No answer on “${inQ(it.t).replace(/[.?!\s]+$/,"")}”: ${it.res.replace(/^[A-Z]/,c=>c.toLowerCase())}`:it.res)}
 if(said.length)digest(said.slice(0,2).join(" "))}
// ---- generators: each quarter a few things happen that are actually worth your attention
function chambersMine(){const c=pch();return c?[c]:[]}
const enAsked=m=>{const e=(m.mem||[]).filter(x=>/^you (endorsed their campaign|declined their request \(.* wants your endorsement\))/.test(x.t||"")).slice(-1)[0];return e?`They asked you once before, in ${2027+Math.floor(e.q/4)}, and you ${/^you endorsed/.test(e.t)?"endorsed them":"declined"}.`:""};
// Whether one vote is likely to matter. The count of everyone else is compared with what is needed; members can still move between the count and the roll call, so a
// margin of VMOVE votes (one per 33 members in a bigger chamber, where more can move), and one more for about every seven undecided, is still called close (189 roll calls in 36 careers, chambers of 99 to 400: 0 of 94 settled calls wrong; with a flat 3 it was 3 of 115). Anything wider is said to be likely to pass or fail with or without the player.
const VMOVE=3;
// the chamber that votes next quarter is a newly elected one
function seatsTurn(ch){if(G.n.q%4!==3)return false;const y=2027+Math.floor(G.n.q/4);return isFedCh(ch)?y%2===0:typeof chUpC==="function"&&!!chUpC(G.home,ch,y)}
function voteLook(b,ch,w){const M=members(ch),bb=bv(b,b.ver[ch]||b.p),me=M.find(m=>m.P),mine=me&&vote(me,bb)>0?1:0,gap=w.y-mine-(w.need-1),room=Math.max(VMOVE,Math.round(M.length/33))+Math.floor(w.u*.15);
 /* a vote set in the last quarter of an election year is held by the people elected since, so no count taken now can call it settled */if(seatsTurn(ch))return{k:"close",gap,t:"New members take their seats before the vote, and a few members changing their minds could flip it."};
 return Math.abs(gap)<=room?{k:"close",gap,t:gap===0?"As counted today, your vote decides it.":"It is close: a few members changing their minds would flip it."}:gap>0?{k:"pass",gap,t:"It is likely to pass without you. Your vote is about your record."}:{k:"fail",gap,t:"It is likely to fail whatever you do. Your vote is about your record."}}
// Who will hold a vote on this bill for or against the player: groups with a firm position (the same ones that react to the roll call) and the player's own floor leader.
const myLeader=ch=>{const L=ch&&G.ld&&G.ld[ch];if(!L||!G.me.p)return null;const m=who(G.me.p===L.maj?L.lead:L.min);return m&&!m.P&&m.p===G.me.p?m:null};
function voteGrps(b){const x=bx(bv(b,b.ver[b.ch]||b.p)).gs||{},f=[],a=[];for(const g in x)if(Math.abs(x[g])>=.5&&G.grp[g])(x[g]>0?f:a).push(g);return{f,a}}
function leadSays(b,ch){const L=myLeader(ch);if(!L||b.sp.id===L.id)return[null,0];const v=V(L,bv(b,b.ver[ch]||b.p));return[L,v>.2?1:v<-.2?-1:0]}
function voteMind(b,ch){const{f,a}=voteGrps(b),nm=l=>{const z=l.slice(0,3).map(g=>"the "+GNAME(g).replace(/^The /,""));return z.length<2?z[0]||"":z.slice(0,-1).join(", ")+" and "+z[z.length-1]},[L,d]=leadSays(b,ch),o=[],up=t=>t[0].toUpperCase()+t.slice(1);
 if(f.length)o.push(`${up(nm(f))} ${f.length>1||/s$/.test(GNAME(f[0]))?"want":"wants"} it to pass.`);if(a.length)o.push(`${up(nm(a))} ${a.length>1||/s$/.test(GNAME(a[0]))?"want":"wants"} it to fail.`);
 if(d)o.push(`Your party’s leader here, ${L.nm}, ${d>0?"supports":"opposes"} it.`);return o.length?o.join(" ")+" ":""}
// Who is working against the bill and would mind most: a colleague who opposes it, first of all one close to the player or in the same party.
function tradeFoe(b,sp){const bb=bv(b,b.ver[b.ch]||b.p);return members(b.ch).filter(x=>!x.P&&x!==sp&&V(x,bb)<-.25).map(x=>[x,-V(x,bb)+cl((x.rel||0)/40,-1,1.5)+(x.p===G.me.p?.6:0)]).sort((a,c)=>c[1]-a[1]||a[0].id-c[0].id).map(x=>x[0])[0]||null}
// A sponsor who has your word counts you out loud. Groups that want the bill to fail, and a leader of yours who opposes it, hear about it before the roll is called.
function wordHeard(b,op){const w=op&&who(op);if(w&&!w.P)remember(w,"slight",-3,`you promised your vote for ${b.t} after they asked you to stay out`,b.id);for(const g of voteGrps(b).a)G.grp[g].rel=cl(G.grp[g].rel-1.5,-100,100);const[L,d]=leadSays(b,b.ch);if(L&&d<0)remember(L,"slight",-1.5,`heard that you promised a vote for ${b.t}`,b.id)}
// An endorsement is public. Across party lines it costs you with your own side, and voters judge it by how the district leans; within the party, whoever wants the same office takes it as a choice against them.
function endorseMinds(m){const me=G.me,cross=!!me.p&&m.p!==me.p&&me.aff!=="I",th=m.p=="D"?(me.dl||0):-(me.dl||0),L=cross?myLeader(pch()):null,b=mdBest(m),rv=cross||!b?null:endorseLine(m,b).find(x=>x!==m)||(mdRival(m)||{}).o;return{cross,L,rv:rv&&!rv.P?rv:null,like:cross?(th>=8?1:-1):0}}
// How the race looks for someone who asks: their place in the line of colleagues who want the same office (the order nominee() goes by) and how the ground leans. Counted over 448 endorsements in four 15-year careers
// (2026-12-28): the first two in line won about 4 in 10 (2 to 3 in 10 where the ground is against them), the fourth in line about 2 in 10.
function endorseLine(m,b){const ch=CHALL.find(c=>members(c).includes(m));return(ch?members(ch):[]).filter(x=>!x.P&&x.p===m.p&&x.yrs>=2&&(mdBest(x)||{}).k===b.k).sort((x,y)=>nomLine(y)-nomLine(x)||x.id-y.id)}
function endorseOdds(m){const b=mdBest(m);if(!b)return null;const L=endorseLine(m,b),i=L.indexOf(m);return{k:b.k,i,n:L.length,good:i>=0&&i<2&&b.p>=.75}}
function endorseStake(m){const e=endorseOdds(m);if(!e)return"";const o=e.i==0&&e.n>1?`They are first in line among the members here who want ${MDN[e.k]}`:e.i==1?`They are second in line among the members here who want ${MDN[e.k]}`:e.i>1?`${e.i} colleagues are ahead of them in line for ${MDN[e.k]}`:e.i==0?`No colleague here wants ${MDN[e.k]} too`:`They are new here and ${MDN[e.k]} is a big step`;
 return`${o}. ${e.good?`They have a fair chance in the ${NEXTY()} election.`:"But with how that race leans and how well they are known, winning is still a long shot."} A win puts ${{gov:"the governor",pres:"the President"}[e.k]||"someone there"} in your debt; a loss costs you a little trust.`}
function endorseSays(m){const e=endorseMinds(m),o=[];if(e.cross)o.push(`They are in the other party.${e.L?` ${e.L.nm}, who leads your side here, would take it badly.`:""} ${e.like>0?"Your district leans their way, so many voters would not mind.":"Many of the voters who sent you here would mind."}`);if(e.rv)o.push(`${e.rv.nm} wants the same office and would take it as a choice against them.`);return o.length?" "+o.join(" "):""}
function endorseHeard(m,rid){const e=endorseMinds(m),rv=rid&&who(rid)||e.rv;if(e.L)remember(e.L,"slight",-4,`you endorsed ${m.nm}, from the other party`,0);if(e.like)pub("endorse",e.like>0?.4:-.8,`You endorsed ${m.nm}, from the other party`);if(!e.cross&&rv&&rv!==m&&!rv.P)remember(rv,"slight",-4,`you endorsed ${m.nm} for the office they wanted`,0)}
// What one more promise to a resident is worth with the public. The first word on an issue is news; saying it again while the first is still open is not, and people discount someone whose recent promises were broken.
const plOpen=iss=>(G.dl||[]).filter(d=>d.st=="open"&&d.by=="me"&&d.k=="pledge"&&(d.cid||d.grp&&d.iss)&&(iss==null||d.iss==iss));
function plWorth(iss){return plOpen(iss).length?0:+(.6*Math.min(1,2*credOf().c)).toFixed(2)}
// What keeps a promise on an issue. A member of a legislature needs a bill of their own in committee. A governor or a President can also act alone, so an order or a bigger budget line counts; a promise to amend one law still needs the bill.
const plMine=d=>d.st=="open"&&d.by=="me"&&d.k=="pledge"&&!!d.iss&&!!(d.cid||d.grp);
const pledgeIssue=(iss,p)=>(p.k||p.area)==iss||(iss=="hou"&&["housing","rentcap","reg"].includes(p.t))||
   (iss=="wel"&&(["mw","credit","exempt"].includes(p.t)||p.t==="program"&&!(p.k||p.area)));
const plBill=iss=>G.bills.some(b=>b.sp.id==0&&!b.req&&(b.p||[]).some(p=>pledgeIssue(iss,p)));
function plKeep(iss,bill){return exLv()?`To keep a pledge, act on ${CATS[iss]} within six quarters: sign an order, raise its budget, or send a request that reaches a committee vote.`:`To keep a pledge, your bill on ${CATS[iss]} must reach a committee vote in six quarters; you have ${bill?"one filed":"none"}.`}
function plActed(d){const l=exLv();if(!l||d.law)return false;return d.bud!=null&&d.bud>=d.q||(G.ex.ord||[]).some(o=>o.l==l&&!o.by&&o.q>=d.q&&o.st!="void"&&ordHas(o,d.iss))}
function plSays(iss,c){const n=plOpen().length,same=plOpen(iss)[0],cr=credOf(),bill=plBill(iss),o=[];
 o.push(plKeep(iss,bill));
 if(same)o.push(`You already have an open pledge on this, due ${qlab(same.due)}, so voters gain nothing new from another.`);else if(n)o.push(`You have ${nn(n,"other open pledge")}.`);
 if(cr.b&&!(c&&c.let))o.push(`You broke your word ${cr.b==1?"once":cr.b+" times"} in the last six years, and people discount what you say.`);
 return o.join(" ")}
function genAsk(){const c=pch();if(!c||G.off>=1&&G.off<=2||G.inbox.filter(i=>i.k=="ask"&&i.st=="open").length>=2)return;const M=members(c).filter(m=>!m.P);if(!M.length)return;
 const yr=2027+Math.floor(G.n.q/4),cand=M.filter(m=>mdBest(m)&&(m.p===G.me.p||G.me.aff==="I"||(m.rel||0)>=10)&&G.home&&(yr%2==1||G.n.q%4>=2)&&!G.dl.some(d=>d.k=="endorse"&&d.mid==m.id)&&!G.inbox.some(i=>i.mid==m.id&&i.k=="ask"&&i.st=="open")&&!(G.enq&&G.enq[m.id]>G.n.q-16)).sort((a,b)=>((b.yrs>=2)-(a.yrs>=2))||nomLine(b)-nomLine(a)||a.id-b.id);
 if(cand.length&&(G.n.q%2==0)&&rnd()<.5){const m=cand[0];(G.enq=G.enq||{})[m.id]=G.n.q;const em=endorseMinds(m);post("ask",{key:"en"+m.id,mid:m.id,sub:"endorse",...(em.rv?{rv:em.rv.id}:{}),yr:NEXTY(),t:`${m.nm} wants your endorsement`,body:`${m.nm} (${m.p}, ${FNAME(m.fac)}), ${jobSay(m)}, ${mdAim(m)}. ${m.rel>=15?"You have worked well together.":m.rel<=-15?"Relations have been strained.":enAsked(m)||((G.dl||[]).some(d=>d.mid===m.id)?"The two of you have dealt with each other before.":"You don’t know each other well.")}${endorseSays(m)}`,why:"Your name helps in a primary, and it stays on the result. A seat has to come open or be worth a fight first, so some who ask never reach the ballot.",dl:3,opts:[{id:"yes",l:`Endorse ${m.nm}`},...(em.rv?[{id:"riv",l:`Endorse ${em.rv.nm} instead`}]:[]),{id:"no",l:"Stay out of it"}],pri:1});return}
 const bs=G.bills.filter(b=>b.sp.id!=0&&b.sp.id>0&&b.ch==c&&!G.inbox.some(i=>i.mid==b.sp.id&&i.st=="open")&&b.st!="dead"&&b.st!="law"&&!bottled(b)&&!(G.dl||[]).some(d=>d.by=="me"&&d.bill==b.id&&d.st=="open")&&who(b.sp.id)&&!who(b.sp.id).P&&!G.inbox.some(i=>i.bill==b.id&&i.k=="ask"));
 if(bs.length&&rnd()<.55&&!(G.tq!=null&&G.n.q-G.tq<3)){G.tq=G.n.q;const b=bs.sort((p,q)=>(who(q.sp.id).amb)-(who(p.sp.id).amb))[0],m=who(b.sp.id),own=V(G.me,bv(b,b.ver[b.ch]||b.p)),mine=G.bills.some(x=>x.sp.id==0&&x.st!="dead"&&x.st!="law"&&x.ch==b.ch);
  const op=tradeFoe(b,m);post("ask",{key:"tr"+b.id,mid:m.id,bill:b.id,ch:b.ch,sub:"trade",...(op?{op:op.id}:{}),t:[`${m.nm} asks you to back “${b.t}”`,`${m.nm} wants your vote on “${b.t}”`,`${m.nm} is short of votes on “${b.t}”`,`${m.nm} needs Yeas for “${b.t}”`][Math.floor(hn(b.id,23)*4)%4],body:`${m.nm} (${m.p}, ${FNAME(m.fac)}) is sponsoring “${b.t}”${b.p.length?` (${D(b.p[0],h0(),b.lvl=="F")}${b.p.length>1?`, and ${nn(b.p.length-1,"more provision")}`:""})`:""} and needs votes. ${own>.3?"You lean toward it":own>-.2?"You are undecided":"You would normally oppose it"}. ${voteMind(b,b.ch)}${op?`${op.nm} (${op.p}) is counting Nays against it and has asked you to stay out.`:"Nobody is organizing against it."}`.trim(),why:`A promise to vote Yea is binding. Keep it and ${m.nm} remembers; break it and you have made an enemy, and word gets around. ${own<-.2?`You would be giving away a vote you would normally cast the other way. If you say no, ${m.nm} knows where you stand and will not be surprised. `:""}${mine?`A swap costs a schedule slot to negotiate and gets ${m.nm}’s vote on your own bill in return.`:""}`.trim(),dl:2,opts:[{id:"yes",l:"Promise your vote"},...(mine?[{id:"swap",l:"Agree if they back your bill"}]:[]),{id:"no",l:"Decline"}]})}}
function genOut(){if(G.me.cit&&!G.me.held)return;if(G.n.q%2||rnd()<.35||G.inbox.some(i=>i.k=="run"&&(i.st=="open"||G.n.q-i.q<6)))return;if(!filingOpen()||eligP("seat"))return;const h=h0();
 const it=post("run",{key:"run",yr:calNext("seat")||NEXTY(),t:"Supporters urge you to run again",body:`${["Local party members and a few of your old constituents","Former volunteers of yours","Two county chairs"][Math.floor(hn(G.n.q,13)*3)%3]} ${[`say ${sn(G.home)} deserves better`,"are asking whether you would carry their banner again","are asking who could win the seat back, and your name keeps coming up"][Math.floor(hn(G.n.q,17)*3)%3]}. The next election for your old seat is ${calNext("seat")||NEXTY()}. ${h.u>5.5?"Unemployment is high and voters are restless.":h.mood>0?"Voters feel good about the economy, which favors the party in power.":"The mood is sour."}`,why:"You can only return to office by winning an election. Declare early, raise money, and keep your name in the news.",dl:3,opts:[{id:"yes",l:"Announce a run for your old seat"},{id:"no",l:"Stay out of politics for now"}],pri:1});if(it&&it.yr===NEXTY())runDress(it)}
// Filing is about to close and the signatures are still missing: say so while there is time to collect them. Once per election, to a former official who is running for the old seat
// or was asked to and never declined. No random draw.
function genFile(){if(G.off>=0||G.me.cit&&!G.me.held||eligP("seat"))return;const yr=NEXTY(),left=filQ(G.home,yr)-(G.n.q-(yr-2027)*4);if(left<0||left>3||G.inbox.some(i=>i.key=="file"+yr))return;
 // normally the quarter before filing closes; earlier in a state that asks for more names than two quarters can bring in (Illinois and New York, 500)
 if(left>1){const b=balOf(G.home,"seat"),miss=(b.sig||0)-petHave("seat");if(!b.sig||balReach("seat",balPace(b.sig),left-1)>=miss)return}
 const on=G.run=="seat"&&G.camp&&!G.camp.dead,asked=G.inbox.find(i=>i.k=="run"&&i.yr==yr&&i.st!="done");if(!on&&!asked||!avail("seat",yr).ok||!runPet())return;
 if(!on&&asked&&asked.st=="open"&&asked.q==G.n.q)return; /* the invitation arrived this quarter and already gives the number, the pace and the date */
 if(asked&&asked.st=="open"&&asked.q===G.n.q)G.inbox=G.inbox.filter(i=>i!==asked);// both came due this quarter: one card, the one with the deadline
 else if(asked&&asked.st=="open"){asked.st="expired";asked.end=G.n.q;asked.res="Filing is about to close."}
 const it=post("run",{key:"file"+yr,sub:"file",yr,tag:"Filing deadline",t:fileT(yr),body:fileBase(yr,on),
  why:"A candidate who misses the filing deadline is off the ballot, however well known. The next chance comes with the next election for the seat.",dl:left+1,opts:[...(on?[]:[{id:"yes",l:"Announce a run for your old seat"}]),{id:"no",l:on?"Withdraw from the race":"Sit this election out"}],pri:2});if(it)runDress(it)}
// ---- a constituent answers the record, not only the weather
// the player's own law on this resident's concern, with the six-quarter verdict the ledger recorded (pure read)
// the law on this resident's concern that has a six-quarter verdict: the player's own, or one the legislature passed in the
// same state. `mine` says which, because a resident judges a law the player did not write differently. Pure: reads ledgers only.
function conLaw(c){if(typeof lgStory!="function")return null;const scan=(S,mine)=>{let best=null;
 for(const s of S||[]){if(!s||s.id==null||(s.state&&s.state!==G.home)||!(s.iss||[]).includes(c.iss)||!(s.lg&&s.lg[6]))continue;
  const st=lgStory(s);if(!st||st.early)continue;if(!best||(s.q||0)>(best.s.q||0))best={s,st,mine:mine?1:0}}
 return best};
 const own=scan(G.snap,1),oth=scan(G.nlaws,0);if(!own)return oth;if(!oth)return own;
 return (oth.s.q||0)>(own.s.q||0)?oth:own}
const conDot=t=>{const x=String(t||"");return x?(/[.!?]$/.test(x)?x:x+"."):""};
// what the resident says about the law: the measured result in their own words; a law judged failing offers an amendment
// People count time in months and years, not in quarters.
const spanQ=n=>n<4?["a few weeks","three months","six months","nine months"][Math.max(0,n)]:n===4?"a year":n<8?"more than a year":`${n%4?"more than ":""}${CHNUM[Math.floor(n/4)]||Math.floor(n/4)} years`;
function conLawQ(c,L){const s=L.s,st=L.st,k=st.v&&st.v.k,mine=L.mine!==0;
 if(!mine){// another member carried it: the resident judges the law, and asks the player, who did not write it
  if(k=="good")return`The ${s.t} was not your bill, but it did what it promised: ${conDot((st.g||[])[0])||"it is making a difference."}`;
  if(k=="bad")return`The ${s.t} was supposed to fix ${CATS[c.iss]}, and it did not: ${conDot((st.b||[])[0])||"nothing I can see has changed."} Whoever wrote it should answer for it.`;
  // no verdict yet: the resident names the law, reports what they can see, and does not claim the law caused it.
  // No family writes the same paragraph twice: the count of earlier letters about this law picks the phrasing.
  const prev=(c.id||0)*3+(s.id||0)+(c.lc||1)/* neighbors do not all begin with the same sentence */,told=(G.inbox||[]).filter(i=>i.k=="con"&&!i.sub).map(i=>i.body||"").join(" ");
  const hh=h0(),age=Math.max(1,G.n.q-s.q),cond=({hou:`A home here costs ${f1(hh.h)} years of income`,wel:`Poverty here is ${f1(hh.pov)}%`,inf:`Unemployment here is ${f1(hh.u)}%`,hlt:`People here wait months for a routine appointment`,edu:`Class sizes here are still growing`})[c.iss]||`Nothing here looks different`;
  const T=[`The ${s.t} went through ${spanQ(age)} ago, and ${cond.replace(/^./,x=>x.toLowerCase())}. I cannot tell whether the two are connected, and nobody in this town can.`,
   `They passed the ${s.t}. ${cond}. If that is the result, it is not enough, and if it is not, nobody has explained why.`,
   `The ${s.t} passed ${spanQ(age)} ago. ${cond}. People ask me what changed, and I have no answer.`,
   `I voted for people who said the ${s.t} would help. ${cond}, ${spanQ(age)} later. I would like somebody to check.`,
   `When the ${s.t} passed, they held a ceremony. ${cond}. Nobody has come back to look.`,
   `My sister says to give the ${s.t} time. It has been ${spanQ(age)}, and ${cond.replace(/^./,x=>x.toLowerCase())}.`,
    `I looked up the ${s.t} at the library. ${cond}, and the librarian and I could not work out what it was meant to change.`,
    `${cond}. I keep hearing about the ${s.t}, and I would like to hear from somebody who has felt it.`,
    `My neighbor swears by the ${s.t}. I have seen nothing either way, and ${cond.replace(/^./,x=>x.toLowerCase())}.`,
    `It has been ${spanQ(age)} since the ${s.t} passed. ${cond}. Is anyone in your office keeping track?`],
   /* the end of each, by which a letter already in the drawer is known: what one person wrote, another does not write again while there is something else to say */
   K=["whether the two are connected","nobody has explained why","and I have no answer","I would like somebody to check","come back to look","My sister says to give","could not work out what it was meant","from somebody who has felt it","My neighbor swears by","keeping track?"],
   used=K.map(k=>told.split(k).length-1),low=Math.min(...used);for(let j=0;j<T.length;j++)if(used[(prev+j)%T.length]===low)return T[(prev+j)%T.length]}
 if(k=="good")return`The ${s.t} was meant to help with ${CATS[c.iss]}. From where I sit, ${conDot((st.g||[])[0])||"it is making a difference."} I did not expect to say that.`;
 if(k=="bad")return`The ${s.t} was supposed to fix ${CATS[c.iss]}. Instead ${conDot((st.b||[])[0])||"nothing I can see has changed."}`;
 const seen=(G.inbox||[]).filter(i=>i.k=="con"&&!i.sub&&/cannot tell yet whether it reached|when it starts in|what changes in|nobody at the counter in|waiting for it to get to/.test(i.body||"")).length; 
 return[`The ${s.t} passed, but I cannot tell yet whether it reached ${c.town}. People here are still asking when it will.`,`I read about the ${s.t}. Could your office tell me when it starts in ${c.town}?`,`The ${s.t} is law now, and I would like to know what changes in ${c.town}, and when.`,`I asked about the ${s.t}, and nobody at the counter in ${c.town} had heard of it yet.`,`Everybody says the ${s.t} will help. We are still waiting for it to get to ${c.town}.`][seen%5]}
// A case the office took up is worked for a quarter and then reported on. Staff decide how often the agency answers; nothing is a flat bonus: a
// closed case moves that resident's mood, and a stalled one is reported as stalled and left open for one more quarter.
const CASEV={hou:["a rent-assistance application stuck in review","a landlord dispute with the housing authority"],wel:["a benefits claim the agency had lost","a food-assistance recertification that was denied by mistake"],edu:["a school transfer that had been refused for a missing form","a student’s services plan that had never been filed"],hlt:["an appointment the clinic had cancelled twice","a coverage denial that was reversed on review"],inf:["a pothole report the county had closed unfixed","a bridge-closure complaint that had never been logged"]};
// The same for a member of Congress or a President, whose office can only press federal agencies (docs/research/casework.md).
const CASEVF={hou:["a fair-housing complaint nobody had been assigned to","a dispute over a federally insured mortgage"],wel:["an unpaid-wage complaint the agency had lost","a Social Security claim that was denied by mistake"],edu:["a student-loan payment that had never been credited","a federal student-aid form that had been refused for a missing page"],hlt:["a Medicare claim that had been denied twice","a HealthCare.gov appeal that had never been opened"],inf:["an airline refund complaint that had never been logged","a pilot’s medical certificate stuck in review"]};
// Two cases often close in one quarter: each report takes the next wording, so they never read alike, and a case keeps its own facts from first report to last.
const CASESAY={
 ok:[["Your office finished the case: W. N, J in T, has been told.","Casework is one of the few things a legislator can finish in a single quarter. A resident remembers it at the next election."],
  ["It took three calls and a letter, but it is settled: W. N, J in T, thanked your office by name.","People talk about help they received. It reaches voters no speech does."],
  ["Good news from T. Your office settled this one: W. N, J, has the answer in hand.","One solved problem changes one household. That household knows who helped."],
  ["The agency gave way. N of T, J, no longer has to worry about W.","Agencies move faster when an elected office is on the line."],
   ["A clerk found the file under somebody else’s name. N, J in T, has an answer about W.","Most stuck cases are a missing page or a wrong name. Somebody has to go and look."],
   ["Your office got a supervisor on the line, and W was dealt with the same week. N sent a card.","The card is on the wall by the front desk."],
   ["W: done. N of T, J, asked your staff to pass on a thank-you, and they did.","Nobody writes a news story about a case like this. The neighbors hear about it anyway."],
   ["N called from T to say that the letter had come. The matter of W is closed.","J, and one more person who will pick up when your office calls."]],
 stall:[["The agency has not answered your office about W. Your office will press again next quarter; more staff means more answers.","Agencies answer slowly. The case stays open one more quarter."],
  ["No reply yet about W. N of T has been told you are still on it.","Each person on your staff makes an answer more likely."],
  ["The agency says it is “looking into” W, which is what it said a month ago. Your office will call again next quarter.","A second try usually has a better chance than the first."],
   ["Your office left four messages about W. The fifth was returned, and the answer was to wait. N of T knows.","The case stays open one more quarter."],
   ["The agency has changed the person in charge of W, and the file has to be read again from the start.","It happens more often than anyone admits. The case stays open one more quarter."]],
 drop:[["The agency never moved on W. Your office told N so plainly, which counts for something.","Not every case can be won."],
  ["After two quarters there is still no decision about W. Your office called N in T to say there is nothing more it can do.","An honest no is remembered better than silence."],
   ["The agency answered at last, and the answer on W was no. Your office read the letter to N over the phone.","N can still appeal, and now has the name of the office that hears appeals."],
   ["W went nowhere. Your staff told N of T, and closed the file.","Two quarters is as long as your office can hold a case without an answer."]]};
function caseSay(k,c,w){const L=CASESAY[k],R=(G.inbox||[]).filter(i=>i.k=="con"&&i.sub=="res"&&(i.rk==null||i.rk===k))/* each outcome goes through its own list */,n=R.length,x=L[n%L.length],f=t=>capFirst(t.replace(/\b[WNJT]\b/g,z=>({W:w,N:c.nm,J:`${aAn(c.job)} ${c.job}`,T:c.town})[z]));return{body:f(x[0]),why:f(x[1])}}
function caseTick(){if(G.off<0)return;for(const c of G.con||[]){if(!c.cs||G.n.q<=c.cs.q)continue;
 const CV=sxLv()=="F"?CASEVF:CASEV,v=CV[c.iss]||CV.inf,w=c.cs.w||(c.cs.w=v[Math.floor(hn(c.id,c.cs.q)*v.length)]),again=c.cs.again,ok=(c.id===CXO?.cid||!CXO?odds:(p,u)=>u<p)(Math.min(1,.5+.12*(G.stf||0)+(again?.25:0)),hn(c.id,c.cs.q+31));
 const old=()=>{for(const i of G.inbox)if(i.k=="con"&&i.sub=="res"&&i.cid==c.id&&i.st=="open"){i.st="done";i.res="Superseded by the outcome below."}};
 if(ok){old();c.mood+=1;c.ck=1;delete c.let;delete c.lt;pub("service",.8,`Your office solved ${c.nm}’s problem in ${c.town}`);
  post("con",{key:"cr"+c.id+"q"+G.n.q,cid:c.id,sub:"res",t:`Case closed: ${c.nm} of ${c.town}`,rk:"ok",...caseSay("ok",c,w),dl:3,nt:1,opts:[{id:"seen",l:"Noted"}]});
  if(typeof milestone=="function")milestone("case1","Your office closed its first constituent case");delete c.cs}
 else if(!c.cs.again){c.cs.again=1;post("con",{key:"cr"+c.id+"q"+G.n.q,cid:c.id,sub:"res",t:`Case stalled: ${c.nm} of ${c.town}`,rk:"stall",...caseSay("stall",c,w),dl:3,nt:1,opts:[{id:"seen",l:"Noted"}]})}
 else{old();c.mood+=.2;delete c.cs;post("con",{key:"cr"+c.id+"q"+G.n.q,cid:c.id,sub:"res",t:`Case dropped: ${c.nm} of ${c.town}`,rk:"drop",...caseSay("drop",c,w),dl:3,nt:1,opts:[{id:"seen",l:"Noted"}]})}}}
// A constituent who wrote in the last eight quarters is less likely to write again, so letters spread across the district.
// A different law on their concern since the last letter is a new reason to write and costs far less.
function conRecent(c){if(c.lq==null)return 0;const age=G.n.q-c.lq;if(age>=10)return 0;const L=conLaw(c),same=(L?L.s.id:null)===(c.ll==null?null:c.ll);return c.cs?0:(same?2.6:1.3)*(1-age/10)}
function genCon(){if(G.off<0)return;if(G.inbox.filter(i=>i.k=="con"&&i.st=="open").length>=2)return;const h=h0();let best=null,bw=-1;for(const c of G.con){const w=rnd()*(.6+(G.sal[c.iss]||0)+(G.dl.some(d=>d.cid==c.id&&d.st=="open")?-.5:0))+(conLaw(c)?1.2:0)-conRecent(c)-Math.min(2.6,.12*(c.lc||0))+(c.let&&!c.lt&&!c.cs?6:0);if(w>bw){bw=w;best=c}}
 const c=best;if(!c)return;
 // A new officeholder hears from a resident within their first two quarters in office: the first letter is certain by the second.
 {const first=!G.inbox.some(i=>i.k=="con")&&!(G.con||[]).some(x=>x.cs);G.fc=first?(G.fc||0)+1:0;if(rnd()>.5&&!(first&&G.fc>=2))return}
 const LET=c.let&&!c.lt&&!c.cs;if(LET)c.lt=1;const CL=LET?null:conLaw(c);if(!CL&&!LET&&(G.sal[c.iss]||0)<=1&&G.inbox.some(i=>i.k=="con"&&!i.sub&&G.n.q-i.q<2))return; // fewer letters, each one about something live: a new letter on a quiet issue waits two quarters after the last
 c.lq=G.n.q;c.lc=(c.lc||0)+1;c.ll=CL?CL.s.id:null;
 // Three letters per concern, chosen by the constituent's own id and the quarter: the tenth letter about
 // welfare must not be the first one printed again.
 const L={hou:[`Rents in ${c.town} keep climbing faster than pay (a home costs about ${f1(h.h)} years of income in this state).`,`My landlord raised the rent again, and the lease says it can happen every year.`,`There is nowhere in ${c.town} that a nurse or a teacher can afford to live.`,`My son works full time and still lives in our basement, because rent would take half his pay.`,`We have been on a waiting list for an apartment since before our second child was born.`],
  wel:[`Poverty in ${sn(G.home)} is ${f1(h.pov)}%, and I see it every shift.`,`I work two jobs and still cannot cover rent and food.`,`The food bank line is longer every month, and the official numbers say things are improving.`,`My hours were cut in March, and we have been choosing which bill to pay late ever since.`,`A small raise cost me my child care help, so I ended up worse off for working more.`,`My pension has not moved in years, and the food bank is part of my month now.`,`My check goes to rent and medicine first, and it runs out by the twentieth.`],
  edu:[`The schools here are stretched thin, and good teachers keep leaving.`,`My daughter's class has ${28+Math.floor(hn(c.id,3)*10)} children and one teacher.`,`The district cut the arts and the bus routes in the same year.`,`Our high school has not had a full-time math teacher since the fall.`,`The textbooks my kids bring home are older than they are.`],
  hlt:[`My clinic has a waiting list for basic care, and people are going without.`,`I have a treatable condition and the appointment is eight months out.`,`The nearest emergency room is 40 minutes away since the hospital cut its wing.`,`My mother splits her pills to make them last, and she will not tell the doctor.`,`I pay for insurance every month and still cannot afford to use it.`],
  inf:[`The road past my house has been patched so often that the patches have patches.`,`The bridge on my route has been down to one lane for two years.`,`There is a pothole on my street that has bent two of my wheels.`,`Our water has been brown twice this year, and the notice came after we drank it.`,`The last bus leaves ${c.town} before my shift ends.`]},
  said=G.inbox.filter(i=>i.k=="con"&&!i.sub).slice(-12).map(i=>i.body).join(" "),fresh=(L,k)=>{for(let j=0;j<L.length;j++){const x=L[(k+j)%L.length];if(!said.includes(x))return x}return L[k%L.length]},/* two letters near each other never use the same sentence */
  /* a retired writer has a pension, not shifts or raises, and a worker the other way round; people who work for themselves have no shifts either, and a student writes about school as one */ LJ=L[c.iss].filter(x=>!(/student/.test(c.job)&&/\bmy kids\b|^My (daughter|son)\b/i.test(x))&&(/^retired|owner|farmer/.test(c.job)?!/\bshift\b|two jobs|My hours|small raise/.test(x):!/^My (pension|check)/.test(x))),/* two letters in a year about a law nobody can judge yet are enough: after that they write about the trouble itself */lk=CL&&/good|bad/.test((CL.st.v||{}).k),CQ=CL&&G.n.q-(CL.s.q||0)>(lk?20:12)?null/* a law is news for a few years: nobody writes seven years later as if it had just passed */:CL&&!lk&&G.inbox.filter(i=>i.k=="con"&&!i.sub&&i.sid===CL.s.id&&G.n.q-i.q<4).length>=2?null:CL,T=CQ?conLawQ(c,CQ):fresh(LJ,Math.floor(hn(c.id,G.n.q+c.iss.length)*LJ.length)),Q=fresh(CONQ,Math.floor(hn(CL?c.id:c.id+7,3)*CONQ.length)+(c.lc||0)),sv=CQ&&(CQ.st.v||{}).k=="bad"?CQ.s:null;
 post("con",{key:"c"+c.id,cid:c.id,lawId:sv?sv.id:null,sid:CQ?CQ.s.id:null,t:LET?`${c.nm} of ${c.town} writes again`:[`Letter from ${c.nm} of ${c.town}`,`${c.nm} writes about ${CATS[c.iss]}`,`${c.town}: a letter about ${CATS[c.iss]}`][(c.id+c.lc)%3],body:`${c.nm}, ${aAn(c.job)} ${c.job}, writes about ${CATS[c.iss]}: “${vxConPast(c)}${T} ${Q}”`,why:sv?`This resident is judging ${CL.mine!==0?"the measured result of your own law":"a law another member carried, so the result is not yours, but the answer is"}. A pledge to amend it opens the drafting desk with the law named, and the promise is due in six quarters; taking the case is a favor a resident remembers.`:LET?`You broke a pledge to them. ${plSays(c.iss,c)}`:plSays(c.iss,c),dl:3,opts:[{id:"pledge",l:LET?`Promise again to act on ${CATS[c.iss]}`:sv?`Pledge to amend the ${sv.t}`:`Pledge to act on ${CATS[c.iss]}`},{id:"help",l:"Have your office take their case"},{id:"ign",l:"Don’t reply"}]})}
// What an interest group says when a bill reaches the calendar: the same position, told three ways, so the
// tenth appearance is not the first paragraph again. The wording is a pure function of the bill, the group
// and their current relationship (no random numbers, nothing saved).
// One group has a plural name: "The Realtors & Builders oppose", but "The Chamber of Commerce opposes".
const grpPl=nm=>/ & [A-Z]\w+s$/.test(nm),grpVb=(nm,one,many)=>grpPl(nm)?many:one;
function grpBody(g,nm,b,x){const it=grpVb(nm,"it","they"),its=grpVb(nm,"its","their"),relW=G.grp[g].rel>=20?"strong":G.grp[g].rel<=-20?"poor":"neutral",ph=Math.floor(hn(b.id*7+g.length,5)*3)%3,bd=`${x.gs[g]>0?"support":"oppose"} “${b.t}”`,rs=x.bad[g]||"what the bill does";
 return ph==0?`The ${nm} ${grpVb(nm,"is","are")} ${x.gs[g]>0?"for":"against"} “${b.t}”; ${it} ${grpVb(nm,"points","point")} to ${rs}. Your standing with the group is ${relW}, and ${it} will count the vote.`:ph==1?`The ${nm} wrote to you ${x.gs[g]>0?"in support of":"against"} “${b.t}”. ${grpVb(nm,"Its","Their")} reason: ${rs}. Your standing with the group is ${relW}, and ${it} will remember how you vote.`:`The ${nm} ${grpVb(nm,"wants","want")} you to ${bd}, citing ${rs}. Your standing with the group is ${relW}; ${its} lobbyists will be in the gallery for the roll call.`}
// Why a group writes to you about this bill: the vote is close, the bill is yours, or there is a history between you (a standing that is not neutral, a pledge kept or broken). "" means a routine
// position, which stays on the bill's own page and does not come to the desk. Pure.
function grpCause(g,b,w){
 const old=(G.dl||[]).filter(d=>d.grp===g&&(d.st==="kept"||d.st==="broken")&&d.q>=G.n.q-8).slice(-1)[0];
 if(Math.abs(w.y-w.need)<=3)return`The count is close (${w.yf} Yea, ${w.nf} Nay, ${w.u} undecided; ${w.need} needed), so a few votes, yours included, may decide it.`;
 if(old)return old.st==="kept"?"They remember that you kept your last pledge to them.":"They remember that you broke your last pledge to them.";
 const r=G.grp[g].rel;return r>=20?"They count you as a friend and expect to hear from you.":r<=-20?"They have been against you, and this is a chance to change that.":""}
function genGrp(){const c=pch();if(!c||G.inbox.some(i=>i.k=="grp"&&i.st=="open"))return;const busy=G.inbox.some(i=>i.st=="open"&&(i.opts||[]).length>1),bs=G.bills.filter(b=>b.ch==c&&(b.st=="committee"||b.st=="calendar")&&!bottled(b)&&!G.dl.some(d=>d.bill==b.id&&d.grp)&&!G.inbox.some(i=>i.bill==b.id&&i.k=="grp"));
   for(const b of bs){const x=bx(bv(b,b.ver[b.ch]||b.p));let w=null;for(const[g,nm]of GROUPS){if(Math.abs(x.gs[g])>=.7&&rnd()<.6&&!(G.gpq&&G.gpq[g+blBase(b.t)]>G.n.q-12)){w=w||whipN(b,c);const own=b.sp.id===0&&!b.req;
  // A sponsor has already taken a side. Only an objection needs their attention.
  if(own&&x.gs[g]>0)continue;
  const cause=own?"It is your bill, so they brought their objection to you.":grpCause(g,b,w);if(!cause&&busy)continue; /* a routine position comes to the desk only in a quarter that would otherwise have nothing to decide */(G.gpq=G.gpq||{})[g+blBase(b.t)]=G.n.q;
  post("grp",{key:"g"+g+b.id,g,side:x.gs[g]>0?1:-1,bill:b.id,ch:b.ch,t:`The ${ownOf(nm)} position on “${b.t}”`,body:own?`The ${nm} ${grpVb(nm,"opposes","oppose")} “${b.t}” because of ${x.bad[g]||"its provisions"}. ${cause}`:grpBody(g,nm,b,x)+(cause?" "+cause:""),why:own?"Hearing them out helps your standing and promises no change to your bill. Ignoring them costs standing, and more when you then vote for the bill they oppose.":"Groups endorse and fund candidates they trust. A pledge wins their backing now and again when you keep it, and costs you heavily if you break it. Hearing them out keeps your hands free and earns a little more if you then vote their way. Ignoring a group costs standing, and more if you then vote against it.",dl:2,opts:[...own?[]:[{id:"pledge",l:`Pledge to ${x.gs[g]>0?"support":"oppose"} it`}],{id:"hear",l:"Hear them out, no promise"},{id:"ign",l:"Ignore"}]});return}}}}
// reintroduce a failed bill (BL-033). Returns the result line that closes the prompt, or null when the schedule has no room (the prompt stays open and nothing is filed).
// An identical bill that is already live in that chamber is refused with its name, whoever sponsors it; an amended text is a new bill and is welcome.
function refile(b){const opts=introOpts();if(!opts.includes(b.org)){msg="You no longer sit in that chamber.";return"You no longer sit in that chamber, so the bill could not be reintroduced."}
 const tw=liveTwin(b.org,b.p)||ownTwin(b.org,b.p);if(tw){msg=`“${tw.t}” is already moving through the ${CHN[tw.ch]}${tw.sp.id==0?" as your own bill":""}.`;return`Not reintroduced: “${tw.t}” (bill ${tw.id}) already does exactly this in the ${CHN[tw.ch]}.`}
 if(!canFile())return null;
 G.fl=(G.fl||0)+1;const nb=mkB(b.t,b.p.map(p=>({...p})),{id:0,p:G.me.p},h0(),G.bid++);nb.wit=b.wit;fileBill(nb,b.org,false);nb.att=.8;nb.pq=G.n.q;nb.lesson=b.why;msg="You reintroduced the bill.";CHV=b.org;/* the desk stays open: the next matter waits there */return`You reintroduced “${b.t}” (bill ${nb.id}).`}
// ---- stories: threads that emerge from simulation events and carry consequences
function storyOpen(s){G.sto.push(s);return s}
function scandal(m,ch,en){m.sc=1;const known=pch()==ch||m.rel!=0,s=storyOpen({id:G.iid++,k:"scandal",mid:m.id,ch,q:G.n.q,st:"open",lines:[{q:dt(),t:`An ethics probe targets ${m.nm} (${m.p}).`}].concat(en?[{q:dt(),t:`${en===1?"A colleague who holds a grudge is":"Colleagues who hold grudges are"} feeding the story to reporters.`}]:[]),stance:null});
 news(`Ethics probe targets ${m.nm} (${m.p})`,`Reports allege undisclosed donor ties. If on the ballot, the member loses about 3 points.${en?" Several colleagues with scores to settle are said to be behind the leak.":""}`,undefined,m);
 if(known&&pch()==ch)post("sto",{key:"sc"+m.id,sid:s.id,mid:m.id,ch,t:`Ethics probe: ${m.nm}`,body:`${m.nm} (${m.p}, ${FNAME(m.fac)}), your colleague in the ${CHN[ch]}, is under investigation over undisclosed donor ties. Reporters are asking where you stand.`,why:"If they’re guilty, standing by them costs you. If they’re cleared, calling for their head makes an enemy.",dl:2,opts:[{id:"call",l:"Call for resignation"},{id:"defend",l:"Defend them publicly"},{id:"quiet",l:"Stay out of it"}],pri:2})}
function scandalEnd(s){const m=who(s.mid);if(!m)return s.st="done";const guilty=hn(m.id,s.q)<(1-m.int)*.7+.1;s.st="done";m.sc=0;const st=s.stance;
 if(guilty&&s.ch=="USS"&&typeof senAppOpen=="function"&&senAppOpen(m)){news(`${m.nm} to resign from the Senate`,`The senator will step down once Governor ${G.me.nm} names a successor.`,undefined,m);s.lines.push({q:dt(),t:`${m.nm} agreed to resign.`});if(st=="defend")pub("scandal",-4,`You stood by ${m.nm} before the scandal was proven`);else if(st=="call")pub("scandal",2,`You called out ${m.nm} early`);return}
 if(guilty){let vac=null;const ch=s.ch,i=members(ch).indexOf(m);if(i>=0){retire(m,"retired",`Resigned from the ${CHN[ch]} amid scandal`);const sc=typeof mdSucceed=="function"?mdSucceed(m,ch):null,seat={st:m.st,dist:m.dist,cls:m.cls,dl:m.dl};if(sc){seatIn(members(ch),i,sc,seat,ch);if(sc.app)sc.w.appt=1;chron(sc.w,`${sc.how}, taking the ${CHN[ch]} seat ${m.nm} left`);alog("vacancy",`${sc.w.nm} (${sc.w.p}) takes the ${CHN[ch]} seat ${m.nm} vacated, ${sc.how}, moving up from the ${CHN[sc.from.ch]}.`,{w:2,ids:[sc.w.id,m.id],st:m.st||G.home});vac=sc}else members(ch)[i]=seatNew(Object.assign(nmem(m.dl,m.p),{st:m.st,dist:m.dist,cls:m.cls}),ch);IX=null;organize(ch)}news(`${m.nm} resigns amid scandal`,`The ${CHN[ch]} member leaves after the ethics probe found the donor ties were concealed.${vac?` ${vac.w.nm} (${vac.w.p}), ${vac.how}, takes the seat.`:""}`,undefined,m);s.lines.push({q:dt(),t:`${m.nm} resigned after the probe.`});
  if(st=="defend")pub("scandal",-4,`You stood by ${m.nm} before the scandal was proven`);else if(st=="call")pub("scandal",2,`You called out ${m.nm} early`)}
 else{news(`${m.nm} cleared by ethics panel`,"The investigators found no violation.",undefined,m);s.lines.push({q:dt(),t:`${m.nm} was cleared.`});
  if(st=="call"){remember(m,"slight",-12,"called for their resignation before they were cleared",0);pub("scandal",-.8,"You rushed to judgment on a colleague who was cleared")}else if(st=="defend"){remember(m,"help",10,"stood by them during the ethics probe",0);pub("scandal",.5,`You stood by ${m.nm}, who was cleared`)}}}
function rivalCheck(){return;/* rivalries are now the "rvl" story (stories.js); this notice stays only so older saves can finish theirs */for(const c of CHALL){for(const m of members(c)){if(m.P||m.rv||m.rel>-45||!(m.bt||m.rel<=-60)||!(m.yrs>=3||m.id==G.ld[c].lead))continue;m.rv=1;
  const s=storyOpen({id:G.iid++,k:"rival",mid:m.id,ch:c,q:G.n.q,st:"open",lines:[{q:dt(),t:`${m.nm} (${m.p}) has become your rival: ${(m.mem.filter(e=>e.w<-3).slice(-1)[0]||{t:"a string of slights"}).t}.`}]});
  if(pch()==c)post("sto",{key:"rv"+m.id,sid:s.id,mid:m.id,ch:c,t:`${m.nm} is now your rival`,body:`${m.nm} (${FNAME(m.fac)}) has turned on you. ${(m.mem.filter(e=>e.w<-3).slice(-2).map(e=>e.t)).join("; ")||"The relationship has soured."}. They will work against your bills in committee and on the floor.`,why:"A rival drags down every bill you file. Reconcile, or live with it. Rivalries end when trust recovers.",dl:3,opts:[{id:"reach",l:"Reach out (1 slot)"},{id:"ign",l:"Ignore it"}],pri:2});return}}}
function leadChallenge(){const c=pch();if(!c||c=="USS"&&false||G.sto.some(s=>s.k=="lead"&&s.st=="open")||G.n.q<6||rnd()>.07)return;const ld=G.ld[c],M=members(c),maj=M.filter(m=>m.p==ld.maj&&!m.P),L=who(ld.lead);if(!L||L.P)return;
 const ch=maj.filter(m=>m.id!=L.id&&m.amb>.7&&m.yrs>=2).sort((a,b)=>b.amb-a.amb)[0];if(!ch)return;
 const s=storyOpen({id:G.iid++,k:"lead",mid:ch.id,lid:L.id,ch:c,q:G.n.q,st:"open",lines:[{q:dt(),t:`${ch.nm} challenges ${L.nm} for the ${LEADN[c]||"leadership"}.`}]}),fol=maj.filter(m=>m.rel>=15).length;
 news(`${ch.nm} challenges ${L.nm}`,`A rebellion in the ${CHN[c]} ${ld.maj=="D"?"Democratic":"Republican"} caucus: ${ch.nm} (${FNAME(ch.fac)}) wants to replace ${L.nm}.`,undefined,ch);
 post("sto",{key:"ld"+s.id,sid:s.id,mid:ch.id,ch:c,t:`Leadership fight in the ${CHN[c]}`,body:`${ch.nm} (${FNAME(ch.fac)}) is challenging ${L.nm} (${FNAME(L.fac)}) for the top job. ${ld.maj==G.me.p?"":`You have no vote in the ${ld.maj=="D"?"Democratic":"Republican"} caucus, but your word can still move votes there. `}${fol?`${fol} member${fol==1?" of the caucus regards":"s of the caucus regard"} you as a friend and may follow your lead.`:"Nobody in that caucus counts you as a friend yet."} ${dlFightH(s)}`,why:"The leader schedules every floor vote and shapes committees. Back the winner and you gain a friend; back the loser and you make an enemy; stay out and the winner remembers that too, though far less sharply.",dl:1,opts:[{id:"inc",l:`Back ${L.nm}`},{id:"chal",l:`Back ${ch.nm}`},{id:"count",l:"Count the caucus before you choose (1 slot)"},{id:"stay",l:"Stay neutral"}],pri:2})}
function leadEnd(s){const c=s.ch,ld=G.ld[c],M=members(c).filter(m=>m.p==ld.maj),L=who(s.lid),ch=who(s.mid);s.st="done";if(!L||!ch)return;const r=dlContest(s,s.stance);if(!r)return;const a=r.n,b2=r.y;
 const win=b2>a?ch:L,lose=win==ch?L:ch;if(win==ch){G.lov[c]=ch.id;organize(c)}
 {const wait=r.late.filter(m=>(win==ch?r.sup:r.inc).includes(m));s.lines.push({q:dt(),t:`${win.nm} wins the caucus vote ${Math.max(a,b2)}–${Math.min(a,b2)}.${r.lead&&wait.length?` ${dlNames(wait.slice(0,2).map(m=>m.nm))} waited to see who was ahead, and then joined the winner.`:""}`})}news(`${win.nm} ${win==ch?"ousts "+L.nm:"survives challenge"}`,`The ${CHN[c]} caucus voted ${Math.max(a,b2)}–${Math.min(a,b2)} ${win==ch?"to replace the leader":"to keep the leader"}.`,undefined,win);
 if(s.stance=="stay"){if(win&&!win.P)remember(win,"note",-1.5,"stayed neutral in the leadership fight",0);digest(`You stayed neutral in the ${CHN[c]} leadership fight. ${win.nm} won and noted that you stayed out of it.`);return}const mine=s.stance=="chal"?ch:L;if(mine==win){remember(win,"help",6,"backed them in the leadership fight",0);pub("lead",.8,`You backed the winner in the ${CHN[c]} leadership fight`);digest(`${win.nm} won the ${CHN[c]} leadership fight. You backed them, and they will remember it.`)}else{remember(win,"slight",-7,"backed their opponent in the leadership fight",0);if(win==ch||win==L)pub("lead",-.6,`You backed the loser in the ${CHN[c]} leadership fight`);digest(`${win.nm} won the ${CHN[c]} leadership fight. You backed ${lose.nm}, and ${win.nm} will remember it.`)}}
function storyAct(it,oid){const s=G.sto.find(x=>x.id==it.sid),m=it.mid?who(it.mid):null;if(!s||s.st!=="open"){it.st=oid==="auto"?"expired":"done";it.end=G.n.q;it.res=s?"That story has already concluded.":"Noted.";return}
 const done=t=>{it.st=oid=="auto"?"expired":"done";it.res=t;it.end=G.n.q;s.lines.push({q:dt(),t})};
 if(s.k=="scandal"){s.stance=oid=="auto"?"quiet":oid;done(oid=="call"?"You called for their resignation.":oid=="defend"?"You defended them publicly.":"You stayed out of it.")}
 else if(s.k=="rival"){if(oid=="reach"){if(!m||m.out?.how==="died")return done("That colleague is no longer available.");if(G.cap<1){msg="Your schedule is full this quarter.";it.st="open";return}G.cap--;const ok=hn(m.id,G.n.q+3)<.3+.006*(m.rel+60);remember(m,ok?"help":"slight",ok?12:-2,ok?"accepted your attempt to clear the air":"rebuffed your attempt to clear the air",0);done(ok?`${m.nm} accepted a truce.`:`${m.nm} rebuffed you.`)}else done("You let it lie.")}
 else if(s.k=="lead"){if(oid=="count"){if(G.cap<1){msg="Your schedule is full this quarter.";return}G.cap--;it.body=`${it.body} ${dlCount(s)}`;it.opts=it.opts.filter(o=>o.id!="count");msg="You counted the caucus. The choice is still yours.";return}s.stance=oid=="auto"?"stay":oid;s.at=G.n.q+1;done(oid=="inc"?"You backed the incumbent.":oid=="chal"?"You backed the challenger.":"You stayed neutral.")}}
function storyTick(){for(const s of G.sto){if(s.st!="open")continue;
  if(s.k=="scandal"&&G.n.q>=s.q+2)scandalEnd(s);
  else if(s.k=="rival"){const m=who(s.mid);if(!m||m.rel>-10){s.st="done";if(m){m.rv=0;s.lines.push({q:dt(),t:`You and ${m.nm} are on speaking terms again.`})}}}
  else if(s.k=="lead"&&G.n.q>=s.q+1&&(G.n.q>=(s.at||s.q+1)))leadEnd(s)}
 G.sto=G.sto.filter(s=>s.st=="open"||G.n.q-(s.q||0)<24).slice(-30);
 if(rnd()<.5)rivalCheck();leadChallenge()}
// ---- consequences that arrive later: pledges come due, laws are judged by what actually happened
const qlab=q=>"Q"+(((q%4)+4)%4+1)+" "+(2027+Math.floor(q/4));
// a memorable moment: a full-screen dossier card for the achievements that matter (laws, leadership, saved jobs), with the concrete consequences
function moment(k,kicker,title,lines){G.mm=G.mm||[];if(G.mm.some(x=>x.k==k))return;G.mm.push({k,kicker,title,lines:lines.filter(Boolean),q:dt()})}
function mmNext(){if(G.mm&&G.mm.length)G.mm.shift();render()}
function momentH(){const m=G&&G.mm&&G.mm[0];if(!m)return"";const mood=/^veto/.test(String(m.k))?"veto":/^law/.test(String(m.k))?"law":/^office/.test(String(m.k))?"office":/^lose/.test(String(m.k))?"lose":/^removed/.test(String(m.k))?"removed":"plain",
 glyph={law:"\u00A7",office:"\u2605",veto:"VETO",lose:"",removed:"",plain:""}[mood],
 tiles=m.lines.map((l,i)=>{const lab=typeof l==="string"?"":String(l[0]).replace(/:\s*$/,""),txt=typeof l==="string"?l:l[1],v=/\b(?:votes?|passed|yeas?|convict)\b/i.test(lab+" "+txt)?/(?<![\d$,.])(\d+)(?: to convict)?\s*(?:to|\u2013|-|, |and)\s*(?:Nays?\s*)?(\d+)(?![\d,.]*\d)/i.exec(txt):null,bar=v&&+v[1]+ +v[2]>0?`<span class="mmt-bar" role="img" aria-label="${+v[1]} for, ${+v[2]} against"><i style="width:${Math.round(+v[1]/(+v[1]+ +v[2])*100)}%"></i></span>`:"";
  return`<div class="mmt${i===0?" mmt-lead":""}"><p>${lab?`<b>${esc(lab)}:</b> `:""}${esc(txt)}</p>${bar}</div>`}).join("");
 return`<div class="mm" data-mood="${mood}" role="dialog" aria-label="${esc(m.kicker)}"><div class="mmc mmc-cine"><div class="mmh">${momentScene(m)}<div class="mmh-shade"></div><div class="mmh-t"><small class="kick">${esc(m.kicker)} \u00B7 ${esc(m.q)}</small><h2>${esc(m.title)}</h2></div><span class="mmh-face">${G.me?portrait(G.me,120,"priority"):""}<small>${esc(G.me&&G.me.nm||"")}</small></span>${glyph?`<span class="mmh-seal" aria-hidden="true">${glyph}</span>`:""}</div><div class="mmb">${tiles}</div><div class="mmf"><button class="big" onclick="mmNext()">${G.mm.length>1?`Continue (${G.mm.length-1} more)`:"Continue"}</button></div></div></div>`}
function milestone(k,t){if(G.ms.some(x=>x.k==k))return;G.ms.push({k,q:dt(),t});alog("people",t+".",{w:2,ids:[0]});if(!/^(won|back|prim)/.test(k))news(t,"A career milestone, recorded in your history and on the record your rivals will run against."); // election milestones already ran as the election-night story; a second headline for the same night only repeats it
 digest(t)}
// History uses dt() labels. Keep the old bill-date fallback for undated saves.
function billEventQuarter(e){
 const stamp=/^Q([1-4]) (\d{4})$/.exec(e.q);
 return stamp?(Number(stamp[2])-2027)*4+Number(stamp[1])-1:null;
}
function pledgeEventInWindow(d,e){
 const quarter=billEventQuarter(e);
 if(quarter==null)return true;
 return (d.q==null||quarter>=d.q)&&(d.due==null||quarter<=d.due);
}
// Only an actual docket outcome voids a bill promise. Missing records alone prove nothing.
function voidDeals(){
 let live,closed;const ended=[];
 for(const d of G.dl||[])if(d.st==="open"&&d.k==="favor"&&d.by==="them"&&G.n.q-d.q>=16){d.st="void";d.end=G.n.q;d.why="You never called the favor in, and it lapsed after four years."}
 for(const d of G.dl||[]){
  if(!d.bill||(d.st!=="open"&&!(d.st==="void"&&d.end==null&&!d.why)))continue;
  if(!live)live=new Set(G.bills.map(b=>String(b.id)));
  if(live.has(String(d.bill)))continue;
  if(!closed){
   closed=new Map();
   for(const list of [G.done,G.arch||[]])for(const b of list)if(!closed.has(String(b.id)))closed.set(String(b.id),b);
  }
  const b=closed.get(String(d.bill));
  // A void promise saved before reasons were recorded gets its end quarter and a reason now; an unknown bill still explains itself.
  if(!b&&d.st!=="void")continue;
  const wasOpen=d.st==="open";d.st="void";d.end=G.n.q;
  d.why=!b?"The bill left the docket without the required vote.":b.st==="law"?"The bill became law without the vote this promise required.":
   b.st==="dead"?`The bill died before the vote this promise required (${String(b.why||"").split(/(?<=[.;:])\s/)[0].replace(/[.;:]+$/,"").replace(/^./,c=>c.toLowerCase())||"it never reached the floor"}).`:"The bill left the docket without the required vote.";
  if(wasOpen)ended.push(d);
 }
 voidNote(ended);
}
function endorseSettle(yr){for(const d of G.dl||[]){if(d.st!="open"||d.k!="endorse"||d.by!="me")continue;const m=who(d.mid);
  if(!m){d.st="void";d.end=G.n.q;d.why="The member you endorsed is no longer in the record.";continue}
  const offeredYear=2027+Math.floor(d.q/4);
  const q0=Math.max(offeredYear,d.yr||0);
  // New offers are pinned to an election; older saves may lack a target year. The result of a pinned election is recorded on election night (Q4), after that
  // quarter's settlement, so it is read here first and a result is only called missing after the election year is over. Only a result from that election counts.
  const pinned=d.fromOffice!=null&&d.yr!=null,lim=pinned?d.yr:yr,qLim=(lim-2027)*4+4;
  // An existing title or earlier election in the same year cannot win a new endorsement.
  const newSeat=m.mv!=null&&m.mv!==d.fromMove&&m.mv>=q0&&m.mv<=lim;
  const executive=["Governor","President"].includes(m.now)&&yr>=q0&&(m.mv==null||m.mv<=lim)&&
    (d.fromOffice!=null?d.fromOffice!==m.now:(m.car||[]).some(x=>x.q>=d.q&&x.t==="Became "+m.now.toLowerCase()));
  const out=m.out&&m.out.q>=d.q&&(!pinned||m.out.q<=qLim)?m.out:null;
  if(out&&out.how=="defeated"&&yr>=q0){d.st="lost";d.end=G.n.q;d.why=`${m.nm} lost the race.`;remember(m,"slight",-1.5,"lost the race you endorsed them for",0);pub("endorse",-.5,`${m.nm}, whom you endorsed, lost`);digest(`${m.nm}, whom you endorsed, lost. Their opponents will remember who stood with them.`)}
  else if(out&&(out.how=="retired"||out.how=="died")&&!m.now){d.st="void";d.end=G.n.q;d.why=out.how=="died"?`${m.nm} died before the race was decided.`:`${m.nm} left the race before it was decided.`}
  else if(newSeat||executive){d.st="won";d.end=G.n.q;d.why=`${m.nm} won${executive?` and became ${m.now}`:" the seat"}.`;remember(m,"help",4,"your endorsement helped carry them to victory",0);pub("endorse",.4,`${m.nm}, whom you endorsed, won`);digest(`${m.nm}, whom you endorsed, won. They will remember who stood with them.`)}
  else if(d.ran&&yr>=q0&&(!pinned||yr>d.yr||G.n.q>=qLim-1)){d.st="lost";d.end=G.n.q;d.why=d.ran==="prim"?`${m.nm} lost the primary.`:`${m.nm} won the primary and lost in November.`;pub("endorse",-.5,`${m.nm}, whom you endorsed, lost`);remember(m,"help",1,"you stood with them in a race they lost",0);digest(`${m.nm}, whom you endorsed, lost ${d.ran==="prim"?"the primary":"in November"}. The papers put your name in the story too.`)}
  else if(pinned&&yr>d.yr){d.st="void";d.end=G.n.q;d.why="The election ended without a recorded result for this endorsement."}
  else if(G.n.q>=d.q+20||(d.yr>offeredYear&&yr>d.yr)){d.st="void";d.end=G.n.q;d.why=`${m.nm} never entered a recorded race for this endorsement.`}}}
// Leaving office (defeat, resignation, retirement) makes a promise that needs a seat impossible to keep: the promise closes as void, with the reason, instead of counting as a lie.
function pledgesLapse(){if(G.off>=0)return;const ended=[];for(const d of G.dl){if(d.st!="open"||d.by!="me"||!(d.cid||d.bill||d.grp&&d.iss))continue;d.st="void";d.end=G.n.q;d.why="You left office before this promise came due, so it could not be kept or broken.";ended.push(d)}voidNote(ended)}
function pledgesDue(){
 pledgesLapse();voidDeals();endorseSettle(2027+Math.floor(G.n.q/4));
 for(const d of G.dl){if(!plMine(d))continue;
  // Committee and passage credit follows the proposal. At signature use the enacted text,
  // falling back to the proposal only for records that lack a final version.
  const xl=exLv();
  const qualifies=b=>(b.sp.id==0&&!b.req||b.req&&xl&&b.lvl==xl)&&(b.qn||0)>=d.q-1&&(b.hist||[]).some(e=>
   ["markup","passage","law"].includes(e.ev)&&pledgeEventInWindow(d,e)&&
   !(e.ev==="markup"&&/ (?:refused to hold a markup|put the markup off to next quarter)\.$/.test(e.t||""))&&
   (e.ev==="law"&&Array.isArray(b.fin)?b.fin:b.p||[]).some(p=>pledgeIssue(d.iss,p)));
  const hit=G.bills.some(qualifies)||G.done.some(qualifies)||plActed(d);
  const c=G.con.find(x=>x.id==d.cid);if(hit){closeDeal(d,true);if(c){c.mood+=1.5;delete c.let;delete c.lt}}else if(G.n.q>=d.due){closeDeal(d,false,xl&&!d.law?"no order, budget increase or request on the issue came in time":"no bill on the issue reached markup in time");if(c){c.mood-=2;c.let=1;delete c.lt}}}
}
// Interest groups answer what the player enacts, twice: when it passes (by the stance each group holds on the text) and six quarters later (by whether the thing they care about actually got better or worse).
// Labor and business judge by unemployment, tenants by housing costs. A group that backed a law that failed its own test turns on the sponsor; one that opposed a law that worked says so.
const GCON={lab:["du",.6],cha:["du",.6],ten:["dh",.25]};
// Side effects: how each industry's share of the state's jobs moved against the average of the other states over the same quarters. A law is judged on what it was for; this names what else moved.
const indNow=()=>{const o=Object.values(G.S).filter(s=>s.id!=G.home&&s.ec);return{h:h0().ec.ind.map(x=>x.e),o:IND.map((_,i)=>o.reduce((t,s)=>t+s.ec.ind[i].e,0)/Math.max(1,o.length))}};
// public finances: a state's reserves as a share of one year's revenue, against the average of the other states (the same difference-in-differences logic as jobs)
const fiNow=()=>{const f=s=>s.res/Math.max(1,s.rv||rev(s)),o=Object.values(G.S).filter(s=>s.id!=G.home&&s.ec);return{h:f(h0()),o:o.reduce((t,s)=>t+f(s),0)/Math.max(1,o.length)}};
// households: disposable income of each income fifth against the average of the other states
const hhNow=()=>{const f=s=>s.ec.hh.map(z=>z.disp),o=Object.values(G.S).filter(s=>s.id!=G.home&&s.ec&&s.ec.hh),a=f(h0());return{h:a,o:a.map((_,c)=>o.reduce((t,s)=>t+s.ec.hh[c].disp,0)/Math.max(1,o.length))}};
// the ledger of one law: what it did to households (jobs, poverty, housing), businesses (industry jobs against other states), interest groups, voters and the treasury, at 2, 6 and 12 quarters
// (the 6-quarter review also moves public opinion and group standing; the other horizons only record, so the player can watch effects build or fade)
// ---- evidence for the ledger (docs/research/law-ledger.md). A law is never credited with what the whole country, an earlier trend or other laws did.
// quarterly record of the home state against the national trend (unemployment) and against the other states (poverty, housing): the baseline for pre-enactment trends and the normal size of swings
function trRec(){const T=G.tr=G.tr||[];if(T.length&&T[T.length-1].q==G.n.q)return;const h=h0(),o=othersAvg();T.push({q:G.n.q,u:+(h.u-G.n.u).toFixed(3),p:+(h.pov-o.p).toFixed(3),h:+(h.h-o.h).toFixed(3)});if(T.length>48)T.shift()}
const othersAvg=()=>{const o=Object.values(G.S).filter(s=>s.id!=G.home&&s.ec),av=f=>o.reduce((t,s)=>t+f(s),0)/Math.max(1,o.length);return{p:av(s=>s.pov),h:av(s=>s.h)}};
// slope per quarter of each measure over the (up to) eight quarters before now, or null with fewer than four records: what the state was already doing before the law
function trSlope(){const T=(G.tr||[]).slice(-8);if(T.length<4)return null;const a=T[0],b=T[T.length-1],n=Math.max(1,b.q-a.q);return{u:(b.u-a.u)/n,p:(b.p-a.p)/n,h:(b.h-a.h)/n}}
// the normal size of a quarter-to-quarter swing in each measure (standard deviation of changes), or null with fewer than six records
function trNoise(){const T=G.tr||[];if(T.length<6)return null;const sd=f=>{const d=[];for(let i=1;i<T.length;i++)d.push(f(T[i])-f(T[i-1]));const m=d.reduce((a,b)=>a+b,0)/d.length;return Math.sqrt(d.reduce((a,b)=>a+(b-m)*(b-m),0)/d.length)};return{u:sd(x=>x.u),p:sd(x=>x.p),h:sd(x=>x.h)}}
// what else was going on: how much of the law was in force, which other laws took effect in the same window, whether a national swing hit
// Exact enacted record; legacy saves may match only an unambiguous title and enactment quarter.
function policyLaw(s,h){if(s.state&&s.state!==G.home)return null;const ls=h.laws||[];if(s.lawRef!=null)return ls.find(l=>l.id===s.lawRef)||null;const matches=ls.filter(l=>l.q===s.q&&String(l.title).replace(/^\[Federal\]\s*/,"")===s.t);return matches.length===1?matches[0]:null}
function lgContext(s,k){const h=h0(),L=policyLaw(s,h),c={matched:!!L,impl:null,court:0,ov:[],ovn:0,own:0,bundle:0,shock:null};
 if(L){const it=L.items.filter(x=>x.p&&x.p.t!="repeal");if(it.length){c.impl=+(it.filter(x=>(x.start==null?L.q:x.start)<=s.q+k&&x.st!="void"&&x.st!="enj").length/it.length).toFixed(2);c.court=it.filter(x=>x.st=="enj"||x.st=="void").length}}
 // Competing laws: another law of this state that took effect in the same window. A federal statute binds the comparison
 // states too, so it moves both sides of the comparison and cannot explain this state's difference from them; counting it
 // would penalise every law for a national policy. `ovn` is the whole window (`ov` names the first four for the record).
 const comp=(h.laws||[]).filter(l=>l!==L&&l.st!="repealed"&&l.q>=s.q-1&&l.q<=s.q+k&&!l.fed&&!/^\[Federal\]/.test(l.title||""));
 c.ovn=comp.length;c.ov=comp.map(l=>l.title).slice(0,4);
 c.own=L?(L.items||[]).filter(x=>x.p).length:0;c.bundle=comp.reduce((a,l)=>a+((l.items||[]).length),0);
 const sw=G.n.u-s.nu;if(Math.abs(sw)>=1.2)c.shock=+sw.toFixed(1);return c}
// Placebo bands. Every measure is the home state's change since enactment against the pack (unemployment: the national trend; others: the average of the other states). To know how big a
// change is by chance alone, the same figure is computed for each of the other states, which passed no such law: twice the spread of those placebo changes is the band. A change inside
// the band is not evidence of anything. Measures: unemployment, poverty, housing costs, reserves (points of a year's revenue) and disposable income of the five income fifths.
const LGM=[["u",s=>s.u],["p",s=>s.pov],["h",s=>s.h],["r",s=>100*s.res/Math.max(1,s.rv||rev(s))],...[0,1,2,3,4].map(c=>["c"+c,s=>s.ec.hh[c].disp])];
function lgVals(){const ids=Object.keys(G.S).filter(id=>G.S[id].ec&&G.S[id].ec.hh),v={};for(const[m,f]of LGM)v[m]=ids.map(id=>+f(G.S[id]).toFixed(3));return{ids,v}}
function lgRel(b0,nu0){const b1=lgVals(),hi=b1.ids.indexOf(G.home),out={};if(hi<0||b0.ids.length!=b1.ids.length||b0.ids.some((x,i)=>x!=b1.ids[i]))return null;
 for(const[m]of LGM){const a0=b0.v[m],a1=b1.v[m],ot=a0.map((_,j)=>j).filter(j=>j!=hi),mean=a=>ot.reduce((t,j)=>t+a[j],0)/ot.length,ratio=m[0]=="c",X0=m=="u"?nu0:mean(a0),X1=m=="u"?G.n.u:mean(a1);
  const rel=j=>ratio?100*((a1[j]/Math.max(1e-9,a0[j]))/(X1/Math.max(1e-9,X0))-1):(a1[j]-a0[j])-(X1-X0),pl=ot.map(rel),mu=pl.reduce((a,b)=>a+b,0)/pl.length,sd=Math.sqrt(pl.reduce((a,b)=>a+(b-mu)*(b-mu),0)/pl.length);
  out[m]={v:rel(hi),b:2*sd}}return out}
// Twelve quarters on, the six-quarter result is read again: does it hold, reverse, or fade into the normal swing? The
// six-quarter verdict is recomputed from its own entry, so older saves need no new field. Pure: reads ledgers only.
function lgTwelve(s){if(!s||!s.lg||!s.lg[6]||!s.lg[12])return null;const six=lgStory(Object.assign({},s,{lg:{6:s.lg[6]}})),now=lgStory(s),
 // the underlying verdict, before the evidence gate: persistence is read from the figures, not re-attributed
 // only a verdict the six-quarter review actually acted on can be confirmed or fade; the second reading itself is
 // taken before the evidence gate, because it asks whether the measured difference is still there
 k6=six&&six.v?six.v.k:null,k12=now&&now.raw,d6=k6=="good"?1:k6=="bad"?-1:0,d12=k12=="good"?1:k12=="bad"?-1:0,
 // Persistence is read from the twelve-quarter figures, not attributed again: the question is whether the measured
 // difference is still there, and the weight of any second consequence comes from the evidence of the six-quarter
 // claim being checked (lgConf6), so a crowded second window cannot deny a well-measured early result.
 state=!d6?"none":d12===d6?"held":d12?"reversed":k12=="flat"?"faded":k12?"unclear":"none";
 return{k6,k12,d6,d12,state,cf:lgConf6(s)}}
// the confidence of the six-quarter claim, which is what the second reading is about
function lgConf6(s){const e=s&&s.lg&&s.lg[6];if(!e)return 0;const n=e.ev?e.ev.n:0,ov=e.cx?(e.cx.ovn!=null?e.cx.ovn:(e.cx.ov?e.cx.ov.length:0)):0;return +([0,.25,.6,1][Math.min(3,n)]/(1+ov*.5)).toFixed(2)}
function lawLedger(s,k){const h=h0(),nat=G.n,o=othersAvg(),sl=s.pt,nz=trNoise(),pre=!!(sl&&s.o0),R=s.bv?lgRel(s.bv,s.nu):null,r2=x=>+x.toFixed(2);
 // measures: unemployment against the national trend; poverty and housing costs against the other states. With a recorded baseline (R) the figure is already relative to the other states, so the state's own pre-law drift is NOT extrapolated on top: measured against a no-law copy of the same state, that extrapolation overstated unemployment effects by more than 2x in 13% of laws and flipped their sign in 16% (4% without it). Only a law with no recorded baseline falls back to the pre-law drift.
 const raw={u:R?R.u.v:(h.u-s.u)-(nat.u-s.nu),p:R?R.p.v:s.o0?(h.pov-s.pov)-(o.p-s.o0.p):h.pov-s.pov,h:R?R.h.v:s.o0?(h.h-s.h)-(o.h-s.o0.h):h.h-s.h},adj=m=>R?raw[m]:raw[m]-(sl?sl[m]*k:0),e={q:k,du:r2(adj("u")),dp:r2(adj("p")),dh:r2(adj("h")),raw:{u:r2(raw.u),p:r2(raw.p),h:r2(raw.h)}};
 if(R)e.bd={u:r2(R.u.b),p:r2(R.p.b),h:r2(R.h.b),r:r2(R.r.b),c:[0,1,2,3,4].map(c=>r2(R["c"+c].b))};else if(nz)e.bd={u:r2(1.5*nz.u*Math.sqrt(k)),p:r2(1.5*nz.p*Math.sqrt(k)),h:r2(1.5*nz.h*Math.sqrt(k))};
 const cx=lgContext(s,k);e.cx=cx;let sc=3;const why=[];if(cx.impl!=null&&cx.impl<1){sc--;why.push(`only ${Math.round(cx.impl*100)}% of its provisions were in force by then`)}if(cx.court){sc--;why.push("a court has blocked part of it")}
 const ovn=cx.ovn!=null?cx.ovn:(cx.ov||[]).length;if(ovn){sc-=ovn>=3?2:1;const nm=cx.ov&&cx.ov.length?cx.ov.slice(0,3).join(", ")+(ovn>cx.ov.length?", …":""):"";why.push(`${ovn} other law${ovn>1?"s":""} took effect in the same period${nm?` (${nm})`:""}`);const sh=cx.own+cx.bundle;if(sh>0&&cx.own/sh<.34)why.push(`this law is about ${Math.round(100*cx.own/sh)}% of the measures that took effect in that period`)}if(cx.shock){sc--;why.push(`a national swing of ${Math.abs(cx.shock)} points in unemployment hit during this period`)}if(!pre){sc--;why.push("there is no record of the state’s trend before the law")}if(!R&&!nz){sc--;why.push("too little history to tell normal swings from effects")}if(k<6){sc--;why.push("it is early")}
 if(!R){sc=Math.min(sc,1);why.push("no baseline estimate was recorded for this law, so ordinary swings between states cannot be told from its effects")}
 if(cx.matched===false){sc=0;why.push("no enacted law could be matched to this entry")}
 if(s.scope==="F"||policyLaw(s,h)?.fed){sc=Math.min(sc,1);why.push("a nationwide law affects the comparison states too; these comparisons cannot isolate its national effect")}
 e.ev={n:Math.max(0,sc),why};
 if(R){e.dr=r2(R.r.v);e.hq=[0,1,2,3,4].map(c=>+R["c"+c].v.toFixed(1))}
 else{if(s.fi){const n=fiNow();e.dr=+(((n.h-s.fi.h)-(n.o-s.fi.o))*100).toFixed(1)}if(s.hq){const n=hhNow();e.hq=n.h.map((v,c)=>+(100*((v/Math.max(1,s.hq.h[c]))/(n.o[c]/Math.max(1,s.hq.o[c]))-1)).toFixed(1))}}
 if(s.ie)e.se=sideFx(s);(s.lg=s.lg||{})[k]=e;if(k>=6)lgRemember(s,k);return e}
// the colleagues who voted for the law remember how it turned out (through remember(), so the vote model sees it): a law that worked is credit, one that backfired is blame; a verdict that changes at twelve quarters is felt again at half strength
// how far a measured outcome may be pinned on this law (0-1): the evidence score of the latest ledger entry (overlapping laws, implementation, court action, national shocks, missing trend history), shared among laws that took effect in the same window
function lgConf(s){const L=s&&s.lg;if(!L)return{n:0,w:0};const k=[12,6,2].find(x=>L[x]);if(!k)return{n:0,w:0};const e=L[k],n=e.ev?e.ev.n:0,ov=e.cx?(e.cx.ovn!=null?e.cx.ovn:(e.cx.ov?e.cx.ov.length:0)):0;return{n,w:+([0,.25,.6,1][Math.min(3,n)]/(1+ov*.5)).toFixed(2)}}
// colleagues who voted for the law remember how it turned out, in proportion to how far the ledger can pin the outcome on the law; with thin evidence the verdict is "inconclusive" and nothing is remembered
function lgRemember(s,k){const st=lgStory(s);if(!st||st.early||st.thin||!s.vy||!s.vy.length)return;const c=st.v.k=='good'?1:st.v.k=='bad'?-1:0;if(!c||s.vc===c)return;const f=lgConf(s);if(f.n<2)return;const w=(s.vc?c*.75:c*1.5)*Math.max(.4,f.w);s.vc=c;const t=c>0?`voted for ${s.t}, and it worked`:`voted for ${s.t}, and it backfired`;for(const id of s.vy){const m=who(id);if(m&&!m.P)remember(m,c>0?'help':'slight',w,t,s.id||0)}}
function sideFx(s0){if(!s0.ie)return[];const n=indNow(),out=[];IND.forEach((r,i)=>{if(r[0]=="gov"||s0.ie.h[i]<.02)return;const pc=100*(((n.h[i]-s0.ie.h[i])-(n.o[i]-s0.ie.o[i]))/s0.ie.h[i]);if(Math.abs(pc)>=4)out.push([r[1],+pc.toFixed(1)])});
 return out.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,2)}
function grpLaw(x,xr){const gs={},rx=[];for(const[g]of GROUPS){const v=x.gs[g];if(Math.abs(v)<.25)continue;gs[g]=+v.toFixed(2);G.grp[g].rel=cl(G.grp[g].rel+v*(xr?4:7),-100,100);rx.push(`${GNAME(g)} ${v>0?"welcomed":"opposed"} it`)}
 if(rx.length)digest(`${rx.slice(0,3).join("; ")}.`);return gs}
function grpJudge(s,m){const rx=[],cf=.4+.6*lgConf(s).w;for(const g in (s.gs||{})){const c=GCON[g];if(!c)continue;const v=s.gs[g];if(Math.abs(v)<.3)continue;const o=cl(-m[c[0]]/c[1],-1,1);if(Math.abs(o)<.2)continue;
  const d=Math.abs(v)*o*(v>0?4:2)*cf;G.grp[g].rel=cl(G.grp[g].rel+d,-100,100);rx.push(`${GNAME(g)} ${v>0?(o>0?"credits you with delivering":"says it is not delivering"):(o>0?"concedes it worked":"says it warned you")}`)}
 s.rx=rx;if(rx.length)digest(`${s.t}: ${rx.join("; ")}.`);return rx}
function lawReview(){trRec();for(const s of G.snap){for(const k of[2,12])if(!(s.lg&&s.lg[k])&&G.n.q>=s.q+k)lawLedger(s,k);
  // the promise the record makes: a law is checked again at twelve quarters, and the second reading is reported
  if(!s.done12&&G.n.q>=s.q+12){s.done12=1;if(G.n.q!==s.q+12)continue;const T=lgTwelve(s),e=s.lg[12];
   if(T&&T.state!="none"){const fig=`unemployment ${sg(e.du)} points against the national trend, poverty ${sg(e.dp)}, housing costs ${sg(e.dh)}`,
    say=T.state=="held"?`the ${s.t} still looks to be ${T.d6>0?"working":"backfiring"}`:T.state=="reversed"?`the ${s.t} has turned the other way`:T.state=="faded"?`the measured difference under the ${s.t} has gone back inside the normal swing`:`the measures under the ${s.t} went in both directions`;
    digest(`Twelve quarters on, ${say} (${fig}).`);if(T.state=="reversed"||T.state=="faded")news(`${s.t} twelve quarters on`,`Twelve quarters on, ${say}. ${fig.charAt(0).toUpperCase()+fig.slice(1)}.`)}}
  if(s.done||G.n.q<s.q+6)continue;s.done=1;const e6=lawLedger(s,6),h=h0(),nat=G.n,du=(h.u-s.u)-(nat.u-s.nu),dp=h.pov-s.pov,dh=h.h-s.h;/* what voters feel and what groups judge stays the raw change in conditions; what the player is TOLD about the law is the review's own figure (the same numbers as the Laws panel) */s.res={du:e6.du,dp:e6.dp,dh:e6.dh};grpJudge(s,{du,dp,dh});s.se=sideFx(s);if(s.se.length)digest(`${s.t}: ${s.se.map(x=>`${x[0].toLowerCase()} jobs ${x[1]>0?"up":"down"} ${Math.abs(Math.round(x[1]))}% against other states`).join("; ")}.`);
  const cf=lgConf(s),good=s.iss.includes("hou")?-dh:s.iss.includes("wel")?-dp:-du,w=cl(good*(s.iss.includes("hou")?4:s.iss.includes("wel")?.9:1.2),-4,4)*(.3+.7*cf.w);/* voters do reward and punish conditions, but a law they cannot be sure caused them counts for less */
  const qt=(m,v,tail)=>e6.bd&&Math.abs(v)<.5*e6.bd[m]?"within the normal swing":sg(v)+tail,txt=`${s.t}, ${6} quarters on: unemployment ${qt("u",e6.du," points against the national trend")}, poverty ${qt("p",e6.dp," points against other states")}, housing costs ${qt("h",e6.dh," against other states")}.`;
  s.w=+w.toFixed(1);pub("review",+w.toFixed(1),cf.w>=.6?`Voters weigh your ${s.t}: ${w>=0?"conditions improved":"conditions worsened"} since it passed`:`Voters notice that conditions ${w>=0?"improved":"worsened"} since the ${s.t} passed, but cannot say why`);digest(txt);if(Math.abs(w)>1&&cf.w>=.6)news(`How is ${s.t} working?`,txt)}}
// ---- laws the player did not carry
// The legislature passes laws the player did not write. They get the same record as the player's own: the same
// difference-in-differences against the other states, the same placebo bands and the same evidence grade. A clear result then
// moves the sponsor's standing, judges the player's recorded vote on the bill, keeps a failed issue on the public's mind and puts
// the question in the press. Nothing here draws a random number, and a verdict needs two signals plus moderate evidence.
// Laws whose review could not say anything share one line of the quarter's report, so three of them do not print one sentence three times. Each keeps its own story in the papers and the history.
function noVerdict(L,n){if(!L.length)return;const w=n>6?"Twelve":"Six";digest(L.length===1?`The ${L[0].t}: ${w.toLowerCase()} quarters on, ${L[0].why}. No verdict.`:`${w} quarters on, the record still cannot say what ${L.length===2?"either of two laws":`any of ${CHNUM[L.length]||L.length} laws`} did: ${andList(L.map(x=>"the "+x.t))}.`)}
function npcLawReview(){const late=[];
 for(const r of G.nlaws||[]){if(!r||(r.state&&r.state!==G.home))continue;
  for(const k of[2,12])if(!(r.lg&&r.lg[k])&&G.n.q>=r.q+k)lawLedger(r,k);
  if(r.done||G.n.q<r.q+6)continue;r.done=1;const e=lawLedger(r,6),st=lgStory(r);if(!st||st.early)continue;
  const kk=st.v.k,sp=r.sp&&r.sp.id!=null?who(r.sp.id):null,nm=sp?`${sp.nm} (${sp.p})`:"a member who has since left",
   ev=(e.ev||{}).n||0,
   v=kk=="good"?1:kk=="bad"?-1:(st.g.length&&!st.b.length?1:st.b.length&&!st.g.length?-1:0),clear=kk!="hint";
  // Every reviewed law leaves a record, and a law the evidence cannot support leaves an inconclusive one. The reason is
  // the number of state measures the record cannot separate it from, or nothing moving beyond the normal swing, or the
  // measures going both ways. The direction of a first sign is named only when a baseline exists. No standing moves,
  // the issue is not blamed, and the player's recorded vote is not judged: "no verdict" is a fact about the record.
  if(ev<2||!v){const cx=e.cx||{},ovn=cx.ovn!=null?cx.ovn:(cx.ov||[]).length,
   broad=ovn?`${ovn} other state law${ovn>1?"s":""} took effect in the same period, so the record cannot separate this law from ${ovn>1?"them":"it"}`:"too little history to tell normal swings from effects",
   dir=ev>=1&&v?Math.sign(v):0,
   why=dir?`the first sign is ${dir>0?"favorable":"unfavorable"}, but ${broad}`:kk=="mixed"?"the measures went in both directions":kk=="flat"?"no measure moved beyond the normal swing of the other states":broad;
   if(sp&&!sp.P)remember(sp,"note",0,`the record could not show what their ${r.t} did`,r.id||0);
   if(typeof alog=="function")alog("state",`${sn(G.home)}: six quarters on, the record cannot yet say what the ${r.t} did: ${why}. Its sponsor is ${nm}.`,{w:1,st:G.home,ids:sp&&!sp.P?[sp.id]:[]});
   news(`${sn(G.home)}’s ${r.t} six quarters on: ${kk=="flat"?"no clear effect":dir?(dir>0?"early signs are good":"early signs are poor"):kk=="mixed"?"the record is mixed":"the record is too thin to judge"}`,kk=="flat"?`No measure moved beyond the normal swing of the other states. Its sponsor was ${nm}.`:`Conditions were measured against the other states: ${why}. Nothing here shows the law failed; it shows that the record cannot yet say. Its sponsor is ${nm}.`);
   late.push({t:r.t,why});continue}
  // a clear verdict, or one signal with nothing contradicting it: the second moves the sponsor at less than half
  // weight and is described as an early sign, never as a result
  const cf=Math.max(.3,lgConf(r).w),fig=`unemployment ${sg(e.du)} points against the national trend, poverty ${sg(e.dp)}, housing costs ${sg(e.dh)}`;
  // the member who carried the law answers for it, in their standing and in the record
  if(sp&&!sp.P){sp.ap=cl((sp.ap||50)+v*(clear?2.5:1.1)*cf,15,85);
   if(typeof chron=="function")chron(sp,clear?`The ${r.t} ${v>0?"worked":"backfired"}`:`The ${r.t} ${v>0?"shows early signs of working":"shows early signs of trouble"}`);
   if(typeof alog=="function")alog("state",clear?`${sn(G.home)}: the ${r.t} ${v>0?"looks to be working":"looks to be backfiring"} six quarters on. Its sponsor, ${sp.nm} (${sp.p}), ${v>0?"gains ground":"loses ground"}.`:`${sn(G.home)}: the first sign on the ${r.t} is ${v>0?"favorable":"unfavorable"} six quarters on, though the evidence is not conclusive. Its sponsor is ${sp.nm} (${sp.p}).`,{w:1,st:G.home,ids:[sp.id]})}
  // a recorded Yea or Nay on another member's bill is judged by what the law did
  const my=clear?(r.mine||0):0;
  if(my){const w=+(my*v*1.2*cf).toFixed(1);if(w){pub("review",w,`Voters weigh how you ${my>0?"voted for":"voted against"} the ${r.t}: it ${v>0?"worked":"backfired"}`);digest(`Your ${my>0?"Yea":"Nay"} on the ${r.t}: it ${v>0?"worked":"backfired"} six quarters later (${fig}).`)}if(my>0&&r.gs)grpJudge(r,{du:e.du,dp:e.dp,dh:e.dh})}
  // an issue a law visibly failed on stays on the public's mind
  if(clear&&v<0)for(const k of r.iss||[])if(CATS[k])G.sal[k]=cl((G.sal[k]||0)+.7,0,3);
  news(`${sn(G.home)}’s ${r.t} six quarters on: ${clear?(v>0?"it is working":"it is backfiring"):(v>0?"early signs are good":"early signs are poor")}`,`Its sponsor was ${sp?sp.nm+" ("+sp.p+")":"a member who has since left"}. ${fig.charAt(0).toUpperCase()+fig.slice(1)}.`,undefined,sp);
 }noVerdict(late,6)}
// Twelve quarters on, the same record is read again. Only an early result can be confirmed or fade, so a review that
// ended without a verdict is not reopened. A result that holds moves the sponsor again at half weight; one that reverses
// moves them the other way at half weight; one that fades into the normal swing moves nothing, because the twelve-quarter
// figures cannot confirm the law and cannot show it failed either. The second reading is always written down.
function npcLawTwelve(){const late=[];
 for(const r of G.nlaws||[]){if(!r||(r.state&&r.state!==G.home)||r.done12||!r.done||G.n.q<r.q+12)continue;r.done12=1;
  if(G.n.q!==r.q+12)continue; // a loaded save does not replay old checks
  const T=lgTwelve(r);if(!T||T.state=="none")continue;const e=r.lg[12],sp=r.sp&&r.sp.id!=null?who(r.sp.id):null,
   nm=sp?`${sp.nm} (${sp.p})`:"a member who has since left",cf=Math.max(.3,T.cf),
   fig=`unemployment ${sg(e.du)} points against the national trend, poverty ${sg(e.dp)}, housing costs ${sg(e.dh)}`,
   say=T.state=="held"?`still looks to be ${T.d6>0?"working":"backfiring"}`:"turned the other way";
  // the weight of a second consequence comes from the six-quarter claim; an unclear reading moves nothing
  if(sp&&!sp.P&&T.state=="held")sp.ap=cl((sp.ap||50)+T.d6*1.2*cf,15,85);
  if(sp&&!sp.P&&T.state=="reversed")sp.ap=cl((sp.ap||50)+T.d12*1.2*cf,15,85);
  if(sp&&!sp.P&&typeof chron=="function"&&T.state!="unclear")chron(sp,T.state=="held"?`The ${r.t} held at twelve quarters`:`The ${r.t} did not hold at twelve quarters`);
  if(T.state==="unclear"){if(sp&&!sp.P)remember(sp,"note",0,`the twelve-quarter reading of their ${r.t} went both ways`,r.id||0);
   if(typeof alog=="function")alog("state",`${sn(G.home)}: twelve quarters on, the measures on the ${r.t} went in both directions, so the early result is neither confirmed nor denied. Its sponsor is ${nm}.`,{w:1,st:G.home,ids:sp&&!sp.P?[sp.id]:[]});
   late.push({t:r.t,why:"the measures went in both directions"});continue}
  if(typeof alog=="function")alog("state",T.state==="faded"?`${sn(G.home)}: twelve quarters on, the early result of the ${r.t} has faded into the normal swing of the other states. Its sponsor is ${nm}.`:`${sn(G.home)}: twelve quarters on, the ${r.t} ${say}. Its sponsor, ${nm}, ${T.state=="held"?(T.d6>0?"keeps the credit":"carries it still"):"has to answer for the turn"}.`,{w:1,st:G.home,ids:sp&&!sp.P?[sp.id]:[]});
  news(`${r.t} twelve quarters on`,T.state==="faded"?`The six-quarter result did not hold: the twelve-quarter figures are inside the normal swing of the other states, so nothing can be confirmed or denied. ${fig.charAt(0).toUpperCase()+fig.slice(1)}.`:`Twelve quarters on, the ${r.t} ${say}. ${fig.charAt(0).toUpperCase()+fig.slice(1)}.`);
  digest(`The ${r.t}: twelve quarters on, ${T.state==="held"?"the result held":T.state==="reversed"?"the result reversed":"the early result did not hold"}.`)}noVerdict(late,12)}
// Nobody goes on wanting the gavel they hold: once in the chair, the goal is what they do with it. Checked every quarter and on the first day.
function chairGoal(note){for(const c of CHALL)for(const x of(G.cm&&G.cm[c])||[]){const m=x.chair?who(x.chair):null;if(!m||m.P||!m.obj||m.obj.k!=="chair"||m.obj.com!==x.id)continue;if(note)remember(m,"note",0,`became chair of a ${CHN[c]} committee`,0);m.obj={k:"policy",cat:m.cat,t:`is using the gavel to push ${CATS[m.cat]} reform`}}}
function objTick(){chairGoal(1);if(G.n.q%4)return;for(const c of CHALL)for(const m of members(c)){if(m.P||!m.obj)continue;
  if(m.obj.k=="chair"&&G.cm[c]&&G.cm[c].some(x=>x.chair==m.id)){remember(m,"note",0,`became chair of a ${CHN[c]} committee`,0);m.obj={k:"policy",cat:m.cat,t:`is using the gavel to push ${CATS[m.cat]} reform`}}
  else if(m.obj.k=="higher"&&m.yrs>=12){m.obj={k:"safe",t:"has made peace with staying where they are"}}
  else if(m.obj.k=="safe"&&m.amb>.6&&m.yrs>=6&&hn(m.id,G.n.q)<.2)m.obj={k:"chair",com:CAT2COM[m.cat]||"fin",t:`has started angling to chair the ${cmName(CAT2COM[m.cat]||"fin")} Committee`}}}
const OFFB={0:8,3:10,4:18,5:28,1:40,2:60},SAL=5,STAFFMAX=4;
// What the office pays its holder (docs/research/office-pay.md). Members of Congress: $174,000 (House Clerk, 21 January 2026); President: $400,000 plus a $50,000 expense allowance (3 U.S.C. 102);
// governors: each state's salary (Wikipedia, "Governor (United States)", table "Gubernatorial salaries as of 2023"). State legislators: see LEGPAY below.
const GOVPAY=Object.fromEntries("AL:131800 AK:145000 AZ:95000 AR:158739 CA:224020 CO:90000 CT:226711 DE:171000 FL:141400 GA:180000 HI:184860 ID:151400 IL:205700 IN:134051 IA:130000 KS:110707 KY:164355 LA:125185 ME:70000 MD:184000 MA:222185 MI:159300 MN:127629 MS:122160 MO:140596 MT:118397 NE:105000 NV:170062 NH:146172 NJ:175000 NM:110000 NY:250000 NC:165750 ND:143646 OH:171059 OK:147000 OR:98600 PA:229642 RI:163295 SC:106078 SD:139100 TN:204336 TX:153750 UT:182900 VT:201136 VA:175000 WA:198257 WV:150000 WI:165568 WY:140000".split(" ").map(x=>{const[a,b]=x.split(":");return[a,+b]}));
// State legislators: annual salary, NCSL research request "Legislator Income and State Income/Cost of Living" (updated 14 October 2024, via the Hawaii DHR copy): Virginia and Washington pay their two chambers differently;
// Maine pays $16,245 in the first year of a term and $11,668 in the second (shown as no single figure); Kentucky, Montana, Nevada, North Dakota, Utah, Vermont and Wyoming pay by the day or the session (no annual salary).
const LEGPAY=Object.fromEntries("AL:59674 AK:84000 AZ:24000 AR:44356 CA:128215 CO:43977 CT:40000 DE:50678 FL:18000 GA:23342 HI:72348 ID:19927 IL:89250 IN:32070 IA:25000 KS:43000 LA:16800 MD:54437 MA:73655 MI:71685 MN:51750 MS:23500 MO:41070 NE:12000 NH:100 NJ:49000 NM:0 NY:142000 NC:13951 OH:71098 OK:47500 OR:35052 PA:106422 RI:19037 SC:10400 SD:13436 TN:28406 TX:7200 WV:20000 WI:57408".split(" ").map(x=>{const[a,b]=x.split(":");return[a,+b]})),LEGPAY2={VA:[17640,18000],WA:[61997,60191]};
function offPay(o,st){st=st||G.home;if(o===4||o===5)return{amt:174000,who:"Members of Congress"};if(o===2)return{amt:400000,who:"the President",extra:"plus a $50,000 expense allowance"};if(o===1&&GOVPAY[st])return{amt:GOVPAY[st],who:"the governor of "+(typeof sn=="function"?sn(st):st)};
 if(o===0||o===3){const v=LEGPAY2[st]?LEGPAY2[st][o===3?1:0]:LEGPAY[st];if(v==null)return null;if(st=="NM"&&typeof G.n=="object"&&G.n&&2027+Math.floor(G.n.q/4)>=2029)return{amt:68000,who:"New Mexico legislators",extra:"equal to the median household income of the state"}; /* amendment 4 of 2026: about $68,000 in 2026, https://www.nmlegis.gov/Publications/New_Mexico_State_Government/Constitutional_Amendment/Constitutional_Amendments_2026.pdf, opened 2027-01-02 */return{amt:v,who:(typeof sn=="function"?sn(st):st)+" legislators",note:v===0?"New Mexico pays a daily allowance; voters approved a salary on November 3, 2026, and it starts with the legislature seated in 2029":""}}return null}
const payTxt=o=>{const p=offPay(o);if(!p)return"";return p.amt===0?`Pay of the office: no annual salary (${p.who}; ${p.note}).`:`Pay of the office: $${p.amt.toLocaleString("en-US")} a year (${p.who}${p.extra?", "+p.extra:""}).`}
// A governor or President inherits a standing office (the White House Office is roughly 400 people; a governor's office is a standing staff too), so a newly sworn executive starts with part of the staff already on the payroll. Legislators build their offices themselves.
const OFFSTF={1:2,2:3};
// What the top-bar figures are called. For a governor or President the money is the pot they direct themselves and the staff are their closest aides; the standing office of the White House or a governor's mansion is far larger and runs on its own budget.
const execOff=()=>G.off===1||G.off===2,
 budLabel=()=>execOff()?"Discretionary fund":G.off===4||G.off===5?"Office funds you direct":"Office budget",
 budTip=()=>execOff()?"The money you direct yourself. The ordinary cost of running the "+(G.off===2?"White House":"governor’s office")+" is paid from its own budget and is not drawn from this fund.":G.off===4?"In the real House each Member has an allowance averaging about $1.93 million a year (FY2024), and it pays the standing staff, the district office and travel. This figure is only the part you direct yourself, so it is far smaller.":G.off===5?"Senators also have an allowance that pays a standing staff, district offices and travel. This figure is only the part you direct yourself.":"Public office funds",
 staffLabel=()=>execOff()?"Senior aides":G.off===4||G.off===5?"Added staff":"Office staff",
 staffVal=()=>execOff()?(G.stf||0)+" of "+STAFFMAX:String(G.stf||0),
 staffTip=()=>execOff()?"Your closest aides. "+(G.off===2?"Several hundred more staff work in the White House Office behind them.":"The governor’s office staff work behind them.")+" Aides you hire beyond the ones the office comes with give you more schedule slots.":G.off===4?"A House Member may employ up to 18 permanent staff (2 U.S.C. 5321). Your standing office is already paid for; this counts only the extra staff you hire, who add schedule slots.":G.off===5?"Your standing Senate staff is already in place; this counts only the extra staff you hire, who add schedule slots.":"Staff on payroll";
const inhStf=()=>(typeof OFFSTF!=="undefined"&&OFFSTF[G.off])||0,slotMax=()=>4+Math.max(0,(G.stf||0)-inhStf()),fileMax=()=>2+Math.max(0,(G.stf||0)-inhStf());
function canFile(){if((G.fl||0)>=fileMax()){msg=`Your staff can prepare only ${fileMax()} bill${fileMax()==1?"":"s"} a quarter${G.stf<STAFFMAX&&OFFB[G.off]?"; hiring another staffer raises that":""}.`;return false}return true}
function hire(){if(!OFFB[G.off]){msg="Without an office there is no payroll to put staff on.";return render()}if(G.stf>=STAFFMAX){msg="The office has no room for more staff.";return render()}G.stf++;msg=`You hired a staffer. Salaries cost ${omny(SAL)} a quarter from your office budget.`;render()}
function letGo(){if(G.stf>0){G.stf--;G.cap=Math.min(G.cap,slotMax());msg="You let a staffer go."}render()}
function budgetTick(){const a=OFFB[G.off]||0;G.bud=Math.min(a*2,(G.bud||0)+a);if(!a)G.stf=0;const sal=SAL*(G.stf||0);
 if(G.bud>=sal)G.bud-=sal;else if(G.stf){G.stf--;G.cap=Math.min(G.cap,slotMax());post("sto",{key:"lay"+G.n.q,t:"A staffer resigned",body:"The office budget could not cover everyone’s salary, so one of your staff left for a better-funded office.",why:"Fewer staff means fewer meetings and fewer bills you can prepare each quarter.",dl:2,opts:[{id:"ok",l:"Understood"}],pri:1})}
 G.fl=0;G.met={}}
// Whatever waited on an office the player no longer holds closes at once, not at the next quarter: a defeated member must not open the Office tab to a constituent's letter.
function closeOfficeItems(){if(G.off<0)G.inbox.forEach(i=>{if(i.st=="open"&&OFFK.includes(i.k)){i.st="expired";i.res="You no longer hold the seat."}});if(typeof sxLeftOffice==="function")sxLeftOffice()}
function officeTick(){closeOfficeItems();budgetTick();CHALL.flatMap(members).forEach(m=>{if(!m.P&&m.mem&&m.mem.length)relOf(m)});for(const g in G.grp)G.grp[g].rel*=.97;
 const h=h0(),old=h.hist[h.hist.length-5]||h.hist[0],bump={hou:h.h-old[4],wel:(h.pov-old[3])/2,inf:h.u-old[0]};
 for(const k of Object.keys(CATS))G.sal[k]=cl((G.sal[k]||0)*.85+Math.max(0,bump[k]||0)*1.2+(k=="hou"&&h.h>6?.15:0)+(k=="wel"&&h.pov>14?.15:0)+(k=="inf"&&h.u>6.5?.2:0),0,3);
 for(const b of G.bills)if(b.sp.id==0)b.att=(b.att||0)*.6;
 objTick();pledgesDue();rivalLapse();lawReview();npcLawReview();npcLawTwelve();expireInbox();storyTick();chTick();gbTick();hoTick();cnTick();lvTick();
 if(G.off>=0){genAsk();wrAsk();caseTick();genCon();genGrp()}else{genOut();genFile();runFresh()}
 const gm=members("SH").filter(m=>!m.P);if(pch()&&G.cm[pch()])for(const c of G.cm[pch()])if(c.chair==0)milestone("chair"+c.id,`You became chair of the ${c.nm} Committee`);
 if(G.ld[pch()]&&G.ld[pch()].lead==0)milestone("leader","You were chosen to lead your chamber");
 if(G.rep.k>=5)milestone("word5","Five promises kept: colleagues call you a person of your word")}
// What you have delivered, measured against what a member of your standing could be expected to deliver. Each enacted law counts fully when
// new and half after twelve quarters, so a record has to be kept up; the expectation grows with years in office (about one law every
// six and a half years, set so that candidates for a higher seat, who arrive with few laws, start near zero). A new member carries no penalty; a long career with nothing to show for it does. Voters and party leaders
// reward effective legislators (Volden and Wiseman, Legislative Effectiveness in the U.S. Congress), but the effect is modest next to
// partisanship, so the term is bounded. It is deliberately not part of approval (laws already lift approval for a while): approval is
// what voters feel now; this is the career record the press and rivals cite when you run for a higher seat.
function recordPts(){const acc=G.me.acc||[];let L=0;for(const a of acc)if(a&&a.q!=null)L+=rPower(.5,Math.max(0,G.n.q-a.q)/12);const E=.15*Math.max(0,G.yrs||0);return cl(.45*(L-E),-1.5,3)}
// Experiment switch (not saved): ELX 0 = current rules, 1 = moderate, 2 = strong consequences. Extra weight on approval is relative to what
// peers in that office typically have (APM), so the average player is unchanged and only better or worse performance moves the result.
const APM={ush:38,uss:26,gov:25,pres:23,seat:43,ss:38},APS=[[0,0],[1,{seat:.13,ss:.14,ush:.16,gov:.2,uss:.2,pres:.25}],[2,{seat:.2,ss:.22,ush:.25,gov:.33,uss:.33,pres:.4}]];
function perfEx(k){const m=typeof ELX!="undefined"?ELX:0;if(!m)return 0;const sl=APS[m][1][k];if(sl==null)return 0;return (sl-1/9)*cl(apprX()-(APM[k]||38),-30,30)}
// Independent acceptance (Freebuff, 2026-12-13): the record term on its own moved the mandatory
// macro balance gate to 19.2% of quarters with falling output (limit 19%), because it changes who
// wins office and therefore which laws reach the economy. It is therefore part of the experiment
// switch (ELX 1 or 2), not of the default build. ELX 0 = the rules shipped before #231.
function pollEx(k){const s1=G.me.p=="D"?1:-1,gs2=Object.values(G.grp).reduce((a,g)=>a+g.rel/100*1.4,0),m=typeof ELX!="undefined"?ELX:0,lf=m?[0,1.5,2.5][m]:0,rp=lf?+(recordPts()*lf).toFixed(2):0;
 return[["Public record",s1*((apprX()-50)/9+perfEx(k))],...(lf?[["Legislative record",s1*rp]]:[]),["Interest groups",s1*cl(gs2,-3.5,3.5)]]}
// ---- NPC careers: ambitious legislators move up when a higher seat flips to their party
// ---- calendar and attention
function calendar(){const e=[],q=G.n.q;
 for(const b of G.bills.filter(x=>x.sp.id==0&&!x.req)){if(b.hd&&b.hd>=q&&!b.hn)e.push([b.hd,`Hearing on ${b.t}`,"hear"]);if(b.fv&&b.fv>q&&b.st=="calendar")e.push([b.fv,`Floor vote on ${b.t}`,"floor"]);if(b.st=="exec")e.push([q,`${b.t} awaits signature`,"exec"])}
 for(const d of G.dl)if(d.st=="open"&&d.due)e.push([d.due,`Promise due: ${d.t}`,"deal"]);
 const ey=NEXTY();e.push([(ey-2027)*4+3,`General election, November ${ey}`,"elect"]);
 for(const s of G.snap)if(!s.done)e.push([s.q+6,`Voters judge your ${s.t}`,"review"]);
 return e.sort((a,b)=>a[0]-b[0]).slice(0,10).map(x=>({q:x[0],t:x[1],k:x[2],lab:x[0]<=q?"this quarter":qlab(x[0])}))}
// yf/nf/u are the count every screen shows: firm Yeas, firm Nays and the undecided (within .12 of the line), which add up to the chamber. y/n split the undecided by which way they lean and are for the chamber's own decisions only; showing them beside u counts the undecided twice.
const LEAN=.12,leanOf=v=>v>=LEAN?"leaning Yea":v>-LEAN?"undecided":v>-.6?"leaning Nay":"firmly opposed",cntN=(M,b,P)=>{const bb=bv(b,P);let yf=0,nf=0,u=0;for(const m of M){const v=m.P?vote(G.me,bb):vote(m,bb);if(Math.abs(v)<LEAN)u++;else v>0?yf++:nf++}return{yf,nf,u}};
const whipN=(b,ch)=>{const M=members(ch),P=b.ver[ch]||b.p,bb=bv(b,P);let y=0,n=0,u=0,yf=0,nf=0;for(const m of M){const v=m.P?vote(G.me,bb):vote(m,bb);if(Math.abs(v)<.12)u++;else v>0?yf++:nf++;v>0?y++:n++}return{y,n,u,yf,nf,tot:M.length,need:Math.floor(M.length/2)+1}};
// Why a count fell: for a bill whose provisions pull against each other, which part loses members who would otherwise be there. Each count is the bill voted again
// without that part, so the words on the screen are what taking it out would do today. Pure; null when nothing in the bill is opposed or no member turns on it.
function splitNote(b,ch,P){P=P||b.ver[ch]||b.p;const bb=bv(b,P),x=bx(bb);if(P.length<2||!(x.mix||x.cf))return null;
 let any=0;const M=members(ch).filter(m=>!m.P).map(m=>{const o=[],v=V(m,bb,o);return{m,y:v>0,s:o.some(t=>t[0]=="split")}}),L=[];
 P.forEach((q,i)=>{const r=bv(b,P.filter((_,j)=>j!=i));let lost=0,kept=0,s=0;for(const z of M){const y=V(z.m,r)>0;if(y&&!z.y){lost++;if(z.s)s++}else if(!y&&z.y)kept++}
  any+=s;L.push({d:D(q,h0(),FEDQ(ch)).replace(/^./,c=>c.toUpperCase()).replace(/[.]+$/,""),lost,kept})});
 return any?L.sort((a,c)=>(c.lost-c.kept)-(a.lost-a.kept)):null}
function splitNoteH(b,ch,P){const L=splitNote(b,ch,P);if(!L)return"";const n=k=>`${k} member${k==1?"":"s"}`,net=x=>x.lost-x.kept,cost=L.filter(x=>net(x)>0);
 // the heading follows the numbers under it: a trade that is winning is not described as losing
 const head=cost.length==1?`One part of this bill is costing it votes: ${esc(cost[0].d.replace(/^./,c=>c.toLowerCase()))}.`:cost.length?`Parts of this bill pull against each other, and ${cost.length==L.length?"each":cost.length+" of them"} cost${cost.length==L.length?"s":""} it votes.`:L.every(x=>net(x)<0)?"This trade is holding the bill together: taking out any part would lose votes.":"The parts of this bill pull against each other, but taking one out would not gain votes.";
 return`<div class="n splitnote"><b>${head}</b><ul>${L.slice(0,3).map(x=>`<li><b>${esc(x.d)}:</b> ${n(x.lost)} would switch to Yea without it, ${x.kept?`and ${n(x.kept)} would switch to Nay`:"and nobody would leave"}. ${x.lost>x.kept?`Taking it out gains ${x.lost-x.kept} vote${x.lost-x.kept==1?"":"s"}.`:x.lost<x.kept?`Taking it out loses ${x.kept-x.lost} vote${x.kept-x.lost==1?"":"s"}.`:"Taking it out changes nothing overall."}</li>`).join("")}</ul></div>`}
// ---- player actions on a bill campaign
const myBill=id=>G.bills.find(x=>x.id==id&&x.sp.id==0);
// An executive warns the legislature that a bill will be vetoed. Members of the executive's party weigh the threat; the sponsor remembers it. Signing the bill
// afterwards is remembered as backing down (deskTell).
function vetoWarn(id){const b=G.bills.find(x=>x.id==id);if(!b)return;const l=b.lvl;if(!exCan(l,"Threatening a veto"))return;
 if(b.req||b.sp.id==0||!["committee","calendar"].includes(b.st)||b.vt){msg=b.vt?"You have already put the legislature on notice.":"A veto threat only applies to another member's bill that is still moving.";return render()}
 if(G.cap<1){msg="Your schedule is full this quarter.";return render()}G.cap--;b.vt=G.n.q+1;const sp=who(b.sp.id);if(sp&&!sp.P)remember(sp,"slight",-3,`you threatened to veto their ${b.t}`,b.id);
 log(b,b.ch,"threat",`${l=="F"?"The President":"The Governor"} warned that ${b.t} will be vetoed.`);msg=`You put the ${l=="F"?"House and Senate":"legislature"} on notice: you will veto ${b.t}.`;render()}
function offerAm(bid,aid){const b=myBill(bid);if(!b||!["committee","calendar"].includes(b.st)||b.pass&&b.ch!=b.org&&false)return;
 if((b.am||0)>=5){msg="That bill has been amended as much as procedure allows this session.";return render()}
 const fee=2+(b.am||0);if((G.bud||0)<fee){msg=`Legislative counsel charges ${omny(fee)} to draft this amendment and your office budget has ${omny(G.bud||0)} left.`;return render()}const a=amend(b,aid,"Your",0);if(!a){msg="That amendment no longer applies.";return render()}G.bud-=fee;msg=a?`Amendment adopted: ${a.d}`:"That amendment no longer applies.";if(b.st=="calendar")b.fv=0;render()}
function setWit(bid,id){const b=myBill(bid);if(!b||b.hn)return;b.wit=b.wit||[];const i=b.wit.indexOf(id);if(i>=0)b.wit.splice(i,1);else if(b.wit.length<3)b.wit.push(id);else msg="Only three witnesses can be invited.";render()}
function rally(bid){const b=myBill(bid);if(!b)return;if(G.cap<1){msg="Your schedule is full this quarter.";return render()}if(G.cash<8){msg="A public campaign costs "+mny(8)+"; raise some funds first.";return render()}
 G.cap--;G.cash-=8;const x=bx(bv(b,b.ver[b.ch]||b.p));x.iss.forEach(k=>G.sal[k]=cl((G.sal[k]||0)+1.2,0,3));b.att=cl((b.att||0)+.35,0,1);b.pq=G.n.q;log(b,b.ch,"rally","You campaigned publicly for the bill; members hear from constituents in their districts.");msg="You took the case to the public. Attention to the issue will fade over several quarters.";render()}
function withdraw(bid){const b=myBill(bid);if(!b)return;b.st="dead";b.why="You withdrew the bill.";log(b,b.ch,"dead","You withdrew the bill.");G.bills=G.bills.filter(x=>x!==b);G.done.unshift(b);msg="Bill withdrawn.";render()}
// ---- the second chamber: who carries the bill, and what the executive’s signature costs
// A bill that passed one chamber is managed there by a member who does vote in it. The carrier is chosen from the members who
// already support the text; a committee member can talk a hostile chair into a hearing, one who is not on the committee cannot.
function carryAct(it,oid){const b=G.bills.find(x=>x.id==it.bill);if(!b||!["committee","calendar"].includes(b.st)||it.ch&&b.ch!==it.ch)return"The bill is no longer pending.";
 const o=b.ch;if(!members(o).length)return"That chamber has no members to carry it.";
 const id=oid=="staff"?b.carry:Number(String(oid).replace(/^c/,"")),m=who(id);
 if(!m||m.P||!members(o).includes(m))return"That member is no longer available.";
 b.carry=id;if(!(b.cos||[]).includes(id))b.cos=(b.cos||[]).concat([id]);
 const C=cmte(o,b.cm),onC=!!(C&&C.mem.includes(id));
 log(b,o,"carry",`${nm2(m)} will carry the bill in the ${CHN[o]}${onC?` (${C.nm} Committee)`:" (not on the committee reviewing it)"}.`);
 return`${m.nm} will carry it in the ${CHN[o]}${onC?`. They sit on the committee that will hear it.`:". They do not sit on that committee, so a hostile chair can still bury it."}`}
// The executive’s price for a signature, asked before the bill reaches the desk. The answer is a real amendment to the
// provisions the executive objects to, and a promise to sign once it is in the text. A promise is not a gift: it is paid for
// with policy, and it lapses if the bill is rewritten again (amend() voids it).
// When a bill of the player's reaches its last chamber and the executive would veto it as it stands, the player is told at once, while a signature can still be bought with an amendment
// (signAsk), instead of learning it from the veto. It uses the veto rule itself (vetoes), so it never warns of a veto that would not happen.
// What the margin already says about the veto: an executive does not take a fight the vote has already lost (ovSafe), so a wide enough vote in every chamber makes a price unnecessary.
function ovHint(b,ch,ex){const f=b.lvl=="F",lab=ovLab(chs(f)[0]),m=ovMar(b,ch);
 return m!==null&&m>=0?`The ${CHN[ch]} already passed it by more than that, with votes to spare; if the other chamber does too, the ${ex.toLowerCase()} will sign it rather than lose the fight.`:`If every chamber passes it by more than ${lab}, with a few votes to spare, the ${ex.toLowerCase()} will sign it rather than lose the fight.`}
function vetoNote(b,ch){if(G.off<0||b.sp.id!=0||b.req)return null;const f=b.lvl=="F",x=f?G.prs:G.gov;if(!x||x.P||G.off==(f?2:1))return null;
 const P=b.ver[ch]||b.p,bb=bv(b,P);if(!vetoes(x,b,bb))return null;const gap=xgap(x,bb),ex=f?"President":"Governor";
 return post("vetow",{key:"vw"+b.id,bill:b.id,t:`${ex} ${x.nm} is likely to veto “${b.t}”`,
  body:`${x.nm} (${x.p}) would not sign “${b.t}” as it stands: it sits ${f2(gap)} ${bb.iz<0?"to the left":"to the right"} of where the ${ex.toLowerCase()} is willing to go. A veto can be overridden only by ${ovLab(chs(f)[0])} in each chamber. ${ovHint(b,b.org,ex)}`,
  why:"A signature is paid for in policy before the final vote. Asking costs one schedule slot and names an amendment that would earn it, or says that none would.",dl:3,opts:[{id:"signask",l:"Ask what it would take (1 slot)"},{id:"ok",l:"Noted"}]})}
function signAsk(bid){const b=myBill(bid);if(!b||b.req)return;
 const f=b.lvl=="F",x=f?G.prs:G.gov;if(!x){msg="There is no executive to ask.";return render()}
 if(G.off==(f?2:1)){msg="It is your own signature to give or refuse.";return render()}
 if(!["committee","calendar","conference"].includes(b.st)){msg="The bill is no longer in the legislature.";return render()}
 if(G.inbox.some(i=>i.st==="open"&&i.k==="sign"&&i.bill===b.id)){msg="The executive’s offer is already in your inbox.";return render()}
 if(G.dl.some(d=>d.st=="open"&&d.k=="sign"&&d.bill==b.id)){msg="You already have the executive’s word on this bill.";return render()}
 if(G.cap<1){msg="Your schedule is full this quarter.";return render()}
 const P=b.ver[b.ch]||b.p,bb=bv(b,P);
 if(!vetoes(x,b,bb)){msg=`The ${f?"President":"Governor"} is expected to sign it as it stands. There is nothing to negotiate.`;return render()}
 G.cap--;
 const gap=xgap(x,bb),obj=`the bill is ${bb.iz<0?"well to the left":"well to the right"} of where ${x.nm} is willing to go, by ${f2(gap)} on the chamber’s own scale`;
 const friend=hoSignOpt(x,b,gap),alts=hoStiff(x,amendOpts(b,P).map(a=>{const Q=a.fn(P),q=bv(b,Q);return{a:a.id,l:a.l,d:a.d,Q,gap:xgap(x,q)}})
  .filter(o=>gap-o.gap>.1).sort((p,q)=>(gap-p.gap)-(gap-q.gap)||dist(b,P,p.Q)-dist(b,P,q.Q)).slice(0,2)
  .map(o=>({a:o.a,l:o.l,d:o.d,gain:+(gap-o.gap).toFixed(2)})));
 if(!alts.length&&!(friend&&friend.ok)){msg=`The ${f?"President":"Governor"}’s office says no amendment legislative counsel can draft from this bill would earn a signature.`;
  post("sto",{key:"sgx"+b.id,bill:b.id,t:`The ${f?"President":"Governor"} will veto “${b.t}”`,body:`The executive’s office says ${obj}. The bill can still be voted on: a veto may be overridden, and the roll call shows who will fight with you.`,why:"A veto threat is not the end of a bill. Two thirds can override it, and the vote itself is a record that the next campaign can use.",dl:2,opts:[{id:"ok",l:"Noted"}],pri:2});return render()}
 post("sign",{key:"sg"+b.id,bill:b.id,lv:b.lvl,offerCh:b.ch,offerText:JSON.stringify(P),offerExec:x.id,t:`The ${f?"President":"Governor"}’s price for “${b.t}”`,body:`${x.nm} (${x.p}) will not sign “${b.t}” as it stands: ${obj}. ${friend?friend.ok?`You worked together once, and ${x.nm} still owes you a favor. `:`You tried the favor they owe you. “${hoSay(x,"no")}” `:hoTie(x)<0?`${x.nm} has not forgotten what is between you, and the office names only its highest price. `:""}${alts.length?`The executive’s office will accept ${alts.length>1?"one of the changes below":"the change below"} and will sign the bill once it is in the text. `:""}${ovHint(b,b.org||b.ch,f?"President":"Governor")}`,why:"A signature is paid for with policy, not with a promise. The amendment changes what the law does; the offer lapses if the bill is rewritten again.",alts,opts:(friend&&friend.ok?[{id:"old",l:"Call in the favor: ask them to sign it as it stands"}]:[]).concat(alts.map((a,i)=>({id:"a"+i,l:/^Strike #/.test(a.l)&&/^“(.+)” is struck/.test(a.d)?`Strike “${/^“(.+)” is struck/.exec(a.d)[1]}”`:a.l})),[{id:"no",l:"Withdraw the request"}]),dl:2,pri:14});
 msg=`You asked the ${f?"President":"Governor"}’s office what a signature would take.`;render()}
function signAct(it,oid){const b=G.bills.find(x=>x.id==it.bill);if(!b||!["committee","calendar","conference"].includes(b.st))return"The bill is no longer pending.";
 const x=b.lvl==="F"?G.prs:G.gov;
 if(it.offerCh&&it.offerCh!==b.ch||it.offerText!=null&&it.offerText!==JSON.stringify(b.ver[b.ch]||b.p)||it.offerExec!=null&&it.offerExec!==x?.id)return"The executive’s offer no longer matches the bill or administration. Ask for a new offer.";
 if(oid=="no")return"You left the executive’s condition unanswered.";
 if(oid=="old")return hoSignDo(b,x);
 const a=(it.alts||[])[Number(String(oid).slice(1))];if(!a)return"That condition no longer applies.";
 const r=amend(b,a.a,"Executive-condition",0);if(!r)return"That amendment no longer fits the bill.";
 const f=b.lvl=="F";mkDeal({k:"sign",by:"them",mid:null,exec:b.lvl,bill:b.id,t:`sign ${b.t}`});
 log(b,b.ch,"sign",`The ${f?"President":"Governor"} agreed to sign the bill once it carried the amendment: ${r.d}`);
 return`The amendment is in the text and the ${f?"President":"Governor"} has committed to sign the bill.`}
function focusBill(id){G.foc=G.foc==id?0:id;render()}
