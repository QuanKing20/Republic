// ===== Elections: race operations views (CH54, preview) =====
// Three optional compositions for the Elections tab. Off by default (Settings > Display > Elections screen (preview),
// ST.elx: 0 original, 1 A, 2 B, 3 C; ?elx=N in the address bar selects one for a single session). Everything here only
// READS the live model and calls the same handlers as the shipped tab (fund, adBuy, fieldBuy, appear, outreach,
// prepDebate, askEnd, jumpCamp): no people are created, rnd() is never called and G is never written while drawing.
//   A  "Race board"   - a quarter-by-quarter track, then standing / field / moves as three working columns.
//   B  "Ballot paper" - the race laid out as the ballot the voter holds, with the campaign office beside it.
//   C  "Terrain desk" - the race by where the votes are: the state map in a presidential year, city / suburb / rural
//                       coverage otherwise, with the nomination ladder when a primary is live.
// The shipped screen stays the shipped screen: turning the setting off returns to it in one render.
const RKN=["Original","A · Race board","B · Ballot paper","C · Terrain desk"];
let RKU=0;
function rkUrl(){if(RKU)return;RKU=1;try{if(typeof location!=="undefined"&&location.search){const v=new URLSearchParams(location.search).get("elx");if(v!=null&&/^[0123]$/.test(v))ST.elx=+v}}catch(e){}}
const rkOn=()=>{if(typeof ST==="undefined")return 0;rkUrl();return ST.elx>0&&ST.elx<=3?ST.elx|0:0};
function rkPick(orig){const v=rkOn();return v?()=>rkRoot(v):orig}

// ---------- the facts every composition shares (read-only) ----------
const rkPct=v=>Number.isFinite(v)?f1(v)+"%":"—";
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
 return{C,me,pr,inR,pe,pres,p,gp,s,sh,opp,riv,pst,pwhy,known,ph:rkPhase(C),
  lead:pres?(gp.ev>=270):C.ind?sh>=100*Math.max(...Object.entries(p.V).filter(([k])=>k!==(pe?"I":me.p)).map(([,v])=>v)):sh>=50,
  tr:theme(),A:t=>adAmt(C,t,"nat")}}
// The moves a campaign can make this quarter, with their real price. One list, three presentations.
function rkMoves(d){
 const {C,s}=d,out=[],cash=G.cash,cap=G.cap,add=(o)=>out.push(o),slotWhy=cap<1?"No schedule slot is left this quarter.":"";
 add({k:"fund",grp:"Money",t:"Fundraise",d:"A slot of calls and dinners; raises campaign funds.",price:"1 slot",act:"fund()",off:cap<1,why:slotWhy});
 for(const [k,t0,dsc] of [["rec","Record ads","Build favorability on your record; exposure fades each quarter."],["att","Contrast ads",`Hit ${d.opp?esc(d.opp.nm.split(" ").slice(-1)[0]):"your opponent"}’s weak point; it backfires if there is none.`],["fld","Field organization","Canvassers and phone banks; turnout."]]){
  const row=[0,1,2].map(t=>({lab:"$"+d.A(t)+"k",act:k==="fld"?`fieldBuy(${t})`:`adBuy('${k}',${t})`,off:cash<d.A(t),why:cash<d.A(t)?`You have $${Math.round(cash)}k in hand.`:""}));
  add({k,grp:"Money",t:t0,d:dsc,price:"money",tiers:row})}
 if(s){const pr=s.pr||{u:0,s:0,r:0};
  add({k:"app",grp:"Time",t:"Appearances",d:"A day on the trail; builds recognition where you go.",price:"1 slot",tiers:["u","s","r"].map(b=>({lab:(b==="u"?"City":b==="s"?"Suburbs":"Rural")+" "+Math.round((pr[b]||0)*100)+"%",act:`appear('${b}')`,off:cap<1,why:slotWhy}))});
  add({k:"town",grp:"Time",t:"Town halls",d:"Listen to voters; standing, and what they care about.",price:"1 slot",act:"outreach()",off:cap<1,why:slotWhy});
  add({k:"debate",grp:"Time",t:"Debate preparation",d:`${s.prep}/2 sessions done.`,price:"1 slot each",act:"prepDebate()",off:cap<1||s.prep>=2,why:s.prep>=2?"Your team says you are as ready as you can be.":slotWhy})}
 return out}
