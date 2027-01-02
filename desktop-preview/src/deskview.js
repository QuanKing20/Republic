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
const DKN=["Original","A · Triage","B · Day sheet","C · Authority board"];
let DKU=0,DKS=null,DKQ=null;
const dk89On=()=>typeof location!=="undefined"&&new URLSearchParams(location.search).get("ch89")==="1";
const dk89Icon=t=>ic(({"Interest group":"handshake","Constituent":"people","Integrity":"shield","Request":"mail","Hearing":"gavel","Objections":"laws","Floor vote":"ballot","Your vote":"ballot","Developing story":"news","Setback":"trend","Comeback":"trend","Executive":"office","Campaign":"flag","Breaking":"bolt","Only you":"office","Signature":"quill"})[t]||"draft",18);
function dkUrl(){if(DKU)return;DKU=1;try{if(typeof location!=="undefined"&&location.search){const v=new URLSearchParams(location.search).get("ofx");if(v!=null&&/^[0123]$/.test(v))ST.ofx=+v}}catch(e){}}
const dkOn=()=>{if(typeof ST==="undefined")return 0;dkUrl();return ST.ofx>0&&ST.ofx<=3?ST.ofx|0:0};
// The first person in a story, so the list shows the same face as the Stories page.
const dkWho=s=>{const c=Object.values(s.cast||{}).find(c=>c.k==="p"&&who(c.id)&&who(c.id)!==G.me/* a story about a plant or a storm is not told with the player's own face */);return c?who(c.id):["out","gre","spe","vac","chr"].includes(s.k)?G.me:null};
const dkCit=()=>G.off<0&&G.me.cit&&!G.me.held;
function dkPick(orig){const v=dkOn();return v&&G&&G.me&&!dkCit()?()=>dkRoot(v):orig}
// The list can be longer than the window: after a pick, the item's card must be on screen, or the click looks as if it did nothing.
// An explicit choice, including a link from Stories, belongs to this quarter.
const deskQuarter=()=> (G.pws||0)+":"+G.n.q;
function dkSel(k){DKQ=deskQuarter();DKS=k;if(typeof chxClear=="function")chxClear();render();if(typeof document==="undefined"||!document.querySelector)return;
 const c=document.querySelector(".dk-read");if(!c||!c.getBoundingClientRect)return;
 // Align the row itself when the reading pane sticks under the header.
 // A sticky card can look visible until its queue settles and the pane moves up.
 const row=c.closest?.(".dk-triage"),pane=c.closest?.(".dk-main");
 const anchor=row&&pane&&getComputedStyle(pane).position==="sticky"?row:c;
 const r=c.getBoundingClientRect(),hd=document.querySelector(".top"),ft=document.querySelector(".statusbar"),top=hd?hd.getBoundingClientRect().bottom:0,bot=ft?ft.getBoundingClientRect().top:innerHeight;
 if(anchor.getBoundingClientRect().top<top||(r.bottom>bot&&r.top>top+80)){
  const m=c.closest&&c.closest(".main"),pad=m?parseFloat(getComputedStyle(m).scrollPaddingTop)||0:0;
  anchor.style.scrollMarginTop=Math.max(0,Math.round(top+12-pad))+"px";
  anchor.scrollIntoView({block:"start",behavior:"instant"});
 }
}

// ---------- shared pieces ----------
function dkIdentity(){
 const me=G.me,fed=G.off===2,party=me.aff==="I"?"Independent":me.p==="D"?"Democrat":"Republican";
 const art=typeof officeSceneH==="function"?officeSceneH(G.off,"",((G.home||"OH").charCodeAt(0)+G.off+3)):"";
 return`<header class="dk-id dk-hero${art?" has-art":""}">${art}<button class="lnk dk-face" onclick="openPro(0)" aria-label="Open your own dossier">${portrait(me,170,"priority")}</button><div class="dk-id-t"><small>${esc(officeRoom())} · ${esc(dt())}</small><h2>${esc(me.nm)} <span>${PB(me.p)} ${esc(party)}</span></h2><p>${esc(fed?"President of the United States":OFF())}${!fed?" · "+esc(sn(G.home)):""}. ${esc(officeSituation())}</p></div>${typeof officeFigsH==="function"?officeFigsH():""}</header>`}
