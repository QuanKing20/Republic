"use strict";
// Screens for the office layer: Office (inbox, calendar, commitments), Legislature (bill campaigns), People.
const STG={committee:"in committee",calendar:"on the calendar",conference:"in conference",exec:"awaiting signature",dead:"failed",law:"became law"},LEADN={SH:"Speaker",USH:"Speaker",SS:"Majority Leader",USS:"Majority Leader"};
const KIND={chair:"Committee chair",vetow:"Veto warning",hear:"Hearing",obj:"Objections",floor:"Floor vote",ask:"Request",con:"Constituent",grp:"Interest group",vote:"Your vote",sto:"Developing story",fail:"Setback",run:"Comeback",exec:"Executive",camp:"Campaign",sx:"Developing story"};
const PB=p=>`<span class="pb p${p}">${p}</span>`;
const trustValue=r=>`Trust ${r>0?"+":""}${Math.round(r)}`;
const trustLabel=r=>`${trustValue(r)} on a scale from −100 to +100`;
const trustTip=r=>`${trustValue(r)} on a scale from −100 (hostile) to +100 (close ally). A bar to the right of the center mark means they trust you; to the left means they do not.`;
// Standing guidance is shown in full for a player's first two quarters in an office, then folds under "How this works" so returning players see their own news first.
const howH=t=>(G.yrs||0)>=.5?`<details class="office-work-foot how"><summary class="m">How this works</summary><p class="m">${t}</p></details>`:`<p class="m office-work-foot">${t}</p>`;
function rbar(r, standalone=true){
 const access=standalone?`tabindex="0" role="img" aria-label="${trustLabel(r)}" data-t="${trustTip(r)}"`:'aria-hidden="true"';
 return `<span class="rb2" ${access}><u></u><i style="${r>=0?`left:50%;width:${r/2}%`:`right:50%;width:${-r/2}%`};background:${r>=15?"var(--ok)":r<=-15?"var(--no)":"#7b8ca6"}"></i></span>`;
}
const lines=a=>a.map(x=>`<div class="n"><small>${x.q}</small> ${esc(x.t)}</div>`).join("");
const setAct=(k,v)=>{G.act[k]=v;if(/^x\d+$/.test(k))return xSet(+k.slice(1),v);msg="Recorded.";render()};
function discharge(id){const b=G.bills.find(x=>x.id==id),ld=who(G.ld[b?b.ch:"SH"].lead);if(ld&&!ld.P)remember(ld,"slight",-6,"you went around them with a discharge petition",id);G.act["d"+id]=1;msg="You circulated a discharge petition; it succeeds only if a majority would vote yes.";render()}
function setPcm(i,v){G.pcm=G.pcm||[];G.pcm[i]=v;G.pcm=[...new Set(G.pcm.filter(Boolean))].slice(0,2);CHALL.forEach(organize);msg="Committee requests updated (seniority and party quotas still apply).";render()}
const nameL=ids=>ids.slice(0,14).map(i=>{const m=who(i);return m?`${esc(m.nm)} (${esc(m.p)})`:"?"}).join(", ");
function histH(b){const rc=b.rcl,M=rc?members(rc.ch):[],maj={},def=[];
 if(rc){for(const p of["D","R"]){const ys=rc.y.filter(i=>(who(i)||{}).p==p).length,ns=rc.n.filter(i=>(who(i)||{}).p==p).length;maj[p]=ys>=ns?1:0}M.forEach(m=>{if(rc.nv&&rc.nv.includes(m.id)||rc.p&&rc.p.includes(m.id))return;const y=rc.y.includes(m.id);if(maj[m.p]!=(y?1:0))def.push(m.id)})}
 const hr=b.hr;
 return`<details><summary>History (${b.hist.length} event${b.hist.length===1?"":"s"})</summary>${hr?`<div class="n"><b>Hearing record</b> <small>${esc(hr.q)} · ${esc(hr.c)}</small>${hr.wit.map(w=>`<div><small>${w.side>0?"▲ for":w.side<0?"▼ against":"● neutral"}${w.ch?" (chair’s witness)":""}</small> <b>${esc(w.nm)}</b>: ${esc(w.say)} <small class="m">(${esc(w.sup)})</small></div>`).join("")}${hr.obj.map(o=>`<div><small>Objection</small> <b>${esc(o.nm)}</b> <small>${esc(o.fac||"")}</small>: “${esc(o.txt)}”</div>`).join("")}</div>`:""}
 ${b.hist.map(e=>`<div class="n"><small>${esc(e.q)} · ${esc(CHN[e.ch])} · ${esc(e.ev)}</small><br>${esc(e.t)}</div>`).join("")}${rc?`<p class="m">Last roll call (${esc(CHN[rc.ch])}, ${esc(rc.kind)}): Yeas ${rc.y.length}, Nays ${rc.n.length}${rc.p&&rc.p.length?`, Present ${rc.p.length}`:""}${rc.nv&&rc.nv.length?`, Not Voting ${rc.nv.length}`:""}. Broke with their party: ${def.length?nameL(def):"none"}.</p>`:""}</details>`}
// stage tracker for a bill
function stages(b){const bi2=chs(FEDQ(b.org)).length>1,S=["Hearing","Markup","Floor"];if(bi2)S.push("Other chamber");S.push("Signature");
 let i=b.st=="law"?S.length:b.st=="exec"?S.length-1:b.ch!=b.org||b.st=="conference"?3:b.st=="calendar"?2:b.hn?1:0;if(!bi2&&i>=3)i=S.length-1;
 return`<div class="stg">${S.map((s,k)=>`<span class="${k<i?"dn2":k==i&&b.st!="dead"?"on":""}">${s}</span>`).join("")}</div>`}
// Capitol buzz: show variety, not six identical vote-trading lines
function buzzMix(){const all=(G.buzz||[]).slice(0,30),n={},shown=[];let more=0;for(const b of all){n[b.k]=(n[b.k]||0)+1;if(n[b.k]>(b.k=="deal"?2:3)){if(b.k=="deal")more++;continue}if(shown.length<6)shown.push(b)}return{shown,more}}
function statusOf(b){const C=b.cm&&G.cm[b.ch]?cmte(b.ch,b.cm):null,chair=C?who(C.chair):null;
 if(b.st=="dead")return b.why||"Failed.";if(b.st=="law")return"Became law.";if(b.st=="exec")return"Awaiting the signature.";if(b.st=="conference")return"A conference committee will reconcile the two versions.";
 if(b.st=="calendar")return b.fv&&b.fv>G.n.q?`A floor vote is set for next quarter.`:b.idle?"No momentum: the leader sees no urgency. Press the bill.":b.cal>0?leaderWhy(b):"Awaiting scheduling by the leader.";
 if(b.hd&&!b.hn)return`Hearing set for ${qlab(b.hd)}; choose your witnesses now.`;if(!b.hn)return b.ix?`No momentum: Chair ${chair.nm} has not scheduled a hearing because you have not pressed it.`:b.hs?`Chair ${chair.nm} (${chair.p}) has declined to schedule a hearing.`:"Awaiting the chair.";return"Markup is next; committee members are weighing objections."}
// "Where it stands and what to do next" for the player's own bills and executive requests: the blocker, the count, the objections members actually cite, and the
// most useful move available now. Pure: reads state, creates nothing, uses no random numbers.
function objTally(M,b,P,raw){const bb=bv(b,P),c={};for(const m of M){if(m.P)continue;const parts=[];const v=V(m,bb,parts);if(v>=0)continue;const neg=parts.filter(p=>p[1]<-.1&&p[0]!="ideo"&&p[0]!="noise").sort((a,z)=>a[1]-z[1])[0];if(neg&&neg[2]){const t=raw?String(neg[2]):String(neg[2]).replace(/^their /,"");c[t]=(c[t]||0)+1}}
 return Object.entries(c).sort((a,z)=>z[1]-a[1]).slice(0,2)}
function pathOf(b){const ch=b.ch,C=b.cm&&G.cm[ch]?cmte(ch,b.cm):null,P=b.ver[ch]||b.p,me=pch()==ch,L=[],nx=[];
 const whoN=m=>`${m.nm} (${m.p})`,more=n=>n==1?"1 more vote":n+" more votes";
 if(b.st=="committee"&&C){const chair=who(C.chair),M=C.mem.map(who).filter(Boolean),need=Math.floor(M.length/2)+1;
  if(!b.hn&&!b.hd){
   if(chair&&chair.P)nx.push("You chair this committee: open the bill and schedule the hearing yourself.");
   else if(chair&&!chairOK(chair,b,0)&&!b.fast){const acc=amendOpts(b,P).find(a=>chairOK(chair,{...b,ver:{...b.ver,[ch]:a.fn(P)}},0)),op=objTally([chair],b,P,1)[0];
    L.push(`Chair ${whoN(chair)} will not hear it${chair.p!=b.sp.p?", because it comes from the other party":""}${op?`: ${op[0]}`:""}.`);
    nx.push(acc?`A change the chair would accept: ${acc.d}${acc.kind=="strike"?" You would lose that provision.":""}`:"No single amendment wins the chair over yet.");nx.push(`Talk to the chair: a chair\u2019s view of you and of the bill decides whether it is heard. If it is never heard it dies in ${Math.max(1,9-(b.age||0))} quarter${9-(b.age||0)==1?"":"s"}.`);if(b.sp.id==0&&!b.req&&chair&&chair.p!=G.me.p)nx.push("Other routes: ask members of the chair\u2019s own party to co-sponsor (two signatures ease most of the penalty for coming from the other party), or split off the part the chair would hear. Both are below.")}
   else if((b.att||0)<.3&&chair&&chair.rel<25)nx.push("The chair would hear it, but nobody is pushing: momentum is fading. Talk to the chair or committee members, or rally support.");
   else nx.push("The chair is willing. A hearing should be set within a quarter.")}
  else if(b.hd&&!b.hn)nx.push(`Hearing set for ${qlab(b.hd)}. Choose your witnesses: testimony moves members, and a claim your own projections do not support can backfire.`);
  else{const y=yesN(M,b,P);L.push(`Committee count: ${y} Yea of ${M.length} (${need} needed).`);if(y>=need)nx.push("The committee has the votes. Markup is next; keep an eye on the deals you promised.");else{const ob=objTally(M,b,P);if(ob.length)L.push(`Most cited objections: ${ob.map(x=>`“${x[0]}” (${x[1]})`).join("; ")}.`);const best=amendOpts(b,P).map(a=>({a,n:yesN(M,b,a.fn(P))})).sort((x,z)=>z.n-x.n)[0];
    nx.push(`You need ${more(need-y)}.${best&&best.n>y?` Offering this would bring the count to ${best.n}: ${best.a.d}`:""} Talk to the swing members: they will tell you what it would take.`)}}}
 else if(b.st=="calendar"){const ld=G.ld[ch],M=members(ch),w=whipN(b,ch);L.push(`Floor count: ${w.y} lean Yea of ${w.tot} (${w.need} needed; ${w.u} within a hair of the line).`);
  if(b.fv&&b.fv>G.n.q)nx.push("A floor vote is set for next quarter. Check your promises and whip the swing members now.");
  else{if(!b.sched)L.push(`Not yet scheduled: ${leaderWhy(b).replace(/^[A-Z]/,c=>c)}`);
   if(w.y<w.need){const ob=objTally(M,b,P);if(ob.length)L.push(`Most cited objections: ${ob.map(x=>`“${x[0]}” (${x[1]})`).join("; ")}.`);nx.push(`You are short by ${more(w.need-w.y)}. Work the swing members or offer an amendment; leaders do not schedule a bill that will fail.`)}
   else nx.push(me&&ld&&ld.lead!=0?"You have the votes. Press the leader to schedule it, or file a discharge petition if the leadership stalls.":"You have the votes. The leader should schedule it soon.")}}
 else if(b.st=="exec")nx.push(`It has passed both chambers and awaits the ${b.lvl=="F"?"President":"Governor"}’s signature.`);
 else if(b.st=="conference")nx.push("The chambers passed different versions. A conference committee will reconcile them; there is little left for you to do but keep your promises.");
 return{L,nx}}
function pathH(b){if(!(b.st=="committee"||b.st=="calendar"||b.st=="exec"||b.st=="conference"))return"";let r;try{r=pathOf(b)}catch(e){return""}
 return`<div class="path"><small class="pk">Where it stands</small>${r.L.map(t=>`<div>${esc(t)}</div>`).join("")}${r.nx.length?`<small class="pk">Next step</small>${r.nx.map(t=>`<div class="nx">${esc(t)}</div>`).join("")}`:""}</div>`}
// The executive desk for a bill awaiting the player's signature: who carried it, how it passed against the override threshold, promises tied to it, and what the
// decision will cost or earn with the people who worked on it. Pure; uses no random numbers.
// How the recorded passage votes compare with an override in every chamber: "yes", "no", "close" (within a few votes in some chamber, since members vote again on an override), or null when no roll call is on record.
function ovProj(b){const f=b.lvl=="F";let any=false,all=true,close=false;for(const c of chs(f)){const r=[...(b.rc||[]).filter(x=>x.ch==c&&x.kind!="override")].pop();if(!r)continue;any=true;const[a,d,bs]=ovRule(c),len=r.y+r.n+(r.p||0)+(r.nv||0),need=bs=="p"?Math.ceil((r.y+r.n)*a/d):(a==1?Math.floor(len/2)+1:Math.ceil(len*a/d)),ok=bs=="p"?r.y*d>=(r.y+r.n)*a:r.y>=need;if(!ok)all=false;if(Math.abs(r.y-need)<=Math.max(3,Math.round(len*.03)))close=true}return !any?null:close?"close":all?"yes":"no"}
// The Sign and Veto buttons on the executive desk. The choice is applied when the quarter ends, so say so, and say what a veto is likely to meet.
function xSet(id,v){const b=G.bills.find(x=>x.id==id);G.act["x"+id]=v;if(!b){msg="Recorded.";return render()}const f=b.lvl=="F",o=ovProj(b);
 msg=v==1?`You will sign “${b.t}”. It becomes law when the quarter ends; you can change your mind until then.`:`You will veto “${b.t}” when the quarter ends. ${o==="yes"?`Its passage vote was enough to override you in each chamber, so expect it to become law anyway.`:o==="no"?`Its passage vote fell short of an override, so a veto will probably hold.`:o==="close"?`Its passage vote was within a few votes of an override in at least one chamber, and members vote again, so it could go either way.`:`The legislature then votes on overriding you (${ovLab(chs(f)[0])} needed in each chamber).`} You can change your mind until then.`;render()}
function deskH(b){const f=b.lvl=="F",L=[],xs=[];
 const sp=b.sp&&b.sp.id?who(b.sp.id):null;
 if(sp&&!b.req)L.push(`Carried by ${sp.nm} (${sp.p}). Signing it earns their goodwill; a veto will be remembered.`);else if(b.req)L.push(`Your own request, carried by ${sp?sp.nm:"the leadership"}.`);
 for(const c of chs(f)){const r=[...(b.rc||[])].reverse().find(x=>x.ch==c&&x.kind!="override");if(!r)continue;
  const[a,d,bs]=ovRule(c),len=r.y+r.n+(r.p||0)+(r.nv||0),need=bs=="p"?Math.ceil((r.y+r.n)*a/d):(a==1?Math.floor(len/2)+1:Math.ceil(len*a/d)),ok=bs=="p"?r.y*d>=(r.y+r.n)*a:r.y>=need;
  xs.push(`${CHN[c]}: ${r.y} Yea, ${r.n} Nay; ${ok?"enough to override a veto":`${need-r.y} short of overriding a veto`}`)}
 if(xs.length)L.push(`Passed: ${xs.join(" · ")}. A veto needs ${ovLab(chs(f)[0])} in each chamber to be overridden.`);
 const pr=G.dl.filter(d=>d.st=="open"&&d.k=="sign"&&d.bill==b.id);for(const d of pr){const m=who(d.mid);L.push(`You promised ${m?m.nm:"a member"} you would sign it. Vetoing breaks your word.`)}
 try{const l=f?"F":"S";for(const k of [...bx(b).iss].slice(0,2)){const a=typeof ags=="function"&&G.ex?ags(l).find(x=>x.iss==k):null;if(!a)continue;const h=headOf(a);
   L.push(`${AGT[l][a.id]}${h?" "+h.nm:" (acting head)"}: performance ${Math.round(a.perf)}/100, staffing ${Math.round(a.stf)}%. ${a.perf<50?"Expect slow, uneven implementation; the law will deliver less than it promises.":a.stf<50?"Staffing is thin; results will lag the law.":"The department can carry it out."}`)}}catch(e){}
 if(!L.length)return"";return`<div class="path"><small class="pk">On your desk</small>${L.map(t=>`<div>${esc(t)}</div>`).join("")}</div>`}
