// ===== Almanac (Milestone 13): the world's memory, and the other states' politics =====
// G.al = { ev: [events], lg: {state: legislature}, sa: {state: [actions]}, eid }
// Everything here is read from, or written back into, the real model: other states' laws move their own economies (via ap),
// their governors act on their own beliefs (posOf), and every notable development is recorded once, with the people involved.
const ALK={elect:["Elections","ballot"],law:["Laws","laws"],court:["Courts","gavel"],exec:["Executive","flag"],crisis:["Crises","fire"],state:["The states","map"],people:["People","people"]};
function alInit(){return G.al=G.al||{ev:[],lg:{},sa:{},eid:1,q0:G.n.q}}
// w: 1 minor, 2 notable, 3 landmark. ids: people involved (0 is the player).
function alog(k,t,o){const A=alInit();o=o||{};const last=A.ev[A.ev.length-1];if(last&&last.t==t&&last.q==G.n.q)return;
 A.ev.push({i:A.eid++,q:G.n.q,k,t,w:o.w||1,ids:(o.ids||[]).filter(x=>x!=null).slice(0,4),st:o.st||"",lv:o.lv||""});
 if(A.ev.length>1000){let n=A.ev.length-850;A.ev=A.ev.filter(e=>{if(n>0&&e.w==1){n--;return false}return true});if(A.ev.length>1000)A.ev=A.ev.slice(A.ev.length-900)}}
const alYear=q=>2027+Math.floor(q/4),alQ=q=>"Q"+(q%4+1)+" "+alYear(q);
const alNm=id=>{const m=who(id);return m?m.nm:"a former official"};
// ---------- hooks (called from the places where history is made) ----------
function alLaw(b,f,P){const sp=b.sp&&b.sp.id?who(b.sp.id):b.sp&&b.sp.id===0?G.me:null,a=b.ag!=null&&POL[b.ag]?POL[b.ag][1].toLowerCase():"";
 alog("law",`${f?"Congress":sn(G.home)+" legislature"} enacts “${b.t}”${sp?`, carried by ${sp.P?"you":sp.nm+" ("+sp.p+")"}`:""}${a?`; a signature issue on ${a}`:""}.`,{w:f?3:2,ids:sp&&!sp.P?[sp.id]:sp?[0]:[],lv:f?"F":"S"})}
function alCourt(c){const r=c.res=="upheld"?"upholds":c.res=="struck"?"strikes down":c.res=="partial"?"strikes part of":"dismisses";
 alog("court",`${c.lv=="F"?"A federal court":"A "+sn(G.home)+" court"} ${r} ${c.sub||"a challenged measure"}.`,{w:c.lv=="F"?3:2,lv:c.lv||""})}
