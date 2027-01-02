"use strict";
// Only loaded by the preview. G, the campaign, and all save/advance functions belong to Federalis.
(() => {
  const original = vN;
  let mode = Preview.press;
  
  let filter="edition", index=0, period="", series="you", section="overview", limit=10;
  const fmt = v => Number.isFinite(v) ? Math.round(v)+"%" : "—";
  const safe = v => esc(v??"");
  const quarter = x => Number.isInteger(x?.q) ? qlab(x.q) : "Date unavailable";
  const firm = x => PWF[x?.p]?.[0] || "Pollster unrecorded";
  const pub = () => Object.hasOwn(OUT,NWS) ? NWS : "led";
  const beds = {law:"Legislation",fail:"Legislation",scandal:"Public integrity",politics:"Politics",econ:"Economy",disaster:"Emergency",misc:"News"};
  const mark = '<svg viewBox="0 0 52 32" width="43" height="27" aria-hidden="true"><path d="M0 29L14 3h10L10 29zm15 0L29 3h10L25 29z" fill="currentColor"/><path d="M30 29L44 3h8L40 29z" fill="var(--warm)"/></svg>';
  const seal = '<svg viewBox="0 0 48 40" width="42" height="35" aria-hidden="true" fill="currentColor"><path d="M1 15L24 1l23 14H1zm5 3h36v2H6zm2 4h4v12H8zm9 0h4v12h-4zm10 0h4v12h-4zm9 0h4v12h-4zM4 36h40v3H4z"/></svg>';
  const ctrl = (cmd,val,label,pressed,extra="") => `<button type="button" data-k="mp-${cmd}-${val}" data-mp="${cmd}" data-value="${val}" ${pressed===undefined?"":'aria-pressed="'+pressed+'"'} ${extra}>${label}</button>`;
  function top(){
    return `<div class="mp-nav"><nav aria-label="Publications">${Object.entries(OUT).map(([k,o])=>ctrl("outlet",k,safe(o.n),!PWV&&pub()===k)).join("")}
      ${ctrl("poll",1,'Poll Watch',!!PWV)}</nav><div role="group" aria-label="Presentation">
      ${ctrl("view","A","Print",mode==="A")}${ctrl("view","B","Broadcast",mode==="B")}${ctrl("view","original","Original")}</div></div>`;
  }
  function mast(){
    const o=OUT[pub()];
    if(mode==="B")return `<div class="mp-bug">${PWV?mark:""}<strong class="${PWV?"":"fed-word"}">${PWV?"Poll Watch":fedWord()}</strong><span>${PWV?"Research desk":"Politics"}</span><time>${safe(sn(G.home))} &nbsp; / &nbsp; ${dt()}</time></div>`;
    return `<header class="mp-mast"><div>${PWV?"Public opinion":safe(o.s)}</div><h2>${PWV?"Poll Watch":(pub()==="led"?seal:"")+safe(o.n)}</h2><div>${G.off===2?"National":safe(sn(G.home))} edition<br>${dt()}</div></header>`;
  }
  const key = x => JSON.stringify([x.h,x.b]);
  const federal = /\b(?:president|federal|congress|white house|national|supreme court|U\.S\.|new law in washington:)/i;
  const c105On=()=>document.documentElement.dataset.ch105==="1";
  let c105Query="",c105Category="",c105Date="",c105Order="new",c105Selected=null;
  const c105Key=x=>JSON.stringify([x.q,x.h,x.b]);
  const c105Beds={...beds,court:"Courts",exec:"Executive",energy:"Energy"};
  // Presentation-only classification of known generated templates; unmatched reports remain News.
  function c105Kind(x){
    const k=pdKind(x);if(k)return k;
    const h=x.h||"",b=x.b||"";
    if(/^(?:New law in )|\benacts\b|\bbecomes law in\b/i.test(h)||/^(?:Gov\.|President) .+ (?:signs|signed) the .+\d+[–-]\d+/i.test(b))return "law";
    if(/\b(?:suit filed|court rules|court strikes|court upholds|injunction|justice .+ (?:dies|retires))\b/i.test(h))return "court";
    if(/\b(?:rate increase|gas prices|generating power|denied a permit|breaks ground)\b/i.test(h))return "energy";
    if(/\b(?:recession|recovery takes hold|banking stress|global slowdown|housing costs|budget)\b/i.test(h))return "econ";
    if(/\b(?:signs an order|order expires|finalizes:|revokes:)\b/i.test(h))return "exec";
    if(/\bbecomes governor\b/i.test(h))return "politics";
    return nkind(x);
  }
  const c105Frame=(x,o)=>framed(x,o);
  const c105Opinion=(o,x)=>c105On()?opinion(o,x,c105Kind(x)):opinion(o,x);
  const c105Rows=()=>{const seen=new Set();return G.news.filter(x=>{const k=c105Key(x);if(seen.has(k))return false;seen.add(k);return true}).map(x=>({...x,k:c105Kind(x)}))};
  const c105Norm=s=>String(s??"").toLocaleLowerCase("en-US");
  function c105FilterRows(rows){
    const q=c105Norm(c105Query).trim();
    let r=rows.filter(x=>(!c105Category||x.k===c105Category)&&(!c105Date||x.q===c105Date)&&(!q||c105Norm(x.h+" "+x.b+" "+c105Frame(x,pub()).h).includes(q)));
    return c105Order==="old"?r.slice().reverse():r;
  }
  function c105Controls(items){
    const rows=c105Rows(), dates=[...new Set(rows.map(x=>x.q))], opts=(arr,current)=>arr.map(([v,t])=>'<option value="'+safe(v)+'"'+(v===current?' selected':'')+'>'+safe(t)+'</option>').join("");
    return '<form class="c105-search" aria-label="Search press reports"><label>Search reports<input name="query" type="search" value="'+safe(c105Query)+'" placeholder="Headline or report" autocomplete="off"></label><label>Category<select name="category">'+opts([["","All categories"],...Object.entries(c105Beds).map(([k,v])=>[k,k==="law"?"Enacted legislation":k==="fail"?"Stalled legislation":v])],c105Category)+'</select></label><label>Quarter<select name="date">'+opts([["","All quarters"],...dates.map(v=>[v,v])],c105Date)+'</select></label><label>Order<select name="order">'+opts([["new","Newest first"],["old","Oldest first"]],c105Order)+'</select></label><button type="submit">Search archive</button><button type="button" data-c105-clear>Clear</button><p class="c105-count" role="status">'+items.length+(items.length===1?" story ":" stories ")+(filter==="edition"?"in this edition":filter==="all"?(c105Query||c105Category||c105Date?"found":"in the archive"):"from this paper")+(filter==="all"?"":". The archive holds "+rows.length+(rows.length===1?" report":" reports")+" you can search")+'.</p></form>';
  }
  // The same event in all three papers: what each one printed, or that it left the story out.
  function c105Compare(x,open){
    if(!x)return "";
    const ran=Object.keys(OUT).filter(k=>pdCarried(x,k)).length;
    return '<details class="c105-compare"'+(open?" open":"")+'><summary>How the three papers handled this ('+ran+' of 3 ran it)</summary><div class="c105-outlets">'+Object.entries(OUT).map(([k,o])=>{
      if(!pdCarried(x,k))return '<section class="c105-skipped"><h3>'+safe(o.n)+'</h3><p>Did not run this story.</p></section>';
      const f=c105Frame(x,k);
      return '<section><h3>'+safe(o.n)+'</h3><p class="c105-head">'+safe(f.h)+'</p><p>'+safe(f.b)+'</p><p class="c105-editorial"><b>Its editors:</b> '+safe(c105Opinion(k,x).replace(/^On today’s lead: /,""))+'</p></section>';
    }).join("")+'</div><section class="c105-record"><h3>What happened, as recorded</h3><strong>'+safe(x.h)+'</strong><p>'+safe(x.b)+'</p></section></details>';
  }
  function c105Reset(){c105Query="";c105Category="";c105Date="";c105Order="new";c105Selected=null;}
  function c105Refresh(form,focus){
    const root=form.closest(".mp");if(!root)return;
    root.outerHTML=window.vN();
    const el=document.querySelector(focus);if(!el)return;el.focus({preventScroll:true});
    // The answer sits right under the search box: bring the box into view when the page was scrolled past it.
    const box=el.closest(".c105-search"),y=box?.getBoundingClientRect();
    if(y&&(y.top<70||y.bottom>innerHeight-220))box.scrollIntoView({block:"center"});
  }
  document.addEventListener("submit",e=>{
    const form=e.target.closest(".c105-search");if(!c105On()||!form||tab!=="News"||MN.on)return;
    e.preventDefault();const f=new FormData(form);c105Query=String(f.get("query")||"");c105Category=String(f.get("category")||"");c105Date=String(f.get("date")||"");c105Order=String(f.get("order")||"new");filter="all";index=0;limit=10;c105Selected=null;
    c105Refresh(form,'.c105-search button[type=submit]');
  });
  document.addEventListener("click",e=>{
    const b=e.target.closest("[data-c105-clear]");if(!c105On()||!b||tab!=="News"||MN.on)return;
    c105Reset();filter="all";index=0;limit=10;c105Refresh(b,'.c105-search input');
  });

  const elsewhere=text=>Object.keys(G.S).some(k=>k!==G.home&&text.includes(sn(k)));
  const opened=()=>c105On()&&c105Selected!==null&&(filter==="all"||index>0);
  const back=()=>opened()?`<p class="mp-back">${ctrl("back",0,"← Back to "+(filter==="all"?"all stories":filter==="edition"?"the front page":filter==="home"?safe(sn(G.home))+" news":"national news"))}</p>`:"";
  function stories(){
    const {lead,rest}=pressOf(pub());
    if(c105On()&&filter==="all")return c105FilterRows(c105Rows());
    if(filter==="edition")return lead?[lead,...rest]:[];
    const seen=new Set(), loc=sn(G.home).toLowerCase();
    return G.news.filter(x=>{
      const id=key(x);if(seen.has(id))return false;
      seen.add(id);
      if(filter==="all")return true;
      if(!pdCarried(x,pub()))return false;
      // As printed, too: a report that only says "lawmakers" is printed with the state's name.
      const line=c105Frame(x,pub()), text=[x.h,x.b,line.h,line.b].join(" "), home=text.toLowerCase().includes(loc)||text.split(/[^A-Za-z]+/).includes(G.home);
      return filter==="home"?home:federal.test(text)?!home||/^(?:New law in Washington|The (?:House|Senate)|President|Congress)/i.test(x.h):!home&&elsewhere(text);
    }).map(x=>({...x,k:nkind(x)}));
  }
  const filters=()=>`<nav class="mp-filter" aria-label="Story selection">${[["edition","Front page"],["home",(G.off===2?"Home: ":"")+sn(G.home)],["national","National"],["all","All stories"]].map(([k,t])=>ctrl("filter",k,safe(t),filter===k)).join("")}</nav>`;
  function byline(x){
    return `<span class="mp-tag">${(c105On()?c105Beds:beds)[x.k]||"News"}</span> <time>${safe(x.q)}</time>${pdCarried(x,pub())?"":' <span class="pd-wire">Wire report</span>'}`;
  }
  // Nothing to print: say what was looked for and give the one way back that applies.
  function emptyH(){
    if(!G.news.length)return `<div class="mp-empty" role="status"><h3>No news yet</h3><p>The first papers come out when you advance a quarter.</p></div>`;
    if(c105On()&&(c105Query||c105Category||c105Date)){
      const q=c105Query.trim(),bed=c105Category?(c105Category==="law"?"enacted legislation":c105Category==="fail"?"stalled legislation":String(c105Beds[c105Category]||c105Category).toLowerCase()):"";
      const n=c105Rows().length,only=[bed&&"the category "+bed,c105Date&&"the quarter "+c105Date].filter(Boolean).join(" and ");
      return `<div class="mp-empty" role="status"><h3>${q?"No story mentions “"+safe(q)+"”":"No story matches this search"}</h3>
        <p>${q&&only?"The search looked only at "+safe(only)+". Try fewer limits, or a shorter word.":q?"The search read the headline and text of "+(n===1?"the one report":"all "+n+" reports")+" on file. Try a shorter word, a person’s last name or a state.":"Nothing on file fits "+safe(only)+"."}</p>
        <button type="button" data-c105-clear>Clear the search</button></div>`;
    }
    const where=filter==="home"?sn(G.home):filter==="national"?"national affairs":"";
    return `<div class="mp-empty" role="status"><h3>${where?"Nothing on "+safe(where)+" yet":"No story to show"}</h3><p>${safe(OUT[pub()].n)} has printed no story ${where?"on this":"here"} so far. The archive holds every report from all three papers.</p>${ctrl("filter","all","Browse all stories →")}</div>`;
  }
  function leadH(x){
    if(!x)return emptyH();
    const line=c105Frame(x,pub());
    return `<article class="mp-lead"><div class="mp-copy"><div class="mp-kicker">${byline(x)}</div>
      <h3 tabindex="-1" id="mp-headline">${safe(line.h).replace(/\bre-elected\b/g,'<span class="pd-nb">$&</span>')}</h3>
      <div class="pd-body${String(line.b||"").length<230?" pd-short":""}">${pdPicture(x,pub())}<p>${safe(line.b)}</p>${typeof pressWhyH==="function"?pressWhyH(x):""}</div></div></article>`;
  }
  // What the other two papers put on top this quarter; choosing one opens that paper.
  function others(){
    if(filter!=="edition")return "";
    const L=Object.keys(OUT).filter(k=>k!==pub()).map(k=>[k,pressOf(k).lead]).filter(z=>z[1]);
    return L.length?`<section class="pd-others"><h3>On the other front pages</h3>${L.map(([k,x])=>`<button type="button" data-k="mp-front-${k}" data-mp="outlet" data-value="${k}"><span class="mp-kicker">${safe(OUT[k].n)}</span><strong>${safe(c105Frame(x,k).h)}</strong><span class="pd-other-b">${safe(String(c105Frame(x,k).b||"").split(/(?<!\b(?:U\.S|D\.C|Gov|Sen|Rep|Dr|St|No|[A-Z]))(?<=\.) (?=[A-Z])/)[0])}</span></button>`).join("")}</section>`:"";
  }
  // An opened story gets the page to itself: the state it is about, from the same figures as the Nation page, instead of the front page's polls and search.
  // The one state a story is about, or null. The headline decides; the text is asked only when the headline names none, and two states mean it is not certain.
  // "Washington" alone is the capital, "West Virginia" is not Virginia, and "Arkansas" is not Kansas.
  function newsState(heads,texts){
    const named=L=>{let t=L.join(" ");const out=[];for(const k of Object.keys(G.S).sort((a,b)=>sn(b).length-sn(a).length)){const re=new RegExp("\\b"+sn(k)+(k==="WA"?" [Ss]tate":"")+"\\b","g");if(re.test(t)){out.push(k);t=t.replace(re," ")}}return out},h=named(heads),b=h.length?h:named(texts);
    return b.length===1?b[0]:null;
  }
  globalThis.newsState=newsState;
  function moreH(x){
    const line=c105Frame(x,pub()),id=newsState([x.h,line.h],[x.b,line.b]);
    if(!id||!Number.isFinite(G.S[id].u))return "";
    const s=G.S[id],g=id===G.home?G.gov:G.ex&&G.sx&&G.sx.gv?who(G.sx.gv[id]):null,f=[["Unemployment",f1(s.u)+"%"],["Average pay","$"+f1(s.w)+"k"],["Poverty",f1(s.pov)+"%"],["Home price",homeYrs(s.h)]];
    return `<section class="mp-more"><h3>${safe(sn(id))} now</h3>${g&&g.nm?`<div class="mp-gov">${portrait(g,64)}<span><small>Governor</small><b>${safe(g.nm)}</b><small>${g.p==="D"?"Democrat":g.p==="R"?"Republican":"Independent"}</small></span></div>`:""}
      <dl>${f.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
      <button type="button" onclick="SSEL='${id}';tab='${id===G.home?"State":"Nation"}';render()">${id===G.home?"Open your state":"See it on the map of the nation"} →</button></section>`;
  }
  function comment(x){
    if(!x)return "";
    return `<aside class="mp-opinion"><b>${mode==="A"?"From the editors":"Analysis"} · ${safe(OUT[pub()].n)}</b><p>${safe(c105Opinion(pub(),x).replace(/^On today’s lead: /,""))}</p></aside>`;
  }
  function list(items){
    const count=items.length;if(!count)return "";
    if(count===1&&filter==="edition"&&!opened())return ""; // the one story is the lead beside it
    const wide=mode==="A"&&c105On()&&filter==="all"&&!opened();
    return `<section class="mp-index${wide?" mp-wide":""}"><div class="mp-row"><h3>${filter==="all"&&c105On()?(c105Query||c105Category||c105Date?"Search results":"All stories, "+(c105Order==="old"?"oldest":"newest")+" first"):filter==="home"?safe(sn(G.home))+" news":filter==="national"?"National news":mode==="A"?"In this edition":"News desk"}</h3><span>${count} ${count===1?"story":"stories"}</span></div>
      ${filter==="home"||filter==="national"?`<p class="mp-note">${filter==="home"?"What "+safe(OUT[pub()].n)+" has printed about "+safe(sn(G.home)):"What "+safe(OUT[pub()].n)+" has printed about Washington and the other states"}, newest first.</p>`:""}
      ${items.slice(0,limit).map((x,i)=>ctrl("story",i,`<span class="pd-ico" aria-hidden="true">${ic(pdIcon(x,pub()),18)}</span><span><span class="mp-kicker">${byline(x)}</span><strong>${safe(c105Frame(x,pub()).h)}</strong>${wide?`<small class="mp-gist">${safe(gist(c105Frame(x,pub()).b))}</small>`:""}</span>`,wide?undefined:i===index)).join("")}
      ${count>limit?ctrl("more",0,"Show more ↓"):""}</section>`;
  }
  // The first sentence of a story; a very long one stops at a word.
  const gist=b=>{const s=String(b||""),m=s.match(/^.{30,}?(?<!\b(?:Gov|Sen|Rep|Lt|St|Dr|Jr|Sr|Mr|Ms|Mrs|U\.S|[A-Z]))[.?!](?= [A-Z“]|$)/),t=m?m[0]:s;return t.length<=170?t:t.slice(0,165).replace(/\s+\S*$/,"")+"…"};
  function wire(n=6){
    const notes=(G.buzz||[]).slice(0,n);if(!notes.length)return "";
    return `<section class="mp-wire"><h3>Capitol notebook</h3>${notes.length?notes.map(b=>`<div><b>${safe(b.k)}</b><time>${quarter(b)}</time><p>${safe(b.t)}</p></div>`).join(""):'<p>No items in the notebook yet.</p>'}</section>`;
  }
  function source(x){
    return x?`${safe(firm(x))} · ${quarter(x)}${x.n?' · '+safe(x.n)+' voters asked':""}${Number.isFinite(x.moe)?" · ±"+x.moe+" points":""}`:"Model estimate · No published poll for this matchup";
  }
  function read(){
    const race=pwRace(),polls=G.pw||[],here=pwHere(race),last=here.at(-1),latest=last;
    const b=last?null:pwDisplayBallot(pwBallot(race));
    const field=last?(Array.isArray(last.f)?last.f.map(([nm,p,sh,you])=>({nm,p,sh,you})):
      [{nm:G.me.nm,sh:last.you,you:true},{nm:"Opponent",sh:last.opp}]):b.field;
    return {race,polls,here,last,latest,field,und:last?last.und:b.und};
  }
  const raceLabel=r=>[r.k==="seat"?"Legislative seat":KN[r.k]||r.k,r.yr,r.ph==="pre"?"Hypothetical matchup":pwPhase(r.ph)].map(safe).join(" · ");
  function pw106Chartable(x,k){return Array.isArray(x.f)&&x.f.some(c=>c[3])&&(k!=="opp"||pw106Contest(x))&&pw106Total(x)===100}
  function pw106Status(x){if(!x)return "";const t=pw106Total(x);
    return `<div class="c106-balance ${x.accounting===1?"":"c106-legacy"}"><span>${x.accounting===1?"Recorded sample total":"Legacy record · original values retained"}</span><b>${t===null?"Unavailable":t+"%"}</b></div>`;}
  function ballot(d){
    const {last,race,field,und,here}=d;
    const rating=last&&field.length>1&&here.slice(-3).every(x=>!x.f||x.f.length>1)?pwRating(here):null;
    const bar=(nm,sh,cl,sub="")=>`<div class="mp-vote ${cl}"><span>${safe(nm)}${sub?`<small>${safe(sub)}</small>`:""}</span><strong>${fmt(sh)}</strong>
       <div aria-hidden="true"><i style="width:${Number.isFinite(sh)?clamp(sh):0}%"></i></div></div>`;
    return `<section class="mp-ballot"><div class="mp-kicker">${last?"Published poll":"Ballot estimate"} · ${safe(race.scope)}</div><h3>${raceLabel(race)}</h3>
      ${field.map(c=>bar(c.nm,c.sh,c.you?"mine":"rival",[c.p,c.you?"You":""].filter(Boolean).join(" · "))).join("")}
      ${bar("Undecided",und,"unknown")}
      <p class="mp-note">${source(last)}</p>${pw106On()&&last&&(last.accounting!==1||pw106Total(last)!==100)?pw106Status(last):""}${!field.some(c=>c.you)?`<p class="mp-note">You are not listed in this field.</p>`:""}
      ${field.length===1&&field[0].you?'<p class="mp-note"><b>Nobody has filed against you yet.</b> This poll asks only whether voters would pick you, so expect the number to fall when an opponent appears.</p>':""}
      ${rating?`<div class="mp-rating"><b>${safe(rating.lab)}</b>Last ${Math.min(3,here.length)} · ${pwAvg(x=>x.you,3,here).toFixed(1)}% vs ${pwAvg(x=>x.opp,3,here).toFixed(1)}%</div>`:""}</section>`;
  }
  const clamp=v=>Math.min(100,Math.max(0,v));
  const measures={you:"Ballot",nid:"Name recognition",fav:"Favorable",job:"Job approval"};
  // Fixed percentage axis, observed quarters only. Missing readings and phase changes break a line.
  function chart(d,metric,compact=false){
    const ballotSeries=metric==="you";
    const rows=(metric==="job"?d.polls:d.here).slice(-16);
    const valid=rows.filter(x=>Number.isFinite(x[metric])&&(!pw106On()||!ballotSeries||pw106Chartable(x,metric)));
    const title=ballotSeries?"Your ballot share":{nid:"Name recognition",fav:"Favorable opinion",job:"Job approval"}[metric];
    if(valid.length<2)return `<section class="mp-chart"><h3>${title}</h3><p class="mp-note">${valid.length&&!compact?quarter(valid[0])+" · "+fmt(valid[0][metric])+". ":""}Two published readings are needed for a trend.${metric!=="job"?" Only polls of this matchup count.":""}</p></section>`;
    const first=rows[0].q,last=rows.at(-1).q,span=Math.max(1,last-first);
    const px=q=>42+440*(q-first)/span,py=v=>148-clamp(v)*1.32;
    const draw=(k,other)=>{
      let prev;
      return rows.map(x=>{
        const value=x[k];
        if(!Number.isFinite(value)||(other&&x.f?.length===1)||(pw106On()&&ballotSeries&&!pw106Chartable(x,k))){prev=null;return ""}
        const cx=px(x.q),cy=py(value);
        const line=prev&&x.q===prev.q+1?`<line x1="${px(prev.q)}" y1="${py(prev[k])}" x2="${cx}" y2="${cy}" stroke-width="3" ${other?'stroke-dasharray="6 4"':""}/>`:"";
        prev=x;
        return `<g stroke="${other?"var(--warm)":"var(--signal)"}">${line}<circle cx="${cx}" cy="${cy}" r="4" fill="var(--base)" stroke-width="2.5"><title>${quarter(x)} · ${fmt(value)}</title></circle></g>`;
      }).join("");
    };
    const compare=ballotSeries&&rows.some(x=>Number.isFinite(x.opp)&&x.f?.length!==1&&(!pw106On()||pw106Chartable(x,"opp")));
    const delta=valid.at(-1)[metric]-valid[0][metric];
    const change=delta===0?"Unchanged":(delta>0?"+":"−")+Math.abs(delta)+(Math.abs(delta)===1?" point":" points");
    return `<section class="mp-chart"><div class="mp-row"><h3>${title}</h3><b><span class="mp-range">${fmt(valid[0][metric])} &rarr; ${fmt(valid.at(-1)[metric])}</span>${change}</b></div>
      <svg role="img" aria-label="${title}, ${quarter(valid[0])} to ${quarter(valid.at(-1))}, ${fmt(valid[0][metric])} to ${fmt(valid.at(-1)[metric])}" viewBox="0 0 500 176">
      ${[0,25,50,75,100].map(v=>`<path d="M42 ${py(v)}H482" stroke="var(--rule)"/><text x="33" y="${py(v)+4}" text-anchor="end">${v}</text>`).join("")}
      ${compare?draw("opp",true):""}${draw(metric,false)}
      <text x="42" y="172">${quarter(rows[0])}</text><text x="482" y="172" text-anchor="end">${quarter(rows.at(-1))}</text></svg>
      <div class="mp-legend"><span>━ ${ballotSeries?"You":title}</span>${compare?"<span>┄ Opponent</span>":""}<small>Percent</small></div>
      ${compact?"":`<details><summary>Read chart values</summary>${rows.map(x=>`<p>${quarter(x)} · ${pw106On()&&ballotSeries&&!pw106Chartable(x,metric)?"—":fmt(x[metric])}${compare?" / "+(x.f?.length===1||pw106On()&&!pw106Chartable(x,"opp")?"—":fmt(x.opp)):""}</p>`).join("")}</details>`}
      </section>`;
  }
  function indicators(d){
    const current=pwTrue(),s=d.latest;
    const fact=(title,n,note)=>`<div><span>${title}</span><strong>${n}</strong><small>${note}</small></div>`;
    return `<div class="mp-facts">
     ${fact("Name recognition",fmt(s?s.nid:current.nid),"Know your name")}
     ${fact("Favorable",fmt(s?s.fav:current.fav),"Of all voters")}
     ${fact("Unfavorable",fmt(s?s.unf:current.unf),"Of all voters")}
     ${fact("Job approval",pwJob()?fmt(appr()):"N/A",pwJob()?"Current · "+pwLab(appr()):"No office held")}</div>
     <p class="mp-note">Recognition and opinion · ${s?source(s):"Current model estimates"}</p>`;
  }
  function polling(d){
    const {race,here,polls,last}=d;
    const tabs=`<nav class="mp-filter" aria-label="Polling sections">${[["overview","Overview"],["records","Poll archive"],["detail","Detailed analysis"]].map(([k,t])=>ctrl("section",k,t,section===k)).join("")}</nav>`;
    const header=`<div class="mp-row mp-context">${tabs}<span>${safe(G.me.nm)} · ${safe(race.scope)}</span></div>`;
    if(section==="detail"){
      // Preserve every original breakdown, tooltip, guide and historical disclosure.
      const native=document.createElement("div");
      native.innerHTML=pollWatchH();
      native.querySelectorAll("table").forEach(table=>table.tabIndex=0);
      // The upstream summary compares against a residual even for unopposed races.
      if(d.field.length===1||here.slice(-3).some(x=>x.f?.length===1)||!last||(pw106On()&&!here.slice(-3).every(pw106Contest))){
        native.querySelector(".pwcs .pwc:last-child")?.remove();
        const box=native.querySelector(".pwr")?.closest(".c");
        box?.querySelector(".rate")?.remove();
        box?.querySelector(".pwr + p")?.remove();
      }
      return header+`<div class="mp-native">${native.innerHTML}</div>`;
    }
    if(section==="records"){
      const row=x=>`<tr><th scope="row">${quarter(x)}</th><td>${safe(firm(x))}<small>${safe(x.n||"—")} likely voters${Number.isFinite(x.moe)?" · ±"+x.moe+" points":""}</small></td>
        <td>${safe(x.sc||"")} · ${safe(KN[x.k]||x.k)} ${safe(x.yr)} ${x.ph==="pre"?"pre-campaign":safe(pwPhase(x.ph))}<small>${Array.isArray(x.f)&&pw106On()?(x.f.length?x.f.map(c=>safe(c[0])+" "+fmt(c[2])).join(" · "):"No listed candidates"):x.f?.length?x.f.map(c=>safe(c[0])+" "+fmt(c[2])).join(" · "):fmt(x.you)+" vs "+fmt(x.opp)}</small></td>
        <td>${fmt(x.und)}${pw106On()&&x.accounting!==1?`<span class="c106-poll-flag">Legacy · total ${pw106Total(x)===null?"unavailable":pw106Total(x)+"%"}</span>`:""}</td><td>${fmt(x.nid)}</td></tr>`;
      const table=(data,title)=>`<h3>${title} · ${data.length}</h3>${!data.length?'<p>No published polls in this group.</p>':`<div class="mp-table"><table><thead><tr><th>Quarter</th><th>Pollster</th><th>Field</th><th>Undecided</th><th>Know your name</th></tr></thead><tbody>${data.slice().reverse().map(row).join("")}</tbody></table></div>`}`;
      const old=polls.filter(x=>!here.includes(x));
      return header+`<div class="mp-archive">${table(here,"Current matchup")}${old.length?`<details><summary>Earlier polls of other races (${old.length})</summary>${table(old,"Earlier polls")}</details>`:""}</div>`;
    }
    const trend=`<div class="mp-history"><nav class="mp-filter" aria-label="Trend">${Object.entries(measures).map(([k,t])=>ctrl("metric",k,t,series===k)).join("")}</nav>${chart(d,series)}
      <p class="mp-note">${series!=="job"?"This matchup only.":"Across recorded races."} Up to 16 polls. A gap means no poll that quarter. Small moves can be chance.</p></div>`;
    const foot=`<details class="mp-method"><summary>How to read these figures</summary>
      <p>Ballot shares include undecided voters. ${pw106On()?"New recorded samples balance to 100%; legacy totals are retained as originally published. Ballot trends omit legacy samples that do not balance.":"Rounded results may not add to 100%."} A dashed line tracks the opponent field, which can change across polls. The rating uses your recent margins against the main opponent, normalized to the two shares. It is not a forecast.</p>
      <p>${last&&Number.isFinite(last.moe)?`The latest sample has a margin of ±${last.moe} points per share. For a gap, allow roughly ±${(2*last.moe).toFixed(1)} points.`:last?"The latest published poll has no recorded margin of error.":"Estimates are not surveys and have no reported sampling error."} Approval in the summary is current. The approval chart uses published surveys.</p>
      <p>Earlier saves without race identifiers use the office as a match, as in the original report.</p></details>`;
    return header+indicators(d)+`<div class="mp-overview">${mode==="B"?trend+ballot(d):ballot(d)+trend}</div>${foot}`;
  }
  function front(d){
    const items=stories().map(x=>c105On()?({...x,k:c105Kind(x)}):x);
    if(index>=items.length)index=0;
    if(c105On()&&c105Selected!==null){const at=items.findIndex(x=>c105Key(x)===c105Selected);if(at>=0)index=at;else{index=0;c105Selected=null;}}
    const x=items[index],line=leadH(x);
    const scope=`<div class="mp-context mp-row">${filters()}<span>${mode==="B"?safe(OUT[pub()].n)+" · "+safe(OUT[pub()].s):dt()}</span></div>`;
    const jump=ctrl("poll","open","Open Poll Watch →");
    // The archive search sits on top only when the archive is open; otherwise the front page comes first.
    const all=filter==="all",search=c105On()?`<div class="mp-search-wrap${all?"":" pd-last"}">${c105Controls(items)}</div>`:"",first=all?search:"",last=all?"":search;
    if(!x&&c105On())return scope+first+(mode==="A"?`<div class="mp-spread mp-none">${line}</div>`:line)+last+wire();
    if(mode==="A"&&all&&c105On()&&!opened())return scope+first+`<div class="mp-spread mp-none">${list(items)}</div>`+wire();
    const few=items.length<5,polls=()=>`<section class="mp-brief"><div class="mp-row"><h3>Poll Watch</h3>${jump}</div>
      <p>${safe(G.me.nm)} · ${pwJob()?"Job approval "+fmt(appr()):"Name recognition "+fmt(pwTrue().nid)+" · No office held"}</p>
      ${chart(d,pwJob()?"job":"nid",true)}</section>`;   // the notebook goes under whichever column is shorter
    if(mode==="A")return scope+first+`<div class="mp-spread"><div>${back()}${line}${comment(x)}${c105On()?c105Compare(x,opened()&&Object.keys(OUT).filter(k=>pdCarried(x,k)).length>1):""}
      ${opened()?moreH(x):few?"":polls()}${few?"":wire(6)}</div><div class="pd-col">${list(items)}${others()}${few?(opened()?"":polls())+wire(4):""}</div></div>${opened()?"":last}`;
    const enough=d.here.length>1;
    return scope+first+`<div class="mp-studio"><div class="mp-desk">
      <div class="mp-ribbon"><span>${index===0&&filter==="edition"?"Top story":"Briefing"}</span><b>${safe(OUT[pub()].n)}</b></div>
      ${line}${comment(x)}${c105On()?c105Compare(x):""}</div><div class="mp-side">
      <div class="mp-row"><h3>Poll Watch</h3>${jump}</div>${ballot(d)}</div></div>
      <div class="mp-below"><div class="pd-col">${list(items)}${others()}</div><div>${chart(d,enough?"you":"nid",true)}${wire()}</div></div>${last}`;
  }
  function page(){
    mode=Preview.press;if(mode==="original")return original();
    const now=G.n.q+"|"+G.home+"|"+G.me.nm;
    if(period!==now){index=0;limit=10;period=now;if(c105On())c105Reset()}
    const d=read();
    return `<section class="mp mp-${mode}" data-paper="${PWV?"watch":pub()}"${!PWV&&c105On()&&(c105Query||c105Category||c105Date)?' data-searching="1"':""} aria-label="Press">${top()}${mast()}${PWV?polling(d):front(d)}</section>`;
  }
  window.vN=()=>{
    try{return page()}catch(error){
      console.error("Press preview unavailable",error);
      mode="original";return original();
    }
  };
  document.addEventListener("click",e=>{
    const btn=e.target.closest("button[data-mp]");
    if(!btn||!btn.closest(".mp")||tab!=="News"||MN.on)return;
    const {mp,value:v,k}=btn.dataset;
    switch(mp){
      case "view":Preview.press=mode=v;break;
      case "outlet":NWS=v;PWV=0;break;
      case "poll":PWV=1;section="overview";break;
      case "filter":filter=v;index=0;limit=10;if(c105On())c105Reset();break;
      case "story":index=Number(v);if(c105On()){const x=stories()[index];c105Selected=x?c105Key(x):null;}break;
      case "back":index=0;c105Selected=null;break;
      case "more":limit+=10;break;
      case "section":section=v;break;
      case "metric":series=v;break;
      default:return;
    }
    const main=appMain(),scroll=main.scrollTop;
    const root=btn.closest(".mp");
    root.outerHTML=window.vN();
    const keep=mp==="metric";
    main.scrollTop=keep?scroll:0;
    // Keep the publication switcher, tabs and results together.
    if(mp==="filter" && v==="all" && window.innerWidth>=1050) {
      const nav=main.querySelector(".mp-nav");
      if(nav)nav.scrollIntoView({block:"start",behavior:"instant"});
    }
    const target=mp==="more"?document.querySelector('[data-mp="story"][data-value="'+(limit-10)+'"]'):mp==="story"?document.getElementById("mp-headline"):mp==="back"?document.querySelector('[data-mp="filter"][aria-pressed=true]'):document.querySelector('[data-k="'+k+'"]');
    (target||document.querySelector(".mp-nav button[aria-pressed=true],.press-tabs .on")||document.getElementById("main-content")).focus({preventScroll:mp!=="more"});
  });
})();
