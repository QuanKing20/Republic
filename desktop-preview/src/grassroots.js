"use strict";
// The road from private citizen to officeholder: authored encounters instead of numbers that creep upward.
// A local fight (gra), the county party (grb), opposition research (grc), the petition drive (grd), the candidate forum (gre),
// endorsement interviews (grf) and the first weeks in office (grSworn). All randomness goes through the story stream (sxRng),
// so other seeds are unaffected, and everything acts on the real model: groups, relationships, campaign state, ballot access.
// State is G.me.gr (optional): {sig, acc:[{k,t,pk,q,lost}], ev:{}, snub}
const GRI={
 edu:[["Lincoln Elementary","is on a consolidation list and may close at the end of the year","The school board voted to keep Lincoln Elementary open.","The board closed Lincoln Elementary anyway."],["the Maple Street after-school program","is losing its county funding","The county found money to keep the Maple Street program running.","The Maple Street program shut its doors."]],
 hlt:[["the Eastside clinic","is losing its state funding and may close","The Eastside clinic kept its doors open.","The Eastside clinic closed."],["the county’s mobile dental van","is being cut from next year’s budget","The county kept the mobile dental van on its route.","The mobile dental van was retired."]],
 hou:[["Parkview Terrace","tenants have been told to expect a 30 percent rent increase","The owner withdrew most of the increase and agreed to a repair schedule.","The increase took effect and several families moved out."],["the Cedar Court apartments","are slated for sale to a developer","The sale fell through after tenants organized to buy the building.","Cedar Court was sold and the tenants were given notice."]],
 inf:[["the Harbor Street bridge","has been closed for eight months with no repair date","The county scheduled repairs on the Harbor Street bridge for the spring.","The Harbor Street bridge stayed closed."],["the Route 9 crossing","has no signal, and a child was injured there last month","The county agreed to install a signal at the Route 9 crossing.","The county postponed the Route 9 signal for another year."]],
 wel:[["the county benefits office","has cut its hours to three days a week","The county restored five-day service at the benefits office.","The benefits office stayed on reduced hours."],["the Elm Street food pantry","has lost its building lease","The Elm Street pantry found a new home with help from neighbors.","The Elm Street pantry closed."]]};
const GRK=["edu","hlt","hou","inf","wel"];
const grS=()=>{const me=G.me;return me.gr||(me.gr={sig:0,acc:[],ev:{}})};
const grCit=()=>G.me&&G.me.cit&&!G.me.held&&G.off<0;
const grSigNeed=()=>balOf(G.home,balKey("seat")).sig;
function grIssue(){const dk=DK.find(k=>k.k==(G.me.dst&&G.me.dst.ar))||DK[1],pl=(G.plat||[]).find(k=>GRK.includes(k));return pl||GRK.find(k=>dk.pri.includes(k))||"edu"}
function grStart(){const g=grS();if(g.ev.gra)return null;const t=STY.gra.mk();if(t){g.ev.gra=1;sxAsk(t,0)}return t}
const grInc=()=>{try{return incOf("seat",NEXTY())}catch(e){return null}};
const grDone=k=>!!grS().ev[k];
// called each quarter from the story tick
function grTick(){if(!grCit())return;const g=grS(),q=G.n.q,o=oo(),st=ooStand(),open=k=>sxOpen().some(s=>s.k==k),go=(k,T,quiet)=>{if(g.ev[k]||open(k))return;const t=STY[k].mk();if(t){g.ev[k]=q+1;if(!quiet)sxAsk(t,0)}};
 if(open("grd")&&grCanCollect())g.sig=Math.round((g.sig||0)+o.org*.6);
 if(!open("gra")&&(g.ev.gra||0)<4&&(!g.ev.gra||q-(g.gend||0)>=2)){const t=STY.gra.mk();if(t){g.ev.gra=(g.ev.gra||0)+1;sxAsk(t,0)}}
 if(q>=3&&(st.al>=1||o.org>=5))go("grb");
 if(q>=4&&(Math.round(G.me.nid||fame())>=14))go("grc");
 if(q>=2&&filingSoon()&&grCanCollect())go("grd",0,1);
 const C=G.camp;if(C&&!C.dead&&inRace(C)&&G.run=="seat"){if(!g.ev["gre"+C.yr]&&!open("gre")&&C.ph=="gen"){g.ev["gre"+C.yr]=1;const t=STY.gre.mk();if(t)sxAsk(t,0)}
  if(!g.ev["grf"+C.yr]&&!open("grf")){g.ev["grf"+C.yr]=1;const t=STY.grf.mk();if(t)sxAsk(t,0)}}}
