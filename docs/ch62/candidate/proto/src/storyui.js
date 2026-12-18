"use strict";
// Milestone 9 presentation: case files (paper dossier folders), the front pages of three outlets, and the living desk on the Office tab.
let SXV=null;
const sxKc=s=>(SXC[s.k]||SXC.gen)[0],sxBdg=(k,c)=>`<span class="bdg" style="--k:${c}">${ic(CAST_ICON[k]||"people",18)}</span>`;
function sxCastH(s){return Object.values(s.cast).map(c=>{const e=sxEnt(c);if(!e)return"";const m=c.k=="p"?who(c.id):null,rel=e.o?relLbl(e.o):c.k=="g"?(e.rel>=20?"friendly":e.rel<=-20?"hostile":"neutral"):"";
  return`<div class="cc">${m?`<button class="lnk" onclick="openPro(${m.id})" aria-label="Open profile">${portrait(m,38)}</button>`:sxBdg(c.k,sxKc(s))}<span><b>${esc(e.nm)}</b><br><small class="m">${esc(e.sub)}${rel?" · "+esc(rel):""}</small></span></div>`}).join("")}
// Avoid printing the exact same case introduction twice; preserve all unique wording.
function sxDecisionBody(s,a){return a.body===s.why?"":`<p class="decision-body">${esc(a.body)}</p>`}
// A decision is the page's headline, not a footnote under a timeline: what is being decided,
// the deadline, the body, and every option with its real cost printed on the key.
function sxDecH(s){const st=sxStatus(s),a=st.a;if(!a)return st.k==="outcome"?"":`<p class="m dec0">${st.k==="wait"?"You have made your move. The people involved will respond; watch the file and the papers.":st.k==="read"&&s.sc!=G.home?"This is not your state's case. You can follow it here and weigh in below.":"Nothing needs your decision right now. The case is developing, and you will be told when it does."}</p>`;
 const left=st.left;return`<div class="dec" style="--k:${sxKc(s)}"><div class="row decision-heading"><b>${esc(a.t)}</b><small class="m">${left<=0?"decide this quarter":left==1?"by next quarter":left+" quarters left"}</small></div>${sxDecisionBody(s,a)}${sxOptsH(s,a)}</div>`}
// The record of what the player actually chose, with the consequence the model returned.
function sxPartH(s){return s.act.length?`<div class="case-part"><small class="command-kicker">Your part, recorded</small>${s.act.map(x=>`<div class="n"><small class="m">${esc(x.d||qlab(x.q||G.n.q))}</small> ${esc(x.t)}${x.r?` — ${esc(x.r)}`:""}</div>`).join("")}</div>`:""}

