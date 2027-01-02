"use strict";
// CH75 overlay: deterministic portrait identity (docs/research/portrait-identity-ch75.md). Opt-in only: ?pid75=1 (portraits) or ?pid75=full (portraits + compact People).
// Loaded after every other script of a disposable candidate (tools/qa/ch75/build.js); production src/ is never edited. With no switch nothing here runs.
//
// Rules (all test-enforced in tests/ch75-portrait.test.js):
//  1. Faces are ALLOCATED, never drawn into existence. Allocation (`pid75Sync`) runs only at explicit points: new game, accepted filing, end of a quarter, after a save is loaded, and after an art
//     import. Rendering only READS (`pfPick` override); the screen, filter, tab or the order in which people were opened can never change a face.
//  2. The roster is enumerated in a fixed order (tier, then id): prominent people, the player's own chamber, the rest of the home state's chambers and delegation, everyone else in office, then former people.
//  3. An existing recorded face is never changed: `G.pf` entries (prominent people, the player's own pick) are honoured first and the overlay's own map `G.pf75.m` only grows.
//     The overlay writes only `G.pf75`; `G.pf`, saves of the original game and the all-off mode are untouched. No rnd(), no people created.
//  4. A person without a free compatible identity is a recorded gap ("-"): a recorded coverage assignment is used and marked `pid-gap`. Gaps are retried on every sync, so a later art
//     import fills them in roster order without touching anyone who already has a face.
//  5. Old saves (a career that already has quarters) are adopted once: each person keeps the face the original game was showing unless someone earlier in roster order already
//     holds it; only those duplicate holders move, and each move is recorded in `G.pf75.mig` as {id:[old,new]} so the transition is explicit and reversible.
//  6. Synthetic people (name only) get a negative id (`pid75Syn`) that can never equal a real id and are never given a painted face.
const P75={v:1,err:null,fails:0,last:null};
const p75Q=()=>{try{return typeof location!=="undefined"&&location&&location.search?new URLSearchParams(location.search).get("pid75"):null}catch(e){return null}};
// A career begun in index.html before 2026-12-28, when a double-clicked page had no settings, was dealt its faces the original way. It is marked G.pf0=1 when it is opened and keeps them for good.
const p75Own=()=>{try{return typeof G!="undefined"&&!!G&&G.pf0===1}catch(e){return false}};
const p75On=()=>{if(p75Own())return false;const q=p75Q();return(q==="1"||q==="full"||(typeof ST!="undefined"&&ST&&ST.p75===1))&&typeof pfOn=="function"&&pfOn()};
const p75Full=()=>p75Q()==="full";
const p75Valid=v=>!!v&&v!=="-"&&pfIdx().has(v);
const _pfPick=pfPick,_portraitSvg=portraitSvg;
function pid75Syn(m){if(m.id!=null)return m.id;let h=2166136261;const s=(m.nm||"")+"|"+(m.p||"")+"|"+(m.fac||"");for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return-(1+((h>>>0)%1000000000))}
// Fixed enumeration of everyone who can be drawn. Pure read.
// Include detached candidates from older saves. Preserve existing owner reconciliation order.
function p75Campaign(){
 const C=G.camp;
 if(!C||C.dead)return [];
 return [C.nom?.D,C.nom?.R,C.ind,...(C.hop?.D||[]),...(C.hop?.R||[]),C.seat]
  .filter(m=>m&&!m.P&&Number.isSafeInteger(m.id)&&m.id>0)
}
// Ten supplemental identities cover both generated presentations across all eight tones.
// Reserve only unassigned art. Never evict an owner, including one outside the roster.
const campaignArt=new Set(["c102_11","c102_05","c102_04","c102_18","c102_14",
 "c102_07","c102_08","c102_02","c102_10","c102_13"]);
