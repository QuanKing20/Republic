"use strict";
// Milestone 7 screens: the Oval Office / governor's mansion hero, the Executive tab (cabinet, orders, budget, crises) and the Courts tab.
const STAG={scandal:"Scandal",lead:"Leadership fight",rival:"Rivalry",probe:"Investigation",case:"In court"};
function sceneSvg(l){const gold="#c9a24e";
 if(l=="F")return`<svg class="scene" viewBox="0 0 900 150" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="ow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e2a3e"/><stop offset="1" stop-color="#0d131c"/></linearGradient><linearGradient id="wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1d88e" stop-opacity=".95"/><stop offset="1" stop-color="#b98c3c" stop-opacity=".35"/></linearGradient></defs>
 <rect width="900" height="150" fill="url(#ow)"/><path d="M0 120Q450 70 900 120V150H0z" fill="#101823"/><ellipse cx="450" cy="134" rx="330" ry="17" fill="#18253a" stroke="${gold}" stroke-width="1.5"/><circle cx="450" cy="134" r="11" fill="none" stroke="${gold}" stroke-width="1"/>
 ${[250,350,450,550,650].map(x=>`<path d="M${x-26} 90V26a26 26 0 0 1 52 0V90z" fill="url(#wl)"/><path d="M${x} 0V90M${x-26} 52H${x+26}" stroke="#0d131c" stroke-width="2"/>`).join("")}
 <path d="M100 18V128M800 18V128" stroke="#8a7a52" stroke-width="3"/><rect x="100" y="22" width="76" height="44" fill="#c9433f"/><rect x="100" y="22" width="30" height="24" fill="#26407a"/>${[0,1,2,3].map(i=>`<rect x="100" y="${30+i*9}" width="76" height="3.5" fill="#f1e8d2"/>`).join("")}
 <rect x="724" y="22" width="76" height="44" fill="#c9433f"/><rect x="770" y="22" width="30" height="24" fill="#26407a"/>${[0,1,2,3].map(i=>`<rect x="724" y="${30+i*9}" width="76" height="3.5" fill="#f1e8d2"/>`).join("")}
 <rect x="372" y="86" width="156" height="34" rx="3" fill="#3c2a1c" stroke="#5a4129"/><rect x="380" y="120" width="10" height="16" fill="#2c1e13"/><rect x="510" y="120" width="10" height="16" fill="#2c1e13"/><rect x="418" y="64" width="64" height="30" rx="14" fill="#1a1612"/><rect x="394" y="80" width="26" height="6" fill="#d7caa2"/></svg>`;
 return`<svg class="scene" viewBox="0 0 900 150" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34241a"/><stop offset="1" stop-color="#17100b"/></linearGradient><radialGradient id="fg" cx=".5" cy=".7" r=".6"><stop offset="0" stop-color="#ffb760"/><stop offset="1" stop-color="#ffb760" stop-opacity="0"/></radialGradient></defs>
 <rect width="900" height="150" fill="url(#gw)"/>${Array.from({length:30},(_,i)=>`<path d="M${i*30+8} 0V150" stroke="#0004" stroke-width="1"/>`).join("")}<rect y="124" width="900" height="26" fill="#120c08"/>
 <rect x="360" y="40" width="180" height="84" fill="#5b4a3a" stroke="#2a2018"/><rect x="384" y="62" width="132" height="62" fill="#0e0907"/><ellipse cx="450" cy="116" rx="70" ry="38" fill="url(#fg)"/><path d="M420 124q30-42 60 0z" fill="#e08a3a" opacity=".85"/><rect x="354" y="34" width="192" height="10" fill="#6d5944"/>
 <rect x="150" y="20" width="62" height="78" fill="#241913" stroke="${gold}" stroke-width="2"/><path d="M168 76q13-30 26 0z" fill="#5d7ab3"/><circle cx="181" cy="52" r="9" fill="#cfa98a"/><rect x="690" y="20" width="62" height="78" fill="#241913" stroke="${gold}" stroke-width="2"/><circle cx="721" cy="52" r="9" fill="#bf9a7c"/><path d="M702 76q19-26 38 0z" fill="#7b5f3c"/>
 <path d="M96 14V128M804 14V128" stroke="#8a7a52" stroke-width="3"/><path d="M96 20h56v50H96z" fill="#1f3b7a"/><circle cx="124" cy="45" r="11" fill="${gold}"/><path d="M804 20h56v50h-56z" fill="#1f3b7a" transform="translate(-56 0)"/>
 <rect x="268" y="96" width="150" height="26" rx="3" fill="#4a3322" stroke="#6a4d33"/><rect x="274" y="122" width="9" height="16" fill="#2b1d12"/><rect x="404" y="122" width="9" height="16" fill="#2b1d12"/><path d="M330 96V80M318 80h24l-4 -14h-16z" stroke="${gold}" fill="#f1d88e" stroke-width="1.5"/></svg>`}