function rkEnds(d){try{return endTargets().slice(0,4).map(t=>{const m=who(t.id);return{t,m,line:m?relLbl(m)+" · "+(endYes(m)?"would say yes":"unlikely to say yes yet"):""}})}catch(e){return[]}}
const rkEndRow=e=>`<div class="rk-end"><span><b>${esc(e.t.nm)}</b><small>${esc(e.t.t)}${e.line?" · "+esc(e.line):""}</small></span><button class="s" onclick="askEnd(${e.t.id})" data-t="Endorsements add standing with a political network.">Ask</button></div>`;
const rkBtn=(x,cls="s")=>`<button class="${cls}" onclick="${x.act}" ${x.off?`disabled title="${esc(x.why)}"`:""}>${esc(x.lab)}</button>`;
function rkFace(c,sz){return c?portrait(c,sz):""}
function rkCandInfo(d,c){const w=weak(d.C,c),st=strengths(d.C,c);
 return{st:st.length?"Strengths: "+st.join(", "):"",wk:d.known?(w[1]?"Weak point: "+w[1]:"No obvious weakness"):"Weak point unknown (town halls or a pollster reveal it)"}}
function rkJob(c){return[c.job||"",c.st&&c.st!=G.home?c.st:"",(c.hi||0)>=2?"statewide figure":(c.yrs||0)>0?c.yrs+(c.yrs==1?" year":" years")+" in office":"political newcomer"].filter(Boolean).join(" · ")}
const rkRaceName=C=>`${C.yr} ${KN[C.k]||"race"}`;
// The no-race state: facts the player can act on (filing window, the offices open to them and what is missing).
function rkNone(v){
 const nx=NEXTY(),opts=runOpts(nx).filter(o=>o[0]!=="none"),fl=typeof filingLeft==="function"?filingLeft():null,nr=G.me.nr&&G.me.nr.yr===nx;
 const msgT=nr?`You decided to sit out the ${nx} election. That stands until the election is over.`:fl!=null&&fl>=0?`Filing for ${nx} stays open for ${fl} more quarter${fl===1?"":"s"}.`:`You are not on the ballot this cycle. Build your record and relationships.`;
 const rows=opts.map(([k,l,miss])=>`<div class="rk-open${miss?" lock":""}"><span><b>${esc(l)}</b><small>${miss&&miss.length?"Still needed: "+miss.map(x=>esc(x.t)).join("; "):"You meet the requirements today."}</small></span><span class="rk-tag ${miss?"":"go"}">${miss?"not yet":"open"}</span></div>`).join("");
 return`<div class="rk-none"><section class="rk-pane"><header><small>No race this cycle · ${nx}</small><h2>${esc(msgT)}</h2></header>${rows?`<div class="rk-opens">${rows}</div>`:""}<p><button onclick="fund()" ${G.cap<1?'disabled title="No schedule slot is left this quarter."':""}>Fundraise <small>(a slot)</small></button></p></section><div class="rk-none-cd">${officialH()}${grPetitionH()}${cdView()}</div><aside class="rk-pane">${ladderH()}${recordH()}${lastH()}</aside></div>`}

// ---------- shared chrome ----------
function rkFrame(v,body){
 return`<div class="rkv rkv-${"abc"[v-1]}" data-rk="${v}"><div class="rk-switch" role="group" aria-label="Elections layout">${[1,2,3].map(i=>`<button class="${i===v?"on":""}" aria-pressed="${i===v}" onclick="stSet('elx',${i})">${esc(RKN[i])}</button>`).join("")}<button onclick="stSet('elx',0)" data-t="Return to the shipped Elections screen">Original</button></div>${body}</div>`}
