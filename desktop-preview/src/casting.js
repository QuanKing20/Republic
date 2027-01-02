"use strict";
// Casting (docs/research/portrait-casting.md). The painted library is a cast of actors, not a roll call: a person gets a painting when they enter the player's
// story, keeps it for as long as they matter, and the painting can come back years later as somebody else. Everyone else is a directory nameplate.
// Rules (tests/casting.test.js):
//  1. Known people (castKnown) get a face from the free pool; no two known people share one. Pinned people (leaders, chairs, rivals, allies, mentors, nominees,
//     justices, governors, presidents, agency heads) keep their face for life, even after they leave office.
//  2. A face, once shown, belongs to that person: it is kept while they hold any seat, and after that until they have been out of the story for 16 quarters (4 if the
//     player never dealt with them). Nobody else may have it until 60 quarters (15 years) after they last held a seat or post or were in the story (castGone), and then preferably at a different age stage. The holder gets it back if they return.
//  3. Allocation runs only at the same explicit points as pid75Sync (new game, quarter, load, filing, import); rendering only reads. No rnd(), no people created.
//  4. Casting begins only with a brand-new career. A save from an older build (or any career that already has faces) is marked G.cast={off:1} and keeps the old allocation exactly, so no face it shows ever changes.
//  5. State is G.cast only: {v,ag:1 (corrected age orders, pface.js),dk:1 (castDesk),out:1 (PF_OUT paintings are not given out, pface.js),more:1 (begun with the people added in 2027, PF_MORE),f:{id:face},pin:{id:1},seen:{id:q},rel:{face:[q,band]},old:{id:face}}. G.cast is optional in saves (no SAVE_VER change).
// RESERVE: people who are only seated are painted from spare capacity and stop being painted while fewer faces than this are castable, so everyone the player deals with can always get one.
// WF, CAP: how strongly a general appearance already in use counts against a painting (a seat-only holder counts WF of a known one).
const CAST={LEAVE:16,FILL:4,GAP:60,RESERVE:215,PRESS:92,OFFICE:35,STRANGER:98,HEAD:50,SWING:88,SWINGN:6,SWINGQ:3,WF:.2,CAP:40,LOOK:60,ROOM:1.5,PINW:1.5,GONE:.15,SAT:.1,KEEP:6,FRONT:60,CHAIRS:32,HOME_MAX:160,quiet:0,rank:new Map()};
const castOn=()=>typeof p75On=="function"&&p75On()&&typeof G!="undefined"&&!!G&&!!G.cast&&G.cast.v===1&&!G.cast.off;
// With judges drawing on a separate collection, keep at least 100 ordinary portraits per presentation.
// A new career has thirteen paintings fewer (PF_OUT). They come off the reserve, or ordinary colleagues would pay for them: 18 to 25 painted in the player's chamber after ten quarters instead of 26 to 34.
const castReserve=()=>CAST.RESERVE-(G.cast.out?PF_OUT.size:0)+castMore();
// The people added in 2027, half men and half women, all wait for leaders and chairs: measured, that is what ends the initials cards late in long careers.
const castMore=()=>G.cast.more?PF_MORE.length:0;
// Of each kind, how many of them wait for leaders. In the first twelve years only a few, because whoever the player deals with then must have a face.
const castWait=()=>castMore()/(G.n.q<=48?10:2);
// Men's and women's paintings are separate stocks, so each keeps half of the reserve. Without this, colleagues who are only seated could draw mostly on the women's paintings (27 to 9 still held after three years in one career),
// and by year 12 there was none left for a woman the player dealt with while more than thirty of the men's lay unused.
const castHalf=()=>Math.ceil(castReserve()/2);
// With a smaller reserve two more faces of each presentation wait for the people who matter for good; without them a rival went two quarters without a face in one 25-year career.
const castKeep=()=>CAST.KEEP+(G.cast.out?2:0)+castWait();
const castMax=(a,b)=>a>b?a:b;
function castHold(){const C=G.cast;if(C._k===C.f&&C._n===Object.keys(C.f).length&&C._h)return C._h;const h=new Map();for(const id of Object.keys(C.f).map(Number).sort((a,b)=>a-b))if(!h.has(C.f[id]))h.set(C.f[id],id);
 Object.defineProperty(C,"_h",{value:h,enumerable:false,configurable:true,writable:true});Object.defineProperty(C,"_k",{value:C.f,enumerable:false,configurable:true,writable:true});Object.defineProperty(C,"_n",{value:Object.keys(C.f).length,enumerable:false,configurable:true,writable:true});return h}
