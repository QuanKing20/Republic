// ===== Elections: race views (CH54, corrected in CH56; comparison build only) =====
// Three optional compositions for the Elections tab. They exist only in the separate comparison build
// (tools/ch56/build.js); the production src/ tree does not contain this file. Off by default
// (ST.elx: 0 original, 1 A, 2 B, 3 C; ?elx=N selects one for a single session). Everything here only READS the live model
// and calls the same handlers as the shipped tab (fund, adBuy, fieldBuy, appear, outreach, prepDebate, askEnd, jumpCamp,
// hqHire, cdOpen, cdAsk, cdFile, cdCancel): no people are created, rnd() is never called and G is never written while
// drawing. The one piece of view state is the state chosen on the map (RKS).
//   A  "Race board"   - a quarter-by-quarter track, then standing / field / moves as three working columns.
//   B  "Ballot paper" - polling standings drawn on a muted ballot-style sheet, with the campaign office beside it.
//   C  "Terrain desk" - the race by where the votes are: a state map in a presidential race, trail coverage otherwise.
// Parity rule (CH56): every active-race variant keeps the shipped screen's filed-status card (cdView: explore another
// office, withdraw with its warning, cancel, confirm) and a "Campaign file" holding every other block of the shipped
// screen (strategy brief, primary detail, third-party candidate, primary results, every opponent, headquarters staff,
// the full endorsement list, the log, chamber standing, record, approval and the results map).
const RKN=["Original","A · Race board","B · Standings sheet","C · Terrain desk"];
let RKU=0,RKS=null;
function rkUrl(){if(RKU)return;RKU=1;try{if(typeof location!=="undefined"&&location.search){const v=new URLSearchParams(location.search).get("elx");if(v!=null&&/^[0123]$/.test(v))ST.elx=+v}}catch(e){}}
const rkOn=()=>{if(typeof ST==="undefined")return 0;rkUrl();return ST.elx>0&&ST.elx<=3?ST.elx|0:0};
function rkPick(orig){const v=rkOn();return v?()=>rkRoot(v):orig}
function rkSel(id){RKS=id;render()}

// ---------- the facts every composition shares (read-only) ----------
const rkPct=v=>Number.isFinite(v)?f1(v)+"%":"—";
const rkOrd=n=>n+(["th","st","nd","rd"][(n%100>10&&n%100<14)?0:Math.min(n%10,4)%4]||"th");
function rkPhase(C){const q=G.n.q,b=(C.yr-2027)*4,steps=[["Campaign",b-4],["Primary",b+1],["Debate",b+2],["Election",b+3]],cur=q>=b+3?3:q>=b+2?2:q>=b+1?1:0,prim=C.ph==="prim"&&C.ind!==G.me;
 return{steps,cur,b,left:Math.max(0,(prim?b+1:b+3)-q),target:prim?"the primary":"the general election"}}
function rkData(){
 const C=G.camp,me=G.me;if(!C)return null;
 const pr=C.ph=="prim",inR=!!inRace(C),pe=C.ind===me,pres=C.k=="pres",p=pres?null:pollOf(C),gp=pres?presPoll(C):null,s=C.cs&&C.cs[me.id]||null;
 const sh=pres?gp.nat:C.ind?100*(p.V[pe?"I":me.p]||0):cl(me.p=="D"?p.sh:100-p.sh,0,100);
 const opp=typeof mainOpp==="function"?mainOpp(C):null;
 const riv=pr?(pe?[cand(C,"D"),cand(C,"R")].filter(Boolean):C.hop[me.p].filter(x=>x!==me)):[C.nom.D,C.nom.R,C.ind].filter(x=>x&&x!==me);
 const pst=pr?primShares(C,C.hop[me.p],me.p):{},pwhy=pr&&inR&&!pe?whyPrimary(C,me.p):null;
 const known=C.rev>0||(HQ()&&HQ().pol);
 const primary=pr&&inR&&!pe;
 return{C,me,pr,inR,pe,pres,p,gp,s,sh,opp,riv,pst,pwhy,known,primary,ph:rkPhase(C),
  lead:pres?(gp.ev>=270):C.ind?sh>=100*Math.max(...Object.entries(p.V).filter(([k])=>k!==(pe?"I":me.p)).map(([,v])=>v)):sh>=50,
  tr:theme(),A:t=>adAmt(C,t,"nat")}}