function pid75Roster(){const seen=new Set(),out=[],home=G.home,mine=(typeof pch=="function"?pch():null)||"SH",inHome=(c,m)=>c==="SH"||c==="SS"||m.st===home;
 const add=(m,t)=>{if(!m||m.P||typeof m.id!=="number"||!(m.id>0)||seen.has(m.id))return;seen.add(m.id);out.push([t,m.id,m])};
 for(const id of pfProminent())add(who(id),0);
 for(const c of CHALL)if(c===mine)for(const m of members(c))if(inHome(c,m))add(m,1);
 for(const c of ["USS","USH","SS","SH"])for(const m of members(c))if(inHome(c,m))add(m,1.5);
 for(const c of CHALL)for(const m of members(c))add(m,2);
 for(const m of Object.values(G.pool||{}))add(m,3);
 for(const m of p75Campaign())add(m,4);
 out.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);return out}
function p75Best(a,id,taken){const L=PFL.filter(e=>!taken.has(e.i)&&pfCompatible(a,e)).map(e=>({e,c:pfCost(a,e)+pfHash(id,e.i)*.9}));if(!L.length)return null;
 L.sort((x,y)=>x.c-y.c||(x.e.i<y.e.i?-1:1));const top=pfCost(a,L[0].e);let n=1;while(n<L.length&&n<6&&pfCost(a,L[n].e)<=top+2.5)n++;return L[Math.floor(pfHash(id,"pick")*n)].e}
