// ===== Office: decision-first desk views (CH54, preview) =====
// Three optional compositions for the Office tab, off by default (Settings > Display > Office screen (preview),
// ST.ofx: 0 original, 1 A, 2 B, 3 C; ?ofx=N selects one for a single session). They only READ the model (officeWork,
// calendar, the bills, stories, orders and relationships the shipped desk already uses) and call the same handlers
// (inboxAct, hire, rally, discharge, tab changes, executive nominations). No people are created, rnd() is never
// called and G is never written while drawing; the one piece of view state is the selected item (DKS).
//   A  "Triage"       - a list of what waits on you beside a reading pane that holds the chosen decision.
//   B  "Day sheet"    - the quarter as lanes (waiting / in motion / standing) with the schedule slots at the head.
//   C  "Authority"    - what your office can do now, what is moving and what came of it, as three working columns.
// Citizens (no office yet) keep the shipped citizen desk; the preview covers sitting and former officeholders.
const DKN=["Original","Triage","Day sheet","Authority board"];
let DKU=0,DKS=null;
const dk89On=()=>typeof location!=="undefined"&&new URLSearchParams(location.search).get("ch89")==="1";
const dk89Icon=t=>ic(({"Interest group":"handshake","Constituent":"people","Integrity":"shield","Request":"mail","Hearing":"gavel","Objections":"laws","Floor vote":"ballot","Your vote":"ballot","Developing story":"news","Setback":"trend","Comeback":"trend","Executive":"office","Campaign":"flag","Breaking":"bolt","Only you":"office","Signature":"quill"})[t]||"draft",18);
function dkUrl(){if(DKU)return;DKU=1;try{if(typeof location!=="undefined"&&location.search){const v=new URLSearchParams(location.search).get("ofx");if(v!=null&&/^[0123]$/.test(v))ST.ofx=+v}}catch(e){}}
const dkOn=()=>{if(typeof ST==="undefined")return 0;dkUrl();return ST.ofx>0&&ST.ofx<=3?ST.ofx|0:0};
const dkCit=()=>G.off<0&&G.me.cit&&!G.me.held;
function dkPick(orig){const v=dkOn();return v&&G&&G.me&&!dkCit()?()=>dkRoot(v):orig}
function dkSel(k){DKS=k;render()}

// ---------- shared pieces ----------
function dkIdentity(){
 const me=G.me,fed=G.off===2,party=me.aff==="I"?"Independent":me.p==="D"?"Democrat":"Republican";
 return`<header class="dk-id"><button class="lnk dk-face" onclick="openPro(0)" aria-label="Open your own dossier">${portrait(me,64,"priority")}</button><div class="dk-id-t"><small>${esc(officeRoom())} · ${esc(dt())}</small><h2>${esc(me.nm)} <span>${PB(me.p)} ${esc(party)}</span></h2><p>${esc(fed?"President of the United States":OFF())}${!fed?" · "+esc(sn(G.home)):""}. ${esc(officeSituation())}</p></div></header>`}
function dkPips(){const m=slotMax();return`<span class="dk-pips" role="img" aria-label="${G.cap} of ${m} schedule slots left">${Array.from({length:m},(_,i)=>`<i class="${i<G.cap?"on":""}"></i>`).join("")}</span>`}
// Project the next budgetTick, assuming no intervening office spending.
function dkPayroll(staff){
 const income=OFFB[G.off]||0;
 return income?Math.min(income*2,(G.bud||0)+income)-staff*SAL:0;
}
function dkHireForecast(){
 if(G.stf>=STAFFMAX)return "Your office is fully staffed.";
 const balance=dkPayroll((G.stf||0)+1);
 return balance<0?"Payroll short by "+omny(-balance)+" next quarter. A staffer would leave.":
  ((G.stf||0)<inhStf()?"Restores core staff. Schedule capacity unchanged. ":"Adds a schedule slot. ")+"Expected after payroll next quarter · "+omny(balance)+".";
}
function dkMeters(){
 const inc=OFFB[G.off]||0;
 return`<div class="dk-meters"><div><small>Schedule slots</small>${dkPips()}<b>${G.cap} of ${slotMax()}</b></div><div><small>${budLabel()}</small><b>${esc(omny(G.bud||0))}</b><span>${inc?"+"+esc(omny(inc))+" a quarter":"no payroll"}</span></div><div><small>${execOff()?"Senior aides":"Staff"}</small><b>${G.stf||0} of ${STAFFMAX}</b><span>${G.stf?"briefing and casework covered":"you answer it all yourself"}</span></div><div><small>Campaign funds</small><b>${esc(hqMoney(G.cash))}</b><span>${G.cash>=8?"enough for a rally":"under "+mny(8)}</span></div></div>`}
