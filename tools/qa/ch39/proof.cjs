"use strict";
// Standalone VM predicate. Use only the pinned game's own successful event forms.
// Calendar strings are converted back to quarter indices without reading wall time.
module.exports=function proved(g,d){
 if(!Number.isInteger(d.q)||!Number.isInteger(d.due)||d.due!==d.q+6)return false;
 const until=Math.min(g.n.q,d.due,d.end??d.due);
 function event(e){
  const date=/^Q([1-4]) (\d{4})$/.exec(e.q);
  if(!date)return false;
  const q=(Number(date[2])-2027)*4+Number(date[1])-1;
  if(q<=d.q||q>until)return false;
  if(e.ev==="law")return /^Signed into law by the (Governor|President)/.test(e.t);
  if(e.ev==="passage")return /^Passed the .+: Yeas \d+, Nays \d+/.test(e.t);
  if(e.ev!=="markup")return false;
  const votes=/Markup: .+ Committee voted (\d+)–(\d+) to report the bill to the floor/.exec(e.t);
  return !!votes&&Number(votes[1])>Number(votes[2]);
 }
 function matches(p){
  return (p.k||p.area)===d.iss||
   (d.iss==="hou"&&["housing","rentcap","reg"].includes(p.t))||
   (d.iss==="wel"&&["mw","credit","program","exempt"].includes(p.t));
 }
 return [...g.bills,...g.done].some(b=>b.sp?.id===0&&!b.req&&(b.qn||0)>=d.q-1&&
  (b.p||[]).some(matches)&&(b.hist||[]).some(event));
};