// Effective face of one person: explicit override (S.o, written only to settle a conflict) > recorded G.pf > overlay map S.m. "-" in S.o or S.m is a recorded gap.
function p75Face(S,pf,id){const o=S.o&&S.o[id];if(o==="-")return null;if(p75Valid(o))return{f:o,src:"o"};if(p75Valid(pf[id]))return{f:pf[id],src:"pf"};if(p75Valid(S.m[id]))return{f:S.m[id],src:"m"};return null}
function pid75Player(){const pa=G.me.app&&G.me.app.pid,ix=pfIdx();return pa&&ix.has(pa)?pa:((_pfPick(G.me)||{}).i||null)}
function pid75Sync(why){if(!p75On()||!PFL.length||typeof G=="undefined"||!G||!G.me||!G.n)return null;
 // Transactional: all work happens on a copy; G.pf75 is replaced only when the whole pass succeeded, so an error never leaves a half-written map.
 const fresh=!G.pf75||G.pf75.v!==1,S=fresh?{v:1,m:{},mig:{},o:{},init:0,why:""}:JSON.parse(JSON.stringify(G.pf75));S.m=S.m||{};S.mig=S.mig||{};S.o=S.o||{};S.r=S.r||{};
 const adopt=fresh&&G.n.q>0,pf=G.pf||{},taken=new Set(),pe=pid75Player(),R=pid75Roster();
 if(pe)taken.add(pe);
 // 1. Reconcile in priority order (player, then roster order): a face already held by someone earlier never stays with a later holder. G.pf itself is never edited;
 //    the later holder gets an explicit override recorded in mig as [old,new] (new "-" = gap). A face held by a non-roster G.pf entry is simply not offered again.
 const holder=new Map();if(pe)holder.set(pe,"player");
 for(const [,id,m] of R){const c=p75Face(S,pf,id);if(!c)continue;
  if(!holder.has(c.f)){holder.set(c.f,id);continue}
  if(c.src!=="m"&&p75Valid(S.m[id]))delete S.m[id];  // a stale shadowed mapping must not keep a face reserved
  const e=p75Best(lookOf(m),id,new Set([...holder.keys(),...Object.values(pf).filter(p75Valid),...Object.values(S.m).filter(p75Valid),...Object.values(S.o).filter(p75Valid),...Object.values(S.r).filter(p75Valid)]));
  const old=S.mig[id]?S.mig[id][0]:c.f;S.mig[id]=[old,e?e.i:"-"];
  if(c.src==="m"){S.m[id]=e?e.i:"-";delete S.o[id]}else S.o[id]=e?e.i:"-";
  if(e)holder.set(e.i,id)}
 for(const k of holder.keys())taken.add(k);
 for(const v of Object.values(pf))if(p75Valid(v))taken.add(v);
 for(const v of Object.values(S.m))if(p75Valid(v))taken.add(v);
 for(const v of Object.values(S.o))if(p75Valid(v))taken.add(v);
 // 2. Allocate people with no face (new, never mapped, or a mapped face that left the library). Adoption of an old save keeps the face the original showed.
 const pend=[];for(const [,id,m] of R){if(p75Face(S,pf,id)||p75Valid(S.r[id]))continue;pend.push([id,m])}
 // CH92: prioritize unallocated current-chamber chairs; existing faces remain reserved.
 if(typeof location!=="undefined"&&new URLSearchParams(location.search).get("ch92")==="1"){
  const ch=pch(),chairs=new Set(((G.cm||{})[ch]||[]).map(c=>c.chair));
  const priority=m=>chairs.has(m.id)?0:1;
  pend.sort((a,b)=>priority(a[1])-priority(b[1]));
 }
 const field=new Set(p75Campaign().map(m=>m.id));
 p102Prioritize(pend,R,field);
 for(const v of Object.values(S.r))if(p75Valid(v))taken.add(v);
 const reserved=G.cat102===1?new Set([...taken,...campaignArt]):taken;
 const unfilled=[];
 // Fill gaps as an augmenting-path matching, keeping all recorded owners fixed.
 // A later candidate may move only a tentative assignment in this pass, never a saved face.
 // Earlier priority rows stay matched, even if their tentative face changes.
 const freshMatches=new Map(),faceOwner=new Map(),choices=new Map();
 if(!adopt){
  for(const [id,m] of pend){
   const blocked=field.has(id)?taken:reserved,a=lookOf(m);
   // Score each eligible identity once per person, not on every comparison.
   // Retain the precise arithmetic, lexical tie break and original objects.
   choices.set(id,PFL.filter(e=>!blocked.has(e.i)&&pfCompatible(a,e))
    .map(e=>({e,c:pfCost(a,e)+pfHash(id,e.i)*.9}))
    .sort((x,y)=>x.c-y.c||x.e.i.localeCompare(y.e.i)).map(x=>x.e));
  }
  function assign(id,seen){
   for(const e of choices.get(id)||[]){
    if(seen.has(e.i))continue;seen.add(e.i);
    const owner=faceOwner.get(e.i);
    if(owner==null||assign(owner,seen)){faceOwner.set(e.i,id);freshMatches.set(id,e);return true}
   }
   return false
  }
  for(const [id] of pend)assign(id,new Set());
  // An unused reserve must not leave the current chamber visibly incomplete.
  // Only release art after ordinary matching is exhausted; active campaign
  // candidates were already placed first and saved identities remain fixed.
  const homeIds=new Set((members(pch()||"SH")||[]).map(m=>m.id));
  for(const [id,m] of pend)if(homeIds.has(id)&&!freshMatches.has(id)){
   const a=lookOf(m),more=PFL.filter(e=>campaignArt.has(e.i)&&!taken.has(e.i)&&pfCompatible(a,e));
   choices.set(id,[...(choices.get(id)||[]),...more.filter(e=>!(choices.get(id)||[]).some(x=>x.i===e.i))]);
   assign(id,new Set());
  }
 }
 for(const [id,m] of pend){const unavailable=field.has(id)?taken:reserved;const old=S.m[id]==="-";let e=freshMatches.get(id)||null;
  if(adopt){const d=_pfPick(m);if(d&&!unavailable.has(d.i)){e=d}else if(d){e=p75Best(lookOf(m),id,unavailable);S.mig[id]=[d.i,e?e.i:"-"]}}
  if(adopt&&!e&&!S.mig[id])e=p75Best(lookOf(m),id,unavailable);
  if(e){S.m[id]=e.i;delete S.o[id];if(S.mig[id])S.mig[id][1]=e.i;taken.add(e.i);reserved.add(e.i)}else {if(!old||S.m[id]==null)S.m[id]="-";unfilled.push([id,m])}}
 // Reuse only after all distinct compatible allocations have been attempted.
 // S.r stores intentional reuse separately, so existing conflict migration does not move it.
 const counts=new Map(),count=f=>{if(p75Valid(f))counts.set(f,(counts.get(f)||0)+1)};
 for(const f of [pe,...Object.values(pf),...Object.values(S.m),...Object.values(S.o),...Object.values(S.r)])count(f);
 const groups=new Map(),byId=new Map(R.map(([,id])=>[id,[]]));
 for(const ch of CHALL)groups.set(ch,new Set(members(ch).map(m=>m.id)));
 groups.set("field",field);
 const occupied=new Map();
 for(const [ch,ids] of groups){
  const seen=new Set(pe?[pe]:[]);occupied.set(ch,seen);
  for(const id of ids){if(byId.has(id))byId.get(id).push(ch);
   const f=p75Face(S,pf,id)?.f||S.r[id];if(p75Valid(f))seen.add(f)}
 }
 for(const [id,m] of unfilled){
  const keys=byId.get(id)||[],near=new Set([...(pe?[pe]:[]),...keys.flatMap(ch=>[...occupied.get(ch)])]);
  const e=pfCoverage(lookOf(m),id,PFL,counts,near);
  if(e){S.r[id]=e.i;count(e.i);for(const ch of keys)occupied.get(ch).add(e.i)}
 }
 S.init=1;if(fresh||why!=="load"||typeof S.why!=="string")S.why=why||"";S.lib=PFL.length;S.q=G.n.q;G.pf75=S;return pid75Stats()}
