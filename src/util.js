"use strict";
const esc=s=>String(s).replace(/&(?!(?:amp|lt|gt|quot|#39);)|[<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]),$=i=>document.getElementById(i),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),f1=x=>x.toFixed(1),f2=x=>x.toFixed(2),sg=x=>(x>=0?"+":"−")+Math.abs(x).toFixed(1);
const cnt=(n,w,m)=>`${n} ${n==1?w:m||w+"s"}`;
let R=1,G=null,tab="Office",kp="u",sel=null,msg="",MET="u",DR=null,TTL="",DFID=0,DRC=0,ICH="",CHV="SH",STX="",TXT="Raise the minimum wage by $2. Spend $400 million on education. Raise the income tax by 0.5 points. In 2 years.";
function rnd(){let t=R=(R+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
const gs=()=>{let a=0;for(let i=0;i<6;i++)a+=rnd();return(a-3)*1.4142},pick=a=>a[Math.floor(rnd()*a.length)];

// a record never keeps a key whose value is undefined: it is not saved, so after a save and load the key would come back at the end of the object and the game would iterate it in a different order
const noUndef=o=>{for(const k in o)if(o[k]===undefined)delete o[k];return o};
