"use strict";
stApply();
// Mark the first paint busy so startup does not paint the menu twice before saved careers load.
if(typeof SB!=="undefined"&&SB.enabled&&!SB.ready)SB.busy="Reading saved careers";
render();
saveBrowserInit();
document.addEventListener("keydown",onKey);
window.addEventListener("resize",stApply);
// floating tooltip for every element with data-t: lives on <html> (outside the zoomed body), clamped to the viewport, flips below when there is no room above
(function(){if(typeof document=="undefined"||!document.documentElement)return;const t=document.createElement("div");t.id="tip";t.setAttribute("role","tooltip");t.setAttribute("aria-hidden","true");document.documentElement.appendChild(t);let cur=null;
 const place=el=>{const r=el.getBoundingClientRect(),vw=window.innerWidth,vh=window.innerHeight;t.style.left="0px";t.style.top="0px";const w=t.offsetWidth,h=t.offsetHeight;let x=r.left+r.width/2-w/2;x=Math.max(8,Math.min(x,vw-w-8));let y=r.top-h-10;if(y<8)y=r.bottom+10;if(y+h>vh-8)y=Math.max(8,vh-h-8);t.style.left=Math.round(x)+"px";t.style.top=Math.round(y)+"px"};
 const show=el=>{const s=el.getAttribute("data-t");if(!s)return;cur=el;t.textContent=s;t.setAttribute("aria-label",s);t.setAttribute("aria-hidden","false");t.classList.add("on");place(el)},hide=()=>{cur=null;t.classList.remove("on");t.setAttribute("aria-hidden","true");t.removeAttribute("aria-label");t.textContent=""};
 document.addEventListener("mouseover",e=>{const el=e.target.closest&&e.target.closest("[data-t]");if(el&&el!==cur)show(el);else if(!el&&cur)hide()});
 document.addEventListener("focusin",e=>{const el=e.target.closest&&e.target.closest("[data-t]");if(el)show(el)});document.addEventListener("focusout",e=>{if(cur&&cur.contains(e.target)&&!cur.contains(e.relatedTarget)&&!cur.matches(":hover"))hide()});
 const afterScroll=()=>{if(!cur)return;if(cur.isConnected&&(cur.matches(":hover")||cur.contains(document.activeElement)))place(cur);else hide()};
 document.addEventListener("keydown",e=>{if(e.key=="Escape")hide()});window.addEventListener("scroll",afterScroll,true);window.addEventListener("resize",afterScroll);document.addEventListener("click",()=>{if(cur&&!document.body.contains(cur))hide()});
 window.tipHide=hide})();

// The fixed quarter bar must leave enough room for content and keyboard focus,
// including when fonts, text settings, or the calendar make it wrap.
if (typeof ResizeObserver === "function") {
 const bar=$("bar"), style=document.documentElement.style;
 const commandSpace=new ResizeObserver(()=>{
  style.setProperty("--interface-command-height",bar.offsetHeight+"px");
  style.setProperty("--interface-command-viewport-height",Math.ceil(bar.getBoundingClientRect().height)+"px");
 });
 commandSpace.observe(bar,{box:"border-box"});
}
