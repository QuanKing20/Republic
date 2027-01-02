// ============================================================ your crew (gameplay redesign)
// A private citizen cannot knock every door alone. Once the volunteer organization is big enough, the player recruits named,
// persistent LEADERS who run standing programs (canvass, finance, press, coalition). Programs deliver every quarter without using
// schedule slots, so slots are kept for decisions that matter: people have ambitions, burn out, quarrel and get poached; a rival
// organizer builds a base of their own and may file against you. State: G.me.crew = {ld:[], cd:{q,l:[]}, riv:{m,str,..}, cm, hist, ev}
// Everything here runs on the story stream (sxRng); nothing is created while rendering.
const PRGO=["door","fund","press","coal"],
 PRG={door:{n:"Neighborhood canvass",d:"volunteer teams knock doors and make calls"},fund:{n:"Finance committee",d:"small-donor events and the thank-you calls after them"},
  press:{n:"Press and letters",d:"op-eds, letters to the editor and the phone numbers of local reporters"},coal:{n:"Coalition liaison",d:"standing relationships with the groups on your platform"}},
 CWAR={vet:{n:"veteran",pr:["door","fund"],sk:[.55,.78],loy:[.55,.8],amb:[.05,.3],fr:["a retired union steward","a school secretary of thirty years","a former county clerk","a church deacon who ran three food drives"]},
  fri:{n:"friend",pr:["fund","press","door"],sk:[.3,.55],loy:[.8,.97],amb:[.05,.3],fr:["a neighbor from the next block","an old college friend who lives nearby","a co-worker who believes in you"]},
  ris:{n:"rising organizer",pr:["press","coal","door"],sk:[.7,.95],loy:[.35,.6],amb:[.65,.95],fr:["a graduate student who ran a campus drive","a young staffer let go by the incumbent’s office","a tenant-union organizer"]}},
 CWPERK={organizer:"door",owner:"fund",broker:"fund",cpa:"fund",teacher:"coal",advocate:"coal",nurse:"coal"};
const crewOn=()=>G.me&&G.off<0&&G.me.oo,crewS=()=>G.me.crew||(G.me.crew={ld:[],cd:null,riv:null,cm:0,hist:[],ev:{}}),
 crewMax=()=>{const g=oo().org;return g<3?0:g<7?1:g<12?2:g<18?3:4},
 crewOf=pr=>G.me.crew&&G.me.crew.ld.find(l=>l.pr==pr),
 crewWord=(v,a)=>v<a[0]?a[3]:v<a[1]?a[4]:v<a[2]?a[5]:a[6];
const crewSk=l=>crewWord(l.sk,[.4,.6,.8,"learning the work","capable","skilled","exceptional"]),crewLoy=l=>crewWord(l.loy,[.25,.5,.75,"ready to walk","restless","steady","devoted"]),crewFat=l=>l.fat<1?"fresh":l.fat<2?"busy":l.fat<3?"tired":"worn out";
// ---- people: persistent, named, and remembered
function crewMk(ar,pr){const A=CWAR[ar],me=G.me,m=sxPerson(me.dst?me.dst.dl:0,me.p),sk=A.sk[0]+rnd()*(A.sk[1]-A.sk[0]),perk=CWPERK[me.bg]==pr?.12:0;
 if(typeof bornAt==="function"){
  const u=hs(m.id,171);
  bornAt(m,ar==="ris"?18+u*12:ar==="vet"?54+u*18:Math.min(70,Math.max(18,ageOf(me)-4+u*9)));
  m.yrs=0;
 }
 return{m,ar,pr,sk:+Math.min(.97,sk+perk).toFixed(2),loy:+(A.loy[0]+rnd()*(A.loy[1]-A.loy[0])).toFixed(2),amb:+(A.amb[0]+rnd()*(A.amb[1]-A.amb[0])).toFixed(2),fat:0,since:G.n.q,y:"",job:pick(A.fr),rest:0,push:0}}
function crewOffer(){const c=crewS(),free=PRGO.filter(p=>!crewOf(p));if(!free.length||c.ld.length>=crewMax())return;if(c.cd&&G.n.q-c.cd.q<4&&c.cd.l.some(x=>free.includes(x.pr)))return;
 const l=[],used=[];for(const ar of["vet","fri","ris"]){const pr=CWAR[ar].pr.find(p=>free.includes(p)&&!used.includes(p))||free.find(p=>!used.includes(p))||free[0];used.push(pr);l.push(crewMk(ar,pr))}
 c.cd={q:G.n.q,l};digest(`Three people offered to run a program for you: ${l.map(x=>x.m.nm).join(", ")}.`)}