function alExec(k,w,old){if(!w||old===w)return;const now=k=="gov"?"governor of "+sn(G.home):"President";alog("exec",`${w.P?"You become":w.nm+" ("+w.p+") becomes"} ${now}${old&&!old.P?`, succeeding ${old.nm}`:""}.`,{w:k=="pres"?3:2,ids:[w.P?0:w.id,old&&!old.P?old.id:null],lv:k=="pres"?"F":"S"})}
function alElect(yr,R){const bits=[];for(const ch of["SH","SS","USH","USS"]){const r=R&&R[ch];if(!r||!r.t)continue;const L=G.ld&&G.ld[ch];const nm=ch=="SH"||ch=="SS"?(CHN[ch]||ch):CHN[ch];
  if(ch=="SH"||ch=="SS"){const M=members(ch),d=M.filter(m=>m.p=="D").length;bits.push(`${nm} ${d}–${M.length-d}`)}else if(L)bits.push(`${nm} D ${L.seats.D}–R ${L.seats.R}`)}
 alog("elect",`${yr} elections: ${bits.join("; ")||"results recorded"}.`,{w:2});
}
// ---------- the other states ----------
function alLeg(st){const A=alInit();let L=A.lg[st];if(!L){const s=G.S[st];L=A.lg[st]={p:s.lean>0?"D":"R",m:Math.min(.8,Math.abs(s.lean)/45+.05),q:G.n.q}}return L}
// what a governor with this temperament and these beliefs can sign: [title, provisions] per area and side (−: activist left, +: market right)
const ALT={
 tax:[["Fair Share Revenue Act",[{t:"tax",k:"inc",d:.5}],"raises the income tax"],["Taxpayer Relief Act",[{t:"tax",k:"inc",d:-.5}],"cuts the income tax"]],
 spend:[["Public Investment Act",[{t:"sp",k:"inf",d:120},{t:"tax",k:"sal",d:.2}],"funds roads and transit with a small sales-tax increase"],["Spending Discipline Act",[{t:"sp",k:"wel",d:-90}],"trims state programmes"]],
 labor:[["Fair Wages Act",[{t:"mw",d:1.25}],"raises the minimum wage"],["Employer Flexibility Act",[{t:"reg",d:-1}],"eases workplace rules"]],
 health:[["Health Access Act",[{t:"sp",k:"hlt",d:150},{t:"tax",k:"prop",d:.1}],"expands public coverage"],["Health Savings Act",[{t:"sp",k:"hlt",d:-90},{t:"tax",k:"inc",d:-.2}],"shifts costs to private plans"]],
 housing:[["Affordable Homes Act",[{t:"sp",k:"hou",d:90},{t:"reg",d:-.5}],"funds public housing"],["Build More Homes Act",[{t:"reg",d:-2}],"loosens zoning"]],
 edu:[["Schools Investment Act",[{t:"sp",k:"edu",d:150},{t:"tax",k:"inc",d:.35}],"raises school funding"],["Education Savings Act",[{t:"sp",k:"edu",d:-80},{t:"tax",k:"inc",d:-.2}],"redirects school money to choice programmes"]],
 reg:[["Consumer Protection Act",[{t:"reg",d:1.2}],"tightens business rules"],["Regulatory Relief Act",[{t:"reg",d:-2}],"streamlines business rules"]],
 gov:[["Public Works Act",[{t:"sp",k:"inf",d:100}],"expands what the state builds"],["Smaller Government Act",[{t:"tax",k:"sal",d:-.25},{t:"sp",k:"wel",d:-60}],"shrinks the state’s footprint"]]};
