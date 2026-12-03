"use strict";
function tick(sim){const n=G.n,S=G.S,h=S[G.home];
 n.q++;if(G.off>=0)G.yrs+=.25;
 n.gap=.82*n.gap+.75*gs()-.25*Math.max(0,n.r-4.5);n.inf=cl(n.inf+.15*(2+.45*n.gap-n.inf)+.05*gs(),.2,9);n.r=cl(.85*n.r+.15*(1+1.4*n.inf+.4*n.gap),.25,12);
 if(n.gap<-1.8&&!n.rec){n.rec=1;news("Recession begins",`Output sits ${f1(-n.gap)}% below trend after policy rates reached ${f1(n.r)}% (inflation ${f1(n.inf)}%). Rate-sensitive states with cyclical industries shed jobs first.`)}
 else if(n.rec&&n.gap>-.4){n.rec=0;news("Recovery takes hold","Output is back near trend as credit eases and firms resume hiring.")}
 for(const id in S){const s=S[id];
  if(rnd()<s.risk**3*.02){s.sh+=2+2*rnd();news(`${pick(["Hurricane","Wildfire","Flood","Tornado outbreak"])} hits ${id}`,`Business closures lift joblessness about ${f1(s.sh)} points until rebuilding catches up; repair costs strain the state budget.`)}
  s.pend=s.pend.filter(x=>x.due>n.q||(ap(s,x.p),false));if(s.laws)sched(s,n.q);stepS(s,n);s.hist.push([s.u,s.w,s.pop,s.pov,s.h,s.res,s.rv,s.tot]);if(s.hist.length>60)s.hist.shift()}
 agg();procTick();officeTick();worldTick();
 if(h.cutq>.01)news(`${G.home} budget shortfall forces cuts`,`Commitments exceeded revenue and the reserve ran dry, so the balanced-budget rule cut programs ${f1(h.cutq*100)}%. Weaker programs feed back into jobs, poverty and housing.`);
 if(!G.sto.some(s=>s.k=="scandal"&&s.st=="open")&&rnd()<.09){const pool=CHALL.flatMap(c=>members(c).filter(m=>!m.P&&!m.sc).map(m=>[m,c,(1.3-m.int)*(.5+m.rsk)*(FEDQ(c)?.5:1)])),T=pool.reduce((a,x)=>a+x[2],0);let r=rnd()*T;for(const x of pool){r-=x[2];if(r<=0){scandal(x[0],x[1]);break}}}
 if(n.q%4==0)for(const id in S){if(id==G.home||rnd()>.12)continue;const s=S[id],b=genBill(s,-s.lean/45+gs()*.3,{id:-1,p:s.lean>0?"D":"R"});b.p.forEach(p=>ap(s,p));if(b.p.some(p=>p.t=="mw"))news(`${id} adopts: ${b.t}`,b.p.map(p=>D(p,s)).join("; ")+".")}
 const yr=2027+Math.floor(n.q/4);
 if(n.q%4==3){const o=h.hist[h.hist.length-5]||h.hist[0];news(`${yr} in review: ${G.home}`,`Unemployment ${f1(o[0])}% to ${f1(h.u)}%, pay $${f1(o[1])}k to $${f1(h.w)}k (inflation ${f1(n.inf)}%), poverty ${f1(o[3])}% to ${f1(h.pov)}%, housing ratio ${f2(o[4])} to ${f2(h.h)}. ${h.why.u}`);if(yr%2==0)elect(yr)}
 lbills();G.cap=Math.min(slotMax(),G.cap+3);if(!sim)sv("A",1)}