// ---- the quarterly work of the programs (no schedule slots)
const crewV=(l,A)=>A[(G.n.q+l.m.id)%A.length],crewFn=l=>l.m.nm.split(" ")[0];
function crewYield(l,f){const o=oo(),pk=((G.plat||[]).map(k=>OOG[k]).filter(Boolean)[0])||"lab",n0=l.m.nm;let t="";
 if(l.pr=="door"){const n=Math.round(70+f*230);ooOrg(.9*f);ooC("nid",2.0*f);if(typeof grCanCollect==="function"&&grCanCollect()){const g=grS();g.sig=(g.sig||0)+Math.round(n*.09)}t=crewV(l,[`${n0}’s teams reached about ${n} homes`,`${n0} ran three canvass nights and logged ${n} doors`,`about ${n} households heard from ${n0}’s volunteers`,`${n0}’s canvass covered ${n} homes and kept the lists current`])}
 else if(l.pr=="fund"){const a=Math.max(0,Math.round(.5+3*f));G.cash+=a;t=a?crewV(l,[`${n0}’s finance committee raised ${mny(a)}`,`a house party and a phone bank brought in ${mny(a)} for ${n0}’s committee`,`${n0} collected ${mny(a)} in small checks`]):`${n0}’s finance committee raised almost nothing`}
 else if(l.pr=="press"){const n=Math.max(0,Math.round(1+f*6));ooC("nid",1.6*f);ooC("fav",.7*f);t=crewV(l,[`${n} letters and op-eds from ${n0}’s team ran in local papers`,`${n0} placed ${n} pieces with local reporters and the weekly paper`,`${n0}’s team got your name into ${n} local stories`])}
 else{const g=G.grp[pk];if(g)g.rel=cl(g.rel+1.2*f,-100,100);ooC("nid",.4*f);t=crewV(l,[`${n0} kept up the ${GNAME(pk)} relationship`,`${n0} sat in on two ${GNAME(pk)} meetings for you`,`${n0} brought the ${ownOf(GNAME(pk))} concerns back to you`])}
 return t}
function crewQuarter(){const c=crewS(),o=oo(),out=[];
 for(const l of [...c.ld]){
  if(typeof ageOf==="function"&&ageOf(l.m)>=75){crewLose(l,"retired from organizing");continue}
  if(l.rest>0){l.rest--;l.fat=Math.max(0,l.fat-1.5);l.y=`${l.m.nm} is resting`;continue}
  const f=l.sk*Math.max(0,1-.16*l.fat)*cl(1.15-o.org/40,.45,1.1)*(l.push?1.5:1)*(c.cm&&c.cm!=l.m.id?1.15:1);l.y=f>0?crewYield(l,f):`${l.m.nm} is too exhausted to run the ${PRG[l.pr].n.toLowerCase()}`;out.push(l.y);
  l.fat=+(l.fat+.45+(l.push?.5:0)).toFixed(2);l.push=0;l.sk=+Math.min(.97,l.sk+.015).toFixed(3);l.loy=+cl(l.loy-.02,0,1).toFixed(2)}
 if(out.length)digest(out.join("; ")+".")}
function crewLose(l,why){const c=crewS();c.ld.splice(c.ld.indexOf(l),1);if(c.cm==l.m.id)c.cm=0;c.hist.unshift({q:G.n.q,t:`${l.m.nm} left your ${PRG[l.pr].n.toLowerCase()}: ${why}`});c.hist.length=Math.min(c.hist.length,30);digest(`${l.m.nm} left your ${PRG[l.pr].n.toLowerCase()}: ${why}.`)}
// ---- the rival organizer: a real person with a base of their own, who may file against you
const rivWord=s=>s<4?"a newcomer":s<8?"a growing name":s<13?"a serious challenger":"an established organizer";
// Use the same retirement cooldown for event eligibility and rival creation.
const crewRivalReady=(c,q)=>!c.riv||!!c.riv.gone&&q-c.riv.gone>=12;
function crewRival(){const c=crewS();if(c.riv&&!c.riv.gone)return c.riv;if(!crewRivalReady(c,G.n.q))return null;
 const m=sxPerson(G.me.dst?G.me.dst.dl:0,G.me.aff=="I"?(rnd()<.5?"D":"R"):G.me.p);if(typeof bornAt==="function")bornAt(m,21+hs(m.id,172)*23);m.job=pick(["a former school-board candidate","an assistant to a county commissioner","the director of a neighborhood nonprofit","a local radio host"]);return c.riv={m,str:3+rnd()*3,q:G.n.q,met:0,run:0}}
function crewRivTick(){const c=crewS(),r=c.riv;if(!r||r.gone)return;const o=oo();
 if(r.run&&(!G.camp||G.camp.dead||G.camp.yr!=r.run)){r.gone=G.n.q;r.str*=.5;r.run=0;return}
 r.str=+Math.min(20,r.str+Math.max(.15,.8-o.org*.025)+rnd()*.35-(r.met?.15:0)).toFixed(2)}