// areas with no state-level economic lever are real political moves all the same: they win or lose public support at home
const ALS={crime:["a criminal-justice reform package","a tough-on-crime sentencing law"],civil:["a privacy-protection law","a public-order law expanding police powers"],immig:["a law welcoming newcomers and limiting cooperation with deportations","an immigration-enforcement law"],foreign:["a state trade mission and open-trade compact","a buy-local, tariff-friendly procurement law"],defense:["a base-closure review demanding peace dividends","a pro-military package for bases and veterans"],env:["a clean-energy mandate","an energy-production package for drilling and mining"]};
function alAgenda(st,m,s){const A=alInit(),L=alLeg(st),pos=posOf(m),sig=signature(m,3),me=sn(st);
 const need={tax:s.res<.05*rev(s)?.9:0,housing:s.h>6.2?.9:0,labor:s.pov>14?.5:0,edu:s.sp.edu<s.b.edu*.95?.4:0,health:s.pov>13?.3:0,spend:s.u>6?.5:0};
 let best=-9,a=sig[0];for(const i of sig){const sc=salOf(m)[i]*(.4+Math.abs(pos[i]))+(need[POL[i][0]]||0)+hs(m.id,G.n.q+i)*.3;if(sc>best){best=sc;a=i}}
 let key=POL[a][0],side=pos[a]>.3?1:pos[a]<-.3?0:(need[key]>.5?(key=="tax"||key=="spend"?0:(m.p=="D"?0:1)):m.p=="D"?0:1);
 // a pragmatist with a real problem acts on the problem: empty reserves mean revenue; high rents mean building
 if(key=="tax"&&s.res<.05*rev(s)&&Math.abs(pos[a])<1.2)side=0;
 const same=L.p==m.p,ok=same?hn(m.id,G.n.q)<.85:hn(m.id,G.n.q+5)<.28+.4*(1-L.m);
 const rec=(r,t)=>{(A.sa[st]=A.sa[st]||[]).unshift({q:G.n.q,a:key,r,t});if(A.sa[st].length>8)A.sa[st].pop()};
 const gov=`Gov. ${m.nm} (${m.p})`,pty=L.p=="D"?"Democratic":"Republican";
 if(!ok){rec("gridlock",`${POL[a][1]}: blocked by the ${pty} legislature`);alog("state",`${me}: the ${pty} legislature blocks ${gov}’s ${POL[a][1].toLowerCase()} agenda.`,{w:1,st,ids:[m.id]});m.ap=cl(m.ap-1.2,15,85);return}
 let title,txt;
 if(ALT[key]){const T=ALT[key][side],sc=same?1:.5;
  const bad=T[1].some(p=>p.t=="tax"&&p.d<0&&s.tx[p.k]<=1.5||p.t=="tax"&&p.d>0&&s.tx[p.k]>=9||p.t=="mw"&&p.d>0&&s.mw>=14||p.t=="reg"&&p.d<0&&s.reg<=1.5||p.t=="reg"&&p.d>0&&s.reg>=8||p.t=="sp"&&p.d<0&&s.sp[p.k]<=.35*s.b[p.k]);
  if(bad){rec("none",`${POL[a][1]}: nothing left to change`);return}
  T[1].forEach(p=>ap(s,{...p,d:p.d*sc}));title=T[0];txt=T[2];
  m.ap=cl(m.ap+((side?s.lean<0:s.lean>0)?.9:-.6),15,85)}
 else{const T=ALS[key][side];title=T;txt="";const fit=side?(s.lean<0):(s.lean>0);m.ap=cl(m.ap+(fit?1.6:-1.4),15,85)}
 const how=same?"with their party’s legislature":"in a compromise with the "+pty+" legislature";
 const t=ALT[key]?`${gov} signs the ${title} in ${me} ${how}; it ${txt}.`:`${gov} signs ${title} in ${me} ${how}.`;
 rec("law",`${title} — ${POL[a][1]}`);alog("state",t,{w:ALT[key]&&s.pop>10?2:1,st,ids:[m.id]});news(`${me}: ${title}`,t);chron(m,`Signed the ${title}`);
 m.rec=m.rec||[];m.rec.push([a,side]);if(m.rec.length>12)m.rec.shift()}
// legislatures are re-elected every two years and swing with the national mood, the governor's record and their own margin
function alElecState(){const A=alInit(),q=G.n.q;if(q%8!=7)return;const pp=G.n.pp||"R";let flips=[];
 for(const st in G.S){if(st==G.home)continue;const L=alLeg(st),s=G.S[st],g=who((G.sx&&G.sx.gv||{})[st]),sup=(L.p==pp?1:-1)*G.n.mood-(g&&g.p==L.p?(g.ap-50)/80:0);
  const pf=cl(.09-.09*sup-.28*L.m+(s.lean*(L.p=="D"?-1:1))/400,.01,.45);
  if(rnd()<pf){L.p=L.p=="D"?"R":"D";L.m=+(.05+.2*rnd()).toFixed(2);flips.push(st);alog("state",`${L.p=="D"?"Democrats":"Republicans"} win the ${sn(st)} legislature${g?`, handing Gov. ${g.nm} (${g.p}) a ${g.p==L.p?"friendly":"hostile"} chamber`:""}.`,{w:2,st,ids:g?[g.id]:[]})}
  else L.m=+cl(L.m*.75+.12*rnd(),.03,.8).toFixed(2);L.q=q}
 if(flips.length>=6)alog("elect",`A wave year: ${flips.length} state legislatures changed hands.`,{w:3})}
function alTick(){alInit();if(G.n.q%8==7)alElecState();
 const gv=(G.sx&&G.sx.gv)||{},q=G.n.q;
 for(const st in gv){const m=who(gv[st]);if(!m||st==G.home)continue;if(q%4==(m.id%4)&&rnd()<.6)alAgenda(st,m,G.S[st])}
 alBlocs();alPartyShift()}