// ---- Executive tab
let XSEL="edu";const lvName=l=>l=="F"?"Federal government":`State of ${sn(G.home)}`;
const mtr=(v,lo,hi)=>`<span class="mtr ${v<lo?"lo":v<hi?"md":""}"><span class="mt"><i style="width:${cl(v,0,100)}%"></i></span>${Math.round(v)}</span>`;
// The cabinet wall: one tile per department. The secretary's portrait and the performance ring are the
// instruments; the tile carries only the facts a president needs to judge the department. Presentation only:
// it reads agency state and reuses the real dismiss handler.
function cabWallH(l,mine){
 return `<div class="cab-wall">${ags(l).map(a=>{const h=headOf(a),nm=agNm(l,a.id).replace("State Department","Dept.").replace("Department","Dept."),role=AGT[l][a.id];
  return `<article class="cab-tile${h?"":" acting"}">
   <div class="cab-face">${h?`<button class="lnk" onclick="openPro(${h.id})" aria-label="Open ${esc(h.nm)}’s profile">${portrait(h,88,"priority")}</button>`:`<span class="cab-vacant" aria-hidden="true">?</span>`}</div>
   <div class="cab-id"><small class="cab-agency">${esc(nm)}</small>${h?`<button class="lnk cab-name" onclick="openPro(${h.id})">${esc(h.nm)}</button> ${PB(h.p)}<small>${esc(role)} · ${h.cmp>.68?"highly capable":h.cmp<.45?"inexperienced":"capable"} · ${h.int>.65?"clean record":h.int<.4?"ethics questions":"ordinary record"}</small>`:`<small class="cab-acting">Acting head only: no confirmed ${esc(role.toLowerCase())}.</small>`}</div>
   <div class="cab-instruments">${rpRingH(a.perf,58)}<div class="cab-bars">${rpBarH(a.stf,"Staffing")}${rpBarH(a.mor,"Morale")}</div></div>
   <div class="cab-foot"><small>Budget ${a.bud>=1?"+":""}${Math.round((a.bud-1)*100)}% · backlog ${Math.round(a.bk*12)}${a.ov>.5?" · court setbacks":""}</small>${mine&&h?`<button class="s" onclick="xFire('${l}','${a.id}')">Replace</button>`:""}</div>
  </article>`}).join("")}</div>`}
function xFire(l,id){const a=agOf(l,id),h=headOf(a);if(!h)return;if(!exCan(l,"Dismissing an official"))return;if(!confirmAsk(`Dismiss ${h.nm}? ${h.nm} will remember it.`))return;news(`${chN(l)} dismisses ${h.nm}`,`${AGT[l][id]} ${h.nm} was removed from ${agNm(l,id)}.`);vacate(l,a,"dismissed","you replaced them");msg=`${h.nm} dismissed.`;render()}
const confirmAsk=t=>typeof window!="undefined"&&typeof window.confirm=="function"?window.confirm(t):true;
function nomH(l){const N=G.ex.nom.filter(n=>n.l==l&&n.st=="pick"&&!n.jud);if(!N.length)return"";
 return`<div class="c"><h3>${ic("people",14)} Cabinet desk: nominees awaiting your choice</h3><p class="m" style="margin:0 0 6px">The ${upN(l)} must confirm each nominee. “Outlook” is how the chamber would vote today.</p>${N.map(n=>`<div class="n"><b>${esc(AGT[l][n.ag])}</b>${n.cands.map((m,i)=>{const r=n.proj[i];return`<div class="cand">${portrait(m,48)}<div><b>${esc(m.nm)}</b> ${PB(m.p)} <small class="m">${esc(m.job)}</small><br><small class="m">${m.cmp>.68?"highly capable":m.cmp<.45?"thin résumé":"capable"} · ${m.int>.65?"clean record":m.int<.4?"ethics questions":"ordinary record"} · ${m.ideo<-.55?"strongly liberal":m.ideo<-.2?"liberal":m.ideo<.2?"moderate":m.ideo<.55?"conservative":"strongly conservative"}${i==2?" · bipartisan pick":""}</small><br><small style="color:${r.ok?"var(--ok)":"var(--no)"}">Outlook ${r.y}–${r.n}: ${r.ok?"likely confirmed":"likely rejected"}</small></div><button class="${i?"s":""}" onclick="xNom(${n.id},${i})">Nominate</button></div>`}).join("")}</div>`).join("")}<button class="s" onclick="xNomAll('${l}')">Staff nominate for every vacancy</button></div>`}