// quarters left before the filing deadline (the end of the first quarter of the election year); null when no window is open
// The state legislative seat can be off the ballot in the coming cycle while filing is open for other offices; say which.
function seatOffCycle(){return filingOpen()&&!seatUpC(G.home,"SH",NEXTY(),calSeatM("seat",NEXTY()))}
function seatNextYr(){try{return calNext("seat")}catch(e){return null}}
function filingLeft(){if(!filingOpen()||!seatUpC(G.home,"SH",NEXTY(),calSeatM("seat",NEXTY())))return null;return(NEXTY()-2027)*4+filQ(G.home,NEXTY())-G.n.q}
// Passive collection obeys the same ballot deadline and qualification as manual collection.
function grCanCollect(){const left=filingLeft();return left!=null&&left>=0&&G.run!=="seat"&&grSigNeed()>petHave("seat")&&balRoute("seat").route!=="filed"}
const filingSoon=()=>{const l=filingLeft();return l!=null&&l>=0&&l<=4};
// ---- Ballot access is an Elections workflow, not a story: the rule, the count and the
// filing window live with the office you want. The story file reports it and hands over.
const GRD_WHY="A first-time candidate has to qualify for the ballot. The rule is legal and local: some states ask for a filing fee, some for a petition, some allow either. Doing the work yourself builds name recognition and an organization; a petition firm is faster, and voters notice paid circulators. About one name in five is ruled invalid, so a cushion matters.";
// Candidate field actions share one projection with the spending path.
const grWalkYield=org=>Math.round(22+org*1.4);
const grTeamYield=org=>Math.round(org*3.2),grRallyYield=org=>Math.round(30+org*2);
function grFieldMoves(){
 const org=oo().org;
 return [
  ["walk","Door to door",grWalkYield(org),1,0,"Build recognition and recruit locally."],
  ["rally","Petition rally",grRallyYield(org),1,1,org>=40?"Volunteer team at capacity.":"Grow your volunteer team.",org>=40?0:Math.min(1,40-org)],
  ["vol","Volunteer teams",grTeamYield(org),1,0,"Send your team across the district."],
  ["firm","Petition firm",60,0,6,"Save time but lose favorability."]
 ].map(([id,title,n,slots,cash,note,growth])=>{
  const lock=id==="vol"&&org<4?"Needs 4 volunteers":G.cap<slots?"Schedule full":G.cash<cash?"Need "+balMon(cash-G.cash)+" more":"";
  return {id,title,n,slots,cash,note,lock,growth}
 })
}
// Compare legal shifts in order. Recruit between shifts, pay a firm only for the
// remaining gap. Prefer the lowest cash cost, then the fewest schedule slots.
function grFieldRoute(gap){
 const cap=Math.min(8,Math.floor(G.cap)),ids=[];
 let best=null;
 function visit(org,remaining,spent){
  const firms=Math.max(0,Math.ceil(remaining/60)),cash=spent+6*firms;
  if(cash<=G.cash&&(!best||cash<best.cash||cash===best.cash&&ids.length<best.ids.length))
   best={cash,ids:ids.slice(),firms};
  if(remaining<=0||ids.length>=cap||(best&&(spent>best.cash||spent===best.cash&&ids.length+1>=best.ids.length)))return;
  function shift(id,n,growth,cost){
   if(spent+cost>G.cash)return;
   ids.push(id);
   visit(Math.min(40,org+growth),remaining-n,spent+cost);
   ids.pop()
  }
  shift("walk",grWalkYield(org),.6,0);
  if(org>=4)shift("vol",grTeamYield(org),.4,0);
  shift("rally",grRallyYield(org),1,1)
 }
 visit(oo().org,gap,0);
 return best
}
function grFieldPlan(gap,moves){
 const plan=grFieldRoute(gap);
 if(!plan)return (G.cap<1?"No slots left. ":"")+"You can’t finish this quarter with the time and cash available.";
 const steps=plan.ids.map(id=>moves.find(m=>m.id===id).title);
 if(plan.firms)steps.push("Petition firm"+(plan.firms>1?" × "+plan.firms:""));
 const n=plan.ids.length;
 return "Finish this quarter for "+(plan.cash?balMon(plan.cash):"free")+" in "+n+" slot"+(n===1?"":"s")+". "+steps.join(" → ")+(plan.firms?". Paid collectors lower favorability.":".")
}
function grPetitionH(){
 if(!grCit())return "";
 const {b,have,route}=balRoute("seat"),need=b.sig;
 if(!need||route==="filed"||G.run==="seat")return "";
 const left=filingLeft(),gap=Math.max(0,need-have),pct=Math.min(100,100*have/need);
 const timing=seatOffCycle()&&seatNextYr()?"Next on the ballot "+seatNextYr():left==null||left<0?"Filing closed":left===0?"Last quarter to file":"File by Q1 "+NEXTY();
 const moves=grFieldMoves();
 const row=m=>{
  const cost=[m.slots?"1 slot":"",m.cash?balMon(m.cash):""].filter(Boolean).join(" + ");
  const after=have+m.n;
  return `<button type="button" data-drive="${m.id}" onclick="grPetition('${m.id}')" ${m.lock?"disabled":""}>
    <span><strong>${m.title}</strong><span>${cost}</span></span>
    <span class="fd-gain">${m.id==="vol"&&oo().org<4?"Locked":"+"+m.n}</span>
    <span class="fd-note">${m.note}</span>
    <span class="fd-after">${m.lock?m.lock:after>=need?"Meets target":after+" total"}</span>
  </button>`
 };
 return `<section class="pet-card fd" id="petition" aria-label="Petition drive">
  <div class="fd-top"><span>${esc(sn(G.home))} · Petition drive</span><span>${timing}</span></div>
  <div class="fd-head"><div><h3>Ballot access</h3><span>${esc(officeFor("seat").t)}</span></div>
   <span class="fd-dial" style="--fill:${pct}%"><strong>${Math.floor(pct)}%</strong></span></div>
  <div class="fd-line" role="status"><strong>${have} / ${need}</strong><span>${gap?gap+" still needed":"Target reached"}</span></div>
  <div class="fd-track" role="progressbar" aria-label="Valid signatures" aria-valuenow="${Math.min(have,need)}" aria-valuemax="${need}"><div style="width:${pct}%"></div></div>
  <div class="fd-res">${G.cap} slots · ${balMon(G.cash)} · ${Math.floor(oo().org)} volunteers</div>
  ${left==null||left<0?`<p class="fd-plan">${seatOffCycle()&&seatNextYr()?`This seat is not on the ballot in ${NEXTY()}. It is next up in ${seatNextYr()}, so petition collection for it has not opened.`:"Collection is closed for this election."}</p>`:gap?`<div class="fd-plan">${grFieldPlan(gap,moves)}</div><div class="fd-grid">${moves.map(row).join("")}</div>`:`<p>You have enough signatures. Review the office requirements before filing.</p>`}
  <div class="fd-foot">Valid candidate signatures only. ${left!=null&&left>=0&&b.fee?"You may instead pay "+balMon(b.fee)+" at filing. ":""}${b.v?"":"This state uses an estimated game rule."}</div>
 </section>`
}
function grPetition(oid){
 if(!grCit()||!grSigNeed())return;
 const left=filingLeft();
 if(left==null||left<0){msg="The filing period is closed.";return render()}
 if(G.run==="seat"||petHave("seat")>=grSigNeed()||balRoute("seat").route==="filed")return;
 const m=grFieldMoves().find(x=>x.id===oid);
 if(!m)return;
 const g=grS();
 if(m.lock){msg=m.lock;return render()}
 if(m.slots)G.cap-=m.slots;
 if(m.cash)G.cash-=m.cash;
 g.sig=(g.sig||0)+m.n;
 if(oid==="walk"){ooC("nid",1.4);ooOrg(.6)}
 if(oid==="vol")ooOrg(.4);
 if(oid==="firm")ooC("fav",-1);
 if(oid==="rally"&&m.growth)ooOrg(m.growth);
 msg=`${m.title} brought in ${m.n} valid signatures. ${petHave("seat")} of ${grSigNeed()} collected.`+(oid==="firm"?" Reporters questioned your use of paid collectors.":oid==="rally"&&m.growth?" Your volunteer team grew.":"");
 return render()
}
function grOpenDrive(){tab="Elections";SXV=null;render();if(typeof setTimeout==="function")setTimeout(()=>{revealWorkspaceSection("petition")},0)}
// ---- A local fight: the first thing that gives a stranger a reason to be known
STY.gra={gap:0,once:0,title:s=>"A fight at "+(GRI[s.d.pk]?GRI[s.d.pk][s.d.i][0]:"home"),scan:()=>[],
 mk(){const me=G.me,g0=grS(),used=g0.used||(g0.used=[]),dk0=DK.find(k=>k.k==(me.dst&&me.dst.ar))||DK[1],ks=[grIssue()].concat(dk0.pri.filter(k=>GRK.includes(k)),GRK).filter((k,x,a)=>a.indexOf(k)==x),cands=ks.flatMap(k=>GRI[k].map((p,x)=>[k,x])).filter(c=>!used.includes(c[0]+c[1])),pc=cands[0]||[ks[0],0],pk=pc[0],i=pc[1],pl=GRI[pk][i],dl=me.dst&&me.dst.dl||0,L=Object.assign(sxPerson(dl,me.p),{job:pick(["retired teacher","pastor","small-business owner","nurse","union steward","tenant association president"]),now:"neighborhood leader",cn:1});pool()[L.id]=L;
  const inc=grInc(),j=G.sx.jr.find(x=>x.beat=="government")||G.sx.jr[0],cast={l:{k:"p",id:L.id}};if(inc)cast.i={k:"p",id:inc.id};if(j)cast.j={k:"j",id:j.id};
  const t=sxMake("gra",G.home,cast,{pk,i,sup:0,opp:4.2+rnd()*2.6,lid:L.id,iid:inc?inc.id:null,jid:j?j.id:null},`${pl[0][0].toUpperCase()+pl[0].slice(1)} ${pl[1]}. ${L.nm}, ${aAn(L.job)} ${L.job}, has been calling neighbors. Nobody in office has taken it up, and ${L.nm} is looking for someone who will stand up at the next public meeting.`);
  used.push(pk+i);t.t=STY.gra.title(t);sxLog(t,`${L.nm} asks neighbors to come to the next meeting about ${pl[0]}`);return t},
 urgent:()=>false,
 step(s){const d=s.d;s.stg=(s.stg||0)+1;if(G.n.q-s.t0<3)return;const pl=GRI[d.pk][d.i],r=d.sup+(rnd()-.5)*2.4,L=who(d.lid),g=grS(),gp=G.grp[OOG[d.pk]];
  if(r>=d.opp){const credit=d.inc?3:6;ooC("nid",7);ooC("fav",credit);ooOrg(3);if(gp)gp.rel=cl(gp.rel+6,-100,100);if(L)remember(L,"help",6,"you stood with them when nobody else would",0);g.gend=G.n.q;g.acc.push({k:"gra",pk:d.pk,t:pl[2],pl:pl[0],q:G.n.q});chron(G.me,pl[2]);pchron(pl[2]);
   moment("gra"+s.id,"A local victory",pl[2].replace(/\.$/,""),[["What happened",`${L?L.nm+" and ":""}the neighbors you organized filled the room, and the decision went their way.`],[d.inc?"Who got the credit":"Who remembers",d.inc?"The incumbent claimed part of the credit, but residents know who did the work.":"Residents know who did the work, and they have your phone number."]]);
   news(pl[2],`Neighbors credit ${G.me.nm}, who organized the effort${L?` with ${L.nm}`:""}.`);sxEnd(s,pl[2])}
  else if(r>=d.opp*.65){ooC("nid",5);ooC("fav",3);ooOrg(2);if(L)remember(L,"help",4,"you fought for it with them",0);g.gend=G.n.q;g.acc.push({k:"gra",pk:d.pk,t:`Won a partial victory over ${pl[0]}`,pl:pl[0],q:G.n.q,part:1});news(`A compromise on ${pl[0]}`,`Officials gave ground after pressure from residents led by ${G.me.nm}.`);sxEnd(s,"A partial victory: officials gave ground, but not all of it.")}
  else{ooC("nid",3);ooC("fav",1);ooOrg(1);if(L)remember(L,"help",3,"you fought beside them even though you lost",0);g.gend=G.n.q;g.acc.push({k:"gra",pk:d.pk,t:pl[3],pl:pl[0],q:G.n.q,lost:1});sxEnd(s,pl[3]+" You lost, but people saw who showed up.")}},
 ask(s){const d=s.d,pl=GRI[d.pk][d.i],me=G.me,o=oo(),L=who(d.lid),inc=d.iid!=null?who(d.iid):null,gk=OOG[d.pk],left=Math.max(0,3-(G.n.q-s.t0)),
  opts=[{id:"speak",l:"Speak at the public meeting (1 slot)"},{id:"pet",l:"Start a petition (1 slot)"},{id:"press",l:"Take the story to the local paper (1 slot)"},{id:"coal",l:`Bring in the ${GNAME(gk)} (1 slot)`},
   {id:"inc",l:inc?`Ask ${inc.nm} to act on it`:"Ask your representative to act on it",lock:sxLock(!d.asked,"you already asked")},{id:"ign",l:"Leave it for now"}];
  const lvl=d.sup<d.opp*.5?"Support is thin.":d.sup<d.opp?"Support is growing but not yet enough.":"You have more support than the other side so far.";
  return{t:`${pl[0][0].toUpperCase()+pl[0].slice(1)}`,body:`${pl[0][0].toUpperCase()+pl[0].slice(1)} ${pl[1]}. ${L?L.nm+" is organizing neighbors. ":""}${left} quarter${left==1?"":"s"} remain before the decision. ${lvl}`,why:"A local fight is how a stranger earns a name: people remember who showed up. Each action builds support for the cause and standing for you in different ways, and the other side has its own strength. Winning is not guaranteed, and losing publicly still earns respect.",dl:3,opts}},
 act(s,oid){const d=s.d,pl=GRI[d.pk][d.i],me=G.me,o=oo(),L=who(d.lid),g=grS(),inc=d.iid!=null?who(d.iid):null,gp=G.grp[OOG[d.pk]];
  if(oid=="speak"){if(!sxSlot())return false;d.sup+=1.2+Math.min(1.2,(me.nid||5)/40);ooC("nid",2.2);ooC("fav",.8);if(L)remember(L,"help",2,"you spoke up for their cause",0);return`You spoke for ${pl[0]} at the public meeting. People who had never heard your name asked how to help${L?`, and ${L.nm} introduced you around`:""}.`}
  if(oid=="pet"){if(!sxSlot())return false;const n=30+Math.round(o.org*2);d.sup+=1.5+o.org*.06;g.cs=(g.cs||0)+n;ooOrg(.8);return`You and a few volunteers gathered ${n} signatures on the community petition in a weekend. They show how many neighbors stand with the cause. They do not count toward your own candidate petition: ballot access needs signatures collected for you.`}
  if(oid=="press"){if(!sxSlot())return false;const j=d.jid!=null?sxJr(d.jid):null;d.sup+=1.1;ooC("nid",2.6);if(j)remember(j,"help",1.5,"you gave them a local story",0);return`${j?j.nm+" ran":"The local paper ran"} a story on ${pl[0]} with your quote in the second paragraph.`}
  if(oid=="coal"){if(!sxSlot())return false;d.sup+=1.5;if(gp)gp.rel=cl(gp.rel+3,-100,100);ooC("nid",1);return`The ${GNAME(OOG[d.pk])} sent organizers and a statement. Their members now know who brought them in.`}
  if(oid=="inc"){d.asked=1;if(inc&&(inc.rel||0)>=4&&inc.p==me.p||rnd()<.45){d.sup+=1;d.inc=1;if(inc)remember(inc,"note",.5,"you asked for their help on a local fight",0);return`${inc?inc.nm+"’s":"Your representative’s"} office sent a letter to the county. It helps, and it also lets them say they were involved.`}
   if(inc)remember(inc,"slight",-1,"you asked for help and then ran against them",0);g.snub=1;ooC("fav",.5);return`${inc?inc.nm+"’s":"Your representative’s"} staff said the matter was a county issue. You will remember that in the campaign, and so will your neighbors.`}
  return""},
 auto:()=>"The quarter passed with no one speaking up."};