function sxPressH(s){const X=G.sx.pr.filter(p=>p.sid==s.id).slice(0,3);return X.length?`<div class="sxpr">${X.map(p=>`<div><small class="tag story-outlet" data-outlet="${esc(p.o)}">${esc(OUT[p.o].n)}</small> <b>${esc(p.h)}</b><br><small class="m">${esc(p.d.slice(0,170))}${p.d.length>170?"…":""}</small></div>`).join("")}</div>`:""}
// Existing approved environmental illustrations are thematic, never documentary evidence of a story.
function storySceneH(s){const key={crt:"judicial-chamber",int:"news-room",chr:"campaign-hq",fed:"national-atlas",site:"economic-office",clo:"economic-office",hou:"economic-office",out:"campaign-hq",spe:"campaign-hq",ele:"campaign-hq",rvl:"legislative-office",ald:"legislative-office",con:"citizen-office",agf:"economic-office",gen:"archives"}[s.k];if(!key)return "";const paint=scenePaintH(key,"story-context-image");return paint?'<figure class="story-context">'+paint+'<figcaption>Illustrative setting · '+esc(storyCategory(s))+'</figcaption></figure>':"";}
// Briefing first, record second. The people involved and what is at stake come before the
// file's history, because a case file is read to decide something, not to be admired.
// Briefings answer four questions in order: what happened, why it matters, what you can do,
// and where the work is actually done. The history and the press sit behind one record fold so
// the page reads as one situation instead of a wall of panels.
const SXHOME={grd:{line:"The signatures, your state's rule and the filing deadline are tracked on Elections. This file reports the situation; the drive itself runs there.",btn:"Open the petition drive",fn:"grOpenDrive()"}};
function sxHomeH(s){const h=SXHOME[s.k];if(!h||G.off>=0)return"";return `<div class="case-home"><small class="command-kicker">Where this is handled</small><p>${esc(h.line)}</p><button class="s" onclick="${h.fn}">${esc(h.btn)}</button></div>`}
function sxCaseH(s,full){const c=SXC[s.k]||SXC.gen,st=sxStatus(s),a=st.a,last=s.log[s.log.length-1]||{};
 return`<article class="case ${s.open?"":"closed"}" style="--k:${c[0]}" data-kind="${esc(s.k)}"><div class="story-case-meta"><div class="tab">${ic(c[1],13)} ${storyCategory(s)}</div><span class="stamp ${s.open?"":"res"}">${st.stamp}</span></div>
 <h3>${esc(storyTitle(s)||"")}</h3><small class="m">${esc(s.k==="frc"?"National":s.sc==G.home?"Your state":sn(s.sc))} · opened ${qlab(s.q)}${s.open?"":" · closed "+qlab(s.end)}</small>
 ${last.t?`<div class="story-now"><small class="command-kicker">What happened</small><p><small class="m">${esc(last.d||qlab(G.n.q))}</small> ${esc(last.t)}</p></div>`:""}
 ${sxCastH(s)?`<div class="story-cast-row"><span class="story-label">People and institutions</span><div class="cast cast-strip">${sxCastH(s)}</div></div>`:""}
 ${a?`<div class="case-stakes"><small class="command-kicker">What is at stake</small><p>${esc(a.why)}</p></div>`:s.stakes?`<div class="case-stakes"><small class="command-kicker">Why it matters</small><p>${esc(s.stakes)}</p></div>`:""}
 ${full?sxDecH(s):""}${full?sxHomeH(s):""}${full&&s.open?storySceneH(s):""}
 <details class="case-record"${full?"":" open"}><summary>The record</summary>${sxPartH(s)}
 <div class="story-label">How this started</div><p class="cause">${esc(firstBase(s)?baseCopy(s.why):s.why)}</p>
 ${s.prior?`<aside class="case-history"><small class="command-kicker">Earlier case involving the same participants</small><b>${esc(s.prior.t)}</b><small class="m">${esc(qlab(s.prior.end))} · ${esc(s.prior.out)}</small><p class="m">Related history, not necessarily the cause of this new development.</p></aside>`:""}
 <div class="story-label">Developments</div><ol class="tl">${s.log.map(e=>`<li class="${e.y?"you":""}"><small class="m">${esc(e.d)}</small> ${esc(e.t)}</li>`).join("")}</ol>
 ${full?sxPressH(s):""}</details>
 ${!full&&s.open?`<button class="s" onclick="SXV=${s.id};tab='Stories';render()">Open the file</button>`:""}${full&&s.open&&s.sc!=G.home&&G.off>=0?(s.oth?`<p class="m"><small>You have weighed in.</small></p>`:`<div class="dec" style="--k:${c[0]}"><b>Not your state, but you can weigh in</b><div class="opts"><button class="s" onclick="sxOther(${s.id},'call')">Call the governor (1 slot)</button> <button class="s" onclick="sxOther(${s.id},'say')">Make a statement</button></div></div>`):""}</article>`}