function xNom(nid,i){const n=G.ex.nom.find(x=>x.id==nid);if(!n||!exCan(n.l,"Making a nomination"))return;const r=appoint(nid,i);msg=r;render()}
function xNomAll(l){if(!exCan(l,"Making nominations"))return;let k=0;for(const n of G.ex.nom.filter(n=>n.l==l&&n.st=="pick"&&!n.jud)){appoint(n.id,null);k++}msg=`Staff nominated for ${k} post${k>1?"s":""}.`;render()}
function ordCatH(l){const A=Object.keys(CATS),fx=(k,a)=>{const O=ORD[k],au=ordAuth(l,O.key(a),O.proc,O.doc),s=h0(),P=O.P(s,a);return{O,au,txt:P.map(p=>D(p,s)).join("; ")}};
 const card=(k,a,title,extra)=>{const f=fx(k,a),pc=Math.round(f.au.v*100),col=pc>=65?"var(--ok)":pc>=40?"var(--warn,#d3a24a)":"var(--no)";return`<div class="ordc"><h4>${esc(title)}</h4><small class="m">${esc(f.txt)}</small>${extra||""}<div class="au"><i style="width:${pc}%;background:${col}"></i></div><small class="m">Legal authority ${pc}%: ${esc(f.au.t)}${f.O.proc?"; issued through notice and comment":""}.</small><div style="margin-top:6px"><button class="s" onclick="xOrder('${k}',${a?`'${a}'`:"null"})">Sign (1 slot)</button></div></div>`};
 return`<div class="c"><h3>${ic("quill",14)} Executive orders</h3><p class="m" style="margin:0 0 4px">An order is only as strong as the law behind it. Statutes, an emergency declaration and a proper rulemaking all raise legal authority; past rulings can lower it.</p>
 <div class="ordc"><h4>Surge funding for…</h4><select id="osa" onchange="XSEL=this.value;render()">${A.map(a=>`<option value="${a}" ${XSEL==a?"selected":""}>${CATS[a]}</option>`).join("")}</select>${card("surge",XSEL,"Surge funding for "+CATS[XSEL]).replace('<div class="ordc">','<div>')}</div>
 ${card("permit",null,ORD.permit.nm())}${card("stand",null,ORD.stand.nm())}${card("wage",null,ORD.wage.nm())}${l=="F"?card("tariff",null,ORD.tariff.nm())+card("opentrade",null,ORD.opentrade.nm()):""}</div>`}
function ordsH(){const E=G.ex,l=exLv(),L=E.ord.filter(o=>o.st=="active"||G.n.q-(o.end||o.q)<16).slice().reverse().slice(0,10);if(!L.length)return`<div class="c"><h3>${ic("laws",14)} Orders in force</h3><p class="m">No executive orders are in force. Orders outlast the people who sign them until a court strikes them or a successor revokes them.</p></div>`;
 return`<div class="c"><h3>${ic("laws",14)} Orders in force and recent</h3>${L.map(o=>{const c=G.ct.cs.find(x=>x.ord==o.id&&x.st!="closed"),by=o.by?who(o.by):null;return`<div class="n"><b>${esc(o.nm)}</b> <span class="pill ${o.st=="active"?"good":o.st=="struck"||o.st=="limited"?"bad":""}">${{active:"in force",revoked:"revoked",struck:"struck down",limited:"partly struck",lapsed:"lapsed"}[o.st]||o.st}</span><br><small class="m">${o.l=="F"?"Federal":"State"} · ${qlab(o.q)} · ${by?esc(by.nm):"you"} · authority ${Math.round(o.au*100)}% (${esc(o.bs)})${c?` · <b>challenged: ${esc(c.nm)}</b>`:""}</small>${o.st=="active"&&l==o.l?`<div><button class="s" onclick="xRevoke(${o.id})">Revoke</button></div>`:""}</div>`}).join("")}</div>`}
function budFiscal(B){if(B.l=="F"){const F=G.F;let c=0;for(const id in G.S){const s=G.S[id];for(const k of BAREA)c+=s.pop*.5*Math.round(B.req[k]*.04*s.b[k])*(s.w/s.w0)/1000}const d=c/F.gdp*100;return`Washington’s side: these requests change federal grants by ${sg(Math.round(c))}B a year (${sg(+d.toFixed(2))}% of GDP). The deficit would go from ${f1(F.def)}% to ${f1(F.def+d)}% of GDP with debt at ${Math.round(F.dpt)}%; borrowing pushes mortgage rates up (term premium now ${f2(F.tpx)} pts). Tax laws, not this budget, change revenue.`}
 const h=G.S[G.home],c=BAREA.reduce((a,k)=>a+Math.round(B.req[k]*.04*h.b[k]),0);return`The state’s side: this changes spending by ${sg(c)} per person a year against revenue of $${Math.round(h.rv)} and spending of $${Math.round(h.tot)}; ${h.res<0?`the state carries $${-Math.round(h.res)} each in unpaid bills`:`the reserve holds $${Math.round(h.res)} each`}. If it runs dry the balanced-budget rule cuts programs (${f1(h.cutT*100)}% so far).`}