function rkRoot(v){
 const d=rkData();if(!d)return rkFrame(v,rkNone(v));
 const body=[rkA,rkB,rkC][v-1](d);return rkFrame(v,(G.en&&G.en.mine&&G.en.yr===d.C.yr?officialH():"")+body)}

// The race's result when it is over for the player: the same wording as the shipped tab.
function rkOut(d){const C=d.C;return`<section class="rk-pane rk-out"><header><small>${esc(rkRaceName(C))}</small><h2>${C.out==="primary"?"You lost the primary.":"You are not on the November ballot."}</h2></header><p class="m">${C.nom[d.me.p]?esc(C.nom[d.me.p].nm)+" carries your party.":"The race goes on without you."}</p>${ladderH()}${recordH()}</section>`}
function rkTrend(d,h){const C=d.C;if(C.ind||!(C.hist&&C.hist.length>1))return"";return lineChart([{n:"Polling",c:"var(--br)",d:C.hist.map(x=>d.me.p=="D"?x[1]:100-x[1])}],{min:30,max:70,h:h||120,labels:C.hist.map(x=>qlab(x[0])),title:"Polling trend"})}
function rkBigPoll(d){const C=d.C;
 return d.pres?`<b class="rk-num">${d.gp.ev}<i> EV</i></b><small>${d.gp.tossups} EV in toss-up states · 270 to win</small>`
 :`<b class="rk-num">${rkPct(d.sh)}</b><small>${C.ind?"Three-way model, not a published poll":`±${f1(d.p.moe)} points · two-party vote`}</small>`}
function rkWhy(d){const C=d.C,mv=(C.mv||[]).map(m=>`${esc(m[0])} ${m[1]>0?"+":""}${f1(m[1])}`).join(" · ");
 return`${!C.ind?(mv?`Since last quarter: ${mv}.`:"Little has moved since last quarter."):""} ${C.ind?"See Poll Watch for all candidates and undecided voters.":esc(why((C.k=="pres"?shareOf(C,{st:G.home,dl:G.S[G.home].lean,poll:1}):d.p).P,d.me.p=="D"?1:-1))}`}
const rkTrack=d=>{const q=G.n.q,ph=d.ph;return`<ol class="rk-track" aria-label="Race calendar">${ph.steps.map((s,i)=>`<li class="${i<ph.cur?"dn":i===ph.cur?"on":""}"><span class="rk-dot"></span><b>${s[0]}</b><small>${i===0?"now":qlab(s[1])}</small></li>`).join("")}</ol>`};
const rkSlots=()=>{const m=slotMax();return`<span class="rk-pips" role="img" aria-label="${G.cap} of ${m} schedule slots left">${Array.from({length:m},(_,i)=>`<i class="${i<G.cap?"on":""}"></i>`).join("")}</span>`};
const rkWallet=()=>`<div class="rk-wallet"><span><small>Campaign funds</small><b>${esc(hqMoney(G.cash))}</b></span><span><small>Schedule</small>${rkSlots()}</span></div>`;

