"use strict";
// ============================================================================================================
// Milestone 9: the LIVING WORLD and the STORY ENGINE.
//   World: persistent businesses (G.sx.biz), journalists (G.sx.jr) and a governor for every other state (G.sx.gv, people in G.pool)
//   act on their own objectives every quarter, whether or not the player is involved; every one of them keeps a memory log (remember()).
//   Stories: multi-stage situations spawned from ACTUAL simulation conditions (margins, rents, agency backlog, reserves, rulings…).
//   A story has a cast of persistent participants, an underlying cause, a timeline, and decision points whose options depend on the
//   player's office, relationships and earlier actions. Options act on the real simulation (jobs, money, laws, agencies, memories).
//   Templates live in stories.js (STY registry): scan() → candidates, step(s) → autonomous progress, ask(s) → decision card, act(s,oid).
// ============================================================================================================
const STY={},BN1=["Apex","Harbor","Meridian","Liberty","Granite","Summit","Prairie","Atlas","Keystone","Beacon","Frontier","Crescent","Heritage","Cardinal"],
 BN2={0:["Energy","Grain Cooperative","Farms"],1:["Steel","Motors","Machinery","Fabrication"],3:["Foods","Logistics","Markets"],5:["Software","Labs","Systems"],6:["Medical Group","Health"],7:["Resorts","Hospitality"],2:["Builders","Homes"],4:["Bancorp","Credit"]},
 SXC={crw:["#6aa58a","people","Volunteer team"],prj:["#5b9a6a","office","Community project"],clo:["#c9863e","fire","Employer"],site:["#5b9a6a","coin","Investment"],hou:["#7aa7d9","office","Housing"],cor:["#b55a5a","gavel","Integrity"],agf:["#b55a5a","bell","Agency failure"],inf:["#d9a441","chart","Infrastructure"],crt:["#9a8ac9","laws","Courts"],fed:["#c97a9a","flag","Federal-state"],chr:["#c9a24e","star","Career"],int:["#7aa7d9","mic","Press"],con:["#b08968","people","Constituent"],rvl:["#b55a5a","people","Rivalry"],ald:["#6aa58a","people","Ally"],out:["#8a93a6","flag","Rebuilding"],
  // An untitled kind used to fall back to the plant-closure entry, so a special
  // election arrived on the desk labelled "Employer". Every kind now names itself.
  spe:["#c9a24e","ballot","Special election"],vac:["#c9a24e","people","Vacant seat"],ele:["#7aa7d9","ballot","Election"],
  // The fallback for an unnamed kind is neutral; it must never borrow another kind's
  // meaning (a special election used to be filed under "Employer").
  // Every kind has a name of its own (tests/dull-stretches.test.js checks the registry).
  gra:["#5b9a6a","people","Neighborhood"],grb:["#7aa7d9","ballot","County party"],grc:["#b55a5a","fire","Opposition research"],grd:["#c9a24e","ballot","Petition drive"],gre:["#7aa7d9","mic","Candidate forum"],grf:["#9a8ac9","people","Endorsements"],
  pro:["#9a8ac9","people","Your protégé"],sig:["#c9a24e","laws","Signature issue"],bur:["#b55a5a","book","Unfinished business"],
  ins:["#d9a441","chart","Insurance"],bud:["#d9a441","coin","State budget"],sec:["#c9863e","chart","Industry"],vpa:["#7aa7d9","people","Vice President"],
  gen:["#8a93a6","book","Developing situation"]},
 OUTX={led:{beat:["economy","government"],aud:"the whole state",w:{clo:1,site:1,hou:1,cor:1,agf:1,inf:1,crt:1,fed:1,int:1}},her:{beat:["labor","housing","corruption"],aud:"cities and union halls",w:{clo:1.4,site:.7,hou:1.5,cor:1.3,agf:1.3,inf:1,crt:1,fed:.9,int:1}},dis:{beat:["taxes","regulation","spending"],aud:"small towns and business owners",w:{clo:.9,site:1.3,hou:.7,cor:1.3,agf:1.2,inf:.9,crt:1,fed:1.3,int:1}}};
const sxs=()=>G.sx.st,sxOpen=()=>G.sx.st.filter(s=>s.open),sxLv=()=>[0,1,3].includes(G.off)?"S":[2,4,5].includes(G.off)?"F":"N",sxExec=()=>G.off==1||G.off==2,
 sxM=m=>usdM(m),sxSlot=()=>{if(G.cap<1){msg="Your schedule is full this quarter.";return false}G.cap--;return true},
 sxLock=(c,t)=>c?null:t,sxBiz=id=>G.sx.biz.find(b=>b.id==id),sxJr=id=>G.sx.jr.find(j=>j.id==id),sxGov=st=>st==G.home?G.gov:who(G.sx.gv[st]),sxHome=s=>s.sc==G.home;
