"use strict";
// FB2 CHAMBER 02 — scoped scene/art coherence overlay for the Graphics Comparison V3 build.
// Loaded only inside the disposable comparison package. It changes nothing unless the reader selects one of the
// two FB2 Chamber treatments (Elections D/E or Press/Poll Watch C/D). Production source, the shared shell/theme,
// the existing Elections A/B/C, Press Print/Broadcast, campaign rules and save shape are untouched.
//
// Pinned Chamber C reference: #266 9c2b61e0a7c558863b8dfaa62545a84e3a303156, tools/qa/opening/opening.css .op-C:
//   paper #10151c · panel #1b2128 · ink #fff4d9 · soft #d3cabb · line #59554e · accent #f4cd85 · inverse #261a10
// Display serif Georgia, UI sans Segoe UI. Scene art only where pixel fit is shown:
//   Elections — NO scene plate. campaign-hq.webp is excluded: the owner previously rejected it as mismatched,
//               and pixel inspection shows a bright generic training room with blank corkboards and no campaign cues.
//   Press / Poll Watch — news-room.webp (labeled newsroom / research desk; no poll-specific plate exists in assets/scenes)
(function(){
 const CA_ELECTIONS_VIEWS=["D","E"],CA_PRESS_VIEWS=["C","D"];
 const safe=v=>esc(v??"");
 const fmt=v=>Number.isFinite(v)?Math.round(v)+"%":"—";
 const qText=x=>Number.isInteger(x?.q)?qlab(x.q):safe(x?.q??"Date unavailable");
 const clampPct=v=>Math.min(100,Math.max(0,Number(v)||0));
 function plateH(key,caption){
  return `<img class="ca-plate-img" data-ca-art="assets/scenes/${key}.webp" src="assets/scenes/${key}.webp" alt="" aria-hidden="true" decoding="async"><span class="ca-plate-caption">Illustrative setting · ${safe(caption)}</span>`;
 }

 // ---------------------------------------------------------------------------------------------------------------
 // Elections D · Chamber Console (portrait-led, plate-free) and E · Chamber Folio (restrained editorial desk)
 // ---------------------------------------------------------------------------------------------------------------
 function elHeadD(C){
  const me=G.me,nx=NEXTY(),st=elStatus(C,nx),live=elLive(C);
  return `<header class="ca-el-hero">
   <div class="ca-el-hero-in">
    <div class="ca-el-hero-copy">
     <div class="ca-el-overline">Elections · ${nx} cycle · ${safe(sn(G.home))}</div>
     <h1>${live?esc(elOfficeName(C.k)):`The ${nx} election`}</h1>
     <p class="ca-el-sub">${esc(me.nm)} · ${live?elPartyName():esc(OFF())}</p>
    </div>
    <div class="ca-el-hero-side">
     <div class="ca-el-portrait">${portrait(me,84,"priority")}</div>
     <div class="ca-el-hero-folio">
      <span class="el-status-pill ${st.tone==="ok"?"is-live":""}"><i aria-hidden="true"></i>${esc(st.label)}</span>
      <small>${esc(st.detail)}</small>
     </div>
    </div>
   </div>
  </header>`;
 }
 function elHeadE(C){
  const me=G.me,nx=NEXTY(),st=elStatus(C,nx),live=elLive(C);
  return `<header class="ca-el-folio-head">
   <div class="ca-folio-rule"><span>The Chamber Folio</span><span>Elections · ${nx} cycle · ${safe(sn(G.home))}</span></div>
   <div class="ca-folio-titlewrap">
    <div>
     <div class="ca-el-overline">The ballot · ${live?"Live campaign":"Candidacy"}</div>
     <h1>${live?esc(elOfficeName(C.k)):`The ${nx} election`}</h1>
     <p class="ca-el-sub">${esc(me.nm)} · ${live?elPartyName():esc(OFF())}</p>
    </div>
    <span class="el-status-pill ${st.tone==="ok"?"is-live":""}"><i aria-hidden="true"></i>${esc(st.label)}</span>
   </div>
   <dl class="ca-folio-facts">
    <div><dt>Cycle</dt><dd>${nx}</dd></div>
    <div><dt>Status</dt><dd>${esc(st.label)}</dd></div>
    <div><dt>Filing</dt><dd>${filingOpen()?"Open":"Closed"}</dd></div>
    <div><dt>Schedule</dt><dd>${G.cap} of ${slotMax()} slots</dd></div>
    <div><dt>Campaign funds</dt><dd>${elMoney(G.cash)}</dd></div>
   </dl>
  </header>`;
 }
 function elDesignD(){
  const C=G.camp,me=G.me,nx=NEXTY(),live=elLive(C),openEdit=CD.open;
  const filingInMain=!live||openEdit,pwhy=live&&C.ph==="prim"&&C.ind!==me?whyPrimary(C,me.p):null;
  return `<div class="elw el-v-d ca-el ca-el-console">
   ${elHeadD(C)}
   ${elNavH("D",live)}
   <div class="ca-el-grid">
    <main class="ca-el-main">
     ${live?elActionsH("C",C):""}
     ${elOfficialTop()}
     ${filingInMain?elFilingH("D",nx):""}
     ${live?`<div class="ca-el-duo">${elPollH("D",C)}${elOpponentsH("D",C)}</div>`:""}
     ${live?elPrimaryBlock(C):""}
     ${live?elBriefFoldH("D",C,pwhy):""}
     ${live?elEndorseH("D",C):""}
     ${live?elStaffH("D",C):hqRetainedH(C)}
    </main>
    <aside class="ca-el-aside" aria-label="Race brief">
     ${live&&!openEdit?elFilingH("D",nx):""}
     ${elFinanceC(C)}
     ${elRecordH("D")}
     ${live?elContextH("D",C):elContextNoCampH("D")}
    </aside>
   </div>
  </div>`;
 }
 function elDesignE(){
  const C=G.camp,me=G.me,nx=NEXTY(),live=elLive(C),openEdit=CD.open;
  const filingInMain=!live||openEdit,pwhy=live&&C.ph==="prim"&&C.ind!==me?whyPrimary(C,me.p):null;
  return `<div class="elw el-v-e ca-el ca-el-folio">
   ${elHeadE(C)}
   ${elNavH("E",live)}
   <div class="ca-el-grid ca-el-folio-grid">
    <main class="ca-el-main">
     ${live?elActionsH("A",C):""}
     ${elOfficialTop()}
     ${filingInMain?elFilingH("E",nx):""}
     ${live?`<div class="ca-el-duo">${elPollH("E",C)}${elOpponentsH("E",C)}</div>`:""}
     ${live?elPrimaryBlock(C):""}
     ${live?elBriefFoldH("E",C,pwhy):""}
    </main>
    <aside class="ca-el-aside" aria-label="Ledger and record">
     ${live&&!openEdit?elFilingH("E",nx):""}
     ${elRecordH("E")}
     ${live?elEndorseH("E",C):""}
     ${live?elStaffH("E",C):hqRetainedH(C)}
     ${live?elContextH("E",C):elContextNoCampH("E")}
    </aside>
   </div>
  </div>`;
 }

 // ---------------------------------------------------------------------------------------------------------------
 // Press / Poll Watch C · Chamber Gallery and D · Chamber Folio
 // ---------------------------------------------------------------------------------------------------------------
 let caState={filter:"edition",index:0,period:"",section:"overview",limit:7,series:"nid"};
 const caBeds={law:"Legislation",fail:"Legislation",scandal:"Public integrity",politics:"Politics",econ:"Economy",disaster:"Emergency",misc:"News"};
 const caFirm=x=>PWF[x?.p]?.[0]||"Pollster unrecorded";
 const caPub=()=>Object.hasOwn(OUT,NWS)?NWS:"led";
 const caFed=/\b(?:president|federal|congress|white house|national|supreme court|U\.S\.|new law in washington:)/i;
 const caMeasures={you:"Ballot",nid:"Name ID",fav:"Favorable",job:"Approval"};
 function caRead(){
  const race=pwRace(),polls=G.pw||[],here=pwHere(race),last=here.at(-1),latest=last;
  const b=last?null:pwDisplayBallot(pwBallot(race));
  const field=last?(Array.isArray(last.f)?last.f.map(([nm,p,sh,you])=>({nm,p,sh,you})):[{nm:G.me.nm,sh:last.you,you:true},{nm:"Opponent",sh:last.opp}]):b.field;
  return {race,polls,here,last,latest,field,und:last?last.und:b.und};
 }
 function caPeriod(){
  const now=G.n.q+"|"+G.home+"|"+G.me.nm;
  if(caState.period!==now){caState.index=0;caState.limit=7;caState.period=now}
 }
 function caStoryList(pub){
  const {lead,rest}=pressOf(pub);
  if(caState.filter==="edition")return lead?[lead,...rest]:[];
  const seen=new Set(),loc=sn(G.home).toLowerCase();
  return G.news.filter(x=>{
   const id=JSON.stringify([x.h,x.b]);if(seen.has(id))return false;
   seen.add(id);
   if(caState.filter==="all")return true;
   const text=x.h+" "+x.b;
   if(caState.filter==="national")return caFed.test(text);
   return text.toLowerCase().includes(loc)||text.split(/[^A-Za-z]+/).includes(G.home);
  }).map(x=>({...x,k:nkind(x)}));
 }
 function caRaceLabel(r){return [r.k==="seat"?"Legislative seat":KN[r.k]||r.k,r.yr,r.ph==="pre"?"Hypothetical matchup":pwPhase(r.ph)].map(safe).join(" · ")}
 function caSource(x){return x?`${safe(caFirm(x))} · ${qText(x)}${x.n?" · n="+safe(x.n):""}${Number.isFinite(x.moe)?" · ±"+x.moe+" pts":""}`:"Model estimate · No published poll for this matchup"}
 function caByline(x){return `<span class="ca-tag">${caBeds[x.k]||"News"}</span> <time>${safe(x.q)}</time>`}
 function caMetricButtons(attrs,list,active){
  return list.map(([k,t])=>`<button type="button" data-ca="${attrs}" data-v="${k}" aria-pressed="${active===k}">${safe(t)}</button>`).join("");
 }
 function caNavH(pub){
  const mode=Preview.press,isPoll=!!PWV;
  const outlets=Object.entries(OUT).map(([k,o])=>`<button type="button" data-ca="outlet" data-v="${k}" aria-pressed="${!isPoll&&caPub()===k}">${safe(o.n)}</button>`).join("");
  const views=[["A","Print"],["B","Broadcast"],["C","Gallery"],["D","Folio"],["original","Original"]];
  return `<div class="ca-p-nav">
   <nav class="ca-p-tabs" aria-label="Publications">${outlets}<span class="ca-p-sep" aria-hidden="true"></span><button type="button" data-ca="poll" aria-pressed="${isPoll}">Poll Watch</button></nav>
   <div class="ca-p-views" role="group" aria-label="Presentation">${views.map(([k,t])=>`<button type="button" data-ca="view" data-v="${k}" aria-pressed="${mode===k}">${t}</button>`).join("")}</div>
  </div>`;
 }
 function caMastH(pub,mode){
  const isPoll=!!PWV,o=OUT[pub];
  if(mode==="C"){
   return `<header class="ca-p-mast ca-p-mast-gallery" data-ca-art="assets/scenes/news-room.webp">
    ${plateH("news-room",isPoll?"Newsroom research desk":"Newsroom and press studio")}
    <div class="ca-p-mast-in">
     <div class="ca-p-kicker">${isPoll?"Public opinion · Research desk":safe(o.s)}</div>
     <h2>${isPoll?"Poll Watch":safe(o.n)}</h2>
     <div class="ca-p-edition">${safe(sn(G.home))} edition · ${safe(dt())}</div>
    </div>
   </header>`;
  }
  return `<header class="ca-p-mast ca-p-mast-folio">
   <div class="ca-p-folio-rule"><span>The Chamber Folio</span><span>${safe(sn(G.home))} edition · ${safe(dt())}</span></div>
   <h2>${isPoll?"Poll Watch":safe(o.n)}</h2>
   <div class="ca-p-folio-sub">${isPoll?"Public opinion and the numbers behind the race":safe(o.s)}</div>
  </header>`;
 }
 function caVoteBar(nm,sh,cls,sub){
  return `<div class="ca-vote ${cls}"><div class="ca-vote-top"><span>${safe(nm)}${sub?`<small>${safe(sub)}</small>`:""}</span><strong>${fmt(sh)}</strong></div><div class="ca-vote-track" aria-hidden="true"><i style="width:${Number.isFinite(sh)?clampPct(sh):0}%"></i></div></div>`;
 }
 function caBallotH(d){
  const {last,race,field,und,here}=d;
  const rating=last&&field.length>1&&here.slice(-3).every(x=>!x.f||x.f.length>1)?pwRating(here):null;
  return `<section class="ca-ballot" aria-label="Ballot test">
   <div class="ca-kicker">${last?"Published poll":"Ballot estimate"} · ${safe(race.scope)}</div>
   <h3>${caRaceLabel(race)}</h3>
   ${field.map(c=>caVoteBar(c.nm,c.sh,c.you?"mine":"rival",[c.p,c.you?"You":""].filter(Boolean).join(" · "))).join("")}
   ${caVoteBar("Undecided",und,"unknown")}
   <p class="ca-note">${caSource(last)}</p>
   ${last&&pw106On()&&last.accounting!==1?'<p class="ca-note ca-multi">Legacy record · original values retained · total '+(pw106Total(last)===null?"unavailable":pw106Total(last)+"%")+'</p>':""}
   ${!field.some(c=>c.you)?'<p class="ca-note">You are not listed in this field.</p>':""}
   ${field.length===1?'<p class="ca-note">Only one candidate is listed in this field.</p>':""}
   ${pwMultiField(here)?'<p class="ca-note ca-multi">Multiple candidates: no two-candidate race rating.</p>':""}
   ${rating?`<div class="ca-rating"><b>${safe(rating.lab)}</b><span>Last ${Math.min(3,here.length)} · ${pwAvg(x=>x.you,3,here).toFixed(1)}% vs ${pwAvg(x=>x.opp,3,here).toFixed(1)}%</span></div>`:""}
  </section>`;
 }
 function caChartH(d,metric,compact=false){
  const ballotSeries=metric==="you",rows=(metric==="job"?d.polls:d.here).slice(-16),valid=rows.filter(x=>Number.isFinite(x[metric])&&(!pw106On()||!ballotSeries||pw106Chartable(x,metric)));
  const title=ballotSeries?"Your ballot share":{nid:"Name recognition",fav:"Favorable opinion",job:"Job approval"}[metric];
  if(valid.length<2)return `<section class="ca-chart"><h3>${title}</h3><p class="ca-note">${valid.length?qText(valid[0])+" · "+fmt(valid[0][metric])+". ":""}Two published readings are needed for a trend.${metric!=="job"?" Only polls of this matchup count.":""}</p></section>`;
  const first=rows[0].q,last=rows.at(-1).q,span=Math.max(1,last-first);
  const px=q=>42+440*(q-first)/span,py=v=>148-clampPct(v)*1.32;
  const draw=(k,other)=>{
   let prev;
   return rows.map(x=>{
    const value=x[k];
    if(!Number.isFinite(value)||(other&&x.f?.length===1)||(pw106On()&&ballotSeries&&!pw106Chartable(x,k))){prev=null;return ""}
    const cx=px(x.q),cy=py(value);
    const line=prev&&x.q===prev.q+1?`<line x1="${px(prev.q)}" y1="${py(prev[k])}" x2="${cx}" y2="${cy}" stroke-width="3" ${other?'stroke-dasharray="6 4"':""}/>`:"";
    prev=x;
    return `<g stroke="${other?"var(--ch-soft)":"var(--ch-accent)"}">${line}<circle cx="${cx}" cy="${cy}" r="4" fill="var(--ch-paper)" stroke-width="2.5"><title>${qText(x)} · ${fmt(value)}</title></circle></g>`;
   }).join("");
  };
  const compare=ballotSeries&&rows.some(x=>Number.isFinite(x.opp)&&x.f?.length!==1&&(!pw106On()||pw106Chartable(x,"opp")));
  const delta=valid.at(-1)[metric]-valid[0][metric];
  const change=delta===0?"Unchanged":(delta>0?"+":"−")+Math.abs(delta)+(Math.abs(delta)===1?" pt":" pts");
  return `<section class="ca-chart">
   <div class="ca-chart-head"><h3>${title}</h3><b>${change}</b></div>
   <svg role="img" aria-label="${title}, ${qText(valid[0])} to ${qText(valid.at(-1))}, ${fmt(valid[0][metric])} to ${fmt(valid.at(-1)[metric])}" viewBox="0 0 500 176">
    ${[0,25,50,75,100].map(v=>`<path d="M42 ${py(v)}H482" stroke="var(--ch-line)"/><text x="33" y="${py(v)+4}" text-anchor="end">${v}</text>`).join("")}
    ${compare?draw("opp",true):""}${draw(metric,false)}
    <text x="42" y="172">${qText(rows[0])}</text><text x="482" y="172" text-anchor="end">${qText(rows.at(-1))}</text>
   </svg>
   <div class="ca-legend"><span>━ ${ballotSeries?"You":title}</span>${compare?"<span>┄ Main opponent</span>":""}<small>Percent</small></div>
   ${compact?"":`<details><summary>Read chart values</summary>${rows.map(x=>`<p>${qText(x)} · ${pw106On()&&ballotSeries&&!pw106Chartable(x,metric)?"—":fmt(x[metric])}${compare?" / "+(x.f?.length===1||pw106On()&&!pw106Chartable(x,"opp")?"—":fmt(x.opp)):""}</p>`).join("")}</details>`}
  </section>`;
 }
 function caFactsH(d){
  const current=pwTrue(),s=d.latest;
  const fact=(title,n,note)=>`<div class="ca-fact"><span>${title}</span><strong>${n}</strong><small>${note}</small></div>`;
  return `<div class="ca-facts">
   ${fact("Name recognition",fmt(s?s.nid:current.nid),"Know your name")}
   ${fact("Favorable",fmt(s?s.fav:current.fav),"Of all voters")}
   ${fact("Unfavorable",fmt(s?s.unf:current.unf),"Of all voters")}
   ${fact("Job approval",pwJob()?fmt(appr()):"N/A",pwJob()?"Current · "+pwLab(appr()):"No office held")}
  </div>
  <p class="ca-note">Recognition and opinion · ${s?caSource(s):"Current model estimates"}</p>`;
 }
 function caPollTabs(){
  return `<nav class="ca-p-subnav" aria-label="Polling sections">${caMetricButtons("section",[["overview","Overview"],["records","Poll archive"],["detail","Detailed analysis"]],caState.section)}</nav>`;
 }
 function caPollHeadline(){
  return `<div class="ca-p-context"><span>${safe(G.me.nm)} · ${safe(pwRace().scope)}</span><span>${safe(dt())}</span></div>`;
 }
 function caPollOverview(d,mode){
  const trend=`<section class="ca-panel ca-trend"><nav class="ca-p-subnav" aria-label="Trend measure">${caMetricButtons("metric",Object.entries(caMeasures),caState.series)}</nav>${caChartH(d,caState.series)}<p class="ca-note">${caState.series!=="job"?"This matchup only.":"Across recorded races."} Up to 16 polls. Gaps indicate missing observations. Changes include sampling noise.</p></section>`;
  const foot=`<details class="ca-method"><summary>How to read these figures</summary>
   <p>Ballot shares include undecided voters. ${pw106On()?"New recorded samples balance to 100%; legacy totals are retained as originally published. Ballot trends omit legacy samples that do not balance.":"Rounded results may not add to 100%."} A dashed line tracks the opponent field, which can change across polls. For two-candidate races only, the rating uses recent margins normalized to the two shares. It is not a forecast.</p>
   <p>${d.last&&Number.isFinite(d.last.moe)?`The latest sample has a margin of ±${d.last.moe} points per share. For a gap, allow roughly ±${(2*d.last.moe).toFixed(1)} points.`:d.last?"The latest published poll has no recorded margin of error.":"Estimates are not surveys and have no reported sampling error."} Approval in the summary is current. The approval chart uses published surveys.</p>
   <p>Earlier saves without race identifiers use the office as a match, as in the original report.</p></details>`;
  if(mode==="C")return `${caPollHeadline()}${caPollTabs()}<div class="ca-poll-grid ca-poll-gallery"><div class="ca-panel ca-ballot-panel">${caBallotH(d)}</div>${trend}</div>${caFactsH(d)}${foot}`;
  return `${caPollHeadline()}${caPollTabs()}<div class="ca-poll-grid ca-poll-folio">${caBallotH(d)}${trend}</div>${caFactsH(d)}${foot}`;
 }
 function caPollRecords(d,mode){
  const row=x=>`<tr><th scope="row">${qText(x)}</th><td>${safe(caFirm(x))}<small>${safe(x.n||"—")} likely voters${Number.isFinite(x.moe)?" · ±"+x.moe+" pts":""}</small></td><td>${safe(x.sc||"")} · ${safe(KN[x.k]||x.k)} ${safe(x.yr)} ${x.ph==="pre"?"pre-campaign":safe(pwPhase(x.ph))}<small>${x.f?.length?x.f.map(c=>safe(c[0])+" "+fmt(c[2])).join(" · "):fmt(x.you)+" vs "+fmt(x.opp)}</small></td><td>${fmt(x.und)}</td><td>${fmt(x.nid)}</td></tr>`;
  const table=(data,title)=>`<h3>${title} · ${data.length}</h3>${!data.length?'<p class="ca-note">No published polls in this group.</p>':`<div class="ca-table-wrap"><table><thead><tr><th>Quarter</th><th>Pollster</th><th>Field</th><th>Undecided</th><th>Name ID</th></tr></thead><tbody>${data.slice().reverse().map(row).join("")}</tbody></table></div>`}`;
  const old=d.polls.filter(x=>!d.here.includes(x));
  return `${caPollHeadline()}${caPollTabs()}<div class="ca-archive ${mode==="D"?"ca-archive-folio":""}">${table(d.here,"Current matchup")}${old.length?`<details><summary>Earlier polls of other races (${old.length})</summary>${table(old,"Earlier polls")}</details>`:""}</div>`;
 }
 function caPollDetail(){
  const raw=pollWatchH(),head=pwHead(),body=raw.startsWith(head)?raw.slice(head.length):raw;
  return `${caPollHeadline()}${caPollTabs()}<div class="ca-poll-native">${body}</div>`;
 }
 function caPolling(d,mode){
  if(caState.section==="records")return caPollRecords(d,mode);
  if(caState.section==="detail")return caPollDetail();
  return caPollOverview(d,mode);
 }
 function caFiltersH(){
  const filters=[["edition","Front page"],["home",sn(G.home)],["national","National"],["all","All stories"]];
  return `<nav class="ca-p-filter" aria-label="Story selection">${filters.map(([k,t])=>`<button type="button" data-ca="filter" data-v="${k}" aria-pressed="${caState.filter===k}">${safe(t)}</button>`).join("")}</nav>`;
 }
 function caStoryIndex(items,mode){
  const count=items.length;
  return `<section class="ca-index ${mode==="D"?"ca-index-folio":""}">
   <div class="ca-index-head"><h3>${mode==="D"?"The order paper":"In this edition"}</h3><span>${count} ${count===1?"story":"stories"}</span></div>
   ${caState.filter==="home"||caState.filter==="national"?'<p class="ca-note">Matched by mentions in the headline or report. Coverage can overlap.</p>':""}
   ${items.slice(0,caState.limit).map((x,i)=>`<button type="button" class="ca-story" data-ca="story" data-v="${i}" aria-pressed="${i===caState.index}"><span class="ca-story-no">${String(i+1).padStart(2,"0")}</span><span><span class="ca-kicker">${caByline(x)}</span><strong>${safe(framed(x,caPub()).h)}</strong></span></button>`).join("")}
   ${count>caState.limit?`<button type="button" class="ca-more" data-ca="more">Show more ↓</button>`:""}
  </section>`;
 }
 function caNotebookH(){
  const notes=(G.buzz||[]).slice(0,6);
  return `<section class="ca-notebook"><h3>Capitol notebook</h3>${notes.length?notes.map(b=>`<div><b>${safe(b.k)}</b><time>${qText(b)}</time><p>${safe(b.t)}</p></div>`).join(""):'<p class="ca-note">No items in the notebook yet.</p>'}</section>`;
 }
 function caFront(d,mode,pub){
  const items=caStoryList(pub);
  if(caState.index>=items.length)caState.index=0;
  const x=items[caState.index],isGallery=mode==="C",jump=`<button type="button" class="ca-poll-jump" data-ca="poll">Open Poll Watch →</button>`;
  const scope=`<div class="ca-p-context">${caFiltersH()}<span>${isGallery?`${safe(G.me.nm)} · ${safe(G.home)}`:`${safe(OUT[pub].n)} · ${safe(OUT[pub].s)}`}</span></div>`;
  if(!x){
   return `${scope}<div class="ca-panel ca-empty"><h3>${G.news.length?"No matching reports":"No news yet"}</h3><p>${G.news.length?"This selection has no matching reports in the current news archive.":"Advance the simulation to follow new developments."}</p>${G.news.length?'<button type="button" data-ca="filter" data-v="all">Browse all stories →</button>':""}</div>${caNotebookH()}`;
  }
  const line=framed(x,pub),person=actorOf(x);
  const face=person?`<figure class="ca-lead-face">${portrait(person,208,"priority")}<figcaption>${safe(person.nm)} · ${safe(person.p)}</figcaption></figure>`:"";
  const lead=`<article class="ca-lead"><div class="ca-lead-copy"><div class="ca-kicker">${caByline(x)}</div><h3 tabindex="-1" id="ca-headline">${safe(line.h)}</h3><p>${safe(x.b)}${safe(line.d)}</p></div>${isGallery?face:""}</article>`;
  const comment=`<aside class="ca-opinion"><b>${isGallery?"From the editors":"Analysis"} · ${safe(OUT[pub].n)}</b><p>${safe(opinion(pub,x).replace(/^On today’s lead: /,""))}</p></aside>`;
  const pollBrief=`<section class="ca-poll-brief ${isGallery?"ca-panel":""}"><div class="ca-row"><h3>Poll Watch</h3>${jump}</div><p>${safe(G.me.nm)} · ${pwJob()?"Job approval "+fmt(appr()):"Name recognition "+fmt(pwTrue().nid)+" · No office held"}</p>${isGallery?caChartH(d,pwJob()?"job":"nid",true):caBallotH(d)}</section>`;
  if(isGallery){
   return `${scope}<div class="ca-front-grid ca-front-gallery"><div class="ca-front-main">${lead}${comment}${pollBrief}</div>${caStoryIndex(items,mode)}</div>${caNotebookH()}`;
  }
  return `${scope}<div class="ca-front-grid ca-front-folio"><div class="ca-front-lead">${lead}${comment}</div><div class="ca-front-mid">${pollBrief}</div>${caStoryIndex(items,mode)}</div>${caNotebookH()}`;
 }
 function caPressView(){
  const mode=CA_PRESS_VIEWS.includes(Preview.press)?Preview.press:"C",pub=caPub();
  caPeriod();
  const d=caRead();
  return `<section class="ca-press ca-press-${mode}" data-ca-press="${mode}" data-ca-poll="${PWV?1:0}" aria-label="Press">
   ${caNavH(pub)}
   ${caMastH(pub,mode)}
   ${PWV?caPolling(d,mode):caFront(d,mode,pub)}
  </section>`;
 }

 // ---------------------------------------------------------------------------------------------------------------
 // Scoped dispatch. Everything else delegates to the pinned V3 renderers.
 // ---------------------------------------------------------------------------------------------------------------
 // Optional gallery deep-link: ?press=C&poll=1 opens Poll Watch inside the Chamber Press treatment. Presentation only.
 try{
  const caQuery=new URLSearchParams(location.search);
  if(caQuery.get("poll")==="1"&&CA_PRESS_VIEWS.includes(Preview.press))PWV=1;
 }catch(e){}
 const baseActive=window.electionsPreviewActive,baseElections=window.electionsView,basePress=window.vN;
 window.electionsPreviewActive=function(){
  if(CA_ELECTIONS_VIEWS.includes(Preview.elections))return true;
  return typeof baseActive==="function"?baseActive():false;
 };
 window.electionsView=function(){
  if(Preview.elections==="D")return elDesignD();
  if(Preview.elections==="E")return elDesignE();
  return baseElections();
 };
 window.vN=function(){
  if(CA_PRESS_VIEWS.includes(Preview.press)){
   try{return caPressView()}catch(error){console.error("Chamber Press preview unavailable",error);return basePress()}
  }
  return basePress();
 };
 document.addEventListener("click",e=>{
  const btn=e.target&&e.target.closest&&e.target.closest("button[data-ca]");
  if(!btn||!btn.closest(".ca-press")||tab!=="News"||MN.on)return;
  const ca=btn.dataset.ca,v=btn.dataset.v;
  const main=appMain(),scroll=main?main.scrollTop:0;
  let focusAfter=null;
  switch(ca){
   case "outlet":
    if(!Object.hasOwn(OUT,v))return;
    NWS=v;PWV=0;caState.filter="edition";caState.index=0;caState.limit=7;caState.section="overview";
    focusAfter=`[data-ca="outlet"][data-v="${v}"]`;break;
   case "poll":
    PWV=1;caState.section="overview";focusAfter='[data-ca="poll"]';break;
   case "view":
    if(!["A","B","C","D","original"].includes(v))return;
    Preview.press=v;focusAfter=null;break;
   case "filter":
    if(!["edition","home","national","all"].includes(v))return;
    caState.filter=v;caState.index=0;caState.limit=7;focusAfter=`[data-ca="filter"][data-v="${v}"]`;break;
   case "story":
    caState.index=Number(v)||0;focusAfter="#ca-headline";break;
   case "more":{
    const next=caState.limit;
    caState.limit+=10;focusAfter=`[data-ca="story"][data-v="${next}"]`;break;
   }
   case "section":
    if(!["overview","records","detail"].includes(v))return;
    caState.section=v;focusAfter=`[data-ca="section"][data-v="${v}"]`;break;
   case "metric":
    if(!Object.hasOwn(caMeasures,v))return;
    caState.series=v;focusAfter=`[data-ca="metric"][data-v="${v}"]`;break;
   default:return;
  }
  render();
  const m2=appMain();
  if(m2)m2.scrollTop=(ca==="metric"||ca==="more")?scroll:0;
  const target=focusAfter?document.querySelector(focusAfter):document.querySelector(".ca-p-nav button[aria-pressed='true'],.press-tabs .on,#main-content");
  if(target&&target.focus)target.focus({preventScroll:true});
 });
})();