// who controls the presidency / Congress, recorded when it changes
function alPartyShift(){const A=alInit(),k=(G.prs&&!G.prs.P?G.prs.p:(G.me.p||""))+"|"+(G.ld&&G.ld.USH?G.ld.USH.maj:"")+"|"+(G.ld&&G.ld.USS?G.ld.USS.maj:"");
 if(A.ctl&&A.ctl!=k){const [p,h,s]=k.split("|"),[p0,h0_,s0]=A.ctl.split("|");const ch=[];if(p!=p0)ch.push(`the presidency passes to the ${p=="D"?"Democrats":"Republicans"}`);if(h!=h0_)ch.push(`the ${p?"House":"House"} flips to the ${h=="D"?"Democrats":"Republicans"}`);if(s!=s0)ch.push(`the Senate flips to the ${s=="D"?"Democrats":"Republicans"}`);
  if(ch.length)alog("elect",`Control shifts: ${ch.join(", ")}.`,{w:3})}
 A.ctl=k}
// ---------- currents: coalitions that form around shared beliefs, across party lines ----------
function alBlocs(){const A=alInit(),ch=pch();if(!ch||A.bl&&A.bl.q==G.n.q)return A.bl;
 const M=members(ch).filter(m=>!m.P),out=[];
 for(let a=0;a<POLN;a++){for(const sd of[-1,1]){const set=M.filter(m=>{const p=posOf(m)[a];return p*sd>=1&&salOf(m)[a]>=1.05});if(set.length<5)continue;
   const lead=set.slice().sort((x,y)=>(y.yrs+3*y.amb)-(x.yrs+3*x.amb))[0],d=set.filter(m=>m.p=="D").length;out.push({a,sd,n:set.length,d,r:set.length-d,lead:lead.id})}}
 out.sort((x,y)=>y.n-x.n);A.bl={q:G.n.q,ch,l:out.slice(0,8)};return A.bl}
const BLKN=(a,sd)=>({tax:["Tax-and-invest","Tax-cut"],spend:["Public-investment","Spending-hawk"],labor:["Labor","Employer-flexibility"],health:["Health-access","Market-health"],housing:["Housing-builders","Landlord-and-zoning"],edu:["Public-schools","School-choice"],crime:["Reform","Law-and-order"],civil:["Civil-liberties","Security-first"],immig:["Open-doors","Border-security"],foreign:["Open-trade","Trade-hawk"],defense:["Defense-cuts","Defense-hawk"],env:["Climate-action","Energy-first"],reg:["Strong-regulation","Deregulation"],gov:["Active-government","Small-government"]}[POL[a][0]][sd<0?0:1]);
// ---------- reading the record ----------
function alState(st){const m=who((G.sx.gv||{})[st]||0),L=alLeg(st),s=G.S[st],A=alInit();return{st,m,L,s,acts:A.sa[st]||[]}}
let ALF="all",ALQ="",ALW=2,ALS_="";
function alRows(){const A=alInit(),q=ALQ.trim().toLowerCase();let L=A.ev.slice().reverse();if(ALF!="all")L=L.filter(e=>e.k==ALF);if(ALW>1)L=L.filter(e=>e.w>=ALW);if(ALS_)L=L.filter(e=>e.st==ALS_);if(q)L=L.filter(e=>e.t.toLowerCase().includes(q)||e.ids.some(id=>alNm(id).toLowerCase().includes(q)));return L}
function alListH(){const L=alRows().slice(0,120);if(!L.length)return`<p class="m">Nothing matches yet. The record starts when the game does, and grows with every election, law, ruling and crisis; relax the filters, or play a few more quarters.</p>`;
 let y=-1,h="";for(const e of L){const yr=alYear(e.q);if(yr!=y){y=yr;h+=`<div class="aly"><b>${yr}</b></div>`}
  const k=ALK[e.k]||ALK.state;h+=`<div class="ale w${e.w}"><span class="alk" title="${k[0]}">${ic(k[1],14)}</span><div><small class="m">${alQ(e.q)}${e.w>=3?" · landmark":""}${e.st?" · "+esc(sn(e.st)):""}</small><div>${esc(e.t)}</div>${e.ids.length?`<div class="alp">${e.ids.map(id=>id==0?`<span class="pill">You</span>`:who(id)?`<button class="s sm" onclick="openPro(${id})">${esc(alNm(id))}</button>`:"").join("")}</div>`:""}</div></div>`}
 return h+(alRows().length>120?`<p class="m">Showing the 120 most recent of ${alRows().length}. Narrow with the filters or search to go further back.</p>`:"")}