function dkPips(){const m=slotMax();return`<span class="dk-pips" role="img" aria-label="${G.cap} of ${m} schedule slots left">${Array.from({length:m},(_,i)=>`<i class="${i<G.cap?"on":""}"></i>`).join("")}</span>`}
// One normalized list of everything that waits on a decision: the same sources and the same order as the shipped desk.
/* how many entries need a decision: orders the player may sign are listed but never counted, as in officeWork().total */const dkNeed=Q=>Q.filter(x=>x.rawExec!==5&&!x.done).length;
// A small print beside a matter that has no person to show, in the poster style of character creation (printart.js). What it shows follows the kind of matter; everything else keeps its icon.
const DK_ART={
 budget:()=>PA_C(14,15,8,3)+PA_C(14,15,5,1)+PA_C(14,15,3,3)+PA_R(8,36,8,13,1)+PA_R(19,27,8,22,1)+PA_R(30,17,8,32,0)+PA_R(4,48,38,3,0),
 court:()=>PA_P("M4 23L23 9l19 14z",0)+PA_C(23,18,2.4,3)+PA_R(5,23,36,4,1)+PA_N(4,i=>PA_R(8+i*8.4,27,5,16,i%2?1:0))+PA_R(5,43,36,4,1)+PA_R(2,47,42,4,0),
 cabinet:()=>PA_R(13,8,20,25,1,4)+PA_R(16,11,14,19,2,3)+PA_R(10,33,26,6,0,2)+PA_R(7,24,4,12,0,1)+PA_R(35,24,4,12,0,1)+PA_R(21,39,4,8,0)+PA_R(11,46,24,3,0,1),
 plan:()=>PA_R(8,9,30,41,0,2)+PA_R(11,13,24,34,3)+PA_R(17,6,12,7,1,2)+PA_N(3,i=>PA_L(`M14 ${22+i*9}l2.500 2.500 4-5`,1,2)+PA_L(`M24 ${22+i*9}h8`,0,2)),
 letter:()=>PA_R(5,17,36,25,3)+PA_L("M5 17h36v25H5zM5 18l18 14 18-14",0,2.2)+PA_R(32,34,6,5,1)};
function dkArt(x){if(x.face)return"";const t=x.tag+" "+(x.o||x.t),k=/budget/i.test(t)?"budget":/clemency|pardon|court|judge|lawsuit|justice/i.test(t)?"court":/cabinet|nomin|vacan|department head/i.test(t)?"cabinet":/platform|agenda|promise/i.test(t)?"plan":/letter|constituent/i.test(t)?"letter":"";
 if(!k&&typeof paArt==="function")return paTall(stgDeskKind(x)||stgArtOf(t)).replace("<svg ",`<svg style="${paVars(G.me&&G.me.p)}" `);return k?`<svg class="pa" viewBox="0 0 46 56" preserveAspectRatio="xMidYMid slice" style="${paVars(G.me&&G.me.p)}"><rect width="46" height="56" fill="var(--t4)"/>${DK_ART[k]()}</svg>`:""}
