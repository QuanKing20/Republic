"use strict";
// CH75 overlay: deterministic portrait identity (docs/research/portrait-identity-ch75.md). Opt-in only: ?pid75=1 (portraits) or ?pid75=full (portraits + compact People).
// Loaded after every other script of a disposable candidate (tools/qa/ch75/build.js); production src/ is never edited. With no switch nothing here runs.
//
// Rules (all test-enforced in tests/ch75-portrait.test.js):
//  1. Faces are ALLOCATED, never drawn into existence. Allocation (`pid75Sync`) runs only at explicit points: new game, end of a quarter, after a save is loaded, and after an art
//     import. Rendering only READS (`pfPick` override); the screen, filter, tab or the order in which people were opened can never change a face.
//  2. The roster is enumerated in a fixed order (tier, then id): prominent people, the player's own chamber, the rest of the home state's chambers and delegation, everyone else in office, then former people.
//  3. An existing recorded face is never changed: `G.pf` entries (prominent people, the player's own pick) are honoured first and the overlay's own map `G.pf75.m` only grows.
//     The overlay writes only `G.pf75`; `G.pf`, saves of the original game and the all-off mode are untouched. No rnd(), no people created.
//  4. A person without a free compatible identity is a recorded gap ("-"): the procedural portrait is drawn and marked `pid-gap`. Gaps are retried on every sync, so a later art
//     import fills them in roster order without touching anyone who already has a face.
//  5. Old saves (a career that already has quarters) are adopted once: each person keeps the face the original game was showing unless someone earlier in roster order already
//     holds it; only those duplicate holders move, and each move is recorded in `G.pf75.mig` as {id:[old,new]} so the transition is explicit and reversible.
//  6. Synthetic people (name only) get a negative id (`pid75Syn`) that can never equal a real id and are never given a painted face.
const P75={v:1,err:null};
const p75Q=()=>{try{return typeof location!=="undefined"&&location&&location.search?new URLSearchParams(location.search).get("pid75"):null}catch(e){return null}};
const p75On=()=>{const q=p75Q();return(q==="1"||q==="full"||(typeof ST!="undefined"&&ST&&ST.p75===1))&&typeof pfOn=="function"&&pfOn()};
const p75Full=()=>p75Q()==="full";
const p75Valid=v=>!!v&&v!=="-"&&pfIdx().has(v);
const _pfPick=pfPick,_portraitSvg=portraitSvg;
function pid75Syn(m){if(m.id!=null)return m.id;let h=2166136261;const s=(m.nm||"")+"|"+(m.p||"")+"|"+(m.fac||"");for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return-(1+((h>>>0)%1000000000))}
// Fixed enumeration of everyone who can be drawn. Pure read.
function pid75Roster(){const seen=new Set(),out=[],home=G.home,mine=typeof pch=="function"?pch():null,inHome=(c,m)=>c==="SH"||c==="SS"||m.st===home;
 const add=(m,t)=>{if(!m||m.P||typeof m.id!=="number"||!(m.id>0)||seen.has(m.id))return;seen.add(m.id);out.push([t,m.id,m])};
 for(const id of pfProminent())add(who(id),0);
 for(const c of CHALL)if(c===mine)for(const m of members(c))if(inHome(c,m))add(m,1);
 for(const c of ["USS","USH","SS","SH"])for(const m of members(c))if(inHome(c,m))add(m,1.5);
 for(const c of CHALL)for(const m of members(c))add(m,2);
 for(const m of Object.values(G.pool||{}))add(m,3);
 out.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);return out}
function p75Best(a,id,taken){const L=PFL.filter(e=>!taken.has(e.i)&&pfCompatible(a,e)).map(e=>({e,c:pfCost(a,e)+pfHash(id,e.i)*.9}));if(!L.length)return null;
 L.sort((x,y)=>x.c-y.c||(x.e.i<y.e.i?-1:1));const top=pfCost(a,L[0].e);let n=1;while(n<L.length&&n<6&&pfCost(a,L[n].e)<=top+2.5)n++;return L[Math.floor(pfHash(id,"pick")*n)].e}
