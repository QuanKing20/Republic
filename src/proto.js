// Visual-system prototypes (isolated, OFF by default). Activate with index.html?proto=a or ?proto=b
// (the choice is kept for the tab only, in sessionStorage); ?proto=off clears it. Nothing here touches game state.
(function(){
 if(typeof document==="undefined")return;
 var q=/[?&]proto=([a-z]*)/.exec(location.search),k="rpsProto",v=null;
 try{if(q){if(q[1]==="a"||q[1]==="b")sessionStorage.setItem(k,q[1]);else sessionStorage.removeItem(k)}v=sessionStorage.getItem(k)}catch(e){v=q&&(q[1]==="a"||q[1]==="b")?q[1]:null}
 if(v!=="a"&&v!=="b")return;
 var l=document.createElement("link");l.rel="stylesheet";l.href="src/proto.css";document.head.appendChild(l);
 document.documentElement.classList.add("proto","proto-"+v);
 document.addEventListener("DOMContentLoaded",function(){
  document.body.classList.add("proto","proto-"+v);
  var s=document.createElement("div");s.className="proto-switch";s.setAttribute("role","group");s.setAttribute("aria-label","Design prototype");
  s.innerHTML='<span>Prototype</span>'+["a","b","off"].map(function(x){return'<a href="?proto='+x+'" class="'+(x===v?"on":"")+'">'+(x==="off"?"Off":x.toUpperCase())+'</a>'}).join("");
  document.body.appendChild(s);
 });
})();
