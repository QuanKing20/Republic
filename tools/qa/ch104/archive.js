// CH104: read-only browsing of retained almanac records. Does not create events.
const ch104On=()=>typeof location!=="undefined"&&new URLSearchParams(location.search).get("ch104")==="1";
let CH104_YEAR="",CH104_PART=false,CH104_SORT="new",CH104_PAGE=0;
const CH104_SIZE=24;
function ch104All(){const a=alView();return [...a.ev,...alArc()]}
function ch104Filtered(all){
 const q=ALQ.trim().toLowerCase(),fields=e=>[e.t,e.st?sn(e.st):"",ALK[e.k]?.[0]||e.k,alQ(e.q),...e.ids.map(id=>id===0?"you "+G.me.nm:alNm(id))].join(" ").toLowerCase();
 return all.filter(e=>(ALF==="all"||e.k===ALF)&&e.w>=ALW&&(!ALS_||e.st===ALS_)&&(!CH104_YEAR||String(alYear(e.q))===CH104_YEAR)&&(!CH104_PART||e.ids.includes(0))&&(!q||fields(e).includes(q))).sort((a,b)=>(CH104_SORT==="old"?1:-1)*(a.q-b.q||a.i-b.i));
}
function ch104Stats(all){
 const notable=all.filter(e=>e.w>=2).length,player=all.filter(e=>e.ids.includes(0)).length,states=new Set(all.map(e=>e.st).filter(Boolean)).size;
 return `<div class="c104-stats"><div><strong>${all.length}</strong><span>Retained entries</span></div><div><strong>${notable}</strong><span>Notable / landmark</span></div><div><strong>${player}</strong><span>Involving you</span></div><div><strong>${states}</strong><span>States with tagged events</span></div></div>`;
}
function ch104Select(id,label,options,value,handler){
 return `<label for="${id}">${label}<select id="${id}" aria-label="${esc(label)}" onchange="${handler}">${options.map(([v,l])=>`<option value="${esc(String(v))}"${String(v)===String(value)?" selected":""}>${esc(l)}</option>`).join("")}</select></label>`;
}
function ch104Controls(){
 const all=ch104All(),years=[...new Set(all.map(e=>alYear(e.q)))].sort((a,b)=>b-a),states=Object.keys(G.S).sort((a,b)=>sn(a).localeCompare(sn(b)));
 return `<section class="c c104-controls" aria-label="Archive filters"><div class="c104-intro"><h3>Historical archive</h3><p>Search the world's retained political record. Older entries summarized by the game are not full searchable records.</p></div>${ch104Stats(all)}
 <div class="c104-filtergrid"><label class="c104-search" for="al-q">Search the archive<input id="al-q" type="search" aria-label="Search the archive" data-k="alq" value="${esc(ALQ)}" placeholder="Names, laws, places, or quarter" oninput="ch104Search(this.value)"></label>
 ${ch104Select("c104-kind","Category",[["all","All categories"],...Object.entries(ALK).map(([k,v])=>[k,v[0]])],ALF,"alSet('f',this.value)")}
 ${ch104Select("al-s","State tag",[["","All states / untagged"],...states.map(s=>[s,sn(s)+(s===G.home?" (home)":"")])],ALS_,"alSet('s',this.value)")}
 ${ch104Select("c104-year","Year",[["","All years"],...years.map(y=>[y,String(y)])],CH104_YEAR,"ch104Filter('year',this.value)")}
 ${ch104Select("c104-weight","Significance",[[1,"All entries"],[2,"Notable and landmark"],[3,"Landmark only"]],ALW,"alSet('w',Number(this.value))")}
 ${ch104Select("c104-sort","Order",[["new","Newest first"],["old","Oldest first"]],CH104_SORT,"ch104Filter('sort',this.value)")}
 <label class="c104-check"><input id="c104-player" type="checkbox" aria-label="Involving me only" ${CH104_PART?"checked":""} onchange="ch104Filter('player',this.checked)"> Involving me only</label>
 <button class="s" id="c104-reset" onclick="ch104Reset()">Clear filters</button></div>
 <p class="c104-tags">State tags show only locations explicitly recorded on events; untagged events remain in the all-states view.</p></section>`;
}
function ch104Reset(){ALF="all";ALQ="";ALS_="";ALW=1;CH104_YEAR="";CH104_PART=false;CH104_SORT="new";CH104_PAGE=0;render()}
function ch104Filter(k,v){if(k==="year")CH104_YEAR=v;else if(k==="sort")CH104_SORT=v;else if(k==="player")CH104_PART=v;CH104_PAGE=0;ch104Update()}
function ch104Search(v){ALQ=v;CH104_PAGE=0;ch104Update()}
function ch104Move(n){CH104_PAGE+=n;ch104Update(n<0?"c104-prev":"c104-next")}
function ch104Update(focus){const e=document.getElementById("al-list");if(!e)return;e.innerHTML=ch104List();if(focus){const target=document.getElementById(focus);if(target&&!target.disabled)target.focus({preventScroll:true});else document.getElementById("c104-results")?.focus({preventScroll:true})}}
function ch104List(){
 const all=ch104All(),rows=ch104Filtered(all),pages=Math.max(1,Math.ceil(rows.length/CH104_SIZE)),page=Math.max(0,Math.min(CH104_PAGE,pages-1)),from=page*CH104_SIZE,shown=rows.slice(from,from+CH104_SIZE),counts={};
 for(const e of rows)counts[e.k]=(counts[e.k]||0)+1;
 const nav=`<div class="c104-pagination"><button class="s" id="c104-prev" onclick="ch104Move(-1)" ${page===0?"disabled":""}>Previous</button><span>Page ${page+1} of ${pages}</span><button class="s" id="c104-next" onclick="ch104Move(1)" ${page===pages-1?"disabled":""}>Next</button></div>`;
 // The global record summary counts only retained rows. No inferred geography or outcomes.
 const chart=`<details class="c104-breakdown"><summary>Category breakdown</summary>${Object.entries(ALK).map(([k,v])=>`<div class="c104-barline"><span>${esc(v[0])}</span><div class="c104-track" aria-hidden="true"><i style="width:${rows.length?100*(counts[k]||0)/rows.length:0}%"></i></div><b>${counts[k]||0}</b></div>`).join("")}</details>`;
 const cards=shown.map(e=>{const k=ALK[e.k]||[e.k,"map"];return `<article class="c104-event w${e.w}" data-event-id="${esc(String(e.i))}"><div class="c104-meta"><time>${esc(alQ(e.q))}</time><span>${esc(k[0])}</span><span>${esc(e.st?sn(e.st):"No state tag")}</span><span>${e.w>=3?"Landmark":e.w===2?"Notable":"Routine"}${e.arc?" · Archived":""}</span></div><p>${esc(e.t)}</p>${e.ids.length?`<div class="c104-people">${e.ids.map(id=>id===0?'<span class="pill">You</span>':who(id)?`<button class="s sm" onclick="openPro(${Number(id)})">${esc(alNm(id))}</button>`:'<span class="m">Former official</span>').join("")}</div>`:""}</article>`}).join("");
 const sm=alView().sm,smT=sm?Object.keys(sm).sort().map(d=>`${d}s: ${Object.values(sm[d]).reduce((a,b)=>a+b,0)}`).join(", "):"";
 return `<div class="c104-resulthead"><h3 id="c104-results" tabindex="-1" aria-live="polite">${rows.length} matching ${rows.length===1?"entry":"entries"}</h3><span>${rows.length?`Showing ${from+1}–${from+shown.length} of ${rows.length}`:"No matching entries"}</span></div>${chart}${nav}<div class="c104-events">${cards||'<p class="c104-empty">No retained entries match these filters. Clear filters or broaden your search.</p>'}</div>${smT?`<p class="m">Earlier landmarks retained only as summary counts: ${esc(smT)}.</p>`:""}`;
}
function ch104HomeDossier(){
 const g=G.gov;
 return `<section class="c c104-home-record" aria-label="Home state government"><h3>${esc(sn(G.home))} · Home government</h3><div class="n"><small class="m">Governor</small><div data-c104-governor>${g?esc(g.nm)+" ("+esc(g.p)+")":"Not recorded"}</div></div>
 ${["SH","SS"].filter(ch=>members(ch).length).map(ch=>{const ld=G.ld?.[ch],mem=members(ch),d=mem.filter(m=>m.p==="D").length,r=mem.filter(m=>m.p==="R").length;return `<div class="n" data-c104-chamber="${ch}"><h4>${esc(CHN[ch])}</h4><p>${ld?.maj?esc(ld.maj==="D"?"Democratic":ld.maj==="R"?"Republican":ld.maj)+" leadership · ":""}<span data-c104-seats>D ${d} · R ${r}${mem.length>d+r?" · Other "+(mem.length-d-r):""}</span></p>${[["Leader",ld?.lead],["Minority leader",ld?.min]].map(([name,id])=>Number.isInteger(id)&&who(id)?`<div class="row"><span>${name}</span><button class="s sm" onclick="openPro(${id})">${esc(who(id).nm)}</button></div>`:"").join("")}</div>`}).join("")}
 <p class="m">Current offices and chamber seats from the live home-state record.</p></section>`;
}