function vSt(){const X=G.sx,open=sxOpen(),home=open.filter(s=>s.sc==G.home),els=open.filter(s=>s.sc!=G.home),sel=SXV!=null?X.st.find(s=>s.id==SXV):null,closed=X.st.filter(s=>!s.open).slice(-4).reverse();
 const front=["led","her","dis"].map(o=>{const sk={},it=X.pr.filter(p=>p.o==o).sort((a,b)=>(b.sc==G.home)-(a.sc==G.home)).filter(p=>{if(p.sc==G.home)return 1;if(sk[p.k])return 0;return sk[p.k]=1}).slice(0,2);return`<div class="paper press-edition press-compact" data-outlet="${esc(o)}"><div class="mast">${esc(OUT[o].n)}</div><small class="m">${esc(OUT[o].s)} · reaches ${esc(OUTX[o].aud)}</small>${it.length?it.map(p=>`<div class="hd"><b>${esc(p.h)}</b><br><small class="m">${esc(p.d.slice(0,150))}${p.d.length>150?"…":""}</small></div>`).join(""):`<p class="m"><small>Nothing in this paper yet.</small></p>`}</div>`}).join("");
 const rem=[...X.biz.map(b=>({n:b.nm,o:b,t:"company"})),...X.jr.map(j=>({n:j.nm+" ("+OUT[j.out].n+")",o:j,t:"reporter"})),...Object.keys(X.gv).map(k=>({n:"Gov. "+(who(X.gv[k])||{}).nm+" ("+k+")",o:who(X.gv[k]),t:"governor"}))].filter(x=>x.o&&(x.o.mem||[]).length&&Math.abs(relPeek(x.o))>=3).sort((a,b)=>Math.abs(b.o.rel)-Math.abs(a.o.rel)).slice(0,6);
 // The situation line is a single row. The banner above already carries the scene and the
 // title, and at 1440×900 a second introductory paragraph pushed the decision itself under
 // the fixed quarter bar. The counts stay because they are real state.
 // The banner above already carries the title, so repeating it here only pushed the files down.
 return`<header class="sxh story-command"><div><small class="command-kicker">Political situation room · ${esc(qlab(G.n.q))}</small><small class="story-command-sub">Built from what is really happening. The world moves without you; step in where you have authority.</small></div><div class="story-command-stats"><div><strong>${home.length}</strong><small>Local files</small></div><div><strong>${home.filter(s=>sxStatus(s).k==="decide").length}</strong><small>Need action</small></div><div><strong>${els.length}</strong><small>National files</small></div></div></header>
 <div class="cols story-columns"><div>${home.length?home.slice().sort((a,b)=>Number(sxStatus(b).k==="decide")-Number(sxStatus(a).k==="decide")).map(s=>sxCaseH(s,1)).join(""):`<div class="c"><p class="m">No situation in your state is open right now. Advance time: developments arrive as the economy and institutions change.</p></div>`}${sel&&sel.sc!=G.home?sxCaseH(sel,1):""}
 ${closed.length?`<h3 class="sxs">Recently closed</h3>${closed.map(s=>sxCaseH(s,0)).join("")}`:""}</div>
 <div><div class="c"><h3>${ic("news",14)} In the papers</h3><div class="front">${front}</div></div>
 <details class="c side-files"><summary>Elsewhere, and who remembers you</summary><div class="c"><h3>${ic("map",14)} Around the country</h3>${els.length?els.map(s=>`<div class="n sxl" style="border-left:3px solid ${sxKc(s)}"><small class="tag story-category">${storyCategory(s)} · ${sn(s.sc)}</small><br>${esc(storyTitle(s)||"")}<br><small class="m">${esc((s.log[s.log.length-1]||{}).t||"")}</small><br><button class="s" onclick="SXV=${s.id};render()">Open the file</button></div>`).join(""):`<p class="m">Quiet elsewhere.</p>`}</div>
 <div class="c"><h3>${ic("people",14)} Who remembers you</h3>${rem.length?rem.map(x=>`<div class="n"><b>${esc(x.n)}</b> <small class="m">${x.t} · ${esc(relLbl(x.o))}</small><br><small class="m">“${esc(x.o.mem.slice(-1)[0].t||x.o.mem.slice(-1)[0].k)}”</small></div>`).join(""):`<p class="m">Companies, reporters and governors keep a record of how you treat them. Take part in a story and it will show here.</p>`}</div></details></div></div>`}
