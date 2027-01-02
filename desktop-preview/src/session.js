"use strict";
// Launch-session guard. Shows which build is open, and says so in plain words when the launcher window has been closed, an older
// version is running. A page opened straight from the folder plays the same game; the title screen says where PLAY-FEDERALIS careers are (save-browser.js). Touches no game state, creates no people and uses no random numbers.
(function(){
 // The test harness loads this file into a stub document: do nothing there.
 if(typeof document==="undefined"||typeof location==="undefined"||!document.head||!document.createElement||typeof document.addEventListener!=="function"||typeof fetch!=="function"&&!/^file:/.test(location.protocol||""))return;
 const FILE=location.protocol==="file:",HTTP=/^https?:$/.test(location.protocol);
 // Shadow DOM keeps the game's own styles (which restyle alerts, bold text and buttons) away from these notices.
 const css=".n{position:fixed;left:0;right:0;top:0;padding:12px 18px;font:600 15px/1.4 'Segoe UI',system-ui,sans-serif;text-align:center;color:#1b1406;background:#f0c869;border-bottom:2px solid #8a6a1f;box-shadow:0 4px 18px #0008}"+
  ".n b{font-weight:800}.n button{margin-left:12px;font:inherit;padding:2px 10px;cursor:pointer;color:#1b1406;background:#fff3cf;border:1px solid #8a6a1f;border-radius:3px}"+
  ".t{position:fixed;right:var(--rp-bx,10px);bottom:var(--rp-by,6px);font:13px/1 'Segoe UI',system-ui,sans-serif;color:#f0dcae;background:#0b1119d9;padding:5px 8px;border-radius:3px;letter-spacing:.04em;pointer-events:none}";
 const host=(id,z)=>{let h=document.getElementById(id);if(!h){h=document.createElement("div");h.id=id;h.style.cssText="position:fixed;left:0;right:0;top:0;height:0;z-index:"+z;h.attachShadow({mode:"open"}).innerHTML="<style>"+css+"</style><div class='x'></div>";document.body.appendChild(h)}return h};
 const note=(id,html)=>{const h=host(id,2147483000),r=h.shadowRoot.querySelector(".x");r.className="n";r.setAttribute("role","alert");r.innerHTML=html;return h};
 const drop=id=>{const n=document.getElementById(id);if(n)n.remove()};
 const tag=text=>{let h=document.getElementById("rp-build");if(!h){h=document.createElement("div");h.id="rp-build";h.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;z-index:5";h.attachShadow({mode:"open"}).innerHTML="<style>"+css+"</style><div class='t'></div>";document.body.appendChild(h)}h.shadowRoot.querySelector(".t").textContent=text;h.title=text};
 const boot=()=>{
  if(FILE){
   tag("Opened from a file");
   return;
  }
  if(!HTTP)return;
  let built=null,fails=0,down=false;
  const ask=()=>fetch("/__federalis/status",{cache:"no-store",headers:{"x-federalis-page":"1"}}).then(r=>{if(!r.ok)throw Error("status "+r.status);return r.json()});
  const label=s=>"Build "+s.build;
  ask().then(s=>{
   if(!s||!s.build)return;built=s.build;tag(label(s));
   setInterval(()=>{ask().then(s2=>{
     fails=0;
     if(down){down=false;drop("rp-down");try{if(typeof render==="function")render()}catch(e){}/* paint again so failed pictures reload */}
     if(s2.build!==built)note("rp-ver","<b>A different version of Federalis is now running</b> (build "+s2.build+"; this tab shows build "+built+"). Press <b>F5</b> to load the running version. Your saved careers are not affected.");
     else drop("rp-ver");
    }).catch(()=>{
     fails++;
     if(fails>=2&&!down){down=true;note("rp-down","<b>The game window was closed.</b> This tab can no longer load pictures or save new files. Your careers are safe in this browser. Double-click <b>PLAY-FEDERALIS.cmd</b> again; this tab reconnects by itself within a few seconds.")}
    })},4000);
   // Exit in the game ends the background game as well (after the career has been saved by the game itself).
   try{const orig=window.mnExit;if(typeof orig==="function"&&!orig.rp){const w=function(){const r=orig.apply(this,arguments),end=ok=>{if(ok===true)setTimeout(()=>fetch("/__federalis/stop",{method:"POST",headers:{"x-federalis-stop":"1"}}).catch(()=>{}),800)};if(r&&typeof r.then==="function")r.then(end);else end(r);return r};w.rp=1;window.mnExit=w}}catch(e){}
  }).catch(()=>{/* no launcher answered (tests, other hosts): stay silent */});
 };
 const safe=()=>{try{boot()}catch(e){/* a notice must never break the game */}};
 if(document.body)safe();else document.addEventListener("DOMContentLoaded",safe);
})();