function dkQueue(W){
 const q=[],cab=deskCab(W.inbox);
 // a vacancy is a decision only the officeholder can take: a court seat is one, the cabinet is one (execNeeds). With none open, one card holds the orders the player may sign and waits at the end of the list
 if(G.off===1||G.off===2){const l=exLv(),N=execNeeds(l),ord=l&&G.ex?officeOrdersH(l):"";
  N.forEach((x,i)=>{const xt=officeExecTitle(x.k);q.push({k:i?"x"+x.k:"x",tag:xt.tag,t:xt.t,due:"",hi:1,h:officeExecDeskH0(x.k),rawExec:xt.court?108:90})});
  if(ord)q.push({k:"xo"/* never the key of the vacancy card: filling a seat must not turn that card into this one */,tag:"Optional",t:"Orders you may sign",due:"",h:ord,rawExec:5})}
 if(W.brk)q.push({k:"s"+W.brk.id,tag:"Breaking",t:W.brk.t,due:"",hi:1,h:officeStoryRow(W.brk,1),face:W.brk.k==="site"?null:dkWho(W.brk)});
 for(const it of W.inbox)if(!cab.includes(it)){const left=it.due-G.n.q;q.push({k:"i"+it.id,tag:it.k==="camp"&&it.sub==="behind"?"Your election":(it.tag||KIND[it.k])||"Note",t:it.k==="vote"?voteT(it.t):it.t,o:wdPlain(it,"t"),due:it.k==="camp"&&it.sub==="behind"&&G.camp?(n=>n<=0?"this quarter":n===1?"next quarter":`in ${n} quarters`)((G.camp.yr-2027)*4+3-G.n.q):left<=1?"this quarter":it.k==="camp"&&(it.sub==="season"||it.sub==="behind")?"":left+" quarters",hi:it.k==="camp"&&it.sub==="behind"?1:0,h:itemH(it),face:it.mid?who(it.mid):null})}
 for(const s of W.dec)if(s!==W.brk)q.push({k:"s"+s.id,tag:(SXC[s.k]||SXC.gen)[2],t:s.t||(SXC[s.k]||SXC.gen)[2],due:(l=>l==null?"":l<=0?"this quarter":l===1?"by next quarter":l+" quarters")(sxStatus(s).left),h:officeStoryRow(s,1),face:s.k==="site"?null:dkWho(s)});
 for(const b of W.sig)q.push({k:"b"+b.id,done:sigDone(b)?1:0,tag:sigDone(b)?(G.act["x"+b.id]===1?"You will sign it":"You will veto it"):"Signature",t:b.t,due:"",h:signH(b,signTalk(b)?`<p class="sgn-talk">${signTalk(b)}</p>`:"")});
 // most important first (deskRank in office.js): a bill waits for this quarter only, so it comes before a crisis that can still wait a quarter; the sort is stable, so equal ranks keep their order
 const rk=x=>x.rawExec?x.rawExec:x.k[0]=="s"&&W.brk&&x.k=="s"+W.brk.id?(isEmerg(W.brk)?(sxStatus(W.brk).left>0?190:999):85):x.done?3:x.k[0]=="b"?sigRank(G.bills.find(b=>"b"+b.id==x.k)):x.k[0]=="i"?(i=>(emergItem(i)?300:0)+deskRank(i))(W.inbox.find(i=>"i"+i.id==x.k)):x.k[0]=="s"?45:20;
 return q.map((x,i)=>({x,i,r:rk(x)})).sort((a,b)=>b.r-a.r||a.i-b.i).map(o=>o.x)}
// A governor or President files nothing in person: what is theirs is what they asked their own legislature for.
function dkMine(){const l=G.off===1?"S":G.off===2?"F":"";return G.bills.filter(b=>l?b.req&&b.lvl===l:b.sp&&b.sp.id==0&&!b.req)}
function dkBillRows(n){return dkMine().slice(0,n||4).map(b=>`<div class="dk-row"><span><small class="dk-tag">${esc(STG[b.st]||b.st)}</small><b>${esc(b.t)}</b><em>${b.req?`In the ${esc(CHN[b.ch])}. `:""}${esc(statusOf(b))}</em></span><button class="s" onclick="tab='Legislature';CHV='${b.ch}';G.foc=${b.id};render()">Open</button></div>`).join("")}
function dkOthers(W,n){return W.other.slice(0,n||3).map(s=>{const st=sxStatus(s),cat=(SXC[s.k]||SXC.gen)[2];return`<div class="dk-row"><span><small class="dk-tag">${esc(cat)}</small><b>${esc(typeof sxNow==="function"&&sxNow(s)||s.t||cat)}</b><em>${(t=>t&&!(typeof sxNow==="function"&&sxNow(s)===t.replace(/\.$/,""))?"Latest: "+esc(t):"")(sxSay((s.log[s.log.length-1]||{}).t))}</em></span><button class="s" onclick="sxOpenFile(${s.id})">${esc(st.k==="wait"?"Open the file":st.lbl)}</button></div>`}).join("")}
// A legislator with no bill yet has one clear next step, the same one the History page names.
const dkNoBill=()=>G.off>=0&&pch()&&!dkMine().length&&!(G.me.laws||0);
// The drawing for each kind of starter bill, shared with the Laws page.
const BILL_ART = { schools: "teacher", health: "nurse", "health care": "nurse", housing: "advocate", "roads and bridges": "broker", rents: "advocate", welfare: "advocate", energy: "broker", "tax relief": "cpa", "business tax": "cpa", spending: "cpa", wages: "owner", families: "porch", veterans: "cpa" };
// The first of the three bills the Drafting page checked with the chamber, with its votes; without one that would pass, the plain way in.
const dkIdea=()=>{try{const x=(typeof starterIdeas==="function"?starterIdeas():[])[0];return x&&x.yy*2>x.tot?x:null}catch(e){return null}};
function dkFirstBill(){const x=dkIdea();
 if(!x)return`<p class="m">Nothing waits on your answer, so the quarter is yours. The Drafting page has bills to start from.</p><div class="dk-powers dk-one">${dkPowers().filter(p=>p.lead).map(dkPowerBtn).join("")}</div>`;
 return`<p class="dk-idea">${esc(x.text)}</p><div class="dk-votes"><i aria-hidden="true"><b style="width:${Math.round(x.yy/x.tot*100)}%"></b><u></u></i><span>${x.yy} of ${x.tot} would vote Yea today${x.promised?`. You promised to act on ${esc(CATS[x.cat])}.`:""}</span></div><div class="dk-powers dk-one"><button onclick="tab='Draft';starterUse(0)"><b>Start with this bill</b><small>You can change it before you file it.</small></button></div>`}
