"use strict";
(()=>{
 const base=Preview.base, keys=Object.keys(base),enhanced=Object.fromEntries(keys.map(k=>[k,window[k]]));
 const dialog=document.createElement("dialog");
 dialog.id="designs";dialog.setAttribute("aria-labelledby","designTitle");
 const labels=["Opening","Navigation","Elections","Press"],options=[
  ["Civic","Gazette","Chamber"],["Ledger","Horizontal"],["A","B","C"],["Print","Broadcast"]];
 dialog.innerHTML=`<form method="dialog">
 <small>REPUBLIC &nbsp; / &nbsp; GRAPHICS PREVIEW</small><h2 id="designTitle">Compare designs</h2>
 <p>Changes last until you reload. Your career stays in place.</p>
 <div class="choices"><button type="button" value="dusk">Suggested dark</button><button type="button" value="original">All original</button></div>
 ${Preview.fields.map((f,i)=>`<label>${labels[i]}<select name="${f}"><option value="original">Original</option>${options[i].map((v,j)=>`<option value="${"ABC"[j]}">${v}</option>`).join("")}</select></label>`).join("")}
 <p>Opening applies to the main menu and new careers. Legislature uses the existing game. Alt+G reopens this panel.</p>
 <footer><button value="cancel" type="button">Cancel</button><button value="apply">Apply designs</button></footer></form>`;
 document.body.append(dialog);
 const form=dialog.querySelector("form");
 function fill(values){Preview.fields.forEach((k,i)=>form.elements[k].value=values[i])}
 Preview.open=()=>{fill(Preview.fields.map(k=>Preview[k]));dialog.showModal()};
 dialog.querySelectorAll(".choices button").forEach(b=>b.onclick=()=>fill(Preview.presets[b.value]));
 form.querySelector("[value=cancel]").onclick=()=>dialog.close();
 form.onsubmit=e=>{
  e.preventDefault();
  for(const k of Preview.fields)Preview[k]=form.elements[k].value;
  dialog.close();render();
  document.querySelector(".looks,.op-switch button:last-child,.baseline-look")?.focus({preventScroll:true});
 };
 document.addEventListener("keydown",e=>{
  if(dialog.open){e.stopImmediatePropagation();return}
  if(e.altKey&&e.code==="KeyG"){e.preventDefault();e.stopImmediatePropagation();Preview.open()}
 },true);
 const draw=render0;
 window.render0=()=>{
  Opening.select(Preview.opening);
  Object.assign(window,Opening.active()?enhanced:base);
  window.__EL_FORCE_VARIANT__=Preview.elections==="original"?"base":Preview.elections;
  const shell=G&&!MN.on&&Preview.shell!=="original"?Preview.shell:"";
  for(const el of [document.documentElement,document.body]){
   el.classList.toggle("proto",!!shell);
   for(const k of ["A","B"])el.classList.toggle("proto-"+k.toLowerCase(),shell===k);
  }
  draw();
  const title=document.querySelector(".mn-title .menu-section-title");
  if(title)title.insertAdjacentHTML("beforeend",'<button class="baseline-look" onclick="Preview.open()">Designs</button>');
 };
})();