// Primary standing first; the general-election figure is a separate, labelled party projection.
function rkStand(d){
 const out={};
 if(d.primary){const rows=[d.me,...d.riv].sort((a,b)=>(d.pst[b.id]||0)-(d.pst[a.id]||0)),rank=rows.indexOf(d.me)+1,v=d.pst[d.me.id];
  out.prim={v,rank,n:rows.length,lead:rows[0],youLead:rows[0]===d.me,txt:rows.length<2?"No other candidate has filed in the "+PN(d.me.p)+" primary.":rows[0]===d.me?"You lead the field.":esc(rows[0].nm)+" leads with "+rkPct(d.pst[rows[0].id])+"."}}
 out.gen=d.pres
  ?{lab:d.C.ind?"General election · three-way model":"General election · your party’s projection",big:d.gp.ev+"",unit:" EV",sub:`${d.gp.tossups} EV in toss-up states · 270 to win`,note:d.primary?"A projection for your party from state polling if it is nominated. It says nothing about whether you win the nomination.":d.C.ind?"A model estimate, not a published poll.":"A projection from state polling, not a count."}
  :{lab:d.C.ind?"General election · three-way model":d.primary?"General election · if you win the nomination":"General election · polling estimate",big:rkPct(d.sh),unit:"",sub:d.C.ind?"Three-way model, not a published poll":`±${f1(d.p.moe)} points · two-party vote`,note:d.primary?"Polling against the likely opponent. It cannot be moved until the nomination is settled.":"Polls carry a margin of error and cannot see turnout or late deciders."};
 return out}
function rkStandH(d,big){const s=rkStand(d),P=s.prim;
 return`<div class="rk-stand-pair${big?" big":""}">${P?`<div class="rk-stat prim"><small>Primary standing · ${esc(PN(d.me.p))} nomination</small><b class="rk-num">${rkPct(P.v)}</b><span class="rk-verdict">${rkOrd(P.rank)} of ${P.n} · ${P.youLead?"leading":"behind"}</span><small class="rk-fine">${P.txt}</small></div>`:""}
 <div class="rk-stat gen ${d.lead?"ahead":"behind"}${P?" sub":""}"><small>${esc(s.gen.lab)}</small><b class="rk-num">${esc(s.gen.big)}<i>${esc(s.gen.unit)}</i></b>${P?"":`<span class="rk-verdict">${d.lead?"Ahead":"Behind"}</span>`}<small class="rk-fine">${esc(s.gen.sub)}</small><small class="rk-fine">${esc(s.gen.note)}</small></div></div>`}
// The moves a campaign can make this quarter, with their real price. One list, three presentations.
function rkMoves(d){
 const {C,s}=d,out=[],cash=G.cash,cap=G.cap,add=(o)=>out.push(o),slotWhy=cap<1?"No schedule slot is left this quarter.":"";
 add({k:"fund",grp:"Money",t:"Fundraise",d:"A slot of calls and dinners; raises campaign funds.",price:"1 slot",act:"fund()",off:cap<1,why:slotWhy});
 for(const [k,t0,dsc] of [["rec","Record ads","Build favorability on your record; exposure fades each quarter."],["att","Contrast ads",`Hit ${d.opp?esc(d.opp.nm.split(" ").slice(-1)[0]):"your opponent"}’s weak point; it backfires if there is none.`],["fld","Field organization","Canvassers and phone banks; turnout."]]){
  const blocked=k==="att"&&!d.opp;
  const row=[0,1,2].map(t=>({lab:"$"+d.A(t)+"k",act:k==="fld"?`fieldBuy(${t})`:`adBuy('${k}',${t})`,off:blocked||cash<d.A(t),why:blocked?"No opponent to target.":cash<d.A(t)?`You have $${Math.round(cash)}k in hand.`:""}));
  add({k,grp:"Money",t:t0,d:blocked?"No opponent to target.":dsc,price:"money",tiers:row})}
 if(s){
  add({k:"town",grp:"Time",t:"Town halls",d:"Listen to voters; standing, and what they care about.",price:"1 slot",act:"outreach()",off:cap<1,why:slotWhy});
  add({k:"debate",grp:"Time",t:"Debate preparation",d:`${s.prep}/2 sessions done.`,price:"1 slot each",act:"prepDebate()",off:cap<1||s.prep>=2,why:s.prep>=2?"Your team says you are as ready as you can be.":slotWhy})}
 return out}
// Every endorsement the shipped screen offers: the first four are visible, the rest are one disclosure away.
function rkEnds(d){try{return endTargets().map(t=>{const m=who(t.id);return{t,m,line:m?relLbl(m)+" · "+(endYes(m)?"would say yes":"unlikely to say yes yet"):""}})}catch(e){return[]}}
const rkEndRow=e=>`<div class="rk-end"><span><b>${esc(e.t.nm)}</b><small>${esc(e.t.t)}${e.line?" · "+esc(e.line):""}</small></span><button class="s" onclick="askEnd(${e.t.id})" data-t="Endorsements add standing with a political network.">Ask</button></div>`;
function rkEndBlock(d,n){const L=rkEnds(d),k=n||4;if(!L.length)return`<p class="m rk-fine">No one else to ask right now.</p>`;
 return L.slice(0,k).map(rkEndRow).join("")+(L.length>k?`<details class="rk-more"><summary>${L.length-k} more you could ask</summary>${L.slice(k).map(rkEndRow).join("")}</details>`:"")}