// ================= A · Race board =================
function rkField(d){
 const rows=(d.pr&&d.inR&&!d.pe?[d.me,...d.riv]:d.riv).slice().sort((a,b)=>(d.pst[b.id]||0)-(d.pst[a.id]||0));
 const head=d.pr?"Standing in the party":"Candidate";
 return`<table class="rk-tbl"><thead><tr><th scope="col">${esc(head)}</th><th scope="col">Party</th><th scope="col" class="r">${d.pr?"Primary":"Role"}</th></tr></thead><tbody>${rows.map(c=>{const you=c===d.me,i=rkCandInfo(d,c);
  return`<tr class="${you?"you":""}"><td><span class="rk-who">${rkFace(c,34)}<span><button class="lnk" onclick="openPro(${c.id})"><b>${esc(c.nm)}</b></button>${you?" <small>(you)</small>":d.C.seat===c?" <small>incumbent</small>":""}<small>${esc(rkJob(c))}</small>${you?"":`<small class="rk-fine">${esc(i.wk)}</small>`}</span></span></td><td>${pb2(c.p)}</td><td class="r">${d.pr&&Number.isFinite(d.pst[c.id])?`<b>${rkPct(d.pst[c.id])}</b><span class="rk-bar"><i style="width:${cl(d.pst[c.id],0,100)}%"></i></span>`:`<small>${you?"you":d.C.seat===c?"incumbent":"challenger"}</small>`}</td></tr>`}).join("")}</tbody></table>`}
function rkMoveRows(d){return rkMoves(d).map(m=>`<div class="rk-mv"><span><b>${esc(m.t)}</b><small>${m.d}</small></span><span class="rk-mv-b"><small class="rk-price">${esc(m.price)}</small>${m.tiers?m.tiers.map(x=>rkBtn(x)).join(""):rkBtn({lab:m.t==="Fundraise"?"Raise money":m.t==="Town halls"?"Hold":m.t==="Debate preparation"?"Prepare":"Go",act:m.act,off:m.off,why:m.why})}</span></div>`).join("")}
function rkBattle(d){if(!d.pres)return"";return`<h3 class="rk-h">Battleground states <small>${d.C.ind?"your decided-voter share":"your party’s polling"}</small></h3>${d.gp.close.map(x=>`<div class="rk-mv"><span><b>${esc(sn(x[0]))}</b><small>${f1(d.C.ind?x[1]:d.me.p=="D"?x[1]:100-x[1])}% · ${G.S[x[0]]?ev(G.S[x[0]]):3} EV</small></span><span class="rk-mv-b"><button class="s" onclick="adBuy('rec',1,'${x[0]}')">Ads $${adAmt(d.C,1,x[0])}k</button><button class="s" onclick="adBuy('att',0,'${x[0]}')">Attack $${adAmt(d.C,0,x[0])}k</button></span></div>`).join("")}`}
function rkA(d){
 const {C}=d;if(!d.inR)return rkOut(d);
 const ph=d.ph;
 return`<header class="rk-bar-head"><div><small>${esc(rkRaceName(C))}${d.pr?" · "+PN(d.me.p)+" nomination":""}</small><h2>${d.pr?"Win the nomination":"Win the general election"}</h2></div><div class="rk-bar-left"><b>${ph.left}</b><small>quarter${ph.left===1?"":"s"} to ${ph.target}</small></div>${rkWallet()}</header>
 ${rkTrack(d)}
 <div class="rk-board">
  <section class="rk-pane rk-stand"><h3 class="rk-h">Where you stand</h3><div class="rk-poll ${d.lead?"ahead":"behind"}">${rkBigPoll(d)}<span class="rk-verdict">${d.pr?"If you win the nomination":d.lead?"Ahead":"Behind"}</span></div>${rkTrend(d,110)}<p class="m rk-why">${rkWhy(d)}</p>
   ${d.pwhy&&d.pwhy.rows.length?`<h3 class="rk-h">Where the primary is decided</h3><p class="m rk-fine">Against ${esc(d.pwhy.lead.nm)}, the gain if you were level on each measure:</p>${d.pwhy.rows.map(r=>`<div class="rk-gap"><span><b>${esc(r.label)}</b><small>${esc(r.help)}</small></span><b class="up">+${f1(r.gain)}</b></div>`).join("")}`:""}</section>
  <section class="rk-pane rk-fieldp"><h3 class="rk-h">${d.pr&&!d.pe?"The field":"The field"}</h3>${rkField(d)}${C.prim&&C.prim[d.me.p]?`<h3 class="rk-h">${PN(d.me.p)} primary result</h3>${C.prim[d.me.p].rounds.map(r=>`<div class="rk-fine">${esc(r.n)}: ${r.res.map(x=>`${esc((who(x.id)||{nm:"?"}).nm)} ${f1(x.sh)}%`).join(" · ")}</div>`).join("")}`:""}${C.log.length?`<h3 class="rk-h">Campaign log</h3>${C.log.slice(0,5).map(l=>`<div class="rk-log"><small>${qlab(l.q)}</small> ${esc(l.t)}</div>`).join("")}`:""}</section>
  <section class="rk-pane rk-moves"><h3 class="rk-h">This quarter’s moves</h3>${rkMoveRows(d)}<h3 class="rk-h">Endorsements <small>${f1(d.s?d.s.end:0)} points banked</small></h3>${rkEnds(d).map(rkEndRow).join("")||`<p class="m rk-fine">No one else to ask right now.</p>`}${rkBattle(d)}<p class="m rk-fine">Your message: <b>${esc(d.tr.t)}</b> (${d.tr.kind=="delivered"?"you delivered it":d.tr.kind=="tried"?"you only tried":"nothing behind it"}).</p></section>
 </div>`}