function budH(){const B=G.ex.bud,l=exLv();if(!l||!B||B.l!=l||B.st=="done"&&G.n.q%4!=2&&B.fy!=fyOf())return"";if(B.st=="done")return`<div class="c"><h3>${ic("coin",14)} Budget</h3><p class="m">The FY${B.fy} budget is settled.</p></div>`;const T=B.tally||bTally(),net=BAREA.reduce((a,k)=>a+B.req[k],0);
 return`<div class="c"><h3>${ic("coin",14)} FY${B.fy} budget desk</h3><p class="m" style="margin:0">Each step is about 4% of an area’s spending. ${net>2?"This asks for substantially more than revenue; expect deficit hawks to resist.":net<0?"A leaner budget will please deficit hawks and anger program defenders.":"A balanced proposal."}</p>
 <p class="brf ${net>2?"warn":"ok"}">${esc(budFiscal(B))}</p>
 ${BAREA.map(k=>`<div class="stp"><span style="width:110px">${esc(CATS[k])}</span><button class="s" onclick="bSet('${k}',-1)">−</button><b>${B.req[k]>0?"+":""}${B.req[k]*4}%</b><button class="s" onclick="bSet('${k}',1)">+</button></div>`).join("")}
 <div class="vt" style="margin-top:8px">${Object.keys(T.ch).map(ch=>`<span>${CHN[ch]}</span><b class="${T.ch[ch].ok?"n2":"y"}">${T.ch[ch].y}–${T.ch[ch].n} ${T.ch[ch].ok?"passes":"fails"}</b>`).join("")}</div>
 ${B.st=="talks"?`<p class="why"><b>Their price:</b></p>${B.dem.map((d,i)=>`<div class="row n"><span>${esc(d.t)}</span><button class="s" onclick="bAccept(${i})">Accept</button></div>`).join("")||"<p class='m'>No remaining demands; adjust the numbers or send a final offer.</p>"}`:T.hold.length?`<p class="m" style="margin:8px 0 0">Persuadable holdouts: ${T.hold.map(h=>esc(who(h[0]).nm)).join(", ")}.</p>`:""}
 <div style="margin-top:8px"><button onclick="bSubmit()">${T.ok?"Send to the legislature: it will pass":B.st=="talks"?"Send revised offer":"Submit and negotiate"}</button></div></div>`}
function probesH(){const P=G.ex.pr.filter(p=>p.st!="done");if(!P.length)return"";return`<div class="c"><h3>${ic("fire",14)} Under investigation</h3>${P.map(p=>`<div class="n"><b>${esc(agNm(p.l,p.ag))}</b><br><small class="m">${CHN[lowerOf(p.l)]} inquiry since ${qlab(p.q)}${p.resp?`; you chose to ${p.resp=="coop"?"cooperate":p.resp=="stone"?"assert executive privilege":"replace the head"}`:""}.</small></div>`).join("")}</div>`}
// The executive's legislative program: the requests the player has sent to the legislature, who is carrying them, whether the chamber's leaders are friendly,
// and bills waiting for a signature. Pure; reads state only.
const relWd=r=>r>=30?"close":r>=10?"friendly":r>-10?"neutral":r>-30?"cool":"hostile";
function progH(l){const f=l=="F",chL=f?["USH","USS"]:(G.home=="NE"?["SH"]:["SH","SS"]).filter(c=>members(c).length),R=G.bills.filter(b=>b.req&&b.lvl==l&&b.st!="dead"&&b.st!="law"),D=G.bills.filter(b=>b.st=="exec"&&b.lvl==l&&!b.req);
 const ctl=chL.map(c=>{const ld=G.ld[c],lead=ld&&who(ld.lead),mn=ld&&who(ld.min),own=ld&&ld.maj==G.me.p,k=own?lead:mn;return{c,own,k}});
 const row=b=>{let r;try{r=pathOf(b)}catch(e){r={L:[],nx:[]}}return`<div class="n"><div class="row"><span><b>${esc(b.t)}</b> <small class="m">${CHN[b.ch]} · ${STG[b.st]||b.st}${b.sp&&b.sp.id?` · carried by ${esc(nmOf(b.sp.id))}`:""}</small></span><button class="s" onclick="tab='Legislature';CHV='${b.ch}';G.foc=${b.id};render()">Work on it</button></div>${r.L[0]?`<small class="m">${esc(r.L[0])}</small>`:""}${r.nx[0]?`<br><small class="nx">${esc(r.nx[0])}</small>`:""}</div>`};
 return`<div class="c"><h3>${ic("draft",14)} Your legislative program</h3>
 <p class="m" style="margin-top:0">The ${f?"President":"Governor"} cannot introduce a bill. You draft it, a leader of your party (or the opposition leader, if you lack a majority) carries it, and you work the members.</p>
 ${ctl.map(x=>`<div class="n"><b>${esc(CHN[x.c])}</b>: ${x.own?"your party controls it":"the opposition controls it"}; ${x.k?`${x.own?LEADN[x.c]||"leader":"minority leader"} ${esc(x.k.nm)} (${x.k.p}), relationship ${relWd(x.k.rel||0)}`:"no leader"}.</div>`).join("")}
 ${R.length?R.map(row).join(""):`<p class="m">No requests are pending. Draft one at the legislative desk; a request moves faster than an ordinary bill but still needs the votes.</p>`}
 ${D.length?`<h4 style="margin:10px 0 4px">Bills awaiting your signature</h4>${D.map(b=>`<div class="n"><b>${esc(b.t)}</b> <small class="m">${esc(nmOf(b.sp.id))}</small>${deskH(b)}</div>`).join("")}`:""}
 <button class="s" onclick="tab='Legislature';render()">Open the legislature</button></div>`}