const rkBtn=(x,cls="s")=>`<button class="${cls}" onclick="${x.act}" ${x.off?`disabled title="${esc(x.why)}"`:""}>${esc(x.lab)}</button>`;
function rkFace(c,sz){return c?portrait(c,sz):""}
function rkCandInfo(d,c){const w=weak(d.C,c),st=strengths(d.C,c);
 return{st:st.length?"Strengths: "+st.join(", "):"",wk:d.known?(w[1]?"Weak point: "+w[1]:"No obvious weakness"):"Weak point unknown (town halls or a pollster reveal it)"}}
function rkJob(c){return[c.job||"",c.st&&c.st!=G.home?c.st:"",(c.hi||0)>=2?"statewide figure":(c.yrs||0)>0?c.yrs+(c.yrs==1?" year":" years")+" in office":"political newcomer"].filter(Boolean).join(" · ")}
const rkRaceName=C=>`${C.yr} ${KN[contestOffice(C)]||"race"}`;
// CH68: the CH56 views show the filed-status card (production cdView) with phase-accurate wording in a primary.
const rkCdView=()=>{const h=typeof cdView==="function"?cdView():"";const C=G.camp;return !C||C.ph!=="prim"?h:h.replace("On the ballot:","On the primary ballot:").replace(/You filed for the (\d{4}) election\./,"You filed for the $1 primary.")};
// The no-race state: facts the player can act on (filing window, the offices open to them and what is missing).
function rkNone(v){
 const nx=NEXTY(),opts=runOpts(nx).filter(o=>o[0]!=="none"),fl=typeof filingLeft==="function"?filingLeft():null,nr=G.me.nr&&G.me.nr.yr===nx;
 const msgT=nr?`You decided to sit out the ${nx} election. That stands until the election is over.`:fl===0?`Filing closes this quarter. Declare before advancing.`:fl!=null&&fl>0?`Filing for ${nx} stays open for ${fl} more quarter${fl===1?"":"s"}.`:`You are not on the ballot this cycle. Build your record and relationships.`;
 const rows=opts.map(([k,l,miss])=>{
  const a=avail(k,nx),lg=legal(k);
  const why=nr?"Sitting out this election":!a.ok?a.why:!filingOpen()?"Filing closed":!lg.ok?lg.bar:"";
  const hint=miss&&miss.length?"Eligible. Campaign weaknesses include "+miss.map(i=>i.t.toLowerCase()).join(", ")+".":"You meet the filing requirements.";
  return `<div class="rk-open${why?" lock":""}"><span><b>${esc(l)}</b><small>${why?esc(why):esc(hint)}</small></span><span class="rk-tag ${why?"":"go"}">${why?"not yet":"open"}</span></div>`
 }).join("");
 return`<div class="rk-none"><section class="rk-pane"><header><small>Explore offices · ${nx}</small><h2>${esc(msgT)}</h2></header>${rows?`<div class="rk-opens">${rows}</div>`:""}<p><button onclick="fund()" ${G.cap<1?'disabled title="No schedule slot is left this quarter."':""}>Fundraise <small>(a slot)</small></button></p></section><div class="rk-none-cd">${officialH()}${grPetitionH()}${rkCdView()}</div><aside class="rk-pane">${ladderH()}${recordH()}${lastH()}</aside></div>`}

// ---------- shared chrome ----------
function rkFrame(v,body){
 return`<div class="rkv rkv-${"abc"[v-1]}" data-rk="${v}"><div class="rk-switch" role="group" aria-label="Elections layout (comparison build)">${[1,2,3].map(i=>`<button type="button" class="${i===v?"on":""}" aria-pressed="${i===v}" onclick="stSet('elx',${i})">${esc(RKN[i])}</button>`).join("")}<button type="button" aria-pressed="false" onclick="stSet('elx',0)" data-t="Return to the shipped Elections screen">Original</button></div>${v===1?hqFactsH():""}${body}</div>`}