function witPanel(b){const V0=b.ver[b.ch]||b.p,c=witCands(b,V0);const W=b.wit||[];
 return`<div class="n"><b>Choose your witnesses</b> <small>(up to three; the chair adds one more)</small>${c.map(w=>`<label class="wt"><input type="checkbox" ${W.includes(w.id)?"checked":""} onchange="setWit(${b.id},'${w.id}')"> <b>${esc(w.nm)}</b> <small>${w.side>0?"▲ for":w.side<0?"▼ against":"● neutral"} · ${esc(w.sup)}</small><br><small>${esc(w.say)}</small></label>`).join("")}${W.length?"":"<p class='m'>If you choose none, your staff picks one advocate, the budget office, and one critic.</p>"}</div>`}
function swing(b){const ch=b.ch,C=b.cm&&G.cm[ch]?cmte(ch,b.cm):null,M=b.st=="committee"&&C?C.mem.map(who).filter(Boolean):members(ch),bb=bv(b,b.ver[ch]||b.p);return M.filter(m=>!m.P).map(m=>({m,v:V(m,bb)})).filter(x=>x.v<.3&&x.v>-.9).sort((a,c)=>Math.abs(a.v-.05)-Math.abs(c.v-.05)).slice(0,6)}
// Coalition view: the members who decide a bill, grouped by faction, each with its count, its most common stated concern and the member most likely to move.
// Pure: reads state, creates nothing, uses no random numbers.
function coalOf(b){const ch=b.ch,P=b.ver[ch]||b.p,C=b.cm&&G.cm[ch]?cmte(ch,b.cm):null,M=(b.st=="committee"&&C?C.mem.map(who).filter(Boolean):members(ch)).filter(m=>!m.P),bb=bv(b,P),g={};
 for(const m of M){const v=V(m,bb),k=m.fac||"none",x=g[k]||(g[k]={f:k,y:0,u:0,n:0,t:[],w:null});if(v>=.15)x.y++;else if(v>-.15)x.u++;else x.n++;
  if(v<.15){const o=objOf(m,b,P);x.t.push(o.txt);if(v>-.9&&(!x.w||v>x.w.v))x.w={m,v}}}
 return Object.values(g).filter(x=>x.y+x.u+x.n>=3).map(x=>{const c={};for(const t of x.t)c[t]=(c[t]||0)+1;const top=Object.entries(c).sort((a,z)=>z[1]-a[1])[0];return{...x,tot:x.y+x.u+x.n,con:top?top[0]:"",cn:top?top[1]:0}}).sort((a,z)=>z.tot-a.tot).slice(0,5)}
function coalH(b){let L;try{L=coalOf(b)}catch(e){return""}if(!L.length)return"";
 return`<div class="n"><b>Blocs</b> <small>(factions among the ${b.st=="committee"?"committee":"chamber"}; where each stands now)</small>${L.map(x=>`<div class="row" style="align-items:flex-start;padding:8px 0 4px;border-top:1px solid #243247"><span style="flex:1"><b>${esc(FNAME(x.f))}</b> <small class="m">${x.y} Yea · ${x.u} undecided · ${x.n} Nay</small><div class="whip" style="margin:3px 0"><i class="y" style="width:${x.y/x.tot*100}%"></i><i class="u" style="width:${x.u/x.tot*100}%"></i></div>${x.con?`<small class="m">Most common concern (${x.cn}): “${esc(x.con)}”</small>`:`<small class="m">No concerns on record.</small>`}</span>${x.w?`<button class="s" onclick="talk(${x.w.m.id},${b.id})" title="The member of this bloc closest to yes">Talk to ${esc(x.w.m.nm.split(" ").slice(-1)[0])}</button>`:""}</div>`).join("")}</div>`}
function campaign(b){const ch=b.ch,M=members(ch),P=b.ver[ch]||b.p,w=whipN(b,ch),act=b.st=="committee"||b.st=="calendar",sw=act?swing(b):[],C=b.cm&&G.cm[ch]?cmte(ch,b.cm):null;
 const bar=`<div class="whip" title="${w.y} Yea · ${w.u} undecided · ${w.n} Nay"><i class="y" style="width:${w.y/w.tot*100}%"></i><i class="u" style="width:${w.u/w.tot*100}%"></i></div><small>${w.y} lean Yea, ${w.n} lean Nay (${w.u} within a hair of the line); ${w.need} of ${w.tot} needed.</small>`;
 let h=`<div>${bar}</div>`;
 if(b.st=="committee"&&b.hd&&!b.hn)h+=witPanel(b);
 if(act){const gk=b.st=="committee"?C&&who(C.chair):who(G.ld[ch].lead);if(gk&&!gk.P)h+=`<div class="row n"><span><small>${b.st=="committee"?"Committee chair":LEADN[ch]}</small> ${PB(gk.p)} <button class="lnk" onclick="openPro(${gk.id})">${esc(gk.nm)}</button> <small>${FNAME(gk.fac)} · ${relLbl(gk)}</small></span><button class="s" onclick="talk(${gk.id},${b.id})">Talk</button></div>`}
 if(act)h+=coalH(b);
 h+=coH(b);
 if(act&&sw.length)h+=`<div class="n"><b>Swing votes</b> <small>(a meeting takes a slot in your schedule unless they already trust you; they tell you what it would take)</small>${sw.map(x=>{const o=objOf(x.m,b,P);return`<div class="row"><span>${PB(x.m.p)} <button class="lnk" onclick="openPro(${x.m.id})">${esc(x.m.nm)}</button> <small>${esc(FNAME(x.m.fac))} · ${esc(x.m.job)} · ${relLbl(x.m)}</small><br><small class="m">“${esc(o.txt)}”</small></span><button class="s" onclick="talk(${x.m.id},${b.id})">Talk</button></div>`}).join("")}</div>`;
 if(act&&(b.am||0)<5){const base=C&&b.st=="committee"?C.mem.map(who).filter(Boolean):M,n0=yesN(base,b,P),opts=amendOpts(b,P).map(a=>({a,n:yesN(base,b,a.fn(P))})).sort((x,y)=>y.n-x.n).slice(0,8);
  h+=`<details class="n"><summary><b>Amend the bill</b> <small>(legislative counsel bills your office budget; you change what it does)</small></summary>${opts.map(o=>`<div class="row"><span>${esc(o.a.l)}<br><small class="m">${esc(o.a.d)} Votes ${b.st=="committee"?"in committee":"on the floor"}: ${n0} → <b>${o.n}</b>.</small></span><button class="s" onclick="offerAm(${b.id},'${o.a.id}')">Offer</button></div>`).join("")}</details>`}
 const dl=G.dl.filter(d=>d.bill==b.id&&d.st=="open");if(dl.length)h+=`<div class="n"><b>Understandings</b>${dl.map(d=>`<div><small>${d.by=="me"?"you promised":"they promised"}</small> ${esc(nmOf(d.mid||0))}: ${esc(d.t)}</div>`).join("")}</div>`;
 h+=`<p><button class="s" onclick="rally(${b.id})">Rally public support ($8k + a schedule slot)</button> <button class="s" onclick="withdraw(${b.id})">Withdraw</button></p>`;return h}
function bCard(b){const ch=b.ch,pl=pch(),mine=b.sp.id==0&&!b.req,C=b.cm&&G.cm[ch]?cmte(ch,b.cm):null,inC=!!C&&pl==ch&&C.mem.includes(0),chair=!!C&&pl==ch&&C.chair==0,ld=G.ld[ch],leader=pl==ch&&ld&&ld.lead==0,a=G.act,B=[];
 const st=a["v"+b.id];
 if(b.st=="committee"&&chair&&!b.hn)B.push(`<button onclick="setAct('h${b.id}',1)">Schedule hearing</button> <button class="s" onclick="setAct('h${b.id}',0)">Table it</button>`);
 if(b.st=="calendar"&&leader)B.push(`<button onclick="setAct('f${b.id}',1)">Schedule</button> <button class="s" onclick="setAct('f${b.id}',0)">Hold back</button>${ch=="USS"?` <button class="s" onclick="setAct('r${b.id}',${a["r"+b.id]===0?1:0})">${a["r"+b.id]===0?"Allow":"Forbid"} reconciliation</button>`:""}`);
 if(b.st=="calendar"&&pl==ch&&!leader)B.push(`<button class="s" onclick="discharge(${b.id})">Discharge petition (the leadership will remember)</button>`);
 if(pl==ch&&(b.st=="calendar"||b.st=="committee")&&!mine)B.push(`<button class="s" onclick="setAct('v${b.id}',1)">Vote yea${st===1?" ✓":""}</button> <button class="s" onclick="setAct('v${b.id}',0)">Vote nay${st===0?" ✓":""}</button>`);
 if((b.st=="committee"||b.st=="calendar")&&!b.req&&b.sp.id!=0&&G.off==(b.lvl=="F"?2:1)&&!b.vt)B.push(`<button class="s" onclick="vetoWarn(${b.id})" title="Members of your party weigh the threat; the sponsor will remember it. Signing afterwards is remembered as backing down.">Threaten a veto (1 slot)</button>`);
   if(b.vt&&(b.st=="committee"||b.st=="calendar"))B.push(`<small class="m">You have threatened a veto.</small>`);
  // a bill in the other chamber faces an executive signature you do not control: ask what that signature would cost
  if(mine&&!b.req&&b.ch!=b.org&&(b.st=="committee"||b.st=="calendar")&&G.off!=(b.lvl=="F"?2:1)&&!G.dl.some(d=>d.st=="open"&&d.k=="sign"&&d.bill==b.id))B.push(`<button class="s" onclick="signAsk(${b.id})" title="The executive names a condition; accepting it amends the bill and earns a promise to sign.">Ask the ${b.lvl=="F"?"President":"Governor"} to sign (1 slot)</button>`);
 if(b.st=="exec"&&G.off==(b.lvl=="F"?2:1)){const xa=a["x"+b.id];B.push(`<button class="${xa===0?"s":""}" aria-pressed="${xa===1}" onclick="xSet(${b.id},1)">Sign${xa===1?" ✓":""}</button> <button class="s" aria-pressed="${xa===0}" onclick="xSet(${b.id},0)">Veto${xa===0?" ✓":""}</button>`)};
 const open=G.foc==b.id||(mine&&G.foc==null&&false),att=mine?Math.round((b.att||0)*100):null;
 return`<div class="bc p${b.sp.p}"><div class="row"><span class="pf" style="gap:10px">${portrait(who(b.sp.id)||G.me,34)}<b>${esc(b.t)}</b></span><small>${b.lvl=="F"?"federal":"state"} · ${b.sp.id==0?"yours":esc(nmOf(b.sp.id)+" ("+b.sp.p+")")}${b.req?" · executive request":""}${b.cm?" · "+esc(cmName(b.cm)):""}${b.carry?" · carried by "+esc(nmOf(b.carry)):""}</small></div>
${stages(b)}<small class="m">${b.p.map(p=>D(p,h0(),b.lvl=="F")).join("; ")}.</small><p class="st">${esc(statusOf(b))}${mine&&(b.st=="committee"||b.st=="calendar")?` <span class="mo ${att>=55?"hi":att>=30?"mid":"lo"}" title="Momentum fades each quarter unless you work the bill.">momentum ${att>=55?"strong":att>=30?"fair":"fading"}</span>`:""}</p>
${mine||b.req?pathH(b):""}${b.st=="exec"&&G.off==(b.lvl=="F"?2:1)?deskH(b):""}<div>${B.join(" ")}</div>${mine&&(b.st=="committee"||b.st=="calendar")?`<button class="${open?"":"s"}" onclick="focusBill(${b.id})">${open?"Close campaign":"Run the campaign"}</button>${open?campaign(b):""}`:""}${histH(b)}</div>`}
function personalRecordH(m){
 const d=recentBreach(m);
 if(!d)return "";
 const handled=d.ackQ!=null;
 return `<section class="promise-record" aria-label="Promise history"><small>${qlab(d.end)} · Broken promise</small><p>${esc(d.t)}</p><strong>${handled?"Acknowledged "+qlab(d.ackQ):"Still unaddressed"}</strong></section>`;
}
function convoH(){const cv=G.cv;if(!cv)return"";const m=who(cv.mid),b=G.bills.find(x=>x.id==cv.bid);if(!m||!b)return"";
 const P=b.ver[b.ch]||b.p,v=V(m,bv(b,P)),lean=v>.3?"leaning yes":v>-.1?"undecided":v>-.6?"leaning no":"firmly opposed",pct=cl((v+1.2)/2.4,0,1)*100,
 bub=l=>{const me=l.startsWith("You: "),npc=l.startsWith(m.nm+": "),t=me?l.slice(5):npc?l.slice(m.nm.length+2):l;return me||npc?`<div class="bub ${me?"me":""}"><span class="who">${esc(me?G.me.nm:m.nm)}</span>${esc(t)}</div>`:`<p class="m meeting-note">${esc(t)}</p>`};
 const goal=m.obj&&m.obj.t?esc(m.obj.t.replace(/^(wants to|hopes to|is determined to)\s+/,"")):"";
 return`<section class="c cvx meeting-room" aria-label="Legislative negotiation">${scenePaintH("legislative-office","meeting-stage")}<header class="meeting-heading"><div><small class="command-kicker">Private legislative meeting · ${esc(dt())}</small><h2>${esc(b.t)}</h2></div><button class="s" onclick="cvAct('leave')">End meeting</button></header>
 <div class="meeting-grid"><aside class="meeting-person"><div class="meeting-portrait">${portrait(m,190,"priority")}</div><h3>${esc(m.nm)}</h3><p class="meeting-role">${PB(m.p)} ${esc(m.job)} · ${esc(FNAME(m.fac))}</p><div class="meeting-fact"><small>Relationship</small><b>${esc(relLbl(m))}</b></div>${personalRecordH(m)}${goal?`<div class="meeting-fact"><small>Political goal</small><span>${goal}</span></div>`:""}
 <div class="meeting-fact conversation-stance"><small>Current stance on this bill</small><div class="whip" style="background:linear-gradient(90deg,var(--no),var(--un),var(--ok));height:8px;position:relative"><i style="position:absolute;left:${pct}%;top:-3px;width:4px;height:14px;background:#fff;border-radius:2px"></i></div><b>${lean}</b></div></aside>
 <div class="meeting-dialogue"><div class="meeting-transcript" aria-label="Conversation transcript">${cv.lines.map(bub).join("")}</div>
 ${cv.pick?`<div class="n meeting-offers"><h3>What could you offer?</h3>${(cv.fx||[]).map(f=>`<div class="row"><span>${esc(f.l)}<br><small class="m">${esc(f.d)}</small></span><button class="s" onclick="cvAct('offer','${f.id}')">Offer</button></div>`).join("")||"<p class='m'>Nothing you can change would move them.</p>"}</div>`:""}
 <div class="meeting-response"><h3>${cv.opts.length?"Your response":"Meeting concluded"}</h3><div class="cho">${cv.opts.map(o=>`<button class="${o.id=="leave"||o.id=="back"?"s":""}" onclick="cvAct('${o.id}')">${esc(o.l)}</button>`).join("")}</div>${cv.opts.length?"":'<p class="m">End the meeting when you are ready to return to the chamber.</p>'}</div></div></div></section>`}