// The situation rail sits beside the desk and carries only standing business the masthead does not:
// orders in force with their legal authority, litigation, the legislature and the budget.
function execRailH(l){
 const orders=G.ex.ord.filter(o=>o.l===l&&o.st==="active"),
  cases=G.ct.cs.filter(c=>c.lv===l&&c.st!=="closed"),
  bills=G.bills.filter(b=>b.st==="exec"&&b.lvl===l),
  acting=ags(l).filter(a=>!headOf(a)).length,B=G.ex.bud;
 const orderRows=orders.slice(0,4).map(o=>`<div class="rail-row"><span><b>${esc(o.nm)}</b><small>${esc(qlab(o.q))} · authority ${Math.round(o.au*100)}%</small></span><span class="rp-bar compact" aria-hidden="true"><span class="rp-bar-track"><i style="width:${cl(o.au*100,2,100).toFixed(1)}%"></i></span></span></div>`).join("");
 return `<aside class="exec-rail" aria-label="Standing business">
 <section class="rail-block"><h4>Legal authority</h4>${orderRows||`<p class="rail-empty">No order is in force. An order is only as strong as the statute, emergency or rulemaking behind it.</p>`}<button class="s" onclick="revealWorkspaceSection('exec-orders')">Open the order desk</button></section>
 <section class="rail-block"><h4>Before the courts</h4><p class="rail-big">${cases.length}</p><p class="rail-empty">${cases.length?esc(cases.slice(0,2).map(c=>c.nm).join("; ")+"."):"No law or order of this administration is under challenge."}</p><button class="s" onclick="tab='Courts';render()">Courts</button></section>
 <section class="rail-block"><h4>Legislature</h4><p class="rail-big">${bills.length}</p><p class="rail-empty">bill${bills.length===1?"":"s"} awaiting your signature · ${acting} department${acting===1?"":"s"} without confirmed leadership</p><button class="s" onclick="revealWorkspaceSection('exec-program')">The program</button></section>
 <section class="rail-block"><h4>Money</h4><p class="rail-big">FY${(B&&B.fy)||fyOf()}</p><p class="rail-empty">${B&&B.st!=="done"?"The budget desk is open: each step moves an area by 4% of its spending.":"The budget is settled for this year."}</p><button class="s" onclick="revealWorkspaceSection('exec-budget')">Budget desk</button></section>
</aside>`}
// A clear desk is not a blank card: it states the standing business that remains and where it is done.
function execQuietH(l){const acting=ags(l).filter(a=>!headOf(a)).length,orders=G.ex.ord.filter(o=>o.l===l&&o.st==="active").length,B=G.ex.bud,
 pending=[acting?`${acting} department${acting===1?"":"s"} without confirmed leadership`:"",orders?`${orders} order${orders===1?"":"s"} in force`:"",B&&B.st!=="done"?"an open budget desk":"a settled budget"].filter(Boolean);
 return `<p class="desk-quiet"><span class="desk-quiet-mark" aria-hidden="true">${ic("flag",14)}</span><span><b>No further decision is waiting.</b> Standing business: ${esc(pending.join(", "))}.</span></p>`}
// A bill awaiting signature is a decision, not an archive record: the paper names what it would do, how it
// reached the desk and what the choice costs, then the real sign and veto handlers. The title, its provisions
// and the controls are one block; the record and consequences sit beside them on a wide screen. The long bill
// card belongs on the chamber page. Pure: reads the bill's own state, creates nothing.
function sigRowH(b){const f=b.lvl==="F",raw=(b.p||[]).map(p=>D(p,h0(),f)).join("; "),prov=raw?raw.charAt(0).toUpperCase()+raw.slice(1):"",desk=deskH(b);
 return `<div class="sig-row" data-bill="${b.id}"><div class="sig-main"><div class="sig-title"><b>${esc(b.t)}</b> <small class="m">${f?"Federal":"State"}</small></div>${prov?`<p class="sig-provisions">${esc(prov)}.</p>`:""}<div class="sig-actions"><button onclick="setAct('x${b.id}',1)">Sign</button> <button class="s" onclick="setAct('x${b.id}',0)">Veto</button></div></div>${desk?`<div class="sig-side">${desk}</div>`:""}</div>`}