// The campaign file: everything the shipped Elections screen shows that a variant's own board does not.
function rkFull(d){
 const {C,me}=d,ap=(G.apH||[]).slice(-24),mv=[],bits=[];
 if(d.inR){const b=campaignBriefH(C,d.pwhy);if(b)bits.push(b)}
 if(d.primary)bits.push(primH(C,me,d.pst,d.pwhy));
 if(C.ind&&C.ind!==me)bits.push(`<div class="c"><h3>Third-party candidate</h3>${candH(C,C.ind)}<small class="m">An independent splits the vote${C.ind.ideo*(me.p=="D"?-1:1)>0?" against your party’s side":""}.</small></div>`);
 if(C.prim&&C.prim[me.p])bits.push(`<div class="c"><h3>${PN(me.p)} primary result</h3>${C.prim[me.p].rounds.map(r=>`<div class="n"><small class="m">${esc(r.n)}</small> ${r.res.map(x=>`${esc((who(x.id)||{nm:"?"}).nm)} ${f1(x.sh)}%`).join(" · ")}${r.drop?` <small class="m">(${esc((who(r.drop[0])||{nm:""}).nm)} withdraws)</small>`:""}</div>`).join("")}</div>`);
 bits.push(`<div class="c"><h3>${ic("people",14)} ${d.primary?"Your rivals for the nomination":"Your opponents"}</h3>${d.riv.length?d.riv.map(c=>candH(C,c,{prim:d.pr&&Number.isFinite(d.pst[c.id])?f1(d.pst[c.id])+"%":""})).join(""):`<p class="m">No named opponent yet; the field settles after the primary.</p>`}</div>`);
 if(d.inR)bits.push(`<div class="c">${hqStaffH(C)}</div>`);
 if(C.log.length)bits.push(`<div class="c"><h3>Campaign log</h3>${C.log.slice(0,8).map(l=>`<div class="n"><small class="m">${qlab(l.q)}</small> ${esc(l.t)}</div>`).join("")}</div>`);
 const rest=`${ladderH()}${recordH()}${ap.length>1?`<div class="c"><h3>${ic("chart",14)} Your approval ${hp("appr")}</h3>${lineChart([{n:"Approval",c:"var(--br)",d:ap}],{min:0,max:100,area:1,labels:ap.map((_,i)=>qlab(G.n.q-ap.length+1+i)),title:"Approval over time"})}</div>`:""}${lastH()}`;
 return`<section class="rk-file" aria-label="Campaign file"><h3 class="rk-h">Campaign file <small>everything else the standard Elections screen holds</small></h3><div class="rk-file-g"><div>${bits.join("")}</div><div>${rest}</div></div></section>`}
function rkRoot(v){
 const d=rkData();if(!d)return rkFrame(v,rkNone(v));
 const body=[rkA,rkB,rkC][v-1](d);
 return rkFrame(v,(G.en&&G.en.mine&&G.en.yr===d.C.yr?officialH():"")+`<div class="rk-cd">${rkCdView()}</div>`+body+rkFull(d))}

// The race's result when it is over for the player: the same wording as the shipped tab.
function rkOut(d){const C=d.C;return`<section class="rk-pane rk-out"><header><small>${esc(rkRaceName(C))}</small><h2>${C.out==="primary"?"You lost the primary.":"You are not on the November ballot."}</h2></header><p class="m">${C.nom[d.me.p]?esc(C.nom[d.me.p].nm)+" carries your party.":"The race goes on without you."}</p></section>`}
function rkTrend(d,h){const C=d.C;if(C.ind||!(C.hist&&C.hist.length>1))return"";return lineChart([{n:"Polling",c:"var(--br)",d:C.hist.map(x=>d.me.p=="D"?x[1]:100-x[1])}],{min:30,max:70,h:h||120,labels:C.hist.map(x=>qlab(x[0])),title:"Polling trend"})}
function rkWhy(d){const C=d.C,mv=(C.mv||[]).map(m=>`${esc(m[0])} ${m[1]>0?"+":""}${f1(m[1])}`).join(" · ");
 return`${!C.ind?(mv?`Since last quarter: ${mv}.`:"Little has moved since last quarter."):""} ${C.ind?"See Poll Watch for all candidates and undecided voters.":esc(why((C.k=="pres"?shareOf(C,{st:G.home,dl:G.S[G.home].lean,poll:1}):d.p).P,d.me.p=="D"?1:-1))}`}
const rkTrack=d=>{const ph=d.ph;return`<ol class="rk-track" aria-label="Race calendar">${ph.steps.map((s,i)=>`<li class="${i<ph.cur?"dn":i===ph.cur?"on":""}" ${i===ph.cur?'aria-current="step"':""}><span class="rk-dot"></span><b>${s[0]}</b><small>${i===0?"now":qlab(s[1])}</small></li>`).join("")}</ol>`};
const rkSlots=()=>{const m=slotMax();return`<span class="rk-pips" role="img" aria-label="${G.cap} of ${m} schedule slots left">${Array.from({length:m},(_,i)=>`<i class="${i<G.cap?"on":""}"></i>`).join("")}</span>`};
const rkWallet=()=>`<div class="rk-wallet"><span><small>Campaign funds</small><b>${esc(hqMoney(G.cash))}</b></span><span><small>Schedule</small>${rkSlots()}</span></div>`;
const rkGaps=(d,n)=>d.pwhy&&d.pwhy.rows.length?`<h3 class="rk-h">Where the primary is decided</h3><p class="m rk-fine">Against ${esc(d.pwhy.lead.nm)}, the gain if you were level on each measure:</p>${d.pwhy.rows.slice(0,n||9).map(r=>`<div class="rk-gap"><span><b>${esc(r.label)}</b><small>${esc(r.help)}</small></span><b class="up">+${f1(r.gain)}</b></div>`).join("")}`:"";