// ---- The county party: gatekeepers, not voters
// Story stages advance each quarter; an endorsement already won must not be awarded again.
const GRB_ENDORSED="The county committee voted to endorse you over its own incumbent. That almost never happens, and it will be in the newspapers.";
const grCountyEndorsed=s=>!!(s.d.endorsed||(s.act||[]).some(a=>a.r===GRB_ENDORSED));
// The historical pool still resolves deceased chairs; only a living contact can conduct the meeting.
const grCountyChair=s=>{const c=who(s.d.cid);return c&&c.out?.how!=="died"?c:null};
STY.grb={gap:0,once:0,title:s=>"The county party chair",scan:()=>[],
 mk(){const st=ooStand(),M=st.own.slice().sort((a,b)=>b.rel-a.rel||a.id-b.id),c=M[0]||null;if(!c)return null;
  const t=sxMake("grb",G.home,{c:{k:"p",id:c.id}},{cid:c.id},`${c.nm} (${c.p}), who sits on your county committee, has heard you are organizing in the district. A seat held by a member of your own party is not given up lightly, and ${c.nm} wants to know what you intend before anyone offers help.`);t.t="A meeting with the county party";sxLog(t,`${c.nm} asks to meet you`);return t},
 urgent:()=>false,
 step(s){if(!grCountyChair(s)){sxEnd(s,"The county chair is no longer available; the meeting ended.");return}if(G.n.q-s.t0>=3)sxEnd(s,"The county party moved on to other business.");s.stg=(s.stg||0)+1},
 ask(s){const c=grCountyChair(s);if(!c)return null;const o=oo(),st=ooStand(),me=G.me,g=grS();
  return{t:"The county party",body:`${c?c.nm:"The chair"} asks what office you want, why now, and whether you will work with the party or against its incumbent. Your answer is remembered either way.`,why:"A challenger inside her own party needs the organization or must beat it. Pledging loyalty earns help and costs independence; running as an outsider keeps your voice and loses the machine; working a precinct earns respect the slow way.",dl:3,opts:[
   {id:"pledge",l:"Pledge to back the party’s priorities",lock:sxLock(!g.pledged&&!g.outsider,"you already gave your answer")},
   {id:"out",l:"Say you are running against the establishment",lock:sxLock(!g.pledged&&!g.outsider,"you already gave your answer")},
   {id:"cap",l:"Take a precinct captain job (1 slot)",lock:sxLock(!o.roles.includes("captain"),"you are already a precinct captain")},
   {id:"end",l:"Ask the county committee for its endorsement",lock:grCountyEndorsed(s)?"the county committee already endorsed you":sxLock(o.org>=10&&st.al>=2,"you need a volunteer organization of 10 and two party colleagues who back you")},{id:"ign",l:"Thank them and leave it there"}]}},
 act(s,oid){const c=grCountyChair(s);if(!c)return false;const o=oo(),st=ooStand(),g=grS();
  if(oid=="pledge"){g.pledged=1;if(c)remember(c,"help",3,"you pledged to work with the party",0);ooOrg(1);ooC("fav",-.5);return`${c?c.nm:"The chair"} nodded and said the party would take your calls. Some volunteers who dislike the party noticed.`}
  if(oid=="out"){g.outsider=1;if(c)remember(c,"slight",-2,"you announced you would run against the party’s incumbent",0);ooC("fav",2);ooC("nid",2);return`${c?c.nm:"The chair"} did not hide the annoyance. Independents and critics of the party heard you loud and clear.`}
  if(oid=="cap"){if(!sxSlot())return false;o.roles.push("captain");ooOrg(3);if(c)remember(c,"help",2,"you took a precinct captain job",0);return`You took a precinct. It is unglamorous: lists, rides to the polls, yard signs. The people who do it will remember you.`}
  if(oid=="end"){if(grCountyEndorsed(s))return false;const p=cl(.35+(c?c.rel*.01:0)+(g.pledged?.2:0)-(g.outsider?.3:0)+.02*o.org,.1,.85);if(rnd()<p){s.d.endorsed=1;ooC("end",.8);if(c)remember(c,"help",3,"you earned the county committee’s endorsement",0);pchron("Won the county committee’s endorsement");return GRB_ENDORSED}
   if(c)remember(c,"note",-.5,"you asked for an endorsement before you had earned it",0);return"The committee declined to endorse a challenger. Several members said they would reconsider next time."}
  return""},auto:()=>"The chair stopped waiting for an answer."};