// One normalized list of everything that waits on a decision: the same sources and the same order as the shipped desk.
function dkQueue(W){
 const q=[],cab=(G.off===1||G.off===2)?W.inbox.filter(i=>i.sub==="cab"):[];
 const exec=(G.off===1||G.off===2)?officeExecDeskH():"";
 if(exec)q.push({k:"x",tag:"Only you",t:"A nomination or order is yours to make",due:"",hi:1,h:exec,rawExec:1});
 if(W.brk)q.push({k:"s"+W.brk.id,tag:"Breaking",t:W.brk.t,due:"",hi:1,h:officeStoryRow(W.brk)});
 for(const it of W.inbox)if(!cab.includes(it)){const left=it.due-G.n.q;q.push({k:"i"+it.id,rank:deskRank(it),tag:KIND[it.k]||"Note",t:it.t,due:left<=1?"before advancing":left+" quarters",h:itemH(it),face:it.mid?who(it.mid):null})}
 for(const s of W.dec)if(s!==W.brk)q.push({k:"s"+s.id,tag:(SXC[s.k]||SXC.gen)[2],t:s.t||(SXC[s.k]||SXC.gen)[2],due:"",h:officeStoryRow(s)});
 for(const b of W.sig)q.push({k:"b"+b.id,tag:"Signature",t:b.t,due:"",h:officeSignatureRow(b)});
 // most important first (deskRank in office.js); the sort is stable, so equal ranks keep their order
 const rk=x=>x.rawExec?90:x.k[0]=="s"&&W.brk&&x.k=="s"+W.brk.id?85:x.k[0]=="b"?80:x.k[0]=="i"?x.rank:x.k[0]=="s"?45:20;
 return q.map((x,i)=>({x,i,r:rk(x)})).sort((a,b)=>b.r-a.r||a.i-b.i).map(o=>o.x)}
function dkMine(){return G.bills.filter(b=>b.sp&&b.sp.id==0&&!b.req)}
function dkBillRows(n){return dkMine().slice(0,n||4).map(b=>`<div class="dk-row"><span><small class="dk-tag">${esc(STG[b.st]||b.st)}</small><b>${esc(b.t)}</b><em>${esc(statusOf(b))}</em></span><button class="s" onclick="tab='Legislature';CHV='${b.ch}';G.foc=${b.id};render()">Open</button></div>`).join("")}
function dkOthers(W,n){return W.other.slice(0,n||3).map(s=>{const st=sxStatus(s),cat=(SXC[s.k]||SXC.gen)[2];return`<div class="dk-row"><span><small class="dk-tag">${esc(cat)}</small><b>${esc(s.t||cat)}</b><em>${esc((s.log[s.log.length-1]||{}).t||"")}</em></span><button class="s" onclick="SXV=${s.id};tab='Stories';render()">${esc(st.lbl)}</button></div>`}).join("")}
// What the office can actually do now, each one a real handler with its own price.
function dkPowers(){
 const out=[],cap=G.cap,ch=pch(),add=(symbol,t,d,act,price,off,why)=>out.push({symbol,t,d,act,price,off:!!off,why:why||""});
 const mine=dkMine().filter(b=>["committee","calendar"].includes(b.st)&&b.ch===ch).sort((a,b)=>(b.st==="calendar")-(a.st==="calendar")||a.id-b.id)[0];
 if(G.off>=0){add("quill","Draft a bill","Write the text, check its cost, then file it.","tab='Draft';render()","free");
  if(mine)add("mic","Rally public support",`For “${esc(mine.t)}”; raises attention, buys no votes.`,`rally(${mine.id})`,mny(8)+" + 1 slot",cap<1||G.cash<8,cap<1?"Your schedule is full this quarter.":G.cash<8?"You need "+mny(8)+" in campaign funds.":"");
  if(mine&&ch==="USH"&&mine.st==="calendar"&&!(G.act||{})["d"+mine.id])add("draft","Discharge petition","Pull the bill past the leadership.",`discharge(${mine.id})`,"1 slot",cap<1,"")}
 if(OFFB[G.off]!=null&&G.off>=0)add("people","Hire a staffer",dkHireForecast(),"hire()",omny(SAL)+"/qtr",G.stf>=STAFFMAX||!OFFB[G.off],G.stf>=STAFFMAX?"Your office is fully staffed.":"");
 if(G.off===1||G.off===2)add("office","Run the government","Agencies, orders and the courts.","tab='Executive';render()","free");
 add("chamber","Open the Chamber","Committees, the calendar and the floor.","tab='Legislature';render()","free");
 add("ballot","Elections","Your seat, the cycle and the campaign.","tab='Elections';render()","free");
 return out}