// ================= A · Race board =================
function rkField(d){
 const rows=(d.primary?[d.me,...d.riv]:d.riv).slice().sort((a,b)=>(d.pst[b.id]||0)-(d.pst[a.id]||0));
 const head=d.pr?"Standing in the party":"Candidate";
 return`<table class="rk-tbl"><caption class="sr">${d.pr?"Primary field":"Candidates"}</caption><thead><tr><th scope="col">${esc(head)}</th><th scope="col">Party</th><th scope="col" class="r">${d.pr?"Primary":"Role"}</th></tr></thead><tbody>${rows.map(c=>{const you=c===d.me,i=rkCandInfo(d,c);
  return`<tr class="${you?"you":""}"><td><span class="rk-who">${rkFace(c,34)}<span><button class="lnk" onclick="openPro(${c.id})"><b>${esc(c.nm)}</b></button>${you?" <small>(you)</small>":d.C.seat===c?" <small>incumbent</small>":""}<small>${esc(rkJob(c))}</small>${you?"":`<small class="rk-fine">${esc(i.wk)}</small>`}</span></span></td><td>${pb2(c.p)}</td><td class="r">${d.pr&&Number.isFinite(d.pst[c.id])?`<b>${rkPct(d.pst[c.id])}</b><span class="rk-bar"><i style="width:${cl(d.pst[c.id],0,100)}%"></i></span>`:`<small>${you?"you":d.C.seat===c?"incumbent":"challenger"}</small>`}</td></tr>`}).join("")}</tbody></table>`}
function rkMoveRows(d){return rkMoves(d).map(m=>`<div class="rk-mv"><span><b>${esc(m.t)}</b><small>${m.d}</small></span><span class="rk-mv-b"><small class="rk-price">${esc(m.price)}</small>${m.tiers?m.tiers.map(x=>rkBtn(x)).join(""):rkBtn({lab:m.t==="Fundraise"?"Raise money":m.t==="Town halls"?"Hold":m.t==="Debate preparation"?"Prepare":"Go",act:m.act,off:m.off,why:m.why})}</span></div>`).join("")}
function rkBattle(d){if(!d.pres)return"";return`<h3 class="rk-h">Battleground states <small>${d.C.ind?"your decided-voter share":"your party’s polling"}</small></h3>${d.gp.close.map(x=>`<div class="rk-mv"><span><b>${esc(sn(x[0]))}</b><small>${f1(d.C.ind?x[1]:d.me.p=="D"?x[1]:100-x[1])}% · ${G.S[x[0]]?ev(G.S[x[0]]):3} EV</small></span><span class="rk-mv-b"><button class="s" onclick="adBuy('rec',1,'${x[0]}')">Ads $${adAmt(d.C,1,x[0])}k</button><button class="s" onclick="adBuy('att',0,'${x[0]}')">Attack $${adAmt(d.C,0,x[0])}k</button></span></div>`).join("")}`}
function rkA(d){
 const {C}=d;if(!d.inR)return rkOut(d);
 const ph=d.ph;
 return`<header class="rk-bar-head"><div><small>${esc(rkRaceName(C))}${d.pr?" · "+PN(d.me.p)+" nomination":""}</small><h2>${d.pr?"Win the nomination":"Win the general election"}</h2></div><div class="rk-bar-left"><b>${ph.left}</b><small>quarter${ph.left===1?"":"s"} to ${ph.target}</small></div>${rkWallet()}</header>
 ${rkTrack(d)}
 ${rkTerrain(d)}
 <div class="rk-board">
  <section class="rk-pane rk-stand"><h3 class="rk-h">Where you stand</h3>${rkStandH(d)}${rkTrend(d,110)}<p class="m rk-why">${rkWhy(d)}</p>${rkGaps(d)}</section>
  <section class="rk-pane rk-fieldp"><h3 class="rk-h">The field</h3>${rkField(d)}${C.prim&&C.prim[d.me.p]?`<h3 class="rk-h">${PN(d.me.p)} primary result</h3>${C.prim[d.me.p].rounds.map(r=>`<div class="rk-fine">${esc(r.n)}: ${r.res.map(x=>`${esc((who(x.id)||{nm:"?"}).nm)} ${f1(x.sh)}%`).join(" · ")}</div>`).join("")}`:""}${C.log.length?`<h3 class="rk-h">Campaign log</h3>${C.log.slice(0,5).map(l=>`<div class="rk-log"><small>${qlab(l.q)}</small> ${esc(l.t)}</div>`).join("")}`:""}</section>
  <section class="rk-pane rk-moves" id="campaign"><h3 class="rk-h">This quarter’s moves</h3>${rkMoveRows(d)}<h3 class="rk-h">Endorsements <small>${f1(d.s?d.s.end:0)} points banked</small></h3>${rkEndBlock(d)}${rkBattle(d)}<p class="m rk-fine">Your message: <b>${esc(d.tr.t)}</b> (${d.tr.kind=="delivered"?"you delivered it":d.tr.kind=="tried"?"you only tried":"nothing behind it"}).</p></section>
 </div>`}