const seatUp=(o,yr)=>o==0||o==4||(o==3&&yr%4==0)||(o==5&&((members("USS").find(m=>m.P)||{}).cls==clsOf(yr)));
function elect(yr){const h=G.S[G.home],n=G.n,me=G.me,mood=.6*h.mood+.4*n.mood,out=[],iD=me.p=="D",s1=iD?1:-1,ch={D:0,R:0},held=G.off,up0=seatUp(held,yr);
 if(G.off==1&&yr%4==2&&G.run=="seat")G.run="gov";
 if((G.run=="gov"&&yr%4!=2)||(G.run=="pres"&&yr%4!=0))G.run="seat";
 G.leg.forEach((m,i)=>{if(m.P)return;const d=m.p=="D",x=vs({dl:m.dl,ci:d?m.ideo:-.45,oi:d?.45:m.ideo,mood,ps:G.gov.p,iD:d,iR:!d,sD:d?m.cash:25,sR:d?25:m.cash,ex:m.sc?[["Scandal",d?-3:3]]:[]});
  m.sc=0;m.yrs+=2;m.cash=20+rnd()*30;if(d?x.sh<=50:x.sh>=50){const p=d?"R":"D";G.leg[i]=Object.assign(mem(h,m.id,p),{dl:m.dl});ch[p]++}});
 if(G.run=="seat"&&G.off<=0){const x=vs({dl:me.dl,ci:iD?me.ideo:-.45,oi:iD?.45:me.ideo,mood,ps:G.gov.p,iD:iD&&G.off==0,iR:!iD&&G.off==0,sD:iD?G.cash:25,sR:iD?25:G.cash,ex:[...pollEx(),["Experience",s1*(cl(G.yrs,0,12)*.3-2)]]}),sh=iD?x.sh:100-x.sh,w=sh>50;G.off=w?0:-1;G.cash=0;out.push([`You ${w?"win":"lose"} your legislative seat with ${f1(sh)}%`,why(x.P,s1)])}
 runFed(yr,mood,out);
 if(yr%4==2)govEl(h,mood,out);
 if(yr%4==0)presEl(yr,out);
 if(G.run!="seat"&&G.off==held&&held!=1&&held!=2&&held>=0&&up0){G.off=-1;out.push([G.run=="none"?"You leave office":"You are out of office",G.run=="none"?"You did not seek re-election, so your term ended and a successor was chosen. You can run again at the next election.":"Your seat was on the ballot while you ran for another office, so you no longer hold it."])}
 G.run="seat";G.E=out;IX=null;syncSeat();
 const L=G.leg.filter(act),d=L.filter(m=>m.p=="D").length;
 news(`${yr} state legislative elections`,`Democrats net ${ch.D-ch.R>=0?"+":""}${ch.D-ch.R} seats; the chamber is now D ${d}, R ${L.length-d}. Statewide mood ${sg(h.mood)} (real pay ${sg(h.rwg)}%, unemployment change ${sg(h.du*4)} points a year) favored the ${(G.gov.p=="D")==(mood>0)?"Democrats":"Republicans"}.`);
 out.forEach(o=>news(o[0],o[1]))}
function govEl(h,mood,out){const me=G.me,pl=G.run=="gov",s1=me.p=="D"?1:-1;
 const nm=p=>{if(pl&&me.p==p)return me;const c=G.leg.filter(m=>!m.P&&m.p==p).sort((a,b)=>b.amb*(1+b.yrs/10)-a.amb*(1+a.yrs/10))[0];return c||{nm:"A "+p+" newcomer",p,ideo:p=="D"?-.45:.45,cash:30,int:.5}};
 const d=nm("D"),r=nm("R"),x=vs({dl:h.lean,ci:d.ideo,oi:r.ideo,mood,ps:G.gov.p,iD:G.gov.p=="D",iR:G.gov.p=="R",sD:d.P?G.cash:d.cash,sR:r.P?G.cash:r.cash,ex:pl?[["Experience",s1*(cl(G.yrs,0,12)*.3-2)]]:[]}),w=x.sh>50?d:r,i=G.leg.indexOf(w);
 if(i>0)G.leg[i]=Object.assign(mem(h,w.id,w.p),{dl:w.dl});
 G.gov={nm:w.nm,p:w.p,ideo:w.ideo,int:w.int};
 if(pl){G.off=w.P?1:-1;G.cash=0;out.push([`You ${w.P?"win the governorship":"lose the governor’s race"} with ${f1(s1>0?x.sh:100-x.sh)}%`,why(x.P,s1)])}
 else{if(G.off==1)G.off=-1;out.push([`${w.nm} (${w.p}) wins the governorship`,`${why(x.P,w.p=="D"?1:-1)} The winner was the party’s most ambitious experienced legislator.`])}}