// the story world runs on its own seeded random stream so that adding people, firms and stories never reshuffles the rest of the simulation
function sxRng(fn){const X=G.sx,keep=R;R=X.r!=null?X.r:(keep^0x5bd1e995)|0;try{return fn()}finally{X.r=R;R=keep}}
function sxPerson(dl,p,st=G.home){const p0=G.pid,m=nmem(dl,p,undefined,st,G.sx.pid);G.pid=p0;m.id=G.sx.pid++;if(typeof bornAt==="function"){bornAt(m,26+hs(m.id,173)*38);lifeSet(m)}return m}
function sxInit(){const X=G.sx=G.sx||{sid:1,st:[],cl:{},biz:[],jr:[],gv:{},pr:[],hist:[],halt:null,bid:1,seen:{},pid:50000};if(!X.pid)X.pid=50000;return sxRng(()=>sxInit0(X))}
function sxInit0(X){
 if(!X.biz.length){const ids=Object.keys(G.S),W=ids.map(i=>G.S[i].pop);for(let i=0;i<26;i++){let r=rnd()*W.reduce((a,b)=>a+b,0),st=ids[0];for(let k=0;k<ids.length;k++){r-=W[k];if(r<=0){st=ids[k];break}}
   const ind=pick([1,1,0,3,5,5,6,7,2]);sxNewBiz(st,ind)}}
 if(!X.jr.length){const outs=["led","her","dis","led","her","dis","led"],beats=["economy","labor","taxes","government","corruption","regulation","housing"];
  outs.forEach((o,i)=>X.jr.push({id:"J"+(i+1),nm:newName(),out:o,beat:beats[i],skep:+(.3+.6*rnd()).toFixed(2),mem:[],log:[],scoops:0,reg:i%3}))}
 for(const [i,j] of X.jr.entries())if(!Number.isInteger(j.birthYear))bornAt(j,24+hs(i+1,183)*34);
 for(const id in G.S){if(id==G.home||X.gv[id]&&who(X.gv[id]))continue;const s=G.S[id],p=rnd()<.5+s.lean/100?"D":"R",m=Object.assign(sxPerson(s.lean,p,id),{now:"Governor of "+id,st:id,ag:rnd(),hi:2,yrs:Math.floor(rnd()*6),gv:1,ap:50+gs()*8,gq:G.n.q+4*(1+Math.floor(rnd()*4)),cmp:.5});
  G.pool=G.pool||{};lifeSet(generationMember(m,"GOV"),lifeMin("GOV",id));G.pool[m.id]=m;X.gv[id]=m.id;chron(m,`Took office as governor of ${id}`)}
 return X}
function sxNewBiz(st,ind){const X=G.sx,s=G.S[st],b={id:"B"+X.bid++,nm:pick(BN1)+" "+pick(BN2[ind]||["Group"]),st,ind,emp:Math.round(s.pop*1e6*s.ls*.0006*(.4+rnd()*1.6)/10)*10,mood:0,mem:[],log:[],ceo:newName(),since:G.n.q};X.biz.push(b);return b}
// ---- entities in a story cast
const CAST_ICON={p:"people",b:"coin",j:"mic",g:"flag",a:"office"};
function sxEnt(c){if(!c)return null;if(c.k=="p"){const m=who(c.id);return m?{nm:m.nm,o:m,rel:m.rel,sub:m.now||jobSay(m)||"",p:m.p}:{nm:c.nm||"a former official",sub:"",o:null}}
 if(c.k=="b"){const b=sxBiz(c.id);return b?{nm:b.nm,o:b,rel:relPeek(b),sub:`${b.ceo}, ${IND[b.ind][1].toLowerCase()} · ${sn(b.st)}`}:{nm:c.nm||"a company",o:null,sub:""}}
 if(c.k=="j"){const j=sxJr(c.id);return j?{nm:j.nm,o:j,rel:relPeek(j),sub:`${OUT[j.out].n} · ${j.beat} reporter`}:{nm:"a reporter",o:null,sub:""}}
 if(c.k=="g")return{nm:GNAME(c.id),o:null,rel:(G.grp[c.id]||{}).rel||0,sub:"interest group"};
 if(c.k=="a"){return{nm:(AGT[c.l]||{})[c.id]||c.id,o:null,rel:0,sub:c.l=="F"?"federal agency":"state agency"}}return{nm:c.nm||"?",o:null,sub:""}}
function sxRem(c,k,w,t){const e=sxEnt(c);if(!e)return;if(c.k=="g"){const g=G.grp[c.id];if(g)g.rel=cl(g.rel+w,-100,100);return}if(e.o)remember(e.o,k,w,t,0)}
// ---- stories
// Stable actor references, not names or invented narrative connections. Agency IDs need jurisdiction.
function sxCastKeys(cast){return [...new Set(Object.values(cast||{}).filter(c=>c&&c.id!=null&&["p","b","j","g","a"].includes(c.k)).map(c=>[c.k,c.k==="a"?c.l||"":"",String(c.id)].join(":")))].sort()}
function sxPrior(k,sc,cast,q,hist){
 const keys=sxCastKeys(cast);
 return (hist||[]).filter(h=>h.sc===sc&&h.end<=q&&q-h.end<=24&&h.you>0&&h.t&&h.out&&Array.isArray(h.actors)&&h.actors.some(a=>keys.includes(a))&&h.k===k).sort((a,b)=>b.end-a.end||b.id-a.id)[0]||null
}
function sxMake(k,sc,cast,d,why,slant){const X=G.sx,s={id:X.sid++,k,q:G.n.q,t0:G.n.q,sc,stg:0,open:1,cast,d:d||{},log:[],act:[],why:why||"",slant:slant||{},pend:0,ign:0,urg:0};const prev=sxPrior(k,sc,cast,G.n.q,X.hist);if(prev)s.prior={id:prev.id,t:prev.t,out:prev.out,end:prev.end};X.st.push(s);return s}
function sxLog(s,t,you){s.log.push({q:G.n.q,d:dt(),t,y:you?1:0})}
// A receipt belongs to one particular prompt, never the story as a whole.
const sxReceiptDue=it=>it.q+(it.dl==null?2:it.dl);
function sxReceiptMatches(s,it){return !!(s&&s.open&&s.pend&&it&&it.k==="sx"&&it.sid==s.id&&
 (it.stage==null?it.key==="sx"+s.id+"-"+s.stg:it.stage===s.stg)&&
 sxReceiptDue(it)===s.due&&(s.askId==null||it.id===s.askId))}