// ---- Opposition research
const GRO=[["an unpaid tax lien from a business that failed years ago","a lien from the failure of a small business you ran"],["a heated letter to the editor from a decade ago","an angry letter to the editor you wrote years ago"],["a landlord’s lawsuit over a lease you broke","a lawsuit from a former landlord"],["an arrest at a protest that ended with the charge dropped","an arrest at a protest, with the charge later dropped"]];
STY.grc={gap:0,once:0,title:s=>"Opposition research",scan:()=>[],
 mk(){const j=G.sx.jr.find(x=>x.beat=="corruption")||G.sx.jr[0],i=Math.floor(rnd()*GRO.length),t=sxMake("grc",G.home,j?{j:{k:"j",id:j.id}}:{},{i,jid:j?j.id:null},`${j?j.nm:"A reporter"} has found ${GRO[i][0]} and called your campaign office for comment. Anyone who gets known gets looked into.`);t.t="A reporter has your file";sxLog(t,"A reporter asks about "+GRO[i][1]);return t},
 urgent:()=>false,
 step(s){if(s.d.deny&&!s.d.out&&G.n.q-s.t0>=1){s.d.out=1;if(rnd()<.55){ooC("fav",-7);ooC("nid",3);pub("integrity",-.3,"A story you denied turned out to be true");news(`${G.me.nm} denied a story that was true`,`Records confirm ${GRO[s.d.i][1]}. The campaign had said the story was false.`);sxEnd(s,"The records came out and your denial did not hold.");return}sxEnd(s,"The story did not take hold.");return}
  if(G.n.q-s.t0>=2)sxEnd(s,"The reporter published without you.")},
 ask(s){const j=s.d.jid!=null?sxJr(s.d.jid):null;return{t:"A reporter has your file",body:`${j?j.nm:"The reporter"} will print the story whether or not you comment. It concerns ${GRO[s.d.i][0]}.`,why:"Candidates are looked into once they become known. Disclosing early costs a little now and removes the sting; a denial works only if the story is weak; explaining gives your side without apology. Honesty is remembered by reporters, and so are false denials.",dl:2,opts:[
  {id:"disc",l:"Disclose it yourself, with context"},{id:"deny",l:"Deny the story"},{id:"expl",l:"Give the reporter a full statement (1 slot)"}]}},
 act(s,oid){const j=s.d.jid!=null?sxJr(s.d.jid):null;
  if(oid=="disc"){ooC("fav",-1.2);ooC("nid",1.5);if(j)remember(j,"help",2,"you disclosed it before they had to ask",0);sxEnd(s,"You told the story first.");return`You told the story yourself, on your own terms. ${j?j.nm+" noted that you did not wait to be asked.":"The paper noted that you did not wait to be asked."}`}
  if(oid=="deny"){s.d.deny=1;if(j)remember(j,"slight",-1,"you denied what they could document",0);return"You said the story was false. If the records say otherwise, that will be the story."}
  if(oid=="expl"){if(!sxSlot())return false;ooC("fav",-.4);ooC("nid",1);if(j)remember(j,"help",1,"you gave a full statement",0);sxEnd(s,"You gave a full statement.");return"You gave your side in detail. The story ran, with your explanation in the same column."}
  return""},auto:()=>"You did not return the call."};
