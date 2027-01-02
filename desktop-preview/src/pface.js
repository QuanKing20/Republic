// Painted portrait library (docs/research/portrait-ai.md). The portraits are pre-rendered painted images that ship in assets/portraits/; no image is made at
// play time and nothing needs the network. Existing asset suffixes remain stable.
// Three- and five-stage base catalogs retain their allocation metadata. The
// extra paintings use unused suffixes so established identities never change.
let PFL=typeof PLIB!="undefined"?PLIB:[];
const PFHC=[0,1,1,1,2,2,3,3,4,4];            // game hair colour (0-9) -> library group: 0 black, 1 brown, 2 red, 3 blond, 4 grey or white
const pfOn=()=>PFL.length>0;
// The people added in 2027 are for careers begun with them (G.cast.more) and for the setup screen. In every other career the catalog is exactly what it was, so no face it shows changes.
const PF_MORE=NEW_PORTRAITS.people||[];
function pfMore(on){if(!PF_MORE.length)return;const ids=new Set(PF_MORE.map(e=>e.i)),n=PFL.filter(e=>ids.has(e.i)).length;if(n===(on?ids.size:0))return;PFL=PFL.filter(e=>!ids.has(e.i));if(on)PFL=PFL.concat(PF_MORE);pfIdx()}
const pfBandOf=age=>age<25?0:age<35?1:age<45?2:age<55?3:age<65?4:age<75?5:6;
// File suffixes reflect production batches. Keep the reviewed age order
// keyed by stable portrait ID, independent of catalog position or save age.
const pfChronology=new Map();
for(const [order,names] of [
  ["fagbcde", "cast047 cast049 cast095 cast175 cast195 cast263 cast267 new09 new23 cast237 cast300 cast304 cast309 cast310 cast203 cast108 cast188"],
  ["fabgcde", "new22 cast028 cast031 cast032 cast041 cast054 cast055 cast063 cast065 cast068 cast071 cast075 cast076 cast080 cast089 cast090 cast093 cast101 cast106 cast112 cast114 cast115 cast116 cast118 cast120 cast127 cast131 cast136 cast156 cast158 cast168 cast193 cast198 cast200 cast206 cast214 cast215 cast216 cast220 cast234 cast238 cast251 cast253 cast259 cast261 cast262 cast269 cast275 cast278 cast280 cast282 cast285 cast295 cast297 cast299 cast301 cast302 cast303 cast305 cast306 cast121 cast161 cast281 cast133 cast223 cast107 cast145 cast155 cast185 cast207 cast189 cast197 cast249 cast111 cast171 cast211 cast291 cast109 cast100 cast102 cast172 cast104 cast126 cast146 cast228 cast098 cast258"],
  ["fabcgde", "cast025 cast046 cast057 cast066 cast099 cast103 cast105 cast110 cast124 cast130 cast135 cast138 cast151 cast169 cast173 cast176 cast179 cast184 cast194 cast196 cast208 cast230 cast241 cast242 cast243 cast255 cast256 cast257 cast265 cast272 cast277 cast286 cast292 cast307 cast308 cast311 cast312 cast235 cast225 cast137 cast097 cast140 cast134"],
  ["deabfcg", "studio0001 studio0002 studio2001 studio2002 studio2003 studio2004 studio2006 studio2007 studio2008 studio2009 studio2011 studio2012 studio2013 studio2015 studio2016 c102_01 c102_02 c102_03 c102_04 c102_05 c102_08 c102_10 c102_12 c102_13 c102_14 c102_15 c102_16 c102_17 c102_18 c102_19 c102_21 c102_22 c102_23 c102_24 c102_26 c102_27 c102_28 c102_31 c102_32 c102_33 c102_34 c102_35 c102_36"],
  ["deafbcg", "studio2005 studio2010 studio2014 c102_06 c102_07 c102_09 c102_11 c102_20 c102_25 c102_29 c102_30"],
  ["abcdfeg", "studio2017 studio2018 studio2020 studio2021 studio2022 studio2032"],
  ["abcdefg", "civic4201 civic4202 studio0015 studio0018 studio0019 studio0020 studio0022 studio0023 studio0024 studio2061 studio2062 studio2063 studio2064 civic4203 pilot3001 pilot3002 pilot3003 pilot3004 pilot3005 pilot3006 pilot3007 pilot3008 pilot3009 pilot3010 pilot3011 pilot3012 pilot3013 pilot3014 pilot3015 pilot3016 pilot3017 pilot3018 pilot3019 pilot3020 studio2019 studio2023 studio2024 studio2025 studio2027 studio2031 studio2033 studio2034 studio2035 studio2036 studio2037 studio2038 studio2039 studio2040 studio0017 studio0028 studio2041 studio2042 studio2043 studio2044 studio2142 studio4101"],
])for(const id of names.split(" "))pfChronology.set(id,order);
pfChronology.set("civic4301","abcdefg");
pfChronology.set("unique05","fgabcde");
pfChronology.set("studio2026","abcedfg");
pfChronology.set("studio2028","abcedfg");
pfChronology.set("studio2029","abcedfg");
pfChronology.set("studio2030","abcedfg");
// Five people whose paintings looked younger again at a later age (all 269 looked at side by side at 55, 65 and 75, 2026-12-28). Careers begun from now on use the corrected order;
// a career that already showed them in the old order keeps it (G.cast.ag is set only in a brand-new career), so nobody in a save changes age. No painting is altered.
const pfAgeFix=new Map([["cast071","fabgced"],["cast299","fabgced"],["studio2018","abcdefg"],["studio2032","abcdefg"],["studio2019","abdcfeg"]]);
const pfAgeNew=()=>typeof MN!="undefined"&&MN.on&&MN.v==="new"?typeof castFresh==="function"&&p75On():typeof G!="undefined"&&!!G&&!!G.cast&&G.cast.ag===1;
const pfStages=e=>pfAgeFix.has(e.i)&&pfAgeNew()&&pfAgeFix.get(e.i)||pfChronology.get(e.i)||(e.n===7?"abcdefg":e.n===5?"fabgcde":"deafbcg");
// People a new career does not use: six taken out by the owner (2026-12-28) and seven who, when older, look like a real well-known person. Their pictures stay in the game,
// and every career that already shows one of them keeps them (docs/research/portrait-posters.md).
const PF_OUT=new Set("studio0015 studio0017 studio0018 studio0019 studio0024 studio0028 cast101 cast131 cast207 cast251 cast309 cast168 studio2009".split(" "));
const pfHash=(a,b)=>{let h=2166136261;const s=a+"|"+b;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0)/4294967296};
const pfIdx=()=>{if(pfIdx.src!==PFL){pfIdx.src=PFL;pfIdx.m=new Map(PFL.map(e=>[e.i,e]));for(const e of PFL)pfKnown.seen.set(e.i,e);if(typeof pfPick==="function"&&pfPick.memo)pfPick.memo.clear()}return pfIdx.m};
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
// The new drawings were made in the corrected age order, so they use it in every career, older ones too.
function pfBand(age,e){return e.bench?"defg"[Math.max(0,pfBandOf(age)-3)]:(naHas(e.i)&&pfAgeFix.get(e.i)||pfStages(e))[pfBandOf(age)]}
// The player's own painting by id, even while the newer sets are out of the library (they are added only while a career that uses them is open). Without this the title
// screen and the first page of a new career showed a stranger to anyone who had picked one of those paintings. Display only: who owns which face is never read from here.
const pfKnown=id=>{const x=pfIdx().get(id);if(x)return x;const late=typeof CH102_ART!="undefined"&&CH102_ART.find(e=>e.i===id);return late||pfKnown.seen.get(id)||null};
pfKnown.seen=new Map();
function pfFile(m){const own=m&&m.P&&lookOf(m).pid,e=(own&&pfKnown(own))||pfPick(m);return e?e.i+pfBand(ageFor(m),e):null}
// Retry the nearest other age stage of the same painted identity only.
function pfRecover(img){
 if(!img||!img.parentNode)return;
 // A new drawing that does not load: the same person's painting at the same age.
 if((img.getAttribute("src")||"").startsWith(NA_ROOT)){const f=img.getAttribute("src").slice(NA_ROOT.length,-5),i=pfInset(f,+img.getAttribute("width"));if(img.style&&i)img.style.setProperty("object-view-box",i);img.src=ppOldSrc(f);return}
 const file=img.getAttribute("src")||"",match=/^assets\/(?:judges\/)?portraits\/([A-Za-z][A-Za-z0-9_-]+)([a-g])(\.webp)$/.exec(file);
 const e=match&&(pfIdx().get(match[1])||(typeof courtPortraits!=="undefined"&&courtPortraits.get(match[1]))),tried=new Set((img.dataset.pfTried||"").split(","));
 if(e){
  tried.add(match[2]);img.dataset.pfTried=[...tried].join(",");
  const stages=e.bench?"defg":pfStages(e),target=stages.indexOf(img.dataset.pfOrigin ||= match[2]);
  const order=[...stages].sort((a,b)=>Math.abs(stages.indexOf(a)-target)-Math.abs(stages.indexOf(b)-target));
  const next=order.find(b=>!tried.has(b));
  if(next){
   if(img.style)img.style.setProperty("object-view-box",pfInset(e.i+next,+img.getAttribute("width")));
   img.src=file.slice(0,file.lastIndexOf("/")+1)+e.i+next+match[3];return}
 }
 img.removeAttribute("onerror");
 img.outerHTML=portraitUnavailable({sz:img.getAttribute("width"),nm:img.alt,cls:"pf-fallback"})
}
// Source-specific framing keeps faces at a consistent scale without changing source art.
const pfInsets={cast075e:17,cast103e:14,cast112b:12,cast112e:10,cast115c:9,cast255g:10,cast185e:19};
function pfInset(file,size){
 const crop={bench0041d:15,bench0041e:19,bench0041f:0,bench0041g:38}[file];
 const inset=crop??Math.max(size<=56?16:0,pfInsets[file]||0,file.startsWith("cast158")?6:file.startsWith("cast253")?10:0);
 if(!inset)return "";
 const top=inset>=16?2:0;
 return 'inset('+top+'% '+inset/2+'% '+(inset-top)+'% '+inset/2+'%)';
}
function pfFrame(file,size){
 if(naHas(file.slice(0,-1))&&!NA.retired.includes(file.slice(0,-1)))return ""; // the new drawings are framed alike already
 const inset=pfInset(file,size);
 return inset?'style="object-view-box:'+inset+'" ':"";
}
function pfImg(m,sz,cls){if(!pfOn()||!m)return null;const f=pfFile(m);if(!f)return null;const mir=!(m.P||(typeof G!="undefined"&&G&&G.pf&&G.pf[m.id]))&&pfHash(m.id||0,"mirror")>.5;
 return`<img ${pfFrame(f,sz)}class="pt pf ${esc(cls||"")}${mir?" pfm":""}" src="${ppSrc(f)}" width="${sz}" height="${Math.round(sz*1.2)}" alt="${esc(m.nm?"Portrait of "+m.nm:"Portrait")}" loading="${/(^|\s)priority(\s|$)/.test(cls||"")?"eager":"lazy"}" decoding="async" draggable="false" onerror="pfRecover(this)">`}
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
function pfThumb(e,age,sz){const f=e.i+pfBand(age,e);return`<img ${pfFrame(f,sz)}class="pt pf" src="${ppSrc(f)}" width="${sz}" height="${Math.round(sz*1.25)}" alt="Portrait option" loading="lazy" decoding="async" draggable="false" onerror="pfRecover(this)">`}