// What the office can actually do now, each one a real handler with its own price.
function dkPowers(){
 const out=[],cap=G.cap,ch=pch(),add=(t,d,act,price,off,why)=>out.push({t,d,act,price,off:!!off,why:why||""});
 const mine=dkMine().filter(b=>["committee","calendar"].includes(b.st)&&b.ch===ch).sort((a,b)=>(b.st==="calendar")-(a.st==="calendar")||a.id-b.id)[0];
 if(G.off>=0){add("Draft a bill","Write the text, check its cost, then file it.","tab='Draft';render()","free");out[0].lead=dkNoBill();
  if(mine)add("Rally public support",`For “${esc(mine.t)}”; raises attention, buys no votes.`,`rally(${mine.id})`,mny(8)+" + 1 slot",cap<1||G.cash<8,cap<1?"Your schedule is full this quarter.":G.cash<8?"You need "+mny(8)+" in campaign funds.":"");
  if(mine&&ch==="USH"&&mine.st==="calendar"&&!(G.act||{})["d"+mine.id])add("Discharge petition","Pull the bill past the leadership.",`discharge(${mine.id})`,"1 slot",cap<1,"")}
 if(OFFB[G.off]!=null&&G.off>=0){const tight=SAL*((G.stf||0)+1)>(OFFB[G.off]||0);add("Hire a staffer",tight?`Adds a schedule slot, but salaries would pass the ${omny(OFFB[G.off])} your budget grows by each quarter.`:`Adds a schedule slot; ${omny(SAL)} a quarter.`,"hire()",omny(SAL)+"/qtr",G.stf>=STAFFMAX||!OFFB[G.off],G.stf>=STAFFMAX?"Your office is fully staffed.":"")}
 if(G.off===1||G.off===2)add("Run the government","Agencies, orders and the courts.","tab='Executive';render()","free");
 if(G.off<0){add("Plan your comeback","When you can run again, what filing takes and who stands in the way.","tab='Elections';render()","free");
  add("See who remembers you","Former colleagues, groups and voters, and where you stand with each.","tab='People';render()","free");
  add("Read what is happening","The stories you can still take part in outside office.","tab='Stories';render()","free");return out}
 add("Open the Chamber","Committees, the calendar and the floor.","tab='Legislature';render()","free");
 add("Elections","Your seat, the cycle and the campaign.","tab='Elections';render()","free");
 return out}
