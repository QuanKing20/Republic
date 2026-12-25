"use strict";
// Bill parser v3: plain English -> validated provisions. Nothing is silently ignored:
// anything not understood goes to `bad` with a reason; modeling gaps go to `warn`/p.note.
// Mechanism-specific parsers live in policy.js (PARSERS); this file handles text, numbers, dates and validation.
const LIM={tax:STATE_TAX_POLICY_RANGE,taxStep:10,mw:MW_POLICY_RANGE,mwStep:15,regStep:5,spMult:3,maxProv:12,progPC:1200,maxQ:40,maxLen:2000},LIMF={inc:[5,45],sal:[0,10],corp:[5,40],prop:[0,5]},LIMT=(s,k)=>s.$fed?LIMF[k]:LIM.tax[k];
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
function pctOf(c){const m=c.match(/(\d+(?:\.\d+)?)\s*(percent|percentage points?|points?|pts?)\b/);return m?{v:+m[1],rel:m[2]=="percent"}:null}
function seg1(c,dir,cur){ // one segment -> {P:[],W:[],bad?}
 const S=c,fail=why=>({P:[],bad:{c:S,why},W:[]});
 if(/(^|\s)-\s*\$?\d|\bnegative\b|\bminus\b/.test(c))return fail("negative numbers are not allowed; use “cut” or “reduce” instead");
 if(NEG.test(c)&&!(/\brents?\b/.test(c)&&/\b(increases?|hikes?|growth)\b/.test(c)&&/\b(ban|bans|prohibit\w*|forbid\w*|outlaw\w*|stop|prevent\w*)\b/.test(c)&&!/\b(not|never|no longer|without|except|unless)\b/.test(c)))return fail("negated or prohibitive instructions are not modeled; say what the law should do (e.g., cut, cap, repeal)");
 const hv=DN.test(c)||UP.test(c);let verb=DN.test(c)?-1:UP.test(c)?1:0;if(!verb)verb=dir;const dn=verb<0,zr=ZERO.test(c),to=/\bto\s+\$?\d/.test(c);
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
  const ks=Object.keys(TAXN).filter(k=>TAXN[k].test(c));if(!ks.length)return fail("unsupported tax type (supported: income, sales, corporate, property)");
  if(money(c)!=null&&!pctOf(c)&&!/\bby\s+\d|\bto\s+\d/.test(c))return fail("tax rates are percentages, not dollar amounts");
  const pc=pctOf(c),nm=c.match(/(\d+(?:\.\d+)?)/);if(!nm&&!zr)return fail("no amount given");const v=pc?pc.v:nm?+nm[1]:0,P=[];
  for(const k of ks){const cu=cur.tx[k];let d;
   if(zr)d=-cu;else if(to)d=v-cu;else if(pc&&pc.rel)d=cu*v/100*(dn?-1:1);else d=dn?-v:v;
   d=+d.toFixed(2);if(!d)return fail(`${TX[k]} tax would not change`);P.push({t:"tax",k,d,...(zr||to?{lvl:+(cu+d).toFixed(2)}:{})})}
  return{P,W}}
 if(has(/minimum wage/)){
  if(/\b(index(ed)?|cost of living|automatic|tipped|youth|teen|training)\b/.test(c))return fail("wage indexing and special wage classes are not modeled yet");
  const pc=pctOf(c),a=money(c),nm=c.match(/(\d+(?:\.\d+)?)/);let d;
  if(zr)d=7.25-cur.mw;else if(!nm)return fail("no amount given");else if(pc&&pc.rel&&!to)d=cur.mw*pc.v/100*(dn?-1:1);else{const v=a!=null?a:+nm[1];d=to?v-cur.mw:dn?-v:v}
  d=+d.toFixed(2);return d?{P:[{t:"mw",d,...(zr||to?{lvl:+(cur.mw+d).toFixed(2)}:{})}],W}:fail("minimum wage would not change")}
 if(has(/regulat|permit|licens|zoning|red tape/)){
  if(/\$/.test(c))return fail("regulation changes are measured in points, not dollars");
  const up=/\b(tighten|strengthen|stricter|strict|increase|raise|add|more|expand)\b/.test(c);if(!dn&&!up)return fail("say whether to tighten or loosen the regulation");
  const nm=c.match(/(\d+(?:\.\d+)?)/),mag=nm?+nm[1]:(2*(/strict|sweeping|major/.test(c)?1.5:1));
  return{P:[{t:"reg",d:+((zr?cur.reg:mag)*(dn?-1:1)).toFixed(2)}],W}}
 const k=Object.keys(CK).find(z=>CK[z].test(c));
 if(k){if(el.g||el.cap){const r=progFrom(c,ctx,k);return r.why?fail(r.why):{P:r.P,W}}
  const pc=pctOf(c),a=money(c),pp0=/\bper (person|capita|resident)\b/.test(c);let d;
  if(zr)d=-cur.sp[k];else if(a!=null)d=(pp0?a:a/1e6/cur.pop)*(dn?-1:1);else if(pc&&pc.rel)d=cur.sp[k]*pc.v/100*(dn?-1:1);else return fail("no dollar amount or percentage given");
  d=+d.toFixed(2);if(!d)return fail("amount is too small to matter");
  return{P:[{t:"sp",k,d,means:el.means?1:0}],W}}
 return fail("this policy area is not modeled yet")}