let HM="party";
// Read-only legislative agenda; existing bill cards own negotiation, amendments and votes.
function legislativeDeskH(ch,mine){
 if(pch()!==ch)return "";
 const order={calendar:0,committee:1,conference:2,exec:3},list=mine.filter(b=>Object.hasOwn(order,b.st)).slice().sort((a,b)=>order[a.st]-order[b.st]||a.id-b.id);
 const rows=list.slice(0,3).map(b=>`<div class="career-task"><div><small>${esc(STG[b.st]||b.st)}</small><b>${esc(b.t)}</b><small>${b.st==="committee"?"Work with the committee or request a hearing.":b.st==="calendar"?"Check the floor count, commitments and leadership.":b.st==="conference"?"Follow reconciliation of the versions.":"The executive is considering the bill."}</small></div><button class="s" onclick="G.foc=${b.id};render()">Open bill</button></div>`).join("");
 return `<section class="c career-brief"><div class="career-brief-head"><div><small class="command-kicker">Legislative agenda · ${esc(qlab(G.n.q))}</small><h3>Make your record in the chamber</h3><p>Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.</p></div><div class="career-brief-stat"><b>${list.length}</b><small>active bills here</small><b>${G.cap}</b><small>schedule slots</small></div></div><div class="career-tasks">${rows}<div class="career-task"><div><b>Draft legislation</b><small>Write a proposal and review its fiscal and policy effects before filing.</small></div><button onclick="tab='Draft';render()">Draft a bill</button></div></div></section>`;
}
// Recorded votes are historical, not predictions or a second simulation.
function rollcallDeskH(ch){
 const list=[...G.bills,...G.done].filter(b=>b.rcl?.ch===ch&&Array.isArray(b.rcl.y)&&Array.isArray(b.rcl.n));
 const time=b=>{const q=String((b.rc||[]).at(-1)?.q||""),m=q.match(/Q([1-4])\s+(\d{4})/);return m?+m[2]*4+ +m[1]:0};
 const b=list.sort((a,b)=>time(b)-time(a)||b.id-a.id)[0];
 if(!b)return '<section class="c rollcall-desk" aria-label="Recorded roll call"><small class="command-kicker">Chamber record</small><h3>Recorded roll call</h3><p class="m">No completed roll call is available for this chamber yet. The seating chart above shows the current alignment, not a recorded vote.</p></section>';
 const rc=b.rcl,groups=[["y","Yea",rc.y],["n","Nay",rc.n],["p","Present",rc.p||[]],["nv","Not voting",rc.nv||[]]],total=groups.reduce((n,x)=>n+x[2].length,0),q=(b.rc||[]).at(-1)?.q||"";
 return '<section class="c rollcall-desk" aria-label="Recorded roll call"><div class="rollcall-mast"><div><small class="command-kicker">Chamber record · '+esc(CHN[ch])+'</small><h3>'+esc(b.t)+'</h3><small class="m">'+esc(rc.kind)+' · '+esc(q)+'</small></div><span class="rollcall-stamp">Recorded vote</span></div><div class="rollcall-totals">'+groups.map(([k,label,ids])=>'<div class="rollcall-total vote-'+k+'" data-vote="'+k+'" data-count="'+ids.length+'"><small>'+label+'</small><strong>'+ids.length+'</strong></div>').join("")+'</div><div class="rollcall-bar" aria-hidden="true">'+groups.map(([k,label,ids])=>'<i class="vote-'+k+'" style="flex:'+ids.length+'"></i>').join("")+'</div><p class="m">'+total+' recorded members · Grouped by recorded choice, not current party or predicted support.</p><details class="rollcall-breakdown"><summary>View individual recorded votes</summary>'+groups.map(([k,label,ids])=>'<div class="rollcall-group"><b>'+label+' · '+ids.length+'</b><div class="rollcall-members">'+ids.map((id,i)=>{const m=who(id);return '<span class="rollcall-member vote-'+k+'" data-member="'+id+'" title="'+esc((m?.nm||"Member "+id)+" · "+label)+'" style="--reveal:'+Math.min(i,30)*12+'ms">'+esc(m?.nm||"Member "+id)+'</span>'}).join("")+'</div></div>').join("")+'</details></section>';
}
// Follow the player’s chamber on an office transition; preserve manual selection otherwise.
let CHVO=null;
// The chamber a screen opens on: your own seat, else the legislature you deal with (a governor, the state house; a president, Congress).
const homeCh=()=>pch()||(G.off==2?"USH":G.off==1?"SH":null);
function chvSync(all,po){po=po||homeCh();if(CHVO!==po){CHVO=po;if(po&&all.includes(po))CHV=po}if(!all.includes(CHV))CHV=all[0];return CHV}
function vL(){const all=CHALL.filter(c=>members(c).length);chvSync(all,pch());const ch=CHV,M=members(ch),ld=G.ld[ch],d=M.filter(m=>m.p=="D").length,pl=pch(),lead=who(ld.lead),mn=who(ld.min);
 const BL2=G.bills.filter(b=>b.ch==ch),mine=BL2.filter(b=>b.sp.id==0&&!b.req),other=BL2.filter(b=>!(b.sp.id==0&&!b.req)),DN=G.done.filter(b=>b.org==ch||b.ch==ch).slice(0,8),rule=ch=="USS"?"Cloture needs 60 of 100; fiscal bills may use budget reconciliation (51 votes) once a year; the Vice President’s party breaks ties.":FEDQ(ch)?"The Speaker controls the floor; the majority usually needs most of its own caucus.":"Simple majority; the governor may veto and 2/3 of each chamber overrides.";
 const exAw=G.bills.filter(b=>b.st=="exec"&&G.off==(b.lvl=="F"?2:1)),hb=HM[0]=="b"?BL2.find(b=>"b"+b.id==HM):null,mode=HM=="trust"?"trust":"party";
 const ldr=(m,t)=>`<div class="row"><span class="pf" style="gap:10px">${portrait(m.id!=null?m:{...m,id:(typeof pid75Syn=="function"&&p75On()?pid75Syn(m):m.nm.length*7+3)},34)}<span><small class="m">${t}</small><br>${m.id!=null?`<button class="lnk" onclick="openPro(${m.id})">${m.P?"You":esc(m.nm)}</button>`:`<b>${esc(m.nm)}</b>`} <small class="m">${m.p} · ${esc(FNAME(m.fac))}</small></span></span></div>`;
 return`<div class="tabs">${all.map(c=>`<button class="${c==ch?"on":""}" onclick="CHV='${c}';HM='party';render()">${CHN[c]}${pl==c?" ★":""}</button>`).join("")}</div>
 ${convoH()}${legislativeDeskH(ch,mine)}<div class="cols"><div class="c"><h3>${ic("chamber",14)} ${CHN[ch]} <select class="chamber-filter" onchange="HM=this.value;render()" aria-label="Color the chamber by" style="margin-left:auto;max-width:60%;min-width:0;text-overflow:ellipsis"><option value="party" ${HM=="party"?"selected":""}>Party and wing</option><option value="trust" ${HM=="trust"?"selected":""}>Trust in you</option>${BL2.slice(0,12).map(b=>`<option value="b${b.id}" ${HM=="b"+b.id?"selected":""}>Likely vote: ${esc(b.t.slice(0,32))}</option>`).join("")}</select></h3>${hemi(ch,{mode,bill:hb})}
 <div class="lgd" style="justify-content:center;margin-top:4px">${hb||mode=="trust"?`<i style="background:var(--ok)"></i>yes / trusts you <i style="background:var(--un)"></i>undecided <i style="background:var(--no)"></i>no / distrusts`:`<i style="background:hsl(210 38% 58%)"></i>Democrats (${d}) <i style="background:hsl(9 42% 58%)"></i>Republicans (${M.length-d}) · darker = further from the center`} · click any seat</div></div>
 <div class="c"><h3>Leadership</h3>${ldr(lead,LEADN[ch])}${ldr(mn,"Minority leader")}${ldr(FEDQ(ch)?G.prs:G.gov,FEDQ(ch)?"President":"Governor")}${ch=="USS"&&typeof vpOf=="function"&&vpOf()?ldr(vpOf(),"Vice President · presides, breaks ties"):""}<p class="m" style="margin-top:10px">${ld.maj=="D"?"Democratic":"Republican"} majority. ${rule}</p><p class="m">${pl==ch?"You sit on: "+(G.cm[ch].filter(c=>c.mem.includes(0)).map(c=>esc(c.nm)+(c.chair==0?" (chair)":"")).join(", ")||"no committees"):"You are not a member of this chamber."}</p></div></div>
 ${exAw.length?`<div class="c"><h3>Awaiting your signature</h3>${exAw.map(bCard).join("")}</div>`:""}
 ${rollcallDeskH(ch)}${cauH()}<div class="c"><h3>${ic("draft",14)} Your bills here</h3>${mine.length?mine.map(bCard).join(""):"<p class='m'>You have no bills in this chamber. Draft one in the Drafting desk, or answer a constituent’s letter in the Office to find something worth fighting for.</p>"}</div>
 <div class="c"><h3>Committees</h3><table style="width:100%;border-collapse:collapse">${G.cm[ch].map(c=>`<tr class="n"><td>${esc(c.nm)}</td><td class="m">${c.mem.length} members</td><td>Chair ${who(c.chair)?`<button class="lnk" onclick="openPro(${c.chair})">${esc(who(c.chair).nm)}</button> (${esc(who(c.chair).p)})`:"?"}</td></tr>`).join("")}</table>
 ${pl==ch?`<p class="m">Request seats: ${[0,1].map(i=>`<select aria-label="Committee seat preference ${i+1}" onchange="setPcm(${i},this.value)"><option value="">—</option>${COMS.map(c=>`<option value="${c[0]}" ${(G.pcm||[])[i]==c[0]?"selected":""}>${c[1]}</option>`).join("")}</select>`).join(" ")}</p>`:""}</div>
 <details class="c"><summary><b>Routine business in the ${CHN[ch]}</b> <small class="m">(${other.length} bill${other.length==1?"":"s"}, handled by the chamber)</small></summary>${other.map(bCard).join("")||"<p class='m'>Nothing pending.</p>"}</details>
 ${resolvedH(DN)}`}
function resolvedH(DN){return`<div class="c"><h3>Recently resolved</h3>${DN.length?DN.map(b=>`<div class="n"><b>${esc(b.t)}</b> <small class="m">${STG[b.st]} · ${b.sp.id==0?"yours":esc(nmOf(b.sp.id))+" ("+b.sp.p+")"}</small><p class="m">${esc(b.why||"")}</p>${histH(b)}</div>`).join(""):"<p class='m'>None yet.</p>"}
 <details><summary class="m">Full legislative record (${G.done.length+G.arch.length} bill${G.done.length+G.arch.length==1?"":"s"})</summary>${G.done.slice(8).concat(G.arch).slice(0,200).map(b=>`<div class="n"><b>${esc(b.t)}</b> <small class="m">${esc(b.q0||"")} · ${esc(STG[b.st]||b.st)} · ${b.sp.id==0?"yours":esc(nmOf(b.sp.id))}</small><br><small class="m">${esc(b.why||"")}</small>${b.slim?"":histH(b)}</div>`).join("")}</details></div>`}
// ---- Office
const KT={chair:"var(--br)",vetow:"var(--R)",ask:"var(--br)",con:"var(--ok)",grp:"var(--D)",sto:"var(--R)",hear:"var(--ok)",obj:"var(--br)",floor:"var(--R)",fail:"var(--mut)",vote:"var(--R)",exec:"var(--ac)",sx:"var(--br)"};
// What to call the person on a card: a department head acting in office is named by the post, not by the job they held before.
function itemRole(it,m){const post=it.k==="exec"&&it.ag&&!m.P&&(G.off===1||G.off===2)?((typeof AGT!=="undefined"&&AGT[G.off===2?"F":"S"])||{})[it.ag]:"";return post||m.job}
function itemH(it){const m=it.mid?who(it.mid):null,left=it.due-G.n.q;
 // An action that needs an office is not offered to someone who holds none (inboxAct refuses it too).
 const campaign=it.k==="camp",stale=campaign&&campaignMessageClosed(it);
 const ad=campaign&&!stale&&["atk","gaf"].includes(it.sub)?campaignAdCost(it,G.camp):null;
 const clot=it.k==="floor"&&it.sub==="clot"&&clotureOfferClosed(it,G.bills.find(b=>b.id===it.bill));
 const closed=stale||clot||expiredInvitation(it,m),full=!closed&&slotInvitation(it)&&G.cap<1;
 const outside=it.k==="con"&&G.off<0;
 const opts=closed?[{id:"dismiss",l:"Dismiss"}]:it.opts.filter(o=>!(outside&&(o.id==="help"||o.id==="pledge")));
 return`<div class="it" style="border-left-color:${KT[it.k]||"var(--br)"}"><div class="row"><span class="pf" style="gap:10px;align-items:flex-start">${m?`<button class="lnk" onclick="openPro(${m.id})" aria-label="Open profile">${portrait(m,40)}</button>`:""}<span><small class="tag">${KIND[it.k]||"Note"}</small><b>${esc(it.t)}</b></span></span><small class="m">${left<=1?"Decide before advancing":left+" quarters left"}</small></div>
 <p>${esc(it.body)}</p>${m?`<small class="m">${esc(itemRole(it,m))} · ${relLbl(m)}${m.rv?" · your rival":""}</small>`:""}${it.why?`<p class="why"><b>Why it matters:</b> ${esc(it.why)}</p>`:""}
 ${stale?'<p class="m">This campaign request no longer applies. Dismiss it at no cost.</p>':clot?'<p class="m">This cloture compromise no longer applies. Dismiss it at no cost.</p>':closed?'<p class="m">This invitation is no longer available. Dismissing it has no cost.</p>':full?'<p class="m">Your schedule is full. You can still choose a free response.</p>':""}
 ${outside&&opts.length<it.opts.length?'<p class="m">Casework and legislative pledges require elected office.</p>':""}
 ${ad!=null?`<p class="m">Campaign funds ${hqMoney(G.cash)} · Ad cost ${hqMoney(ad)}${G.cash<ad?" · Insufficient funds":""}${it.sub==="atk"&&G.cap<1?" · No town hall slots":""}</p>`:""}
 <div>${opts.map((o,i)=>{
  const blocked=(full&&o.id==="yes")||(ad!=null&&((o.id==="ad"&&G.cash<ad)||(o.id==="town"&&G.cap<1)));
  return `<button class="${i?"s":""}" ${blocked?"disabled":""} onclick="inboxAct(${it.id},'${o.id}')">${esc(optL(it,o))}</button>`;
 }).join(" ")}</div></div>`}
function briefSource(){if(G.off<0)return G.me.cit===2?"from your organizing notes":"from your own notes";if(G.off===2)return G.stf?"from your chief of staff":"from your own desk";if(G.off===1)return G.stf?"from your chief of staff":"from your own desk";return G.stf?"from your legislative director":"from your own desk"}
function briefing(){const h=h0(),H=h.hist||[],pv=H.length>1?H[H.length-2]:null,du=pv?h.u-pv[0]:0,P=[],mine=G.bills.filter(b=>b.sp.id==0&&!b.req),fed=G.off===2;
 if(fed){const n=G.n||{};P.push(`Nationally, unemployment is ${f1(n.u)}%, inflation ${f1(n.inf)}% and growth ${f1(n.gg)}% a year. ${n.u>=6?"Jobs are the country’s first complaint.":n.inf>=4?"Prices are the country’s first complaint.":"The economy is steady enough that other questions dominate Washington."}`)}
 else P.push(`Unemployment in ${sn(G.home)} is ${f1(h.u)}%${pv?`, ${Math.abs(du)<.05?"unchanged":du>0?"up":"down"} ${Math.abs(du).toFixed(1)} points on last quarter`:""}; average pay is ${f1(h.w)}k and ${f1(h.pov)}% of residents live below the poverty line.`);
 const ch=pch(),ld=ch?G.ld[ch]:null;
 if(ld){const M=members(ch),d=M.filter(m=>m.p==="D").length,mj=Math.max(d,M.length-d);P.push(`The ${CHN[ch]} is ${ld.maj==="D"?"Democratic":"Republican"}-controlled, ${mj} to ${M.length-mj}. ${ld.maj==G.me.p?"Your party sets the agenda; your standing with leadership is what protects your bills.":"You are in the minority: your bills move only if the majority lets them, or if you give its members a reason to."}`)}
 else if((fed||G.off===1)&&G.ld){const chs=(fed?["USH","USS"]:["SH","SS"]).filter(c=>members(c).length>0),parts=chs.filter(c=>G.ld[c]).map(c=>{const M=members(c),d=M.filter(m=>m.p==="D").length,mj=Math.max(d,M.length-d);return`the ${CHN[c]} is ${G.ld[c].maj==="D"?"Democratic":"Republican"}-controlled, ${mj} to ${M.length-mj}`}),own=chs.filter(c=>G.ld[c]&&G.ld[c].maj===G.me.p).length;
  if(parts.length)P.push(`${parts.join("; ")}. ${own===chs.length?(chs.length>1?"Your party holds both chambers":"Your party holds the legislature")+", so your agenda is easier but never automatic.":own?"Your party holds only one chamber, so a request has to pass the other to count.":(chs.length>1?"The other party holds both chambers":"The other party holds the legislature")+"; a request that cannot pass there is not a strategy."}`.replace(/^./,x=>x.toUpperCase()))}
 if(mine.length){const b=mine.slice().sort((a,c)=>(c.att||0)-(a.att||0))[0];P.push(`Your bill “${b.t}” is ${(STG[b.st]||b.st).toLowerCase()}: ${statusOf(b)}${mine.length>1?` ${mine.length-1} other bill${mine.length>2?"s":""} of yours ${mine.length>2?"are":"is"} also in motion.`:""}`)}
 const w=[];if((G.dl||[]).some(d=>d.st==="open"&&d.by==="me"))w.push("a promise you made is still open");const rv=CHALL.flatMap(members).find(m=>m.rv&&!m.P&&m.rel<-30);if(rv)w.push(`${rv.nm} is working against you`);
 if(w.length)P.push(w.join(", and ").replace(/^a/,"A")+".");
 return P.slice(0,3)}
