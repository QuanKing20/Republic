  const c105On=()=>document.documentElement.dataset.ch105==="1";
  let c105Query="",c105Category="",c105Date="",c105Order="new",c105Selected=null;
  const c105Key=x=>JSON.stringify([x.q,x.h,x.b]);
  const c105Beds={...beds,court:"Courts",exec:"Executive",energy:"Energy"};
  // Presentation-only classification of known generated templates; unmatched reports remain News.
  function c105Kind(x){
    const h=x.h||"",b=x.b||"";
    if(/^(?:New law in )|\benacts\b|\bbecomes law in\b/i.test(h)||/^(?:Gov\.|President) .+ (?:signs|signed) the .+\d+[–-]\d+/i.test(b))return "law";
    if(/\b(?:suit filed|court rules|court strikes|court upholds|injunction|justice .+ (?:dies|retires))\b/i.test(h))return "court";
    if(/\b(?:rate increase|gas prices|generating power|denied a permit|breaks ground)\b/i.test(h))return "energy";
    if(/\b(?:recession|recovery takes hold|banking stress|global slowdown|housing costs|budget)\b/i.test(h))return "econ";
    if(/\b(?:signs an order|order expires|finalizes:|revokes:)\b/i.test(h))return "exec";
    if(/\bbecomes governor\b/i.test(h))return "politics";
    return nkind(x);
  }
  const c105Frame=(x,o)=>c105On()?framed(x,o,c105Kind(x)):framed(x,o);
  const c105Opinion=(o,x)=>c105On()?opinion(o,x,c105Kind(x)):opinion(o,x);
  const c105Rows=()=>{const seen=new Set();return G.news.filter(x=>{const k=c105Key(x);if(seen.has(k))return false;seen.add(k);return true}).map(x=>({...x,k:c105Kind(x)}))};
  const c105Norm=s=>String(s??"").toLocaleLowerCase("en-US");
  function c105FilterRows(rows){
    const q=c105Norm(c105Query).trim();
    let r=rows.filter(x=>(!c105Category||x.k===c105Category)&&(!c105Date||x.q===c105Date)&&(!q||c105Norm(x.h+" "+x.b).includes(q)));
    return c105Order==="old"?r.slice().reverse():r;
  }
  function c105Controls(items){
    const rows=c105Rows(), dates=[...new Set(rows.map(x=>x.q))], opts=(arr,current)=>arr.map(([v,t])=>'<option value="'+safe(v)+'"'+(v===current?' selected':'')+'>'+safe(t)+'</option>').join("");
    return '<form class="c105-search" aria-label="Search press reports"><label>Search reports<input name="query" type="search" value="'+safe(c105Query)+'" placeholder="Headline or report" autocomplete="off"></label><label>Category<select name="category">'+opts([["","All categories"],...Object.entries(c105Beds).map(([k,v])=>[k,k==="law"?"Enacted legislation":k==="fail"?"Stalled legislation":v])],c105Category)+'</select></label><label>Quarter<select name="date">'+opts([["","All quarters"],...dates.map(v=>[v,v])],c105Date)+'</select></label><label>Order<select name="order">'+opts([["new","Newest first"],["old","Oldest first"]],c105Order)+'</select></label><button type="submit">Search archive</button><button type="button" data-c105-clear>Clear</button><p class="c105-count" role="status">'+items.length+(filter==="edition"?" in this edition":" matching "+(items.length===1?"report":"reports"))+' · '+rows.length+' distinct retained reports. Search covers original report text.</p></form>';
  }
  function c105Compare(x){
    if(!x)return "";
    return '<details class="c105-compare"><summary>Compare coverage of this report</summary><section><h3>Recorded report</h3><strong>'+safe(x.h)+'</strong><p>'+safe(x.b)+'</p></section><div class="c105-outlets">'+Object.entries(OUT).map(([k,o])=>{const f=c105Frame(x,k);return '<section><h3>'+safe(o.n)+'</h3><p class="c105-head">'+safe(f.h)+'</p>'+(f.d?'<p>'+safe(f.d.trim())+'</p>':'')+'<p class="c105-editorial">'+safe(c105Opinion(k,x).replace(/^On today’s lead: /,""))+'</p></section>'}).join("")+'</div><p class="mp-note">These are simulated editorial interpretations of the same recorded event, not separate reports or independent corroboration.</p></details>';
  }
  function c105Reset(){c105Query="";c105Category="";c105Date="";c105Order="new";c105Selected=null;}
  function c105Refresh(form,focus){
    const root=form.closest(".mp");if(!root)return;
    root.outerHTML=window.vN();
    document.querySelector(focus)?.focus({preventScroll:true});
  }
  document.addEventListener("submit",e=>{
    const form=e.target.closest(".c105-search");if(!c105On()||!form||tab!=="News"||MN.on)return;
    e.preventDefault();const f=new FormData(form);c105Query=String(f.get("query")||"");c105Category=String(f.get("category")||"");c105Date=String(f.get("date")||"");c105Order=String(f.get("order")||"new");filter="all";index=0;limit=7;c105Selected=null;
    c105Refresh(form,'.c105-search button[type=submit]');
  });
  document.addEventListener("click",e=>{
    const b=e.target.closest("[data-c105-clear]");if(!c105On()||!b||tab!=="News"||MN.on)return;
    c105Reset();filter="all";index=0;limit=7;c105Refresh(b,'.c105-search input');
  });