function presEl(yr,out){const n=G.n,S=G.S,me=G.me,pl=G.run=="pres",s1=me.p=="D"?1:-1;
 const dn=pl&&me.p=="D"?me:{ideo:-.45+gs()*.15},rn=pl&&me.p=="R"?me:{ideo:.45+gs()*.15},sw=gs()*1.5;let eD=0,eR=0;const res={};
 for(const id in S){const s=S[id],o=vs({dl:s.lean,ci:dn.ideo,oi:rn.ideo,mood:.6*s.mood+.4*n.mood,ps:n.pp,sD:100,sR:100,ex:pl?[["Experience",s1*(cl(G.yrs,0,16)*.3-4)]]:[],nz:sw+gs()*1.2});res[id]=o.sh;if(o.sh>50)eD+=ev(s);else eR+=ev(s)}
 {const o=vs({dl:78,ci:dn.ideo,oi:rn.ideo,mood:n.mood,ps:n.pp,sD:100,sR:100,ex:pl?[["Experience",s1*(cl(G.yrs,0,16)*.3-4)]]:[],nz:sw+gs()*1.2});res.DC=o.sh;if(o.sh>50)eD+=3;else eR+=3}
 const w=eD>eR?"D":"R",close=Object.entries(res).sort((a,b)=>Math.abs(a[1]-50)-Math.abs(b[1]-50)).slice(0,3).map(x=>x[0]+" "+f1(x[1])).join(", "),won=pl&&w==me.p;
 n.pp=w;G.P={yr,res,eD,eR,w};G.prs=pl&&won?{nm:me.nm,p:me.p,ideo:me.ideo,int:me.int}:{nm:pick(FN)+" "+pick(LN),p:w,ideo:(w=="D"?-.4:.4)+gs()*.15,int:.5};if(pl){G.off=won?2:(G.off==1?1:-1);G.cash=0}else if(G.off==2)G.off=-1;
 out.push([`${yr} presidential election: ${w=="D"?"Democrat":"Republican"} wins ${Math.max(eD,eR)} to ${Math.min(eD,eR)} electoral votes${pl?(won?"; you are President":"; your campaign falls short"):""}`,`National swing ${sg(sw)} points toward Democrats. Closest states (Democratic two-party %): ${close}. Each state weighed its own pay and jobs mood, ideology fit and spending.`])}
function newGame(){const st=$("st").value,pt=$("pt").value;R=+$("sd").value||(Date.now()%99991);
 const S={};RAW.split(",").forEach(a=>{const s=mk(a);S[s.id]=s});const h=S[st],N=SIZES[st][0];
 G={S,home:st,n:{q:0,gap:0,inf:2.5,r:3.8,u:4,h:5,tb:6.6,aw:65,mood:0,pp:"R",rec:0},leg:[],off:0,yrs:0,cap:4,bud:8,stf:0,fl:0,met:{},cash:0,news:[],laws:[],floor:[],bid:1,lid:1,run:"seat",P:null,E:null};
 G.leg.push({id:0,P:1,nm:esc($("nm").value||"You").slice(0,40),p:pt,ideo:+$("ix").value/100,amb:.7,loy:.5,int:.6,rsk:.5,yrs:0,cash:0,rel:0,mem:[],cat:"edu",dl:h.lean+(pt=="D"?6:-6)+gs()*6,sc:0});
 G.me=G.leg[0];for(let i=1;i<N;i++)G.leg.push(mem(h,i));
 const gp=rnd()<.5+h.lean/100?"D":"R";G.gov={nm:pick(FN)+" "+pick(LN),p:gp,ideo:(gp=="D"?-.4:.4)+gs()*.15,int:.5};
 initInst();initOffice();const bg=BGS.find(b=>b.id==$("bg").value);if(bg){G.me.bg=bg.id;G.me.exp=bg.x;G.me.cat=bg.x;G.me.job=bg.job;for(const k in bg.g)G.grp[k].rel=bg.g[k]}G.intro=1;G.plat=[];tab="Office";PRO=null;agg();lbills();news("Welcome to "+st,`You hold a seat in the ${N}-member ${st=="NE"?"unicameral Legislature":"State House"} (a ${st=="NE"?"":SIZES[st][1]+"-member State Senate and "}full Congress also sit). Governor ${G.gov.nm} (${gp}) can veto. Draft a bill, build trust, then advance time.`);render()}