// ================= B · Standings sheet (muted ballot-style paper) =================
function rkB(d){
 const {C}=d;if(!d.inR)return rkOut(d);
 const field=d.pr?(d.pe?d.riv:C.hop[d.me.p].slice()):[C.nom.D,C.nom.R,C.ind].filter(Boolean);
 const share=c=>d.pr?d.pst[c.id]:(()=>{if(d.pres||!d.p)return NaN;if(!C.ind)return c.p===d.me.p?d.sh:100-d.sh;const V=d.p.V;return 100*(V[c===C.ind?"I":c.p]||0)})();
 const sorted=field.slice().sort((a,b)=>(share(b)||0)-(share(a)||0));
 const mx=Math.max(1,...sorted.map(c=>share(c)||0));
 const ballot=sorted.map((c,ix)=>{const you=c===d.me,v=share(c),i=rkCandInfo(d,c);
  return`<li class="rk-cand${you?" you":""}"><span class="rk-pos" aria-hidden="true">${ix+1}</span>${rkFace(c,44)}<span class="rk-cand-t"><button class="lnk" onclick="openPro(${c.id})"><b>${esc(c.nm)}</b></button><small>${c.aff==="I"||C.ind===c?"Independent":PN(c.p)}${you?" · you":d.C.seat===c?" · incumbent":""}</small><small>${esc(rkJob(c))}</small>${you?"":`<small class="rk-fine">${esc(i.st?i.st+". ":"")}${esc(i.wk)}.</small>`}</span><span class="rk-cand-n">${Number.isFinite(v)?`<b>${rkPct(v)}</b><span class="rk-bar"><i style="width:${cl(v/mx*100,0,100)}%"></i></span>`:`<small>—</small>`}</span></li>`}).join("");
 const S=rkStand(d);
 return`${rkTerrain(d)}<div class="rk-ballot-wrap">
  <article class="rk-ballot" aria-label="Polling standings, drawn as a ballot-style sheet">
   <header><small>Polling standings · ${esc(rkRaceName(C))}${d.pr?" · "+PN(d.me.p)+" primary":""}</small><h2>${esc(KN[contestOffice(C)]||"Race")}</h2><p>${d.pr?"This is the party-primary standing, not a vote. The nomination is settled before the autumn, so this standing, not the general-election poll, is the one to move.":"These are polling standings, not a vote. Polls carry a margin of error and cannot see turnout or late deciders."}</p></header>
   <ol class="rk-cands">${ballot||`<li class="rk-cand"><span class="rk-cand-t"><small>No named opponent yet; the field settles after the primary.</small></span></li>`}</ol>
   ${d.pres?`<div class="rk-ev"><b>${d.gp.ev} EV</b> · your party’s projected electoral votes in the general election (a party projection, not your own chances${d.primary?" of winning the nomination":""}) · ${d.gp.tossups} EV in toss-up states · 270 to win</div>`:""}
   <footer>${rkStandH(d)}${rkTrend(d,96)}<p class="m">${rkWhy(d)}</p></footer>
  </article>
  <aside class="rk-office" aria-label="Campaign office" id="campaign"><header><small>Campaign office · ${esc(qlab(G.n.q))}</small><h3>${d.ph.left} quarter${d.ph.left===1?"":"s"} to ${d.ph.target}</h3>${rkTrack(d)}${rkWallet()}</header>
   <div class="rk-todo">${rkMoves(d).map(m=>`<div class="rk-item"><span class="rk-box" aria-hidden="true"></span><div><b>${esc(m.t)}</b> <small class="rk-price">${esc(m.price)}</small><p>${m.d}</p><div class="rk-mv-b">${m.tiers?m.tiers.map(x=>rkBtn(x)).join(""):rkBtn({lab:"Do it",act:m.act,off:m.off,why:m.why})}</div></div></div>`).join("")}</div>
   ${rkGaps(d)}
   <h3 class="rk-h">Endorsements</h3>${rkEndBlock(d)}${rkBattle(d)}</aside></div>`}

// ================= C · Terrain desk =================
const RKT=[["u","City precincts"],["s","Suburbs"],["r","Rural areas"]];
// One row per state: the player's side's share, the lead over the strongest rival, and whether it carries the state.
// Read from the same models the shipped screen uses (presPoll for an independent, pollOf otherwise).
function rkStates(d){
 const out={},me=d.me;
 for(const id of Object.keys(G.S)){const s=G.S[id];let sh,mg,win;
  if(d.C.ind){const side=d.C.ind===me?"I":me.p,V=shareOf(d.C,{st:id,dl:s.lean,poll:1}).V;sh=V[side]*100;mg=sh-100*Math.max(...Object.entries(V).filter(([k])=>k!==side).map(([,v])=>v));win=winP(V)===side}
  else{const x=pollOf(d.C,{st:id,dl:s.lean}).sh;sh=me.p==="D"?x:100-x;mg=sh-50;win=sh>50}
  out[id]={id,sh,mg,win,ev:ev(s)}}
 return out}