// The Executive workspace is a desk, not a dashboard: a masthead plate, five engraved instruments, the
// decisions in a ruled ledger, the cabinet as a portrait wall, and the legal and financial documents below.
// Every control is the game's own handler; nothing here creates state or consumes random numbers.
function vX(){const l=exLv(),show=l||"S",E=G.ex,c=chief(show),I=openI().filter(i=>i.k==="exec"),em=emOn(show),
 decisions=I.length, signature=G.bills.filter(b=>b.st==="exec"&&b.lvl===show).length,sigList=G.bills.filter(b=>b.st==="exec"&&b.lvl===show),
 acting=ags(show).filter(a=>!headOf(a)).length,
 orders=E.ord.filter(o=>o.l===show&&o.st==="active").length,
 cases=G.ct.cs.filter(x=>x.lv===show&&x.st!=="closed").length;
 const mast=rpMastH({kind:"executive",compact:true,kicker:show==="F"?"The White House · executive branch":`${sn(G.home)} · the state executive`,
  title:`${chN(show)} ${esc(c.nm)}`,
  // In office the schedule is already in the dossier ribbon ("Quarter schedule 4/4"), so the subtitle
  // repeated it; without it the cabinet portraits clear the 1440x900 fold. Out of office the line stays,
  // because there the masthead has to say what the page is for.
  sub:l?null:`Who runs the ${lvN(show)} agencies, and how well`,
  scene:show==="F"?"president-office":"governor-office",icon:"flag",
  // The issue date and the administration are already in the panel beside the title and in the dossier
  // ribbon, so the foot line is dropped: it cost a band of height and repeated both.
  foot:false,
  aside:`<div class="rp-issue"><small>${l?"In office":"Observing"}</small><time>${esc(qlab(G.n.q))}</time><span>${esc(l?"The desk is yours":"Executive branch")}</span></div>`});
 const strip=rpStatsH([
  {label:"Decisions waiting",value:String(decisions),sub:decisions?"on your desk":"desk clear",tone:decisions?"warn":""},
  {label:"Bills awaiting signature",value:String(signature),sub:"passed by the legislature",tone:signature?"warn":""},
  {label:"Acting department heads",value:String(acting),sub:"without confirmed leadership",tone:acting?"warn":""},
  {label:"Orders in force",value:String(orders),sub:"that a court may test"},
  {label:"Cases before the courts",value:String(cases),sub:"laws and orders under challenge"}
 ]);
 const main=()=>`<div class="exec-spread">
  <div class="exec-main">
   <section class="c exec-ledger" id="exec-decisions"><header class="exec-head"><div><small class="command-kicker">01 · On the desk</small><h3>${ic("bell",14)} Decisions</h3></div><span class="exec-count" title="${decisions+sigList.length} item${decisions+sigList.length===1?"":"s"} on the desk">${decisions+sigList.length}</span></header>
    ${sigList.length?`<div class="sig-desk"><h4 class="sig-head">Bills awaiting your signature</h4>${sigList.map(sigRowH).join("")}</div>`:""}
    ${decisions?I.map(itemH).join(""):sigList.length?"":execQuietH(l)}</section>
   <section class="c exec-cabinet-card" id="exec-cabinet"><header class="exec-head"><div><small class="command-kicker">02 · The administration</small><h3>${ic("office",14)} Your cabinet</h3></div><small class="exec-meta">${ags(l).length-acting} of ${ags(l).length} confirmed</small></header>${nomH(l)}${cabWallH(l,true)}</section>
   <section id="exec-program">${progH(l)}</section>
  </div>
  ${execRailH(l)}
 </div>
 <div class="exec-docs">
  <div id="exec-budget">${budH()}</div>
  <div id="exec-orders">${ordCatH(l)}${ordsH()}</div>
  <div class="exec-aside-docs">${probesH()}${em?`<div class="c"><h3>${ic("fire",14)} Emergency in force</h3><p>${esc(em.k)}: emergency powers run until ${qlab(em.q1)}. Orders issued under them end with the emergency unless the legislature extends it.</p></div>`:""}
  <div class="c exec-glance"><h3>${ic("chart",14)} Government at a glance</h3><p class="m" style="margin:0">Agency performance changes how well every program dollar works (up to ±10%).</p>${["F","S"].map(x=>`<div class="glance-row"><span><b>${lvName(x)}</b><small>${ags(x).filter(a=>!headOf(a)).length} acting heads · ${E.ord.filter(o=>o.l===x&&o.st==="active").length} orders in force</small></span>${rpRingH(ags(x).reduce((a,b)=>a+b.perf,0)/7,54)}</div>`).join("")}</div></div>
 </div>`;
 const observe=`<div class="exec-spread">
  <div class="exec-main">
   <section class="c"><header class="exec-head"><div><small class="command-kicker">The branch</small><h3>${ic("flag",14)} The ${show==="F"?"administration":"state administration"}</h3></div></header><p class="m">${esc(chN(show))} ${esc(c.nm)} (${c.p}) runs the ${lvN(show)} government. You are not in the executive branch; as a member of the legislature you confirm nominees, pass budgets and can investigate. Higher office puts these decisions on your desk.</p></section>
   <section class="c exec-cabinet-card"><header class="exec-head"><div><small class="command-kicker">The administration</small><h3>${ic("office",14)} The cabinet</h3></div></header>${cabWallH(show,false)}</section>
   ${ordsH()}
  </div>
  <aside class="exec-rail" aria-label="Standing business"><section class="rail-block"><h4>Before the courts</h4><p class="rail-big">${cases}</p><p class="rail-empty">laws and orders of this ${lvN(show)} government under challenge</p><button class="s" onclick="tab='Courts';render()">Courts</button></section>
   <section class="rail-block"><h4>Standing business</h4><p class="rail-big">${acting}</p><p class="rail-empty">department${acting===1?"":"s"} without confirmed leadership; ${orders} order${orders===1?"":"s"} in force</p></section></aside>
 </div>`;
 return mast+strip+(l?main():observe)}
