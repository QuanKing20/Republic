"use strict";
// Read-only chamber projections. All actions go through the existing desks.
function callDesk(ch){
 const executive=G.off===1||G.off===2;
 if(!executive&&pch()!==ch)return "";
 const bills=G.bills.filter(b=>b.ch===ch&&["committee","calendar"].includes(b.st)&&(!executive||(!b.req&&b.lvl===(G.off===2?"F":"S"))));
 if(!bills.length)return "";
 const index=Math.max(0,bills.findIndex(b=>b.id===G.foc||b.sp.id===0));
 return `<section class="sess sess-call" aria-label="Lobbying desk"><div><small>${esc(CHN[ch])} · ${G.cap} slots available</small><strong>Lobbying desk</strong>
 <select aria-label="Bill to lobby" onchange="this.nextElementSibling.innerHTML=callList(Number(this.value))">${bills.map((b,i)=>`<option value="${b.id}" ${i===index?"selected":""}>${esc(b.t)} · #${b.id}</option>`).join("")}</select>
 <div aria-live="polite">${callList(bills[index].id)}</div></div></section>`;
}
function callList(id){
 const b=G.bills.find(x=>x.id===id);
 if(!b)return "";
 const ch=b.ch,exec=G.off===1||G.off===2,bb=bv(b,b.ver[ch]||b.p),w=whipN(b,ch),ln=lineOf(b,ch,w.need);
 const list=members(ch).filter(m=>!m.P&&!m.out&&m.id!==b.sp.id&&G.met?.[m.id]!==G.n.q&&!(b.cmt?.[m.id]>0)&&!(m.rv&&m.rel< -30)&&(!exec||lobbyOk(m,b)))
 .map(m=>({m,v:V(m,bb)})).filter(x=>x.v>-.6&&x.v<LEAN).sort((a,b)=>Math.abs(a.v)-Math.abs(b.v)).slice(0,3);
 return `<p>${w.yf} likely Yea · ${esc(ln.t)} · ${w.u} undecided</p>`+
 (list.length?list.map(({m,v})=>`<div class="sess-contact"><span>${esc(m.nm)} · ${esc(m.aff||m.p)}<br>${esc(leanOf(v))}</span>
 <button type="button" ${m.rel<30&&G.cap<1?"disabled":""} onclick="talk(${m.id},${id})">Call · ${m.rel>=30?"Free":"1 slot"}</button></div>`).join(""):"No available swing votes for this bill.");
}