function togglePlat(k){G.plat=G.plat||[];const i=G.plat.indexOf(k);if(i>=0)G.plat.splice(i,1);else if(G.plat.length<3)G.plat.push(k);else msg="A platform has room for three promises. Drop one first.";render()}
// A platform choice is a toggle, so its chosen state is carried by a class the design
// layer can style; an inline colour left it indistinguishable from a passive chip.
const platChips=()=>{G.plat=G.plat||[];return Object.keys(CATS).map(k=>`<button class="s plat-chip${G.plat.includes(k)?" on":""}" aria-pressed="${G.plat.includes(k)}" onclick="togglePlat('${k}')">${G.plat.includes(k)?"✓ ":""}${CATS[k][0].toUpperCase()+CATS[k].slice(1)}</button>`).join("")};
// your agenda: for each promise on the platform, where your own legislation on it stands and what to do next (read-only; never creates anything)
// An executive order's laws, read for the issues they touch (the same reading a bill gets).
function ordHas(o,k){try{const r=o.refs&&o.refs[0],s=r&&G.S[r[0]],L=s&&(s.laws||[]).find(x=>x.id==r[1]);return!!L&&bx({p:(L.items||[]).map(i=>i.p)}).iss.has(k)}catch(e){return false}}
function agendaOf(k){const xl=G.off==1?"S":G.off==2?"F":null,mine=[...G.bills,...G.done].filter(b=>b.sp&&(xl?!!b.req&&b.lvl==xl:b.sp.id==0&&!b.req)&&bx(b).iss.has(k)).sort((x,y)=>(y.q0||0)-(x.q0||0)),law=mine.find(b=>b.st=="law"),live=mine.find(b=>b.st!="law"&&b.st!="dead"),dead=mine.find(b=>b.st=="dead"),ord=xl&&G.ex?G.ex.ord.find(o=>o.l==xl&&!o.by&&o.st=="active"&&ordHas(o,k)):null;
 const lk=b=>`<button class="s" onclick="tab='Legislature';HM='b${b.id}';render()">${esc(b.t)}</button>`,dr="";
 if(law)return{c:"up",t:"Delivered",d:`${lk(law)} became law.`};
 if(ord&&!live)return{c:"m",t:"By order",d:`Your order “${esc(ord.nm)}” is in force. An order lasts only until a court or a successor ends it; a law would last. ${introOpts().length?dr.replace("Draft a bill","Request a bill"):""}`};
 if(live){const w={committee:"is in committee. Meet the chair and the swing members before the vote.",calendar:"is waiting for a floor vote. Count your votes first.",conference:"is in conference between the chambers.",exec:"is on the executive’s desk."}[live.st]||"is moving.";return{c:"m",t:"In progress",d:`${lk(live)} ${w}`}}
 if(dead)return{c:"dn",t:"Stalled",d:`${lk(dead)} failed: ${esc(String(dead.why||"it did not pass").replace(/\.$/,""))}. Redraft it or build more support.`+" "+dr};
 return{c:"m",t:"Not started",d:`${xl?"You have sent the legislature no request on this yet.":"No bill of yours addresses this yet."} ${introOpts().length?dr:"Win a seat to introduce one."}`}}
function agendaH(){const P=G.plat||[];if(!P.length||G.off<0)return""; return`<div class="c office-agenda"><header class="office-sec-head"><div><small class="command-kicker">Responsibilities</small><h3>${ic("target",14)} Your agenda</h3><p class="m office-agenda-sub">Each promise on your platform, and where your own legislation on it stands.</p></div><button class="s" onclick="tab='Draft';render()">Draft a bill</button></header>${P.map(k=>{const x=agendaOf(k);return`<div class="row n" style="align-items:flex-start;gap:12px"><span style="min-width:120px"><b>${CATS[k][0].toUpperCase()+CATS[k].slice(1)}</b><br><small class="${x.c}">${x.t}</small></span><span class="m" style="flex:1">${x.d}</span></div>`}).join("")}</div>`}
function platH(){G.plat=G.plat||[];return`<div class="c"><h3>${ic("flag",14)} Your platform ${hp("plat")}</h3><p class="m" style="margin-top:0">Choose up to three issues you promised to work on.</p>${Object.keys(CATS).map(k=>{const on=G.plat.includes(k),acted=[...G.bills,...G.done].some(b=>b.sp.id==0&&!b.req&&b.qn!=null&&G.n.q-b.qn<4&&bx(b).iss.has(k));return`<label class="row n" style="cursor:pointer"><span><input type="checkbox" ${on?"checked":""} onchange="togglePlat('${k}')"> ${CATS[k][0].toUpperCase()+CATS[k].slice(1)}</span><small class="${on?(acted?"up":"m"):"m"}">${on?(acted?"acted this year":"no action this year"):""}</small></label>`}).join("")}</div>`}
function cauH(){const ch=pch();if(!ch||CHV!=ch)return"";const cs0=(G.cau||[]);if(!cs0.length)return`<div class="c"><h3>${ic("people",14)} Caucuses</h3><p class="m" style="margin:0">No caucuses have formed yet. They appear once enough members share a concern.</p></div>`;
 return`<div class="c"><h3>${ic("people",14)} Caucuses ${hp("cau")}</h3>${cs0.map(c=>{const L=who(c.lead),me=c.mem.includes(0),n=c.mem.length,d=c.mem.filter(id=>id&&who(id)&&who(id).p=="D").length,live=G.bills.filter(b=>b.cau&&b.cau[c.id]&&["committee","calendar","floor"].includes(b.st)).slice(0,3);
 return`<div class="row n" style="align-items:flex-start"><span><b>${esc(c.nm)}</b>${c.bip?" · bipartisan":""}<br><small class="m">Chair ${L?esc(nmOf(L.id)):"?"} · ${n} members (${d} D, ${n-d-(me?1:0)} R${me?", you":""})${live.length?" · "+live.map(b=>(b.cau[c.id]>0?"backs ":"opposes ")+"“"+esc(b.t)+"”").join("; "):""}</small></span><button class="s" onclick="${me?"cauLeave":"cauJoin"}(${c.id})">${me?"Leave":"Ask to join (1 slot)"}</button></div>`}).join("")}</div>`}
// optional first-term suggestions drawn from the player's own district and situation; each ticks itself off when you do it
function guideItems(){const me=G.me,dk=DK.find(x=>x.k==(me.dst&&me.dst.ar))||DK[1],k=dk.pri[0],mine=[...G.bills,...G.done].filter(b=>b.sp.id==0&&!b.req),ch=pch(),ld=ch&&G.ld[ch],met=G.met||{};
 return[[`Take up ${CATS[k]}, the top concern in ${esc(me.dst?me.dst.nm:"your district")}`,mine.some(b=>bx(b).iss.has(k)),"Draft a bill on it (Drafting), or amend someone else’s."],
  ["Earn one colleague’s trust",CHALL.flatMap(members).some(m=>!m.P&&m.rel>=8),"Talk to a member about a bill (open a bill, then Talk). People who trust you vote with you."],
  ["Meet your chamber’s leader",!!(ld&&met[ld.lead]),"Leaders schedule floor votes. Find them in the Chamber."],
  ["Join a caucus that shares a concern",(G.cau||[]).some(c=>c.mem.includes(0)),(G.cau||[]).length?"See the Caucuses card in the Chamber.":"Caucuses form once enough members share a concern, usually in the second year."],
  ["Get a bill through committee",mine.some(b=>["calendar","floor","exec","law","signed"].includes(b.st)||b.st=="law"),"Committee chairs decide; their trust and an amendment or two help."]]}
function guideH(){if(G.guideOff||G.off!=0||G.n.q>=16||!G.me.dst)return"";const L=guideItems(),n=L.filter(x=>x[1]).length;
 return`<div class="c"><h3>${ic("flag",14)} Your first term ${hp("guide")} <button class="s" style="float:right;padding:1px 8px" onclick="G.guideOff=1;render()">Hide</button></h3><p class="m" style="margin:0 0 6px">Suggestions, not orders (${n} of ${L.length} done). Every career is different; do what suits you.</p>${L.map(x=>`<div class="row n"><span>${x[1]?"✔":"○"} ${x[0]}</span><small class="m">${x[1]?"":x[2]}</small></div>`).join("")}</div>`}
const dAn=(w,c)=>{const a=/^[aeiou]/i.test(w)?"an":"a";return c?a[0].toUpperCase()+a.slice(1)+" "+w:a+" "+w};
function distH(){const me=G.me,d=me.dst;if(!d||G.off<0||!me.P)return"";const k=DK.find(x=>x.k==d.ar)||DK[1],dl=me.dl!=null?me.dl:d.dl,mg=Math.abs(Math.round(dl)),side=dl>0?"Democratic":"Republican",own=(dl>0)==(me.p=="D"),kind=mg>=22?"safe":mg>=10?"leaning":"competitive",tr=k.tr>.4?"drifting Democratic":k.tr<-.4?"drifting Republican":"politically stable";
 const sw=d.sw,top=Object.entries(G.sal||{}).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>CATS[x[0]]).filter(Boolean),h=G.S[G.home];
 // A statewide or national office does not answer to one district. The district archetype's
 // income index, industry label and drift describe a single seat, so the governor and the
 // president read the figures their own level of government actually keeps: the state's
 // unemployment and pay against the national average, the balance of the chamber they face,
 // and the states' own partisan lean.
 let politics,economy;
 if(sw){const ids=Object.keys(G.S),dm=ids.filter(id=>G.S[id].lean>0).length,nat=(()=>{let p=0,u=0,w=0;for(const id in G.S){const s=G.S[id];p+=s.pop;u+=s.u*s.pop;w+=s.w*s.pop}return{u:p?u/p:h.u,w:p?w/p:h.w}})();
  const fd=G.ld&&G.ld[sw==2?"USH":"SH"],fdp=fd&&fd.maj,fdl=fdp?`the ${CHN[sw==2?"USH":"SH"]} is held by the ${fdp=="D"?"Democrats":"Republicans"}`:"";
  if(sw==2){politics=`${dm} of ${ids.length} states lean Democratic and ${ids.length-dm} Republican; ${fdl||"the House balance is not yet settled"}.`;
   economy=`Unemployment ${f1(nat.u)}% and average pay $${f1(nat.w)}k, weighted across the states.`}
  else{politics=`${kind[0].toUpperCase()+kind.slice(1)}: ${mg?`${side} by ${mg} point${mg==1?"":"s"}`:"evenly split"} (${own?"your party’s ground":"the other party’s ground"}); ${fdl||"the legislature is still organizing"}.`;
   economy=`Unemployment ${f1(h.u)}%, ${f1(h.u)==f1(nat.u)?"the same as":h.u>nat.u?"above":"below"} the national ${f1(nat.u)}%; average pay $${f1(h.w)}k.`}
 } else{politics=`${kind[0].toUpperCase()+kind.slice(1)}: ${mg?`${side} by ${mg} point${mg==1?"":"s"} (${own?"your party’s ground":"the other party’s ground"})`:"evenly split"}; ${tr}`;
  economy=`${esc(IND[d.ind][1])}; ${Math.abs(Math.round(d.inc*100-100))?`incomes ${Math.abs(Math.round(d.inc*100-100))}% ${d.inc>=1?"above":"below"} the state average`:"incomes at the state average"}`}
 return`<div class="c constituency-record"><h3>${ic("map",14)} ${sw?"Your constituency":"Your district"}: ${esc(d.nm)} ${hp("dist")}</h3><p class="m" style="margin:0 0 6px">${sw==2?"You answer to the whole country: every state, city and farm.":sw?`You answer to every voter in ${sn(G.home)}: its cities, suburbs and farms alike.`:`${dAn(k.n,1)} district in ${sn(G.home)}: ${k.dem}.`}</p><div class="row n"><span>Politics</span><b>${politics}</b></div><div class="row n"><span>Economy</span><b>${economy}</b></div><div class="row n"><span>What constituents care about</span><b>${(sw&&top.length?top:k.pri.map(x=>CATS[x])).join(", ")}</b></div></div>`}

// first-day checklist: every step reflects real state and marks itself done
const fdOK=()=>{const pl=Math.min(3,(G.plat||[]).length),ans=(G.inbox||[]).some(i=>i.st!="open"),bill=[...G.bills,...G.done].some(b=>b.sp&&b.sp.id==0&&!b.req);return[pl>=3,ans,bill]};
function fdSteps(){const ok=fdOK(),ni=typeof openI==="function"?openI().length:0,go=(t,l)=>` <button class="s" style="margin-left:8px;padding:2px 10px" onclick="G.intro=0;tab='${t}';PRO=null;render()">${l}</button>`,
 inbox=ok[1]?["Answer your <b>inbox</b>: constituents, groups and colleagues are asking for things, and answering well builds standing.",true]:ni?[`Answer your <b>inbox</b>: ${ni} matter${ni==1?" is":"s are"} waiting for you. Constituents, groups and colleagues ask for things, and answering well builds standing.${go("Office","Open your desk")}`,false]:["Your <b>inbox</b> is empty for now. Constituents, groups and colleagues will write as quarters pass; the number beside Office in the left rail shows what is waiting.","w"],
 np=(G.plat||[]).length,T=[[np&&np<3?`Your <b>platform</b> has ${np} of 3 issues. You may add ${3-np} more below, or continue as it is. Voters will hold you to what you file.`:"Choose your <b>platform</b> below (up to three issues). Voters will hold you to them.",np&&np<3?"w":ok[0]],inbox,(G.off===1||G.off===2)?[`Open the <b>Executive</b> tab to meet your cabinet and see which department needs you first.${go("Executive","Open the Executive tab")}`,null]:[`Open the <b>Drafting</b> desk, write your first bill, then work it through committee in the Chamber.${ok[2]?"":go("Draft","Open the Drafting desk")}`,ok[2]],[`Click any <b>${G.off===1||G.off===2?"department head":"seat"}</b> or portrait to read a politician’s dossier before you ask them for anything.${G.off===1||G.off===2?"":go("Legislature","Open the Chamber")}`,null]];
 return T.map((t,i)=>`<div class="step ${t[1]===true?"done":""}"><i>${t[1]===true?"✓":t[1]===null?"i":t[1]==="w"?"…":i+1}</i><span>${t[0]}${t[1]===true?' <small class="m">Done.</small>':""}</span></div>`).join("")}