// at the opening of a campaign the rival decides whether to file against the player in the primary
function crewRivalEnter(C){const c=G.me&&G.me.crew,r=c&&c.riv;if(!r||r.gone||r.run||r.str<5||G.me.aff=="I"||C.ph!="prim"||C.k!="seat")return null;
 if((typeof ageOf==="function"&&ageOf(r.m)<21)||r.m.p!=G.me.p||(r.met&&r.str<9&&r.m.rel>=2))return null;const m=r.m;m.hi=Math.min(1,r.str/14);m.yrs=Math.min(Math.round(r.str/2),Math.max(0,ageOf(m)-21));m.fw=careerYear()-m.yrs;m.cash=22+r.str*2.2;m.amb=.85;m.rsk=.55;m.loy=.5;
 if(C.hop[G.me.p].includes(m))return null;regCand(C,m);if(!C.hop[G.me.p].includes(m))C.hop[G.me.p].push(m);cs(C,m);r.run=C.yr;C.log.unshift({q:G.n.q,t:`${m.nm}, ${m.job}, files against you in the primary`});alog("campaign",`${m.nm} challenges ${G.me.nm} in the primary`,{w:1,ids:[m.id]});return m}
// ---- events
function crewEv(){const c=crewS(),q=G.n.q;if(sxOpen().some(s=>s.k=="crw"))return;if(c.fu&&q>=c.fu.q)return crewBack();const open=k=>!(c.ev[k]!=null&&q-c.ev[k]<(k=="fight"?3:5)),W=[];
 const tired=c.ld.filter(l=>l.fat>=2.5);if(tired.length&&open("burn"))W.push(["burn",6,{i:tired[0].m.id}]);
 if(c.ld.length>=2&&open("feud")){const a=c.ld.slice().sort((x,y)=>x.loy-y.loy)[0],b=c.ld.find(x=>x!==a&&(x.pr!=a.pr));if(b)W.push(["feud",1.2,{i:a.m.id,j:b.m.id}])}
 const amb=c.ld.find(l=>l.amb>.6&&l.loy>=.45&&q-l.since>=3&&!l.asked);if(amb&&open("ask"))W.push(["ask",2.2,{i:amb.m.id}]);
 if(c.riv&&!c.riv.gone&&c.riv.str>6&&c.ld.length&&open("poach")){const l=c.ld.slice().sort((x,y)=>x.loy-y.loy)[0];W.push(["poach",1.6,{i:l.m.id}])}
 if(c.riv&&!c.riv.gone&&c.riv.str>4.5&&open("forum"))W.push(["forum",1.5,{}]);
 if(open("fight")&&(c.ld.length||oo().org>=3))W.push(["fight",2,{pk:pick(districtProfile(G.me.dst).pri)}]);
 if(crewRivalReady(c,q)&&q>=3&&oo().org>=4&&open("riv0"))W.push(["riv0",4,{}]);
 if(!W.length||rnd()>.55)return;let r=rnd()*W.reduce((a,x)=>a+x[1],0),w=W[0];for(const x of W){r-=x[1];if(r<=0){w=x;break}}
 const kd=w[0],d=Object.assign({kd},w[2]);if(kd=="riv0")crewRival();if(crewRivalStory(d)&&c.riv)d.rid=c.riv.m.id;c.ev[kd]=q;
 const t=sxMake("crw",G.home,{},d,crewWhy(d));d.tt=t.t=crewTitle(t);sxLog(t,t.why);sxAsk(t,0)}
// Someone from a neighborhood meeting comes back one quarter later: a person who liked what they heard wants to help, a person who did not wants an answer. c.fu is optional ({q, ok, me, pk}).
function crewBack(){const c=crewS(),f=c.fu;delete c.fu;if(G.n.q-f.q>3)return;const free=PRGO.find(p=>!crewOf(p))||"door",v=crewMk("fri",free);v.job="a neighbor who was at the meeting on "+CATS[f.pk];if(f.ok)v.loy=Math.max(v.loy,.8);
 const d={kd:"back",ok:f.ok?1:0,went:f.went,pk:f.pk,vol:v},t=sxMake("crw",G.home,{v:{k:"p",id:v.m.id,nm:v.m.nm}},d,crewWhy(d));d.tt=t.t=crewTitle(t);sxLog(t,t.why);sxAsk(t,0)}
const crewRoom=x=>crewS().ld.length<crewMax()&&!crewOf(x.pr);
// Rival receipts belong to a live organizer, not a retired candidate or their successor.
// Old saves without rid retain their existing active rival until normal story expiry.
const crewRivalStory=d=>["poach","forum","riv0"].includes(d.kd);
function crewStoryRival(d){const r=G.me.crew&&G.me.crew.riv;return r&&!r.gone&&(d.rid==null||d.rid===r.m.id)?r:null}
function crewLd(d,k){const c=G.me.crew,id=d[k||"i"];return c&&c.ld.find(l=>l.m.id==id)}
function crewTitle(s){const d=s.d,l=crewLd(d),b=crewLd(d,"j"),r=G.me.crew&&G.me.crew.riv;
 return d.kd=="burn"&&l?`${l.m.nm} is worn out`:d.kd=="feud"&&l&&b?`${l.m.nm} and ${b.m.nm} are at odds`:d.kd=="ask"&&l?`${l.m.nm} wants more responsibility`:d.kd=="poach"&&l?`A rival is courting ${l.m.nm}`:d.kd=="forum"&&r?`${r.m.nm} goes after you at a public forum`:d.kd=="riv0"&&r?`${r.m.nm} is building a following`:d.kd=="fight"?"A neighborhood meeting you could shape":d.kd=="back"?(d.ok?`${d.vol.m.nm} wants to help you`:`${d.vol.m.nm} is still waiting for an answer`):"From your crew"}
