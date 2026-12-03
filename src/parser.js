"use strict";
// Bill parser v2: plain English -> validated provisions. Nothing is silently ignored:
// anything not understood goes to `bad` with a reason; modeling gaps go to `warn`.
const LIM={tax:{inc:[0,20],sal:[0,12],corp:[0,15],prop:[0,4]},taxStep:10,mw:[7.25,30],mwStep:15,regStep:5,spMult:3,maxProv:12,maxQ:40,maxLen:2000};
const NUMW={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12,fifteen:15,twenty:20};
const MONTHS="january february march april may june july august september october november december".split(" ");
const DN=/\b(cut|cuts|lower|reduce|decrease|repeal|abolish|eliminate|scrap|slash|deregulat\w*|loosen|relax|streamline|trim|shrink|end)\b/,UP=/\b(raise|increase|hike|add|boost|expand|tighten|strengthen|stricter|strict|more|spend|appropriate|allocate|invest|fund|create)\b/,ZERO=/\b(repeal|abolish|eliminate|scrap|end)\b/;
const TAXN={inc:/\bincome\b/,sal:/\b(sales|vat)\b/,corp:/\b(corporate|corporation|corporations|business)\b/,prop:/\bproperty\b/};
const UNIT={trillion:1e12,billion:1e9,bn:1e9,b:1e9,million:1e6,mm:1e6,m:1e6,thousand:1e3,k:1e3};
const GROUPS=/\b(seniors?|elderly|veterans?|children|kids|students|disabled|women|immigrants|farmers|small businesses|small business|rural|urban|teachers)\b/;
function qIndex(yr,q){return(yr-2027)*4+q-1}
function takeDate(c){ // returns {c:rest,dl}|{c,err}|{c,dl:null}
 let m,dl=null;const cur=G.n.q;
 if(m=c.match(/\b(?:in|after)\s+(\d+(?:\.\d+)?)\s*(year|month|quarter)s?\b/)){const v=+m[1];dl=m[2]=="year"?Math.round(v*4):m[2]=="month"?Math.ceil(v/3):Math.round(v)}
 else if(m=c.match(/\bnext year\b/))dl=4-cur%4;
 else if(m=c.match(/\b(?:starting|beginning|effective|from|as of|in|on|by)\s+(?:(january|february|march|april|may|june|july|august|september|october|november|december)\s+)?(?:q([1-4])\s+)?(20\d\d)\b/)){
  const q=m[2]?+m[2]:m[1]?Math.floor(MONTHS.indexOf(m[1])/3)+1:1;dl=qIndex(+m[3],q)-cur;if(dl<0)return{c,err:"that effective date has already passed"}}
 else if(m=c.match(/\b(?:effective\s+)?immediately\b/))dl=0;
 if(m){c=(c.slice(0,m.index)+" "+c.slice(m.index+m[0].length)).replace(/\s+/g," ").trim();if(dl>LIM.maxQ)return{c,err:"effective dates more than 10 years out are not allowed"}}
 return{c,dl}}
function money(c){let m=c.match(/\$\s*(\d+(?:\.\d+)?)\s*(trillion|billion|million|thousand|bn|b|m|k)?\b/)||c.match(/(\d+(?:\.\d+)?)\s*(trillion|billion|million|thousand|bn|mm|m|b|k)\b/);
 if(m)return+m[1]*(UNIT[m[2]]||1);m=c.match(/(\d+(?:\.\d+)?)\s*dollars?\b/);return m?+m[1]:null}