const dkPowerBtn=p=>`<button class="${p.lead?"":dkNoBill()||p.act.startsWith("tab=")||/but salaries would pass/.test(p.d)?"s":""}" onclick="${p.act}" ${p.off?`disabled title="${esc(p.why)}"`:""}><b>${esc(p.t)}</b><small>${p.d}</small>${p.price==="free"||p.d.includes(p.price.replace("/qtr"," a quarter"))?"":`<i>${esc(p.price)}</i>`}</button>`;
function dkCalendar(n){try{return calendar().slice(0,n||3)}catch(e){return[]}}
function dkAhead(){const c=dkCalendar(4);return c.length?`<ul class="dk-ahead">${c.map(e=>`<li><small>${esc(e.lab)}</small><b>${esc(e.t)}</b></li>`).join("")}</ul>`:`<p class="m">Nothing is scheduled.</p>`}
function dkFooter(){return""}
function dkFrame(v,body){return`<div class="dkv dkv-${"abc"[v-1]}" data-dk="${v}"${v===1&&dk89On()?' data-ch89="1"':''}><div class="dk-switch" role="group" aria-label="Office layout">${[1,2,3].map(i=>`<button type="button" class="${i===v?"on":""}" aria-pressed="${i===v}" onclick="stSet('ofx',${i})">${esc(DKN[i])}</button>`).join("")}<button type="button" aria-pressed="false" onclick="stSet('ofx',0)" data-t="Return to the shipped Office screen">Original</button></div>${body}</div>`}
// The desk file: every block of the shipped Office screen that a variant's own layout does not already draw.
// CH56 parity: district, platform, staff, press, recent events, the full list of your bills, agenda, guide, return path.
let DKSHORT=false;
function dkFull(v,W){
 const mine=G.bills.filter(b=>b.sp.id==0&&!b.req),w=word(),ap=(G.apH||[]).slice(-16),L=[],R=[];
 if(G.off<0)L.push(officeReturnH());
 if(G.off>=0&&!(G.off===1||G.off===2)&&(mine.length||G.intro||!(G.plat||[]).length))/* with no bill of yours the agenda says so and carries the button */L.push(officeBillsH(mine,!(W.total===0&&pch())));
 if(!G.intro){L.push(agendaH());L.push(guideH())}
 R.push(distH());
 if(v===1){R.push(officePeopleH());R.push(officeStandingH(ap,w));if(G.off>=0)R.push(officeCaseH())}
 R.push(officePlatformH());if(G.off>=0)R.push(officeStaffH());if(v===1&&!DKSHORT&&(G.off===1||G.off===2))R.push(officeExecH());R.push(officePressH());if(v!==1)R.push(officeRecentH());/* the first layout shows it under the calendar */
 // running the government already stands on the desk above: the boxes left are dealt so that both columns end together
 if(v===1&&DKSHORT&&(G.off===1||G.off===2)&&!G.intro){L.length=0;R.length=0;L.push(distH(),officePeopleH(),officeCaseH(),agendaH(),guideH());R.push(officeStandingH(ap,w),officePlatformH(),officeStaffH(),officePressH())}
 return`<section class="dk-file" aria-label="Desk file"><h3 class="dk-fh">Desk file <small>${G.off<0?"your standing, your platform and the papers":G.off===1||G.off===2?"your agenda, the people you answer to, your allies and your staff":"your bills, your district, your people and your staff"}</small></h3><div class="dk-file-g"><div>${L.join("")}</div><div>${R.join("")}</div></div></section>`}
function dkRoot(v){
 const W=officeWork(),body=[dkA,dkB,dkC][v-1](W);
 return dkFrame(v,(G.intro?firstDay():"")+body+dkFull(v,W))}