// Everyone who belongs to the player's story right now. Pure read. tier "pin" = permanent, "act" = dealt with (while active), "fill" = only seated in the player's own chamber (cast from spare capacity).
// "Dealt with" (castDealt) is pin + act: those people must always have a painting. "fill" people only sit in the same chamber; no painting is owed to them.
// A roll-call vote is not a dealing, nor is a note that carries no feeling (a job change, a reading of the record). Everything else you and they did together is.
const castSig=e=>!!e&&(Math.abs(e.w||0)>=10||e.k!=="vote"&&(e.k!=="note"&&e.k!=="met"||Math.abs(e.w||0)>0));
function castRecent(m,q){for(const e of m.mem||[])if(castSig(e)&&q-e.q<=CAST.LEAVE)return true;return false}
function castKnown(){const K=new Map(),q=G.n.q;CAST.rank=new Map();const rk={fill:0,act:1,pin:2},put=(id,t)=>{if(typeof id!=="number"||!(id>0))return;if(!K.has(id)||rk[t]>rk[K.get(id)])K.set(id,t)};
 // Both courts are visible from day one, regardless of the player's office.
 for(const id of pfProminent())put(id,"pin");
 const mine=(typeof pch=="function"?pch():null)||(G.off===2?"USH":"SH"),cms=(G.cm&&G.cm[mine])||[],home=G.home,myCm=new Set();for(const c of cms)if((c.mem||[]).includes(0))for(const id of c.mem)myCm.add(id);
 // Every chamber shows its committee chairs, even to a citizen.
 for(const id of castFront())put(id,"act");
 try{const A=typeof wrS=="function"?wrS():null;if(A&&A.mt)put(A.mt.id,"pin")}catch(e){}
 // the heads of the player's own state departments, or of the federal ones when the player is President (the Executive screen shows one or the other). (pfProminent means to list them but reads G.ex.ag as a
 // list, so it never did; it is left alone because careers without casting depend on what it returns.) They keep the painting while they serve.
 // A governor or President works with them and always sees a face. For anybody else they are names on the Executive screen: painted while more than the last few that suit them are free (HEAD), because the page is opened often; other strangers stop much earlier (STRANGER) and so pay for it.
 {const A=G.ex&&G.ex.ag||{};for(const l of ["S","F"])if(l===(G.off===2?"F":"S"))for(const a of A[l]||[])if(a.head!=null&&castReal(a.head)&&(G.off===1||G.off===2||castPrints(a.head,CAST.HEAD)))put(a.head,"act")}
 {const p=castLead();if(p&&castPrints(p.id))put(p.id,"act")}
 // A tie between neutral strangers is not a relationship. Office can show a
 // painted colleague in that case. Reserve these places for actual ties.
 {const ch=(typeof pch=="function"&&pch())||(G.off===2?"USH":G.off===1?"SH":null),M=ch?members(ch).filter(m=>m&&!m.P&&m.id!==0).sort((a,b)=>(b.rel||0)-(a.rel||0)):[];for(const m of M.length?[M[0],M[M.length-1]]:[])if(m.rel&&castPrints(m.id,CAST.STRANGER))put(m.id,"act")}
 // whoever carries the player's bill in the other chamber is named on the Office and in every note about that bill
 for(const b of G.bills||[])if(b.sp&&b.sp.id===0&&b.carry&&["committee","calendar"].includes(b.st)&&castReal(b.carry)&&castPrints(b.carry,CAST.OFFICE))put(b.carry,"act");
 for(const s of G.sto||[])if(s.st==="open")for(const id of [s.mid,s.lid])if(castReal(id))put(id,"act");
 // everyone running against the player for the nomination is somebody the player is up against; the other party's hopefuls wait until one of them is nominated
 const C=G.camp;if(C&&!C.dead){for(const m of [C.nom&&C.nom.D,C.nom&&C.nom.R,C.ind])if(m&&!m.P)put(m.id,"pin");if(C.seat&&!C.seat.P)put(C.seat.id,"act");for(const m of [...((C.hop&&C.hop.D)||[]),...((C.hop&&C.hop.R)||[])])if(m&&!m.P){put(m.id,m.p===G.me.p?"act":"fill");if(!CAST.rank.has(m.id))CAST.rank.set(m.id,1)}
  // before the primary the Elections page already sets the player beside the other party's likeliest candidate at portrait size
  if(C.ph==="prim"&&inRace(C)&&G.me.aff!=="I"){const m=cand(C,G.me.p==="D"?"R":"D");if(m&&castReal(m.id)&&castPrints(m.id,CAST.OFFICE))put(m.id,"act")}}
 // Election night sets the two nominees for President face to face, whoever the player is. The one who loses holds no office, so nothing else would paint them.
 if(G.en&&G.en.k==="pres"&&typeof cpNamed=="function")for(const n of [G.en.D||G.en.names&&G.en.names.D,G.en.R||G.en.names&&G.en.names.R]){const m=n?cpNamed(String(n)):null;if(m&&m.nm===n&&castReal(m.id)&&castPrints(m.id,CAST.HEAD))put(m.id,"act")}
 // a meeting this quarter, or an open matter on the desk that this person brought: the player is looking at them
 for(const id of Object.keys(G.met||{}))if(G.met[id]===q&&castReal(+id))put(+id,"act");
 for(const it of G.inbox||[])if(it.st==="open"&&castReal(it.mid))put(it.mid,"act");
 // A governor in another state’s news is a background figure until
 // the player calls or speaks up. Local matters, the player’s contacts,
 // open letters and everyone with a painting keep their usual priority.
 for(const s of (G.sx&&G.sx.st)||[])if(s.open)for(const c of Object.values(s.cast||{})){
  if(!c||c.k!=="p")continue;
  const m=who(c.id),remote=m&&m.gv&&s.sc&&s.sc!==G.home&&!s.oth&&!s.acted;
  if(!remote||castPrints(c.id,CAST.STRANGER))put(c.id,"act");
 }
 for(const ch of CHALL){const M=members(ch),big=M.length>CAST.HOME_MAX;
  for(const m of M){if(m.P)continue;
   if(m.rv||m.bt>0||Math.abs(relPeek(m))>=40)put(m.id,"pin");
   else{if(castRecent(m,q))put(m.id,"act");
    else if(G.off>=0&&pch()){const r=ch===mine?castNear(m,mine,home,myCm,big):FEDQ(ch)&&FEDQ(mine)&&m.st===home?0:null;if(r!=null){put(m.id,"fill");const o=CAST.rank.get(m.id);if(o==null||r<o)CAST.rank.set(m.id,r)}}}}}
 for(const m of Object.values(G.pool||{})){if(!m||m.P)continue;if(m.rv||m.bt>0||Math.abs(relPeek(m))>=40)put(m.id,"pin");else{if(castRecent(m,q))put(m.id,"act")}}
 // somebody who has earned a name (living.js) is worth a face while paintings that suit them are plentiful; the last ones go to people the player deals with
 for(const ch of CHALL)for(const m of members(ch))if(!m.P&&m.nk&&!K.has(m.id)||m.nk&&K.get(m.id)==="fill")if(castPrints(m.id,CAST.STRANGER))put(m.id,"act");
 return K}