const dkPowerBtn=p=>`<button data-desk-symbol="${p.symbol}" class="${p.act.startsWith("tab=")?"s":""}" onclick="${p.act}" ${p.off?`disabled title="${esc(p.why)}"`:""}><span class="dk-print" aria-hidden="true">${ic(p.symbol,19)}</span><b>${esc(p.t)}</b><small>${p.d}</small><i>${esc(p.price)}</i></button>`;
function dkCalendar(n){try{return calendar().slice(0,n||3)}catch(e){return[]}}
function dkAhead(){const c=dkCalendar(4);return c.length?`<ul class="dk-ahead">${c.map(e=>`<li><small>${esc(e.lab)}</small><b>${esc(e.t)}</b></li>`).join("")}</ul>`:`<p class="m">Nothing is scheduled.</p>`}
// Keep the decision queue first. This forecast uses the same action as the original Office.
function dkFunding(){
 const e=electionPrep();
 if(!e||e.bar)return "";
 const cash=Math.max(0,e.have),money=n=>esc(mny(n,e.key,G.home));
 const short=e.slots>e.available;
 return `<section class="dk-funding" aria-label="Campaign funding">
 <small>${esc(e.name)} · ${e.yr}</small>
 <strong>${money(cash)} of ${money(e.well)}</strong>
 <progress aria-label="Campaign funding target" max="${e.well}" value="${cash}"></progress>
 <span>About ${e.slots} fundraising slot${e.slots===1?"":"s"} to reach the target. ${e.available} slot${e.available===1?" remains":"s remain"} at current staffing.</span>
 ${short?'<em>Expect to run below target.</em>':""}
 <button type="button" onclick="fund()" ${G.cap<1?"disabled":""}>${G.cap<1?"Schedule full":"Raise money · 1 slot"}</button>
 </section>`
}
function dkFooter(){return""}
function dkFrame(v,body){return`<div class="dkv dkv-${"abc"[v-1]}" data-dk="${v}"${v===1&&dk89On()?' data-ch89="1"':''}><div class="dk-switch" role="group" aria-label="Office layout">${[1,2,3].map(i=>`<button type="button" class="${i===v?"on":""}" aria-pressed="${i===v}" onclick="stSet('ofx',${i})">${esc(DKN[i])}</button>`).join("")}<button type="button" aria-pressed="false" onclick="stSet('ofx',0)" data-t="Return to the original Office layout">Original</button></div>${body}</div>`}
// The desk file: every block of the shipped Office screen that a variant's own layout does not already draw.
// CH56 parity: district, platform, staff, press, recent events, the full list of your bills, agenda, guide, return path.
function dkFull(v,W){
 const mine=G.bills.filter(b=>b.sp.id==0&&!b.req),w=word(),ap=(G.apH||[]).slice(-16),L=[],R=[];
 if(G.off<0)L.push(officeReturnH());
 if(G.off>=0&&!(G.off===1||G.off===2))L.push(officeBillsH(mine,!(W.total===0&&pch())));
 if(!G.intro){L.push(agendaH());L.push(guideH())}
 R.push(distH());
 if(v===1){R.push(officePeopleH());R.push(officeStandingH(ap,w));if(G.off>=0)R.push(officeCaseH())}
 R.push(officePlatformH());if(G.off>=0)R.push(officeStaffH());R.push(officePressH());R.push(officeRecentH());
 return`<section class="dk-file" aria-label="Desk file"><h3 class="dk-fh">Desk file <small>everything else the standard Office screen holds</small></h3><div class="dk-file-g"><div>${L.join("")}</div><div>${R.join("")}</div></div></section>`}