function fdDone(){const n=(G.plat||[]).length;return n>=3?`<div class="fdd"><span>${ic("flag",14)} Platform filed: ${G.plat.map(k=>CATS[k]).join(", ")}.</span><button class="big" onclick="G.intro=0;msg='Platform filed. Your first term begins.';render()">Continue to your desk</button></div>`:n?`<div class="fdd"><span>You may add ${3-n} more issue${3-n==1?"":"s"}, or continue now.</span><button class="s" onclick="G.intro=0;render()">Continue with ${n}</button></div>`:""}
// The governor and the President open on their own briefing: they run a government and answer to a legislature, they do not sit in a district.
function firstDayExec(){const me=G.me,gv=G.off===1,h=h0(),nat=G.n||{},lean=Math.round(h.lean||0),
 chs=(gv?["SH","SS"]:["USH","USS"]).filter(ch=>members(ch).length>0),hold=chs.map(ch=>{const L=G.ld&&G.ld[ch],M=members(ch),d=M.filter(m=>m.p==="D").length,mj=Math.max(d,M.length-d);return L?`the ${CHN[ch]} is held by the ${L.maj==="D"?"Democrats":"Republicans"}, ${mj} to ${M.length-mj}`:""}).filter(Boolean),
 mine=chs.every(ch=>G.ld&&G.ld[ch]&&G.ld[ch].maj===me.p),conc=Object.entries(G.sal||{}).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>CATS[x[0]]);
 const where=gv?`You are Governor of ${sn(G.home)}, a state of ${f2(h.pop)} million where voters lean ${lean>=0?"Democratic":"Republican"} by ${Math.abs(lean)} point${Math.abs(lean)==1?"":"s"}${(me.p=="D")==(lean>0)?", which favors your party":", which is against your party"}. Unemployment is ${f1(h.u)}%, average pay $${f1(h.w)}k${conc.length?`, and residents write mostly about ${conc.join(" and ")}`:""}.`
  :`You are President of the United States. Nationally, unemployment is ${f1(nat.u)}%, inflation ${f1(nat.inf)}% and growth ${f1(nat.gg)}% a year${conc.length?`, and the letters you receive are mostly about ${conc.join(" and ")}`:""}.`;
 return`<div class="doc"><div class="ch">${ic("flag",13)} First day in office<button class="s" style="margin-left:auto;padding:3px 12px" onclick="G.intro=0;render()" aria-label="Close the first-day briefing">Close briefing</button></div><div class="memo"><div class="dateline">Welcome, ${esc(me.nm)}</div>
 <p>${where}</p>
 ${hold.length?`<p>Laws are made by the ${gv?"legislature":"Congress"}, and it holds the money: ${hold.join(" and ")}. ${mine?(chs.length>1?"Both chambers are held by your party":"The legislature is held by your party")+", which makes your agenda easier but not automatic.":(chs.length>1?"At least one chamber is held by the other party":"The other party holds the legislature")+", so every request has to be negotiated."} You sign or veto what it passes.</p>`:""}
 <details class="fd-more"><summary>How the office works</summary><p><b>Your responsibilities:</b> run the departments through the people you appoint, sign or veto bills, issue orders within your legal authority, and answer the crises that reach your desk. Routine government runs without you.</p>
 <p><b>Along the top:</b> the <b>schedule</b> is how many actions you can take each quarter and refills when you advance; the <b>discretionary fund</b> pays senior aides, so spend it when you need more hands; <b>campaign funds</b> matter only when you run again. Hover any of them for details.</p></details>
 ${fdSteps()}<p style="margin-bottom:4px"><b>Your platform</b> ${hp("plat")} <small class="m">${(G.plat||[]).length} of 3 chosen</small></p>${platChips()}${fdDone()}</div></div>`}
function firstDay(){if(G.off===1||G.off===2)return firstDayExec();const h=h0(),me=G.me,ch=pch(),ld=ch?G.ld[ch]:null,N=SIZES[G.home],bg=BGS.find(b=>b.id==me.bg),conc=Object.entries(G.sal||{}).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>CATS[x[0]]);
 return`<div class="doc"><div class="ch">${ic("flag",13)} First day in office<button class="s" style="margin-left:auto;padding:3px 12px" onclick="G.intro=0;render()" aria-label="Close the first-day briefing">Close briefing</button></div><div class="memo"><div class="dateline">Welcome, ${esc(me.nm)}</div>
 <p>You represent ${me.dst?`${esc(me.dst.nm)}, ${dAn((DK.find(x=>x.k==me.dst.ar)||DK[1]).n)} district`:"a district"} in ${sn(G.home)}, a state of ${f2(h.pop)} million where the voters lean ${h.lean>=0?"Democratic":"Republican"} by ${Math.abs(Math.round(h.lean))} point${Math.abs(Math.round(h.lean))==1?"":"s"}${(me.p=="D")==(h.lean>0)?", which favors your party":", which is against your party, so every win has to be earned"}. Unemployment is ${f1(h.u)}%, average pay $${f1(h.w)}k${conc.length?`, and your constituents write mostly about ${conc.join(" and ")}`:""}.</p>
 ${ld?`<p>The ${CHN[ch]} (${N?N[0]:""} seats) is held by the ${ld.maj=="D"?"Democrats":"Republicans"}, led by ${esc(nmOf(ld.lead))}. Governor ${esc(G.gov.nm)} (${G.gov.p}) holds the veto.${bg?` Before politics you were ${aAn(bg.job)} ${esc(bg.job)}; ${esc(bg.d.toLowerCase())}`:""}</p>`:""}
 <details class="fd-more"><summary>How the office works</summary><p><b>Your responsibilities:</b> introduce and shepherd legislation, answer constituents, keep your word, and stay electable. Routine business in the chamber runs without you.</p>
 <p><b>Along the top:</b> the <b>schedule</b> is how many actions you can take each quarter and refills when you advance; the <b>office budget</b> pays staff, so spend it when a bill needs more hands; <b>campaign funds</b> matter only once you run for office. Hover any of them for details.</p></details>
 ${fdSteps()}<p style="margin-bottom:4px"><b>Your platform</b> ${hp("plat")} <small class="m">${(G.plat||[]).length} of 3 chosen</small></p>${platChips()}${fdDone()}</div></div>`}

// ---- the election forecast: date, money on hand against what a race for this seat takes, and the way to raise it (while there is still time)
function officeElectionH(){const E=electionPrep();if(!E)return"";
 // Where the real-scale money layer exists (mny: office and state), the card prints real dollars for this state; otherwise the game's own units.
 const M=x=>typeof mny=="function"?mny(x,E.key,G.home):balMon(x);
 // The cost is what winners really spent (mreal, in $k, per office and state), not the game's own "well funded" line, which is the same flat figure in every state.
 const avg=typeof mreal=="function"&&typeof usdM=="function"?usdM(mreal(E.key,G.home)/1000):"";
 const near=E.qs<=2?"last":E.qs<=4?"soon":"plan",
  head=near==="last"?"The election is almost here":near==="soon"?"Start raising money now":"Plan your campaign money",
  when=E.qs<=0?"This is the election quarter.":`${E.qs} quarter${E.qs==1?"":"s"} away`,
  need=`At about ${M(E.per)} per slot, you need about ${E.slots} slot${E.slots===1?"":"s"} to reach ${M(E.well)}. ${E.available} schedule slot${E.available===1?" remains":"s remain"} before election day at current staffing.${E.slots>E.available?" Plan to run on less.":""}`;
 return`<section class="c office-election office-election-${near}" aria-label="Election forecast"><header class="office-sec-head"><div><small class="command-kicker">Election day ${esc(E.day)} · ${esc(when)}</small><h2>${esc(head)}</h2></div></header>
  <p>${avg?`The average winning campaign for ${esc(E.name)} costs about <b>${avg}</b>.`:`A well-funded race for ${esc(E.name)} takes about <b>${M(E.well)}</b>.`} You have <b>${M(Math.max(0,E.have))}</b>. ${esc(need)} Money buys advertising and field work; it does not win the race by itself.</p>
  ${E.fil?`<p class="m">${E.fil.open?`Filing closes ${esc(E.fil.txt)}${E.fil.left==null?"":E.fil.left<=0?", this quarter":`, ${E.fil.left} quarter${E.fil.left==1?"":"s"} from now`}.`:"The filing deadline for this election has passed."}</p>`:""}
  ${E.bar?`<p class="m">Before you can file: ${esc(E.bar)}.</p>`:""}
  <div class="office-act-row"><button onclick="fund()" ${G.cap<1?'disabled title="Your schedule is full this quarter."':""}>Raise money (1 slot)</button> <button class="s" onclick="tab='Elections';render()">Open the Elections tab</button></div></section>`}
// ---- the Office command centre -------------------------------------------------
// One authoritative count of what actually awaits the player: inbox requests,
// developing situations that need a choice, and bills awaiting a signature.
// Pure: reads state, creates nothing, consumes no random numbers.
function officeWork(){
 let inbox=[];try{inbox=G.inbox.filter(officeInboxItem).sort(inboxOrder)}catch(e){}
 let dec=[],other=[],brk=null;
   // An out-of-office story is not a sitting official's business. The story still closes on
  // the next tick, but the desk must never show "Out of office" to someone in office.
  try{if(typeof sxOpen==="function"){const home=sxOpen().filter(s=>s.sc==G.home&&!(s.k==="out"&&G.off>=0));
  dec=home.filter(s=>sxStatus(s).k=="decide");other=home.filter(s=>sxStatus(s).k!="decide");brk=dec.find(s=>s.urg)||null}}catch(e){}
 const sig=(G.bills||[]).filter(b=>b.st=="exec"&&G.off===(b.lvl=="F"?2:1));
 return{inbox,dec,other,brk,sig,total:inbox.length+dec.length+sig.length}}
const officeRoom=()=>G.off===2?"Oval Office":G.off===1?"Governor’s Mansion":G.off===4?"House of Representatives":G.off===5?"United States Senate":G.off===3?"State Senate":G.off===0?"State legislature":G.me&&G.me.held?"Returning to public life":G.me&&G.me.cit===2?"Community organizing":"Your political journey";
// One plain sentence about the player's actual situation, never a second scoreboard.
function officeSituation(){
 const nxt=calendar().find(e=>e.k=="elect");
 if(G.off===1||G.off===2){const l=G.off===1?"S":"F",A=ags(l),vac=A.filter(a=>!headOf(a)).length,cs=G.ct.cs.filter(x=>x.st!="closed").length,ord=(G.ex?G.ex.ord:[]).filter(o=>o.l==l&&o.st=="active").length;
  return`${vac?`${vac} department${vac>1?"s":""} without a confirmed head.`:"Every department has a confirmed head."} ${cs?`${cs} case${cs>1?"s":""} before the courts.`:"No case is before the courts."} ${ord?`${ord} order${ord>1?"s":""} in force.`:"No orders in force."}`}
 if(G.off>=0){const mine=G.bills.filter(b=>b.sp.id==0&&!b.req),ch=pch(),nxt2=calendar().find(e=>e.k=="elect"),ten=G.yrs>=1?`${Math.floor(G.yrs)} year${Math.floor(G.yrs)==1?"":"s"} in office`:"In your first year in office";
  return`${ten}${nxt2?`; the next general election is ${nxt2.lab}`:""}. ${mine.length?`${mine.length} of your bill${mine.length==1?" is":"s are"} moving through the ${CHN[ch]||"legislature"}.`: "No bill of yours is moving yet."}`}
 if(G.me&&G.me.cit)return`You hold no office. ${nxt?`The next election is ${nxt.lab}.`:"Build a base and watch for the next opening."}`;
 return`You hold no office. ${nxt?`The next election is ${nxt.lab}.`:"Watch the calendar for the next opening."}`}
function officeHeaderH(former=false){
 const me=G.me,fed=G.off===2,party=me.aff==="I"?`Independent, caucusing with the ${me.p==="D"?"Democrats":"Republicans"}`:me.p==="D"?"Democrat":"Republican",art=officeSceneH(G.off,"",((G.home||"OH").charCodeAt(0)+G.off+3));
 return`<section class="office-head${art?" has-art":""}${former?" office-head-comeback":""}" data-office="${G.off}" aria-label="Your office">${art}
  <button class="office-head-portrait lnk" onclick="openPro(0)" aria-label="Open your own dossier" title="Open your own dossier">${portrait(me,170,"priority")}</button>
  <div class="office-head-id"><small class="command-kicker">${esc(officeRoom())} · ${esc(dt())}</small><h1>${esc(me.nm)}</h1>
   <p class="office-head-role">${esc(fed?"President of the United States":OFF())}${!fed?" · "+esc(sn(G.home)):""} <span class="office-head-party">${PB(me.p)} ${esc(party)}</span></p>
   <p class="office-head-line">${esc(officeSituation())}</p></div>
 </section>`}
function officeStoryRow(s,named){
 const st=sxStatus(s),category=(SXC[s.k]||SXC.gen)[2];
 const cp=Object.values(s.cast||{}).find(x=>x&&x.k=="p"),tf=typeof cpTitleFace==="function"?cpTitleFace(s.t,cp?who(cp.id):null,named):null,pp=tf?tf.m:null;
 return`<div class="office-row office-story">${pp?`<span class="office-face">${cpFace(pp,40,"",pp.nm+(pp.job?", "+pp.job:""))}<small class="cps-who">${esc(pp.nm)}</small></span>`:""}<div><small class="tag">${esc(category)}</small><b>${esc(s.t||category)}</b><p>${esc((s.log[s.log.length-1]||{}).t||"")}</p></div><button onclick="SXV=${s.id};tab='Stories';render()">${esc(st.lbl)}</button></div>`}
function officeSignatureRow(b){
 let line="";try{line=b.p&&b.p.length?D(b.p[0],h0(),b.lvl=="F"):""}catch(e){}
 const sp=b.sp&&b.sp.id&&typeof cpFace==="function"?who(b.sp.id):null;
 return`<div class="office-row office-signature">${sp?`<span class="office-face">${cpFace(sp,40,"",sp.nm+" (sponsor)")}<small class="cps-who">${esc(sp.nm)}, sponsor</small></span>`:""}<div><small class="tag">Awaiting your signature</small><b>${esc(b.t)}</b><p>${esc(line||"It has passed both chambers and waits on you.")}</p></div><button onclick="tab='Legislature';CHV='${b.ch}';G.foc=${b.id};render()">Review for signature</button></div>`}
// A quiet quarter used to leave the desk as a large empty card. A member's quarter is not
// empty: the chamber has business, they hold committee seats and the next election has a
// date. Every line here is read from the model; nothing is invented and nothing is a bonus.
// The first control is an act with its price, not a tab switch: take a stalled bill to the
// public, pull it past the leadership in the House, or start the work by drafting one.
function officeChamberH(){
 const ch=pch();if(!ch)return"";
 const seats=((G.cm&&G.cm[ch])||[]).filter(c=>(c.mem||[]).includes(0));
 const live=(G.bills||[]).filter(b=>b.ch===ch&&["committee","calendar","floor"].includes(b.st));
 const floor=live.filter(b=>b.st==="calendar"||b.st==="floor"),pick=(floor.length?floor:live).slice(0,2);
 const mine=(G.bills||[]).filter(b=>b.sp&&b.sp.id===0&&!b.req&&b.ch===ch&&["committee","calendar"].includes(b.st)).sort((a,b)=>(b.st==="calendar")-(a.st==="calendar")||a.id-b.id);
 const led=mine[0]||null;let wp=null;try{wp=led?whip(led,ch):null}catch(e){}
 const nx=calendar().find(e=>e.k==="elect"),ld=(G.ld&&G.ld[ch])||{},maj=ld.maj||"",M=members(ch);
 const dn=M.filter(m=>m.p==="D").length,rn=M.length-dn;
 const act=led?`<div class="office-watch-act"><small class="command-kicker">Your move</small><b>${esc(led.t)}</b><p class="m">${esc(STG[led.st]||led.st)}${wp?` · ${wp.yy} of ${wp.tot} members would vote yes today`:''}. A public campaign costs $8k and a schedule slot and raises attention to the issue; it does not buy votes.</p><div class="office-act-row"><button onclick="rally(${led.id})" ${G.cash<8||G.cap<1?"disabled":""} title="${G.cap<1?"Your schedule is full this quarter.":G.cash<8?"You need $8k in campaign funds.":"Costs $8k and one schedule slot."}">Rally public support ($8k + 1 slot)</button>${ch==="USH"&&led.st==="calendar"&&!(G.act||{})["d"+led.id]?`<button class="s" onclick="discharge(${led.id})">Circulate a discharge petition</button>`:""}<button class="s" onclick="G.foc=${led.id};tab='Legislature';render()">Open the bill</button><button class="s" onclick="tab='Legislature';render()">Open the Chamber</button></div>${G.cash<8&&G.cap>=1?`<p class="m office-act-note">You have $${Math.round(G.cash)}k; a rally needs $8k. Raise funds from the Elections tab.</p>`:""}</div>`
  :`<div class="office-watch-act"><small class="command-kicker">Your move</small><b>No bill of yours is moving in this chamber.</b><p class="m">Drafting is where a record starts: write the text, check what it costs and who it affects, then file it and work the committee.</p><div class="office-act-row"><button onclick="tab='Draft';render()">Draft a bill</button><button class="s" onclick="tab='Legislature';render()">Open the Chamber</button></div></div>`;
 return`<section class="c office-desk office-watch" aria-label="What the chamber is doing">
  <header class="office-sec-head"><div><small class="command-kicker">This quarter</small><h2>What the ${esc(CHN[ch])} is doing</h2><p class="office-desk-note">Nothing waits on your answer. This is the work you can start.</p></div><div class="office-watch-keys"><span class="office-count" role="img" aria-label="${live.length} bills moving">${live.length}</span></div></header>
  ${act}
  <div class="office-watch-grid">
   <div><small class="command-kicker">Your committees</small>${seats.length?seats.map(c=>`<div class="n"><b>${esc(c.nm)}</b><br><small class="m">${c.chair==0?"you hold the gavel":c.rank==0?"you are the ranking member":"member"}</small></div>`).join(""):`<p class="m">No committee seat yet; seniority and goodwill earn one.</p>`}</div>
   <div><small class="command-kicker">Moving in the chamber</small>${pick.length?pick.map(b=>`<div class="n"><small class="tag">${esc(STG[b.st]||b.st)}</small> <b>${esc(b.t)}</b><br><small class="m">${esc(statusOf(b))}</small></div>`).join(""):`<p class="m">No bill is moving in this chamber right now.</p>`}</div>
   <div><small class="command-kicker">The chamber</small><p class="m">${maj==="D"?"Democratic":"Republican"} majority, ${maj==="D"?dn:rn}\u2013${maj==="D"?rn:dn}. You sit in the ${maj===G.me.p?"majority":"minority"}.${nx?` The next election is ${esc(nx.lab)}.`:''}</p><p class="m"><button class="s" onclick="tab='Elections';render()">Your election</button></p><p class="m">${live.length?(floor.length?`${floor.length} of the ${live.length} open bill${live.length===1?"":"s"} ${floor.length===1?"is":"are"} on the calendar now; the rest wait on a chair.`:`${live.length===1?"The open bill is":"None of the "+live.length+" open bills are"} on the calendar yet: ${live.length===1?"it waits":"each waits"} on a committee chair.`):"Nothing is scheduled."}</p></div>
  </div></section>`}