const rkMix=(h,a,bg)=>{const c=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),f=c(h),b=c(bg);return"#"+f.map((v,i)=>Math.round(v*a+b[i]*(1-a)).toString(16).padStart(2,"0")).join("")};
const rkLum=h=>{const L=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*L[0]+.7152*L[1]+.0722*L[2]};
const rkBest=h=>{const l=rkLum(h);return Math.max(1.05/(l+.05),(l+.05)/(rkLum("#10151c")+.05))};
const rkInk=h=>{const l=rkLum(h),w=1.05/(l+.05),k=(l+.05)/(rkLum("#10151c")+.05);return k>=w?"#10151c":"#ffffff"};
const rkSelId=(d,R)=>RKS&&R[RKS]?RKS:(d.gp.close[0]?d.gp.close[0][0]:Object.keys(R)[0]);
function rkTiles(d){
 const rows=typeof NVT_ROWS!=="undefined"?NVT_ROWS:null;if(!rows)return"";
 const R=rkStates(d),close=new Set(d.gp.close.map(x=>x[0])),sel=rkSelId(d,R);
 const cell=id=>{const r=R[id];if(!r)return"";let a=Math.min(1,Math.abs(r.mg)/12)*.7+.25,bg=rkMix(r.win?"#5d8fd4":"#d0605a",a,"#151d28");
  while(a>.2&&rkBest(bg)<4.7){a-=.04;bg=rkMix(r.win?"#5d8fd4":"#d0605a",a,"#151d28")}
  const ink=rkInk(bg),on=sel===id;
  return`<button class="rk-tile${close.has(id)?" bg":""}${on?" on":""}" style="background:${bg};color:${ink}" onclick="rkSel('${id}')" aria-pressed="${on}" data-t="${esc(sn(id))}: ${f1(r.sh)}% · ${r.ev} EV. Select to see its polling and ad options.">${id}<small>${r.ev}</small><span class="sr"> ${esc(sn(id))}, ${f1(r.sh)} percent for your side, ${r.win?"ahead":"behind"} by ${f1(Math.abs(r.mg))} points, ${r.ev} electoral votes. Select to see its polling and ad options.</span></button>`};
 return`<div class="rk-tiles" role="group" aria-label="State polling map, select a state">${rows.map((r,y)=>Object.entries(r).map(([id,x])=>`<span style="grid-row:${y+1};grid-column:${x+1}">${cell(id)}</span>`).join("")).join("")}</div><p class="rk-fine rk-key"><i class="w"></i> your side ahead <i class="l"></i> behind <i class="bg"></i> within five points. Depth is the size of the lead. Selecting a state costs nothing.</p>`}
function rkStatePanel(d){
 const R=rkStates(d),K=rkSelId(d,R);
 const r=R[K],cash=G.cash,rec=adAmt(d.C,1,K),att=adAmt(d.C,0,K),near=Math.abs(r.mg)<5;
 return`<div class="rk-sp" aria-live="polite"><div><small>Selected state</small><h4>${esc(sn(K))}</h4><p class="rk-fine">${r.ev} electoral votes</p></div><div><b class="rk-num sm">${f1(r.sh)}%</b><small class="rk-fine">${d.C.ind?"your decided-voter share":"your party’s two-party polling"}</small><small class="rk-fine">${r.win?"Ahead":"Behind"} by ${f1(Math.abs(r.mg))} points${near?" · within five points":""}</small></div><div class="rk-mv-b"><button class="s" onclick="adBuy('rec',1,'${K}')" ${cash<rec?`disabled title="You have $${Math.round(cash)}k in hand."`:""}>Record ads · $${rec}k</button><button class="s" onclick="adBuy('att',0,'${K}')" ${cash<att?`disabled title="You have $${Math.round(cash)}k in hand."`:""}>Contrast ads · $${att}k</button></div></div>`}