function dkRoot(v){
 const W=officeWork(),body=[dkA,dkB,dkC][v-1](W);
 return dkFrame(v,(G.intro?firstDay():"")+body+dkFull(v,W))}

// ================= A · Triage =================
function dkA(W){
 const Q=dkQueue(W);if(!Q.some(x=>x.k===DKS))DKS=Q[0]?Q[0].k:null;
 const cur=Q.find(x=>x.k===DKS);
 const list=Q.length?Q.map(x=>`<li><button class="dk-q${x.k===DKS?" on":""}${x.hi?" hi":""}" aria-pressed="${x.k===DKS}" onclick="dkSel('${x.k}')">${x.face?portrait(x.face,36):`<span class="dk-qi" aria-hidden="true">${dk89On()?dk89Icon(x.tag):""}</span>`}<span><small>${esc(x.tag)}</small><b>${esc(x.t)}</b>${x.due?`<em>${esc(x.due)}</em>`:""}</span></button></li>`).join(""):"";
 const read=cur?`<div class="dk-read" aria-live="polite"><small class="dk-kick">${esc(cur.tag)}${Q.length>1?` · ${Q.indexOf(cur)+1} of ${Q.length}`:""}</small>${cur.h}</div>`
  :`<div class="dk-read dk-clear"><small class="dk-kick">Desk clear</small><h3>Set your agenda</h3><p class="m">${G.off<0?"You hold no office; use the time to build a base.":G.stf>=1?"Your staff is handling routine work.":"Choose your next move for the quarter."}</p><div class="dk-powers">${dkPowers().map(dkPowerBtn).join("")}</div>${W.other.length?`<h4>Files to read</h4>${dkOthers(W,3)}`:""}</div>`;
 return`${dkIdentity()}${dkMeters()}
 <div class="dk-triage"><nav class="dk-list" aria-label="Waiting on you"><h3>Waiting on you <b>${Q.length}</b></h3>${list?`<ul>${list}</ul>`:`<p class="m">Nothing needs a decision this quarter. Routine business runs itself.</p>`}<h3>Next on the calendar</h3>${dkAhead()}${dkFunding()}</nav>
  <div class="dk-main">${read}${Q.length?`<details class="dk-more"><summary>Your work in motion</summary>${dkBillRows(3)||`<p class="m">No bill of yours is moving.</p>`}${dkOthers(W,2)}${G.off===1||G.off===2?officeExecH():""}</details>`:""}
  <div class="dk-brief"><small>Briefing · ${esc(dt())} · ${esc(briefSource())}</small>${briefing().map(p=>`<p>${esc(p)}</p>`).join("")}</div></div></div>`}