function crewWhy(d){const c=G.me.crew,l=crewLd(d),b=crewLd(d,"j"),r=c.riv,dk=DK.find(k=>k.k==(G.me.dst&&G.me.dst.ar))||DK[1],PN2=l?PRG[l.pr].n.toLowerCase():"";
 if(d.kd=="burn"&&l)return`${l.m.nm}, ${l.job}, has run your ${PN2} for ${G.n.q-l.since} quarter${G.n.q-l.since==1?"":"s"} and looks it. ${crewSk(l)[0].toUpperCase()+crewSk(l).slice(1)} people burn out when nobody notices the work.`;
 if(d.kd=="feud"&&l&&b)return`${l.m.nm} says ${b.m.nm}’s ${PRG[b.pr].n.toLowerCase()} is taking the credit and the volunteers. ${b.m.nm} says ${l.m.nm} never returns calls. Both have asked you to settle it.`;
 if(d.kd=="ask"&&l)return`${l.m.nm}, ${l.job}, has done good work on your ${PN2} and says it wants more: either a larger role in your campaign, or a chance to run for something itself some day.`;
 if(d.kd=="poach"&&l&&r)return`${r.m.nm} has offered ${l.m.nm} a place in their organization. ${l.m.nm} has not answered yet, and has come to tell you first.`;
 if(d.kd=="forum"&&r)return`At a neighborhood forum ${r.m.nm}, ${r.m.job}, called you an outsider who showed up when it was time to ask for votes. Several people nodded.`;
 if(d.kd=="riv0")return`${r.m.nm}, ${r.m.job}, has been holding meetings in your district. ${G.me.aff=="I"?"They belong to neither party":"You share a party"}, and you call many of the same donors. Sooner or later you will meet in the same race.`;
 if(d.kd=="back"){const n=d.vol.m.nm,on=CATS[d.pk];return d.ok?`${n} was at the meeting on ${on} ${d.went=="send"?"and heard your volunteer speak":"and heard you speak"}. They have called twice since, and they know most of their street.`:d.went=="ign"?`${n} was at the meeting on ${on} and looked for someone from your side. Nobody came, and they have been telling neighbors so.`:`${n} was at the meeting on ${on} and asked a question that ${d.went=="send"?"your volunteer":"you"} could not answer. They are still asking it, now to other people.`}
 return`A neighborhood meeting on ${CATS[d.pk]} is planned for next week. The people who show up will remember who spoke and who sent a representative.`}
// Private organizing receipts can still be open on election night, before the next story tick.
function crewAsk(s){if(!crewOn())return null;const d=s.d,c=G.me.crew,l=crewLd(d),b=crewLd(d,"j"),r=c&&c.riv,k=d.kd,o=[];if(!c||crewRivalStory(d)&&!crewStoryRival(d))return null;
 if(["burn","ask","poach"].includes(k)&&!l)return null;if(k=="feud"&&!(l&&b))return null;
 if(k=="burn"){o.push({id:"rest",l:`Tell ${l.m.nm} to take a quarter off`});o.push({id:"thank",l:`Take ${l.m.nm} to dinner and thank the volunteers (1 slot)`});o.push({id:"push",l:"Ask for one more push before things get busy"})}
 if(k=="feud"){o.push({id:"med",l:"Sit them down together (1 slot)"});o.push({id:"sa",l:`Back ${l.m.nm}`,pick:{mid:l.m.id,role:`${l.m.job}, leads your ${PRG[l.pr].n.toLowerCase()} effort`,want:`credit for the volunteers, and ${b.m.nm} to stop taking it`}});o.push({id:"sb",l:`Back ${b.m.nm}`,pick:{mid:b.m.id,role:`${b.m.job}, leads your ${PRG[b.pr].n.toLowerCase()} effort`,want:`${l.m.nm} to start returning calls`}});o.push({id:"ign",l:"Stay out of it"})}
 if(k=="ask"){o.push({id:"mgr",l:`Make ${l.m.nm} your campaign manager (1 slot)`,lock:sxLock(!c.cm,"you already have a campaign manager")});o.push({id:"run",l:`Encourage ${l.m.nm} to run for local office`});o.push({id:"wait",l:"Ask them to wait"})}
 if(k=="poach"){o.push({id:"keep",l:`Make a personal appeal to ${l.m.nm} (1 slot)`});o.push({id:"go",l:"Wish them well"})}
 if(k=="forum"){o.push({id:"resp",l:"Answer in person at the next forum (1 slot)"});const p=crewOf("press");o.push({id:"pr",l:p?`Have ${p.m.nm}’s team answer in the press`:"Have your press team answer",lock:sxLock(!!p&&!(p.rest>0),p?"your press leader is resting":"you have no press program")});o.push({id:"ign",l:"Let it go"})}
 if(k=="riv0"){o.push({id:"meet",l:`Meet ${r.m.nm} (1 slot)`});o.push({id:"ign",l:"Keep your head down and your volunteers busy"})}
 if(k=="fight"){const p=c.ld.find(l=>!(l.rest>0));o.push({id:"me",l:"Go and speak yourself (1 slot)"});o.push({id:"send",l:p?`Send ${p.m.nm}`:"Send a volunteer",lock:sxLock(!!p,c.ld.length?"your volunteers are resting":"no volunteer leads a team for you yet")});o.push({id:"ign",l:"Stay away"})}
 if(k=="back"){const v=d.vol,n=v.m.nm;if(d.ok){o.push({id:"brun",l:`Ask ${n} to run your ${PRG[v.pr].n.toLowerCase()}`,lock:sxLock(crewRoom(v),crewOf(v.pr)?"someone already runs it":"your organization is too small for another leader")});o.push({id:"bstr",l:`Go door to door with ${n} on their street (1 slot)`});o.push({id:"bthx",l:"Thank them and leave it there"})}
  else{o.push({id:"bans",l:"Go back with an answer (1 slot)"});o.push({id:"bcal",l:`Call ${n} and hear them out`});o.push({id:"bno",l:"Let it go"})}}
 return{t:d.tt,body:s.why,why:k=="back"?"This comes from the meeting last quarter. People talk to their neighbors about how you treat them.":["forum","riv0","fight"].includes(k)?"":"Crew decisions have lasting effects: the people you handle well stay and work harder; the ones you ignore burn out, quarrel, and eventually leave, often to the other side.",dl:2,opts:o}}