// Who took the nomination and who won in November are often two people from two parties. Older saves did not store the nominee, so they name only the winner.
const PADJ={D:"Democratic",R:"Republican"},primLossT=l=>l.nw&&l.nw===l.w?`${l.nw} (${l.np}) won the ${PADJ[l.np]} nomination and the November election.`:`${l.nw?`${l.nw} (${l.np}) won the ${PADJ[l.np]} nomination. `:""}${l.w} (${l.wp=="I"?"ind.":l.wp}) won in November.`;
// After a lost general election: who holds the seat now, by how much it was lost, and what the player leaves behind (all read from stored results, never made up).
function dkLost(){const l=ltLossNow();if(!l||G.off>=0)return null;const acc=[...new Set((G.me.acc||[]).map(a=>a.t))],laws=acc.length?`${acc.length} law${acc.length==1?"":"s"} you carried stay${acc.length==1?"s":""} on the books${acc.length<=2?`: ${acc.map(esc).join(" and ")}`:""}. `:"No law of yours reached the books. ";
 const who=`${esc(l.w)} (${l.wp=="I"?"ind.":esc(l.wp)})`;
 if(l.prim)return{h:`You lost the ${esc(l.of)} primary.`,p:`${esc(primLossT(l))} ${laws}`};
 const m=l.ws==null?null:Math.round((l.ws-l.sh)*10)/10;
 return{h:`You lost the ${esc(l.of)} race to ${esc(l.w)}.`,p:`${who} won ${l.ws==null?"":`${f1(l.ws)}% to your ${f1(l.sh)}%${m!=null?`, a margin of ${f1(m)} point${m==1?"":"s"}`:""}, and ${G.n.y>l.yr?"holds the seat now":"takes the seat in January"}. `}${laws}`}}
// ================= A · Triage =================
function dkA(W){
 const now=deskQuarter(),Q=dkQueue(W);/* a new quarter opens on the most important item, not on the one read last */if(DKQ!==now){if(DKQ!==null)DKS=null;DKQ=now}if(!Q.some(x=>x.k===DKS))DKS=Q[0]?Q[0].k:null;
 const cur=Q.find(x=>x.k===DKS);
 const list=Q.length?Q.map(x=>`<li><button class="dk-q${x.k===DKS?" on":""}${x.hi?" hi":""}" aria-pressed="${x.k===DKS}" onclick="dkSel('${x.k}')">${x.face?portrait(x.face,48):`<span class="dk-qi${dkArt(x)?" dk-pa":""}" aria-hidden="true">${dkArt(x)||(dk89On()?dk89Icon(x.tag):"")}</span>`}<span><small>${esc(x.tag)}</small><b>${esc(x.t)}</b>${x.due?`<em>${esc(x.due)}</em>`:""}</span></button></li>`).join(""):"";
 const done=typeof chxHas=="function"&&chxHas();if(done)DKS=null;
 const read=done?`<div class="dk-read dk-done">${chxReceiptH()}</div>`:cur?`<div class="dk-read dk-staged" aria-live="polite">${stgDeskH(cur)}<small class="dk-kick">${dkNeed(Q)>1&&cur.rawExec!==5&&!cur.done?`Decision ${Q.indexOf(cur)+1} of ${dkNeed(Q)} · `:""}${esc(cur.tag)}</small>${cur.h.replace(`<small class="tag">${esc(cur.tag)}</small>`,"")}</div>`
  :dkNoBill()?`<div class="dk-read dk-clear dk-first"><div class="dk-lead" style="${typeof paVars==="function"?paVars(G.me.p):""}"><div class="dk-lead-art" aria-hidden="true">${typeof paArt==="function"?paArt((x=>x&&BILL_ART[x.area]||"cpa")(dkIdea())):""}</div><div><h3>Write your first bill</h3>${dkFirstBill()}</div></div><div class="dk-powers dk-rest">${dkPowers().filter(p=>!p.lead||dkIdea()).map(p=>dkPowerBtn(p.lead?{...p,lead:false,t:"Write your own bill"}:p)).join("")}</div>${W.other.length?`<h4>Files to read</h4>${dkOthers(W,3)}`:""}</div>`
  :`<div class="dk-read dk-clear"><small class="dk-kick">${dkLost()?"After the defeat":"Desk clear"}</small><h3>${G.off<0?(dkLost()?dkLost().h:"You are out of office."):"Nothing waits on your answer."}</h3><p class="m">${G.off<0?(dkLost()?dkLost().p:"")+"Nothing waits on your answer. Use the time to build a base for the next race.":G.stf>=1?"Your staff handles the routine. This is the work you can start.":"No staff yet, so the routine is yours. This is the work you can start."}</p><div class="dk-powers">${dkPowers().map(dkPowerBtn).join("")}</div>${W.other.length?`<h4>Files to read</h4>${dkOthers(W,3)}`:""}</div>`;
 // beside a long list, a short matter without answers would leave half the page empty: then the work in motion stands open and the briefing under it
 const short=DKSHORT=!!cur&&Q.length>4&&!/class="chx/.test(cur.h),brief=`<div class="dk-brief${short?"":" dk-wide"}"><small>Briefing · ${esc(dt())} · ${esc(briefSource())}</small>${briefing().map(p=>`<p>${esc(p)}</p>`).join("")}${G.off>=0?dkLineH():""}</div>`;
 return`${dkIdentity()}
 <div class="dk-triage"><nav class="dk-list" aria-label="Waiting on you"><h3>Waiting on you <b>${dkNeed(Q)}</b></h3>${list?`<ul>${list}</ul>`:`<p class="m">Nothing needs a decision this quarter. Routine business runs itself.</p>`}<h3>Next on the calendar</h3>${dkAhead()}${officeRecentH()}</nav>
  <div class="dk-main">${read}${Q.length?`<details class="dk-more"${short?" open":""}><summary>${dkMine().length?"Your work in motion":W.other.length?"Latest on your stories":"Your work in motion"}</summary>${dkBillRows(3)||(W.other.length?"":`<p class="m">No ${G.off===1||G.off===2?"request":"bill"} of yours is moving.</p>`)}${dkOthers(W,2)}${short&&(G.off===1||G.off===2)?officeExecH():""}</details>`:""}${typeof fvLedgerH=="function"?fvLedgerH():""}${short?brief:""}</div>${short?"":brief}</div>`}