// ================= B · Ballot paper =================
function rkB(d){
 const {C}=d;if(!d.inR)return rkOut(d);
 const field=d.pr?(d.pe?d.riv:(()=>{const L=C.hop[d.me.p].slice();return L})()):[C.nom.D,C.nom.R,C.ind].filter(Boolean);
 const share=c=>d.pr?d.pst[c.id]:(()=>{if(d.pres||!d.p)return NaN;if(!C.ind)return c.p===d.me.p?d.sh:100-d.sh;const V=d.p.V;return 100*(V[c===C.ind?"I":c.p]||0)})();
 const sorted=field.slice().sort((a,b)=>(share(b)||0)-(share(a)||0));
 const mx=Math.max(1,...sorted.map(c=>share(c)||0));
 const ballot=sorted.map(c=>{const you=c===d.me,v=share(c),i=rkCandInfo(d,c),mark=Number.isFinite(v)&&v>=mx-1e-9;
  return`<li class="rk-cand${you?" you":""}"><span class="rk-oval${mark?" lead":""}" aria-hidden="true"></span>${rkFace(c,44)}<span class="rk-cand-t"><button class="lnk" onclick="openPro(${c.id})"><b>${esc(c.nm)}</b></button><small>${c.aff==="I"||C.ind===c?"Independent":PN(c.p)}${you?" · you":d.C.seat===c?" · incumbent":""}</small><small>${esc(rkJob(c))}</small>${you?"":`<small class="rk-fine">${esc(i.st?i.st+". ":"")}${esc(i.wk)}.</small>`}</span><span class="rk-cand-n">${Number.isFinite(v)?`<b>${rkPct(v)}</b><span class="rk-bar"><i style="width:${cl(v/mx*100,0,100)}%"></i></span>`:`<small>—</small>`}</span></li>`}).join("");
 return`<div class="rk-ballot-wrap">
  <article class="rk-ballot" aria-label="The ballot">
   <header><small>Official ballot · ${esc(rkRaceName(C))}${d.pr?" · "+PN(d.me.p)+" primary":""}</small><h2>${esc(KN[C.k]||"Race")}</h2><p>${d.pr?"Mark one. The nomination is settled before the autumn, so this standing, not the general-election poll, is the one to move.":"Vote for one. Polls carry a margin of error and cannot see turnout or late deciders."}</p></header>
   ${d.pres?`<div class="rk-ev"><b>${d.gp.ev}</b> electoral votes projected for your party · <b>${d.gp.tossups}</b> EV in toss-up states · 270 to win</div>`:""}
   <ol class="rk-cands">${ballot||`<li class="rk-cand"><span class="rk-cand-t"><small>No named opponent yet; the field settles after the primary.</small></span></li>`}</ol>
   <footer><div class="rk-ballot-read"><small>${d.pr?"Your standing":"Your polling"}</small><b>${d.pr&&Number.isFinite(d.pst[d.me.id])?rkPct(d.pst[d.me.id]):rkBigPollText(d)}</b>${d.pr&&!d.riv.length?`<small> unopposed so far; no other candidate has filed</small>`:""}</div>${rkTrend(d,96)}<p class="m">${rkWhy(d)}</p></footer>
  </article>
  <aside class="rk-office" aria-label="Campaign office"><header><small>Campaign office · ${esc(qlab(G.n.q))}</small><h3>${d.ph.left} quarter${d.ph.left===1?"":"s"} to ${d.ph.target}</h3>${rkTrack(d)}${rkWallet()}</header>
   <div class="rk-todo">${rkMoves(d).map((m,i)=>`<div class="rk-item"><span class="rk-box" aria-hidden="true"></span><div><b>${esc(m.t)}</b> <small class="rk-price">${esc(m.price)}</small><p>${m.d}</p><div class="rk-mv-b">${m.tiers?m.tiers.map(x=>rkBtn(x)).join(""):rkBtn({lab:"Do it",act:m.act,off:m.off,why:m.why})}</div></div></div>`).join("")}</div>
   ${d.pwhy&&d.pwhy.rows.length?`<h3 class="rk-h">Where the primary is decided</h3>${d.pwhy.rows.map(r=>`<div class="rk-gap"><span><b>${esc(r.label)}</b><small>${esc(r.help)}</small></span><b class="up">+${f1(r.gain)}</b></div>`).join("")}`:""}
   <h3 class="rk-h">Endorsements</h3>${rkEnds(d).map(rkEndRow).join("")||`<p class="m rk-fine">No one else to ask right now.</p>`}${rkBattle(d)}</aside></div>`}