// ---- Ballot access: a real legal requirement for a first-time candidate
STY.grd={gap:0,once:0,title:s=>"Petition drive",scan:()=>[],
 mk(){const t=sxMake("grd",G.home,{},{},`In ${sn(G.home)}, a first-time candidate qualifies with ${balText()}, collected from voters in the district. The filing period closes ${filTxt(G.home,NEXTY())}.`);t.t="The ballot is not open to you yet";t.stakes=GRD_WHY;sxLog(t,`${grSigNeed()} signatures required`);return t},
 urgent:()=>false,
 step(s){const g=grS();s.stg=(s.stg||0)+1;if(G.run=="seat"){g.ev.grd=1;sxEnd(s,"You filed with your signatures.")}else if(!filingOpen()){/* a closed drive must not be the last one: a citizen still needs the signatures in a later cycle */g.ev.grd=0;sxEnd(s,"The filing period closed.")}},
 auto:()=>"The petition clipboards stayed in the car."};
// ---- The forum with the incumbent
// A forum belongs to the live general-election race that invited the candidate.
function greRace(s){const C=grfRace(s);return C&&C.ph==="gen"?C:null}
STY.gre={gap:0,once:1,title:s=>"Candidate forum",scan:()=>[],
 mk(){const C=greRace();if(!C)return null;const opp=mainOpp(C),acc=grS().acc,t=sxMake("gre",G.home,opp?{o:{k:"p",id:opp.id}}:{},{race:C.id,oid:opp?opp.id:null,top:acc[0]?acc[0].t:null},`The League of Women Voters has invited every candidate in the district to a forum. ${opp?opp.nm+" will be there. ":""}Most voters will see only the local report afterward, so what you say in the first two minutes is what they will hear.`);t.t="Candidate forum";sxLog(t,"Forum scheduled");return t},
 urgent:()=>false,step(s){if(!greRace(s)){sxEnd(s,"Your campaign is no longer in this race; the candidate forum ended.");return}if(G.n.q-s.t0>=2)sxEnd(s,"The forum was held without you.")},
 ask(s){if(!greRace(s))return null;const g=grS(),opp=s.d.oid!=null?who(s.d.oid):null;return{t:"Candidate forum",body:`Each candidate gets two minutes and then questions. ${g.acc.length?"You can speak from what you have done in the district. ":"You have no accomplishment in the district to point to. "}${g.snub?"You can also remind voters who ignored the fight at your own door. ":""}`,why:"Forums are won on credibility. A record in the district is evidence; a plan shows substance; an attack on the incumbent draws attention and risks a backlash. Different approaches suit different candidates.",dl:2,opts:[
  {id:"story",l:"Tell the story of what you have done in the district",lock:sxLock(g.acc.length,"you have no local fight behind you yet")},
  {id:"plan",l:"Present a detailed plan on the district’s top issue"},
  {id:"hit",l:opp?`Press ${opp.nm} on the record`:"Press the incumbent on the record",lock:sxLock(opp,"there is no incumbent in this race")},
  {id:"pos",l:"Stay positive and keep it short"}]}},
 act(s,oid){if(!greRace(s))return false;const g=grS(),opp=s.d.oid!=null?who(s.d.oid):null,me=G.me,p=cl(.5+(me.fav||0)*.006+g.acc.length*.07,.25,.85);
  if(oid=="story"){ooC("fav",3.5);ooC("nid",3.5);sxEnd(s,"You spoke from experience.");return`You described the fight for ${g.acc.find(a=>!a.lost)&&g.acc.find(a=>!a.lost).pl||g.acc[0].pl||"your neighborhood"} and how it ended. People in the room had been there; several said so in the questions.`}
  if(oid=="plan"){if(rnd()<p){ooC("fav",3);ooC("nid",2.5);sxEnd(s,"Your plan landed.");return"Your plan was specific and the room noticed. The moderator asked the incumbent to answer it."}ooC("fav",.6);ooC("nid",1.5);sxEnd(s,"Your plan went over people’s heads.");return"Your plan had good ideas but too many numbers for a two-minute answer. The local paper called it earnest."}
  if(oid=="hit"){if(opp)remember(opp,"slight",-1.5,"you attacked their record at a public forum",0);if(rnd()<(g.snub?p+.15:p-.05)){ooC("nid",4);ooC("fav",1);sxEnd(s,"Your attack landed.");return`You pressed ${opp?opp.nm:"the incumbent"} on the record${g.snub?" and the ignored fight at your own door":""}. The exchange led the evening report.`}ooC("nid",3);ooC("fav",-2.5);sxEnd(s,"Your attack backfired.");return"The attack sounded personal. The audience groaned, and the incumbent thanked you for the question."}
  if(oid=="pos"){ooC("nid",1.5);ooC("fav",1.2);sxEnd(s,"You kept it short.");return"You kept it positive and short. Nobody remembered it, but nobody disliked it."}return""},
 auto:()=>"You skipped the forum."};
