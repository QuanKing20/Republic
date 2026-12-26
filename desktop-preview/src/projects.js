// ============================================================ sustained community projects
// A project takes about a year and four decisions (permits, money, opposition, opening). Each choice changes the odds that it opens
// and who gets the credit. Started from the out-of-office menu (STY.out "proj"); runs on the story stream; state lives in the story.
const PJN={edu:["a free tutoring program","the tutoring program"],hlt:["a mobile clinic","the clinic"],wel:["a benefits clinic","the clinic"],hou:["a repair-and-weatherization drive for older homes","the repair drive"],inf:["a safer crossing and a fixed bridge approach","the crossing"]},
 PJS=[["Permits and a place to work",s=>`The county will not let ${s.d.sh} open without a site and sign-offs. The people who decide have never heard of you.`],
  ["Money",s=>`The budget is about $${s.d.gap}k short. Without it ${s.d.sh} will open late and small.`],
  ["Opposition",s=>`${s.d.opp} says ${s.d.sh} will bring traffic and cost. A few neighbors have started to agree.`],
  ["Opening day",s=>`${s.d.sh[0].toUpperCase()+s.d.sh.slice(1)} is approaching its planned opening. The remaining risks will determine whether it succeeds; decide who will share the credit if it opens.`]];
// Historical project sponsors remain in the person pool; death ends their active participation.
const prjInc=s=>{const m=s.d.inc!=null?who(s.d.inc):null;return m&&m.out&&m.out.how==="died"?null:m};
const prjG=s=>OOG[s.d.pk],prjUp=t=>t[0].toUpperCase()+t.slice(1);
// Keep the selected project stable from preview to commitment; district needs and platform issues are offered first.
function prjChoices(){const me=G.me,dk=DK.find(k=>k.k==(me.dst&&me.dst.ar))||DK[1];return [...new Set([...dk.pri,...(G.plat||[]),...Object.keys(PJN)])].filter(k=>Object.hasOwn(PJN,k))}
const prjOption=(k,i)=>i===0?"proj":"proj_"+k;
const prjEffort=l=>l&&!(l.rest>0)?Math.max(0,l.sk*Math.max(0,1-.16*l.fat)):0;
STY.prj={gap:0,once:0,title:s=>s.d.tt||"A project of your own",scan:()=>[],
 mk(pk=prjChoices()[0]){if(!Object.hasOwn(PJN,pk))return null;const me=G.me,inc=grInc(),dn=me.dst?me.dst.nm:"your district",
  d={pk,sh:PJN[pk][1],nm:PJN[pk][0],q:0,inc:inc?inc.id:null,gap:Math.round(3+rnd()*4),opp:pick(["A neighborhood association","A group of landlords","The county commissioner’s office","A coalition of homeowners"]),done:0,dn};
  const t=sxMake("prj",G.home,{},d,`You have decided to bring ${PJN[pk][0]} to ${dn}. It will take about a year and four decisions. Your crew can help with fundraising and outreach.`);
  t.t=d.tt=`${prjUp(PJN[pk][0])} for ${dn}`;sxLog(t,`You commit to ${PJN[pk][0]}`);return t},
 step(s){const d=s.d;if(G.off>=0){sxEnd(s,"You took office, and the project passed to the volunteers.");return}
  if(!d.done)return;d.done=0;if(s.stg>=3){STY.prj.finish(s);return}sxStage(s,s.stg+1);sxLog(s,PJS[s.stg][0])},
 finish(s){const d=s.d,o=oo(),me=G.me,g=G.grp[prjG(s)],inc=prjInc(s),shared=!!d.shared&&(d.sg!==1||!!inc),attended=shared&&d.sg===1&&!!inc,p=cl(.32+.11*d.q+.012*o.org+(g?.002*g.rel:0),.1,.92);
  if(rnd()<p){o.proj=(o.proj||0)+1;ooC("fav",4+d.q*.6);ooC("nid",2.5+(shared?0:1.5));ooOrg(1.5);if(g)g.rel=cl(g.rel+4,-100,100);pub("service",1,`You led ${d.nm} at home`);pchron(`Opened ${d.nm} in ${d.dn}`);if(inc&&d.sg==1)remember(inc,"help",2.5,`you shared the stage when ${d.nm} opened`,0);else if(inc&&d.sg==-1)remember(inc,"slight",-1.5,`you opened ${d.nm} without them`,0);alog("local",`${me.nm} opened ${d.nm} in ${d.dn}`,{w:1,st:G.home,ids:[0]});
   moment("prj"+s.id,"Something you built",`${prjUp(d.nm)} opened in ${d.dn}`,[["What it took",`A year, four hard decisions and ${d.q>=2?"more goodwill than you expected":"a lot of favors"}.`],[attended?"Who stood beside you":"Who remembers",attended?`${inc.nm} cut the ribbon with you. They will not forget that you shared the stage.`:"Residents know whose project it was, and who showed up."]]);
   sxEnd(s,`${prjUp(d.nm)} opened.`)}
  else{ooC("fav",-1);ooC("nid",1.5);ooOrg(.5);pchron(`Led an unfinished project in ${d.dn}`);sxEnd(s,"The project stalled before opening. People remember that you tried, and what went wrong.")}},
 ask(s){if(G.off>=0)return null;const d=s.d,st=s.stg,inc=prjInc(s),fl=crewOf("fund"),cn=crewOf("door");if(d.done||st>3)return null;
  const O=[];
  if(st==0){O.push({id:"hear",l:"Make your case at a public hearing (1 slot)"});O.push({id:"spon",l:inc?`Ask ${inc.nm} to sponsor it`:"Ask a council member to sponsor it",lock:sxLock(!!inc,"there is no one to ask")});O.push({id:"law",l:"Hire a land-use lawyer ($2k)",lock:sxLock(G.cash>=2,"you do not have $2k")})}
  if(st==1){O.push({id:"fund",l:fl&&prjEffort(fl)>0?`Have ${fl.m.nm}’s finance committee raise it`:"Hold a fundraiser for it (1 slot)"});O.push({id:"gnt",l:`Ask the ${GNAME(prjG(s))} for a grant`});O.push({id:"cut",l:"Scale it back to what you can afford"})}
  if(st==2){O.push({id:"kit",l:"Sit down with the opponents, one kitchen table at a time (1 slot)"});O.push({id:"rally",l:cn&&prjEffort(cn)>0?`Have ${cn.m.nm}’s canvassers turn out supporters`:"Turn out supporters yourself (1 slot)"});O.push({id:"push",l:"Keep building and let them complain"})}
  if(st==3){O.push({id:"share",l:inc?`Invite ${inc.nm} to cut the ribbon with you`:"Invite local officials to the opening"});O.push({id:"own",l:"Hold it with the volunteers and neighbors only"})}
  return{t:d.tt,body:`${PJS[st][1](s)} Stage ${st+1} of 4: ${PJS[st][0].toLowerCase()}.`,why:"Each choice changes the odds that the project opens and who gets the credit. Nothing here buys a result: a project that skips the hard conversations tends to stall.",dl:2,opts:O}},
 act(s,oid){if(G.off>=0)return false;const d=s.d,o=oo(),me=G.me,inc=prjInc(s),g=G.grp[prjG(s)],ok=t=>{d.done=1;return t},fl=crewOf("fund"),cn=crewOf("door");
  if(oid=="hear"){if(!sxSlot())return false;if(rnd()<cl(.5+.012*(me.nid||fame())+.015*o.org,.3,.9)){d.q+=1;ooC("nid",1.5);return ok("You made your case to the commissioners with neighbors behind you. They gave you the site.")}d.q+=.2;return ok("The hearing ran long and the commissioners deferred. You will get the site, later and on worse terms.")}
  if(oid=="spon"){if(!inc)return false;if(rnd()<cl(.35+.03*inc.rel,.15,.8)){d.q+=1.2;d.shared=1;remember(inc,"help",2,"you asked them to sponsor your project",0);return ok(`${inc.nm} agreed to sponsor it and called the commissioners. They will expect a seat at the opening.`)}d.q+=.1;remember(inc,"note",-.5,"you asked them for help and were told to wait",0);return ok(`${inc.nm}’s office said it would look into it. Nothing came of it.`)}
  if(oid=="law"){if(G.cash<2)return false;G.cash-=2;d.q+=1.2;return ok("The lawyer found a zoning variance nobody had thought of. It cost $2k and saved months.")}
  if(oid=="fund"){const delegated=fl&&prjEffort(fl)>0;if(!delegated&&!sxSlot())return false;const f=delegated?prjEffort(fl):.6,gain=Math.max(0,Math.round(1+f*5));if(gain>=d.gap){d.q+=1;return ok(`$${gain}k came in, enough to cover the gap.`)}d.q+=gain/d.gap*.8;return ok(`$${gain}k came in against a $${d.gap}k gap. It may open smaller than planned.`)}
  if(oid=="gnt"){if(g&&rnd()<cl(.3+.006*g.rel,.15,.8)){d.q+=1.3;g.rel=cl(g.rel+2,-100,100);return ok(`The ${GNAME(prjG(s))} approved a grant. They will want to be named at the opening.`)}d.q-=.2;return ok(`The ${GNAME(prjG(s))}’s board said not this year.`)}
  if(oid=="cut"){d.q-=.4;return ok("You scaled it back to what the money allows. It will be smaller if it opens.")}
  if(oid=="kit"){if(!sxSlot())return false;d.q+=1;ooC("fav",1.2);return ok("You sat in six kitchens. Two people changed their minds, and one of them is now helping.")}
  if(oid=="rally"){const delegated=cn&&prjEffort(cn)>0;if(!delegated&&!sxSlot())return false;const f=delegated?prjEffort(cn):.5;if(rnd()<.35+.5*f){d.q+=.9;ooC("nid",1.5);return ok("Supporters outnumbered the opponents at the next meeting, and the room felt it.")}d.q+=.1;return ok("The turnout was thin and the opponents had the louder voices.")}
  if(oid=="push"){d.q-=.8;ooC("fav",-.8);return ok("You kept building. The neighbors who opposed it feel they were not heard.")}
  if(oid=="share"){d.shared=1;d.q+=.5;d.sg=inc?1:0;return ok(`${inc?inc.nm:"The county"} has agreed to stand beside you if it opens. Nothing is promised to anyone until opening day comes.`)}
  if(oid=="own"){d.shared=0;d.q+=.3;d.sg=inc?-1:0;return ok("You will hold the opening with the volunteers and neighbors only, if it gets that far.")}
  return false},
 auto(s){if(G.off>=0)return "the project passed to the volunteers when you took office.";s.d.q-=.6;s.d.done=1;return"the decision was made for you, and not well."}};