function alSet(k,v){if(k=="f")ALF=v;else if(k=="w")ALW=v;else if(k=="s")ALS_=v;render()}
function alSearch(v){ALQ=v;const e=document.getElementById("al-list");if(e)e.innerHTML=alListH()}
function alEras(){const A=alInit(),by={};for(const e of A.ev){const y=alYear(e.q);(by[y]=by[y]||{law:0,court:0,elect:0,state:0,n:0}).n++;if(by[y][e.k]!=null)by[y][e.k]++}return Object.keys(by).sort().map(y=>({y:+y,...by[y]}))}
function vHist(){const A=alInit(),ev=A.ev,you=ev.filter(e=>e.ids.includes(0)).length,sts=Object.keys(G.S).filter(s=>s!=G.home);
 const kinds=[["all","Everything"],...Object.entries(ALK).map(([k,v])=>[k,v[0]])];
 const rec=sts.map(alState).filter(x=>x.m).sort((a,b)=>(b.acts[0]?b.acts[0].q:-1)-(a.acts[0]?a.acts[0].q:-1)).slice(0,10);
 const bl=alBlocs(),eras=alEras().slice(-6);
 const sel=ALS_&&G.S[ALS_]?alState(ALS_):null;
 return`<div class="c"><h3>${ic("quill",14)} The record</h3><p class="m" style="margin:0 0 8px">Every election, law, ruling and crisis the world has produced since ${alYear(A.q0)}, ${ev.length} entries so far${you?` — ${you} with your name on them`:""}. You are one participant among many: the other states keep legislating, switching hands and arguing while you play.</p>
 <div class="seg" style="flex-wrap:wrap">${kinds.map(k=>`<label class="${ALF==k[0]?"on":""}" onclick="alSet('f','${k[0]}')">${k[1]}</label>`).join("")}</div>
 <div style="display:flex;gap:8px;margin-top:8px;align-items:center;flex-wrap:wrap"><input id="al-q" data-k="alq" placeholder="Search names, laws, places…" value="${esc(ALQ)}" oninput="alSearch(this.value)" style="flex:1;min-width:180px"><label class="chk"><input type="checkbox" ${ALW>1?"checked":""} onchange="alSet('w',this.checked?2:1)"> Notable only</label>
 <select id="al-s" data-k="als" onchange="alSet('s',this.value)"><option value="">All states</option>${sts.sort().map(s=>`<option value="${s}" ${ALS_==s?"selected":""}>${esc(sn(s))}</option>`).join("")}</select></div></div>
 <div class="cols"><div><div class="c" id="al-list">${alListH()}</div></div>
 <div>${sel?alStateH(sel):""}
 ${bl&&bl.l.length?`<div class="c"><h3>${ic("people",14)} Currents in ${esc(CHN[bl.ch]||"the chamber")}</h3><p class="m" style="margin:0 0 6px">Members who care most about the same thing and hold the same view. They are not parties, and they do not always vote together, but they are who a bill on that subject has to win.</p>${bl.l.slice(0,5).map(b=>`<div class="n"><div class="row"><span><b>${BLKN(b.a,b.sd)} bloc</b><br><small class="m">${esc(POL[b.a][1])} · ${b.n} members (${b.d} D, ${b.r} R)${Math.min(b.d,b.r)>=.15*b.n?" — crosses party lines":""}</small></span><button class="s sm" onclick="openPro(${b.lead})">${esc(alNm(b.lead))}</button></div></div>`).join("")}</div>`:""}
 <div class="c"><h3>${ic("map",14)} The other 49 states</h3><p class="m" style="margin:0 0 6px">Recent action. Pick a state above for its governor and legislature.</p>${rec.length?rec.map(x=>`<div class="n"><div class="row"><span><b>${esc(sn(x.st))}</b> ${PB(x.m.p)}<br><small class="m">Gov. ${esc(x.m.nm)} · legislature ${x.L.p} · ${esc(x.acts[0]?x.acts[0].t:"no action yet")}</small></span><button class="s sm" onclick="alSet('s','${x.st}')">Open</button></div></div>`).join(""):`<p class="m">The other states have not acted yet. Advance a few quarters.</p>`}</div>
 ${eras.length?`<div class="c"><h3>${ic("chart",14)} Year by year</h3><table class="t"><tr><th>Year</th><th>Entries</th><th>Laws</th><th>Rulings</th><th>States</th></tr>${eras.map(e=>`<tr><td>${e.y}</td><td>${e.n}</td><td>${e.law}</td><td>${e.court}</td><td>${e.state}</td></tr>`).join("")}</table></div>`:""}</div></div>`}
