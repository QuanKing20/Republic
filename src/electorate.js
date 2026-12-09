"use strict";
// Electorates: how many people a recognition figure is measured among, and how recognition carries into a larger race.
// Research: docs/research/recognition-electorates.md. Pure queries except nidNote (records a cause in G.me.nl) and nidFor (reads only).
const ELC_VAP=.779; // share of residents aged 18 and over, 2020 Census (258.3 million of 331.4 million)
// the electorate of a race: key k ("seat","ss","ush","uss","gov","pres"), the chamber for a "seat" race, the state
// returns {lv: SH|SS|USH|state|nation, n: voting-age residents, seats, nm: where}
function elcOf(k,ch,st){st=st||G.home;const s=G.S[st],sz=SIZES[st]||[1,1],pop=s?s.pop*1e6*ELC_VAP:0,c=k=="seat"?(ch||"SH"):k=="ss"?"SS":k=="ush"?"USH":k;
 if(k=="pres")return{lv:"nation",n:Object.values(G.S).reduce((a,x)=>a+x.pop*1e6*ELC_VAP,0),seats:1,nm:"the United States"};
 if(c=="USS"||c=="uss"||c=="gov")return{lv:"state",n:pop,seats:1,nm:sn(st)};
 const N=c=="SH"?sz[0]:c=="SS"?Math.max(1,sz[1]||sz[0]):Math.max(1,(G.ap&&G.ap[st])||1);
 return{lv:c,n:pop/N,seats:N,nm:c=="SH"?(G.me.dst&&G.me.dst.nm?G.me.dst.nm+" district":"your state house district"):`${/^[aeiou]/i.test(sn(st))?"an":"a"} ${sn(st)} ${c=="SS"?"State Senate":"U.S. House"} district`}}
// the electorate in which the player's recognition was earned: the larger of the seat held now and the highest tier ever held (0 house, 1 senate/U.S. House, 2 statewide, 3 president)
function elcHome(){const o=G.off,me=G.me,hi=Math.max(me.hi||0,{0:0,3:1,4:1,5:2,1:2,2:3}[o]||0),k=hi>=3?"pres":hi==2?"gov":hi==1?(o==4?"ush":"ss"):"seat";return elcOf(k,"SH")}
// recognition a player brings into a race (percent of its voting-age residents)
function nidFor(C){const me=G.me,T=elcOf(C.k,C.ch,C.st),H=elcHome(),own=me.nid!=null?me.nid:fame();
 if(!(T.n>H.n*1.0001))return cl(own,4,97);
 const known=own*H.n/T.n,prom=10+(me.hi||0)*16+(G.yrs||0)*1.5+5;return cl(Math.min(own,Math.max(known,prom)),4,97)}
// a recorded cause for a change in recognition; ignores changes under 0.4 points
function nidNote(d,why,rep){if(!G.me)return;const L=G.me.nl=G.me.nl||[],e=L.find(x=>x.q==G.n.q&&x.w==why);if(rep&&e&&!(Math.abs(d)>=.4))L.splice(L.indexOf(e),1); // a race re-opened at no loss clears the earlier note
 if(!(Math.abs(d)>=.4))return;
 if(e)e.d=+(rep?d:e.d+d).toFixed(1);else L.push({q:G.n.q,d:+d.toFixed(1),w:why});while(L.length>60)L.shift()}
// the largest recorded causes of the last `n` quarters, for the poll screen: [[cause, points],...]
function nidWhy(n){const L=(G.me&&G.me.nl)||[],t={};for(const e of L)if(e.q>G.n.q-(n||4))t[e.w]=(t[e.w]||0)+e.d;return Object.entries(t).map(x=>[x[0],+x[1].toFixed(1)]).filter(x=>Math.abs(x[1])>=.4).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,4)}
// plain text for the denominator: "about 93,000 voting-age residents of Parkview district"
const elcText=E=>`about ${E.n>=1e6?(E.n/1e6).toFixed(1)+" million":(Math.round(E.n/(E.n>=1e4?1e3:100))*(E.n>=1e4?1e3:100)).toLocaleString("en-US")} voting-age residents of ${E.nm}`;
// the electorate the recognition figure on the poll screen is measured among
function pwNidEl(){const C=G.camp;return C&&!C.dead&&C.k&&inRace(C)?elcOf(C.k,C.ch,C.st):elcHome()}
// home recognition after a race: a defeat in a larger electorate never lowers it (everyone who knows you statewide includes your district)
function nidAfter(C,won,home,race){const big=elcOf(C.k,C.ch,C.st).n>elcHome().n*1.0001;return !won&&big?Math.max(home||0,race):race}