// Who the player is likely to deal with next, in fixed order: home delegation (0), own committees (1), own party caucus in a big chamber (2), everyone in a small chamber (3).
function castNear(m,mine,home,myCm,big){if(FEDQ(mine)&&m.st===home)return 0;if(myCm.has(m.id))return 1;if(!big)return 3;return m.p===G.me.p?2:null}
// The person the paper of record leads with, when that story is about a person (pressdesk.js); the other two papers print a face only if the person already has one. Pure.
function castLead(){try{const x=G.news&&G.news.length?pressOf("led").lead:null,m=x&&pdFace(x);return m&&castReal(m.id)&&who(m.id)===m?m:null}catch(e){return null}}
// PRESS, STRANGER, OFFICE: men's and women's paintings are separate stocks and run out at different times, so each is counted by itself. When the kind that suits a person runs low the paper prints without a photograph (PRESS), and the closest and coolest colleague on the Office and a new nickname show a plate (STRANGER), and much later the head of a department the player does not run (HEAD). With one limit for all three, 60 left a gap in one career and 70 cost most cabinets their faces by year 12. OFFICE is for the colleague carrying the player's bill. What is left goes to people the player deals with.
const castPrints=(id,least)=>G.cast.f[id]!=null||castFree(lookOf(who(id)).g,least||CAST.PRESS)>=(least||CAST.PRESS);
const castReal=id=>{if(typeof id!=="number"||!(id>0))return false;const m=who(id);return!!m&&!m.P};
function castDealt(){return new Map([...castKnown()].filter(([,t])=>t!=="fill"))}
function castFaceOf(id){const f=G.cast.f[id];return f==null?null:f}
function castPlayerFace(){return typeof pid75Player=="function"?pid75Player():null}
const castType=e=>[e.g,e.hc,e.gl?1:0,e.fh?1:0].join(); // the general appearance of a painting: presentation, hair color, glasses, beard
// The look a painting belongs to: paintings a player would take for the same person share one (CW_LOOKS, castwall.js, sorted by eye). A painting in no group is its own look.
let castLooks=null;
function castLook(f){if(!castLooks){castLooks=new Map();if(typeof CW_LOOKS!="undefined")CW_LOOKS.forEach((r,i)=>r.split(" ").forEach(x=>castLooks.set(x.split(":")[0],i)))}const l=castLooks.get(f);return l==null?f:l}
// The base library records youthful hair colour. Compare the current
// age band when spreading appearances, including the silver hair group
// used by the 65+ stages. Keep the catalog row and saved identity intact.
function castStage(e,m){
 if(!e||!m||ageFor(m)<65||e.hc===4)return e;
 return {...e,hc:4};
}
function castPick(m,hold,legN,q,tier,K){const a=lookOf(m),id=m.id,C=G.cast,pe=castPlayerFace(),band=pfBandOf(ageFor(m)),ix=pfIdx();
 const gate=e=>{const r=C.rel[e.i];return!(C.out&&PF_OUT.has(e.i))&&(!r||String(r[3])===String(id)||q-castGone(e.i)>=CAST.GAP)};
 const prev=C.old[id];if(prev&&ix.has(prev)&&!hold.has(prev)&&prev!==pe&&gate({i:prev}))return prev; // whatever they were first matched on, it is their face
 const bandPen=e=>{const r=C.rel[e.i];return r&&Math.abs(r[1]-band)<2?12:0};
 const score=e=>pfCost(a,e)+pfHash(id,e.i)*.9+(legN.get(e.i)||0)*2.5+bandPen(e);
 let L=PFL.filter(e=>e.i!==pe&&!hold.has(e.i)&&gate(e)&&pfCompatible(a,e)).map(e=>({e,c:score(e)}));
 // Two different paintings can still read as the same person (dark hair and glasses, say). Prefer the general appearance least used so far among the people already cast.
 if(L.length){const used=new Map(),visible=new Map();K=K||castKnown();
  for(const [f,h] of hold){
   const e=ix.get(f)||courtPortraits.get(f);if(!e)continue;
   const type=castType(castStage(e,who(h)));
   used.set(type,(used.get(type)||0)+(C.met[h]?1:CAST.WF));
   if(K.get(h)==="pin"||K.get(h)==="act")visible.set(type,(visible.get(type)||0)+1);
  }
  // Count the people in the story now. A returning cast can already include
  // more than five of one type. Keep their identities and avoid increasing
  // that peak while still preferring individually distinct paintings.
  const ceiling=Math.max(5,...visible.values());
  const varied=tier==='fill'?L:L.filter(x=>(visible.get(castType(castStage(x.e,m)))||0)<ceiling);
  if(varied.length&&tier!=='fill'){
   // At the opening we can spread types over an empty roster. Later
   // the exact look matters more than a broad hair/glasses grouping.
   if(!q)L=varied;
   else for(const x of L)if((visible.get(castType(castStage(x.e,m)))||0)>=ceiling)x.c+=CAST.LOOK/2;
  }
  const low=Math.min(...L.map(x=>used.get(castType(castStage(x.e,m)))||0));for(const x of L)x.c+=Math.min(CAST.CAP,3*((used.get(castType(castStage(x.e,m)))||0)-low))}
 castApart(L,hold,pe,tier,K);
 if(!L.length){ // widen skin tone before giving up; never share, never break the cooldown
  L=PFL.filter(e=>e.i!==pe&&!hold.has(e.i)&&gate(e)&&e.g===(a.g==null?0:a.g)).map(e=>({e,c:score(e)+40}));castApart(L,hold,pe,tier,K)}
 if(!L.length)return null;
 L.sort((x,y)=>x.c-y.c||(x.e.i<y.e.i?-1:1));const top=L[0].c;let n=1;while(n<L.length&&n<6&&L[n].c<=top+2.5)n++;return L[Math.floor(pfHash(id,"pick")*n)].e.i}