function alStateH(x){const m=x.m,pos=posOf(m),sig=signature(m,3);
 return`<div class="c"><h3>${ic("flag",14)} ${esc(sn(x.st))}</h3><div class="n"><div class="row"><span><b>Gov. ${esc(m.nm)}</b> ${PB(m.p)}<br><small class="m">${Math.round(m.ap)}% approval · ${Math.max(0,Math.round((m.tm-G.n.q)/4))} years to the next election</small></span><button class="s sm" onclick="openPro(${m.id})">Dossier</button></div></div>
 <div class="n"><small class="m">Legislature</small><br>${x.L.p=="D"?"Democratic":"Republican"} control, ${x.L.m>.35?"commanding":x.L.m>.15?"comfortable":"narrow"} majority${x.L.p!=m.p?" — <b>divided government</b>":""}</div>
 <div class="n"><small class="m">Cares most about</small><br>${sig.map(i=>`${esc(POL[i][1])}: ${esc(stLab(i,pos[i]).toLowerCase())}`).join("<br>")}</div>
 <div class="n"><small class="m">Recent record</small>${x.acts.length?x.acts.slice(0,6).map(a=>`<div>${alQ(a.q)} · ${esc(a.t)}</div>`).join(""):"<div>Nothing yet.</div>"}</div>
 <div class="n"><small class="m">Economy</small><br>Unemployment ${f1(x.s.u)}% · homes ${f2(x.s.h)}× income · income tax ${f1(x.s.tx.inc)}% · minimum wage $${f2(x.s.mw)}</div></div>`}
// ---------- conversation context: what a politician says first comes from what really happened between you ----------
function ctxLines(m,b,bb){const out=[],q=G.n.q;let best=null,bw=0;
 for(const e of m.mem||[]){if(!e.t||q-e.q>28||e.b&&e.b==b.id&&0)continue;const w=Math.abs(wt(e))*(1+(e.b&&e.b!=b.id?.15:0));if(w>bw){bw=w;best=e}}
 if(best&&bw>=1.6){const v=hn(m.id,best.q+b.id),pos=wt(best)>0,ago=q-best.q<=2?"last quarter":q-best.q<=5?"this past year":"a while back",t=best.t.replace(/^you /,"you ");
  out.push(pos?[`I haven’t forgotten that ${t}${ago=="a while back"?"":`, ${ago}`}.`,`It counts with me that ${t}.`,`${ago=="last quarter"?"Recently":"Not long ago"}, ${t}. That matters to me.`][Math.floor(v*3)]:[`I still remember that ${t}.`,`I’m not going to pretend ${t} didn’t happen.`,`It sticks with me that ${t}.`][Math.floor(v*3)])}
 const pv=bx(bb).pv,p=posOf(m),s=salOf(m);let ai=-1,sc=0;for(let a=0;a<POLN;a++){const c=Math.abs(pv[a])*s[a]*(.4+Math.abs(p[a])/2);if(c>sc){sc=c;ai=a}}
 if(ai>=0&&sc>.55&&Math.abs(p[ai])>=.8){const side=Math.sign(p[ai])*pv[ai]>0;out.push(side?`On ${POL[ai][1].toLowerCase()} I’ve never hidden where I stand: ${stLab(ai,p[ai]).toLowerCase()}. This bill is on my side of that.`:`On ${POL[ai][1].toLowerCase()} I’ve never hidden where I stand: ${stLab(ai,p[ai]).toLowerCase()}. This bill pulls the other way, and my voters know my record.`)}
 return out.slice(0,2)}