function crewAct(s,oid){if(!crewOn())return false;const d=s.d,c=G.me.crew,l=crewLd(d),b=crewLd(d,"j"),r=c.riv,k=d.kd,me=G.me,rm=(m,w,t)=>m&&remember(m,w>0?"help":"slight",w,t,0),end=t=>{sxEnd(s,t);return t};
 if(crewRivalStory(d)&&!crewStoryRival(d))return false;
 if(k=="burn"){if(oid=="rest"){l.rest=1;l.loy=+cl(l.loy+.06,0,1).toFixed(2);rm(l.m,1,"you let them rest when they were exhausted");return end(`${l.m.nm} takes the quarter off. The ${PRG[l.pr].n.toLowerCase()} will be quiet for a quarter, and ${crewFn(l)} will be back.`)}
  if(oid=="thank"){if(!sxSlot())return false;l.fat=Math.max(0,l.fat-1.5);l.loy=+cl(l.loy+.14,0,1).toFixed(2);rm(l.m,2,"you came to thank them in person");oo().org=Math.min(40,oo().org+.5);return end(`You bought dinner and thanked the volunteers by name. ${crewFn(l)} is tired, but not alone.`)}
  l.push=1;l.loy=+cl(l.loy-.12,0,1).toFixed(2);rm(l.m,-1.5,"you asked for another push when they were exhausted");return end(`${l.m.nm} agrees, and the work goes on. It will show in the numbers this quarter and somewhere else later.`)}
 if(k=="feud"){if(oid=="med"){if(!sxSlot())return false;const p=cl(.35+.4*(l.sk+b.sk)/2+.1*(l.loy+b.loy)/2,.2,.9);if(rnd()<p){l.loy=+cl(l.loy+.08,0,1).toFixed(2);b.loy=+cl(b.loy+.08,0,1).toFixed(2);return end(`Over coffee ${l.m.nm} and ${b.m.nm} divided the volunteer lists and agreed on who speaks for the campaign. It held.`)}
   l.loy=+cl(l.loy-.05,0,1).toFixed(2);b.loy=+cl(b.loy-.05,0,1).toFixed(2);return end("The meeting ended with both of them politely unconvinced. Neither is happy.")}
  if(oid=="sa"||oid=="sb"){const w=oid=="sa"?l:b,x=oid=="sa"?b:l;w.loy=+cl(w.loy+.1,0,1).toFixed(2);x.loy=+cl(x.loy-.22,0,1).toFixed(2);rm(x.m,-2,"you took the other side in a dispute");if(x.loy<.2){crewLose(x,"they felt overruled");return end(`${x.m.nm} resigned. ${w.m.nm} keeps the field.`)}return end(`You backed ${w.m.nm}. ${x.m.nm} stays, but remembers.`)}
  l.loy=+cl(l.loy-.06,0,1).toFixed(2);b.loy=+cl(b.loy-.06,0,1).toFixed(2);return end("You stayed out of it. They worked around each other for a quarter and both noticed you did not help.")}
 if(k=="ask"){l.asked=1;if(oid=="mgr"){if(!sxSlot())return false;c.cm=l.m.id;l.loy=+cl(l.loy+.15,0,1).toFixed(2);rm(l.m,3,"you made them campaign manager");c.hist.unshift({q:G.n.q,t:`${l.m.nm} became your campaign manager`});return end(`${l.m.nm} is now your campaign manager. The other programs run a little better with someone coordinating them, and everyone knows who is trusted.`)}
  if(oid=="run"){const m=l.m;rm(m,4,"you encouraged them to run for office");oo().org=Math.min(40,oo().org+1.5);c.hist.unshift({q:G.n.q,t:`${m.nm} left to run for local office with your backing`});crewLose(l,"to run for local office with your blessing");return end(`${m.nm} leaves your crew to run for a local post. They owe you one, and the volunteers who go with them will remember who sent them.`)}
  l.loy=+cl(l.loy-.1,0,1).toFixed(2);rm(l.m,-1,"you asked them to wait");return end(`${l.m.nm} says they understand. They do not look as if they do.`)}
 if(k=="poach"){if(oid=="keep"){if(!sxSlot())return false;const p=cl(.3+.55*l.loy+.1*(me.nid||fame())/50,.15,.9);if(rnd()<p){l.loy=+cl(l.loy+.12,0,1).toFixed(2);rm(l.m,2,"you made a personal appeal when they were courted");if(r)r.str=Math.max(0,r.str-.4);return end(`${l.m.nm} told ${r.m.nm} no. “Somebody asked me to stay,” they said.`)}
   const x=l;crewLose(x,`they took a place with ${r.m.nm}`);if(r)r.str+=1.5;return end(`${x.m.nm} thanked you and left anyway. ${r.m.nm}’s organization is bigger for it.`)}
  const x=l;crewLose(x,`they took a place with ${r.m.nm}`);if(r)r.str+=1.2;return end(`${x.m.nm} left on good terms for ${r.m.nm}’s organization. The rival is stronger and you have a vacancy.`)}
 if(k=="forum"){if(oid=="resp"){if(!sxSlot())return false;const p=cl(.4+.012*(me.nid||fame())+.02*oo().org,.2,.85);if(rnd()<p){ooC("nid",3);ooC("fav",2);r.str=Math.max(0,r.str-1.5);return end(`You went to the next forum and answered directly, with the names of the people you had worked with. ${r.m.nm} did not repeat the line.`)}
   ooC("fav",-2);r.str+=1;return end(`You went to the forum and the answer came out wrong. ${r.m.nm}’s supporters shared the clip.`)}
  if(oid=="pr"){const p=crewOf("press");if(!p||p.rest>0)return false;const q=p.sk*Math.max(0,1-.16*p.fat);ooC("nid",1.5*q+.3);r.str=Math.max(0,r.str-.5*q);return end(`${p.m.nm}’s team put out a letter and got it printed. It did not settle the matter, but it was seen.`)}
  r.str+=1;ooC("fav",-.5);return end(`You let it go. ${r.m.nm}’s line was repeated at the next three meetings.`)}
 if(k=="riv0"){if(oid=="meet"){if(!sxSlot())return false;r.met=1;remember(r.m,"note",2,"you reached out to them as a colleague",0);const ally=rnd()<.35;if(ally){r.str=Math.max(0,r.str-2.5);return end(`You and ${r.m.nm} talked for an hour. They are not going to stand aside, but they say they would rather argue about ideas than names.`)}return end(`${r.m.nm} was polite and noncommittal. You now know their face, and they know yours.`)}
  return end(`You kept your head down. ${r.m.nm} kept holding meetings.`)}
 if(k=="back"){const v=d.vol,n=v.m.nm,g=G.grp[OOG[d.pk]];if(oid=="brun"){if(!crewRoom(v))return false;v.since=G.n.q;c.ld.push(v);rm(v.m,2,"you trusted them after one meeting");c.hist.unshift({q:G.n.q,t:`${n} took over your ${PRG[v.pr].n.toLowerCase()} after a neighborhood meeting`});return end(`${n} said yes before you finished asking. They now run your ${PRG[v.pr].n.toLowerCase()}, and are still learning how.`)}
  if(oid=="bstr"){if(!sxSlot())return false;ooOrg(1);ooC("nid",1.5);ooC("fav",1);return end(`You walked the street with ${n}, who introduced you at every door. Some of the people you met signed up to help.`)}
  if(oid=="bthx")return end(`You thanked ${n}. They did not call again.`);
  if(oid=="bans"){if(!sxSlot())return false;ooC("fav",1.8);ooC("nid",.8);if(g)g.rel=cl(g.rel+2,-100,100);return end(`You came back with an answer on ${CATS[d.pk]}. ${n} said it was more than most people do.`)}
  if(oid=="bcal"){const ok=rnd()<.5;ooC("fav",ok?.6:-.4);return end(ok?`${n} talked for forty minutes and ended by thanking you for the call.`:`${n} heard an apology instead of an answer, and said so to the neighbors.`)}
  ooC("fav",-.8);return end(`You let it go. ${n} did not.`)}
 if(k=="fight"){c.fu={q:G.n.q+1,ok:0,went:oid,pk:d.pk};const good=()=>{c.fu.ok=1};const pk=d.pk,g=G.grp[OOG[pk]],nm=CATS[pk];if(oid=="me"){if(!sxSlot()){delete c.fu;return false}const p=cl(.5+.012*(me.nid||fame()),.3,.85);if(rnd()<p){good();ooC("nid",3);ooC("fav",2.5);ooOrg(1.2);if(g)g.rel=cl(g.rel+3,-100,100);c.ld.forEach(x=>{x.loy=+cl(x.loy+.04,0,1).toFixed(2)});return end(`You spoke on ${nm} and took questions for an hour. People left knowing where you stand, and your volunteers noticed you came yourself.`)}
   ooC("nid",1.5);ooC("fav",-1);return end(`The meeting on ${nm} got heated and you did not have the answers. Some people stayed to help; more left.`)}
  if(oid=="send"){const p=c.ld.find(l=>!(l.rest>0));if(!p){delete c.fu;return false}const q=p.sk*(1-.16*p.fat);if(rnd()<.35+.5*q){good();ooC("nid",1.5);ooC("fav",1);ooOrg(.6);if(g)g.rel=cl(g.rel+1,-100,100);p.loy=+cl(p.loy+.07,0,1).toFixed(2);rm(p.m,1,"you trusted them to speak for you");return end(`${p.m.nm} spoke well on ${nm} and said you would follow up. People noted that you have a team.`)}
   p.loy=+cl(p.loy-.04,0,1).toFixed(2);ooC("fav",-.5);return end(`${p.m.nm} was put on the spot at the meeting on ${nm}. It did not go well, and some asked why you were not there.`)}
  ooC("fav",-.4);return end(`You stayed away. The meeting on ${nm} went ahead without you.`)}
 return""}