// Look-alikes stay apart: a look already worn by somebody the player deals with, or by the player, counts heavily against a painting; somebody who is out of the story by now or only holds a seat counts little (GONE, SAT), a leader, rival or ally counts more (PINW).
// Somebody the player only sits with takes a painting from a look with many members left (ROOM), so that the rare looks wait for the people who matter.
function castApart(L,hold,pe,tier,K){if(!L.length)return;K=K||castKnown();const on=new Map(),room=new Map(),C=G.cast;for(const [f,h] of hold){const k=castLook(f);on.set(k,(on.get(k)||0)+({pin:CAST.PINW,act:1}[K.get(h)]||(C.met[h]||C.pin[h]?CAST.GONE:CAST.SAT)))}
 if(pe)on.set(castLook(pe),(on.get(castLook(pe))||0)+1);if(tier==="fill")for(const x of L){const k=castLook(x.e.i);room.set(k,(room.get(k)||0)+1)}
 for(const x of L){const k=castLook(x.e.i);x.c+=CAST.LOOK*(on.get(k)||0)-CAST.ROOM*Math.min(6,room.get(k)||0)}}
function castFresh(){return{v:1,ag:1,out:1,...(PF_MORE.length?{more:1}:{}),dk:1/* castDesk */,lg:0,f:{},pin:{},met:{},seen:{},rel:{},old:{}}}
function castFront(){const F=new Set();for(const ch of CHALL)for(const c of (G.cm&&G.cm[ch])||[])if(castReal(c.chair))F.add(c.chair);for(const m of [typeof vpOf=="function"?vpOf():null,typeof ltOf=="function"?ltOf():null])if(m&&!m.P)F.add(m.id);return F}
// Seated justices aged 45+ have priority. Unmatched paintings may go
// to permanent heads of government or legislative leaders of the same ages.
// Four remaining stages, never offered to the creator or a younger NPC.
// Pinned court portraits are never loaned to another person.
const courtPortraits=new Map([
 ["bench0008",2,[1,2],0,1,0],
 ["bench0012",2,[0,1],2,0,0],
 ["bench0013",0,[1,2],1,0,0],
 ["bench0014",2,[3,4],1,0,0],
 ["bench0016",2,[5,6],0,0,1],
 ["bench0025",0,[4,5],0,1,0],
 ["bench0027",0,[6,7],0,0,0],
 ["bench0030",2,[6,7],0,0,1],
 ["bench0033",0,[5,6],0,0,0],
 ["bench0035",0,[3,4],0,1,0],
 ["bench0037",0,[0,1],3,0,0],
 ["bench0040",2,[2,3],2,0,1],
 ["bench0041",0,[6,7],0,1,0],
 ["bench1123",0,[0,1],2,0,0],
 ["bench1181",0,[0,1],3,0,0],
 ["bench1190",2,[6,7],0,0,1],
 ["bench1296",2,[4,5],0,0,0],
].map(([i,g,sk,hc,gl,fh])=>[i,{i,g,sk,hc,gl,fh,bench:true}]));
// Keep retired portraits resolvable for existing saves, but never assign them again.
const courtRetired=new Set(["bench0016","bench0030"]);
function castBench(C,pending,hold,leaders=false){
 if(!G.ct||!G.ct.sc)return;
 const bench=new Set([...G.ct.sc.S,...G.ct.sc.F]),choices=[];
 const ids=leaders?new Set([G.gov?.id,chief("F")?.id,...Object.values(G.ld||{}).flatMap(l=>[l?.lead,l?.min])]):bench;
 for(const [id] of pending){
  if(!ids.has(id)||C.f[id]||C.old[id]||!C.pin[id])continue;
  const m=who(id);if(!m||m.P||!(ageFor(m)>=45))continue;
  const a=lookOf(m),list=[...courtPortraits.values()].filter(e=>!courtRetired.has(e.i)&&!hold.has(e.i)&&!C.rel[e.i]&&pfCompatible(a,e));
  const cost=e=>pfCost(a,e)+pfHash(id,e.i);
  choices.push({id,list:list.sort((x,y)=>cost(x)-cost(y))});
 }
 // Match the most constrained first. Reconsider only provisional matches,
 // never a portrait already shown or loaded from a save.
 const owners=new Map(),byId=new Map(choices.map(c=>[c.id,c.list]));
 function assign(id,seen){
  const list=byId.get(id);
  for(const e of list)if(!owners.has(e.i)){owners.set(e.i,id);return true}
  for(const e of list)if(!seen.has(e.i)){
   seen.add(e.i);
   if(assign(owners.get(e.i),seen)){owners.set(e.i,id);return true}
  }
  return false;
 }
 for(const c of choices.sort((a,b)=>a.list.length-b.list.length||a.id-b.id))assign(c.id,new Set());
 for(const [f,id] of owners)C.f[id]=f;
}
function castSync(why){const C=G.cast,q=G.n.q,K=castKnown(),ix=pfIdx();
 for(const [id,t] of K){C.seen[id]=q;if(t==="pin")C.pin[id]=1;if(t!=="fill")C.met[id]=1}
 // release: out of the story for a while, not permanent
 const seated=new Set();for(const ch of CHALL)for(const m of members(ch))seated.add(m.id);
 for(const k of Object.keys(C.f)){const id=+k;if(C.pin[id]||K.has(id)||seated.has(id))continue;if(q-(C.seen[id]==null?q:C.seen[id])<(C.met[id]?CAST.LEAVE:CAST.FILL))continue;
  const f=C.f[id],m=who(id);C.rel[f]=[q,m?pfBandOf(ageFor(m)):0,CAST.GAP,id];C.old[id]=f;delete C.f[id]}
 for(const f of Object.keys(C.rel)){const r=C.rel[f],m=who(r[3]);if(m&&(m.now||seated.has(m.id)))r[4]=q}
 let hold=castHold();const legN=new Map(),front=castFront();
 // Place people with fewer compatible looks first within each priority tier.
 const options=new Map(),pending=[...K].filter(([id])=>C.f[id]==null);
 if(pending.length){
  castBench(C,pending,hold);hold=castHold();
  castBench(C,pending,hold,true);hold=castHold();
 }
 if(pending.length>1)for(const [id,t] of pending)if(t!=="fill"&&who(id)){
  const a=lookOf(who(id));
  options.set(id,new Set(PFL.filter(e=>!hold.has(e.i)&&!(C.out&&PF_OUT.has(e.i))&&pfCompatible(a,e)).map(castType)).size);
 }
 // Within the same proximity tier, prefer caucus colleagues and then
 // senior members over an arbitrary ID. Only spend uncommitted stock.
 const reserve=castReserve();
 const peers=new Map();
 if(castAvail()>=reserve)for(const [id,t] of pending)if(t==="fill"){
  const m=who(id);if(m)peers.set(id,{party:m.p===G.me.p?1:0,years:m.yrs||0});
 }
 const peerOrder=(a,b)=>(CAST.rank.get(a)||0)-(CAST.rank.get(b)||0)
  ||(peers.get(b)?.party||0)-(peers.get(a)?.party||0)
  ||(peers.get(b)?.years||0)-(peers.get(a)?.years||0);
 const order=pending.sort((a,b)=>({pin:0,act:1,fill:2}[a[1]])-({pin:0,act:1,fill:2}[b[1]])||(a[1]==='fill'?peerOrder(a[0],b[0]):(options.get(a[0])||0)-(options.get(b[0])||0))||a[0]-b[0]);
 for(const [id,t] of order){if(C.f[id]!=null)continue;const m=who(id);if(!m||m.P)continue;if(t==="fill"){if(castAvail()<reserve)break;const g=lookOf(m).g,n=castHalf();if(castFree(g,n,hold)<n)continue}if(t==="act"&&!front.has(id)&&!castSpare(m,hold)&&!(C.dk&&q<CAST.GAP&&castDesk(id)&&castFree(lookOf(m).g,CAST.CHAIRS/2+1,hold)>CAST.CHAIRS/2&&castFree(lookOf(m).g,999,hold)+castSoon(lookOf(m).g)>=24/* chairs in the four chambers */))continue;let f=castPick(m,hold,legN,q,t,K);if(!f&&why==="quarter"/* only as time passes: opening a career or a page changes no face */&&(t==="pin"||front.has(id))&&castRecycle(lookOf(m).g,K,seated)){hold=castHold();f=castPick(m,hold,legN,q,t,K)}if(f){C.f[id]=f;hold=castHold()}}
 for(const f of Object.keys(C.rel))if(q-castGone(f)>CAST.GAP*2)delete C.rel[f];
 return castStats()}