// Out of office from election night on: a decision that came with the office (an embassy, a bill to sign) leaves the desk at once, not a quarter later. Matters a private citizen can act on stay.
function sxLeftOffice(){if(G.off>=0||!G.sx)return;for(const it of G.inbox)if(it.k==="sx"&&it.st==="open"&&it.of>=0){const s=G.sx.st.find(x=>x.id==it.sid);if(!s||OUTK.includes(s.k))continue;sxRetire(s,"You left office before you answered; the matter passed to your successor.");s.pend=0;delete s.askId;s.suc=1;if(G.sx.halt&&G.sx.halt.sid==s.id)G.sx.halt=null}
 for(const s of sxOpen())if(s.k==="con")sxEnd(s,`You left office; your successor’s staff took over ${who(s.cast.c.id)?.nm||"the"}’s case.`)}
function sxRetire(s,reason){for(const it of G.inbox)if(it.k==="sx"&&it.sid==s.id&&it.st==="open"){it.st="done";it.res=reason;it.end=G.n.q}
 if(G.sx.halt&&G.sx.halt.sid==s.id)G.sx.halt=null}
// How the matter stands now, in the words the page opens with. Most stories keep the reason they began with; a waiting case goes on waiting (STY[k].whyNow). The record of how it began ("Opened", "How this started") keeps s.why.
function sxWhy(s){const T=STY[s.k];return T&&T.whyNow?T.whyNow(s):s.why}
const sxWhy0=s=>{const T=STY[s.k];return T&&T.whyNow?String(s.why).replace("has waited","had waited"):s.why};
function sxStage(s,n){sxRetire(s,"The situation moved to a new stage.");s.stg=n;s.t0=G.n.q;s.pend=0;delete s.askId}
// Some choices close their story before the handler returns. Credit the action in progress, also in the player's career history.
let sxActing=null;
function sxResolveChoice(s,T,oid){const previous=sxActing;sxActing=s;try{return T.act(s,oid)}finally{sxActing=previous}}
function sxEnd(s,t){if(!s.open)return;s.open=0;s.end=G.n.q;if(t)sxLog(s,t);const X=G.sx,you=s.act.length+(sxActing===s?1:0);X.hist.unshift({id:s.id,k:s.k,q:s.q,end:G.n.q,sc:s.sc,t:s.t,out:t||"",you,actors:sxCastKeys(s.cast)});if(s.t&&s.sc)alog("crisis",`${sn(s.sc)}: ${s.t}${t?" — "+t:""}`,{w:you?2:1,st:s.sc,ids:you?[0]:[]});if(X.hist.length>40)X.hist.pop();
 s.pend=0;delete s.askId;sxRetire(s,s.t?`${/“/.test(s.t)?s.t:`“${s.t}”`} closed: ${t||"the story ended."}`:(t||"Overtaken by events."))}
// the three outlets report each development in their own way; interest depends on theme, region and their investigative priorities
function sxCover(s,h,d,her,dis){const X=G.sx,lean=G.S[s.sc]?G.S[s.sc].lean:0;news(h,d);
 for(const o of["led","her","dis"]){const w=(OUTX[o].w[s.k]||1)*(o=="her"?1+Math.max(0,lean)/60:o=="dis"?1+Math.max(0,-lean)/60:1)*(s.sc==G.home?1.3:1);if(hn(s.id*7+G.n.q,o.length+s.stg)>.42*w+.25&&o!="led")continue;
  X.pr.unshift({sid:s.id,k:s.k,q:G.n.q,o,sc:s.sc,h:o=="her"&&her?her:o=="dis"&&dis?dis:h,d:d+(o=="her"&&s.slant.her?" "+s.slant.her:o=="dis"&&s.slant.dis?" "+s.slant.dis:"")})}
 if(X.pr.length>90)X.pr.length=90}