const SAVE_VER=6,MIGR={5:g=>{g.stf=0;g.fl=0;g.met={};g.bud=OFFB[g.off]||0;g.cap=Math.min(g.cap||4,4)},4:g=>{},3:g=>{g.floor=[]},2:g=>{g.lid=g.lid||1;for(const id in g.S){const s=g.S[id];s.laws=s.laws||[];if(s.pend&&s.pend.length){s.laws.push({id:g.lid++,title:"Earlier scheduled provisions",q:g.n.q,st:"active",items:s.pend.map(x=>({p:x.p,st:"pending",start:x.due,end:null,rt:{qa:0},out:{}}))});s.pend=[]}}},1:g=>{g.laws=g.laws||[];g.news=g.news||[];g.floor=g.floor||[];for(const id in g.S){const s=g.S[id];s.pend=s.pend||[];s.hist=s.hist||[];s.why=s.why||{};s.mn=s.mn||{}}}};
function migrate(x){if(!x||typeof x!="object"||!x.G||!x.G.S||!x.G.leg||!x.G.n||!x.G.S[x.G.home])return{err:"That save is damaged."};let v=x.v||1;if(v>SAVE_VER)return{err:"That save is from a newer version of the game."};for(;v<SAVE_VER;v++)MIGR[v](x.G);return{G:x.G,R:+x.R||1}}
const saveText=()=>JSON.stringify({app:"republic",v:SAVE_VER,G,R});
function loadText(t){DR=null;try{const x=JSON.parse(t);if(!x||typeof x!="object")throw 0;const m=migrate(x);if(m.err){msg=m.err;return false}G=m.G;R=m.R;IX=null;if(!G.inst)initInst();if(!G.of)initOffice();return true}catch(e){msg="That save could not be read.";return false}}
function sv(k,q){try{localStorage.setItem("rps"+k,saveText());if(!q){msg="Saved to slot "+k+".";render()}}catch(e){if(!q){msg="Saving is unavailable in this view.";render()}}}
function ld(k){const t=localStorage.getItem("rps"+k);if(t==null)msg="That slot is empty.";else if(loadText(t))msg="Loaded slot "+k+".";render()}
function exportSave(){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([saveText()],{type:"application/json"}));a.download=`republic-${G.home}-${dt().replace(" ","-")}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e3)}
function importSave(inp){const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{if(loadText(r.result))msg="Imported "+f.name+".";render()};r.readAsText(f);inp.value=""}
function nq(k){const n0=openI().length,d0=(G.dig||[]).length;for(let i=0;i<k;i++)tick();const nd=Math.min(5,(G.dig||[]).length-d0+(G.dig.length>=40?5:0)),ev=(G.dig||[]).slice(0,k>1?4:Math.max(0,nd));msg=`${dt()}${k>1?" (after "+k+" quarters)":""}: ${ev.length?ev.map(x=>x.t).join(" ")+" ":""}${openI().length?`${openI().length} item${openI().length>1?"s":""} in your inbox.`:"Your inbox is clear."}`;render()}
function stress(){const s0=JSON.stringify(G),r0=R;let lo=99,hi=0,rc=0;const pp=[G.n.pp];
 for(let i=0;i<120;i++){const o=G.n.rec;tick(1);lo=Math.min(lo,G.n.u);hi=Math.max(hi,G.n.u);if(!o&&G.n.rec)rc++;if(G.n.pp!=pp[pp.length-1])pp.push(G.n.pp)}
 const n=G.n,h=G.S[G.home];STX=`30 years from this save (your game is untouched): national unemployment ${f1(lo)} to ${f1(hi)}%, ${rc} recessions, inflation ends at ${f1(n.inf)}%, ${G.home} population ${f2(h.pop)}M, presidents ${pp.join(" then ")}.`;G=JSON.parse(s0);R=r0;render()}
function fund(){if(G.cap<1){msg="Your schedule is full this quarter.";return render()}G.cap--;const a=Math.round(12+rnd()*18+G.leg.filter(m=>m.rel>20).length*2);G.cash+=a;msg=`Raised $${a}k from donors and allies.`;render()}
function swp(){const me=G.me;me.p=me.p=="D"?"R":"D";CHALL.flatMap(members).forEach(m=>{if(!m.P&&m.p!=me.p)remember(m,'sw',-6*(.5+m.loy),'you switched parties',0)});news(`${me.nm} switches to the ${me.p=="D"?"Democratic":"Republican"} Party`,"Former colleagues call it opportunism and trust drops, most among loyal partisans. The new caucus is wary but welcomes the vote.");render()}
function res(){G.off=-1;syncSeat();news(G.me.nm+" resigns","You leave office. You can run for a seat again at the next election.");render()}
function an(){const h=G.S[G.home],r=parse(TXT,h),{A,B}=proj(h,r.P,r.dl,r.title);DR={...r,A,B,bid:G.bid++,ch:ICH||introOpts()[0]};render()}
function intro(){const d=DR;if(!d||!d.P.length)return;const opts=introOpts(),ch=d.ch||opts[0];
 if(!opts.length){msg="You hold no office with lawmaking powers; win a seat first.";return render()}
 if(!opts.includes(ch)){msg=`As ${OFFN()} you cannot introduce bills in the ${CHN[ch]}: ${FEDQ(ch)?"federal bills need a seat in Congress (or the Presidency)":"state bills need a state office"}.`;return render()}
 if(!canFile())return render();
 G.fl=(G.fl||0)+1;const h=G.S[G.home],ex=G.off==1||G.off==2,me=G.me,ld=G.ld[ch],sid=ex?(ld.maj==me.p?ld.lead:ld.min):0,
  b=mkB(esc(d.title||TXT.split(/[;\n]|\.(?!\d)/)[0].slice(0,40))||"Custom Act",d.P,{id:sid,p:me.p},h,d.bid);fileBill(b,ch,ex);DR=null;tab="Legislature";CHV=ch;render()}