function pid75Stats(){const S=G.pf75||{m:{}},pf=G.pf||{},R=pid75Roster(),pe=pid75Player();let painted=0,gaps=0;const by=new Map(),gapIds=[];
 if(pe)by.set(pe,1);
 for(const [,id] of R){const f=p75Face(S,pf,id)?.f||S.r?.[id];if(p75Valid(f)){painted++;by.set(f,(by.get(f)||0)+1)}else{gaps++;if(gapIds.length<50)gapIds.push(id)}}
 let shared=0;for(const n of by.values())if(n>1)shared+=n;
 return{roster:R.length,painted,gaps,distinct:by.size-(pe&&by.has(pe)?1:0),sharedPeople:shared,sharedGroups:[...by.values()].filter(n=>n>1).length,library:PFL.length,reused:Object.values(S.r||{}).filter(p75Valid).length,migrated:Object.keys(S.mig||{}).length,gapIds}}
// Read-only path for new, synthetic and id-less people, including judges.
pfPick=function(m){
 if(!p75On()||!m||m.P)return _pfPick(m);
 const id=m.id,S=G&&G.pf75,ix=pfIdx(),c=S&&p75Face(S,G.pf||{},id);
 const f=c?.f||S?.r?.[id];
 return p75Valid(f)?ix.get(f):pfCoverage(lookOf(m),id??m.nm)
};
pfPick.memo=_pfPick.memo;
const _pfAssign=pfAssign;pfAssign=function(){if(!p75On())return _pfAssign();p75Safe("assign")};
const _newGame=newGame,_tick=tick,_loadText=loadText;
// Appended to the CH75 source via exact anchor replacements in build.py.
// The desktop creator offers the full catalog before selection. Loading a
// save still follows its catalog marker and preserves recorded owners.
function p102Ensure(creator=false){
 if(creator)pfMore(true);
 if(typeof CH102_ART==="undefined")return;
 if(creator){
  if(!p75On()||new URLSearchParams(location.search).get("ch102")!=="1")return;
 }else if(typeof G==="undefined"||!G||G.cat102!==1)return;
 const have=new Set(PFL.map(e=>e.i)),add=CH102_ART.filter(e=>!have.has(e.i));
 if(add.length){PFL=PFL.concat(add);pfPick.memo.clear()}
}
function p102Upgrade(){
 if(typeof G==="undefined"||!G||G.cat102===1||!p75On()||P75.err!==null||
    typeof location==="undefined"||new URLSearchParams(location.search).get("ch102")!=="1")return;
 const previous=PFL;G.cat102=1;p75Safe("ch102-art");
 if(P75.err!==null){delete G.cat102;PFL=previous;pfPick.memo.clear()}
}
// Supplemental identities are scarce: reserve unassigned ones for the
// player's chamber, real cabinet officials and active case participants.
// No render-time allocation, no reassigning and no reuse.
function p102Prioritize(pend,R,field){
 if(G.cat102!==1){
  pend.sort((a,b)=>Number(field.has(b[0]))-Number(field.has(a[0])));
  return
 }
 const rank=new Map();
 const put=(id,n)=>{if(typeof id==="number"&&id>0)rank.set(id,Math.min(rank.get(id)??99,n))};
 for(const id of field)put(id,-1);
 for(const [tier,id] of R)if(tier<=1)put(id,tier);else if(tier===1.5)put(id,4);
 const active=G.off===2||G.off>=3?"F":"S";
 for(const a of ((G.ex&&G.ex.ag&&G.ex.ag[active])||[]))put(a.head,2);
 for(const s of ((G.sx&&G.sx.st)||[]))if(s.open)for(const c of Object.values(s.cast||{}))if(c&&c.k==="p")put(c.id,3);
 pend.sort((a,b)=>(rank.get(a[0])??9)-(rank.get(b[0])??9));
}