// Cropped landscape strips distinguish the campaign stops without external assets.
const rkSky={
 u:"M0 36V23H9V13H20V30H26V8H34V4H37V8H44V26H50V16H61V31H68V10H76V1H78V10H87V21H96V14H104V30H110V19H120V36Z",
 s:"M0 36V28L12 18L24 28V32H30V23L45 12L60 23V30H68V26L79 17L90 26V29H97V21L108 13L120 21V36Z",
 r:"M0 36V26Q20 7 43 24L54 26V18L66 10L78 18V25H81V13Q85 6 89 13V23Q109 13 120 18V36Z"
};
const rkLight={
 u:"M12 16h2m1 0h2M12 21h2M29 12h3m4 0h3M29 17h3M36 21h3M53 20h3M71 14h3m5 0h4M71 19h3M79 25h4M99 18h2M113 23h3",
 s:"M9 29h2m3 0h2M35 25h4m11 0h4M77 27h4M101 24h3m6 0h3",
 r:"M5 28q16 -6 31 0M16 31q10 -3 23 1M62 21h8M95 28q13 -5 22 -4"
};
function rkTerrain(d){
 const s=d.s;if(!s)return "";
 const full=G.cap<1;
 return `<section class="trail-map" aria-label="Campaign trail">
 <div class="trail-label"><strong>Campaign trail</strong><span>Ground game ${f1(s.gnd)} / 100 · ${G.cap} slots left</span></div>
 <div class="trail-stops">${RKT.map(([k,l])=>{
  const n=trailForecast(s,k),at=s.pr[k],pct=Math.round(at*100),max=n.ground===s.gnd&&at===n.presence;
  return `<div class="trail-stop">
   <div class="trail-label"><strong>${l}</strong><span>${pct}%</span></div>
   <svg aria-hidden="true" viewBox="0 0 120 36" preserveAspectRatio="none"><path d="${rkSky[k]}"/><path d="${rkLight[k]}" fill="none" stroke="#ffdda1" stroke-width="2"/></svg>
   <div class="trail-meter"><i style="width:${pct}%"></i></div>
   <div class="trail-pair">
   <button class="s" onclick="appear('${k}')" ${full?"disabled":""}>Visit <span>→ ${Math.round(Math.min(1,at+.4)*100)}%</span></button>
   <button class="s" onclick="trailShift('${k}')" ${full||max?"disabled":""}>Canvass <span>→ ${Math.round(n.presence*100)}% · +${f1(n.ground-s.gnd)} ground</span></button>
   </div></div>`
 }).join("")}</div>
 <p>${full?"Schedule full. ":""}Each stop costs one slot. Visits build recognition but risk a gaffe. Canvassing builds organization. Local coverage fades each quarter.</p></section>`
}
function rkC(d){
 const {C}=d;if(!d.inR)return rkOut(d);
 const pst=d.primary?[d.me,...d.riv].sort((a,b)=>(d.pst[b.id]||0)-(d.pst[a.id]||0)):null;
 const ladder=pst?`<ol class="rk-lad" aria-label="Primary standing">${pst.map((c,i)=>`<li class="${c===d.me?"you":""}"><span class="rk-rank">${i+1}</span>${rkFace(c,30)}<b>${esc(c.nm)}</b><span class="rk-bar"><i style="width:${cl(d.pst[c.id]||0,0,100)}%"></i></span><em>${rkPct(d.pst[c.id])}</em></li>`).join("")}</ol>`:"";
 const opps=d.pr?"":`<div class="rk-duel">${[d.me,...d.riv].map(c=>`<div class="rk-duel-c ${c===d.me?"you":""}">${rkFace(c,56)}<b>${esc(c.nm)}</b><small>${c.aff==="I"||C.ind===c?"Independent":PN(c.p)}${c===d.me?" · you":""}</small><small class="rk-fine">${esc(rkCandInfo(d,c).wk)}</small></div>`).join("")}</div>`;
 const mv=rkMoves(d);
 const map=d.pres?`<h3 class="rk-h">${d.primary?"General-election map if your party nominates you":"The electoral map"} <small>${d.C.ind?"your decided-voter share":"your party’s state polling"}${d.primary?" · a party projection":""}</small></h3>${rkTiles(d)}${rkStatePanel(d)}`:"";
 return`<div class="rk-terrain">
  <section class="rk-stage"><header><div><small>${esc(rkRaceName(C))}${d.pr?" · "+PN(d.me.p)+" nomination":""}</small><h2>${d.primary?"The nomination":d.pres?"The electoral map":"Where the votes are"}</h2></div>${rkStandH(d,1)}</header>
   ${d.primary?ladder:d.pres?"":opps}${map}
   ${rkTerrain(d)}
   <div class="rk-two">${rkTrend(d,100)}<p class="m">${rkWhy(d)}</p></div></section>
  <aside class="rk-dispatch" id="campaign"><header><small>Dispatch · ${esc(qlab(G.n.q))}</small>${rkWallet()}</header>
   ${rkTrack(d)}
   <div class="rk-dgroup">${["Money","Time"].map(g=>`<h3 class="rk-h">${g==="Money"?"Spend":"Spend time"}</h3>${mv.filter(m=>m.grp===g).map(m=>`<div class="rk-mv"><span><b>${esc(m.t)}</b><small>${m.d}</small></span><span class="rk-mv-b">${m.tiers?m.tiers.map(x=>rkBtn(x)).join(""):rkBtn({lab:"Do it",act:m.act,off:m.off,why:m.why})}</span></div>`).join("")}`).join("")}</div>
   <h3 class="rk-h">Endorsements <small>${f1(d.s?d.s.end:0)} points banked</small></h3>${rkEndBlock(d)}
   ${rkGaps(d,3)}
  </aside></div>`}
