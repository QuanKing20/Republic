// CH103: read-only, opt-in comparison; no simulation or save writes.
const ch103On=()=>typeof location!=="undefined"&&new URLSearchParams(location.search).get("ch103")==="1";
const ch103Signed=(v,n=1)=>Number.isFinite(v)?(v>0?"+":"")+v.toFixed(n):"—";
function ch103Value(k,v){
 if(!Number.isFinite(v))return "Not recorded";
 if(k==="lean"){const n=Math.round(v);return n===0?"Even":(n>0?"D+":"R+")+Math.abs(n)}
 if(k==="h")return f2(v)+"× income";
 if(k==="w")return "$"+f1(v)+"k";
 if(k==="pop")return f2(v)+"M";
 if(k==="mood")return f1(v);
 if(k==="mig")return ch103Signed(v)+"%";
 return f1(v)+"%";
}
function ch103Tip(id,k){return sn(id)+": "+(G.S[id]?ch103Value(k,G.S[id][k]):"Not recorded")}
function ch103Select(id){
 if(!Object.hasOwn(G.S,id))return;
 const active=document.activeElement, map=active?.matches(".nation-atlas path.st[data-id]");
 SSEL=id;render();
 if(map){document.querySelector('.nation-atlas path.st[data-id="'+id+'"]')?.focus({preventScroll:true})}
}
function ch103Picker(sid){
 return `<label class="c103-state-pick" for="c103-state">Inspect state <select id="c103-state" onchange="ch103Select(this.value)">${Object.keys(G.S).sort((a,b)=>sn(a).localeCompare(sn(b))).map(id=>`<option value="${esc(id)}"${id===sid?" selected":""}>${esc(sn(id))}${id===G.home?" (home)":""}</option>`).join("")}</select></label>`;
}
function ch103Dossier(sid){
 const s=G.S[sid],h=G.S[G.home],own=sid===G.home;
 const def=[["u","Unemployment"," pp",1],["w","Average pay","k",1],["pov","Poverty"," pp",1],["h","Housing ratio","×",2],["pop","Population","M",2],["lean","Partisan lean"," pts",0]];
 const delta=(k,a,b,suf,n)=>{if(!Number.isFinite(a)||!Number.isFinite(b))return "—";let v=+(a-b).toFixed(n);return k==="w"?(v>0?"+":v<0?"−":"")+"$"+Math.abs(v).toFixed(n)+suf:ch103Signed(v,n)+suf};
 const table=`<table class="c103-comparison"><thead><tr><th scope="col">Measure</th><th scope="col">${esc(sn(sid))}</th>${own?"":`<th scope="col">${esc(sn(G.home))}</th><th scope="col">Difference</th>`}</tr></thead><tbody>${def.map(([k,l,suf,n])=>`<tr><th scope="row">${l}</th><td>${esc(ch103Value(k,s[k]))}</td>${own?"":`<td>${esc(ch103Value(k,h[k]))}</td><td>${esc(delta(k,s[k],h[k],suf,n))}</td>`}</tr>`).join("")}</tbody></table>`;
 return `<div class="c103-dossier"><div class="c103-record-head"><h3>${esc(sn(sid))}</h3><span>${own?"Your state":"Compared with "+esc(sn(G.home))}</span></div>${table}${own?"":'<p class="c103-note">Difference = selected state minus home (rounded). Positive partisan points indicate a more Democratic lean; negative points indicate a more Republican lean.</p>'}<div class="c103-notes"><h4>Recorded conditions</h4><p>${esc(s.why.u||"No data yet.")}</p><p>${esc(s.why.b||"")}</p></div></div>`;
}