function pid75Sync(why){if(!p75On()||!PFL.length||typeof G=="undefined"||!G||!G.me||!G.n)return null;
 const fresh=!G.pf75||G.pf75.v!==1,S=fresh?(G.pf75={v:1,m:{},mig:{},init:0,why:""}):G.pf75,adopt=fresh&&G.n.q>0,pf=G.pf||{},ix=pfIdx(),taken=new Set();
 const pa=G.me.app&&G.me.app.pid,pe=pa&&ix.has(pa)?pa:(_pfPick(G.me)||{}).i;if(pe)taken.add(pe);
 for(const v of Object.values(pf))if(p75Valid(v))taken.add(v);
 for(const v of Object.values(S.m))if(p75Valid(v))taken.add(v);
 const R=pid75Roster(),pend=[];
 for(const [,id,m] of R){if(p75Valid(pf[id])||p75Valid(S.m[id]))continue;pend.push([id,m])}
 for(const [id,m] of pend){const old=S.m[id]==="-";let e=null;
  if(adopt){const d=_pfPick(m);if(d&&!taken.has(d.i)){e=d}else if(d){e=p75Best(lookOf(m),id,taken);S.mig[id]=[d.i,e?e.i:"-"]}}
  if(!e&&!(adopt&&S.mig[id]))e=p75Best(lookOf(m),id,taken);
  if(e){S.m[id]=e.i;taken.add(e.i)}else if(!old||S.m[id]==null)S.m[id]="-"}
 S.init=1;S.why=why||"";S.lib=PFL.length;S.q=G.n.q;return pid75Stats()}
function pid75Stats(){const S=G.pf75||{m:{}},pf=G.pf||{},R=pid75Roster();let painted=0,gaps=0;const by=new Map();
 for(const [,id] of R){const v=p75Valid(pf[id])?pf[id]:S.m[id];if(p75Valid(v)){painted++;by.set(v,(by.get(v)||0)+1)}else gaps++}
 let shared=0;for(const n of by.values())if(n>1)shared+=n;
 return{roster:R.length,painted,gaps,distinct:by.size,sharedPeople:shared,sharedGroups:[...by.values()].filter(n=>n>1).length,library:PFL.length,migrated:Object.keys(S.mig||{}).length}}
// Read-only: never records, never creates. A person with no record yet (created after the last sync) is drawn procedurally until the next sync.
pfPick=function(m){if(!p75On()||!m||m.P)return _pfPick(m);const id=m.id;if(!(id>0))return null;const ix=pfIdx(),a=G&&G.pf&&G.pf[id];if(a&&ix.has(a))return ix.get(a);
 const b=G&&G.pf75&&G.pf75.m&&G.pf75.m[id];return b&&ix.has(b)?ix.get(b):null};
pfPick.memo=_pfPick.memo;
portraitSvg=function(m,sz,cls){if(p75On()&&m&&!m.P&&typeof pfPick=="function"&&!pfPick(m))cls=((cls||"")+" pid-gap").trim();return _portraitSvg(m,sz,cls)};
const _pfAssign=pfAssign;pfAssign=function(){if(!p75On())return _pfAssign();p75Safe("assign")};
const _newGame=newGame,_tick=tick,_loadText=loadText;
function p75Safe(w){try{pid75Sync(w);P75.err=null}catch(e){P75.err=String(e&&e.message||e)}}
newGame=function(){const r=_newGame.apply(this,arguments);p75Safe("new");return r};
tick=function(){const r=_tick.apply(this,arguments);p75Safe("quarter");return r};
loadText=function(){const r=_loadText.apply(this,arguments);if(r)p75Safe("load");return r};
// After approved art is added to assets/portraits/index.js: grow PFL, then call this once. Existing identities are untouched; gaps fill in roster order.
function pid75Import(entries){const have=new Set(PFL.map(e=>e.i)),add=entries.filter(e=>e&&e.i&&!have.has(e.i));PFL=PFL.concat(add);pfPick.memo.clear();return{added:add.length,stats:pid75Sync("import")}}
try{if(typeof document!=="undefined"&&document.documentElement&&document.documentElement.classList&&p75On()){document.documentElement.classList.add("pid75-on");if(p75Full())document.documentElement.classList.add("pid75-compact")}}catch(e){}
