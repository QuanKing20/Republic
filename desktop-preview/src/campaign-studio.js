// A temporary view preference only. No new career fields.
let campaignPanel=null;
function studioSelect(key){
 const prior=campaignPanel;
 campaignPanel=prior?.race===G.camp&&prior.key===key?null:{race:G.camp,key};
 render();
 document.querySelector('[data-studio="'+key+'"]')?.focus({preventScroll:true});
 document.querySelector(".cs-nav")?.scrollIntoView({block:"nearest"});
}
function studioView(d){
 const c=d.C,active=campaignPanel?.race===c?campaignPanel.key:"";
 const keys=["support","funds","ads"],names=["Endorsements","Fundraising","Advertising"];
 const held=d.s?.el||[],target=adAmt(c,0,"nat");
 const values=[held.length+" secured",hqMoney(G.cash)+" available",hqMoney(target)+" standard buy"];
 let panel="";
 if(active==="support"){
  const list=rkEnds(d);
  panel=`<h3>Coalition desk</h3><p>Close allies can endorse for free. A refusal can strain the relationship.</p>
   ${held.length?'<p>Backing you · '+held.map(id=>esc(who(id)?.nm||"Former colleague")).join(", ")+'</p>':""}
   <div class="cs-grid">${list.map(({m,t,line})=>`<div><small>${esc(t.t)}</small><b>${esc(t.nm)}</b><p>${esc(line)}</p>${endAskH(c,t.id)}</div>`).join("")||"<p>No more requests available.</p>"}</div>`;
 }
 if(active==="funds"){
  const k=contestOffice(c),low=fundAmt(k,0),high=fundAmt(k,1),pay=hqPayroll(c);
  panel=`<h3>Call time</h3><div class="cs-grid">
  <div><small>One fundraising slot</small><b>${esc(hqMoney(low))} – ${esc(hqMoney(high))}</b><p>Estimated range before your next call.</p>
  <button type="button" onclick="fund()" ${G.cap<1?"disabled":""}>Raise money · 1 slot</button></div>
  <div><small>Quarterly payroll</small><b>${esc(hqMoney(pay))}</b><p>${G.cap} schedule slots left this quarter.</p></div>
  <div><small>Standard ad budget</small><b>${affordsAd(target)?"Funded":esc(hqMoney(target-G.cash))+" short"}</b>
  <meter min="0" max="${target}" value="${Math.min(G.cash,target)}" aria-label="Ad budget funded"></meter><p>Before other spending.</p></div></div>`;
 }
 if(active==="ads"){
  const ad=rkMoves(d).filter(x=>x.k==="rec"||x.k==="att");
  const fmt=x=>(x>0?"+":"")+x.toFixed(2);
  const f=c.ph==="prim"?null:(c.k==="pres"?shareOf(c,{st:G.home,dl:G.S[G.home].lean,poll:1}):d.p)?.flow;
  const pct=x=>(100*x).toFixed(1)+"%";
  panel=`<h3>Media plan</h3>${f?`<div class="fd-flow"><strong>Two-party model · ${esc(c.k==="pres"?G.home:c.st)}</strong>
  <div>D loyalty ${pct(f.stayD)} · D → R ${pct(1-f.stayD)}</div>
  <div>R loyalty ${pct(f.stayR)} · R → D ${pct(1-f.stayR)}</div>
  <div>Unaffiliated · ${pct(f.split)} D / ${pct(1-f.split)} R</div>
  <small>Before third-party choices and polling noise. Weak attacks can cost support for several quarters.</small></div>`:""} <p>Estimated vote-share change in points, now and by ${contestedPrimary(c)?"the primary":"election day"}.${c.k==="pres"?" National buys show the effect in your home state.":""}</p>
  ${ad.map(m=>`<h4>${esc(m.t)} · ${m.k==="rec"?"Promote your record":"Challenge a rival"}</h4><div class="cs-grid">${m.tiers.map(x=>`<div><small>${esc(x.cost)}</small>
   <b>${x.see?fmt(x.see.now)+" → "+fmt(x.see.fin):"No forecast"}</b>
   <p>${x.off?esc(x.why):x.see?.fin<0?"Risk of losing support":m.k==="rec"?"Exposure fades each quarter.":"A weak attack can backfire."}</p>
   <button type="button" onclick="${x.act}" ${x.off?"disabled":""}>Buy · ${esc(x.cost)}</button></div>`).join("")}</div>`).join("")}`;
 }
 return `<section class="cs-desk" aria-label="Campaign operations"><div class="cs-nav">${keys.map((key,i)=>`<button type="button" class="s" data-studio="${key}" aria-expanded="${key===active}" aria-controls="cs-panel" onclick="studioSelect('${key}')"><span>${names[i]}<small>${esc(values[i])}</small></span></button>`).join("")}</div><div id="cs-panel" ${panel?"":"hidden"}>${panel}</div></section>`;
}
