// CH72 pilot: identity-consistent portraits (docs/research/portrait-identity-ch72.md). Opt-in: Settings → Display → "Distinct portraits (preview)" (`ST.pu`) or `?pid=1`.
// Default off: nothing here runs, and every existing function behaves exactly as before.
//
// Rule: one person, one face, for life, and no two people share a painted face while the library has a compatible unused identity.
//  - A face is recorded the first time a person is drawn (`pidFlush`, called by `render()` after the screen is built), in the existing optional `G.pf` map
//    (person id -> library identity). Recording is a pure function of the person's id and look and of what is already recorded: no rnd(), no people created.
//  - Screens, filters, order, quarters and save/load therefore all show the same face: it is read from `G.pf`, never recomputed.
//  - The player's own portrait (`G.me.app.pid`) is reserved first and never reassigned.
//  - When no compatible identity is free the person is recorded as "-" (a gap): the screen draws the procedural portrait, marked `pid-gap`. A gap is never
//    papered over with someone else's face.
//  - Synthetic people (a leader known only by name) get a stable negative id from `pidSyn`, never an existing person's id.
const pidUrl=()=>{if(pidUrl.v!=null)return;pidUrl.v=0;try{if(typeof location!=="undefined"&&location.search&&typeof ST!=="undefined"&&new URLSearchParams(location.search).get("pid")==="1")ST.pu=1}catch(e){}};
const pidOn=()=>{pidUrl();return typeof pfOn=="function"&&pfOn()&&typeof ST!="undefined"&&ST&&ST.pu===1};
const pidPend=new Map();                                   // id -> person; drawn this render but not yet recorded (module state, never saved)
const pidSyn=m=>{if(m.id!=null)return m.id;if(!pidOn())return(m.nm||"").length*7+3;let h=2166136261;const s=(m.nm||"")+"|"+(m.p||"")+"|"+(m.fac||"");for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return-(1+((h>>>0)%1000000000))};
const pidTaken=()=>{const t=new Set(Object.values(G.pf||{}).filter(v=>v&&v!=="-"));const pa=G.me&&G.me.app&&G.me.app.pid;if(pa)t.add(pa);else if(G.me){const e=pfPick(G.me);if(e)t.add(e.i)}return t};
// The best free identity for a look: same presentation and compatible skin tone only (pfCompatible), never one that is taken. Near-equal matches are chosen by id.
function pidBest(a,id,taken){const L=PFL.filter(e=>!taken.has(e.i)&&pfCompatible(a,e)).map(e=>({e,c:pfCost(a,e)+pfHash(id,e.i)*.9}));if(!L.length)return null;L.sort((x,y)=>x.c-y.c||(x.e.i<y.e.i?-1:1));
 const top=pfCost(a,L[0].e);let n=1;while(n<L.length&&n<6&&pfCost(a,L[n].e)<=top+2.5)n++;return L[Math.floor(pfHash(id,"pick")*n)].e}
// Called from pfPick. Returns an identity, null (gap or not yet recorded: draw the procedural portrait) or undefined (not a pilot case).
function pidPick(m){if(!pidOn()||m.P)return undefined;const id=m.id;if(id==null||id===0)return undefined;
 const as=G&&G.pf&&G.pf[id];if(as==="-")return null;if(as&&pfIdx().has(as))return pfIdx().get(as);
 pidPend.set(id,m);return null}
// Record every pending person in id order. Returns true when anything was recorded, so the caller draws the screen once more.
function pidFlush(){if(!pidOn()||!pidPend.size||typeof G=="undefined"||!G||!G.me){pidPend.clear();return false}G.pf=G.pf||{};const taken=pidTaken();let n=0;
 for(const id of [...pidPend.keys()].sort((a,b)=>a-b)){const m=pidPend.get(id);if(G.pf[id]!=null)continue;const e=pidBest(lookOf(m),id,taken);if(e){G.pf[id]=e.i;taken.add(e.i)}else G.pf[id]="-";n++}
 pidPend.clear();return n>0}
// Quarter-start assignment for prominent people, strict version (no shared faces).
function pidAssign(){if(!PFL.length||!G||!G.me)return;G.pf=G.pf||{};const taken=pidTaken();
 for(const id of pfProminent()){if(G.pf[id]!=null&&(G.pf[id]==="-"||pfIdx().has(G.pf[id])))continue;const m=who(id);if(!m||m.P)continue;const e=pidBest(lookOf(m),id,taken);if(e){G.pf[id]=e.i;taken.add(e.i)}else G.pf[id]="-"}}
// The numbers the audit and the Settings panel report. Pure.
function pidStats(){const v=Object.values(G.pf||{}),painted=v.filter(x=>x&&x!=="-"),gaps=v.length-painted.length;return{recorded:v.length,painted:painted.length,distinct:new Set(painted).size,gaps,library:PFL.length}}