// ---- Endorsements: groups and editorial boards decide whether to back a challenger
// Interviews belong to one live first-time campaign, not a defeated or replacement race.
// Old saves without a race ID still require a live first-time House campaign.
function grfRace(s){const C=G.camp;return grCit()&&G.run==="seat"&&C&&C.k==="seat"&&inRace(C)&&(!s||s.d.race==null||s.d.race===C.id)?C:null}
STY.grf={gap:0,once:0,title:s=>"Endorsement interviews",scan:()=>[],
 mk(){const C=grfRace();if(!C)return null;const t=sxMake("grf",G.home,{},{race:C.id},`Groups and the newspaper are deciding whom to endorse. They are more likely to back a challenger who has done something in the district than one who has only promised to.`);t.t="Endorsement interviews";sxLog(t,"Interviews scheduled");return t},
 urgent:()=>false,step(s){if(!grfRace(s)){sxEnd(s,"Your campaign is no longer in this race; the endorsement interviews ended.");return}s.stg=(s.stg||0)+1;if(G.n.q-s.t0>=3)sxEnd(s,"The endorsement season ended.")},
 ask(s){const C=grfRace(s);if(!C)return null;const me=G.me,pk=(G.plat||[]).filter(k=>OOG[k]).map(k=>OOG[k]),g1=pk[0]||"tea",g2=pk[1]||"lab",used=s.d.used||(s.d.used={});
  return{t:"Endorsement interviews",body:`Your platform ties you to the ${GNAME(g1)} and the ${GNAME(g2)}. Each can decide to endorse you, and the newspaper’s editorial board interviews every candidate. An endorsement sends a signal to voters who have not made up their minds.`,why:"Endorsements follow trust and track record. A group that already trusts you, a platform it shares and a record it can point to make a yes more likely; asking too early costs little but wastes a slot.",dl:2,opts:[
   {id:"g1",l:`Seek the ${GNAME(g1)}’s endorsement (1 slot)`,lock:(C.eg||[]).includes(g1)?"this group already endorsed your campaign":sxLock(!used.g1,"you already asked")},{id:"g2",l:`Seek the ${GNAME(g2)}’s endorsement (1 slot)`,lock:(C.eg||[]).includes(g2)?"this group already endorsed your campaign":sxLock(!used.g2,"you already asked")},{id:"ed",l:"Interview with the newspaper’s editorial board (1 slot)",lock:sxLock(!used.ed,"you already did")},{id:"ign",l:"Skip the interviews"}]}},
 act(s,oid){const C=grfRace(s);if(!C)return false;const g=grS(),me=G.me,pk=(G.plat||[]).filter(k=>OOG[k]).map(k=>OOG[k]),g1=pk[0]||"tea",g2=pk[1]||"lab",u=s.d.used||(s.d.used={});
  const win=(gid,lab)=>{if((C.eg||[]).includes(gid)||u[oid])return false;const gr=G.grp[gid],p=cl(.22+gr.rel*.006+g.acc.length*.07+((G.plat||[]).some(k=>OOG[k]==gid)?.12:0)+.003*oo().org,.08,.85);
   if(!sxSlot())return false;u[oid]=1;if(rnd()<p){C.eg=(C.eg||[]).concat(gid);gr.rel=cl(gr.rel+8,-100,100);ooC("end",.7);G.cash+=Math.round(3+Math.max(0,gr.rel)*.06);ooC("nid",2);news(`${lab} endorses ${me.nm}`,`The endorsement cites ${me.nm}’s work in the district.`);return`The ${lab} endorsed you. Its members will see your name on their mailers, and its political committee sent a check.`}
   gr.rel=cl(gr.rel-.5,-100,100);return`The ${lab} said it would stay neutral in this race. They liked you, but wanted to see more.`};
  if(oid=="g1")return win(g1,GNAME(g1));if(oid=="g2")return win(g2,GNAME(g2));
  if(oid=="ed"){if(!sxSlot())return false;u.ed=1;const j=G.sx.jr[0],p=cl(.25+(me.nid||5)*.004+g.acc.length*.07+(me.fav||0)*.004,.1,.8);if(j&&rnd()<p){remember(j,"help",2,"you impressed the editorial board",0);ooC("fav",2.5);ooC("nid",3);news(`The editorial board backs ${me.nm}`,"The paper called the challenger the better prepared of the candidates.");return"The newspaper endorsed you, calling you the best prepared candidate in the race."}ooC("nid",1);return"The editorial board gave no endorsement but said you were impressive for a first-time candidate."}
  return""},auto:()=>"The interviews ended without you."};