// The sheet and the board: every matter is one line, and the one being decided is open on paper, as on the triage desk.
function dkStack(Q){
 const done=typeof chxHas=="function"&&chxHas();
 if(done)DKS=null;else if(!Q.some(x=>x.k===DKS))DKS=Q[0]?Q[0].k:null;
 return`<div class="dk-main dk-stack">${done?`<div class="dk-read dk-done">${chxReceiptH()}</div>`:""}${Q.map((x,i)=>x.k===DKS
  ?`<div class="dk-read" aria-live="polite"><small class="dk-kick">${esc(x.tag)}${Q.length>1?` · ${i+1} of ${Q.length}`:""}</small>${x.h.replace(`<small class="tag">${esc(x.tag)}</small>`,"")}</div>`
  :`<button class="dk-line" onclick="dkSel('${x.k}')">${x.face?portrait(x.face,36):`<span class="dk-qi" aria-hidden="true">${dk89Icon(x.tag)}</span>`}<span><small>${esc(x.tag)}</small><b>${esc(x.t)}</b></span><em>${x.due?esc(/quarter/.test(x.due)?x.due+" left":x.due[0].toUpperCase()+x.due.slice(1)):""}</em><i aria-hidden="true">Open</i></button>`).join("")}</div>`}
// The top bar already carries the schedule and the money; one line adds what it does not say.
const dkLineH=()=>{const inc=OFFB[G.off]||0;return`<p class="dk-note">${[G.off>=0?`${G.stf||0} of ${STAFFMAX} ${execOff()?"senior aides":"staff"} hired${G.stf?"":", so you answer everything yourself"}`:"",inc?`${budLabel()} grows by ${omny(inc)} a quarter${G.stf?`, less ${omny(SAL*G.stf)} in salaries`:""}, and holds at most ${omny(Math.max(0,inc*2-SAL*(G.stf||0)))}`:"",G.off===1||G.off===2?"":`a rally costs ${mny(8)}`].filter(Boolean).map(t=>esc(t[0].toUpperCase()+t.slice(1))).join(". ")}.</p>`};