// The desk can be several sections (a nomination, the decisions, the files to read). They share one wrapper so a
// two-column layout places the group once; pinning each section to the same grid area stacked them on top of each other.
function officeDeskColH(W){return`<div class="office-deskcol">${officeDeskH(W)}</div>`}
function officeDeskH(W){
 // An executive always has work only the officeholder can do. A pending nominee replaces the
 // notification that merely pointed at the Executive tab: the shortlist itself sits on the
 // desk, above the fold, with the Senate's arithmetic next to each name.
 // A nomination takes the lead. It must not remove all order controls
 // while the player is filling the cabinet. Keep optional actions after
 // time-sensitive decisions, without counting them as pending requests.
 const appointment=officeExecAppointmentH(),orders=officeExecOrdersH();
 const exec=appointment||orders,extra=appointment?orders:"";
 const cab=exec?W.inbox.filter(i=>i.sub==="cab"):[];
 const rows=[],read=[],named=typeof cpNameMatcher==="function"?cpNameMatcher():undefined;
 if(W.brk)rows.push(`<div class="office-urgent" style="--k:${sxKc(W.brk)}"><span class="pulse"></span><div><small class="tag">Breaking</small><b>${esc(W.brk.t)}</b><p>${esc((W.brk.log[W.brk.log.length-1]||{}).t||"")}</p></div><button onclick="SXV=${W.brk.id};tab='Stories';render()">${esc(sxStatus(W.brk).lbl)}</button></div>`);
 // the most important decision first (deskRank in office.js): what closes this quarter and costs something to miss, then requests, stories and letters; equal ranks keep their order
 {const ent=[];for(const it of W.inbox)if(!cab.includes(it))ent.push([deskRank(it),itemH(it)]);
  for(const s of W.dec)if(s!==W.brk)ent.push([45,officeStoryRow(s,named)]);
  for(const b of W.sig)ent.push([80,officeSignatureRow(b)]);
  rows.push(...ent.map((e,i)=>({e,i})).sort((x,y)=>y.e[0]-x.e[0]||x.i-y.i).map(o=>o.e[1]))}
 for(const s of W.other.slice(0,2))read.push(officeStoryRow(s,named));
 // A file that can only be read is never the first control. When nothing awaits an answer,
 // the desk leads with the act (a nomination or the chamber's work) and the files follow.
 if(!rows.length){
  const lead=exec||(pch()?officeChamberH():"");
  if(lead)return lead+(read.length?`<section class="c office-desk office-read" aria-label="Files to read"><header class="office-sec-head"><div><small class="command-kicker">Background</small><h3>Files to read</h3></div></header>${read.join("")}</section>`:"")+extra;
 }
 rows.push(...read);
 const total=Math.max(0,W.total-cab.length);
 const note=total?(G.off<0?"Answer what matters; the rest can wait.":G.stf>=1?"Your staff handles the routine; these are the decisions that stay with you.":"No staff yet, so these are yours to answer."):"Nothing waits on you.";
 return exec+`<section class="c office-desk" aria-label="Decisions awaiting you">
  <header class="office-sec-head"><div><small class="command-kicker">Your desk</small><h2>What needs a decision</h2></div>${total?`<span class="office-count" role="img" aria-label="${total} waiting">${total}</span><small class="office-desk-note">${esc(note)}</small>`:""}</header>
  ${rows.length?rows.join(""):`<p class="office-empty">Nothing needs a decision this quarter. Routine business runs itself.</p>`}
 </section>`+extra}
function officeBillsH(mine,cta){
 const rows=mine.slice(0,3).map(b=>`<div class="office-row"><div><small class="tag">${esc(STG[b.st]||b.st)}</small><b>${esc(b.t)}</b><p>${esc(statusOf(b))}</p></div><button class="s" onclick="tab='Legislature';CHV='${b.ch}';G.foc=${b.id};render()">Open</button></div>`).join("");
 // Following a law into practice is a duty of the office. Ported from the #141 staging
 // candidate, which connected the desk to the enacted law the player most recently made.
 const lastLaw=(G.snap||[]).slice(-1)[0];
 const follow=lastLaw?`<div class="office-row office-law"><div><small class="tag">Enacted law</small><b>${esc(lastLaw.t)}</b><p>Enacted ${esc(qlab(lastLaw.q))}. Its results are measured against other states; follow the outcome reviews.</p></div><button class="s" onclick="tab='Laws';render()">Review law outcomes</button></div>`:"";
 return`<section class="c office-work"><header class="office-sec-head"><div><small class="command-kicker">Responsibilities</small><h2>Your legislation</h2></div>${cta===false?"":`<button class="s" onclick="tab='Draft';render()">Draft a bill</button>`}</header>
  ${rows||'<p class="m">No bill of yours is in motion. Drafting one is the work that builds a record; the Chamber is where it has to pass.</p>'}${follow}
  ${howH(`Your bills move only when you work them: talk to the chair, count the votes, answer objections.`)}</section>`}
function officeExecH(){
 const l=exLv();if(!l)return"";
 const A=ags(l),vac=A.filter(a=>!headOf(a)),cs=G.ct.cs.filter(x=>x.st!="closed"),ord=(G.ex?G.ex.ord:[]).filter(o=>o.l==l&&o.st=="active"),low=A.slice().sort((a,b)=>a.perf-b.perf)[0];
 return`<section class="c office-work"><header class="office-sec-head"><div><small class="command-kicker">Responsibilities</small><h2>Running the ${l=="F"?"federal government":"state government"}</h2></div><button class="s" onclick="tab='Executive';render()">Open the Executive tab</button></header>
  <div class="office-exec-grid">
   <div><small>Agencies</small><b>${A.length}</b><span>${vac.length?vac.length+" without a confirmed head":"every head confirmed"}</span></div>
   <div><small>Orders in force</small><b>${ord.length}</b><span>${ord.length?"check their legal authority":"none signed"}</span></div>
   <div><small>Court cases</small><b>${cs.length}</b><span>${cs.length?"challenging your actions":"docket clear"}</span></div>
  </div>
  ${low?`<p class="m office-work-foot">Weakest department: <b>${esc(agNm(l,low.id))}</b> at ${Math.round(low.perf)}/100${low.stf<50?", with thin staffing":""}. ${vac.length?`Waiting for a nomination: ${vac.slice(0,2).map(a=>esc(agNm(l,a.id))).join(", ")}.`:""}</p>`:""}
 </section>`}
// ---- the executive's own desk -------------------------------------------------
// A governor or president always has a decision only they can take. The audit found the
// Office offering "Open the Executive tab" where a decision belonged, so this panel performs
// the act itself through the same helpers the Executive tab uses. Every figure here — the
// confirmation arithmetic, the legal authority, the groups affected — is read from the model.
function officeNameHead(l,id){if(!exCan(l,"Naming a nominee"))return;const a=agOf(l,id);if(!a)return;openNom(l,a);msg=`A shortlist for ${agNm(l,id)} is ready.`;render()}
function officeCourtNom(lv,i){if(!exCan(lv,"Naming a justice"))return;const v=((G.ct&&G.ct.vac)||[]).find(x=>x.lv===lv&&x.i===i);if(!v)return;ctNom(lv,v);msg="Your staff prepared a shortlist for the court.";render()}
function officeExecDeskH(){return officeExecAppointmentH()||officeExecOrdersH()}
function officeExecAppointmentH(){
 const l=exLv();if(!l||!G.ex)return"";
 const A=ags(l),vac=A.filter(a=>!headOf(a)),N=(G.ex&&G.ex.nom)||[],pick=N.find(n=>n.l===l&&n.st==="pick");
 if(pick){
  const jd=!!pick.jud,tot=(members(confirmationCh(l))||[]).length,need=Math.floor(tot/2)+1,
   rows=pick.cands.map((m,i)=>{let o=null;try{o=(pick.proj||[])[i]||cfV(m,l,jd)}catch(e){}
   const line=jd?`${m.job} · ${ph(m.ph)} · ${METH[m.me]}`:`${m.job} · ${m.yrs} years in public life · ${m.cmp>.68?"highly capable":m.cmp<.45?"thin résumé":"capable"} · ${m.int>.65?"clean record":m.int<.4?"ethics questions":"ordinary record"}`;
   // Whose agenda this would be is the decision itself, so the sheet names it from the
   // nominee's own beliefs rather than leaving the player to guess.
   const al=Math.abs(m.ideo-G.me.ideo)<.28?"politically close to you":(m.ideo>0)!==(G.me.ideo>0)?"from the other party’s wing":m.ideo>G.me.ideo?"to your right":"to your left";
   return`<div class="office-choice">${portrait(m,40)}<div><b>${esc(m.nm)}</b> ${PB(m.p)}<br><small class="m">${esc(line)} · ${esc(al)}</small><br><small class="${o&&o.ok?"up":"dn"}">${o?`${upN(l)} outlook: ${esc(o.y)}–${esc(o.n)}, ${o.ok?"likely confirmed":"likely rejected"}`:"No projection"}</small></div><button class="s" onclick="xNom(${pick.id},${i})">Nominate</button></div>`}).join("");
  return`<section class="c office-desk office-decide" aria-label="A nomination awaiting your choice"><header class="office-sec-head"><div><small class="command-kicker">Executive desk</small><h2>${jd?`A seat on the ${CTN(l)} is yours to fill`:`Name your ${AGT[l][pick.ag]}`}</h2><p class="office-desk-note">The ${upN(l)} has ${tot} members and it takes ${need} votes to confirm. Outlook is today’s arithmetic, not a promise.</p></div><span class="office-count" role="img" aria-label="1 decision waiting">1</span></header>${rows}<p class="m office-work-foot">A defeat here costs a quarter and some standing, and the post stays with an acting head until someone is confirmed.</p></section>`;
 }
 if(vac.length){const a=vac[0];
  const tot=(members(confirmationCh(l))||[]).length;
  return`<section class="c office-desk office-decide" aria-label="A vacancy awaiting a nominee"><header class="office-sec-head"><div><small class="command-kicker">Executive desk</small><h2>${esc(agNm(l,a.id))} has no confirmed head</h2><p class="office-desk-note">Performance is ${Math.round(a.perf)}/100 with ${Math.round(a.stf)}% of the staff it needs. Vetting three names and sending one to the ${upN(l)} (${tot} members, ${Math.floor(tot/2)+1} votes to confirm) is the work of filling this post.</p></div><span class="office-count" role="img" aria-label="1 decision waiting">1</span></header><div class="office-act-row"><button onclick="officeNameHead('${l}','${a.id}')">Vet three candidates</button><button class="s" onclick="tab='Executive';render()">See the department</button></div></section>`;}
 const jv=((G.ct&&G.ct.vac)||[]).filter(v=>v.lv===l);
 if(jv.length)return`<section class="c office-desk office-decide" aria-label="A court vacancy"><header class="office-sec-head"><div><small class="command-kicker">Executive desk</small><h2>The ${CTN(l)} sits one justice short</h2><p class="office-desk-note">A justice serves for decades and shapes every ruling that reaches the bench. Name someone the ${upN(l)} can confirm.</p></div><span class="office-count" role="img" aria-label="1 decision waiting">1</span></header><div class="office-act-row"><button onclick="officeCourtNom('${l}',${jv[0].i})">Ask staff for a shortlist</button></div></section>`;
 return"";
}
function officeExecOrdersH(){
 const l=exLv();if(!l||!G.ex)return"";
 const s=h0();
 const orders=(l==="F"?["tariff","permit","stand","wage","opentrade"]:["permit","stand","wage"]).map(k=>({k,O:ORD[k]})).map(x=>Object.assign({},x,{au:ordAuth(l,x.O.key(null),x.O.proc,x.O.doc)})).sort((a,b)=>b.au.v-a.au.v).slice(0,2);
 if(!orders.length)return"";
 const available=G.cap<1?0:orders.filter(({k})=>!ordInForce(k,null)).length;
 const row=({k,O,au})=>{const pc=Math.round(au.v*100),eff=O.P(s,null).map(p=>D(p,s)).join("; "),g=(O.g(null)||[]).map(([id,w])=>`${GNAME(id)} ${w>0?"+":""}${w}`).join(" · ");
  return`<div class="office-row office-order"><div><small class="tag">Order · ${pc}% legal authority</small><b>${esc(O.nm(null))}</b><p>${esc(eff)}${g?` · ${esc(g)}`:''}</p><p class="office-order-basis">${esc(au.t)}${O.proc?"; issued through notice and comment":""}</p></div>${ordInForce(k,null)?`<small class="m">Already in force</small>`:`<button class="s" onclick="xOrder('${k}',null)" ${G.cap<1?"disabled":""} title="${G.cap<1?"Your schedule is full this quarter.":"Costs one schedule slot."}" aria-label="Sign: ${esc(O.nm(null))}">Sign (1 slot)</button>`}</div>`};
 return`<section class="c office-desk office-decide" aria-label="Executive orders"><header class="office-sec-head"><div><small class="command-kicker">Executive orders</small><h2>What only you can sign</h2><p class="office-desk-note">An order is only as strong as the law behind it. The authority figure is what a court would weigh.</p></div><span class="office-count office-avail" role="img" aria-label="${available} available to sign. None required" data-t="Orders you may sign this quarter. None is required, so the decision count does not include them.">${available}</span></header>${orders.map(row).join("")}<p class="m office-work-foot">Each order costs a schedule slot and binds the agencies that carry it out. The Executive tab has the full list and the litigation that follows.</p></section>`
}
function officeReturnH(){
 const next=calendar().find(e=>e.k=="elect");
 return`<section class="c office-work"><header class="office-sec-head"><div><small class="command-kicker">Responsibilities</small><h2>Your comeback</h2></div><button class="s" onclick="tab='Elections';render()">Open Elections</button></header>
  <p class="m">You hold no office. ${next?`The next general election is ${esc(next.lab)}.`:"No election is scheduled yet."} A new campaign begins with the record, name recognition and relationships you kept; the standing panel shows where they stand today.</p>
  <p class="m office-work-foot">Nothing is decided for you: declaring, building a base and asking for money are separate choices, each with a cost.</p></section>`}