// The last resort for a leader or chair when no painting is left: a minor figure's comes back, once they have been out of every post and out of the player's story for the full 15 years.
// The owner's rule: insignificant retired people may be reused after 15 years or more, significant historical figures never. Presidents and Vice Presidents, governors, justices, nicknamed people,
// and everybody the player has a memory of, liked or fought keep theirs for good; a floor leader of 15 years ago whom the player never dealt with does not. Whoever has been gone longest goes first; returns whether one came free.
const castNoted=m=>(m.car||[]).some(e=>!/^Lost the race|nomination/.test(e.t)&&/President|president|overnor|Supreme Court|the court/.test(e.t));
function castRecycle(g,K,seated){const C=G.cast,q=G.n.q;let best=null,bq=1e9;
 for(const k of Object.keys(C.f)){const id=+k,m=who(id);if(!m||m.P||K.has(id)||seated.has(id)||m.now||!m.out||(lookOf(m).g||0)!==(g||0)||courtPortraits.has(C.f[k]))continue;
  const gone=castMax(m.out.q||0,C.seen[id]||0);if(q-gone<CAST.GAP||m.rv||m.bt>0||m.nk||m.gv||Math.abs(relPeek(m))>=10||(m.mem||[]).some(castSig)||castNoted(m))continue;
  if(gone<bq||gone===bq&&id<best){best=id;bq=gone}}
 if(best==null)return false;const f=C.f[best],m=who(best);C.rel[f]=[bq,pfBandOf(ageFor(m)),CAST.GAP,best];C.old[best]=f;delete C.f[best];delete C.pin[best];return true}