// ---- the Office desk: breaking item, your open files, today's papers
function sxOfficeH(){if(!G.sx)return"";const X=G.sx,home=sxOpen().filter(s=>s.sc==G.home),brk=home.find(s=>s.urg&&sxStatus(s).k=="decide")||(X.halt&&sxOpen().find(s=>s.id==X.halt.sid&&sxStatus(s).k=="decide"));
 const seen={},lead=[];for(const p of X.pr){const k=p.sid+"/"+p.q;if(seen[k])seen[k].outs.push(p.o);else lead.push(seen[k]={...p,outs:[p.o]})}lead.length=Math.min(3,lead.length);if(!home.length&&!lead.length)return"";
 return`${brk?`<div class="brk" style="--k:${sxKc(brk)}"><span class="pulse"></span><span><small class="tag">Breaking</small><b>${esc(storyTitle(brk))}</b><br><small>${esc((brk.log[brk.log.length-1]||{}).t||"")}</small></span><button onclick="SXV=${brk.id};tab='Stories';render()">${sxStatus(brk).lbl}</button></div>`:""}
 <div class="desk"><div class="c"><h3>${ic("fire",14)} On your desk</h3>${home.length?home.slice().sort((a,b)=>(sxStatus(b).k=="decide")-(sxStatus(a).k=="decide")).slice(0,4).map(s=>`<div class="row n"><span><small class="tag" style="color:${sxKc(s)}">${storyCategory(s)}</small><b>${esc(storyTitle(s)||"")}</b><br><small class="m">${esc((s.log[s.log.length-1]||{}).t||"")}</small></span><button class="${sxStatus(s).k=="decide"?"":"s"}" onclick="SXV=${s.id};tab='Stories';render()">${sxStatus(s).lbl}</button></div>`).join(""):`<p class="m">No open files. Developments arrive as the world changes.</p>`}</div>
 <div class="c papers"><h3>${ic("news",14)} Today’s papers</h3>${lead.length?lead.map(p=>`<div class="hd"><small class="tag story-outlet" data-outlet="${esc(p.o)}">${esc(p.outs.map(o=>OUT[o].n).join(" · "))}</small><b>${esc(p.h)}</b></div>`).join(""):`<p class="m">Quiet news day.</p>`}</div></div>`}

// options may carry a group label (o.g): they are shown under small headings so a long menu reads as a few choices of different kinds.
// A schedule slot or a dollar figure is a cost of the decision, so it is printed as a price on the key instead of hidden in the sentence.
function sxOptsH(s,a){
 const split=l=>{const m=String(l).match(/[(]([^)]*slot[^)]*)[)] *$/i)||String(l).match(/[(]([$][^)]*)[)]/);return m?{t:l.replace(m[0]," ").trim(),c:m[1]}:{t:l,c:""}};
 const btn=(o,i)=>{const q=split(o.l),cost=q.c?`<small class="opt-cost">${esc(q.c)}</small>`:"";// No option is primary by position: a bright key marks what the game recommends, and a story
 // option never is. Every live option reads as available, equally weighted.
 const rec=o.rec?" rec":"";return o.lock?`<button class="s lk" disabled title="${esc(o.lock)}">${esc(q.t)}${cost}<small>${esc(o.lock)}</small></button>`:`<button class="s av${rec}" onclick="sxDo(${s.id},'${o.id}')">${esc(q.t)}${cost}</button>`};
 if(!a.opts.some(o=>o.g))return`<div class="opts">${a.opts.map(btn).join(" ")}</div>`;
 const gs=[];a.opts.forEach((o,i)=>{const k=o.g||"Other";let g=gs.find(x=>x.k==k);if(!g)gs.push(g={k,o:[]});g.o.push([o,i])});
 return gs.map(g=>`<div class="og"><small class="m decision-group-label">${esc(g.k)}</small><div class="opts">${g.o.map(x=>btn(x[0],x[1])).join(" ")}</div></div>`).join("")}

// The Office list reads its category from the kind and its title directly from
// the saved record. Supply a display copy only for first-time candidates. Keep
// the real kind for sxStatus (choices, deadlines and routing all depend on it).
if(typeof officeStoryRow==="function"){
 const renderOfficeRow=officeStoryRow;
 officeStoryRow=function(s){
  return renderOfficeRow(firstBase(s)?{...s,t:storyTitle(s)}:s);
 };
}
// Old pending story letters also carry a snapshot of the original narrative.
if(typeof itemH==="function"){
 const renderLetter=itemH;
 itemH=function(it){
  if(it.k==="sx"&&firstBase(G.sx.st.find(s=>s.id===it.sid)))return renderLetter({...it,body:baseCopy(it.body)});
  return renderLetter(it);
 };
}