function parseFunding(t){const m=t.match(/,?\s*\b(?:funded|paid for|financed|offset|covered)\s+(?:by|through|with|from)\s+(.+)$/);return m?{main:t.slice(0,m.index),fund:m[1]}:{main:t,fund:null}}
function vld(p,x,s,n){ // validate one provision against the running bill state x; commits on success
 if(n>=LIM.maxProv)return`a bill may contain at most ${LIM.maxProv} provisions`;
 if(p.until!=null&&p.until<=(p.dl||0))return"the expiration date is not after the effective date";
 if(p.len!=null&&(p.len<1||p.len>LIM.maxQ*2))return"duration must be between 1 quarter and 20 years";
 if(p.t=="tax"){const[lo,hi]=LIMT(s,p.k),nv=x.tx[p.k]+p.d;if(Math.abs(nv-s.tx[p.k])>LIM.taxStep+1e-9)return`a single bill may not change a tax by more than ${LIM.taxStep} points`;if(nv<lo-1e-9||nv>hi+1e-9)return`${TX[p.k]} tax would be ${f1(nv)}%, outside the allowed ${lo}–${hi}% range`;x.tx[p.k]=nv;return null}
 if(p.t=="mw"){const nv=x.mw+p.d;if(Math.abs(nv-s.mw)>LIM.mwStep+1e-9)return`a single bill may not change the minimum wage by more than $${LIM.mwStep}`;if(nv<LIM.mw[0]-1e-9||nv>LIM.mw[1]+1e-9)return`minimum wage would be $${f2(nv)}, outside the allowed $${LIM.mw[0]}–$${LIM.mw[1]} range`;x.mw=nv;return null}
 if(p.t=="reg"){const nv=x.reg+p.d;if(Math.abs(nv-s.reg)>LIM.regStep+1e-9)return`regulation can change by at most ${LIM.regStep} points per bill`;if(nv<-1e-9||nv>10+1e-9)return"regulation would leave the 0–10 scale";x.reg=nv;return null}
 if(p.t=="sp"){const nv=x.sp[p.k]+p.d;if(nv<-1e-9)return`cannot cut ${CATS[p.k]} by more than its current funding ($${Math.round(x.sp[p.k])} per person)`;if(nv>LIM.spMult*s.b[p.k])return`${CATS[p.k]} spending may not exceed ${LIM.spMult}× its original level ($${Math.round(LIM.spMult*s.b[p.k])} per person)`;x.sp[p.k]=nv;return null}
 const why=PROV[p.t].val(p,x,s);if(why)return why;
 if(["program","grant","housing","credit"].includes(p.t)){const c=PROV[p.t].stat(s,p);if(x.pc+c>LIM.progPC)return`the bill's new programs would cost $${Math.round(x.pc+c)} per person a year, above the realistic limit of $${LIM.progPC}`;x.pc+=c}
 return null}
// geographic targeting is not modeled anywhere: a provision for one city or county must be refused, never silently widened to the state
const GEOC=/\b(county|counties|city of|township|borough|parish|neighbou?rhoods?|metropolitan|birmingham|montgomery|mobile|huntsville|anchorage|phoenix|tucson|little rock|los angeles|san francisco|san diego|oakland|sacramento|denver|hartford|wilmington|miami|tampa|orlando|jacksonville|atlanta|honolulu|boise|chicago|indianapolis|des moines|wichita|louisville|new orleans|baltimore|boston|detroit|minneapolis|st\.? louis|kansas city|jackson|billings|omaha|las vegas|reno|newark|albuquerque|new york city|buffalo|brooklyn|charlotte|raleigh|fargo|columbus|cleveland|cincinnati|oklahoma city|tulsa|portland|philadelphia|pittsburgh|providence|charleston|sioux falls|nashville|memphis|houston|dallas|austin|san antonio|salt lake city|burlington|richmond|norfolk|seattle|spokane|milwaukee|madison|cheyenne)\b/;
const geoPlace=c=>{const m=c.match(GEOC);return m?m[0]:null};
function parse(t,s,fed){if(fed)s=natView(s);const bad=[],warn=[],all=[];let gdl=null,res=false,hasFund=false,title=null;
 t=String(t||"");if(t.length>LIM.maxLen){return{P:[],bad:[{c:t.slice(0,60)+"…",why:`bill text is longer than ${LIM.maxLen} characters`}],warn,dl:0,fund:{},sup:{full:0,partial:0,unsupported:1},title}}
 const tm=t.match(/^\s*(?:title|name)\s*:\s*([^\n;]+)/i);if(tm){title=tm[1].trim().slice(0,60);t=t.slice(tm[0].length)}
 t=t.toLowerCase().replace(/(^|[^\w.])\.(?=\d)/g,"$10.").replace(/\b(violence|crime|gang) prevention\b/g,"$1 reduction").replace(/(\d),(?=\d{3}\b)/g,"$1").replace(/(\d)\s*%/g,"$1 percent").replace(/\bhalf\s+(?:a|of\s+a)\s+(?:percentage\s+)?(point|percent)\b/g,"0.5 $1").replace(/\b(?:a\s+)?quarter\s+(?:of\s+a\s+)?(?:percentage\s+)?(point|percent)\b/g,"0.25 $1").replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty-five|twenty|thirty|forty|fifty|sixty|seventy-five|seventy|eighty|ninety|hundred)\b(?=\s*(?:years?|months?|quarters?|points?|percent|million|billion|thousand|dollars?))/g,(x,w)=>NUMW[w]);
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