function rkBigPollText(d){return d.pres?d.gp.ev+" EV":rkPct(d.sh)}

// ================= C · Terrain desk =================
const RKT=[["u","City precincts"],["s","Suburbs"],["r","Rural areas"]];
// State tiles (the same equal-area layout the national screens use) coloured by this campaign's own polling.
function rkTiles(d){
 const rows=typeof NVT_ROWS!=="undefined"?NVT_ROWS:null;if(!rows)return"";
 const cls={},closeIds=new Set(d.gp.close.map(x=>x[0])),myD=d.me.p==="D";
 const polls={};for(const id of Object.keys(G.S)){const x=pollOf(d.C,{st:id,dl:G.S[id].lean}).sh;polls[id]=x}
 const cell=id=>{const s=G.S[id];if(!s)return"";const sh=myD?polls[id]:100-polls[id],win=sh>50,mg=sh-50;
  return`<button class="rk-tile ${win?"w":"l"}${closeIds.has(id)?" bg":""}" style="--a:${(Math.min(1,Math.abs(mg)/12)*.75+.2).toFixed(2)}" onclick="adBuy('rec',1,'${id}')" data-t="${esc(sn(id))}: ${f1(sh)}% for your party · ${ev(s)} EV. Click to buy ads here ($${adAmt(d.C,1,id)}k)." aria-label="${esc(sn(id))}, ${f1(sh)} percent, ${ev(s)} electoral votes, buy record ads">${id}<small>${ev(s)}</small></button>`};
 return`<div class="rk-tiles" role="group" aria-label="State polling map">${rows.map((r,y)=>Object.entries(r).map(([id,x])=>`<span style="grid-row:${y+1};grid-column:${x+1}">${cell(id)}</span>`).join("")).join("")}</div><p class="rk-fine rk-key"><i class="w"></i> your party ahead <i class="l"></i> behind <i class="bg"></i> within five points. Intensity is the size of the lead.</p>`}
