"use strict";
const dt=()=>"Q"+(G.n.q%4+1)+" "+(2027+Math.floor(G.n.q/4)),act=m=>!m.P||G.off==0,news=(h,b,rk,m,f)=>{const x=rk?{q:dt(),h,b,rk}:{q:dt(),h,b};if(typeof newsWho=="function"&&G.n){const p=newsWho(m,x);if(p!=null)x.pid=p}if(typeof pdFacts=="function"&&G.n&&G.S&&G.me)pdFacts(x,f);if(typeof wdCount=="function"&&G.n&&G.me)wdCount(x);G.news.unshift(x);if(G.news.length>70)G.news.pop();if(typeof castPrint=="function")castPrint()};
// How much of a provision is left after amendments: a bill cut to half its size, or made a two-year pilot, asks less of the people it
// divides. Provisions never amended read 1, so an unamended bill has exactly the position it always had. Only the executive's
// signature decision reads this size-aware position (bz); members' votes still use bi (measured: moving votes too cut the law count).
const szf=p=>(p.sz==null?1:p.sz)*(p.pil?.85:1),
bz=P=>cl(P.reduce((a,p)=>a-PROV[p.t].lean(p)*szf(p),0)*1.3,-1,1),
bi=P=>cl(P.reduce((a,p)=>a-PROV[p.t].lean(p),0)*1.3,-1,1),stat=(s,P)=>P.reduce((a,p)=>a+PROV[p.t].stat(s,p),0);
const Dleg=(p,s)=>p.t=="tax"?`${p.d>0?"raise":"cut"} ${s.$fed&&p.k=="sal"?"federal excise taxes":(s.$fed?"federal ":"")+TX[p.k]+" tax"} by ${nn(Math.abs(p.d),"point")}${p.lvl!=null?` (to ${f1(p.lvl)}%)`:""}`:p.t=="mw"?`${p.d>0?"raise":"cut"} minimum wage by $${f2(Math.abs(p.d))} (to $${f2(p.lvl??p.at??Math.max(0,s.mw+p.d))})`:p.t=="sp"?`${p.d>0?"add":"cut"} about ${usdM(Math.abs(p.d)*s.pop)} a year for ${CATS[p.k]}${p.means?" (means-tested)":""}`:`${p.d>0?"tighten":"loosen"} ${p.bld?"building and business rules":"business regulation"} by ${f1(Math.abs(p.d))} ${Math.abs(p.d)==1?"point":"points"}`;
const why=(P,s)=>"Biggest factors: "+[...P].sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3).map(x=>`${x[0]} ${sg(x[1]*s)}`).join(", ")+" (points, from your side).";
// A bill with no "Title:" line is named after what it does: "Raise the sales tax by 0.5 points" becomes "Sales Tax Increase Act". Anything else keeps its
// first clause, capitalized and cut at a word boundary (never mid-word, never a leading space). A second bill with the same name gets a numeral.
function numbered(t){if(typeof G!="undefined"&&G&&G.bills){const used=new Set(G.bills.filter(b=>b.sp&&b.sp.id==0).map(b=>String(b.t)));if(used.has(t)){const suffix=["","","II","III","IV","V","VI","VII","VIII","IX","X"];let n=2;while(used.has(t+" "+(suffix[n]||n)))n++;t+=" "+(suffix[n]||n)}}return t}
function autoTitle(txt){let t=String(txt||"").split(/[;\n]|\.(?!\d)/)[0].replace(/\s+/g," ").trim().replace(/^(\w+)\s+the (?:number|amount|level|levels) of /i,"$1 ");if(!t)return"";
 const m=t.match(/^(raise|increase|expand|cut|lower|reduce|eliminate|abolish)\s+(?:the\s+)?([a-z][a-z -]{2,30}?)(?:\s+(?:by|to|on|for|from|of|over|under|with|in)\b.*)?$/i);
 if(m){const up=/^(raise|increase|expand)$/i.test(m[1]),noun=m[2].trim().split(" ").map(w=>w[0].toUpperCase()+w.slice(1)).join(" ");t=`${noun} ${up?"Increase":"Reduction"} Act`;
  return numbered(t)}
 // The common first bills, named the way legislatures name them: a noun, not an order.
 const nm=[[/^(?:give|create) (?:a |an )?(?:\$[\d,.]+ )?tax credit (?:of \$[\d,.]+ )?(?:to|for) (?:every|each|all) (?:veterans?)$/i,"Veterans Tax Credit Act"],[/^create (?:a |an )?(?:\$[\d,.]+ )?child tax credit$/i,"Child Tax Credit Act"],[/^pay \$[\d,.]+ (?:a|per) year to (?:every|each|all) veterans?$/i,"Veterans Payment Act"],[/^build [\d,.]+ (?:affordable )?homes?\b.{0,48}$/i,"Home Building Act"],[/^grant \$[\d,.]+ (?:million|billion) to schools\b.{0,24}$/i,"School Grants Act"],[/^cap rent increases at [\d.]+(?:%| percent)$/i,"Rent Cap Act"],[/^hire [\d,.]+ (?:more )?police officers$/i,"Police Hiring Act"],[/^require [\d.]+(?:%| percent) renewable energy by \d{4}$/i,"Renewable Energy Act"]].find(x=>x[0].test(t));if(nm)return numbered(nm[1]);
 const tc=w=>w.trim().split(" ").map(x=>x[0].toUpperCase()+x.slice(1)).join(" "),c=t.match(/^(?:create|establish|enact|adopt|impose|set up|set)\s+(?:a|an|the)?\s*([a-z][a-z -]{2,28}?)(?:\s+(?:of|at|by|to|on|for|from|over|under|with|in)\b.*)?$/i),sp=t.match(/^(?:spend|invest|allocate|appropriate)\b.*?\b(?:on|for|in)\s+(?:the\s+)?([a-z][a-z -]{2,28})$/i);
 if(c||sp)return(c?tc(c[1])+" Act":tc(sp[1])+" Funding Act");
 if(t.length>56){t=t.slice(0,56);const i=t.lastIndexOf(" ");if(i>24)t=t.slice(0,i);t=t.replace(/[\s,:–-]+$/,"")}return t[0].toUpperCase()+t.slice(1)}
/** "1 quarter", "3 quarters" (STYLE: no "(s)" after a count; util.js cnt() does the same for other nouns) */
const qCount=n=>`${n} ${n==1?"quarter":"quarters"}`;