function crewAuto(s){if(!crewOn())return "Your private organizing role is no longer active.";const d=s.d,l=crewLd(d),r=G.me.crew&&G.me.crew.riv,k=d.kd;
 if(crewRivalStory(d)&&!crewStoryRival(d))return "The rival is no longer organizing against you.";
 if(k=="burn"&&l){l.loy=+cl(l.loy-.15,0,1).toFixed(2);if(rnd()<.35){crewLose(l,"nobody noticed how tired they were");return"nobody noticed, and they quit."}return`${l.m.nm} kept working, and noticed that nobody noticed.`}
 if(k=="feud"){const a=crewLd(d),b=crewLd(d,"j");if(a&&b){a.loy=+cl(a.loy-.08,0,1).toFixed(2);b.loy=+cl(b.loy-.08,0,1).toFixed(2)}return"the dispute festered."}
 if(k=="ask"&&l){l.asked=1;l.loy=+cl(l.loy-.12,0,1).toFixed(2);return`${l.m.nm} waited for an answer and did not get one.`}
 if(k=="poach"&&l&&r){const x=l;crewLose(x,`they took a place with ${r.m.nm}`);r.str+=1.5;return`${x.m.nm} took the rival’s offer.`}
 if(k=="forum"&&r){r.str+=1;return"the line stuck."}
 if(k=="riv0"&&r){return"the rival kept building."}
 if(k=="back"){if(!d.ok)ooC("fav",-.8);return`${d.vol.m.nm} did not hear from you.`}
 if(k=="fight")G.me.crew.fu={q:G.n.q+1,ok:0,went:"ign",pk:d.pk};return"the meeting went ahead without you."}