const OFFICE_DRIVER={law:"laws passed",fail:"failed bills",tax:"tax increases",kept:"promises kept",betray:"broken promises",pledge:"pledges made",service:"constituent service",review:"law outcomes",scandal:"scandals",silence:"unanswered letters",lead:"leadership fights",platform:"platform promises",vote:"floor votes",econ:"the economy"};
// The handful of colleagues who actually decide this office's quarter: the leader who
// schedules the floor, the ally whose support can be spent, and the member working
// against you. Read-only: every figure comes from the relationship the game already keeps.
function officePeopleH(){
 const ch=pch()||(G.off===2?"USH":G.off===1?"SH":null),ld=ch&&G.ld?G.ld[ch]:null;
 if(!ch||!ld)return"";
 const M=members(ch).filter(m=>m&&!m.P&&m.id!==0);if(!M.length)return"";
 const role=m=>m.id===ld.lead?LEADN[ch]:m.id===ld.min?"Minority leader":(G.cm[ch]&&G.cm[ch].find(c=>c.chair===m.id)?"Committee chair":"");
 const byRel=M.slice().sort((a,b)=>((b.rel||0)-(a.rel||0)));
 const rows=[];
 const add=(m,why)=>{if(m&&!rows.some(r=>r.m.id===m.id))rows.push({m,why})};
 const exec=!pch();
 add(M.find(m=>m.id===ld.lead),exec?"sets the legislature's agenda; your requests live or die there":"schedules the floor; your bills wait on their calendar");
 add(byRel[0],exec?"your best working relationship in the legislature":"your strongest ally in the chamber");
 const rv=M.filter(m=>m.rv).sort((a,b)=>(a.rel||0)-(b.rel||0))[0];
 add(rv||byRel[byRel.length-1],rv?"is working against you":"the colleague who trusts you least");
 const mem=m=>{const e=(m.mem||[]).slice().reverse().find(x=>x&&x.t);return e?e.t:""};
 return`<section class="c office-people" aria-label="Relationships that matter"><header class="office-sec-head"><div><small class="command-kicker">Relationships</small><h3>The people who matter</h3></div><button class="s" onclick="tab='People';render()">Everyone</button></header>
  ${rows.map(({m,why})=>`<div class="office-person">${portrait(m,34,"office-person-face")}<div class="office-person-body"><b><button class="lnk" onclick="openPro(${m.id})" aria-label="Open dossier for ${esc(role(m)||"Member")} · ${esc(m.nm)}">${esc(role(m)||"Member")} · ${esc(m.nm)}</button></b> <span class="office-person-party">${PB(m.p)}</span><p>${esc(why)}. ${esc(relLbl(m))}${mem(m)?` — ${esc(mem(m))}`:""}</p></div></div>`).join("")}
  ${howH(`Trust is built in the Chamber and remembered. A leader who will not schedule a bill cannot be argued with from the Office.`)}</section>`}
// Constituent casework is real state: every letter is a named resident with a mood.
// This panel counts what the office has actually done, never an invented approval bonus.
function officeCaseH(){
 if(G.off<0)return"";
 const ids=[...new Set((G.inbox||[]).filter(i=>i.k==="con").map(i=>i.cid))],C=ids.map(id=>(G.con||[]).find(c=>c.id===id)).filter(Boolean);
 if(!C.length)return`<section class="c office-casework" aria-label="Constituency casework"><h3>Casework</h3><p class="m">Nobody has written to the office yet this term. Letters arrive when a resident has a problem they think you can fix.</p></section>`;
 const helped=C.filter(c=>(c.mood||0)>=1).length,upset=C.filter(c=>(c.mood||0)<=-1).length,working=C.filter(c=>c.cs&&(c.mood||0)<1&&(c.mood||0)>-1).length,waiting=C.length-helped-upset-working;
 const iss={};C.forEach(c=>iss[c.iss]=(iss[c.iss]||0)+1);
 const top=Object.entries(iss).sort((a,b)=>b[1]-a[1])[0];
 return`<section class="c office-casework" aria-label="Constituency casework"><h3>Casework</h3>
  <p class="m">${helped?`${helped} resident${helped===1?"":"s"} helped`:"No case taken up yet"}${working?` · ${working} in progress`:""}${waiting?` · ${waiting} still waiting`:""}${upset?` · ${upset} disappointed`:""}.${top?` Most letters concern ${CATS[top[0]]}.`:""}</p>
  ${howH(`Taking a case is a favor a resident remembers; a pledge is binding for six quarters. Letters that go unanswered are noticed.`)}</section>`}
function officeStandingH(ap,w){
 const dr={};for(const e of G.pub)dr[e.k]=(dr[e.k]||0)+wt(e);
 const drv=Object.entries(dr).filter(x=>Math.abs(x[1])>.4).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3);
 const nid=pwNid();
 return`<section class="c office-standing"><h3>Political standing</h3>
  <div class="office-standing-grid">
   <div><small>Name recognition</small><b>${Math.round(nid)}%</b><span class="office-meter" aria-hidden="true"><i style="width:${cl(nid,0,100)}%"></i></span></div>
   <div data-t="Your standing counts promises closed in the last six years. Older ones are forgiven, so a record can be repaired by keeping your word."><small>Your word</small><b>${G.rep.k+G.rep.b?Math.round(w*100)+"%":"—"}</b><span>${G.rep.k+G.rep.b?`${G.rep.k} kept · ${G.rep.b} broken`:"no promises made yet"}</span></div>
   <div><small>Track record</small><b>${sg(G.trk||0)}</b><span>${(G.trk||0)>1?"seen as effective":(G.trk||0)<-1?"failures noticed":"not yet established"}</span></div>
  </div>
  <p class="m office-drivers">${drv.length?`What moves it: ${drv.map(x=>`${esc(OFFICE_DRIVER[x[0]]||x[0])} ${sg(x[1])}`).join(" · ")}.`:"No record yet. Your first votes and promises will shape it."}</p></section>`}
function officePlatformH(){
 G.plat=G.plat||[];
 return`<details class="c office-platform"><summary><span>Your platform</span><b>${G.plat.length} of 3</b></summary><p class="m">Choose up to three issues you promised to work on. Voters hold you to them.</p>${platChips()}</details>`}
function officeStaffH(){
 const inc=OFFB[G.off]||0,pay=SAL*(G.stf||0),run=G.stf?Math.floor((G.bud||0)/pay):0;
 return`<section class="c office-staff"><h3>Staff and budget</h3>${typeof payTxt=="function"&&payTxt(G.off)?`<p class="m office-pay">${payTxt(G.off)}</p>`:""}<div class="row"><span>${G.stf||0} of ${STAFFMAX} staff ${hp("stf")}<br><small class="m">+${omny(inc)} a quarter · salaries ${omny(pay)}${G.stf?` · ${run} quarter${run===1?"":"s"} of payroll in the bank`:" · no payroll yet"}</small></span></div><p class="m office-staff-note">Each staffer above the core team adds a schedule slot and room to prepare one more ${G.off===1||G.off===2?"request to the legislature":"bill"} a quarter — ${slotMax()} slots and ${fileMax()} ${G.off===1||G.off===2?"requests":"bills"} at present.${G.stf?" The chief of staff writes your briefing; the district office answers letters while you are on the floor.":" Without staff you write your own briefing and answer every letter yourself."}</p><button class="s" onclick="hire()" ${G.stf>=STAFFMAX||!inc?"disabled":""} title="${G.stf>=STAFFMAX?"Your office is fully staffed.":!inc?"You hold no office, so there is no payroll.":""}">Hire a staffer (${omny(SAL)}/qtr)</button> <button class="s" onclick="letGo()" ${G.stf?"":"disabled"} title="${G.stf?"":"You have no staff to let go."}">Let one go</button></section>`}

const officeMeNm=()=>G.me&&G.me.nm?G.me.nm:"";
function officePressH(){
 const state=sn(G.home),abbr=G.home,national=G.off===2;
 const relevant=(G.news||[]).filter(n=>n&&(national||n.st===G.home||String(n.h+" "+n.b).includes(state)||String(n.h+" "+n.b).includes(officeMeNm())||new RegExp("\b"+abbr+"\b").test(n.h||"")));
 const recent=relevant.slice(0,2);
 return`<section class="c office-press"><header class="office-sec-head"><h3>In the papers</h3><button class="s" onclick="tab='News';render()">Open press</button></header>${recent.length?recent.map(n=>`<article><small class="m">${esc(n.q)}</small><h4>${esc(n.h)}</h4><p>${esc(n.b.slice(0,150))}${n.b.length>150?"…":""}</p></article>`).join(""):`<p class="m">No paper has written about ${national?"Washington":esc(state)} yet. Advance time to see new developments.</p>`}</section>`}
function officeRecentH(){
 const now=G.n.q,rows=[],seen=new Set(),qi=lab=>{const m=String(lab).match(/Q([1-4])\s+(\d{4})/);return m?(+m[2]-2027)*4+(+m[1]-1):null};
 const add=(q,t,hi)=>{const k=String(t);if(!k||seen.has(k))return;const i=qi(q);if(i!=null&&now-i>8)return;seen.add(k);rows.push({q,t,hi})};
 (G.ms||[]).slice(-3).reverse().forEach(m=>add(m.q,m.t,1));
 // A closed decision leaves the desk; its outcome must not leave with it. Show what the office
 // actually did by default, so an unanswered story or request has a visible answer.
 (G.inbox||[]).filter(i=>i.st!="open"&&i.res).sort((a,b)=>(b.end||0)-(a.end||0)).slice(0,3).forEach(i=>add(qlab(i.end!=null?i.end:i.q),`${i.t} — ${i.res}`,0));
 (G.dig||[]).slice(0,8).forEach(x=>{if(!/(you|your|yours)/i.test(String(x.t))&&!String(x.t).includes(officeMeNm()))return;add(x.q,x.t,0)});
 const L=rows.slice(0,4);
 return L.length?`<section class="c office-recent"><h3>Recently</h3>${L.map(x=>`<div class="n"><small class="m">${esc(x.q)}</small> ${x.hi?"★ ":""}${esc(x.t)}</div>`).join("")}</section>`:""}
// ---- the desk of someone who holds no office yet (private citizen or community organizer): a real path to the ballot
const orgWord=o=>o<3?"almost nothing":o<9?"small":o<18?"solid":"formidable";
function citMeters(){const o=oo(),st=ooStand(),
 m=(lab,v,max,txt,tip)=>`<div class="pwr"><span>${lab}</span><span class="mtb" data-t="${esc(tip)}" tabindex="0"><i style="left:0;width:${Math.min(100,v/max*100)}%;background:var(--br)"></i></span><small class="m w9">${txt}</small></div>`;
 return m("Volunteer organization",o.org,20,orgWord(o.org),"Volunteers who knock doors and make calls. Organization decays about 6% a quarter, so it has to be kept up.")
  +m("Party allies",st.al,8,st.al+(st.al==1?" colleague":" colleagues"),"Members of your party who like you enough to back you. Work their races and committees to earn it.")}
function citSteps(){const v=viab("seat"),pl=(G.plat||[]).length>=1,base=v.s>=.65,run=G.run=="seat",yr=calNext("seat",calSeatM("seat",NEXTY()))||NEXTY(),open=filingOpen()&&yr==NEXTY();
 const T=[[`Choose a <b>platform</b> of up to three issues. Voters and groups judge you by it.`,pl],[`Build a <b>base</b>: work the district, join a coalition, win party allies and raise money. Your standing is <b>${esc(v.lbl.toLowerCase())}</b>.`,base],[`When you are ready, <b>declare</b> in the Elections tab. Filing for the ${yr} election is ${open?"open now":"closed until the next cycle"}.`,run],[G.me.aff==="I"?"Contest the general election as an independent. Build support without a party nomination.":"Win the primary, then the general election. Your record in the district, your money and your name recognition decide it.",null]];
 return T.map((t,i)=>`<div class="step ${t[1]?"done":""}"><i>${t[1]?"✓":t[1]===null?"i":i+1}</i><span>${t[0]}</span></div>`).join("")}
// One panel carries the briefing and the path: a single set of tasks, not two competing lists.
function citizenBriefH(){
 const yr=NEXTY(),a=avail("seat",yr),lg=legal("seat"),ba=balRoute("seat"),C=G.camp,active=C&&!C.dead&&inRace(C);
 const tasks=[],add=(label,detail,action,disabled=false)=>tasks.push({label,detail,action,disabled});
 if(active)add("Open campaign headquarters","Your filed campaign has its own strategy, budget and opponents.","jumpCamp()");
 else if(a.ok&&filingOpen()){
  if(!ba.ok&&ba.b.sig)add("Collect ballot signatures",ba.have+" of "+ba.b.sig+" required signatures. One schedule slot.","balDrive('seat')",G.cap<1);
  if(!ba.ok&&ba.b.fee)add("Raise campaign funds","The filing fee is "+balMon(ba.b.fee)+". Fundraising takes one schedule slot.","fund()",G.cap<1);
  if(lg.ok)add("Review your candidacy","You qualify to file. Review the office and consequences before declaring.","CD.sel='seat';CD.ask=null;tab='Elections';render()");
  else if(ba.ok)add("Review eligibility",lg.bar||"Review the requirements for this office.","CD.sel='seat';CD.ask=null;tab='Elections';render()");
 }else{
  // When the seat is not on this cycle's ballot the first real step is local work, not the Elections screen for a year it cannot be entered.
  const ny=!a.ok&&typeof calNext==="function"?calNext("seat"):null;
  if(ny&&ny>yr)add("Build local relationships","Your seat is next up in "+ny+". Choose a community project, meet voters or work with local organizations.","tab='Stories';render()");
  add(ny&&ny>yr?"Plan for the "+ny+" election":"Plan the next election",a.ok?"The filing window has closed. Build your reputation for the next cycle.":a.why,"CD.sel='seat';CD.ask=null;tab='Elections';render()");
 }
 if(!tasks.some(x=>x.label==="Build local relationships"))add("Build local relationships","Choose a community project, meet voters or work with local organizations.","tab='Stories';render()");
 const toElections=!tasks.some(x=>/tab='Elections'/.test(x.action)||/jumpCamp/.test(x.action));
 const rows=tasks.map((task,i)=>`<div class="office-task"><button type="button" class="${i?"s":"office-career-action"}" onclick="${task.action}" ${task.disabled?'disabled title="No schedule slots remain this quarter."':""} aria-describedby="office-task-${i}">${esc(task.label)}</button><p id="office-task-${i}">${esc(task.detail)}${task.disabled?" No schedule slots remain this quarter.":""}</p></div>`).join("");
 return`<section class="c office-path"><header class="office-sec-head"><div><small class="command-kicker">Career briefing</small><h2>Your path to the ballot</h2><p class="office-path-sub">${esc(sn(G.home))} · ${esc(officeFor("seat").t)}</p></div></header>
  <div class="office-path-tasks">${rows}</div>
  ${toElections?`<button class="s" onclick="tab='Elections';render()">Open the Elections tab</button>`:""}
  <details class="office-path-steps"><summary>Steps to the ballot</summary>${citSteps()}</details>
 </section>`}
function vCit(){const me=G.me,h=h0(),d=me.dst,dk=d?DK.find(x=>x.k==d.ar)||DK[1]:DK[1],dl=d?d.dl:0,mg=Math.abs(Math.round(dl)),yr=NEXTY(),qs=Math.max(0,(yr-2027)*4+3-G.n.q),cal=calendar(),W=officeWork();
 return`${officeHeaderH()}
 <div class="office-front"><div class="office-main">
  ${citizenBriefH()}${officeDeskColH(W)}${crewH()}
  <div class="doc office-brief"><div class="memo"><div class="dateline">Briefing · ${dt()} · ${esc(briefSource())}</div>
   <p>You are ${me.cit==2?"a community organizer":"a private citizen"} in ${d?`${esc(d.nm)}, ${dAn(dk.n)} district`:"your district"} of ${esc(sn(G.home))}. ${d?`It leans ${dl>=0?"Democratic":"Republican"} by ${mg} point${mg==1?"":"s"}; ${me.aff==="I"?"an independent must build a coalition across party lines":(me.p==="D")==(dl>0)?"it favors your party":"it is against your party"}.`:""}</p>
   <p>The next election is in ${yr}, about ${qs} quarter${qs==1?"":"s"} away. Nobody wins on name alone: the quarters before the filing window are for earning standing.</p></div></div>
  ${G.intro?"":agendaH()}
 </div><aside class="office-rail">
  <section class="c"><h3>Grassroots network</h3>${citMeters()}<p class="m">Hover a bar for what it measures. Standing is earned in the field: nothing here can be bought outright.</p></section>
  ${officePlatformH()}
  <section class="c office-district-note"><h3>Your district</h3><p class="m">${d?`${esc(d.nm)}: ${dAn(dk.n,1)} district. `:""}${h.u!=null?`Unemployment is ${f1(h.u)}%, average pay ${f1(h.w)}k.`:""}</p><p class="m" style="margin-bottom:0">Composition and income shape what your neighbors ask of you.</p></section>
  ${officePressH()}
 </aside></div>`}
const guideCitH=()=>"";
function vOf(){
 if(G.off<0&&G.me.cit&&!G.me.held)return vCit();
 const w=word(),ap=(G.apH||[]).slice(-16),mine=G.bills.filter(b=>b.sp.id==0&&!b.req),W=officeWork();
 return`${G.intro?firstDay():""}${officeHeaderH(G.off<0)}
 <div class="office-front"><div class="office-main">
  ${G.off<0?officeReturnH():""}${officeDeskColH(W)}${G.off>=0?officeElectionH():""}
  ${G.off===1||G.off===2?officeExecH():G.off>=0?officeBillsH(mine,!(W.total===0&&pch())):""}
  <div class="doc office-brief"><div class="memo"><div class="dateline">Briefing · ${dt()} · ${esc(briefSource())}</div>${briefing().map(p=>`<p>${esc(p)}</p>`).join("")}</div></div>
  ${G.intro?"":agendaH()}${G.intro?"":guideH()}
 </div><aside class="office-rail">
  ${distH()}${officePeopleH()}${officeStandingH(ap,w)}${G.off>=0?officeCaseH():""}${officePlatformH()}${G.off>=0?officeStaffH():""}${officePressH()}${officeRecentH()}
 </aside></div>`}