// ---- Courts tab
let CTV="F",CTC=null;
const spec=(L,note)=>{const bands=[["lib","Liberal",L.filter(m=>m.ph<-.15)],["mid","Centrist",L.filter(m=>Math.abs(m.ph)<=.15)],["con","Conservative",L.filter(m=>m.ph>.15)]];return `<section class="judicial-alignment" aria-label="PHILOSOPHY OF THE BENCH"><div class="judicial-alignment-heading"><small>PHILOSOPHY OF THE BENCH</small><span>${note||"Alignment, not predicted votes"}</span></div><div class="judicial-alignment-grid">${bands.map(([k,label,js])=>`<div class="judicial-band ${k}"><span>${label}</span><strong>${js.length}</strong><div class="judicial-markers">${js.map(m=>`<i title="${esc(m.nm)}" aria-hidden="true"></i>`).join("")}</div></div>`).join("")}</div></section>`};
function benchH(lv){const B=benchOf(lv),L=B.filter(Boolean),av=benchAvg(lv);const note=(L.length<B.length?`A vacancy leaves the bench ${esc(ph(av))}. `:`The bench leans <b>${esc(ph(av))}</b>. `)+"Alignment, not predicted votes.";return`<div class="c judicial-bench"><h3>${ic("gavel",14)} ${lv==="F"?"The justices":"The judges"}</h3>${spec(L,note)}
 <div class="bench">${B.map((m,i)=>m?`<div class="jus" data-philosophy="${m.ph<-.15?"lib":m.ph>.15?"con":"mid"}"><div class="pf">${portrait(m,72,"priority")}</div><h4><button class="lnk" onclick="openPro(${m.id})">${i==0?"Chief Justice ":"Justice "}${esc(m.nm)}</button></h4><div class="judicial-profile-meta"><small class="m">Age ${jAge(m)} · ${esc(ph(m.ph))}</small></div><small class="m">${ph(m.ph)} · ${METH[m.me]}<br>appointed ${qlab(m.apt.q).replace(/^Q\d\s*/,"")} by ${esc(m.apt.by)} (${m.apt.p})<br>${[m.rs>.6?"restrained":m.rs<.35?"activist":"moderate restraint",m.pr>.62?"property rights":m.fd>.62?"states’ rights":m.ed>.62?"defers to the executive":""].filter(Boolean).join(" · ")}</small></div>`:`<div class="jus vac"><div><b>Vacant</b><br><small class="m">${G.ex.nom.some(n=>n.jud&&n.l==lv&&n.seat==i&&n.st!="done")?"nomination pending":"awaiting a nominee"}</small></div></div>`).join("")}</div></div>`}
