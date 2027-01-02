"use strict";
// Bill parser v3: plain English -> validated provisions. Nothing is silently ignored:
// anything not understood goes to `bad` with a reason; modeling gaps go to `warn`/p.note.
// Mechanism-specific parsers live in policy.js (PARSERS); this file handles text, numbers, dates and validation.
const LIM={tax:STATE_TAX_POLICY_RANGE,taxStep:10,mw:MW_POLICY_RANGE,mwStep:15,regStep:5,spMult:3,maxProv:12,progPC:1200,maxQ:40,maxLen:2000},LIMF={inc:[5,45],sal:[0,10],corp:[5,40],prop:[0,5]},LIMT=(s,k)=>s.$fed?LIMF[k]:LIM.tax[k];
// States whose constitution bars a tax on personal income. Only states whose text was read are listed (docs/research/income-tax-bans.md, 2026-12-28); a state that merely has no income tax can still pass one.
const NOINC={FL:["Article VII, Section 5(a)","a state tax on the income of residents"],NV:["Article 10, Section 1(9)","an income tax on wages or personal income"],
 TX:["Article VIII, Section 24-a","a tax on the net incomes of individuals"],TN:["Article II, Section 28","a tax on payroll or earned personal income"]};
// North Carolina caps the rate of tax on incomes, personal and corporate, at 3.5 percent (Article V, Section 2(6), lowered from 7 percent by the vote of November 3, 2026; Session Law 2026-4, opened 2027-01-02, docs/research/income-tax-bans.md).
const INCCAP={NC:[3.5,"Article V, Section 2(6)"]};
const incBarred=s=>!!s&&!s.$fed&&!!NOINC[s.id];
// the reason a provision cannot be enacted under the state's constitution, or null
const banWhy=(s,p)=>incBarred(s)&&(p.t=="tax"||p.t=="bracket")&&(p.k||"inc")=="inc"&&p.d>0?`the ${sn(s.id)} Constitution bars ${NOINC[s.id][1]} (${NOINC[s.id][0]}), and an ordinary law cannot override it`
 :s&&!s.$fed&&INCCAP[s.id]&&p.d>0&&(p.t=="tax"||p.t=="bracket")&&["inc","corp"].includes(p.k||"inc")&&s.tx&&s.tx[p.k||"inc"]+p.d>INCCAP[s.id][0]+1e-9?`the ${sn(s.id)} Constitution caps the rate of tax on incomes at ${INCCAP[s.id][0]}% (${INCCAP[s.id][1]}), the ${p.k=="corp"?"corporate rate":"rate"} is now ${+s.tx[p.k||"inc"].toFixed(2)}%, and an ordinary law cannot override it`:null;
// the same act as a legislature there could write it: the money comes from the sales tax instead
// swapTax: the same money from another tax, to the nearest 0.05 point (RF is what one point of each tax raises: 0.4 on income is about 0.2 on property)
const swapTax=(p,k)=>({...p,t:"tax",k,d:Math.sign(p.d)*Math.max(.05,Math.round(Math.abs(p.d)*RF[p.k||"inc"]/RF[k]*20)/20)});
const lawfulTax=(s,P)=>P.map(p=>banWhy(s,p)?swapTax(p,"sal"):p);
// Nobody files a cut to a tax the state does not levy, and no cut goes below zero (the same rule vld gives the player in words).
// Routine bills raise a tax the state already has: no state has adopted a general sales tax since 1969 or a broad income tax since 1991 (docs/research/income-tax-bans.md). The player may still write a new one.
// noCut: every point of the bill is such a cut. liveCut: a cut stops at zero, and a change to a tax the state does not levy moves to its broad tax: income, else sales, else property.
const deadCut=(s,p)=>p.t=="tax"&&p.d<0&&!(s.tx[p.k]>0),noCut=(s,P)=>P.length>0&&P.every(p=>deadCut(s,p));
const liveCut=(s,P)=>P.map(p=>{if(p.t!="tax")return p;const k=!(s.tx[p.k]>0)?["inc","sal","prop"].find(z=>s.tx[z]>0):p.k;if(!k)return null;const n=k==p.k?p:swapTax(p,k);return n.d<0?{...n,d:Math.max(n.d,-s.tx[k])}:n}).filter(Boolean);
// What other politicians file in a state is as large as real state laws are: a law big enough to be news moves 0.4% to 4.2% of the state's yearly revenue, 1.3% in the middle (NASBO, Fiscal Survey of the States, Fall 2025; docs/research/bill-sizes.md).
// Spending and taxes shrink together, so a bill still pays for the same share of itself. A smaller bill is left alone. Congress is not touched (its bills are about 1% of federal revenue), and neither is anything the player writes. Pure: the size comes from the state, the quarter and the subject.
function realSize(s,P){const R=rev(s),big=Math.max(0,...P.filter(p=>p.t=="sp"||p.t=="tax").map(p=>Math.abs(stat(s,[p]))/R));if(!(big>0))return P;
 const f=.004*Math.pow(10.5,hn(G.n.q*31+hs(P.length+7,Math.round(s.pop*100)),P.reduce((a,p)=>a+(p.k||p.t).charCodeAt(0),0)))/big;if(f>=1)return P;
 return P.map(p=>p.t=="sp"?{...p,d:Math.sign(p.d)*Math.max(1,Math.round(Math.abs(p.d)*f))}:p.t=="tax"?{...p,d:Math.sign(p.d)*(p.k=="prop"?Math.max(.01,Math.round(Math.abs(p.d)*f*100)/100):Math.max(.05,Math.round(Math.abs(p.d)*f*20)/20))}:p)}