// ================= B · Day sheet =================
function dkB(W){
 const Q=dkQueue(W),slots=slotMax();
 const lane=(name,sub,body,cls)=>`<section class="dk-lane ${cls||""}"><header><h3>${name}</h3><small>${sub}</small></header><div class="dk-lane-b">${body}</div></section>`;
 const wait=Q.length?Q.map(x=>`<div class="dk-slot${x.hi?" hi":""}">${x.h}</div>`).join(""):`<p class="dk-empty">Nothing needs a decision this quarter. Routine business runs itself.</p><div class="dk-powers">${dkPowers().slice(0,4).map(dkPowerBtn).join("")}</div>`;
 const motion=(dkBillRows(4)||`<p class="m">No bill of yours is in motion.</p>`)+dkOthers(W,3)+(G.off===1||G.off===2?officeExecH():(pch()&&!Q.length?"":""));
 const standing=`${officePeopleH()}${officeStandingH((G.apH||[]).slice(-16),word())}${G.off>=0?officeCaseH():""}`;
 return`${dkIdentity()}
 <section class="dk-sheet" aria-label="This quarter"><div class="dk-sheet-h"><div><small>${esc(qlab(G.n.q))}</small><h2>Your quarter</h2></div><div class="dk-bigpips" role="img" aria-label="${G.cap} of ${slots} slots left">${Array.from({length:slots},(_,i)=>`<i class="${i<G.cap?"on":""}"><b>${i+1}</b><span>${i<G.cap?"free":"spent"}</span></i>`).join("")}</div>${dkMeters().replace('class="dk-meters"','class="dk-meters dk-inline"')}</div>
 <p class="m dk-sheet-n">Each decision, rally or campaign day takes a slot; staff add slots. Advancing a quarter refills them.</p></section>
 ${lane("Waiting on you",Q.length?`${Q.length} item${Q.length===1?"":"s"}`:"clear",wait,"wait")}
 ${lane("In motion","your bills and open situations",motion,"motion")}
 ${lane("Standing","who you can count on",standing,"stand")}
 <section class="dk-lane ahead"><header><h3>Ahead</h3><small>calendar</small></header><div class="dk-lane-b">${dkAhead()}${dkFunding()}</div></section>`}

// ================= C · Authority board =================
function dkResults(){
 const rows=[],seen=new Set();
 const add=(q,t,hi)=>{const k=String(t);if(!k||seen.has(k))return;seen.add(k);rows.push({q,t,hi})};
 (G.ms||[]).slice(-3).reverse().forEach(m=>add(m.q,m.t,1));
 (G.inbox||[]).filter(i=>i.st!="open"&&i.res).sort((a,b)=>(b.end||0)-(a.end||0)).slice(0,4).forEach(i=>add(qlab(i.end!=null?i.end:i.q),`${i.t}: ${i.res}`,0));
 (G.dig||[]).slice(0,6).forEach(x=>{if(/did not answer/i.test(String(x.t)))return;if(/(you|your)/i.test(String(x.t))||String(x.t).includes(G.me.nm))add(x.q,x.t,0)});
 return rows.slice(0,6)}
function dkC(W){
 const Q=dkQueue(W),res=dkResults(),pw=dkPowers();
 return`${dkIdentity()}
 <section class="dk-powerbar" aria-label="What your office can do now"><header><h3>Within your authority now</h3>${dkMeters().replace('class="dk-meters"','class="dk-meters dk-inline"')}</header><div class="dk-powers">${pw.map(dkPowerBtn).join("")}</div></section>
 <div class="dk-board">
  <section class="dk-col"><header><h3>Decide</h3><b>${Q.length}</b></header>${Q.length?Q.map(x=>`<div class="dk-card${x.hi?" hi":""}">${x.h}</div>`).join(""):`<p class="dk-empty">Nothing needs a decision.</p>`}</section>
  <section class="dk-col"><header><h3>Moving</h3><b>${dkMine().length+W.other.length}</b></header>${dkBillRows(5)||`<p class="m">No bill of yours is moving. Drafting is where a record starts.</p>`}${dkOthers(W,3)}${G.off===1||G.off===2?officeExecH():""}<h4>Next on the calendar</h4>${dkAhead()}${dkFunding()}</section>
  <section class="dk-col"><header><h3>Result</h3><b>${res.length}</b></header>${res.length?res.map(x=>`<div class="dk-res${x.hi?" hi":""}"><small>${esc(x.q)}</small><span>${x.hi?"★ ":""}${esc(x.t)}</span></div>`).join(""):`<p class="m">No outcomes on the record yet. They appear here as decisions close.</p>`}${officeStandingH((G.apH||[]).slice(-16),word())}${officePeopleH()}</section>
 </div>`}