STY.crw={gap:0,once:0,title:s=>s.d.tt||"From your crew",scan:()=>[],
 step(s){if(G.off>=0||!G.me.crew)sxEnd(s,"Events overtook it.");else if(crewRivalStory(s.d)&&!crewStoryRival(s.d))sxEnd(s,"The rival is no longer organizing against you.");else if(s.ign||G.n.q-s.q>3)sxEnd(s,"It was settled by events.")},
 ask:s=>crewAsk(s),act:(s,oid)=>crewAct(s,oid),auto:s=>crewAuto(s)};
// ---- out-of-office menu entries and recruitment (used by STY.out)
function crewOutOpts(){const c=G.me.crew,o=[];if(!crewOn())return o;
 if(c&&c.cd&&c.ld.length<crewMax()){for(let i=0;i<c.cd.l.length;i++){const x=c.cd.l[i];if(crewOf(x.pr))continue;o.push({id:"rc"+x.m.id,l:`Ask ${x.m.nm}, ${x.job}, to run your ${PRG[x.pr].n.toLowerCase()} (1 slot)`})}}
 if(c&&c.ld.length)o.push({id:"crew",l:"Meet with your crew leaders (1 slot)"});return o}
function crewOutAct(s,oid){const c=G.me.crew;if(!c)return false;
 if(oid=="crew"){if(!sxSlot())return false;for(const l of c.ld){l.fat=Math.max(0,l.fat-.9);l.loy=+cl(l.loy+.07,0,1).toFixed(2);remember(l.m,"help",.8,"you sat down with the crew",0)}oo().org=Math.min(40,oo().org+.4);return`You went over the quarter with ${c.ld.map(l=>l.m.nm).join(", ")}. They know what you are asking of them, and that you know what they are doing.`}
 const i=c.cd?c.cd.l.findIndex(y=>y.m.id==+oid.slice(2)):-1,x=i>=0&&c.cd.l[i];if(!x||crewOf(x.pr)||c.ld.length>=crewMax())return false;if(!sxSlot())return false;
 x.since=G.n.q;c.ld.push(x);c.cd.l.splice(i,1);remember(x.m,"help",1.5,"you trusted them with a program",0);c.hist.unshift({q:G.n.q,t:`${x.m.nm} took over your ${PRG[x.pr].n.toLowerCase()}`});
 return`${x.m.nm}, ${x.job}, will run your ${PRG[x.pr].n.toLowerCase()}: ${PRG[x.pr].d}. It no longer needs your evenings.`}