function pctOf(c){const m=c.match(/(\d+(?:\.\d+)?)\s*(percent|percentage points?|points?|pts?)\b/);return m?{v:+m[1],rel:m[2]=="percent"}:null}
function seg1(c,dir,s,ctx){ // one segment -> {P:[],bad?,warn:[]}
 const W=[],S=c,fail=why=>({P:[],bad:{c:S,why},W}),has=r=>r.test(c);
 if(/(^|\s)-\s*\$?\d|\bnegative\b|\bminus\b/.test(c))return fail("negative numbers are not allowed; use “cut” or “reduce” instead");
 let verb=DN.test(c)?-1:UP.test(c)?1:0;if(!verb)verb=dir;const dn=verb<0,zr=ZERO.test(c),to=/\bto\s+\$?\d/.test(c);
 // eligibility
 let means=/means.?tested|low.income|\bpoor\b|needy|below the poverty/.test(c),cap=null,em=c.match(/\b(?:earning|making|with incomes?|incomes?)\s+(?:of\s+)?(?:under|below|less than|up to|at most)\s+\$\s*(\d+(?:\.\d+)?)\s*(k|thousand)?/);
 if(em){means=true;cap=+em[1]*(em[2]?1000:1);c=c.replace(em[0]," ");W.push(`Income cutoff $${Math.round(cap).toLocaleString("en-US")} noted; the model treats it as general low-income targeting.`)}
 const gm=c.match(GROUPS);if(gm)W.push(`Eligibility group “${gm[0]}” is not modeled; the provision applies to everyone.`);
 if(/\btax(es)?\b/.test(c)){
  if(/\b(over|above|under|below|exceeding|earning|brackets?|millionaires?|wealthy|top 1)\b/.test(c)&&!em)return fail("tax brackets and income thresholds are not modeled yet");
  if(/\b(credit|exemption|deduction|rebate|holiday|surcharge)\b/.test(c))return fail("tax credits, exemptions and deductions are not modeled yet");
  const ks=Object.keys(TAXN).filter(k=>TAXN[k].test(c));if(!ks.length)return fail("unsupported tax type (supported: income, sales, corporate, property)");
  if(money(c)!=null&&!pctOf(c)&&!/\bby\s+\d|\bto\s+\d/.test(c))return fail("tax rates are percentages, not dollar amounts");
  const pc=pctOf(c),nm=c.match(/(\d+(?:\.\d+)?)/);if(!nm&&!zr)return fail("no amount given");const v=pc?pc.v:nm?+nm[1]:0,P=[];
  for(const k of ks){const cur=s.tx[k];let d;
   if(zr)d=-cur;else if(to)d=v-cur;else if(pc&&pc.rel&&!to)d=cur*v/100*(dn?-1:1);else d=dn?-v:v;
   d=+d.toFixed(2);if(!d)return fail(`${TX[k]} tax would not change`);P.push({t:"tax",k,d})}
  return{P,W}}
 if(has(/minimum wage/)){
  if(/\b(index(ed)?|cost of living|automatic|tipped|youth|teen|training)\b/.test(c))return fail("wage indexing and special wage classes are not modeled yet");
  const pc=pctOf(c),a=money(c),nm=c.match(/(\d+(?:\.\d+)?)/);let d;
  if(zr)d=7.25-s.mw;else if(!nm)return fail("no amount given");else if(pc&&pc.rel&&!to)d=s.mw*pc.v/100*(dn?-1:1);else{const v=a!=null?a:+nm[1];d=to?v-s.mw:dn?-v:v}
  d=+d.toFixed(2);return d?{P:[{t:"mw",d}],W}:fail("minimum wage would not change")}
 if(has(/regulat|permit|licens|zoning|red tape/)){
  if(/\$/.test(c))return fail("regulation changes are measured in points, not dollars");
  const up=/\b(tighten|strengthen|stricter|strict|increase|raise|add|more|expand)\b/.test(c);if(!dn&&!up)return fail("say whether to tighten or loosen the regulation");
  const pc=pctOf(c),nm=c.match(/(\d+(?:\.\d+)?)/),mag=nm?+nm[1]:(2*(/strict|sweeping|major/.test(c)?1.5:1));
  return{P:[{t:"reg",d:+((zr?s.reg:mag)*(dn?-1:1)).toFixed(2)}],W}}
 const k=Object.keys(CK).find(z=>CK[z].test(c));
 if(k){const pc=pctOf(c),a=money(c),pp=/\bper (person|capita|resident)\b/.test(c);let d;
  if(zr)d=-s.sp[k];else if(a!=null)d=(pp?a:a/1e6/s.pop)*(dn?-1:1);else if(pc&&pc.rel)d=s.sp[k]*pc.v/100*(dn?-1:1);else return fail("no dollar amount or percentage given");
  d=+d.toFixed(2);if(!d)return fail("amount is too small to matter");
  if(means&&k!="wel")W.push("Means-testing only changes outcomes for welfare spending in this model.");
  return{P:[{t:"sp",k,d,means:means?1:0}],W}}
 return fail("this policy area is not modeled yet")}
