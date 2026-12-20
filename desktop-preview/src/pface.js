// Painted portrait library (docs/research/portrait-ai.md). The portraits are pre-rendered painted images that ship in assets/portraits/; no image is made at
// play time and nothing needs the network. Each library identity has up to three images of the same face (about 34, 52 and 69 years old), so a person
// keeps a recognizable face while ageing.
//
// Everything here is a pure function of stored fields: a person's portrait follows from their look (`lookOf`), their id and, for prominent people, the
// assignment recorded at the start of each quarter in `G.pf`. Rendering never creates people, consumes `rnd()` or changes `G`.
// PLIB (assets/portraits/index.js) lists the identities: {i:id, g:0|1|2, sk:[skin tones it suits], hc:hair group, fh:facial hair, gl:glasses, b:[age stages present], n:stage count}.
// An identity is permanent: once chosen (the player) or recorded (prominent people) it never changes, and it keeps one face through every age stage. `n` is 3 for the
// first library (about 34, 52, 69) and 5 for the curated library (about 28, 42, 57, 72, 85); files are <id> plus a letter a-e for the stage. Both formats work side by side.
let PFL=typeof PLIB!="undefined"?PLIB:[];
const PFHC=[0,1,1,1,2,2,3,3,4,4];            // game hair colour (0-9) -> library group: 0 black, 1 brown, 2 red, 3 blond, 4 grey or white
const pfOn=()=>PFL.length>0;
const pfBandOf=(age,n)=>n==5?(age<35?0:age<50?1:age<65?2:age<79?3:4):(age<44?0:age<62?1:2);
const pfHash=(a,b)=>{let h=2166136261;const s=a+"|"+b;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0)/4294967296};
const pfIdx=()=>{if(pfIdx.src!==PFL){pfIdx.src=PFL;pfIdx.m=new Map(PFL.map(e=>[e.i,e]));if(typeof pfPick==="function"&&pfPick.memo)pfPick.memo.clear()}return pfIdx.m};
// how far an identity is from what a look asks for; 0 is a perfect match. Presentation and skin tone matter most, then hair colour, beard and glasses.
function pfCost(a,e){let c=0;const g=a.g==null?0:a.g;if(e.g!==g)c+=100;
 const sk=a.sk==null?3:a.sk;if(!e.sk.includes(sk))c+=6*Math.min(...e.sk.map(x=>Math.abs(x-sk)));
 const hc=PFHC[a.hairC==null?1:a.hairC%10];if(e.hc!==hc)c+=(hc===4||e.hc===4)?5:Math.abs(e.hc-hc)>1?4:2;
 if(e.g===2)c+=((a.facial||0)>0)===!!e.fh?0:5;
 c+=((a.glasses||0)>0)===!!e.gl?0:3;return c}
// The identities that suit a look, best first. `taken` (a Set of identity ids) is skipped while anything else remains.
// Do not sacrifice a compatible look merely to allocate a unique portrait.
const pfCompatible=(a,e)=>{const g=a.g==null?0:a.g,sk=a.sk==null?3:a.sk;return e.g===g&&Array.isArray(e.sk)&&e.sk.some(x=>Math.abs(x-sk)<=1)};
function pfRank(a,id,taken){const L=PFL.filter(e=>pfCompatible(a,e)).map(e=>({e,c:pfCost(a,e)+pfHash(id,e.i)*.9}));L.sort((x,y)=>x.c-y.c);
 if(taken&&L.length){const best=pfCost(a,L[0].e),free=L.filter(x=>!taken.has(x.e.i)&&pfCost(a,x.e)<=best+6);if(free.length)return free.map(x=>x.e)}return L.map(x=>x.e)}
// A few near-equal matches per person: the winner is chosen by the person's id, so two people with the same look rarely share a face.
function pfBest(a,id,taken){const R=pfRank(a,id,taken);if(!R.length)return null;const top=pfCost(a,R[0]);let n=1;while(n<R.length&&n<6&&pfCost(a,R[n])<=top+2.5)n++;return R[Math.floor(pfHash(id,"pick")*n)]}
// Always choose a painting from a nonempty catalog. Prefer compatible faces,
// then minimize repeats in the relevant chamber/field and across the career.
function pfCoverage(a,id,library=PFL,counts=new Map(),near=new Set()){
 const compatible=library.filter(e=>pfCompatible(a,e));
 const same=library.filter(e=>e.g===a.g);
 const choices=compatible.length?compatible:same.length?same:library;
 const ranked=choices.map(e=>({e,local:near.has(e.i)?1:0,n:counts.get(e.i)||0,c:pfCost(a,e)+pfHash(id,e.i)}));
 ranked.sort((x,y)=>x.local-y.local||x.n-y.n||x.c-y.c||x.e.i.localeCompare(y.e.i));
 return ranked[0]?.e||null
}
function pfPick(m){if(!PFL.length)return null;const a=lookOf(m),ix=pfIdx();
 if(m.P&&a.pid&&ix.has(a.pid))return ix.get(a.pid);
 const as=typeof G!="undefined"&&G&&G.pf&&G.pf[m.id];if(as&&ix.has(as))return ix.get(as);
 const k=(m.id||0)+"|"+a.g+a.sk+a.hairC+a.facial+a.glasses;let e=pfPick.memo.get(k);if(e===undefined){e=pfBest(a,m.id||0,null)||pfCoverage(a,m.id||m.nm);if(pfPick.memo.size>3000)pfPick.memo.clear();pfPick.memo.set(k,e)}return e}
