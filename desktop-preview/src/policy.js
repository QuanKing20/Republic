"use strict";
// Policy mechanism registry. Each provision type is an independently executable mechanism:
//   parse (see PARSERS), desc, stat (net annual cost $/person), lean, sup ('full'|'partial'), note,
//   val(p,x,s) -> reason|null, tk(s,item,X,ration,pop) runs every quarter while active, on/off hooks.
// Enacted laws live in state.laws as {id,title,q,st,items:[{p,st,start,end,rt,out}]} and can be repealed/expire.
const GRP={seniors:.17,veterans:.06,children:.22,students:.06,disabled:.12};
const GRX={seniors:/\b(seniors?|elderly|retirees?)\b/,veterans:/\bveterans?\b/,children:/\b(children|child|kids)\b/,students:/\bstudents?\b/,disabled:/\b(disabled|disabilit\w+)\b/};
const GBAD=/\b(farmers?|women|immigrants?|rural|urban|teachers?|small business(?:es)?|minorit\w+|renters?|homeowners?|landlords?|nurses?)\b/;
const SIG=.8,MAXT=.85,PC_MAX=1200,CATSH={food:.14,clothing:.05,medicine:.04,utilities:.06};
const Phi=x=>{const t=1/(1+.2316419*Math.abs(x)),d=.3989423*Math.exp(-x*x/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-p:p};
const medInc=s=>s.w*1100,shB=(s,c)=>Phi(Math.log(c/medInc(s))/SIG),incA=(s,T)=>1-Phi((Math.log(T/medInc(s))-SIG*SIG)/SIG),incB=(s,c)=>Phi((Math.log(c/medInc(s))-SIG*SIG)/SIG);
const gsh=g=>1-g.split("+").reduce((a,x)=>a*(1-GRP[x]),1),elig=(s,e)=>(e.g?gsh(e.g):1)*(e.cap?shB(s,e.cap):1),pp=s=>s.pop*1e6,usd=n=>"$"+Math.round(n).toLocaleString("en-US");
const elDesc=e=>[e.g&&e.g.replace(/\+/g," + "),e.cap?`households under ${usd(e.cap)}`:""].filter(Boolean).join(", ")||"everyone";
const poorFrac=(s,e)=>Math.min(1,s.pov/100/(e.cap?Math.max(.05,shB(s,e.cap)):1)),rec=(it,k,v)=>{it.out[k]=(it.out[k]||0)+v};
const ZX={cost:0,adm:0,rev:0,inv:0,hb:0,rc:null,cp:0,co:0,pe:{}},zri=()=>[0,0,0,0,0],QZ=[-1e9,-.8416,-.2533,.2533,.8416,1e9];
// Tax INCIDENCE: income-specific taxes, exemptions and relief change what each income fifth actually pays (X.ri state, X.fri federal; per-capita $ summing to the revenue change).
const qB=(s,x)=>x<=0?0:x>=1e9?1:incB(s,x),brW=(s,p)=>{const A=p.above||0,B=p.below||1e9,w=[0,1,2,3,4].map(c=>{const lo=Math.exp(Math.log(medInc(s))+SIG*QZ[c]),hi=QZ[c+1]>1e8?1e9:Math.exp(Math.log(medInc(s))+SIG*QZ[c+1]);return Math.max(0,qB(s,Math.min(hi,B))-qB(s,Math.max(lo,A)))}),t=w.reduce((a,b)=>a+b,0);return t>0?w.map(x=>x/t):[.05,.1,.15,.25,.45]},
INCW=k=>({inc:QS.wInc,sal:QS.wSal,corp:QS.wCorp,prop:QS.wProp})[k]||QS.wInc,addRi=(X,fed,amt,w)=>{const a=fed?(X.fri=X.fri||zri()):(X.ri=X.ri||zri());for(let c=0;c<5;c++)a[c]+=amt*w[c]};
const PROV={},brSh=(s,p)=>p.above&&p.below?Math.max(0,incB(s,p.below)-incB(s,p.above)):p.above?incA(s,p.above):p.below?incB(s,p.below):1;
// Federal items change FEDERAL rates and grants (s.ftx / s.fg), never the state's own taxes and programs.
const FTK={inc:"inc",sal:"exc",corp:"corp",prop:"prop"},apF=(s,p,sg)=>{const d=(p.d||0)*sg;if(p.t=="tax"){const k=FTK[p.k];if(k)s.ftx[k]=cl(s.ftx[k]+d,0,60)}else if(p.t=="sp"&&s.fg[p.k]!=null)s.fg[p.k]=cl(s.fg[p.k]+d,.5*s.fg0[p.k],1.7*s.fg0[p.k])};
// State and federal taxes write different rate tables; wage-floor changes still share s.mw.
const supersede=(s,it)=>{for(const L of s.laws)for(const j of L.items)if(j!==it&&j.st=="active"&&j.end!=null&&j.p.t==it.p.t&&j.p.k==it.p.k&&(it.p.t!="tax"||!!j.fed===!!it.fed)){j.st="ended";j.out.superseded=1}};
// A delayed state tax cut can hit the zero floor after another law passes. Undo only the applied delta; older receipts without it keep their legacy behavior.
// A federal law may reach different rates in each state when its delayed start arrives.
// Undo only the tax delta actually applied at the statutory clamp, not the requested delta.
// Store a receipt only for clipped changes, so ordinary laws and historical saves
// retain their existing bytes and reversal behavior. Re-enabling a blocked law
// replaces (rather than reuses) the receipt against the current statutory rate.
function boundedReceipt(it,key,clipped,value){
 if(clipped)(it.rt||(it.rt={}))[key]=value;
 else if(it.rt)delete it.rt[key];
}
const boundedUndo=(it,key,fallback)=>Number.isFinite(it.rt?.[key])?it.rt[key]:fallback;
// Rate bounds also apply when a provision expires or is repealed. Preserve
// a legitimate historical outside-range starting value without forcing any
// new change farther away from the permitted range.
const rateRange=p=>p.t==="mw"?MW_POLICY_RANGE:(STATE_TAX_POLICY_RANGE[p.k]||[0,Infinity]);
function rateActivationBounds(it,before,lo,hi){
 boundedReceipt(it,"activationMin",before<lo,before);boundedReceipt(it,"activationMax",before>hi,before);
}
function apStateRate(s,it,sg){
 const p=it.p,mw=p.t==="mw",before=mw?s.mw:s.tx[p.k],key=mw?"boundedDelta":"taxDelta";
 let [lo,hi]=rateRange(p),target;
 if(sg<0){
  lo=Math.min(lo,before,boundedUndo(it,"activationMin",lo));hi=Math.max(hi,before,boundedUndo(it,"activationMax",hi));
  target=before-boundedUndo(it,"absoluteDelta",boundedUndo(it,key,p.d));
 }else{
  rateActivationBounds(it,before,lo,hi);lo=Math.min(lo,before);hi=Math.max(hi,before);target=before+p.d;
 }
 const after=cl(target,lo,hi);
 if(mw)s.mw=after;else s.tx[p.k]=after;
 if(sg>0)boundedReceipt(it,key,target<lo||target>hi,after-before);
}
function apStateItem(s,it,sg){
 const p=it.p;
 if(p.t==="tax"||p.t==="mw")return apStateRate(s,it,sg);
 if(sg<0)return ap(s,{...p,d:-boundedUndo(it,"boundedDelta",p.d)});
 const before=p.t==="sp"?s.sp[p.k]:s.reg;
 const lo=0,hi=p.t==="sp"?LIM.spMult*s.b[p.k]:10,target=before+p.d;
 ap(s,p);
 const after=p.t==="sp"?s.sp[p.k]:s.reg;
 boundedReceipt(it,"boundedDelta",target<lo||target>hi,after-before);
}
function nationalBounded(s,it,key,lo,hi,sg,multiply=false){
 if(!it.fed||s!==G.S[G.home]||!G.F)return;
 const before=multiply?G.F[key]:(G.F[key]||0),delta=multiply?1+it.p.d/100:it.p.d;
 // Fiscal agreements can legitimately move defense to 0.55, below the
 // ordinary legislative 0.60 floor. A cut must never increase that value,
 // and a temporary boost must be able to return to its actual starting rate.
 if(multiply){
  if(sg<0){lo=Math.min(lo,before,boundedUndo(it,"activationMin",lo));hi=Math.max(hi,before,boundedUndo(it,"activationMax",hi))}
  else{boundedReceipt(it,"activationMin",before<lo,before);boundedReceipt(it,"activationMax",before>hi,before);lo=Math.min(lo,before);hi=Math.max(hi,before)}
 }
 if(sg<0){const actual=boundedUndo(it,multiply?"boundedRatio":"boundedDelta",delta);G.F[key]=cl(multiply?before/actual:before-actual,lo,hi);return}
 const target=multiply?before*delta:before+delta,after=cl(target,lo,hi);
 G.F[key]=after;boundedReceipt(it,multiply?"boundedRatio":"boundedDelta",target<lo||target>hi,multiply?after/before:after-before);
}
function apFItem(s,it,sg){
 const p=it.p,k=p.t==="tax"?FTK[p.k]:null;
 if(!k){
  if(p.t!=="sp"||s.fg[p.k]==null)return apF(s,p,sg);
  if(sg<0)return apF(s,{...p,d:boundedUndo(it,"boundedDelta",p.d)},sg);
  const before=s.fg[p.k],target=before+p.d;
  apF(s,p,sg);boundedReceipt(it,"boundedDelta",target<.5*s.fg0[p.k]||target>1.7*s.fg0[p.k],s.fg[p.k]-before);return;
 }
 if(sg<0)return apF(s,Number.isFinite(it.rt?.taxDelta)?{...p,d:it.rt.taxDelta}:p,sg);
 const before=s.ftx[k],target=before+p.d;
 apF(s,p,sg);
 if(target<0||target>60)(it.rt||(it.rt={})).taxDelta=s.ftx[k]-before;
 else if(it.rt)delete it.rt.taxDelta;
}
const leg=(t,o)=>PROV[t]=Object.assign({sup:"full",val:()=>null,lean:p=>Math.sign(p.d)*.5,on:(s,it)=>{const p=it.p;if(it.fed&&(p.t=="tax"||p.t=="sp"))return apFItem(s,it,1);if(p.lvl!=null&&it.end==null&&(p.t=="tax"||p.t=="mw")){supersede(s,it);const before=p.t==="tax"?s.tx[p.k]:s.mw,actual=p.lvl-before;rateActivationBounds(it,before,...rateRange(p));boundedReceipt(it,"absoluteDelta",Math.abs(actual-p.d)>1e-9,actual);if(p.t=="tax")s.tx[p.k]=p.lvl;else s.mw=p.lvl}else{apStateItem(s,it,1);if(p.t=="mw"&&p.at==null)p.at=+s.mw.toFixed(2)}},off:(s,it)=>it.fed&&(it.p.t=="tax"||it.p.t=="sp")?apFItem(s,it,-1):apStateItem(s,it,-1),desc:Dleg},o);
leg("tax",{stat:(s,p)=>-p.d/100*y(s)*RF[p.k]});leg("mw",{stat:()=>0});leg("reg",{stat:()=>0});
leg("sp",{stat:(s,p)=>p.d,lean:p=>p.k=="inf"?0:Math.sign(p.d)*.5});
// Contractor wage floor: a NARROW provision; it covers only the workforce employed on government contracts (gcs), never the whole labor market.
const gcs=s=>.045+((s.id.charCodeAt(0)+s.id.charCodeAt(1))%7)*.004,cmwCov=s=>.48*gcs(s)*s.lw,cmwCost=(s,d)=>cmwCov(s)*d*2080;
PROV.cmw={sup:"full",val:(p,x)=>{const nv=(x.cmw||0)+p.d;if(p.d<=0)return"a contractor wage floor change must be a raise above the general minimum wage";if(nv>10)return"a contractor wage floor may not exceed $10 an hour above the minimum wage";x.cmw=nv;return null},lean:p=>-.5,stat:(s,p)=>cmwCost(s,p.d),
 desc:(p,s)=>`require government contractors to pay at least $${f2(p.d)} an hour above the minimum wage (covers about ${f1(cmwCov(s)/.48*100)}% of workers, those on public contracts)`,
 // A delayed raise may overlap another enacted floor. Charge and reverse
 // only the dollars actually applied; do not worsen a legacy excess.
 on:(s,it)=>{const before=s.cmw||0,target=before+it.p.d,after=cl(target,0,Math.max(10,before));s.cmw=after;boundedReceipt(it,"boundedDelta",target!==after,after-before)},
 off:(s,it)=>{s.cmw=Math.max(0,(s.cmw||0)-boundedUndo(it,"boundedDelta",it.p.d))},
 tk:(s,it,X)=>{const actual=boundedUndo(it,"boundedDelta",it.p.d);X.cost+=cmwCost(s,actual);X.cw=(X.cw||0)+actual}};
// Tariffs: a FEDERAL provision. The effective tariff rate (G.F.tar) feeds prices, retaliation, import competition, protected industries and customs revenue (macro.js/econ.js/fiscal.js).
PROV.tariff={sup:"full",val:(p,x)=>{const nv=(x.tar||0)+p.d;if(Math.abs(p.d)>25)return"a tariff change may not exceed 25 points in one provision";if(Math.abs(nv)>25)return"tariff changes in one bill may not total more than 25 points";x.tar=nv;return null},lean:p=>p.d>0?.5:-.5,stat:()=>0,
 desc:p=>`${p.d>0?"raise":"cut"} the average tariff on imports by ${Math.abs(p.d)} points`,
 on:(s,it)=>nationalBounded(s,it,"tar",-2.5,45,1),off:(s,it)=>nationalBounded(s,it,"tar",-2.5,45,-1),
 tk:(s,it)=>{if(s===G.S[G.home]){it.out.rate=+(G.n.tf||0).toFixed(1);it.out.retaliation=+(G.n.rt||0).toFixed(2)}},
 msg:(p,s,A,B)=>`A ${p.d>0?"higher":"lower"} tariff ${p.d>0?"shields import-competing industries and raises customs revenue, but":"lowers prices and import costs, but exposes"} ${p.d>0?"raises prices, invites retaliation against exporters and makes inputs dearer":"protected industries"}. Here: pay ${sg(B.w-A.w)}k, unemployment ${sg(B.u-A.u)} points.`};
// Immigration: a FEDERAL provision. Legal immigration levels (G.F.imm, percent change from today's level, smoothed into G.n.im) scale net migration in every state (econ.js), so wages, housing, tax receipts and population respond.
PROV.immig={sup:"full",val:(p,x)=>{const nv=(x.imm||0)+p.d;if(Math.abs(p.d)>100)return"legal immigration may not change by more than 100 percent in one provision";if(nv<-100||nv>200)return"immigration levels in one bill may not total below −100 or above +200 percent of today’s";x.imm=nv;return null},lean:p=>p.d>0?-.4:.4,stat:()=>0,
 desc:p=>`${p.d>0?"raise":"cut"} legal immigration levels by ${Math.abs(p.d)}%`,
 on:(s,it)=>nationalBounded(s,it,"imm",-100,200,1),off:(s,it)=>nationalBounded(s,it,"imm",-100,200,-1),
 tk:(s,it)=>{if(s===G.S[G.home])it.out.level=+((G.n.im||0)).toFixed(1)},
 msg:(p,s,A,B)=>`${p.d>0?"More newcomers fill jobs, raise demand for housing and widen the tax base, but compete with some workers for wages and strain local services":"Fewer newcomers tighten the labor market and ease housing demand, but slow population growth and the tax base"}. Here: pay ${sg(B.w-A.w)}k, unemployment ${sg(B.u-A.u)} points, population ${sg((B.pop/A.pop-1)*100)}%.`};
// Defense: a FEDERAL provision. It moves the defense spending index (G.F.dfx), which builds readiness (G.fr.rd, foreign.js) and costs money in the federal ledger.
PROV.defense={sup:"full",val:(p,x)=>{const nv=(x.dfx||0)+p.d;if(Math.abs(p.d)>40)return"defense spending may not change by more than 40 percent in one provision";if(Math.abs(nv)>60)return"defense changes in one bill may not total more than 60 percent";x.dfx=nv;return null},lean:p=>p.d>0?.4:-.4,stat:()=>0,
 desc:p=>`${p.d>0?"raise":"cut"} defense spending by ${Math.abs(p.d)}%`,
 on:(s,it)=>nationalBounded(s,it,"dfx",.6,1.9,1,true),off:(s,it)=>nationalBounded(s,it,"dfx",.6,1.9,-1,true),
 tk:(s,it)=>{if(s===G.S[G.home]&&G.F)it.out.index=+G.F.dfx.toFixed(2)},
 msg:(p,s,A,B)=>`${p.d>0?"More defense spending builds readiness and deters crises over several years, and raises federal borrowing unless offset":"Less defense spending saves federal money, but readiness slowly erodes and crises can become more dangerous"}. It does not change this state's economy directly; contractors and bases feel it through federal outlays.`};
// Timing the player wrote ("for 5 years", "expires in 5 years", "takes effect in 2 years") is part of the provision, so the analysis says what the parser understood.
const timeNote=p=>{const mo=q=>q<4?`${q} quarter${q==1?"":"s"}`:q%4==0?`${q/4} year${q==4?"":"s"}`:`${(q/4).toFixed(1).replace(/\.0$/,"")} years`,o=[];
 if(p.t!="housing"&&p.t!="grant"&&p.len!=null)o.push(`for ${mo(p.len)}`);if(p.until!=null)o.push(`expiring in ${mo(p.until)}`);if(p.dl)o.push(`starting in ${mo(p.dl)}`);return o.length?` (${o.join(", ")})`:""};
const D=(p,s,f)=>PROV[p.t].desc(p,f?natView(s):s)+(p.aud?", with audits and enforcement":"")+timeNote(p);
// ---- enacted-law engine
function mkLaw(id,title,P,now,dl){return{id,title,q:now,st:"active",items:P.map(p=>{const start=now+(p.dl??dl??0);let len=p.len;
 // A capital grant has a spending schedule and may also have a statutory sunset.
 if(p.t=="grant"&&len==null){len=p.until==null?4:p.until-(start-now);p={...p,len}}
 if(p.t=="housing"&&len==null)len=16;
 const plannedEnd=len!=null?start+len+(p.t=="housing"?4:0):p.until!=null?now+p.until:null;
 const end=p.t=="grant"&&p.until!=null?Math.min(plannedEnd,now+p.until):plannedEnd;return{p,st:"pending",start,end,rt:{qa:0},out:{}}})}}
function enact(s,b,title,now,fid){const L=mkLaw(G.lid++,title||b.t,b.p,now,b.dl||0);if(/^\[Federal\]/.test(title||b.t||"")){L.fed=1;L.fid=fid!=null?fid:L.id;for(const it of L.items)it.fed=1}s.laws.push(L);sched(s,now);return L}
function offItem(s,it){PROV[it.p.t].off?.(s,it);it.st="ended"}
function sched(s,now){for(const L of s.laws){
 // Older saves could record a restored provision under an expired mixed law. Its item state is authoritative; never reapply an already active effect.
 if(L.st=="expired"&&L.items.some(it=>it.st=="active"||it.st=="pending"||it.st=="enj"))L.st="active";
 if(L.st!="active")continue;
 for(const it of L.items){if(it.st=="pending"&&now>=it.start){it.st="active";if(it.p.t=="repeal"){repealLaw(s,it.p.fid!=null?(s.laws.find(l=>l.fid==it.p.fid)||{}).id:it.p.law);it.st="done"}else PROV[it.p.t].on?.(s,it)}
  if(it.st=="active"&&it.end!=null&&now>=it.end)offItem(s,it)}
 if(L.items.every(i=>i.st=="ended"||i.st=="done"||i.st=="void"))L.st="expired"}}
function repealLaw(s,id){const L=s.laws.find(l=>l.id==id);if(!L||L.st=="repealed")return;for(const it of L.items){if(it.st=="active")offItem(s,it);else if(it.st=="pending")it.st="void";else if(it.st=="enj"||it.st=="void"){it.st="ended";it.rep=1}it.blk=[];it.was=null}L.st="repealed"}
function shiftLaws(s,d){for(const L of s.laws)for(const it of L.items){it.start+=d;if(it.end!=null)it.end+=d}}
// A federal program with an absolute size (homes, a budget, a grant total) is spread across the states by population, not repeated in each one.
// A federal bill is written, parsed and priced against the NATION: national population, federal tax rates, federal grants per person.
const natPop=()=>Object.values(G.S).reduce((a,x)=>a+x.pop,0),natView=h=>{if(h.$fed)return h;const v=Object.create(h),f=h.ftx,P=natPop();v.$fed=1;v.pop=P;v.tx={inc:f.inc,sal:f.exc,corp:f.corp,prop:f.prop};v.sp={};for(const k in CATS)v.sp[k]=Object.values(G.S).reduce((a,x)=>a+x.fg[k]*x.pop,0)/P;return v},fedShare=(it,s)=>{const p=it.p;if(p.units==null&&p.budget==null&&p.total==null)return it;const f=s.pop/natPop(),q={...p};for(const k of["units","budget","total"])if(q[k]!=null)q[k]*=f;return{...it,p:q}};
function pol_pre(s){const X={cost:0,adm:0,rev:0,inv:0,hb:0,rc:null,cp:0,co:0,pe:{},ri:zri(),fri:zri()},P=pp(s),rat=1-Math.min(.5,s.cutq||0),fx=s.fx={cost:0,adm:0,rev:0};
 for(const k in s.ast||{}){s.ast[k]*=.97;X.pe[k]=(X.pe[k]||0)+.6*s.ast[k]}
 for(const L of s.laws)if(L.st=="active")for(const it of L.items)if(it.st=="active"&&PROV[it.p.t].tk){if(it.fed){const Y={cost:0,adm:0,rev:0,inv:0,hb:0,rc:null,cp:0,co:0,pe:{},ri:zri(),fri:zri()};PROV[it.p.t].tk(s,fedShare(it,s),Y,rat,P);fx.cost+=Y.cost;fx.adm+=Y.adm;fx.rev+=Y.rev;X.inv+=Y.inv;X.hb+=Y.hb;X.cp+=Y.cp;X.co+=Y.co;for(let c=0;c<5;c++)X.fri[c]+=Y.ri[c]+Y.fri[c];X.cw=(X.cw||0)+(Y.cw||0);if(Y.rc!=null)X.rc=X.rc==null?Y.rc:Math.min(X.rc,Y.rc);for(const k in Y.pe)X.pe[k]=(X.pe[k]||0)+Y.pe[k]}else PROV[it.p.t].tk(s,it,X,rat,P)}
 s.px=X;return X}
function pol_h(s,h0,h1,X){if(X.rc==null){return h1}const al=h0*(1+X.rc/400-(X.wg||0));if(h1>al){s.rcp=(s.rcp||0)+(h1-al);h1=al}else if(s.rcp)s.rcp*=1.01;return h1}
// ---- mechanisms
const AREAN={edu:"education",hlt:"healthcare",inf:"infrastructure",wel:"welfare",hou:"housing"};
PROV.repeal={sup:"full",stat:()=>0,lean:()=>0,msg:p=>`Removes the law “${p.title}”: its active provisions are undone (repealing a rent cap releases suppressed rent pressure) and pending ones are canceled.`,desc:p=>`repeal “${p.title}”`,val:()=>null};
PROV.rentcap={sup:"full",stat:()=>.3,lean:()=>.6,desc:p=>p.cap==0?"freeze rents":`cap rent increases at ${p.cap}% a year`,
 val:(p,x)=>p.cap<0||p.cap>15?"rent caps must be between 0% and 15% a year":x.rc?"only one rent cap per bill":(x.rc=1,null),
 tk(s,it,X){X.rc=X.rc==null?it.p.cap:Math.min(X.rc,it.p.cap);X.adm+=.3;it.out.suppressedPressure=+(s.rcp||0).toFixed(2)},
 off(s,it){const o=s.laws.some(L=>L.st=="active"&&L.items.some(i=>i!==it&&i.st=="active"&&i.p.t=="rentcap"));if(!o){s.h=cl(s.h+.7*(s.rcp||0),2,12);s.rcp=0}},
 msg:(p,s,A,B)=>`Rent growth is capped at ${p.cap}% a year. Housing cost ratio ${sg(B.h-A.h)} over two years, but suppressed pressure builds (${f2(B.rcp||0)}) and new supply weakens; repeal releases most of it.`};
PROV.housing={sup:"full",stat:(s,p)=>p.units/((p.len||16)/4)*p.cost/pp(s),lean:()=>.3,desc:p=>`build ${p.units.toLocaleString("en-US")} homes at ${usd(p.cost)} each over ${nn((p.len||16)/4,"year")}`,
 val(p,x,s){if(!(p.units>=1))return"must build at least one home";p.len=p.len||16;if(p.len<4||p.len>80)return"construction must take 1–20 years";if(p.cost<50000||p.cost>1e6)return"cost per home must be $50,000–$1,000,000";
  const hh=pp(s)/2.5,rate=p.units/(p.len/4)/hh;if(rate>.015)return`${(rate*100).toFixed(1)}% of the housing stock a year exceeds realistic construction capacity (max 1.5%)`;return null},
 tk(s,it,X,rat,P){const p=it.p,rt=it.rt,qa=rt.qa++,yrs=p.len/4,hh=P/2.5;rt.pipe=rt.pipe||[0,0,0,0];
  const cap=cl(1-.06*(s.reg-5),.4,1.3),uc=p.cost*(1+.05*(s.reg-5)),st=qa<yrs*4?p.units/(yrs*4)*cap*(1-rPower(.5,qa+1))*rat:0,done=rt.pipe.shift();rt.pipe.push(st);
  X.hb+=1.2*done/hh;X.cost+=st*uc*4/P;X.adm+=st*uc*4/P*.04;rec(it,"started",st);rec(it,"homesCompleted",done);rec(it,"spent",st*uc);it.out.unitCost=Math.round(uc)},
 msg:(p,s,A,B)=>`Construction runs ${(p.len)/4} years with a 1-year build lag; stricter regulation slows and raises the cost of building. Housing cost ratio ${sg(B.h-A.h)} over the window.`};
PROV.bracket={sup:"partial",note:"income distribution approximated (lognormal); behavioral response works through investment",
 stat:(s,p)=>-p.d/100*y(s)*(s.$fed?FB.inc:RF.inc)*brSh(s,p),lean:p=>Math.sign(p.d)*.5,
 desc:p=>`${p.d>0?"raise":"cut"} income tax by ${Math.abs(p.d)} point${Math.abs(p.d)===1?"":"s"} on incomes ${p.above&&p.below?"between "+usd(p.above)+" and "+usd(p.below):p.above?"over "+usd(p.above):p.below?"under "+usd(p.below):"of all levels"}`,
 val(p,x,s){if(p.above&&p.below&&p.above>=p.below)return"the lower income threshold must be below the upper one";if(p.above&&(p.above<1e4||p.above>5e6))return"income threshold must be $10,000–$5,000,000";if(p.below&&(p.below<5e3||p.below>5e6))return"income threshold must be $5,000–$5,000,000";
  const t=x.dbr+p.d;if(Math.abs(t)>LIM.taxStep)return`brackets in one bill may not change rates by more than ${LIM.taxStep} points in total`;{const[lo,hi]=LIMT(s,"inc");if(x.tx.inc+Math.max(0,t)>hi+1e-9||x.tx.inc+Math.min(0,t)<lo-1e-9)return`bracket rates would leave the allowed ${lo}–${hi}% range`};x.dbr=t;return null},
 tk(s,it,X,rat,P){const p=it.p,sh=brSh(s,p),r=p.d/100*(it.fed?FB.inc:RF.inc)*y(s)*sh;X.rev+=r;addRi(X,0,r,brW(s,p));X.inv+=.01*p.d*sh;X.adm+=Math.abs(r)*.005;rec(it,"revenue",r*P/4);it.out.incomeShare=+sh.toFixed(3)},
 msg:(p,s,A,B)=>`${p.above&&!p.below?`Taxpayers above ${usd(p.above)} earn roughly ${Math.round(incA(s,p.above)*100)}% of income`:`Covered incomes are roughly ${Math.round((p.below?incB(s,p.below):1)*100)}% of income`}; revenue ${sg((rev(B)-rev(A)))} $/person, investment ${sg(B.inv-A.inv)}.`};
PROV.credit={sup:"partial",note:"refundable credit; recipient counts approximate population shares",stat:(s,p)=>.9*p.amt*elig(s,p),lean:()=>.3,
 desc:p=>`${usd(p.amt)} ${TX[p.k]}-tax credit for ${elDesc(p)}`,
 val:p=>p.amt<1||p.amt>20000?"credit must be $1–$20,000 per recipient":null,
 tk(s,it,X,rat,P){const p=it.p,qa=it.rt.qa++,tk=.9*(1-rPower(.4,qa+1)),el=elig(s,p),c=p.amt*el*tk*rat;const lk=p.aud?.01:.06;X.rev-=c;X.adm+=c*(p.aud?.06:.03);{const pf=poorFrac(s,p);X.cp+=c*(1-lk)*pf;X.co+=c*(1-lk)*(1-pf)}rec(it,"forgoneRevenue",c*P/4);rec(it,"improper",c*lk*P/4);it.out.claims=Math.round(el*P*tk)},
 msg:(p,s,A,B)=>`About ${Math.round(elig(s,p)*100)}% of residents are eligible; claims ramp up over several quarters and relieve poverty in proportion to how many recipients are poor.`};
PROV.exempt={sup:"partial",note:"group shares of the tax base are approximated by population shares",
 stat:(s,p)=>exBase(s,p)*exShare(s,p),lean:()=>.1,desc:p=>`exempt ${p.cat||elDesc(p)} from the ${TX[p.k]} tax`,
 val(p,x){const key=p.k+(p.cat||p.g||"")+(p.cap||"");if(x.ex[key])return"duplicate exemption in this bill";x.ex[key]=1;return null},
 tk(s,it,X,rat,P){const c=exBase(s,it.p,it.fed)*exShare(s,it.p);X.rev-=c;addRi(X,0,-c,INCW(it.p.k));X.adm+=c*.02;rec(it,"forgoneRevenue",c*P/4)},
 msg:(p,s,A)=>`Exempts about ${Math.round(exShare(s,p)*100)}% of the ${TX[p.k]}-tax base, costing roughly ${usd(exBase(s,p)*exShare(s,p))} per person a year.`};
const FBK={inc:"inc",sal:"exc",corp:"corp",prop:"prop"},exBase=(s,p,fed)=>{const F=fed||s.$fed,rate=fed&&!s.$fed?s.ftx[FBK[p.k]]:s.tx[p.k];return y(s)*(F?FB[FBK[p.k]]:RF[p.k])*rate/100*(p.k=="corp"?s.inv:1)},exShare=(s,p)=>p.cat?CATSH[p.cat]:(p.cap?(p.k=="inc"?incB(s,p.cap):shB(s,p.cap)):1)*(p.g?Math.min(1,gsh(p.g)*(p.k=="prop"&&p.g.includes("seniors")?1.4:1)):1);
PROV.program={sup:"full",stat:(s,p)=>p.per!=null?p.per*elig(s,p)*MAXT:p.budget/pp(s),lean:()=>.5,
 desc:p=>`${AREAN[p.area]} program: ${p.per!=null?usd(p.per)+" per recipient":usdM(p.budget/1e6)+" a year"} for ${elDesc(p)}`,
 val:p=>p.per!=null&&(p.per<1||p.per>50000)?"benefit must be $1–$50,000 per recipient a year":p.budget!=null&&p.budget<1e5?"program budget is too small to matter":null,
 tk(s,it,X,rat,P){const p=it.p,qa=it.rt.qa++,ra=1-rPower(.6,qa+1),el=elig(s,p);let cost,en=0;
  if(p.per!=null){en=el*P*MAXT*ra;cost=en*p.per/P}else cost=p.budget/P*ra;cost*=rat;const ad=cost*(.08+(qa<2?.04:0));
  const lk=p.aud?.01:.06,ad2=ad+(p.aud?cost*.03:0);X.cost+=cost;X.adm+=ad2;if(p.area=="wel"){const pf=poorFrac(s,p);X.cp+=cost*(1-lk)*pf;X.co+=cost*(1-lk)*(1-pf)}else X.pe[p.area]=(X.pe[p.area]||0)+cost*(1-lk);
  rec(it,"spent",cost*P/4);rec(it,"admin",ad2*P/4);rec(it,"improper",cost*lk*P/4);it.out.eligible=Math.round(el*P);it.out.enrolled=Math.round(en||el*P*ra*MAXT)},
 msg:(p,s)=>`${Math.round(elig(s,p)*100)}% of residents qualify; enrollment ramps toward ${Math.round(MAXT*100)}% take-up and administration costs about 8–12% of benefits.${p.area=="wel"?" Poverty relief counts only the share of recipients who are poor.":""}`};
PROV.grant={sup:"partial",note:"capital benefit of grants is approximated by a slowly decaying asset stock",stat:(s,p)=>p.total/((p.len||4)/4)/pp(s),lean:()=>.2,
 desc:p=>`grant of ${usdM(p.total/1e6)} over ${nn((p.len||4)/4,"year")} for ${AREAN[p.area]}`,
 val:p=>{p.len=p.len??(p.until==null?4:p.until-(p.dl||0));return p.total<1e6?"grant is too small to matter":p.len<1?"grant must run at least one quarter":p.len>80?"grants may run at most 20 years":null},
 tk(s,it,X,rat,P){const p=it.p,c=p.total/(p.len/4)/P*rat;s.ast=s.ast||{};s.ast[p.area]=(s.ast[p.area]||0)+c*.25*(p.aud?1:.94);X.cost+=c;X.adm+=c*(p.aud?.05:.02);X.pe[p.area]=(X.pe[p.area]||0)+c*(p.aud?.99:.94);rec(it,"spent",c*P/4)},
 msg:(p,s)=>`One-off capital for ${AREAN[p.area]}: spending lasts ${p.len/4} years, and a decaying asset keeps helping afterwards.`};
// ---- parsing helpers for mechanisms (return null = not mine; {why} = rejected; {P,W} = ok)
function elOf(c){let g=null,cap=null,W=[],m;
 if(m=c.match(GBAD))return{bad:`eligibility group “${m[0]}” is not modeled (supported: seniors, veterans, children, students, disabled, income cutoffs)`};
 const gs0=Object.keys(GRX).filter(k=>GRX[k].test(c));if(gs0.length)g=gs0.join("+");
 const em=c.match(/\b(?:earning|making|with (?:household )?incomes?|incomes?)\s+(?:of\s+)?(?:under|below|less than|up to|at most)\s+\$\s*(\d+(?:\.\d+)?)\s*(k|thousand)?/);
 if(em){cap=+em[1]*(em[2]?1000:1);c=c.replace(em[0]," ")}
 else if(/low.income|\bpoor\b|needy|below the poverty|poverty line/.test(c)){cap=35000;W.push("“Low-income” is read as households under $35,000; give a cutoff such as “earning under $40,000” to change it.")}
 if(cap!=null&&(cap<5e3||cap>2e5))return{bad:"income cutoff must be $5,000–$200,000"};
 return{g,cap,W,c,means:/means.?tested/.test(c)}}
const AREAKW=[["edu",/scholarship|tuition|\bcollege|\bstudent|\beducat|\bschool/],["hlt",/\bhealth|medicaid|medicare|insurance/],["hou",/\bhousing|\brent|\brental/],["inf",/\broad|transit|broadband|infrastructure/],["wel",/benefit|payment|stipend|allowance|dividend|welfare|food|assist|income support/]];
function areaOf(c){const k=Object.keys(CK).find(z=>CK[z].test(c));if(k)return k;const a=AREAKW.find(a=>a[1].test(c));return a?a[0]:/\b(pay|give|send)\b/.test(c)?"wel":null}
function period(c){if(/\b(one[- ]time|once|lump[- ]sum)\b/.test(c))return{bad:"one-time payments are not modeled; give an annual amount or use a grant"};
 return{m:/\b(bi-?weekly|every two weeks)\b/.test(c)?26:/\b(monthly|(a|per|each|every) month)\b/.test(c)?12:/\b(weekly|(a|per|each|every) week)\b/.test(c)?52:/\b(daily|(a|per|each|every) day)\b/.test(c)?365:/\b(quarterly|(a|per|each|every) quarter)\b/.test(c)?4:1}}
function progFrom(c,ctx,k){const pr=period(c);if(pr.bad)return{why:pr.bad};const{cur,el}=ctx,a=money(c),pc=pctOf(c),area=k||areaOf(c);if(!area)return{why:"say which area the program covers (education, healthcare, housing, welfare, infrastructure)"};
 const words=/\b(million|billion|trillion|thousand)\b|\bbn\b|\bmm\b|\d\s*[mbk]\b/.test(c),pp0=pp(cur),hasEl=el.g||el.cap;
 if(a==null&&!(pc&&pc.rel))return{why:"no dollar amount or percentage given"};
 const P0={area,g:el.g,cap:el.cap};
 if(a==null){P0.budget=Math.round(cur.sp[area]*pc.v/100*pp0*(ctx.dn?-1:1));if(P0.budget<=0)return{why:"percentage changes to a program need a targeted increase"}}
 else if(!hasEl&&/\bgrants?\b/.test(c)){const ov=c.match(/\bover\s+(?:the\s+next\s+)?(\d+(?:\.\d+)?)\s*years?\b/);return{P:[{t:"grant",area,total:a,k:area,...(ov?{len:Math.round(ov[1]*4)}:{})}],W:ctx.el.W}}
 else if(a*pr.m>=1e6||words){P0.budget=a*pr.m}else P0.per=a*pr.m;
 if(ctx.dn)return{why:"cuts to targeted programs are made by repealing or amending the law that created them"};
 if(!hasEl&&P0.per!=null&&!/\b(each|every|per|a year|annually)\b/.test(c))return{why:"say who receives the benefit (a group or income cutoff) or give a total budget"};
 return{P:[{t:"program",k:area,...P0}],W:el.W}}
const PARSERS=[
 function law(c,ctx){const{cur}=ctx,vb=/\b(repeal|rescind|revoke|terminate|abolish|scrap|end|eliminate|cancel|amend|modify|revise|replace)\b/.exec(c);if(!vb)return null;
  const lw=/\b(act|law|program|credit|exemption|grant|surcharge|bracket|rent (?:control|cap)|housing (?:program|construction)|ordinance|statute)\b/.test(c);if(!lw)return null;
  const all=(cur.laws||[]).filter(l=>l.st=="active"),fd=!!cur.$fed,act=all.filter(l=>!!l.fed==fd),nm=l=>l.title.replace(/^\[Federal\]\s*/,"").toLowerCase(),tm=act.filter(l=>c.includes(nm(l)));let hit=tm;
  // A numbered reference resolves the exact local register entry; federal enactment still carries fid.
  const refs=[...c.matchAll(/\blaw\s*#\s*(\d+)\b/g)],ref=refs[0];
  if(refs.length>1)return{why:"specify one law number per clause"};
  if(ref){const L=(cur.laws||[]).find(l=>l.id===Number(ref[1]));
   if(!L)return{why:"no enacted law has register number #"+ref[1]};
   if(!!L.fed!==fd)return{why:"law #"+ref[1]+" belongs to the other jurisdiction"};
   if(L.ord)return{why:"law #"+ref[1]+" is an executive order; use the executive order process"};
   if(L.st!=="active")return{why:"law #"+ref[1]+" is no longer active"};
   hit=[L];
  }else if(tm.length>1){return{why:"more than one enacted law matches that title; specify "+tm.map(l=>"law #"+l.id).join(" or ")}}

  if(!ref&&!tm.length){const o=all.find(l=>!!l.fed!=fd&&c.includes(nm(l)));if(o)return{why:fd?`“${o.title}” is a state law; Congress cannot repeal or amend it here`:`“${o.title}” is a federal law; only Congress and the President can change it`}}
  if(!hit.length){const TY=[[/rent (control|cap|stabiliz|regulation)|rent cap/,"rentcap"],[/housing (program|construction)|public housing/,"housing"],[/bracket|surcharge|millionaire/,"bracket"],[/\bcredit\b/,"credit"],[/\bexemption\b/,"exempt"],[/\bgrant\b/,"grant"],[/\b(benefit|assistance|program)\b/,"program"]];
   const t=TY.find(x=>x[0].test(c));if(t)hit=act.filter(l=>l.items.some(i=>i.p.t==t[1]&&(i.st=="active"||i.st=="pending")))}
  if(!hit.length)return/\b(act|law|program|credit|exemption|grant|surcharge|bracket|ordinance|statute)\b/.test(c)?{why:"no enacted law matches that reference (laws can be repealed by title, e.g. “Repeal the Rent Cap Act”)"}:null;
  const L=hit[hit.length-1],W=hit.length>1&&!tm.length?[`Several laws matched; acting on the most recent: “${L.title}”.`]:[],R={t:"repeal",law:L.id,title:L.title,...(L.fed?{fid:L.fid}:{})},am=/\b(amend|modify|revise|replace)\b/.test(vb[0]);
  if(!am)return{P:[R],W};const ti=ref?ref.index+ref[0].length:tm.includes(L)?c.indexOf(nm(L))+nm(L).length:0,mm=c.slice(ti).match(/\b(?:so that|to)\b/),rest=mm?c.slice(ti+mm.index+mm[0].length).trim():"";if(!rest)return{why:"say what the amended law should do (“Amend the X Act to …”)"};
  const r=seg1(rest,ctx.dir,cur);if(r.bad)return{why:r.bad.why};return{P:[R,...r.P.map(p=>({...p,am:L.id}))],W:W.concat(r.W)}},
 function rent(c,ctx){if(!/\brents?\b|\brental\b/.test(c)||!/\b(cap|control|freeze|stabiliz\w*|limit|ban|prohibit|restrict|ceiling|increases?|growth|hikes?)\b/.test(c)||/\b(assistance|subsid\w*|voucher|aid)\b/.test(c))return null;
  if(/\bfreeze\b/.test(c))return{P:[{t:"rentcap",cap:0}],W:[]};const pc=pctOf(c);if(!pc)return{why:"give the rent cap as a percentage, e.g. “cap rent increases at 3%”"};return{P:[{t:"rentcap",cap:pc.v}],W:[]}},
 function housing(c){if(!/\b(build|construct\w*|create|produce|develop|add)\b/.test(c)||!/\b(homes?|housing units?|units|apartments|houses|dwellings?)\b/.test(c))return null;
  let cost=250000,m=c.match(/\$\s*(\d+(?:\.\d+)?)\s*(k|thousand|million)?\s*(?:each|per (?:unit|home|house))/);if(m){cost=+m[1]*(m[2]=="million"?1e6:m[2]?1e3:1);c=c.replace(m[0]," ")}
  m=c.match(/(\d+(?:\.\d+)?)\s*(thousand|k|million)?\s+(?:[a-z-]+\s+){0,3}?(?:homes?|units|apartments|houses|dwellings)/);if(!m)return{why:"say how many homes to build"};if(!(+m[1]>0))return{why:"must build at least one home"};
  const ov=c.match(/\bover\s+(?:the\s+next\s+)?(\d+(?:\.\d+)?)\s*years?\b/),p={t:"housing",units:Math.round(+m[1]*(m[2]=="million"?1e6:m[2]?1e3:1)),cost,k:"hou"};if(ov)p.len=Math.round(ov[1]*4);return{P:[p],W:[]}},
 function credit(c,ctx){if(!/\b(tax credits?|credit|exempt\w*|exemption|deduction|deductible|rebate)\b/.test(c))return null;const{el,cur}=ctx;
  if(/\b(deduction|deductible|rebate)\b/.test(c))return{why:"deductions and rebates are not modeled; use a tax credit or an exemption"};
  if(el.bad)return{why:el.bad};let k=Object.keys(TAXN).find(z=>TAXN[z].test(c));
  if(/\bexempt\w*|exemption\b/.test(c)){const cat=/\b(food|groceries|grocery)\b/.test(c)?"food":/\bclothing\b/.test(c)?"clothing":/\b(medicine|prescription\w*|drugs)\b/.test(c)?"medicine":/\b(utilit\w+|electricity|energy)\b/.test(c)?"utilities":null;
   if(cat&&k&&k!="sal")return{why:"category exemptions (food, clothing, medicine, utilities) apply only to the sales tax"};
   if(cat)return{P:[{t:"exempt",k:"sal",cat}],W:cur.tx.sal==0?["Sales tax is already 0%, so this exemption has no effect."]:[]};
   if(!el.g&&!el.cap)return{why:"say what is exempted: a category (food, clothing, medicine, utilities), a group, or an income cutoff"};
   if(!k)return{why:"say which tax the exemption applies to"};return{P:[{t:"exempt",k,g:el.g,cap:el.cap}],W:el.W}}
  const pr=period(c);if(pr.bad)return{why:pr.bad};const a=money(c);if(a==null)return{why:"no credit amount given"};return{P:[{t:"credit",k:k||"inc",amt:a*pr.m,g:el.g,cap:el.cap}],W:el.W}},
 function bracket(c,ctx){if(!/\btax(es)?\b/.test(c))return null;const{el,cur}=ctx,mil=/\bmillionaires?\b/.test(c),bt=c.match(/\bbetween\s+\$(\d+(?:\.\d+)?)\s*(k|thousand|million|m)?\s+thru\s+\$(\d+(?:\.\d+)?)\s*(k|thousand|million|m)?/),ab=bt?null:c.match(/\b(?:over|above|exceeding|more than|at least)\s+\$\s*(\d+(?:\.\d+)?)\s*(k|thousand|million|m)?/),bl=bt?null:c.match(/\b(?:under|below|less than|up to)\s+\$\s*(\d+(?:\.\d+)?)\s*(k|thousand|million|m)?/);
  if(!(mil||ab||bl||bt||el.cap||el.g||/\b(brackets?|wealthy|top 1)/.test(c)))return null;
  if(el.bad)return{why:el.bad};if(/\b(wealthy|top 1|brackets?)\b/.test(c)&&!(mil||ab||bl||bt))return{why:"name an income threshold, e.g. “on incomes over $200,000”"};
  if(!ctx.hv)return{why:"say whether to raise or cut the rate"};
  if(!TAXN.inc.test(c)||/\b(sales|corporate|property|business)\b/.test(c))return{why:"income thresholds are only supported for the income tax"};
  if(el.g)return{why:"group-specific tax rates are not modeled; use an exemption or credit for that group"};
  let above=mil?1e6:null,below=el.cap||null,cc=c;const th=(m,x)=>x*(m[2]=="million"||m[2]=="m"?1e6:m[2]?1e3:1);
  if(bt){const lo=th([0,0,bt[2]],+bt[1]),hi=th([0,0,bt[4]],+bt[3]);if(!(lo<hi))return{why:"the lower income threshold must be below the upper one"};above=lo;below=hi;cc=cc.replace(bt[0]," ")}
  if(ab){above=th(ab,+ab[1]);cc=cc.replace(ab[0]," ")}if(bl){below=th(bl,+bl[1]);cc=cc.replace(bl[0]," ")}
  const pc=pctOf(cc),nm=cc.match(/(\d+(?:\.\d+)?)/);if(!pc&&!nm)return{why:"no rate change given"};const v=pc?pc.v:+nm[1];
  let d=ctx.to?v-cur.tx.inc:ctx.dn?-v:v;d=+d.toFixed(2);if(!d)return{why:"the rate would not change"};return{P:[{t:"bracket",k:"inc",d,above,below}],W:el.W}},
 function benefit(c,ctx){if(!/\b(benefits?|payments?|stipend|allowance|dividend|scholarship|grants?|subsid\w+|pay|give|send)\b/.test(c))return null;if(ctx.el.bad)return{why:ctx.el.bad};if(!(ctx.el.g||ctx.el.cap||/\b(each|every|per)\b/.test(c)||/\bgrants?\b/.test(c)))return null;return progFrom(c,ctx,null)}];