// ---- People and dossiers
let PCH="",PPF="all",PRF="all",PSORT="role";
const personTrust=m=>(m.rel||0)>=15?"friendly":(m.rel||0)<=-15?"wary":"neutral";
function personCardH(m,title,former=false,priority=false){const tr=personTrust(m),relationship=m.rel||0;return `<button type="button" class="k s person-card" data-person="${m.id}" data-party="${m.aff==="I"?"I":m.p}" data-trust="${tr}" onclick="openPro(${m.id})" aria-label="Open dossier for ${esc(m.nm)}" aria-description="${trustLabel(relationship)}" data-t="${trustTip(relationship)}"><span class="person-art">${portrait(m,110,priority?"priority":"")}</span><span class="person-info"><span class="person-name">${PB(m.p)} ${esc(m.nm)}</span><small class="person-role">${esc(title)}${!former&&m.st?" · "+esc(m.st):""}</small><small class="person-background">${esc(m.job||"Public life")}</small><span class="person-relationship">${rbar(relationship,false)}<small>${esc(relLbl(m))}${m.rv?" · rival":""}</small></span></span></button>`}
// Who actually stands with you, who stands against you, and what is on the record. Every
// line reads a relationship the game already keeps: a distribution of trust, the members at
// each end of it, the alliances on the books, the rivalries, and the dated memories that
// produced them. Nothing is inflated to make the chart look fuller than the state is.
function peopleCoalitionH(M){
 const dealt=M.filter(m=>(m.mem||[]).length).sort((a,b)=>(b.rel||0)-(a.rel||0)),best=dealt[0],worst=dealt[dealt.length-1],
  rivals=M.filter(m=>m.rv),allies=M.filter(m=>m.al!=null),mem=[];
 for(const m of M)for(const e of m.mem||[])if(e.t)mem.push({m,e});
 const last=mem.sort((a,b)=>b.e.q-a.e.q).slice(0,4);
 return `<div class="people-coalition" aria-label="Coalition and opposition">
  ${dealt.length?`<div><small class="command-kicker">${best.rel>=15?"Most trusted":"Closest so far"}</small><b>${esc(best.nm)}</b><small class="m">${esc(relLbl(best))} · ${best.rel>0?"+":""}${Number(best.rel)||0}</small></div>
  <div><small class="command-kicker">Coolest toward you</small><b>${esc(worst.nm)}</b><small class="m">${esc(relLbl(worst))} · ${Number(worst.rel)||0}</small></div>`:`<div class="people-coalition-empty"><small class="command-kicker">No record yet</small><p class="m">Nobody in this chamber has dealt with you. Trust stays neutral until a bill, a promise or a favor is actually on the record.</p></div>`}
  <div><small class="command-kicker">Alliances</small><b>${allies.length?allies.length:"None"}</b><small class="m">${allies.length?`declared ally${allies.length==1?"":"ies"}`:"no alliance declared"}</small></div>
  <div><small class="command-kicker">Rivalries</small><b>${rivals.length?rivals.length:"None"}</b><small class="m">${rivals.length?`rival${rivals.length==1?"":"s"} working against your bills`:"no open rivalry"}</small></div>
 </div>
 ${last.length?`<div class="people-ledger"><small class="command-kicker">What this chamber remembers</small>${last.map(x=>`<div class="n"><small class="m">${esc(qlab(x.e.q))}</small> <b>${esc(x.m.nm)}</b> ${esc(x.e.t)}${x.e.w<0?` <small class="dn">${f1(x.e.w)}</small>`:""}</div>`).join("")}</div>`:""}`}
// The bar used to be a single grey block on a screen that had 98 neutral colleagues and nobody else: it read as progress
// or as a failed load. The largest share is now written inside the bar, the legend carries the share as well as the count,
// and the bar names the three parts to a screen reader instead of hiding them.
function peopleSummaryH(M,ch){const counts={friendly:0,neutral:0,wary:0};M.forEach(m=>counts[personTrust(m)]++);const n=M.length||1,
 share=k=>Math.round(counts[k]/n*100),top=["friendly","neutral","wary"].sort((a,b)=>counts[b]-counts[a])[0],
 label=`Friendly ${counts.friendly}, neutral ${counts.neutral}, wary ${counts.wary} of ${M.length} colleague${M.length===1?"":"s"}`;
 return `<div class="people-summary c" aria-label="Chamber relationships"><div><small class="command-kicker">Relationships · ${esc(CHN[ch])}</small><h3>${M.length} colleagues</h3><div class="relationship-distribution" role="img" aria-label="${esc(label)}">${["friendly","neutral","wary"].map(k=>`<span class="${k}" style="width:${counts[k]/n*100}%"></span>`).join("")}${M.length?`<b class="relationship-bar-read" aria-hidden="true">${share(top)}% ${top}</b>`:""}</div><div class="relationship-labels">${["friendly","neutral","wary"].map(k=>`<span><i class="${k}"></i>${k[0].toUpperCase()+k.slice(1)} ${counts[k]} <small>${share(k)}%</small></span>`).join("")}</div><p class="relationship-bar-note">${M.length?(counts[top]===M.length?`Nobody in this chamber is a friend or a rival yet. The bar fills only as you deal with people.`:`The bar shows the share of each kind of relationship, not progress toward a goal.`):"No colleagues yet."}</p></div><div class="people-summary-note">Relationships reflect actual trust. Friendly ≥15 · wary ≤−15. Open a dossier to learn what each politician remembers.</div></div>`}
function peopleChamber(){const all=CHALL.filter(c=>members(c).length),ch=PCH&&all.includes(PCH)?PCH:(homeCh()&&all.includes(homeCh())?homeCh():all[0]);PCH=ch;
 return {all,ch,chamber:members(ch).filter(m=>!m.P)}}
function peopleResults(){const {all,ch,chamber}=peopleChamber(),q=PQ.trim().toLowerCase(),cats=G.cm[ch],ld=G.ld[ch];
 const role=m=>m.id==ld.lead?LEADN[ch]:m.id==ld.min?"Minority leader":(cats.find(c=>c.chair==m.id)?"Chair, "+esc(cats.find(c=>c.chair==m.id).nm):"");
 const matches=chamber.filter(m=>(PPF==="all"||(m.aff==="I"?"I":m.p)===PPF)&&(PRF==="all"||personTrust(m)===PRF)&&(!q||m.nm.toLowerCase().includes(q)||(m.job||"").toLowerCase().includes(q)||FNAME(m.fac).toLowerCase().includes(q)));
 const compare=(a,b)=>PSORT==="trust"?b.rel-a.rel:PSORT==="seniority"?b.yrs-a.yrs:PSORT==="name"?a.nm.localeCompare(b.nm):(b.id==ld.lead)-(a.id==ld.lead)||(!!role(b)-!!role(a))||Math.abs(b.rel)-Math.abs(a.rel)||b.yrs-a.yrs;
 const M=matches.slice().sort(compare).slice(0,q?60:36);return {all,ch,chamber,matches,M,role};}
function peopleCountH(r){return `Showing ${r.M.length} of ${r.matches.length} matching colleagues. Select a portrait to open their dossier.`}
function peopleGridH(r){return r.M.map((m,i)=>personCardH(m,r.role(m)||FNAME(m.fac),false,i<6)).join("")||"<p class='m'>No one matches.</p>"}
// Recompute the full chamber, not just the previously rendered shortlist.
// Only replace results; preserve input focus, shell, scroll and current dossier.
function peopleRefresh(){if(!G||tab!=="People")return;const box=$("people-cards"),count=$("people-count");if(!box||!count||typeof box.querySelectorAll!=="function")return;const r=peopleResults();box.innerHTML=peopleGridH(r);count.textContent=peopleCountH(r)}
function vPc(){
 // The enhanced People desk provides its own roster, totals and sort.
 // Preserve the original fallback and the shared controls and ledger.
 const enhanced=typeof window!=="undefined"&&typeof window.S80snap==="function";
 const r=enhanced?peopleChamber():peopleResults(),{all,ch,chamber}=r;
 const select=(label,id,val,opts,handler)=>`<label class="people-filter"><span>${label}</span><select id="${id}" aria-label="${label}" onchange="${handler}=this.value;peopleRefresh()">${opts.map(([v,t])=>`<option value="${v}" ${val===v?"selected":""}>${t}</option>`).join("")}</select></label>`;
 return `<div class="people-directory">${enhanced?"":peopleSummaryH(chamber,ch)}<div class="tabs people-tabs">${all.map(c=>`<button class="${c==ch?"on":""}" onclick="PCH='${c}';render()">${CHN[c]}</button>`).join("")}<input placeholder="Search name, job or wing" id="people-search" aria-label="Search people" value="${esc(PQ)}" oninput="PQ=this.value;peopleRefresh()"></div>
 <div class="people-filters">${select("Party","people-party",PPF,[["all","All parties"],["D","Democratic"],["R","Republican"],["I","Independent"]],"PPF")}${select("Relationship","people-trust",PRF,[["all","All relationships"],["friendly","Friendly"],["neutral","Neutral"],["wary","Wary"]],"PRF")}${select("Sort by","people-sort",PSORT,[["role","Leadership first"],["trust","Trust"],["seniority","Seniority"],["name","Name"]],"PSORT")}<button class="s" onclick="PPF='all';PRF='all';PSORT='role';PQ='';render()">Clear filters</button></div>
 <div class="cols people-layout"><div><p class="m people-count" id="people-count" role="status">${enhanced?"":peopleCountH(r)}</p><div class="g people-grid" id="people-cards">${enhanced?"":peopleGridH(r)}</div></div>
 <div>${peopleCoalitionH(chamber)}${wrCard()}<div class="c"><h3>Interest groups</h3>${GROUPS.map(g=>`<div class="row n"><span><b>${g[1]}</b> <small class="m">${rbar(G.grp[g[0]].rel)}</small></span><small class="m">${G.grp[g[0]].rel>=20?"supports you":G.grp[g[0]].rel<=-20?"opposes you":"neutral"}</small></div>`).join("")}</div>
 <div class="c"><h3>Constituents who wrote</h3>${G.con.map(c=>`<div class="row n"><span>${esc(c.nm)} <small class="m">${esc(c.job)}, ${esc(c.town)} · cares about ${CATS[c.iss]}</small></span><small class="m">${c.mood>=1?"satisfied":c.mood<=-1?"disappointed":"waiting"}</small></div>`).join("")}</div></div></div></div>`}

function proH(m){const ch=chOf(m),me=m.P,rec=recOf(m),car=careerOf(m),al=!me&&allyOf(m,false),fd=!me&&m.fd!=null?who(m.fd):null,ties=Object.entries(m.ties||{}).filter(x=>Math.abs(x[1])>.25).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3),b=G.foc?G.bills.find(x=>x.id==G.foc&&x.sp.id==0):null,mem=(m.mem||[]).slice(-14).reverse().filter(e=>e.t);
 const role=!ch?"":m.id==G.ld[ch].lead?LEADN[ch]:m.id==G.ld[ch].min?"Minority leader":(G.cm[ch].find(c=>c.chair==m.id)?"Committee chair":"");
 const tr=[["Ambition",m.amb],["Integrity",m.int],["Party loyalty",m.loy],["Risk appetite",m.rsk]];
 return`<header class="profile-identity"><div class="profile-portrait">${portrait(m,104)}</div><div class="t"><small class="command-kicker">Political dossier</small><h2>${me?esc(m.nm)+" (you)":esc(m.nm)}</h2><div style="margin:4px 0">${PB(m.p)} <b>${m.aff=="I"?`${esc(m.pl||"Independent")} (caucuses with the ${m.p=="D"?"Democrats":"Republicans"})`:m.p=="D"?"Democrat":"Republican"}</b> · ${esc(FNAME(m.fac||facOf(m)))}</div><div class="m">${esc(ch?CHN[ch]:pstat(m))}${m.st?esc(", "+m.st):""}${m.dist?esc(", district "+m.dist):""} · ${esc(m.yrs||0)} ${(m.yrs||0)==1?"year":"years"} in office · age ${esc(ageOf(m))}${Number.isInteger(m.birthYear)?" · born "+m.birthYear:""}</div>${role?`<span class="tag" style="margin-top:6px;display:inline-block">${role}</span>`:""}</div></header>
 <p class="memo" style="color:var(--tx);font-size:14.5px;margin:14px 0">${esc(me?`${m.nm} — ${(BGS.find(x=>x.id==m.bg)||{}).job||"newcomer"}. ${ideoW(m.ideo).replace(/^a /,"")} in the ${FNAME(facOf(m))}.`:bioOf(m))}</p>
 ${me?"":`<div class="c" style="background:var(--pan2)"><div class="row"><b>Toward you: ${relLbl(m)}</b>${rbar(m.rel)}</div><div class="dossier-motive"><small class="command-kicker">Political objective</small><p>${esc(mdAim(m)||mdWhy(m)||m.obj?.t||"No public ambition recorded")}.</p>${mem.length?`<small class="command-kicker">Most recent interaction</small><p>${esc(mem[0].t)} <small class="m">· ${qlab(mem[0].q)}</small></p>`:""}${mdRemembers(m)}${personalRecordH(m)}</div><small class="m">${m.kept||0} promise${(m.kept||0)==1?"":"s"} kept, ${m.wb||0} broken.${m.rv?" <b>Your rival.</b>":""}</small>${b?`<p style="margin:10px 0 0"><button onclick="PRO=null;talk(${m.id},${b.id})">Talk about “${esc(b.t.slice(0,28))}”</button> <small class="m">${m.rel>=30?"takes your call; no schedule slot":"uses a schedule slot"} — their view of the bill can change, and what they ask for is recorded.</small></p>`:""}</div>`}
 <h3 class="ch" style="margin-top:14px">Character</h3>${tr.map(t=>`<div class="row" style="margin:3px 0"><small class="m" style="width:110px">${t[0]}</small><div style="flex:1">${hbar(t[1],1,"var(--br)")}</div></div>`).join("")}<div class="profile-alignment"><div><small class="command-kicker">Political alignment</small><b>${esc(ideoW(m.ideo))}</b></div><div class="profile-alignment-track" aria-hidden="true"><i style="left:${50+cl(m.ideo,-1,1)*50}%"></i></div><div class="profile-alignment-labels"><span>Left</span><span>Center</span><span>Right</span></div></div>
 ${ties.length?`<h3 class="ch" style="margin-top:14px">Interest groups</h3>${ties.map(t=>`<div class="n">${esc(GNAME(t[0]))} <small class="${t[1]>0?"up":"dn"}">${t[1]>0?"allied":"opposed"}</small></div>`).join("")}`:""}
 ${al||fd?`<h3 class="ch" style="margin-top:14px">Relationships</h3>${al?`<div class="row n"><span><small class="m">${m.al===al.id?"Established ally":"Likely political ally"}</small><br>${esc(al.nm)}</span><button class="s" onclick="openPro(${al.id})">View</button></div>`:""}${fd?`<div class="row n"><span><small class="m">In a feud with</small><br>${esc(fd.nm)}</span><button class="s" onclick="openPro(${fd.id})">View</button></div>`:""}`:""}
 <h3 class="ch" style="margin-top:14px">Career</h3><div class="tl">${car.map(e=>`<div><small class="m">${2027+Math.floor(e[0]/4)}</small> ${esc(e[1])}</div>`).join("")||"<p class='m'>A new face.</p>"}</div>
 <h3 class="ch" style="margin-top:14px">Recent votes</h3>${rec.length?rec.slice(0,10).map(r=>`<div class="vr"><b class="${r.y==1?"y":"nn"}">${["NAY","YEA","PRESENT","NOT VOTING"][r.y]||"NAY"}</b><span style="flex:1">${esc(r.t)}</span><small class="m">${qlab(r.q)}${r.own?" · sponsor":""}</small></div>`).join(""):"<p class='m'>No recorded floor votes yet.</p>"}
 ${me?"":`<h3 class="ch" style="margin-top:14px">What they remember about you</h3>${mem.length?mem.map(e=>`<div class="n"><small class="m">${qlab(e.q)} · ${msign(wt(e))}${f1(Math.abs(wt(e)))}</small> ${esc(e.t)}</div>`).join(""):"<p class='m'>Nothing yet.</p>"}`}`}