// After three presidential terms, preserve stock for turnover before
// released portraits can return (15 years). The four chambers have 24
// chairs and eight floor leaders. Returning holders may reclaim their
// own available portraits even when new acquaintances have to wait.
// Somebody with an open matter on the player's desk is looked at while the player decides. They get a painting from the stock kept for future chairs,
// while it costs no leader or chair theirs: only before the first rested paintings come back (year 15), until half of the stock is left, and when what is free and
// what comes back within three years together cover the 24 chairs of the four chambers. Measured without these limits, leaders and chairs paid for it.
// Careers begun before 2027-01-02 (no G.cast.dk) keep the earlier rule.
// How many paintings of this kind end their 15 years within three years: that many of the stock can be spent without leaving a future chair short.
const castSoon=g=>{const C=G.cast,held=new Set(Object.values(C.f)),ix=pfIdx();let n=0;for(const f of Object.keys(C.rel)){const e=ix.get(f),w=G.n.q-castGone(f);if(e&&e.g===(g||0)&&!held.has(f)&&!(C.out&&PF_OUT.has(f))&&w<CAST.GAP&&w>=CAST.GAP-12)n++}return n};
const castDesk=id=>(G.sto||[]).some(s=>s.st==="open"&&(s.mid===id||s.lid===id));
function castSpare(m,hold){
 const C=G.cast;
 if(C.old[m.id]&&!hold.has(C.old[m.id]))return true;
 const free=castFree(lookOf(m).g,CAST.CHAIRS+castWait()+1,hold);
 // The four chambers have 24 chairs in total. When both stocks together can cover
 // two full sets of chairs, allow a contact to use the surplus over one set.
 // Keep the established first twelve years, save mappings and cooldown unchanged.
 if(free>24+castWait()&&castAvail()>48+2*castWait())return true;
 return free>CAST.CHAIRS+castWait()||(free>castKeep()&&(G.n.q<=48||castAvail()>=CAST.FRONT))
}
// When the 15 years of a released painting began: the last quarter its holder had a post or a seat, or was in the player's story, whichever came last. While they hold a post the years do not run at all, and
// they start again whenever somebody comes back to office and leaves (rel[f][4], written by castSync, is the last quarter they were seen in one). A holder of whom nothing is known counts from the day it was put away.
function castGone(f){const C=G.cast,r=C.rel[f];if(!r)return-1e9;const m=who(r[3]),p=r[4]==null?-1e9:r[4];if(!m)return r[0];if(m.now||!m.out&&r[4]==null&&chOf(m))return G.n.q;return m.out&&Number.isFinite(m.out.q)?castMax(p,castMax(m.out.q,C.seen[r[3]]||0)):castMax(p,r[0])}
// How many paintings that could suit this presentation (men's and women's are separate stocks) can be given out now; stops counting at `most`.
function castFree(g,most,hold){const C=G.cast,q=G.n.q,h=hold||castHold(),pe=castPlayerFace();let n=0;g=g==null?0:g;for(const e of PFL)if(e.g===g&&e.i!==pe&&!h.has(e.i)&&!(C.out&&PF_OUT.has(e.i))&&!(C.rel[e.i]&&q-castGone(e.i)<CAST.GAP)&&++n>=most)break;return n}
function castAvail(){const C=G.cast,held=new Set(Object.values(C.f)),pe=castPlayerFace();let cool=0;for(const f of Object.keys(C.rel))if(!held.has(f)&&f!==pe&&G.n.q-castGone(f)<CAST.GAP)cool++;if(C.out)for(const f of PF_OUT)if(f!==pe&&pfIdx().has(f))cool++;return PFL.length-held.size+[...held].filter(f=>courtPortraits.has(f)).length-cool-(pe&&!held.has(pe)?1:0)}
function castStats(){const C=G.cast,R=pid75Roster(),K=castKnown(),by=new Map();let painted=0,known=0,kPainted=0,fill=0,fillPainted=0;
 for(const [,id,m] of R){const f=castFaceOf(id);if(f){painted++;by.set(f,(by.get(f)||0)+1)}}
 const kb=new Map();for(const [id,t] of K){const f=castFaceOf(id);if(t==='fill'){fill++;if(f)fillPainted++}else{known++;if(f)kPainted++}if(f)kb.set(f,(kb.get(f)||0)+1)}
 let shared=0;for(const n of by.values())if(n>1)shared+=n;let ks=0;for(const n of kb.values())if(n>1)ks+=n;
 return{roster:R.length,painted,gaps:R.length-painted,distinct:by.size,sharedPeople:shared,sharedGroups:[...by.values()].filter(n=>n>1).length,library:PFL.length,reused:0,migrated:0,gapIds:[],
  avail:castAvail(),known,knownPainted:kPainted,knownGaps:known-kPainted,seated:fill,seatedPainted:fillPainted,knownShared:ks,pinned:Object.keys(C.pin).length,released:Object.keys(C.rel).length,free:PFL.length-new Set(Object.values(C.f).filter(f=>!courtPortraits.has(f))).size,legacy:0}}