// a decision the player may take part in
// every option is single-use within a stage (statements, endorsements, orders, promises and drafted bills can't be repeated for free; the draft stays in the Drafting tab); counted options opt out with rep
const SXREP=["work","ign"];
function sxAskOf(s){const T=STY[s.k];if(!T||typeof T.ask!=="function")return null;const a=T.ask(s);if(!a)return a;for(const o of a.opts)if(!o.lock&&!o.rep&&!SXREP.includes(o.id)&&s.used&&s.used[s.stg+":"+o.id])o.lock="already done at this stage";for(const o of a.opts)if(!o.lock&&/\(1 slot/.test(o.l)&&G.cap<1)o.lock="your schedule is full this quarter";return a}
// The single source of truth for what a story offers the player right now. Buttons, banners, notifications and the case file all read this.
//  decide  - a live decision with at least one available option (deadline in due)
//  wait    - you have acted and the world has not answered yet
//  read    - nothing to decide; the file is a briefing (or an investigation for integrity cases)
//  outcome - the story is over
function sxLiveAsk(s){if(!s.open||!s.pend||s.sc!=G.home||s.due<G.n.q)return null;const a=sxAskOf(s);return a&&a.opts.some(o=>!o.lock)?a:null}
// A step the player took, told as what came of it: the log keeps "You: <answer> (1 slot) \u2014 <result>", the page shows the result.
const sxSay=t=>String(t||"").replace(/^You: .+? \u2014 (?=\S)/,"");
// The stamp on a file nobody can act on: a matter that has been settled, or given up on, is not "developing".
function sxStamp(s){const d=s.d||{};return d.res||d.win?"DECIDED":s.k=="con"&&s.stg>0?"IN THE PAPERS":"DEVELOPING"}
function sxStatus(s){if(!s.open)return{k:"outcome",lbl:"View outcome",stamp:"CLOSED"};
 const a=sxLiveAsk(s);if(a&&s.k=="out"&&!s.loud)return{k:"read",a,left:0,lbl:"Open your desk",stamp:s.plan?"PLAN UNDER WAY":"NOT STARTED"};
 if(a){const left=s.k==="pvs"?0/* the bill itself is decided when this quarter ends */:s.due-G.n.q;return{k:"decide",a,left,lbl:left<=0?"Decide now":"Review decision",stamp:s.urg?"BREAKING":"YOUR CHOICE"}}
 if(s.sc!=G.home)return{k:"read",lbl:"Read briefing",stamp:sxStamp(s)};
 if(s.acted||s.act.some(x=>x.q==G.n.q))return{k:"wait",lbl:"Awaiting response",stamp:"AWAITING RESPONSE"};
 return{k:"read",lbl:s.k=="cor"?"View investigation":"Read briefing",stamp:sxStamp(s)}}
// A decision you put off (chose to wait, or let the deadline pass) comes back with a line saying so and what has been recorded since,
// so it is never the same text twice. Reads the story log only.
function sxReturn(s){const la=s.la;if(!la||la.stg!==s.stg)return"";
 const off=(s.ign||0)>la.ig||(s.mute&&s.mute.stg===s.stg&&s.mute.q>la.q);if(!off)return"";
 const nw=s.log.filter(x=>x.q>la.q&&!x.y).map(x=>x.t).slice(-2);
 return`You put this off in ${la.d}. ${nw.length?"Since then: "+nw.map(t=>t.replace(/[.]$/,"")).join("; ")+".":"Nothing new has been recorded since."} `}
// The desk card lists the choices that can be made now, or only the few that fit when the story names them (a.top); the rest stay in the case file.
// A story choice can itself use "go"; keep opening the file distinct from it.
function sxReceiptOptions(a){const opts=a.opts.filter(o=>!o.lock&&(!a.top||a.top.includes(o.id))).map(o=>({id:o.id,l:o.l,...(Number.isSafeInteger(o.actor)?{actor:o.actor}:{})}));return opts.concat([{id:opts.some(o=>o.id==="go")?"sxfile":"go",l:a.top?"See every other choice":"Open the case file"}])}
function sxAsk(s,urg){if(!s.t&&STY[s.k]&&STY[s.k].title)s.t=STY[s.k].title(s);if(!s.open||s.sc!=G.home)return;const a=sxAskOf(s);if(!a||!a.opts.some(o=>!o.lock)||s.pend)return;sxRetire(s,"Superseded by a new decision.");s.pend=1;s.asked=1;s.acted=0;s.due=G.n.q+(a.dl==null?2:a.dl);s.urg=urg?1:0;
 const e=a.mid?{mid:a.mid}:{},it=post("sx",{key:"sx"+s.id+"-"+s.stg,sid:s.id,stage:s.stg,due:s.due,t:a.t,body:sxReturn(s)+a.body,why:a.why,dl:a.dl==null?2:a.dl,opts:sxReceiptOptions(a),pri:urg?3:1,of:G.off,...e});
 s.la={q:G.n.q,stg:s.stg,d:dt(),ig:s.ign||0};
 if(it){s.askId=it.id;if(urg&&!G.sx.halt)G.sx.halt={sid:s.id,t:a.t}}}
// choosing "Wait" means wait: the same stage does not ask again for three quarters (a new stage always may)
function sxMuted(s){return !!(s.mute&&s.mute.stg==s.stg&&G.n.q<s.mute.q)}
// Drawing a card only reads the current options: an offer by a volunteer must not turn into the player's own time when the team changes between clicks.
// Render live prices and choices without changing the saved inbox record.
function sxSectorPrice(s,id){
 if(s.k!=="sec")return null;
 const M=secM(s.d);
 return id==="tax"||id==="ext"?M:id==="train"?Math.round(M*.6):id==="share"?miShare(s)?.cost:null
}
function sxShownReceipt(it){
 if(it.k!=="sx"||it.st!=="open")return it;
 const s=G.sx.st.find(x=>x.id===it.sid);
 if(!["prj","sec","clo"].includes(s?.k)||!sxReceiptMatches(s,it))return it;
 const a=sxLiveAsk(s);
 if(!a)return {...it,opts:[{id:"sxfile",l:"Open the case file"}]};
 const opts=sxReceiptOptions(a);
 if(s.k==="sec")for(const o of opts)o.quote=sxSectorPrice(s,o.id);
 if(s.k==="prj")return {...it,opts};
 const prefix=s.stg===0&&s.why&&it.body?.includes(s.why)?it.body.slice(0,it.body.indexOf(s.why)):"";
 return {...it,opts,t:a.t,body:prefix+a.body,why:a.why}
}
function sxShownOptions(it){return sxShownReceipt(it).opts}
function sxDo(sid,oid,stage,due,askId,actor,quote){return sxRng(()=>sxDo0(sid,oid,stage,due,askId,actor,quote))}
function sxDo0(sid,oid,expectedStage,expectedDue,expectedId,actor,quote){const s=G.sx.st.find(x=>x.id==sid);
 if(!s||!s.open||!s.pend||s.sc!=G.home||s.due<G.n.q||(expectedStage!=null&&s.stg!==expectedStage)||(expectedDue!=null&&s.due!==expectedDue)||(expectedId!=null&&s.askId!==expectedId))return"";
 const T=STY[s.k],a=sxAskOf(s),o=a&&a.opts.find(x=>x.id==oid);
 // Something else can settle the matter, or replace a choice, while the card lies on the desk: say so instead of leaving a button that does nothing.
 if(!o){const it=G.inbox.find(i=>i.st==="open"&&sxReceiptMatches(s,i));if(!a||!a.opts.some(x=>!x.lock&&x.id!="ign")){sxRetire(s,"This was settled before you answered.");s.pend=0;delete s.askId;if(G.sx.halt&&G.sx.halt.sid==sid)G.sx.halt=null;msg="This was settled before you answered."}else{if(it){it.opts=sxReceiptOptions(a);it.body=wdBody(it,a.body)}msg="That choice is no longer open. These are the choices now."}render();return""}
 if(o.lock){msg="Not available: "+o.lock;render();return""}
 if(quote!=null&&quote!==sxSectorPrice(s,oid)){msg="The cost changed. Review the new price before committing funds.";render();return""}
 if(actor!=null&&actor!==o.actor){msg="The project team changed. Review who will do the work and choose again.";render();return""}
 const stage=s.stg,promptId=s.askId,it=G.inbox.find(i=>i.st==="open"&&sxReceiptMatches(s,i)),res=sxResolveChoice(s,T,oid);if(res===false)return"";s.used=s.used||{};s.used[stage+":"+oid]=1;s.act.push({q:G.n.q,d:dt(),t:o.l,r:res||"",stage,id:oid});if(!s.open){const h=G.sx.hist.find(x=>x.id===s.id);if(h)h.you=s.act.length}if(s.stg===stage&&s.askId===promptId)s.acted=1;sxLog(s,`You: ${o.l}${res?" — "+res:""}`,1);if(G.off<0&&typeof runFresh=="function")runFresh();
 // a decision stays open until you say you are done or the deadline passes, so you can do several things in one quarter
 if(!s.open||s.stg!==stage||s.askId!==promptId||!s.pend){if(it){it.st="done";it.res=res||`You chose “${o.l.replace(/ \(1 slot\)$/,"").replace(/“/g,"‘").replace(/”/g,"’")}.”`;it.end=G.n.q}msg=res||"";render();return res||o.l}
 const nx=sxAskOf(s),more=nx&&nx.opts.some(x=>!x.lock&&x.id!="ign");
 if(G.sx.halt&&G.sx.halt.sid==sid)G.sx.halt=null;
 if(oid=="ign"||!more||!s.open||T.once){s.pend=0;if(oid=="ign")s.mute={stg:s.stg,q:G.n.q+4};if(it){it.st="done";it.res=res||`You chose “${o.l.replace(/ \(1 slot\)$/,"").replace(/“/g,"‘").replace(/”/g,"’")}.”`;it.end=G.n.q}}else if(it){it.opts=sxReceiptOptions(nx);it.body=wdBody(it,nx.body)}
 msg=res||"";render();return res||o.l}
// Another state's governor takes a call from Washington or from a fellow governor, not from a state legislator.
const sxCanCall=()=>[1,2,4,5].includes(G.off);
// optional involvement in stories elsewhere: no inbox pressure, just a call or a statement if you want it
function sxOtherGov(s){return (s.cast.g&&s.cast.g.id!=null?who(s.cast.g.id):null)||sxGov(s.sc)}
function sxOther(sid,oid){return sxRng(()=>{const s=G.sx.st.find(x=>x.id==sid);if(!s||!s.open||s.sc==G.home||s.oth||G.off<0||!["call","say"].includes(oid))return;const g=sxOtherGov(s);
 if(oid=="call"){if(!sxCanCall())return render();if(!g){msg="No governor is available to call.";return render()}if(!sxSlot())return render();remember(g,"help",3,"you called to offer support",0);s.oth=1;sxLog(s,`You called Gov. ${g.nm}: “${G.off==1?"It helps to hear it from another governor.":"Washington is watching."}”`,1);s.act.push({q:G.n.q,d:dt(),t:"Called the governor",r:""});msg=`${g.nm} took your call.`}
 else{pub("press",.15,`You spoke up about ${sn(s.sc)}`);remember(g,"note",1,"you commented on their state’s crisis",0);s.oth=1;sxLog(s,"You commented publicly.",1);s.act.push({q:G.n.q,d:dt(),t:"Commented publicly",r:""})}render()})}
function sxInbox(it,oid,done,actor,quote){const s=G.sx.st.find(x=>x.id==it.sid);
 if(!sxReceiptMatches(s,it)){done("This decision is no longer current.");return render()}
 if(oid=="sxfile"||oid=="go"&&!(it.opts||[]).some(o=>o.id==="sxfile")){
  // Older saves can hold two "go" buttons that cannot be told apart: open the file on the first click and separate them for the next one.
  if(oid=="go"&&(it.opts||[]).filter(o=>o.id==="go").length>1){const nav=it.opts.find(o=>o.id==="go"&&o.l==="Open the case file");if(nav)nav.id="sxfile"}
  return sxOpenFile(it.sid)}
 if(s.due<G.n.q)return render();
 if(s.k==="prj"&&(oid==="fund"||oid==="rally")){const shown=it.opts.find(o=>o.id===oid),options=sxShownOptions(it),live=options.find(o=>o.id===oid);
  if(!live||(actor!=null?actor!==live.actor:!shown||shown.l!==live.l||shown.actor!==live.actor)){it.opts=options;msg="The project team changed. Review who will do the work and choose again.";return render()}
  actor=live.actor}
 if(s.k==="sec"&&quote==null&&sxSectorPrice(s,oid)!=null){
  const old=it.opts.find(o=>o.id===oid),live=sxShownReceipt(it).opts.find(o=>o.id===oid);
  if(old&&live&&old.l!==live.l){it.opts=sxShownReceipt(it).opts;msg="The cost changed. Review the new price before committing funds.";return render()}
 }
 const r=sxDo(it.sid,oid,s.stg,s.due,s.askId,actor,quote);
 if(it.st==="open"&&!(s.open&&s.pend))done(r||"Decision closed.")}
function sxExpire(it){const s=G.sx.st.find(x=>x.id==it.sid);if(!sxReceiptMatches(s,it)){it.res=it.res||"This decision is no longer current.";return}
 s.pend=0;delete s.askId;if(G.sx.halt&&G.sx.halt.sid==s.id)G.sx.halt=null;
 if(s.acted){it.res=`You acted on “${s.t||"the story"}”. The time to do more about it has passed.`;return}s.ign++;const T=STY[s.k];const r=T&&T.auto?T.auto(s):"";if(s.k!="out")sxLog(s,"You let the moment pass"+(r?": "+r.replace(/^The /,"the "):"."),1);it.res=`You let the moment pass${s.t?` on “${typeof inQ==="function"?inQ(s.t):s.t}”`: ""}. ${r||"The matter went forward without you."}`}
// ---- the quarterly tick
function sxTick(){sxInit();return sxRng(sxTick0)}
function sxTick0(){const X=G.sx;X.halt=null;if(typeof pfAssign=="function")pfAssign();const q=G.n.q;
 // Old save receipts with dl=0 were posted using a two-quarter fallback.
 // Reconcile their saved inbox deadline without changing any other inbox kind.
 for(const it of G.inbox){if(it.k!=="sx"||it.st!=="open"||it.stage!=null)continue;
  const s=X.st.find(x=>x.id==it.sid);if(!sxReceiptMatches(s,it))continue;
  it.due=sxReceiptDue(it);if(it.due<=q){it.st="expired";it.end=q;sxExpire(it)}}

 govTick();bizTick();ooTick();crewTick();grTick();enTick();frTick();alTick();
 // An out-of-office file cannot outlive the office. Election night stops the clock, so the
 // guard runs here rather than waiting on the story's own step to notice.
 for(const s of sxOpen())if(s.k==="out"&&G.off>=0)sxEnd(s,"You returned to office.");
 // A state matter stays with the state when the player moves to Washington.
 if(sxLv()=="F")for(const s of sxOpen())if(s.sc==G.home&&s.d&&s.d.l=="S")sxEnd(s,"You now serve in Washington, so this is for the state to settle.");
 for(const s of sxOpen()){const T=STY[s.k];if(!T)continue;if(s.pend&&!sxLiveAsk(s)&&s.sc==G.home){sxRetire(s,(x=>x&&x.r?x.r:"It was settled before you answered.")(s.act[s.act.length-1]));s.pend=0;delete s.askId;}try{T.step(s)}catch(e){sxEnd(s,"The story fizzled out.")}if(s.open&&!s.pend&&!(T.once&&s.act.length)&&!sxMuted(s))sxAsk(s,!s.asked&&T.urgent&&T.urgent(s))}
 if(q>=1)sxSpawn();for(const s of sxOpen())if(!s.asked&&!s.pend&&s.sc==G.home){const T=STY[s.k];sxAsk(s,T.urgent&&T.urgent(s))}
 intTick();chrTick();
 X.st=X.st.filter(s=>s.open||q-(s.end||0)<20);X.pr=X.pr.filter(p=>q-p.q<24)}
function sxCount(sc){return sxOpen().filter(s=>(sc==null)||(sc=="home"?s.sc==G.home:s.sc!=G.home)).length}
function sxSpawn(){const X=G.sx,q=G.n.q,early=q<12,mine=sxCount("home"),other=sxCount("else");let cand=[];
 for(const k in STY){const c=STY[k].scan?STY[k].scan():[];for(const x of c){if(X.cl[x.key]!=null&&q-X.cl[x.key]<(x.cool||10))continue;if(X.cl["k:"+k]!=null&&q-X.cl["k:"+k]<(STY[k].gap||4)&&x.sc==G.home)continue;cand.push({...x,k})}}
 if(!cand.length)return;const tot=cand.reduce((a,x)=>a+x.w,0);let n=0,left=q<2||(early&&mine==0)?2:1;
 // pacing: the first years always have something in the district; a crowded desk gets nothing new
 for(let i=0;i<left&&cand.length;i++){const lim=(c)=>c.k=="out"&&c.sc==G.home?true:c.sc==G.home?mine+n<(early?2:3):other+n<4;/* the rebuild desk is the main content out of office and never waits behind routine stories */const okc=cand.filter(lim);if(!okc.length)break;
  const hm=okc.filter(c=>c.sc==G.home),oc=G.off<0?okc.filter(c=>OUTK.includes(c.k)):[];// a grievance that has grown into a rivalry surfaces within a couple of quarters instead of waiting its turn behind routine stories; the quarter and the person decide it (no rnd draw): each rival has one eligible quarter in every pair of quarters, so a ready rivalry always surfaces within three quarters
  const rvc=(G.off<0&&!OUTK.includes("rvl"))?null:okc.find(x=>x.k=="rvl"&&((q&1)===Math.floor(hn(+String(x.key).slice(3)||1,q>>1)*2)));if(rvc){X.cl[rvc.key]=q;X.cl["k:rvl"]=q;const s=rvc.go();if(s){n++;s.t=s.t||STY[s.k].title(s)}cand=cand.filter(x=>x.k!="rvl");continue}
  const pool=oc.length?oc:(early&&mine+n==0&&hm.length)?hm:okc;let r=rnd()*pool.reduce((a,x)=>a+x.w,0),c=pool[0];for(const x of pool){r-=x.w;if(r<=0){c=x;break}}
  if(!OUTK.includes(c.k)&&!(early&&mine+n==0)&&rnd()>.5+.09*c.w&&q>=2)continue;
  X.cl[c.key]=q;X.cl["k:"+c.k]=q;const s=c.go();if(s){n++;s.t=s.t||STY[s.k].title(s)}cand=cand.filter(x=>x!==c&&!(x.k===c.k&&x.sc==G.home))/* the pause between two of a kind counts inside a quarter too: careers used to open with two constituents' cases */}}
// ---- businesses: independent objectives. A firm's mood toward a state tracks how it is treated; firms expand where conditions are good.
function bizTick(){const X=G.sx;for(const b of X.biz){const s=G.S[b.st],z=s.ec.ind[b.ind],r=IND[b.ind];b.mood=cl(b.mood*.9+.35*((z.m-r[4])/r[4])*2-.05*(s.tx.corp-6)-.04*(s.reg-5),-3,3);
  b.emp=Math.max(30,Math.round(b.emp*(1+(z.d-1)*.02)/10)*10);const rl=relOf(b);b.rel=rl}}
// ---- governors of every other state: approval follows the state's conditions relative to the nation (voters benchmark a governor against the national economy: Wolfers 2002, "Are Voters Rational? Evidence from Gubernatorial Elections"; a fixed 5% unemployment anchor gave every governor +2 to +5 points whenever the model's own long-run unemployment sat below it); elections; scandals; agendas; disputes with the President
// Governors of the other states face voters in the years and quarter their own calendar names (calendar.js: two-year governors in New Hampshire and Vermont, presidential-year
// states, odd-year states). Careers created before the calendar (no G.cal) keep the old fixed four-year clock; a governor who resigned (gz) is replaced at once.
const govDue=(st,m,q)=>!!m.gz||(typeof calOn=="function"&&calOn()?q%4==3&&govUpC(st,2027+Math.floor(q/4)):q>=(m.gq!=null?m.gq:m.tm));
function govTick(){const X=G.sx,q=G.n.q;for(const st in X.gv){const m=who(X.gv[st]);if(!m)continue;const s=G.S[st];
  m.ap=cl((m.ap||50)*.85+.15*(50-3.2*(s.u-G.n.u)+4*s.mood-1.2*(s.h-G.n.h)+(m.p==(G.n.pp||"R")?1.5*G.n.mood:-1.5*G.n.mood)+gs()*3),15,85);
  if(govDue(st,m,q)){const vac=!!m.gz;delete m.gz;const lose=m.ap<44&&rnd()<.75||rnd()<.12+Math.max(0,s.lean*(m.p=="D"?-1:1))/200,term=govCap(st)<99?(m.tr||0)+1>=govCap(st)||(govLife(st)&&(m.gn||0)>=2):(m.tr||0)>=1&&rnd()<.5,
    up=m===G.prs||m===G.gov||!!m.now&&!/^Governor of/.test(m.now); // a governor who now holds higher office keeps it; only the state's seat changes hands
   if(lose||term||up||vac){const old=m.nm,p=!up&&!vac&&lose?(m.p=="D"?"R":"D"):m.p;if(up){chron(m,"Left the governorship of "+sn(st)+" for higher office")}else{m.out={q,how:vac?"resigned":lose?"defeated":"retired"};delete m.now;chron(m,vac?"Resigned the governorship":lose?"Lost the governorship":"Left the governorship")}const n=Object.assign(sxPerson(s.lean,p),{now:"Governor of "+st,st,hi:2,gv:1,ap:55,yrs:0,gq:q+16,cmp:.5,tr:0});lifeSet(generationMember(n,"GOV"),lifeMin("GOV",st));G.pool[n.id]=n;X.gv[st]=n.id;chron(n,vac?`Took over as governor of ${st}`:`Elected governor of ${st}`);
    alog('state',vac?`${n.nm} (${n.p}) takes over as governor of ${sn(st)} after ${old} resigned.`:`${n.nm} (${n.p}) is elected governor of ${sn(st)}${lose&&!up?`, ousting ${old}`:`, succeeding ${old}`}.`,{w:2,st,ids:[n.id,m.id]});{const flip=n.p!==m.p,ouster=lose&&!up&&!vac,party=n.p=="D"?"Democrats":"Republicans",ttl=vac?`${n.nm} becomes governor of ${sn(st)}`:ouster&&flip?`${n.nm} ousts Gov. ${m.nm} in ${sn(st)}`:flip?`${party} win the open governorship of ${sn(st)}`:ouster?`${n.nm} replaces Gov. ${m.nm} in ${sn(st)}, same party`:`${n.nm} elected governor of ${sn(st)}`;
    // Fifty governors' races would otherwise fill the news every four years: report the home state, party flips and ousters; the almanac (alog above) records every one.
    if(st===G.home||flip||ouster||vac)news(ttl,`${vac?`${old} resigned`:lose&&!up?`${old} lost with ${Math.round(m.ap)}% approval`:up?`${old} left for higher office`:`${old} stepped aside`}; ${n.p=="D"?"Democrat":"Republican"} ${n.nm} takes over a state where unemployment is ${f1(s.u)}% and a home costs ${f1(s.h)} years of income.`,undefined,n)}}
   else{m.tr=(m.tr||0)+1;m.gq=q+16;alog('state',[`Gov. ${m.nm} (${m.p}) is re-elected in ${sn(st)} with ${Math.round(m.ap)}% approval.`,`${sn(st)} keeps Gov. ${m.nm} (${m.p}) for another term, at ${Math.round(m.ap)}% approval and ${s.u.toFixed(1)}% unemployment.`,`${m.ap<50?"Narrowly returned in":"Returned in"} ${sn(st)}: Gov. ${m.nm} (${m.p}), at ${Math.round(m.ap)}% approval.`][m.id%3],{w:1,st,ids:[m.id]});if(st===G.home||m.ap>=62||m.ap<46)news(m.ap>=62&&st!==G.home?`${m.nm} wins re-election in ${sn(st)} by a wide margin`:m.ap<46&&st!==G.home?`${m.nm} survives in ${sn(st)}`:`${m.nm} wins another term in ${sn(st)}`,`The governor was returned with ${Math.round(m.ap)}% approval${m.ap<46?", a narrow escape":""}, helped by ${s.u<5?"a tight job market":"a divided opposition"}.`,undefined,m)}}
  // a governor's quarter: agendas are in almanac.js (alAgenda); here only the reaction to the White House
  // A governor does not make the same attack on the White House every year: at most once every eight quarters.
  // Keep historical random draws, but only the current officeholder can initiate new gubernatorial events.
  if(q%4==(m.id%4)&&rnd()<.3&&m.p!=(G.n.pp||"R")&&G.n.q>8&&(m.fs==null||G.n.q-m.fs>8)&&(G.n.tf>4||G.F&&G.F.def>7)&&who(X.gv[st])===m&&(X.gfq==null||q-X.gfq>=4)){m.fs=G.n.q;X.gfq=q;
   // One such attack across all fifty states every four quarters at most, and never the same wording twice in a row: it names the number the governor is blaming.
   const tar=G.n.tf>4&&!(G.F&&G.F.def>7&&X.gfi=="tariffs"),issue=tar?"tariffs":"deficits",fig=tar?`tariffs now average ${f1(G.n.tf)}%`:`the federal deficit is ${f1(G.F.def)}% of GDP`,
   T=issue=="tariffs"?[`Gov. ${m.nm} of ${sn(st)} attacks the President’s tariffs`,`${m.nm} says tariffs are raising prices in ${sn(st)}`,`Governor ${m.nm} breaks with the White House over trade`,`${sn(st)}’s ${m.nm} asks Washington to ease tariffs`]:[`Gov. ${m.nm} of ${sn(st)} attacks the President’s deficits`,`${m.nm} blames Washington’s borrowing for ${sn(st)}’s bills`,`Governor ${m.nm} warns the White House on the deficit`,`${sn(st)}’s ${m.nm} says federal debt is crowding out the state`];
   let k=(m.id+q)%T.length;if(X.gft===T[k])k=(k+1)%T.length;const t=T[k];X.gft=t;X.gfi=issue;
   news(t,`The ${m.p=="D"?"Democratic":"Republican"} governor says ${sn(st)} is paying the price: ${fig}, and unemployment in ${sn(st)} is ${f1(s.u)}%.`);chron(m,t);alog('state',`${t}.`,{w:1,st,ids:[m.id]})}
  if(!m.sc&&rnd()<.004&&who(X.gv[st])===m){m.sc=1;const sn2=s.ec.ind.length;chron(m,"Ethics investigation opened");news([`Ethics probe targets Gov. ${m.nm}`,`${m.nm} faces an ethics investigation in ${sn(st)}`,`Investigation opened into Gov. ${m.nm}’s donors`][m.id%3],`Investigators in ${sn(st)} are examining campaign donations and a state contract; the governor denies wrongdoing.`,undefined,m);m.ap=cl(m.ap-8,15,85)}}
 // governor scandal resolution
 for(const st in X.gv){const m=who(X.gv[st]);if(m&&m.sc&&G.n.q%4==2&&rnd()<.35){m.sc=0;if(rnd()<.4+(1-m.int)*.3){news(`Gov. ${m.nm} resigns`,`Prosecutors in ${sn(st)} reached a deal; the lieutenant governor takes over.`,undefined,m);m.gq=G.n.q;m.gz=1;m.ap=20}else news(`Gov. ${m.nm} cleared in ${sn(st)}`,"The probe ended without charges.",undefined,m)}}}
// ---- the player's profile with the press: journalists keep their own memories of how you treat them
function intTick(){const X=G.sx,q=G.n.q;if(q<4||q%12!=3||sxOpen().some(s=>s.k=="int"))return;const j=rPickTop(X.jr,x=>x.skep);if(!j)return;
 const s=sxMake("int",G.home,{j:{k:"j",id:j.id}},{j:j.id,top:null},"A journalist is writing about your record and wants to hear from you.");s.t=STY.int.title(s);sxAsk(s,0)}
// ---- committee chairs: a vacancy is a real contest decided by relationships, seniority and what members were promised
function sxChairs(ch,C,a,def){const o=G.cmo&&G.cmo[ch+C];return o!=null&&a.some(m=>m.id==o)&&!(G.ldx&&G.ld[ch]&&G.ld[ch].lead==o)?o:def}
function chrTick(){const ch=pch();if(!ch||!G.cm[ch]||!G.ld[ch])return;const X=G.sx,Sn=X.seen.cm=X.seen.cm||{},ld=G.ld[ch],me=G.me;
 for(const C of G.cm[ch]){const key=ch+C.id,prev=Sn[key];Sn[key]=C.chair;if(prev==null||prev==C.chair||sxOpen().some(s=>s.k=="chr"))continue;
  if(me.p!=ld.maj||G.ldx&&ld.lead==0||!C.mem.includes(0)||(me.yrs||0)<1.25&&G.n.q<5)continue;const cand=[C.chair,prev].filter(id=>id!=null&&who(id)&&who(id).p==ld.maj&&!(G.ldx&&id==ld.lead));
  for(const id of C.mem){const m=who(id);if(m&&m.p==ld.maj&&!cand.includes(id)&&cand.length<3&&!m.P&&!(G.ldx&&id==ld.lead))cand.push(id)}if(!cand.includes(0))cand.push(0);
  const old=prev!=null?who(prev):null,s=sxMake("chr",G.home,{c:{k:"p",id:cand.find(i=>i!=0)||0}},{ch,cid:C.id,cm:C.nm,cand:cand.slice(0,4),sup:{},work:0},`The ${C.nm} chair is open${old&&!members(ch).includes(old)?`: ${old.nm} is gone`:""}. The majority members on the committee decide who gets the gavel.`);
  s.t=STY.chr.title(s);sxLog(s,`${cand.slice(0,4).map(i=>(who(i)||{}).nm).join(", ")} are in the running.`);news(`Race for ${C.nm} chair opens`,`${andList(cand.slice(0,4).map(i=>(who(i)||{}).nm))} want the gavel in the ${CHN[ch]}.`)}}
// Someone who never held office is starting out, not rebuilding: the label of the out-of-office file follows the career.
Object.defineProperty(SXC.out,2,{get:()=>typeof G!=="undefined"&&G&&G.me&&G.me.cit&&!G.me.held?"Getting started":"Rebuilding",configurable:true});