function p75Safe(w){try{p102Ensure();pfMore(!!(G&&G.cast&&G.cast.more)||w==="new"&&!G.cast);pid75Sync(w);P75.err=null}catch(e){P75.err=String(e&&e.message||e);P75.fails=(P75.fails||0)+1;P75.last=w}}
newGame=function(){const r=_newGame.apply(this,arguments);if(p75On()&&typeof location!=="undefined"&&new URLSearchParams(location.search).get("ch102")==="1")G.cat102=1;p75Safe("new");return r};
tick=function(){const r=_tick.apply(this,arguments);p75Safe("quarter");return r};
// On a page opened as a file, a stored career without the newer record of faces (G.pf75) can only have begun there without settings.
loadText=function(){const r=_loadText.apply(this,arguments);if(r){if(!G.pf75&&!G.pf0&&p75On()&&typeof location!=="undefined"&&location.protocol==="file:"){G.pf0=1;pfPick.memo.clear()}p75Safe("load");p102Upgrade()}return r};
// After approved art is added to assets/portraits/index.js: grow PFL, then call this once. Existing identities are untouched; gaps fill in roster order.
// Validated, de-duplicated import. Rejects (with a reason, never silently) malformed entries, ids already in the library and repeats inside the batch; the first valid occurrence wins.
const P75ENT=e=>{if(!e||typeof e!="object"||Array.isArray(e))return"not an object";if(typeof e.i!="string"||!/^[A-Za-z][A-Za-z0-9_-]{1,31}$/.test(e.i))return"bad id";
 if(e.g!==0&&e.g!==2)return"bad presentation g";if(!Array.isArray(e.sk)||!e.sk.length||e.sk.some(x=>!Number.isInteger(x)||x<0||x>7))return"bad skin tones";
 if(!Number.isInteger(e.hc)||e.hc<0||e.hc>4)return"bad hair group";if(e.fh!==0&&e.fh!==1||e.gl!==0&&e.gl!==1)return"bad flags";
 if(e.n!==3&&e.n!==5&&e.n!==7)return"bad stage count";if(!Array.isArray(e.b)||e.b.length!==e.n||e.b.some((x,k)=>!Number.isInteger(x)||x<0||x>(e.n===7?6:4)||(k&&x<=e.b[k-1])))return"bad stage bands";return null};
function pid75Import(entries){const have=new Set(PFL.map(e=>e.i)),add=[],rejected=[];
 if(!Array.isArray(entries)){return{added:0,rejected:[{i:null,reason:"entries is not an array"}],stats:null}}
 for(const e of entries){const why=P75ENT(e);if(why){rejected.push({i:e&&e.i!=null?String(e.i):null,reason:why});continue}
  if(have.has(e.i)){rejected.push({i:e.i,reason:"duplicate id (already in library or earlier in this batch)"});continue}have.add(e.i);add.push(e)}
 if(add.length){PFL=PFL.concat(add);pfPick.memo.clear()}
 return{added:add.length,rejected,stats:pid75Sync("import")}}
try{if(typeof document!=="undefined"&&document.documentElement&&document.documentElement.classList&&p75On()){document.documentElement.classList.add("pid75-on");if(p75Full())document.documentElement.classList.add("pid75-compact")}}catch(e){}