const NUMW={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90,hundred:100,"twenty-five":25,"seventy-five":75};
const NEG=/\b(do not|does not|did not|don't|doesn't|shall not|must not|should not|cannot|can't|never|no longer|not|without|except|unless|prohibit\w*|forbid\w*|forbidden|outlaw\w*|disallow\w*|halt|prevent\w*|moratorium|ban|bans|banned|stop)\b|\bno (?:new|more|further)\b/;
const MONTHS="january february march april may june july august september october november december".split(" ");
const DN=/\b(cut|cuts|lower|reduce|decrease|repeal|abolish|eliminate|scrap|slash|deregulat\w*|loosen|relax|streamline|trim|shrink|end)\b/,UP=/\b(raise|increase|hike|add|boost|expand|tighten|strengthen|stricter|strict|more|spend|appropriate|allocate|invest|fund|create)\b/,ZERO=/\b(repeal|abolish|eliminate|scrap|end)\b/;
const TAXN={inc:/(?<!\b(?:low|middle|moderate|high|lower|upper)[- ])\bincome\b/,sal:/\b(sales|vat)\b/,corp:/\b(corporate|corporation|corporations|business)\b/,prop:/\bproperty\b/};
const UNIT={trillion:1e12,billion:1e9,bn:1e9,b:1e9,million:1e6,mm:1e6,m:1e6,thousand:1e3,k:1e3};
function qIndex(yr,q){return(yr-2027)*4+q-1}
const unitQ=(u,v)=>u=="year"?Math.round(v*4):u=="month"?Math.ceil(v/3):Math.round(v);
function cut(c,m){return(c.slice(0,m.index)+" "+c.slice(m.index+m[0].length)).replace(/\s+/g," ").trim()}
function takeExp(c){let m,len=null,until=null; // expiration: "for 3 years", "expires in 5 years", "until 2032"
 if(m=c.match(/\b(?:for|lasting|lasts?|runs?\s+for|(?:remains?|stays?)\s+in\s+(?:effect|force)\s+for)\s+(?:the\s+next\s+)?(\d+(?:\.\d+)?)\s*(year|month|quarter)s?\b/))len=unitQ(m[2],+m[1]);
 else if(m=c.match(/\b(?:expires?|expiring|sunsets?|sunsetting|sunset\s+it|ends?|ending|terminates?|lapses?)\s+(?:in|after)\s+(\d+(?:\.\d+)?)\s*(year|month|quarter)s?\b/))until=unitQ(m[2],+m[1]);
 else if(m=c.match(/\b(?:until|through|expires?|sunsets?|ends?)\s+(?:(?:on|in|at the end of)\s+)?(?:q([1-4])\s+)?(20\d\d)\b/))until=qIndex(+m[2],m[1]?+m[1]:1)+(/through/.test(m[0])?(m[1]?1:4):0)-G.n.q;
 if(m)c=cut(c,m);return{c,len,until}}
// words that only point back at an earlier provision ("this program", "the law will", "it"): a sentence made of these plus a time limit or date modifies what came before
const ORPHW=new Set("which who and both this the that these those it its takes effect change program programs law act bill provision provisions section measure policy funding spending credit exemption tax change changes increase cut rule requirement benefit grant will shall would is are set to should then also appropriation expenditure legislation".split(" "));
const ORPH=c=>{const w=c.replace(/[^a-z\s]/g," ").split(/\s+/).filter(Boolean);return w.length>0&&w.length<=6&&w.every(x=>ORPHW.has(x))};
function takeDate(c){ // effective date -> {c:rest,dl}|{c,err}
 let m,dl=null;const cur=G.n.q;
 if(m=c.match(/\b(?:(?:starting|beginning|commencing|effective|(?:takes?|taking|to take)\s+effect|to\s+(?:start|begin))\s+)?(?:in|after)\s+(\d+(?:\.\d+)?)\s*(year|month|quarter)s?\b/))dl=unitQ(m[2],+m[1]);
 else if(m=c.match(/\b(?:(?:starting|beginning|commencing|effective|(?:takes?|taking|to take)\s+effect)\s+)?next year\b/))dl=4-cur%4;
 else if(m=c.match(/\b(?:starting|beginning|effective|from|as of|in|on|by)\s+(?:(january|february|march|april|may|june|july|august|september|october|november|december)\s+)?(?:q([1-4])\s+)?(20\d\d)\b/)){
  const q=m[2]?+m[2]:m[1]?Math.floor(MONTHS.indexOf(m[1])/3)+1:1;dl=qIndex(+m[3],q)-cur;if(dl<0)return{c,err:"that effective date has already passed"}}
 else if(m=c.match(/\b(?:(?:effective|(?:takes?|taking|to take)\s+effect|starting|beginning)\s+)?immediately\b/))dl=0;
 if(m){c=cut(c,m);if(dl>LIM.maxQ)return{c,err:"effective dates more than 10 years out are not allowed"}}
 return{c,dl}}
function money(c){let m=c.match(/\$\s*(\d+(?:\.\d+)?)\s*(trillion|billion|million|thousand|bn|b|m|k)?\b/)||c.match(/(\d+(?:\.\d+)?)\s*(trillion|billion|million|thousand|bn|mm|m|b|k)\b/);
 if(m)return+m[1]*(UNIT[m[2]]||1);m=c.match(/(\d+(?:\.\d+)?)\s*dollars?\b/);return m?+m[1]:null}
// Public school teachers for each resident (3,231,992 in 2024-25 for about 340 million people) and their average pay ($74,495): NEA, Rankings and Estimates, August 2026.
// States provide 48.0% of public school money (same report, 2025-26); school districts pay most of the rest, so the state budget carries that share of a raise.
const TEACHPER=.0095,TEACHPAY=74495,TEACHSH=.48;
// "Double X", "triple X", "halve X" and "cut X in half" become the percentage they mean. The percentage goes before any timing or funding words.
const plainTimes=t=>t.replace(/(^|[.;\n]\s*)(double|triple|quadruple|halve)\s+([^.;\n]+)/g,(m,a,v,r)=>{const i=r.search(/,|\s+(?:for \d|over \d|starting|beginning|effective|until|through|paid|funded|using|from the)\b/),h=i<0?r.trimEnd():r.slice(0,i),e=i<0?"":r.slice(i);return`${a}${v=="halve"?"cut":"increase"} ${h} by ${{double:100,triple:200,quadruple:300,halve:50}[v]} percent${e}`})
 .replace(/\b(?:in|by) half\b(?!\s+(?:a|of|percent|point))/g,"by 50 percent");
function pctOf(c){const m=c.match(/(\d+(?:\.\d+)?)\s*(percent|percentage points?|points?|pts?)\b/);return m?{v:+m[1],rel:m[2]=="percent"}:null}
function seg1(c,dir,cur){ // one segment -> {P:[],W:[],bad?}
 const S=c,fail=why=>({P:[],bad:{c:S,why},W:[]});
 if(/(^|\s)-\s*\$?\d|\bnegative\b|\bminus\b/.test(c))return fail("negative numbers are not allowed; use “cut” or “reduce” instead");
 if(NEG.test(c)&&!(/\brents?\b/.test(c)&&/\b(increases?|hikes?|growth)\b/.test(c)&&/\b(ban|bans|prohibit\w*|forbid\w*|outlaw\w*|stop|prevent\w*)\b/.test(c)&&!/\b(not|never|no longer|without|except|unless)\b/.test(c)))return fail("negated or prohibitive instructions are not modeled; say what the law should do (e.g., cut, cap, repeal)");
 const hv=DN.test(c)||UP.test(c);let verb=DN.test(c)?-1:UP.test(c)?1:0;if(!verb)verb=dir;const dn=verb<0,zr=ZERO.test(c),to=/\bto\s+\$?\d/.test(c);
 // Teachers are paid out of education spending, so a raise for them is an education increase of the same cost (counts and pay: docs/research/law-effects.md).
 if(/\bteachers?\b/.test(c)&&/\b(pay|paid|salar\w*|wages?|raises?|bonus\w*|compensation)\b/.test(c)){const a=money(c),pc=pctOf(c),per=a!=null?a:pc&&pc.rel?TEACHPAY*pc.v/100:null;
  if(cur.$fed)return fail("teacher pay is set by the states; Congress can raise education spending instead");
  if(per==null||to)return fail("say how much each teacher’s pay changes, e.g. “raise teacher pay by $3,000” or “raise teacher pay by 5 percent”");
  const down=/\b(cut|cuts|reduce|reduces|lower|lowers|decrease|decreases)\b/.test(c),d=+((down?-1:1)*per*TEACHPER*TEACHSH).toFixed(2);if(!d)return fail("amount is too small to matter");
  return{P:[{t:"sp",k:"edu",d,means:0}],W:["Teacher pay counts as education spending. The figure is the state’s share, 48 percent; school districts pay the rest."]}}
 const el=elOf(c);if(el.c)c=el.c;const ctx={cur,el,dn,zr,to,dir,hv},has=r=>r.test(c);

 if(/\b(defense|defence|military|armed forces|pentagon)\b/.test(c)&&/\b(spending|budget|funding|appropriations?)\b/.test(c)){ // federal: the filing step rejects it at state level
  const pc=pctOf(c);if(!pc||!pc.v||!pc.rel)return fail("no size given for the defense change (for example “raise defense spending by 10 percent”)");return{P:[{t:"defense",d:+(dn?-pc.v:pc.v).toFixed(1)}],W:[]}}
 if(/\b(immigration|immigrants?|visas?|green cards?|refugees?)\b/.test(c)){ // federal: the filing step rejects it at state level
  const pc=pctOf(c);if(!pc||!pc.v)return fail("no size given for the immigration change (for example “raise legal immigration by 20 percent”)");return{P:[{t:"immig",d:+(dn?-pc.v:pc.v).toFixed(1)}],W:[]}}
 if(/\b(tariffs?|import dut(?:y|ies)|duties on imports|customs dut(?:y|ies))\b/.test(c)){ // trade policy is federal; the filing step rejects it at state level
  const pc=pctOf(c);if(!pc||!pc.v)return fail("no size given for the tariff change (for example “raise tariffs by 5 points”)");return{P:[{t:"tariff",d:+(dn?-pc.v:pc.v).toFixed(1)}],W:[]}}
 if(/\bcontractors?\b/.test(c)&&/\b(wage|wages|paid|pay)\b/.test(c)){ // narrow: only workers on government contracts; never silently the general minimum wage
  const a=money(c),nm=c.match(/(\d+(?:\.\d+)?)/),v=a!=null?a:nm?+nm[1]:null;if(v==null||!v)return fail("no amount given for the contractor wage floor");return{P:[{t:"cmw",d:+(dn?-v:v).toFixed(2)}],W:[]}}
 for(const f of PARSERS){const r=f(c,ctx);if(r)return r.why?fail(r.why):{P:r.P,W:(r.W||[])}}
 if(el.bad)return fail(el.bad);

 if(/\b(between|thru)\b/.test(c))return fail("ranges are only supported for income brackets (“on incomes between $50,000 and $100,000”)");
 if(/\bover\s+\d+(?:\.\d+)?\s*(year|month|quarter)s?\b/.test(c))return fail("phase-ins (“over N years”) are not modeled; use “in N years” for a start date");
 const W=(el.W||[]).slice();
 if(/\btax(es)?\b/.test(c)){
  if(el.g||el.cap)return fail("income-specific rates need a bracket (raise/cut income tax … on incomes over/under $X)");
  if(/\b(over|above|under|below|exceeding|brackets?|wealthy|top 1)\b/.test(c))return fail("tax thresholds are only supported for the income tax");
  const ks=Object.keys(TAXN).filter(k=>TAXN[k].test(c)||k=="sal"&&cur.$fed&&/\bexcises?\b/.test(c)/* the federal tax on goods, in the words the desk itself uses */);if(!ks.length)return fail("unsupported tax type (supported: "+(cur.$fed?"income, excise, corporate":"income, sales, corporate, property")+")");
  if(money(c)!=null&&!pctOf(c)&&!/\bby\s+\d|\bto\s+\d/.test(c))return fail("tax rates are percentages, not dollar amounts");
  const pc=pctOf(c),nm=c.match(/(\d+(?:\.\d+)?)/);if(!nm&&!zr)return fail("no amount given");const v=pc?pc.v:nm?+nm[1]:0,P=[];
  for(const k of ks){const cu=cur.tx[k];let d;
   if(zr)d=-cu;else if(to)d=v-cu;else if(pc&&pc.rel)d=cu*v/100*(dn?-1:1);else d=dn?-v:v;
   d=+d.toFixed(2);if(!d)return fail(`${TX[k]} tax would not change`);P.push({t:"tax",k,d,...(zr||to?{lvl:+(cu+d).toFixed(2)}:{})})}
  return{P,W}}
 if(has(/minimum wage/)){
  if(/\b(index(ed)?|cost of living|automatic|tipped|youth|teen|training)\b/.test(c))return fail("the game has no wage indexing or special wage classes yet");
  const pc=pctOf(c),a=money(c),nm=c.match(/(\d+(?:\.\d+)?)/);let d;
  if(zr)d=7.25-cur.mw;else if(!nm)return fail("no amount given");else if(pc&&pc.rel&&!to)d=cur.mw*pc.v/100*(dn?-1:1);else{const v=a!=null?a:+nm[1];d=to?v-cur.mw:dn?-v:v}
  d=+d.toFixed(2);return d?{P:[{t:"mw",d,...(zr||to?{lvl:+(cur.mw+d).toFixed(2)}:{})}],W}:fail("minimum wage would not change")}
 if(has(/regulat|permit|licens|zoning|red tape/)){
  if(/\$/.test(c))return fail("regulation changes are measured in points, not dollars");
  if(to)return fail("absolute regulation targets are not modeled; specify a change by a number of points, e.g. “loosen regulations by 2 points”");
  const up=/\b(tighten|strengthen|stricter|strict|increase|raise|add|more|expand)\b/.test(c);if(!dn&&!up)return fail("say whether to tighten or loosen the regulation");
  const nm=c.match(/(\d+(?:\.\d+)?)/),mag=nm?+nm[1]:(2*(/strict|sweeping|major/.test(c)?1.5:1));
  const d=+((zr?cur.reg:mag)*(dn?-1:1)).toFixed(2);return d?{P:[{t:"reg",d}],W}:fail("regulation would not change")}
 const k=Object.keys(CK).find(z=>CK[z].test(c));
 if(k){if(el.g||el.cap){const r=progFrom(c,ctx,k);return r.why?fail(r.why):{P:r.P,W}}
  const pc=pctOf(c),a=money(c),pp0=/\bper (person|capita|resident)\b/.test(c);let d;
  if(zr)d=-cur.sp[k];else if(a!=null)d=(pp0?a:a/1e6/cur.pop)*(dn?-1:1);else if(pc&&pc.rel)d=cur.sp[k]*pc.v/100*(dn?-1:1);else return fail(`no dollar amount or percentage given; say how much, e.g. “increase ${AREAN[k]} spending by 5 percent” or “spend $200 million a year on ${AREAN[k]}”`);
  d=+d.toFixed(2);if(!d)return fail("amount is too small to matter");
  return{P:[{t:"sp",k,d,means:el.means?1:0}],W}}
 return fail("the game has no such law yet")}
function parseFunding(t){const m=t.match(/,?\s*\b(?:funded|paid for|financed|offset|covered)\s+(?:by|through|with|from)\s+(.+)$/);return m?{main:t.slice(0,m.index),fund:m[1]}:{main:t,fund:null}}
function vld(p,x,s,n){ // validate one provision against the running bill state x; commits on success
 if(n>=LIM.maxProv)return`a bill may contain at most ${LIM.maxProv} provisions`;
 if(p.until!=null&&p.until<=(p.dl||0))return"the expiration date is not after the effective date";
 if(p.len!=null&&(p.len<1||p.len>LIM.maxQ*2))return"duration must be between 1 quarter and 20 years";
 {const why=banWhy(s,p);if(why)return why}
 if(p.t=="tax"){if(s.$fed&&p.k=="prop")return"the federal government levies no property tax; property taxes are set by states and local governments";const[lo,hi]=LIMT(s,p.k),nv=x.tx[p.k]+p.d;if(Math.abs(nv-s.tx[p.k])>LIM.taxStep+1e-9)return`a single bill may not change a tax by more than ${LIM.taxStep} points`;if(p.d<0&&x.tx[p.k]<=0)return`${s.$fed?"the federal government":(typeof sn==="function"&&s.id?sn(s.id):"this state")} has no ${TX[p.k]} tax to cut`;if(nv<lo-1e-9||nv>hi+1e-9)return`${TX[p.k]} tax would be ${f1(nv)}%, outside the allowed ${lo}–${hi}% range`;x.tx[p.k]=nv;return null}
 if(p.t=="mw"){const nv=x.mw+p.d;if(Math.abs(nv-s.mw)>LIM.mwStep+1e-9)return`a single bill may not change the minimum wage by more than $${LIM.mwStep}`;if(nv<LIM.mw[0]-1e-9||nv>LIM.mw[1]+1e-9)return`minimum wage would be $${f2(nv)}, outside the allowed $${LIM.mw[0]}–$${LIM.mw[1]} range`;x.mw=nv;return null}
 if(p.t=="reg"){const nv=x.reg+p.d;if(Math.abs(nv-s.reg)>LIM.regStep+1e-9)return`regulation can change by at most ${LIM.regStep} points per bill`;if(nv<-1e-9||nv>10+1e-9)return"regulation would leave the 0–10 scale";x.reg=nv;return null}
 if(p.t=="sp"){const nv=x.sp[p.k]+p.d;if(nv<-1e-9)return`cannot cut ${CATS[p.k]} by more than its current funding ($${Math.round(x.sp[p.k])} per person)`;if(nv>LIM.spMult*s.b[p.k])return`${CATS[p.k]} spending may not exceed ${LIM.spMult}× its original level ($${Math.round(LIM.spMult*s.b[p.k])} per person)`;x.sp[p.k]=nv;return null}
 const why=PROV[p.t].val(p,x,s);if(why)return why;
 if(["program","grant","housing","credit"].includes(p.t)){const c=PROV[p.t].stat(s,p);if(x.pc+c>LIM.progPC)return`the bill's new programs would cost $${Math.round(x.pc+c)} per person a year, above the realistic limit of $${LIM.progPC}`;x.pc+=c}
 return null}
// geographic targeting is not modeled anywhere: a provision for one city or county must be refused, never silently widened to the state
const GEOC=/\b(county|counties|city of|township|borough|parish|neighbou?rhoods?|metropolitan|birmingham|montgomery|mobile|huntsville|anchorage|phoenix|tucson|little rock|los angeles|san francisco|san diego|oakland|sacramento|denver|hartford|wilmington|miami|tampa|orlando|jacksonville|atlanta|honolulu|boise|chicago|indianapolis|des moines|wichita|louisville|new orleans|baltimore|boston|detroit|minneapolis|st\.? louis|kansas city|jackson|billings|omaha|las vegas|reno|newark|albuquerque|new york city|buffalo|brooklyn|charlotte|raleigh|fargo|columbus|cleveland|cincinnati|oklahoma city|tulsa|portland|philadelphia|pittsburgh|providence|charleston|sioux falls|nashville|memphis|houston|dallas|austin|san antonio|salt lake city|burlington|richmond|norfolk|seattle|spokane|milwaukee|madison|cheyenne)\b/;
const geoPlace=c=>{const m=c.match(GEOC);return m?m[0]:null};
// Amounts written as fractions in words become numbers before any rule reads them: "by a third" is by 33.3 percent, "by one and a half points" is by 1.5 points, "a third of a point" is 0.33 points.
const FRW={half:2,halves:2,third:3,thirds:3,quarter:4,quarters:4,fourth:4,fourths:4,fifth:5,fifths:5,sixth:6,sixths:6,seventh:7,sevenths:7,eighth:8,eighths:8,ninth:9,ninths:9,tenth:10,tenths:10},FRN={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9};
function plainFracs(t){const W=Object.keys(FRW).join("|"),N=Object.keys(FRN).join("|"),v=(n,w)=>(n?FRN[n]:1)/FRW[w];
 return t.replace(new RegExp(`\\b(${N}|\\d+)\\s+and\\s+(${N})[\\s-]+(${W})\\s+(?:percentage\\s+)?(points?|percent)\\b`,"g"),(m,i,n,w,u)=>+((FRN[i]||+i)+v(n,w)).toFixed(3)+" "+u)
  .replace(new RegExp(`\\b(?:(${N})[\\s-]+)?(${W})\\s+of\\s+(?:a|one)\\s+(?:percentage\\s+)?(point|percent)\\b`,"g"),(m,n,w,u)=>+v(n,w).toFixed(3)+" "+u)
  .replace(new RegExp(`\\bby\\s+(?:(${N})[\\s-]+)?(${W})\\b(?!\\s+(?:of|a|(?:percentage\\s+)?points?|percent)\\b)`,"g"),(m,n,w,at,all)=>/\b(?:tariffs?|duties|delay\w*|postpone\w*|extend\w*|prolong\w*)\b[^.;\n]*$/.test(all.slice(0,at))?m/* a tariff moves in points and a delay in time: neither is a share */:"by "+ +(v(n,w)*100).toFixed(1)+" percent")}
function parse(t,s,fed){if(fed)s=natView(s);const bad=[],warn=[],all=[];let gdl=null,res=false,hasFund=false,title=null;
 t=String(t||"");if(t.length>LIM.maxLen){return{P:[],bad:[{c:t.slice(0,60)+"…",why:`bill text is longer than ${LIM.maxLen} characters`}],warn,dl:0,fund:{},sup:{full:0,partial:0,unsupported:1},title}}
 const tm=t.match(/^\s*(?:title|name)\s*:\s*([^\n;]+)/i);if(tm){title=tm[1].trim().slice(0,60);t=t.slice(tm[0].length)}
 t=plainFracs(plainTimes(t.toLowerCase())).replace(/(^|[^\w.])\.(?=\d)/g,"$10.").replace(/\b(violence|crime|gang) prevention\b/g,"$1 reduction").replace(/(\d),(?=\d{3}\b)/g,"$1").replace(/(\d)\s*%/g,"$1 percent").replace(/\bhalf\s+(?:a|of\s+a)\s+(?:percentage\s+)?(point|percent)\b/g,"0.5 $1").replace(/\b(?:a\s+)?quarter\s+(?:of\s+a\s+)?(?:percentage\s+)?(point|percent)\b/g,"0.25 $1").replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty-five|twenty|thirty|forty|fifty|sixty|seventy-five|seventy|eighty|ninety|hundred)\b(?=\s*(?:years?|months?|quarters?|points?|percent|million|billion|thousand|dollars?))/g,(x,w)=>NUMW[w]);
 const AM="\\$?\\d+(?:\\.\\d+)?\\s*(?:k|thousand|million|m)?",dl$=a=>a.trim().startsWith("$")?a.trim():"$"+a.trim();
 t=t.replace(new RegExp("\\bbetween\\s+("+AM+")\\s+(?:and|to)\\s+("+AM+")","g"),(m,a,b)=>"between "+dl$(a)+" thru "+dl$(b)).replace(new RegExp("\\b(?:over|above|more than)\\s+("+AM+")\\s+(?:and|but)\\s+(?:under|below|less than)\\s+("+AM+")","g"),(m,a,b)=>"between "+dl$(a)+" thru "+dl$(b));
 t=t.replace(/\b(?:people|residents|persons|adults|citizens|those|everyone|anyone)\s+(?:over|older than|aged)\s+6[05](?:\s+(?:and|or)\s+(?:over|older|up))?\b/g,"seniors").replace(/\b6[05]\s+(?:and|or)\s+(?:over|older)\b/g,"seniors");
 const GW="(?:seniors?|elderly|retirees?|veterans?|children|kids|students?|disabled|farmers?|women|immigrants?|teachers?|renters?|homeowners?|nurses?|minorities|small businesses)";
 for(let i=0;i<4;i++)t=t.replace(new RegExp("\\b("+GW+")\\s*(?:,\\s*and\\s+|,\\s*|\\s+and\\s+|\\s+or\\s+)(?="+GW+"\\b)","g"),"$1 plus ");
 {const ES="(?:solar|wind|nuclear|natural gas|gas|coal|hydro\\w*|renewables?|geothermal)";for(let i=0;i<4;i++)t=t.replace(new RegExp("\\b("+ES+")(?:\\s+(?:power|energy|plants?|farms?|projects?))?\\s*(?:,\\s*and\\s+|,\\s*|\\s+and\\s+|\\s+or\\s+)(?="+ES+"\\b)","g"),"$1 plus ");
  // a target year in an energy rule ("by 2040") is not an effective date
  t=t.split(/([;\n]|\.(?!\d))/).map(z=>/\b(coal|renewables?|clean|carbon|emissions?)\b/.test(z)&&/\b(require\w*|phase|close|retire|shut|cut|reduce|standard|mandate|limit)\b/.test(z)?z.replace(/\bby\s+(20\d\d)\b/g,"target $1"):z).join("")}
 let prevStart=0,curStart=0,cld={};const x={tx:{...s.tx},mw:s.mw,reg:s.reg,sp:{...s.sp},cmw:s.cmw||0,dbr:0,pc:0,ex:{},rc:0},cur0=()=>Object.assign(Object.create(s),{tx:x.tx,mw:x.mw,reg:x.reg,sp:x.sp});
 const go=(txt,isFund)=>{
  txt.split(/[;\n]|\.(?!\d)/).map(q=>q.trim()).filter(Boolean).forEach(cl=>{prevStart=curStart;curStart=all.length;cld={};
   const rm=cl.match(/,?\s*\b(?:from|using|out of|drawn from)\s+(?:the\s+)?(?:state\s+)?(?:reserve|rainy.day fund|surplus)\b/);if(rm){res=hasFund=true;cl=cl.replace(rm[0],"")}
   const f=parseFunding(cl);cl=f.main;
   if(f.fund){hasFund=true;if(/\b(reserve|rainy|surplus)\b/.test(f.fund))res=true;else go(f.fund,true)}
   const segs=cl.split(/\s+and\s+|\s*,\s*|\s+then\s+/).filter(Boolean),m=[];let buf="";
   segs.forEach(g=>{buf=buf?buf+" "+g:g;if(/\d/.test(g)||/\b(repeal|abolish|eliminate|scrap|rescind|freeze|cancel)\b/.test(g)||/\b(immediately|next year)\b/.test(g)){m.push(buf);buf=""}});if(buf)m.push(buf);
   let dir=0;const mark=all.length;
   m.forEach(sg0=>{const e=takeExp(sg0),d=takeDate(e.c);if(d.err){bad.push({c:sg0,why:d.err});return}
    // A sentence or phrase that only limits what came before ("This program expires in 5 years.", "The law takes effect in 2 years.", "..., expiring in 4 years") or what follows ("Beginning in 2 years, spend ...") carries no provision of its own.
    if((e.len!=null||e.until!=null||d.dl!=null)&&(!d.c.replace(/[^a-z$\d]/g,"")||ORPH(d.c))){const whole=/\b(?:act|bill|law|legislation)\b/.test(d.c),here=all.slice(mark),pool=whole?all:here.length?here:all.slice(prevStart,curStart),lone=cl===sg0||m.length==1;
     if(!here.length&&m.length>1&&!whole){if(e.len!=null)cld.len=e.len;if(e.until!=null)cld.until=e.until;if(d.dl!=null)cld.dl=d.dl;return}
     if(e.len!=null||e.until!=null){if(!pool.length){bad.push({c:sg0,why:"there is no earlier provision for this time limit to apply to; put it in the same sentence (“for 5 years”)"});return}
      if((e.len!=null&&(e.len<1||e.len>LIM.maxQ*2))||(e.until!=null&&(e.until<1||e.until>LIM.maxQ*2))){bad.push({c:sg0,why:"duration must be between 1 quarter and 20 years"});return}
      for(const p of pool){if(e.len!=null&&p.len==null)p.len=e.len;if(e.until!=null&&p.until==null)p.until=e.until}}
     if(d.dl!=null){if(whole||lone||!pool.length)gdl=d.dl;else pool.forEach(p=>{if(p.dl==null)p.dl=d.dl})}return}
    if(!d.c.replace(/[^a-z$\d]/g,"")){if(d.dl!=null){if(cl===sg0||m.length==1)gdl=d.dl;else all.slice(mark).forEach(p=>{if(p.dl==null)p.dl=d.dl})}return}
    const geo=geoPlace(d.c);if(geo){bad.push({c:sg0,why:`“${geo}” is a place inside the state: provisions here cannot be targeted at one city or county and would silently become statewide, so name no place`});return}
    const r=seg1(d.c,dir,cur0());if(DN.test(d.c))dir=-1;else if(UP.test(d.c))dir=1;
    r.W.forEach(w=>warn.includes(w)||warn.push(w));if(r.bad){bad.push(r.bad);return}
    r.P.forEach(p=>{if(p.t!="repeal"||d.dl!=null)p.dl=d.dl;if(e.len!=null&&p.len==null)p.len=e.len;if(e.until!=null)p.until=e.until;if(p.dl==null&&cld.dl!=null)p.dl=cld.dl;if(p.len==null&&cld.len!=null)p.len=cld.len;if(p.until==null&&cld.until!=null)p.until=cld.until;if(isFund)p.f=1;
     if(p.dl==null&&gdl!=null)p.dl=gdl;const why=vld(p,x,s,all.length);if(why){bad.push({c:d.c,why});return}
     const T=PROV[p.t];p.sup=T.sup;if(T.note)p.note=T.note;all.push(p)})});
   // "It takes effect in 2 years and expires in 4 years." has no provision of its own: both limits go to the sentence before.
   if(all.length===mark&&(cld.len!=null||cld.until!=null||cld.dl!=null)){const pool=all.slice(prevStart,curStart);
    if(cld.len!=null||cld.until!=null){if(!pool.length)bad.push({c:cl,why:"there is no earlier provision for this time limit to apply to; put it in the same sentence (“for 5 years”)"});else pool.forEach(p=>{if(cld.len!=null&&p.len==null)p.len=cld.len;if(cld.until!=null&&p.until==null)p.until=cld.until})}
    if(cld.dl!=null){if(pool.length)pool.forEach(p=>{if(p.dl==null)p.dl=cld.dl});else gdl=cld.dl}}})
 };
 go(t,false);
 all.forEach(p=>{if(p.dl==null)p.dl=gdl==null?0:gdl});
 const P=all,net=P.length?stat(s,P):0,costly=net>.02*rev(s),fund={reserve:res,provisions:P.some(p=>p.f)?1:0,net:+net.toFixed(1)};
 if(costly&&!P.some(p=>p.f)&&!res)warn.push(`No funding source named: net cost is about $${Math.round(net)} per person a year, drawn from the reserve (risking balanced-budget cuts). Add “funded by …”.`);
 else if(costly&&hasFund&&!res)warn.push(`Funding shortfall: the named funding leaves about $${Math.round(net)} per person a year uncovered.`);
 const sup={full:P.filter(p=>p.sup=="full").length,partial:P.filter(p=>p.sup=="partial").length,unsupported:bad.length};
 return{P,bad,warn,dl:Math.max(0,...P.map(p=>p.dl)),fund,sup,title}}
