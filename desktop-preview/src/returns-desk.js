// Read-only views. Choices still use the campaign and member controls.
function congressionalDesk(st){
 const {ch,ld,M}=st;
 if(!["USH","USS"].includes(ch))return "";
 const member=(id,role)=>{
  const m=id==null?null:who(id);
  if(!m)return '<span>'+esc(role)+' · Vacant</span>';
  const label=m.P?"You":m.nm;
  return `<button type="button" class="s rd-member" data-side="${esc(m.p)}" onclick="openPro(${Number(m.id)})"><small>${esc(role)}</small><b>${esc(label)}</b> <span>${esc(m.p)}</span></button>`;
 };
 const total=M.length,half=Math.floor(total/2)+1,n=M.filter(m=>m.p===ld.maj).length;
 const committees=G.cm?.[ch]||[];
 return `<details class="rd-pane rd-congress"><summary><span><small>${ch==="USH"?"House":"Senate"} · ${esc(PN(ld.maj))} control</small><b>Congressional leadership</b></span>
 <span class="rd-value">${n} of ${total} seats</span></summary>
 <div class="rd-body"><div class="rd-flex"><div class="rd-bloc"><b>Majority party · ${n} seats</b><span>${half} seats for an outright majority</span>
 <div class="rd-meter" aria-hidden="true"><i style="width:${100*n/total}%;background:${ld.maj==="D"?"#74baff":"#f38c76"}"></i></div></div>
 ${member(ld.lead,LEADN[ch])}${member(ld.min,"Minority leader")}</div>
 <h3>Committee leadership</h3>
 <div class="rd-grid">${committees.map(c=>`<div><h4>${esc(c.nm)}</h4><div class="rd-pair">${member(c.chair,"Chair")}${member(c.rank,"Ranking member")}</div></div>`).join("")||"No committees assigned."}</div></div></details>`;
}
function debateDesk(d){
 const c=d.C,prep=d.s.prep||0,done=!!c.debated,closed=debateClosed(c);
 const report=c.log?.find(e=>/^debate:/i.test(e.t))?.t;
 if(c.ind===G.me || !d.inR)return "";
 const topic=c.iss?.[0]?.k;
 const heading=done?"Debate recap":"Debate preparation";
 const note=done?(report?.replace(/^debate: /i,"").replace(/^no clear winner; the/,"No clear winner. The").replace(" is judged the winner; the"," won. The")||"The debate has closed."):d.primary?"Practice now for the primary and the fall debate. Only the nominees take the stage.":"Preparation, your record and temperament all affect the debate.";
 return `<details class="rd-pane rd-debate" ${done?"open":""}><summary><span><small>Campaign · ${esc(String(c.yr))}</small><b>${heading}</b></span><span class="rd-value">${prep} of 2 sessions</span></summary>
 <div class="rd-body"><div class="rd-flex"><div class="rd-copy"><b>${done?"From the stage":"Leading issue · "+esc(ISSN[topic]||"Economy")}</b>
 <p>${esc(note)}</p></div><div class="rd-sessions" aria-hidden="true">${[1,2].map(i=>'<i class="'+(prep>=i?"ready":"")+'">'+i+'</i>').join("")}</div>
 ${done?"":`<button type="button" class="rd-practice" onclick="returnsPractice()" ${closed||prep>=2||G.cap<1?"disabled":""}>${prep>=2?"Practice complete":G.cap<1?"No slots left":"Rehearse · 1 slot"}</button>`}</div>${done?"":`<div class="rd-work"><span><b>Rehearsal</b> ${prep===2?"Both sessions complete":(2-prep)+" session"+(prep?"":"s")+" available"}</span><span><b>Schedule</b> ${G.cap} slot${G.cap===1?"":"s"} left this quarter</span><span><b>Communications</b> ${G.hq?.com?"Staff support":"No director hired"}</span></div>`}</div></details>`;
}
function returnsPractice(){
 prepDebate();
 const panel=document.querySelector(".rd-debate");
 if(panel){panel.open=true;(panel.querySelector(".rd-practice:enabled")||panel.querySelector("summary"))?.focus({preventScroll:true});panel.scrollIntoView({block:"nearest"})}
}