OUTK.push("gra","grb","grc","grd","gre","grf");
// ---- The first weeks in office for someone who has never held it
function grSworn(){const g=grS();if(g.sworn)return;g.sworn=1;G.bud=Math.max(G.bud||0,OFFB[G.off]||0);G.cap=Math.max(G.cap,3);const me=G.me,debts=g.acc.filter(a=>!a.lost);
 moment("sworn"+G.n.q,"Sworn in",`You are now ${G.off===1?"Governor":G.off===2?"President":"a member of the "+(CHN[pch()]||"legislature")}`,[["The road here",`You were a ${me.cit==2?"community organizer":"private citizen"} when you began. ${g.acc.length?g.acc[0].t:"You built a base from nothing"} and you won a seat nobody expected you to win.`],["What comes next",`Your schedule, staff and budget are new, and so are the expectations of the people who helped you. ${debts.length?"The people you fought for expect you to act on it.":""}`]]);
 chron(me,"Sworn in for the first time");pchron("Sworn in for the first time");
 for(const a of debts.slice(0,2)){post("sto",{key:"grd"+a.pk+G.n.q,tab:"Draft",t:"The people you fought for are watching",body:`${a.t} Those who stood with you expect action on ${CATS[a.pk]} now that you ${G.off===1||G.off===2?"can work with legislative leaders to advance a proposal":"can introduce a bill"}.`,why:"You asked neighbors to trust you before you could do anything about it. Now you can.",dl:4,opts:[{id:"go",l:"Draft a bill"},{id:"ok",l:"Noted"}],pri:2});if(!(G.plat||[]).includes(a.pk)&&(G.plat||[]).length<3)G.plat=(G.plat||[]).concat(a.pk)}
 G.intro=1}