// ================= B · Day sheet =================
function dkB(W){
 const Q=dkQueue(W),slots=slotMax();
 const lane=(name,sub,body,cls)=>`<section class="dk-lane ${cls||""}"><header><h3>${name}</h3><small>${sub}</small></header><div class="dk-lane-b">${body}</div></section>`;
 const wait=Q.length?dkStack(Q):`${typeof chxHas=="function"&&chxHas()?dkStack(Q):""}<p class="dk-empty">Nothing needs a decision this quarter. Routine business runs itself.</p><div class="dk-powers">${dkPowers().slice(0,4).map(dkPowerBtn).join("")}</div>`;
 const motion=(dkBillRows(4)||`<p class="m">No bill of yours is in motion.</p>`)+dkOthers(W,3)+(G.off===1||G.off===2?officeExecH():(pch()&&!Q.length?"":""));
 const standing=`${officePeopleH()}${officeStandingH((G.apH||[]).slice(-16),word())}${G.off>=0?officeCaseH():""}`;
 return`${dkIdentity()}
 <section class="dk-sheet" aria-label="This quarter"><div class="dk-sheet-h"><div><small>${esc(qlab(G.n.q))}</small><h2>Your quarter</h2></div><div class="dk-bigpips" role="img" aria-label="${G.cap} of ${slots} slots left">${Array.from({length:slots},(_,i)=>`<i class="${i<G.cap?"on":""}"><b>${i+1}</b><span>${i<G.cap?"free":"spent"}</span></i>`).join("")}</div></div>
 <p class="m dk-sheet-n">Each decision, rally or campaign day takes a slot; staff add slots. Advancing a quarter refills them.</p>${dkLineH()}</section>
 ${lane("Waiting on you",Q.length?`${Q.length} item${Q.length===1?"":"s"}`:"clear",wait,"wait")}
 ${lane("In motion","your bills and open situations",motion,"motion")}
 ${lane("Standing","who you can count on",standing,"stand")}
 <section class="dk-lane ahead"><header><h3>Ahead</h3><small>calendar</small></header><div class="dk-lane-b">${dkAhead()}</div></section>`}

// ================= C · Authority board =================
function dkResults(){
 const rows=[],seen=new Set();
 const add=(q,t,hi)=>{const k=String(t);if(!k||seen.has(k))return;seen.add(k);rows.push({q,t,hi})};
 (G.ms||[]).slice(-3).reverse().forEach(m=>add(m.q,m.t,1));
 (G.inbox||[]).filter(i=>i.st!="open"&&i.res).sort((a,b)=>(b.end||0)-(a.end||0)).slice(0,4).forEach(i=>add(qlab(i.end!=null?i.end:i.q),`${i.t}: ${i.res}`,0));
 (G.dig||[]).slice(0,6).forEach(x=>{if(/did not answer/i.test(String(x.t)))return;if(/(you|your)/i.test(String(x.t))||String(x.t).includes(G.me.nm))add(x.q,histT(x.t),0)});
 return rows.slice(0,6)}
function dkC(W){
 const Q=dkQueue(W),res=dkResults(),pw=dkPowers();
 return`${dkIdentity()}
 <section class="dk-powerbar" aria-label="What your office can do now"><header><h3>What you can start now</h3>${dkLineH()}</header><div class="dk-powers">${pw.map(dkPowerBtn).join("")}</div></section>
 <div class="dk-board">
  <section class="dk-col dk-col-main"><header><h3>Waiting on you</h3><b>${dkNeed(Q)}</b></header>${Q.length?dkStack(Q):`${typeof chxHas=="function"&&chxHas()?dkStack(Q):""}<p class="dk-empty">Nothing needs a decision.</p>`}</section>
  <section class="dk-col"><header><h3>In motion</h3><b>${dkMine().length+W.other.length}</b></header>${dkBillRows(5)||`<p class="m">No ${G.off===1||G.off===2?"request":"bill"} of yours is moving. Drafting is where a record starts.</p>`}${dkOthers(W,3)}${G.off===1||G.off===2?officeExecH():""}<h4>Next on the calendar</h4>${dkAhead()}</section>
  <section class="dk-col"><header><h3>What came of it</h3><b>${res.length}</b></header>${res.length?res.map(x=>`<div class="dk-res${x.hi?" hi":""}"><small>${esc(x.q)}</small><span>${x.hi?"★ ":""}${esc(x.t)}</span></div>`).join(""):`<p class="m">No outcomes on the record yet. They appear here as decisions close.</p>`}${officeStandingH((G.apH||[]).slice(-16),word())}${officePeopleH()}</section>
 </div>`}