const _castSync=pid75Sync,_castRoster=pid75Roster,_castStats=pid75Stats,_castPick=pfPick,_castSvg=portraitSvg;
pid75Roster=function(){return CAST.quiet?[]:_castRoster.apply(this,arguments)};
pid75Sync=function(why){
 if(!p75On()||!PFL.length||typeof G=="undefined"||!G||!G.me||!G.n)return _castSync.apply(this,arguments);
 // Casting begins only with a brand-new career. Any other career (a save from an older build, or a game that already has faces) keeps the old allocation exactly: nothing it shows ever changes.
 if(!G.cast)G.cast=(why==="new"&&G.n.q===0&&!G.pf75)?castFresh():{v:1,off:1};
 if(G.cast.off)return _castSync.apply(this,arguments);
 let r;CAST.quiet=1;try{r=_castSync.apply(this,arguments)}finally{CAST.quiet=0}
 return castSync(why)};
pid75Stats=function(){return castOn()?castStats():_castStats.apply(this,arguments)};
pfPick=function(m){if(!castOn()||!m||m.P)return _castPick(m);const id=m.id;if(typeof id!=="number"||!(id>0))return null;const f=castFaceOf(id);return castStage(f&&(pfIdx().get(f)||courtPortraits.get(f))||null,m)};
pfPick.memo=_castPick.memo;
// Directory nameplate: state outline, initials, party, seat. Used wherever nobody has been cast yet. Escaped, no image, no allocation.
function castSeat(m){for(const ch of CHALL){if(members(ch).includes(m)){const d=m.dist,st=m.st||G.home||"";return ch==="USS"?["U.S. Senate",st]:ch==="USH"?["U.S. House",st+(d?"-"+d:"")]:ch==="SS"?["State Senate",st+(d?" SD "+d:"")]:[loHouse(st),st+(d?" HD "+d:"")]}} // not in a chamber: say what they do now, and "Former" only of somebody who has left office
 const st=m.st||"",X=(G.sx&&G.sx.gv)||{},A=(G.ex&&G.ex.ag)||{};if(m===G.gov||G.gov&&m.id===G.gov.id)return["Governor",G.home||st];if(G.prs&&m.id===G.prs.id)return["President",""];for(const k in X)if(X[k]===m.id)return["Governor",k];
 for(const l in A)for(const a of A[l]||[])if(a.head===m.id)return["Department head",l==="S"?G.home:""];for(const B of Object.values((G.ct&&G.ct.sc)||{}))if((B||[]).some(j=>j===m.id||j&&j.id===m.id))return["Justice",st];
 return[m.out?(m.out.how==="candidate"?"Candidate":"Former"):"",st]}
const CAST_PARTY={D:"Dem",R:"Rep",I:"Ind"};
// The outline of the state a member represents, from the game's own map data (US Census boundaries), framed to fill its box. Pure and cached.
const CAST_MAP=new Map();
function castState(st){if(!CAST_MAP.has(st)){const d=typeof MAPD!=="undefined"&&MAPD[st]&&MAPD[st].d;let o="";
 if(d){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)){const x=+p[1],y=+p[2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  o=`<svg class="pf-state" aria-hidden="true" focusable="false" viewBox="${[x0,y0,x1-x0,y1-y0].map(v=>+v.toFixed(1)).join(" ")}"><path vector-effect="non-scaling-stroke" d="${d}"/></svg>`}
 CAST_MAP.set(st,o)}return CAST_MAP.get(st)}