function rkTerrain(d){const s=d.s;if(!s)return"";const A=d.A;
 return`<div class="rk-terr">${RKT.map(([k,l])=>{const c=Math.round((s.pr&&s.pr[k]||0)*100);return`<div class="rk-terr-c"><small>${l}</small><b>${c}%</b><span class="rk-bar"><i style="width:${c}%"></i></span><small class="rk-fine">trail coverage</small><button class="s" onclick="appear('${k}')" ${G.cap<1?'disabled title="No schedule slot is left this quarter."':""}>Campaign here · 1 slot</button></div>`}).join("")}</div>`}
function rkC(d){
 const {C}=d;if(!d.inR)return rkOut(d);
 const pst=d.pr&&!d.pe?(d.me&&[d.me,...d.riv].sort((a,b)=>(d.pst[b.id]||0)-(d.pst[a.id]||0))):null;
 const ladder=pst?`<ol class="rk-lad">${pst.map((c,i)=>`<li class="${c===d.me?"you":""}"><span class="rk-rank">${i+1}</span>${rkFace(c,30)}<b>${esc(c.nm)}</b><span class="rk-bar"><i style="width:${cl(d.pst[c.id]||0,0,100)}%"></i></span><em>${rkPct(d.pst[c.id])}</em></li>`).join("")}</ol>`:"";
 const opps=d.pr?"":`<div class="rk-duel">${[d.me,...d.riv].map(c=>`<div class="rk-duel-c ${c===d.me?"you":""}">${rkFace(c,56)}<b>${esc(c.nm)}</b><small>${c.aff==="I"||C.ind===c?"Independent":PN(c.p)}${c===d.me?" · you":""}</small><small class="rk-fine">${esc(rkCandInfo(d,c).wk)}</small></div>`).join("")}</div>`;
 const mv=rkMoves(d).filter(m=>!["app"].includes(m.k));
 return`<div class="rk-terrain">
  <section class="rk-stage"><header><div><small>${esc(rkRaceName(C))}${d.pr?" · "+PN(d.me.p)+" nomination":""}</small><h2>${d.pres?"The electoral map":d.pr?"The nomination":"Where the votes are"}</h2></div><div class="rk-poll ${d.lead?"ahead":"behind"}">${rkBigPoll(d)}</div></header>
   ${d.pres?rkTiles(d):d.pr?ladder:opps}
   <h3 class="rk-h">${d.pres?"On the trail":"Trail coverage by area"}</h3>${rkTerrain(d)}
   <div class="rk-two">${rkTrend(d,100)}<p class="m">${rkWhy(d)}</p></div></section>
  <aside class="rk-dispatch"><header><small>Dispatch · ${esc(qlab(G.n.q))}</small>${rkWallet()}</header>
   ${rkTrack(d)}
   <div class="rk-dgroup">${["Money","Time"].map(g=>`<h3 class="rk-h">${g==="Money"?"Spend":"Spend time"}</h3>${mv.filter(m=>m.grp===g).map(m=>`<div class="rk-mv"><span><b>${esc(m.t)}</b><small>${m.d}</small></span><span class="rk-mv-b">${m.tiers?m.tiers.map(x=>rkBtn(x)).join(""):rkBtn({lab:"Do it",act:m.act,off:m.off,why:m.why})}</span></div>`).join("")}`).join("")}</div>
   <h3 class="rk-h">Endorsements</h3>${rkEnds(d).map(rkEndRow).join("")||`<p class="m rk-fine">No one else to ask right now.</p>`}
   ${d.pwhy&&d.pwhy.rows.length?`<h3 class="rk-h">Where the primary is decided</h3>${d.pwhy.rows.slice(0,3).map(r=>`<div class="rk-gap"><span><b>${esc(r.label)}</b><small>${esc(r.help)}</small></span><b class="up">+${f1(r.gain)}</b></div>`).join("")}`:""}
  </aside></div>`}