function parseFunding(t){const m=t.match(/,?\s*\b(?:funded|paid for|financed|offset|covered)\s+(?:by|through|with|from)\s+(.+)$/);return m?{main:t.slice(0,m.index),fund:m[1]}:{main:t,fund:null}}
function parse(t,s){const bad=[],warn=[],all=[];let gdl=null,res=false,hasFund=false;
 t=String(t||"");if(t.length>LIM.maxLen){return{P:[],bad:[{c:t.slice(0,60)+"…",why:`bill text is longer than ${LIM.maxLen} characters`}],warn,dl:0,fund:{}}}
 t=t.toLowerCase().replace(/(\d),(?=\d{3}\b)/g,"$1").replace(/(\d)\s*%/g,"$1 percent").replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty)\b(?=\s*(?:years?|months?|quarters?|points?|percent|million|billion|dollars?))/g,(x,w)=>NUMW[w]);
 const go=(txt,isFund)=>{
  txt.split(/[;\n]|\.(?!\d)/).map(x=>x.trim()).filter(Boolean).forEach(cl=>{
   const rm=cl.match(/,?\s*\b(?:from|using|out of|drawn from)\s+(?:the\s+)?(?:state\s+)?(?:reserve|rainy.day fund|surplus)\b/);if(rm){res=hasFund=true;cl=cl.replace(rm[0],"")}
   let f=parseFunding(cl);cl=f.main;
   if(f.fund){hasFund=true;if(/\b(reserve|rainy|surplus)\b/.test(f.fund))res=true;else go(f.fund,true)}
   const segs=cl.split(/\s+and\s+|\s*,\s*|\s+then\s+/).filter(Boolean),m=[];let buf="";
   segs.forEach(g=>{buf=buf?buf+" "+g:g;if(/\d/.test(g)||/\b(repeal|abolish|eliminate|scrap)\b/.test(g)||/\b(immediately|next year)\b/.test(g)){m.push(buf);buf=""}});if(buf)m.push(buf);
   let dir=0,mark=all.length;const own=[];
   m.forEach(sg0=>{const d=takeDate(sg0);if(d.err){bad.push({c:sg0,why:d.err});return}
    if(!d.c.replace(/[^a-z$\d]/g,"")){ // date-only segment
     if(d.dl!=null){if(cl===sg0||m.length==1)gdl=d.dl;else all.slice(mark).forEach(p=>{if(p.dl==null)p.dl=d.dl})}return}
    const r=seg1(d.c,dir,s);if(DN.test(d.c))dir=-1;else if(UP.test(d.c))dir=1;
    r.W.forEach(w=>warn.includes(w)||warn.push(w));if(r.bad){bad.push(r.bad);return}
    r.P.forEach(p=>{p.dl=d.dl;if(isFund)p.f=1;p.src=d.c;all.push(p)})})});
 };
 go(t,false);
 all.forEach(p=>{if(p.dl==null)p.dl=gdl==null?0:gdl});
 // validation against current state, applied cumulatively
 const x={tx:{...s.tx},mw:s.mw,reg:s.reg,sp:{...s.sp}},P=[];
 for(const p of all){const src=p.src;delete p.src;let why=null;
  if(P.length>=LIM.maxProv)why=`a bill may contain at most ${LIM.maxProv} provisions`;
  else if(p.t=="tax"){const[lo,hi]=LIM.tax[p.k],nv=x.tx[p.k]+p.d;if(Math.abs(p.d)>LIM.taxStep)why=`a single bill may not change a tax by more than ${LIM.taxStep} points`;else if(nv<lo-1e-9||nv>hi+1e-9)why=`${TX[p.k]} tax would be ${f1(nv)}%, outside the allowed ${lo}–${hi}% range`;else x.tx[p.k]=nv}
  else if(p.t=="mw"){const nv=x.mw+p.d;if(Math.abs(p.d)>LIM.mwStep)why=`a single bill may not change the minimum wage by more than $${LIM.mwStep}`;else if(nv<LIM.mw[0]-1e-9||nv>LIM.mw[1]+1e-9)why=`minimum wage would be $${f2(nv)}, outside the allowed $${LIM.mw[0]}–$${LIM.mw[1]} range`;else x.mw=nv}
  else if(p.t=="reg"){const nv=x.reg+p.d;if(Math.abs(p.d)>LIM.regStep)why=`regulation can change by at most ${LIM.regStep} points per bill`;else if(nv<-1e-9||nv>10+1e-9)why="regulation would leave the 0–10 scale";else x.reg=nv}
  else{const nv=x.sp[p.k]+p.d;if(nv<-1e-9)why=`cannot cut ${CATS[p.k]} by more than its current funding ($${Math.round(x.sp[p.k])} per person)`;else if(nv>LIM.spMult*s.b[p.k])why=`${CATS[p.k]} spending may not exceed ${LIM.spMult}× its original level ($${Math.round(LIM.spMult*s.b[p.k])} per person)`;else x.sp[p.k]=nv}
  if(why)bad.push({c:src,why});else P.push(p)}
 const net=P.length?stat(s,P):0,costly=net>.02*rev(s),fund={reserve:res,provisions:P.some(p=>p.f)?1:0,net:+net.toFixed(1)};
 if(costly&&!P.some(p=>p.f)&&!res)warn.push(`No funding source named: net cost is about $${Math.round(net)} per person a year, drawn from the reserve (risking balanced-budget cuts). Add “funded by …”.`);
 else if(costly&&hasFund&&!res)warn.push(`Funding shortfall: the named funding leaves about $${Math.round(net)} per person a year uncovered.`);
 return{P,bad,warn,dl:Math.max(0,...P.map(p=>p.dl)),fund}}