function castPlate(m,sz,cls){const s=Math.max(16,Math.min(1024,Number(sz)||64)),h=Math.round(s*1.2),nm=String(m.nm||"").replace(/<[^>]*>/g,""),w=nm.split(/\s+/).filter(Boolean),
 ini=((w[0]||"?")[0]+(w.length>1?w[w.length-1][0]:"")).toUpperCase(),p=m.p==="D"||m.p==="R"?m.p:"I",seat=s>=40?castSeat(m):["",""];
 return`<span class="pt pf-plate pf-plate-${p}${s<36?" pf-plate-xs":""} ${esc(cls||"")}" ${typeof ppPlate=="function"&&naOn()?ppPlate(ppPal(m)):""}role="img" aria-label="${esc(nm+", "+(CAST_PARTY[p])+(seat[0]?", "+seat[0]:"")+(seat[1]?" "+seat[1]:""))}" style="--pw:${s}px;--ph:${h}px">${s>=40?castState(m.st||G.home):""}<u>${CAST_PARTY[p]}</u><b>${esc(ini)}</b><i>${esc(seat[0])}</i><s>${esc(seat[1])}</s></span>`}
portraitSvg=function(m,sz,cls){if(castOn()&&m&&!m.P&&pfOn()&&!pfPick(m))return castPlate(m,sz,cls);return _castSvg.apply(this,arguments)};
// A newspaper prints a photograph when it has one. The front page always does; an older or inside story about somebody the player has never met runs without.
const pressPhoto=m=>!castOn()||!m||m.P||!!pfPick(m);
// A dealing is an explicit action: the person it concerns is cast at once, so their painting shows on the same screen. Seat-only people wait for the quarter.
// Executive succession can happen between quarter boundaries. The new
// governor or president now works with the whole bench. Cast at the
// handoff itself so merely opening Courts never changes a save.
const _castExec=setExec;
setExec=function(k,w){
 const result=_castExec.apply(this,arguments);
 if(castOn()&&w===G.me&&G.ct&&G.ct.sc){
  const ids=G.ct.sc[k==="gov"?"S":"F"]||[];
  for(const id of ids)if(castReal(id)){
   castMeet(id);
   if(G.cast.f[id])G.cast.pin[id]=1;
  }
 }
 return result;
};
const _castRemember=remember;
remember=function(m,k,w){const r=_castRemember.apply(this,arguments);
 try{if(castOn()&&!CAST.quiet&&castSig({k,w})&&m&&!m.P&&typeof m.id==="number"&&m.id>0&&G.cast.f[m.id]==null&&who(m.id)===m)castNow(m)}catch(e){}return r};
// Sitting down with somebody, or finding their request on the desk, is a first encounter too: they are painted on that same screen.
function castMeet(id){if(!castOn()||CAST.quiet||!castReal(id))return false;const m=who(id);if(G.cast.f[id]==null){castNow(m);return G.cast.f[id]!=null}G.cast.met[id]=1;G.cast.seen[id]=G.n.q;return false}
const _castTalk=talk,_castPost=post;
talk=function(mid){const r=_castTalk.apply(this,arguments);if(G.met&&G.met[mid]===G.n.q&&castMeet(mid))render();return r};
post=function(){const it=_castPost.apply(this,arguments);if(it&&it.st==="open")castMeet(it.mid);return it};
// Working a bill, the player bargains with the members it turns on: the swing votes on the player's newest bill are painted when it is introduced (SWINGN) and the nearest SWINGQ at each new quarter, while SWING paintings
// that suit them are free. Opening a screen hands out nothing. They are not "met" by this: if they leave office without ever dealing with the player, their painting is put away sooner. Later in a long career
// a swing vote is painted at the meeting, as before.
function castBill(n){if(!castOn()||CAST.quiet||typeof swing!="function"||G.off<0)return;const b=(G.bills||[]).filter(x=>x.sp&&x.sp.id===0&&!x.req&&x.ch===pch()&&(x.st==="committee"||x.st==="calendar")).sort((a,c)=>c.id-a.id)[0];if(!b)return;
 for(const x of swing(b).slice(0,n))if(castReal(x.m.id)&&G.cast.f[x.m.id]==null&&castPrints(x.m.id,CAST.SWING))castNow(x.m,1)}
const _castFile=fileBill;
fileBill=function(b){const r=_castFile.apply(this,arguments);if(b&&b.sp&&b.sp.id===0)try{castBill(CAST.SWINGN)}catch(e){}return r};
// A headline written between quarters can take over the front page: whoever it is about is cast as it is printed. During a quarter only the final front page counts.
const _castTick=tick;
function castPrint(){if(castOn()&&!CAST.quiet&&!CAST.tick&&G.n){const m=castLead();if(m&&castPrints(m.id))castMeet(m.id)}} // called by news()
tick=function(){CAST.tick=1;try{return _castTick.apply(this,arguments)}finally{CAST.tick=0;if(CAST.SWINGQ)try{castBill(CAST.SWINGQ)}catch(e){}}};
// During the first twelve years a direct meeting can use the two extra
// reserve slots left after the retired faces were excluded. Never borrow
// from the six leadership slots, recycle early or change a saved identity.
function castMeetingSpare(m,h){
 return G.n.q<=48 && G.met?.[m.id]===G.n.q && castFree(lookOf(m).g,CAST.KEEP+castWait()+1,h)>CAST.KEEP+castWait();
}
function castNow(m,seat){const C=G.cast,q=G.n.q;C.seen[m.id]=q;if(!seat)C.met[m.id]=1;const h=castHold(),f=(castSpare(m,h)||!seat&&castMeetingSpare(m,h))?castPick(m,h,new Map(),q,seat?"fill":"act"):null;if(f){C.f[m.id]=f;castHold()}}