// ---- the quarter
function crewTick(){if(!crewOn())return;const c=G.me.crew;if(oo().org<3&&!(c&&c.ld.length))return;crewS();
 crewQuarter();crewRivTick();
 for(const l of crewS().ld.slice())if(l.loy<.2)crewLose(l,"they felt taken for granted");
 crewOffer();crewEv()}
// ---- the desk panel
function crewH(){if(!crewOn())return"";const c=G.me.crew||{ld:[],riv:null,hist:[]},mx=crewMax(),o=oo();
 // With no leader and no capacity yet, four identical "another leader needs…" lines were wrong (there is no first leader) and told a new player nothing to do.
 const none=!c.ld.length&&mx===0,
 rows=none?`<div class="row n"><span><b>No program has a leader yet</b><br><small class="m">The first can step up once your volunteer organization reaches 3 (now ${Math.round(o.org)}); knock doors and host house meetings to build it.</small></span></div>${PRGO.map(p=>`<div class="row crew-open"><b>${esc(PRG[p].n)}</b><small class="m">open</small></div>`).join("")}`:PRGO.map((p,i)=>{const l=c.ld.find(x=>x.pr==p);
  if(l)return`<div class="row n" style="align-items:flex-start;gap:10px"><span style="display:flex;gap:10px;align-items:flex-start"><span style="flex:none">${portrait(l.m,40)}</span><span><b>${PRG[p].n}</b> <small class="m">${esc(l.ar=="vet"?"veteran":l.ar=="fri"?"friend":"rising organizer")}</small><br>${esc(l.m.nm)} · age ${ageOf(l.m)} · <small class="m">${crewSk(l)}, ${crewLoy(l)}, ${crewFat(l)}${c.cm==l.m.id?" · campaign manager":""}</small><br><small class="m">${esc(l.y||PRG[p].d)}</small></span></span></div>`;
  return`<div class="row n"><span><b>${PRG[p].n}</b><br><small class="m">${c.ld.length<mx?"No one runs it yet.":"Another leader needs a larger volunteer organization ("+[3,7,12,18][Math.min(3,c.ld.length)]+"+; now "+Math.round(o.org)+")."}</small></span></div>`}).join("");
 const r=c.riv&&!c.riv.gone?c.riv:null,offers=c.cd&&c.ld.length<mx?c.cd.l.filter(x=>!c.ld.find(l=>l.pr==x.pr)):[],
  offH=offers.length?`<h4 style="margin:12px 0 4px">Offers to lead a program</h4>`+offers.map(x=>`<div class="row n" style="align-items:flex-start;gap:10px"><span style="display:flex;gap:10px;align-items:flex-start"><span style="flex:none">${portrait(x.m,40)}</span><span><b>${esc(x.m.nm)}</b> · age ${ageOf(x.m)} <small class="m">${esc(x.job)}</small><br><small class="m">Would run: ${PRG[x.pr].n.toLowerCase()} · ${crewSk(x)} · ${x.amb>.6?"ambitious":"content where they are"} · ${x.loy>.75?"loyal":"independent-minded"}</small></span></span><button class="s" onclick="crewHire(${x.m.id})">Ask (1 slot)</button></div>`).join(""):"";
 return`<div class="c"><h3>${ic("people",14)} Your crew</h3><p class="m" style="margin-top:0">Leaders run standing programs every quarter without using your schedule slots. Keep them busy, thanked and trusted, or they burn out, quarrel and leave.</p>${rows}${offH}${r?`<div class="row n"><span><b>Rival organizer</b><br>${esc(r.m.nm)} · <small class="m">${rivWord(r.str)}</small></span></div>`:""}${c.hist.length?`<p class="m" style="margin:8px 0 0"><small>${esc(c.hist[0].t)}</small></p>`:""}</div>`}

function crewHire(id){const s=sxOpen().find(x=>x.k=="out");if(!s){msg="Nothing to decide about the crew right now.";return render()}sxDo(s.id,"rc"+id)}