pfPick.memo=new Map();
function pfBand(age,e){const w=pfBandOf(age,e.n||3);let best=e.b[0],d=9;for(const b of e.b){const x=Math.abs(b-w);if(x<d){d=x;best=b}}return best}
function pfFile(m){const e=pfPick(m);if(!e)return null;return e.i+"abcde"[pfBand(ageFor(m),e)]}
// Retry the nearest other age stage of the same painted identity only.
function pfRecover(img){
 if(!img||!img.parentNode)return;
 const file=img.getAttribute("src")||"",match=/^assets\/portraits\/([A-Za-z][A-Za-z0-9_-]+)([a-e])\.webp$/.exec(file);
 const e=match&&pfIdx().get(match[1]),tried=new Set((img.dataset.pfTried||"").split(","));
 if(e){
  tried.add(match[2]);img.dataset.pfTried=[...tried].join(",");
  const order=e.b.map(b=>"abcde"[b]).sort((a,b)=>Math.abs(a.charCodeAt(0)-match[2].charCodeAt(0))-Math.abs(b.charCodeAt(0)-match[2].charCodeAt(0)));
  const next=order.find(b=>!tried.has(b));
  if(next){img.src="assets/portraits/"+e.i+next+".webp";return}
 }
 img.removeAttribute("onerror");
 img.outerHTML=portraitUnavailable({sz:img.getAttribute("width"),nm:img.alt,cls:"pf-fallback"})
}
function pfImg(m,sz,cls){if(!pfOn()||!m)return null;const f=pfFile(m);if(!f)return null;const mir=!(m.P||(typeof G!="undefined"&&G&&G.pf&&G.pf[m.id]))&&pfHash(m.id||0,"mirror")>.5;
 return`<img class="pt pf ${esc(cls||"")}${mir?" pfm":""}" src="assets/portraits/${f}.webp" width="${sz}" height="${Math.round(sz*1.2)}" alt="${esc(m.nm?"Portrait of "+m.nm:"Portrait")}" loading="${/(^|\s)priority(\s|$)/.test(cls||"")?"eager":"lazy"}" decoding="async" draggable="false" onerror="pfRecover(this)">`}
// People who are seen by everyone (leaders, governors, the President, justices, department heads) get distinct faces. Assignments are recorded once in G.pf, so a
// face never changes later. Called at the start of each quarter; uses no random numbers.
function pfProminent(){const ids=[];const add=x=>{if(x!=null&&typeof x!="object")ids.push(x);else if(x&&x.id!=null)ids.push(x.id)};
 try{Object.values(G.ld||{}).forEach(l=>{if(l){add(l.lead);add(l.min)}});add(G.gov&&G.gov.id);const pr=typeof chief=="function"?chief("F"):null;add(pr);
  ((G.ct&&G.ct.sc&&G.ct.sc.F)||[]).forEach(add);((G.ct&&G.ct.sc&&G.ct.sc.S)||[]).forEach(add);
  ((G.ex&&G.ex.ag)||[]).forEach(a=>{try{add(headOf(a))}catch(e){}})}catch(e){}
 return[...new Set(ids)].filter(i=>i!=null).sort((a,b)=>a-b)}
function pfAssign(){if(!PFL.length||typeof G=="undefined"||!G||!G.me)return;G.pf=G.pf||{};const taken=new Set(Object.values(G.pf));const pa=G.me.app&&G.me.app.pid;if(pa)taken.add(pa);
 for(const id of pfProminent()){if(G.pf[id]!=null&&pfIdx().has(G.pf[id]))continue;const m=who(id);if(!m||m.P)continue;const e=pfBest(lookOf(m),id,taken);if(e){G.pf[id]=e.i;taken.add(e.i)}}}
// The identities that suit a look, for the character creator: what you see is what you will have for the whole career.
function pfChoices(a,n){const R=PFL.filter(e=>pfCompatible(a,e)).map(e=>({e,c:pfCost(a,e)}));R.sort((x,y)=>x.c-y.c||(x.e.i<y.e.i?-1:1));return R.slice(0,n||8).map(x=>x.e)}
// One identity's image at an age band, for the creator's grid.
function pfThumb(e,age,sz){const f=e.i+"abcde"[pfBand(age,e)];return`<img class="pt pf" src="assets/portraits/${f}.webp" width="${sz}" height="${Math.round(sz*1.25)}" alt="Portrait option" loading="lazy" decoding="async" draggable="false" onerror="pfRecover(this)">`}