const CSTG=["Injunction","Trial","Appeal","Supreme"],stIx=c=>({inj:0,trial:1,appeal:2,sc:3,closed:4})[c.st];
function caseH(c){const ix=stIx(c),open=CTC==c.id,mine=c.own||c.sp===0||(exLv()&&(c.src=="order"?(G.ex.ord.find(o=>o.id==c.ord)||{}).l==exLv():c.lv==exLv()));
 return`<article class="n judicial-case"><div class="row"><span><b>${esc(c.nm)}</b> ${mine?'<span class="pill good">your case</span>':""}<br><small class="m">${esc(c.sub)} · ${esc(CLAIM[c.claim][0])} · filed ${qlab(c.q)}</small></span><button class="s" onclick="CTC=${open?"null":c.id};render()">${open?"Hide":"Open"}</button></div>
 <div class="stg">${CSTG.map((s,i)=>`<span class="${i<ix?"dn":i==ix?"on":""}">${s}</span>`).join("")}</div>
 <small class="m">${c.st=="closed"?`Closed: ${{upheld:"measure upheld",struck:"measure struck down",partial:"partly struck down",moot:"moot"}[c.res]}`:`Next step in ${Math.max(0,c.due-G.n.q)} quarter${c.due-G.n.q==1?"":"s"}`}${c.arg?` · defense: ${esc(ARGN[c.arg].toLowerCase())}`:""}</small>
 ${open?`<div style="margin-top:8px">${c.provs.map(p=>`<div class="n"><small>${c.inv.includes(p.i)?'<span class="pill bad">struck</span>':c.st=="closed"?'<span class="pill good">stands</span>':'<span class="pill">at issue</span>'} ${esc(p.desc)}</small></div>`).join("")}
 ${c.hist.map(h=>`<div class="n"><b>${esc(h.k)}</b><div class="vt">${h.vt.map(v=>`<span>${esc(v.d.slice(0,70))}</span><b>${v.y}–${v.n} ${v.y>v.n?"invalid":"valid"}</b>`).join("")}</div>${h.vt[0]&&h.vt[0].j?`<details><summary class="m">How each justice voted and why</summary>${h.vt[0].j.map(z=>`<div class="n"><small><b>${esc(z.nm)}</b> ${z.inv?"would strike":"would uphold"}: ${z.T.slice().sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3).map(t=>`${esc(t[0])} ${t[1]>0?"+":""}${t[1]}`).join("; ")}</small></div>`).join("")}</details>`:""}</div>`).join("")}</div>`:""}</article>`}
function vCt(){const lv=CTV,C=G.ct,cs=C.cs.filter(c=>c.lv==lv),open=cs.filter(c=>c.st!="closed"),done=cs.filter(c=>c.st=="closed").reverse().slice(0,6),pr=C.pr.filter(p=>p.lv==lv).slice(-8).reverse(),vac=C.vac.filter(v=>v.lv==lv),nom=G.ex.nom.filter(n=>n.jud&&n.l==lv&&n.st=="pick"),I=openI().filter(i=>i.k=="exec"&&(/^ct|^Lawsuit|^Appeal/.test(i.sub||"")||i.sub=="nom"&&nom.some(n=>n.id==i.nid)));
 return`<section class="economic-report institutional-report court-report" aria-label="Judicial report">${reportMastH("Judicial branch",CTN(lv))}<div class="c judicial-nav"><div class="subnav">${[["F","Federal courts"],["S",`${sn(G.home)} courts`]].map(x=>`<button class="${CTV==x[0]?"on":""}" aria-pressed="${CTV===x[0]}" onclick="CTV='${x[0]}';CTC=null;render()">${esc(x[1])}</button>`).join("")}</div><small class="m">Courts only hear cases that arise from laws and orders that were actually enacted. They can strike a single provision and keep the rest.</small></div>
 ${I.length?`<div class="c"><h3>${ic("bell",14)} Your decisions</h3>${I.map(itemH).join("")}</div>`:""}
 <div class="cols"><div>${benchH(lv)}${nom.length?`<div class="c"><h3>${ic("people",14)} Nominees</h3>${nom.map(n=>`<div class="n">${n.cands.map((m,i)=>`<div class="cand">${portrait(m,48)}<div><b>${esc(m.nm)}</b> ${PB(m.p)} <small class="m">${esc(m.job)} · ${ph(m.ph)} · ${METH[m.me]}</small><br><small style="color:${n.proj&&n.proj[i]&&n.proj[i].ok?"var(--ok)":"var(--no)"}">${n.proj&&n.proj[i]?`Outlook ${n.proj[i].y}–${n.proj[i].n}`:""}</small></div><button class="${i?"s":""}" onclick="xNom(${n.id},${i})">Nominate</button></div>`).join("")}</div>`).join("")}</div>`:""}</div>
 <div><div class="c"><h3>${ic("laws",14)} Docket</h3>${open.length?open.map(caseH).join(""):`<p class="m">No cases pending. Lawsuits follow controversial laws and orders, usually within a few quarters of enactment.</p>`}</div>
 ${done.length?`<div class="c"><h3>${ic("clock",14)} Recent decisions</h3>${done.map(caseH).join("")}</div>`:""}
 <div class="c"><h3>${ic("quill",14)} Precedents</h3>${pr.length?pr.map(p=>`<div class="n"><small><span class="pill ${p.dir=="struck"?"bad":"good"}">${p.dir=="struck"?"struck":"upheld"}</span> <b>${esc(CLAIM[p.claim][0])}</b>: ${esc(p.t)} (${p.tier==2?"Supreme Court "+esc(p.v):"appeals court"}, ${qlab(p.q)})</small></div>`).join(""):`<p class="m">No precedents yet. Appeals and Supreme Court rulings bind later cases on the same claim.</p>`}</div></div></div></section>`}
