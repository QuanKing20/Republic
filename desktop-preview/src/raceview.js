// ===== Elections: race views (CH54, corrected in CH56; comparison build only) =====
// Three optional compositions for the Elections tab. They exist only in the separate comparison build
// (tools/ch56/build.js); the production src/ tree does not contain this file. Off by default
// (ST.elx: 0 original, 1 A, 2 B, 3 C; ?elx=N selects one for a single session). Everything here only READS the live model
// and calls the same handlers as the shipped tab (fund, adBuy, fieldBuy, appear, outreach, prepDebate, askEnd, jumpCamp,
// hqHire, cdOpen, cdAsk, cdFile, cdCancel): no people are created, rnd() is never called and G is never written while
// drawing. The one piece of view state is the state chosen on the map (RKS).
//   A  "Race board"   - a quarter-by-quarter track, then standing / field / moves as three working columns.
//   B  "Ballot paper" - polling standings drawn on a muted ballot-style sheet, with the campaign office beside it.
//   C  "Terrain desk" - the race by where the votes are: a state map in a presidential race, trail coverage otherwise.
// Parity rule (CH56): every active-race variant keeps the shipped screen's filed-status card (cdView: explore another
// office, withdraw with its warning, cancel, confirm) and a "Campaign file" holding every other block of the shipped
// screen (strategy brief, primary detail, third-party candidate, primary results, every opponent, headquarters staff,
// the full endorsement list, the log, chamber standing, record, approval and the results map).
const RKN=["Original","A · Race board","B · Standings sheet","C · Terrain desk"];
let RKU=0,RKS=null;
function rkUrl(){if(RKU)return;RKU=1;try{if(typeof location!=="undefined"&&location.search){const v=new URLSearchParams(location.search).get("elx");if(v!=null&&/^[0123]$/.test(v))ST.elx=+v}}catch(e){}}
const rkOn=()=>{if(typeof ST==="undefined")return 0;rkUrl();return ST.elx>0&&ST.elx<=3?ST.elx|0:0};
function rkPick(orig){const v=rkOn();return v?()=>rkRoot(v):orig}
function rkSel(id){RKS=id;render()}

// ---------- the facts every composition shares (read-only) ----------
const rkPct=v=>Number.isFinite(v)?f1(v)+"%":"—";
const rkOrd=n=>n+(["th","st","nd","rd"][(n%100>10&&n%100<14)?0:Math.min(n%10,4)%4]||"th");
function rkPhase(C){if(C.sp){const q=G.n.q;return{steps:[["Special election called",C.q0],["Election",C.eq]],cur:q>=C.eq?1:0,b:C.eq-3,left:Math.max(0,C.eq-q),target:"the special election"}}
 const q=G.n.q,b=(C.yr-2027)*4,pq=b+(typeof priQc=="function"?priQc(C):1),steps=[["Campaign",b-4],["Primary",pq],["Debate",b+2],["Election",b+3]],cur=q>=b+3?3:q>=b+2?2:q>=pq?1:0,prim=C.ph==="prim"&&C.ind!==G.me;
 return{steps,cur,b,left:Math.max(0,(prim?pq:b+3)-q),target:prim?C.k==="pres"?"the last primaries":"the primary":"the general election"}}
function rkData(){
 const C=G.camp,me=G.me;if(!C)return null;
 const pr=C.ph=="prim",inR=!!inRace(C),pe=C.ind===me,pres=C.k=="pres",p=pres?null:pollAsMe(C),gp=pres?presPoll(C):null,s=C.cs&&C.cs[me.id]||null;
 const sh=pres?gp.nat:C.ind?100*(p.V[pe?"I":me.p]||0):cl(me.p=="D"?p.sh:100-p.sh,0,100);
 const opp=typeof mainOpp==="function"?mainOpp(C):null;
 const riv=pr?(pe?[cand(C,"D"),cand(C,"R")].filter(Boolean):C.hop[me.p].filter(x=>x!==me)):[C.nom.D,C.nom.R,C.ind].filter(x=>x&&x!==me);
 const pst=pr?primShares(C,C.hop[me.p],me.p):{},pwhy=pr&&inR&&!pe?whyPrimary(C,me.p):null;
 const known=C.rev>0||(HQ()&&HQ().pol);
 const primary=pr&&inR&&!pe;
 const pub=pres||pr?null:pwPub(C);
 return{C,me,pr,inR,pe,pres,p,gp,s,sh,opp,riv,pst,pwhy,known,primary,ph:rkPhase(C),pub,
  lead:pub?pub.lead:pres?(gp.ev>=gp.majority):C.ind?sh>=100*Math.max(...Object.entries(p.V).filter(([k])=>k!==(pe?"I":me.p)).map(([,v])=>v)):sh>=50,
  tr:theme(),A:t=>adAmt(C,t,"nat")}}
// Primary standing first; the general-election figure is a separate, labelled party projection.
function rkStand(d){
 const out={};
 if(d.primary){const rows=[d.me,...d.riv].sort((a,b)=>(d.pst[b.id]||0)-(d.pst[a.id]||0)),rank=rows.indexOf(d.me)+1,v=d.pst[d.me.id];
  out.prim={v,rank,n:rows.length,lead:rows[0],youLead:rows[0]===d.me,txt:rows.length<2?"No other candidate has filed in the "+PN(d.me.p)+" primary.":rows[0]===d.me?"You lead the field.":esc(rows[0].nm)+" leads with "+rkPct(d.pst[rows[0].id])+"."}}
 out.gen=d.pres
  ?{lab:d.C.ind?"General election · three-way model":"General election · your party’s projection",big:d.gp.ev+"",unit:" EV",sub:`${d.gp.tossups} EV in toss-up states · ${d.gp.majority} to win`,note:d.primary?"A projection for your party from state polling if it is nominated. It says nothing about whether you win the nomination.":d.C.ind?"A model estimate, not a published poll.":"A projection from state polling, not a count."}
  :{lab:d.pub?"General election · last published poll":d.C.ind?"General election · three-way model":d.primary&&!nomSure(d.C)?"General election · if you win the nomination":"General election · polling estimate",big:d.pub?`${d.pub.you}–${d.pub.opp}%`:rkPct(d.sh),unit:"",sub:d.pub?`Published poll, ${qlab(d.pub.q)}: ${d.pub.ind?`${d.pub.indN||"the independent"} ${d.pub.ind}%, `:""}${d.pub.und}% undecided · ±${f1(2*d.pub.moe)} on the lead. Campaign estimate today: ${rkPct(d.sh)}.`:d.C.ind?"Three-way model, not a published poll":`±${f1(d.p.moe)} points · two-party vote`,note:d.primary?"Polling against the likely opponent. Win the nomination first.":"Polls carry a margin of error and cannot see turnout or late deciders."};
 return out}
function rkStandH(d,big,gen){const s=rkStand(d),P=gen?null:s.prim;
 return`<div class="rk-stand-pair${big?" big":""}">${P?`<div class="rk-stat prim"><small>Primary standing · ${esc(PN(d.me.p))} nomination</small>${P.n<2?`<b class="rk-num rk-alone">Unopposed so far</b>`:`<b class="rk-num">${rkPct(P.v)}</b><span class="rk-verdict">${rkOrd(P.rank)} of ${P.n} · ${P.youLead?"leading":"behind"}</span>`}<small class="rk-fine">${P.txt}</small></div>`:""}
 <div class="rk-stat gen ${d.lead?"ahead":"behind"}${P?" sub":""}"><small>${esc(s.gen.lab)}</small><b class="rk-num">${esc(s.gen.big)}<i>${esc(s.gen.unit)}</i></b>${P||gen?"":`<span class="rk-verdict">${d.lead?"Ahead":"Behind"}</span>`}<small class="rk-fine">${esc(s.gen.sub)}</small><small class="rk-fine">${esc(s.gen.note)}</small></div></div>`}
// The figure a candidate has in the last published poll, or null when there is none: every panel prints the poll before the model.
const rkPub=(d,c)=>!d.pub||!c?null:c===d.me?d.pub.you:c===d.C.ind?d.pub.ind:d.pub.opp;
// A quiet quarter. When the poll itself still moved, say so: the change is then ordinary variation, not something the campaign did.
const rkStill=C=>{const h=C.hist||[],a=h.at(-1),b=h.at(-2),now=a&&C.nom&&!nomAsMe(C)?pollAsMe(C).sh:a&&a[1];/* the figure the page and its chart show today, so that one change is not printed as two numbers */return a&&b&&Math.abs(now-b[1])>=1?`The poll moved ${f1(Math.abs(now-b[1]))} points since last quarter. Nothing you or your opponent did explains it, and polls move a few points on their own.`:"Little has moved since last quarter."};
// Nobody to name yet: say which contest is still empty, so it never contradicts the likely November opponent shown above.
const rkNoRival=pr=>pr?"Nobody else has filed for your party\u2019s nomination.":"Nobody has filed against you.",rkNoTarget=d=>d.primary?"No rival in your primary to run these against.":"Nobody has filed against you, so there is no one to contrast.";
// The moves a campaign can make this quarter, with their real price. One list, three presentations.
const rkDoW=(C,k)=>({fund:"Raise money",vol:doorRace(C)?"Knock on doors":"Send volunteers",press:"Call reporters",town:"Hold a town hall",debate:"Prepare"})[k]||"Go";
function rkMoves(d){
 const {C,s}=d,out=[],cash=G.cash,cap=G.cap,add=(o)=>out.push(o),slotWhy=cap<1?"No schedule slot is left this quarter.":"";
 add({k:"fund",grp:"Money",t:"Fundraise",d:"A slot of calls and dinners; raises campaign funds. "+rushHint(),price:"1 slot",act:"fund()",off:cap<1,why:slotWhy});
 for(const [k,t0,dsc] of [["rec","Record ads","Build favorability on your record; half of the exposure fades each quarter. Buttons show points gained now → "+(contestedPrimary(C)?"by the primary":"on election day")+"."],["att","Contrast ads",`Hit ${d.opp?esc(d.opp.nm.split(" ").slice(-1)[0]):"your opponent"}’s weak point; it backfires if there is none.`],["fld","Field organization",fieldNote(C)]]){
  const blocked=k==="att"&&!d.opp;
  const row=adTiers(C).map(t=>{if(k==="fld"){const p=fieldOffer(C,s,t);return {cost:mny(p.cost),see:fieldOutlook(C,t),lab:fieldOfferLabel(p,fieldOutlook(C,t)),act:`fieldBuy(${t})`,off:!!p.reason,why:p.reason,tip:p.reason?"":outlookTip(fieldOutlook(C,t)).trim()}}return {cost:mny(d.A(t)),see:blocked?null:adOutlook(C,k,t,"nat",d.opp),lab:mny(d.A(t))+(blocked?"":t===3&&nidGain(C,k,t,"nat",d.opp)!=null?" · +"+f1(nidGain(C,k,t,"nat",d.opp))+" recognition":adTail(adOutlook(C,k,t,"nat",d.opp))),act:`adBuy('${k}',${t})`,off:blocked||!affordsAd(d.A(t)),why:blocked?rkNoTarget(d):!affordsAd(d.A(t))?`You have ${mny(cash)} in hand.`:"",tip:blocked?"":outlookTip(adOutlook(C,k,t,"nat",d.opp)).trim()}});
  add({k,grp:"Money",t:t0,d:blocked?rkNoTarget(d):dsc,price:"money",tiers:row})}
 if(s){
  add({k:"vol",grp:"Time",t:doorRace(C)?"Knock on doors":"Volunteer weekend",d:"No money needed: "+(doorRace(C)?"you and your volunteers":"volunteers")+" knock doors. Ground organization rises now and "+(gndKeep(C)>.9?"stays until the primary":"fades by about a third each quarter")+". Once a quarter.",price:"1 slot · +"+f1(driveGain())+" organization",act:"volunteerDrive()",off:cap<1||s.gv===G.n.q,why:s.gv===G.n.q?"Done this quarter.":slotWhy});
  add({k:"press",grp:"Time",t:"Local press",d:"No money needed: pitch local papers, radio and stations. Raises name recognition, more when you have a record to show. Once a quarter.",price:"1 slot · +"+f1(pressGain(s).dn)+" recognition",act:"localPress()",off:cap<1||s.lp===G.n.q,why:s.lp===G.n.q?"Done this quarter.":slotWhy});
  add({k:"town",grp:"Time",t:"Town halls",d:"Listen to voters; standing, and what they care about.",price:"1 slot",act:"outreach()",off:cap<1,why:slotWhy});
  add({k:"debate",grp:"Time",t:"Debate preparation",d:debateClosed(C)||`${s.prep}/2 sessions done.${C.ph==="prim"?" They count in the primary and again in the fall debate.":""}`,price:"1 slot each",act:"prepDebate()",off:!!debateClosed(C)||cap<1||s.prep>=2,why:debateClosed(C)||(s.prep>=2?"Your team says you are as ready as you can be.":slotWhy)})}
 if(adTiers(C)[0]===3){const ord=["fund","vol","press","town","debate","fld","rec","att"];out.sort((x,y)=>{const f=k=>{const i=ord.indexOf(k);return i<0?99:i};return f(x.k)-f(y.k)})}
 return out}
// Every endorsement the shipped screen offers: the first four are visible, the rest are one disclosure away.
function rkEnds(d){try{return endTargets().map(t=>{const m=who(t.id);return{t,m,line:m?relLbl(m)+" · "+endStatus(m):""}})}catch(e){return[]}}
const rkEndRow=e=>`<div class="rk-end"><span class="studio-endorser">${e.m?`<button class="lnk studio-endorser-face" aria-label="Open profile of ${esc(e.t.nm)}" onclick="openPro(${e.t.id})">${portrait(e.m,32)}</button>`:""}<span><b>${esc(e.t.nm)}</b><small>${esc(e.t.t)}${e.line?" · "+esc(e.line):""}</small></span></span>${endAskH(G.camp,e.t.id)}</div>`;
function rkEndBlock(d,n){const L=rkEnds(d),k=n||4;const note=endNote(),fine=note?`<p class="m rk-fine">${note}</p>`:"";if(!L.length)return`<p class="m rk-fine">Everyone who would back you today has been asked.</p>`+fine;
 return endFold(L,rkEndRow,k,"rk-more")+fine}
const rkBtn=(x,cls="s")=>`<button class="${cls}" onclick="${x.act}" ${x.off?`disabled title="${esc(x.why)}"`:x.tip?` title="${esc(x.tip)}"`:""}>${esc(x.lab)}</button>`;
function rkFace(c,sz){return c?portrait(c,sz):""}
function rkCandInfo(d,c){const w=weak(d.C,c),st=strengths(d.C,c);
 return{st:st.length?"Strengths: "+st.join(", "):"",wk:d.known?(w[1]?"Weak point: "+w[1]:"No obvious weakness"):"Weak point unknown (town halls or a pollster reveal it)"}}
// Someone who sits in a chamber gets the chamber by name; anyone else has years in public life (the same words the dossiers use), not in an office.
function rkYears(c){const y=Math.floor(c.yrs||0),ch=CHALL.find(x=>members(x).includes(c)),n=y+(y==1?" year":" years");return ch?(y?n+" in the ":"first year in the ")+CHN[ch]:y?n+" in public life, holds no office now":"political newcomer"}
const up1=t=>t?t[0].toUpperCase()+t.slice(1):"";
function rkJob(c){if(c===G.me&&G.off>0)return OFFN()+(jobSay(c)?", "+jobSay(c)+" before politics":"");const s=c.st&&c.st!=G.home?sn(c.st):"",p=(c.hi||0)>=2?"statewide figure"+(s?" from "+s:""):[s,rkYears(c)].filter(Boolean).join(" · ");return up1([p,(c.hi||0)>=2?"":jobSay(c)||""].filter(Boolean).join(" · "))}
const rkRaceName=C=>`${C.yr} ${kr(contestOffice(C))} race`;
// CH68: the CH56 views show the filed-status card (production cdView) with phase-accurate wording in a primary.
const rkCdView=()=>{const h=typeof cdView==="function"?cdView():"";const C=G.camp;return !C||C.ph!=="prim"?h:h.replace("On the ballot:","On the primary ballot:").replace(/You filed for the (\d{4}) election\./,"You filed for the $1 primary.")};
// The no-race state: facts the player can act on (filing window, the offices open to them and what is missing).
// Without a campaign, the page opens on the one thing to do next: what it is, when it must be done, and the button for it.
function rkWhen(nx){if(!filingOpen())return`Filing for ${nx} has closed.`;const q=(nx-2027)*4+filQ(G.home,nx)-G.n.q,d=filTxt(G.home,nx);return q<=0?`Filing closes this quarter (${d}): to run, file before you advance.`:`Filing closes in ${q} quarter${q===1?"":"s"} (${d}).`}
// Where the share of people who know the player's name is measured: the voters of the race under way, else of the office held.
function nidWhere(){const C=G.camp,k=C&&!C.dead&&inRace(C)?(typeof contestOffice==="function"&&C.k!=="pres"?contestOffice(C):C.k):G.off===2?"pres":G.off===1?"gov":pch()==="USS"?"uss":"seat";return k==="pres"?"nationwide":k==="gov"||k==="uss"?"in "+sn(G.home):"in your district"}
function rkNext(){
 const nx=NEXTY(),when=rkWhen(nx),nr=G.me.nr&&G.me.nr.yr===nx,held=cpHeld(),own=G.off==1?"gov":G.off==2?"pres":"seat",urgent=filingOpen()&&(nx-2027)*4+filQ(G.home,nx)-G.n.q<=0;
 const say=k=>k==="gov"?"governor":k==="pres"?"president":k==="seat"?"the state legislature":klObj(k),raise=c=>`<button type="button" class="${c||""}" onclick="fund()" ${G.cap<1?'disabled title="No schedule slot is left this quarter."':""}>Raise money <small>(1 slot${typeof fundAmt==="function"?`, about ${mny(fundAmt(fundFor(),.5))}`:""})</small></button>`,look=k=>`<button type="button" class="s" onclick="cdSel('${k}')">Look at the race for ${esc(say(k))}</button>`,far=k=>{try{return viab(k).lbl==="Long shot"}catch(e){return false}};
 const card=(h,p,b,u)=>`<section class="rk-next${u?" urgent":""}" aria-label="Your next step"><span class="rk-next-pa" aria-hidden="true" style="${paVars(G.me&&G.me.p)}">${paArt("stump")}</span><div><small class="command-kicker">Your next step</small><h2>${esc(h)}</h2><p>${esc(p)}</p></div><div class="rk-next-go">${b}</div></section>`;
 if(epLast())return card("This is your last term.",epLastTxt(),G.off>=0?`<button type="button" onclick="tab='Office';render()">Go to your desk</button><button type="button" class="s" onclick="epOpen('back')">Change your mind</button>`:`<button type="button" onclick="tab='Office';render()">Go to your desk</button>`);
 if(nr)return card(`You are sitting out the ${nx} election.`,filingOpen()?`You can still change your mind. ${when}`:"That stands until the election is over.",raise());
 if(held){const y=calNext(held,null,nx),L=legal(own);
  if(y===nx&&L.ok&&filingOpen())return card(`Run again for ${say(held)}.`,when,`<button type="button" onclick="cdAsk('${own}')">File as a candidate</button>${raise("s")}`,urgent);
  const o=filingOpen()?["pres","gov","uss","ush","ss"].find(k=>k!==held&&avail(k,nx).ok&&legal(k).ok):null;
  if(o&&y&&y!==nx&&far(o))return card(`Build for ${y}, when your seat is next on the ballot.`,`Laws, allies and money made now decide that race. You could run for ${say(o)} in ${nx}, but today it would be a long shot. ${when}`,raise()+look(o));
  if(o&&y&&y!==nx)return card(`You could run for ${say(o)} in ${nx}.`,`Your term runs until the ${y} election, so you can also wait and build a war chest. ${when}`,look(o).replace(' class="s"','')+raise("s"));
  return card(y&&y!==nx?`Get ready for ${y}.`:L.ok?`Filing for ${nx} has closed.`:"The law does not let you run for this office again.",o?`You could run for ${say(o)} in ${nx} instead. ${when}`:y&&y!==nx?`Your ${G.off===1?"office":"seat"} is next on the ballot in November ${y}. The money you raise and the laws you pass before then are what you will run on.`:"Your record and your money still count for a later race.",raise()+(o?look(o):""))}
 const fix=k=>{const l=legal(k);return l.ok||!l.perm&&/^you need /.test(l.bar||"")},k=filingOpen()?["seat","ss","ush","uss","gov","pres"].find(k=>avail(k,nx).ok&&fix(k)):null;
 if(!k){const y=calNext("seat",null,filingOpen()?nx:nx+1);return card(filingOpen()?"No race is open to you right now.":`Filing for ${nx} has closed.`,`${y?`The next state legislative race is in ${y}. `:""}Until then, meet people, build your name and raise money.`,raise())}
 const b=legal(k).ok?null:balRoute(k);
 if(!b)return card(`You can run for ${say(k)}.`,`${when} You are ${aAn(viab(k).lbl)} ${viab(k).lbl.toLowerCase()} today.`,`<button type="button" onclick="cdAsk('${k}')">File as a candidate</button>${raise("s")}`,urgent);
 if(b.b.sig){const pet=k==="seat"?grPetitionH():"";if(pet)return`<div class="rk-next-pet">${pet}</div>`;return card(`Collect ${b.b.sig.toLocaleString("en-US")} signatures to run for ${say(k)}.`,`You have ${b.have}. ${when}`,`<button type="button" onclick="balDrive('${k}')" ${G.cap<1?"disabled":""}>Collect signatures <small>(1 slot)</small></button>${raise("s")}`,urgent)}
 return card(`Raise ${balMon(b.b.fee)} to run for ${say(k)}.`,`That is the filing fee. ${when}`,raise(),urgent)}
function rkNone(v){const side=ladderH()+recordH()+lastH(),first=G.off<0&&!!G.me.cit&&!G.me.held;/* reading, not the next step: it waits folded */
 return`<div class="rk-none"><div class="rk-none-cd">${officialH()}${rkCdView()}</div>${rkFoldH("rec0",first?"Your promises and the map":"Your record and the map",first?"what you say you stand for, and how each state leans":"what you have done in office, and how each state leans",0,`<div class="rk-pane rk-first">${side}</div>`)}</div>`}

// ---------- shared chrome ----------
// Campaign headquarters hero: the candidate, the race, and the two numbers a campaign lives on. Reads state only.
function rkHero(){try{
 const me=G.me,R=typeof pwRace==="function"?pwRace():null,nid=Math.round(pwNid());let poll="",race="No race declared yet. Name recognition decides how far a campaign can reach before it starts.";
 const out=G.off<0;if(out)race=noOfficeTxt();else if(!(G.run&&G.run!="none"))race="No campaign declared.";if(R&&G.run&&G.run!="none"){race=R.C?esc(rkRaceName(R.C)):"No campaign declared.";if(R.C&&R.C.ph!=="prim"&&me.p!=="I"&&nid<35)race=(G.camp&&!G.camp.dead&&inRace(G.camp)&&+ST.elx===1?"":race+". ")+"Few know your name yet; most vote by party.";const b=pwBallot(R),y=b&&b.cands?b.cands.find(c=>c.you):null;if(y){poll=`<div class="elh-fig"><b>${Math.round(y.sh)}%</b><small>${b.prim?"primary support":"ballot support"}</small></div>`}}
 const E=G.en,mineWon=E&&E.mine&&E.w===me.nm,after=E&&E.mine&&!E.sp&&E.w&&G.n.q-((E.yr-2027)*4+3)<=1&&G.n.q>=(E.yr-2027)*4+3?`<p class="elh-last"><b>${mineWon?`You won the ${E.yr} election`:E.myShare!=null?`You lost the ${E.yr} election to ${esc(E.w)}`:`${esc(E.w)} won the ${E.yr} election without you on the ballot`}</b>${E.myShare!=null?` with ${f1(E.myShare)}% of the vote`:""}. <button type="button" class="lnk" onclick="document.querySelector('.official-result')?.scrollIntoView({block:'start'})">See the full result</button></p>`:"";
 const m=slotMax(),live=G.camp&&!G.camp.dead&&inRace(G.camp)&&+ST.elx===1;
 return`<section class="el-hero${live&&!after?" el-hero-slim":""}" aria-label="Campaign headquarters"><button class="lnk elh-face" onclick="openPro(0)" aria-label="Open your own dossier">${portrait(me,150)}</button><div class="elh-t"><small class="elh-kick">Campaign headquarters · ${esc(qlab(G.n.q))}</small><h2>${esc(me.nm)}</h2><p>${esc(OFF())}${G.home&&G.off!==2?" · "+esc(sn(G.home)):""}. ${race}</p>${after}</div><div class="elh-figs">${poll}${out&&!live?"":live&&nid<25?`<p class="elh-few">Few voters know your name yet: ${nid}% ${esc(nidWhere())}, ${R&&R.ph==="prim"?"and primary voters rarely choose a name they do not know":"so most who back you are voting for your party"}.</p>`:`<div class="elh-fig"><b>${nid}%</b><small>name recognition ${esc(nidWhere())}</small></div>`}${live&&!(+ST.elx===1&&G.cap>0)/* the plans below carry both, with what each is worth */?`<div class="elh-go"><button type="button" onclick="fund()" ${G.cap<1?'disabled title="No schedule slot is left this quarter."':""}>Raise money <small>(1 slot)</small></button><button type="button" class="s" onclick="document.querySelector('.trail-map')?.scrollIntoView({block:'center'})">Meet voters</button></div>`:""}</div></section>`}catch(e){return""}}
function rkFrame(v,body){
 const look=CD.open&&G.camp&&!G.camp.dead&&inRace(G.camp)&&!CD.ask;/* looking at another office: the choice is the page, the race waits below it */
 return`<div class="rkv rkv-${"abc"[v-1]}${look?" rk-looking":""}" data-rk="${v}"><div class="rk-switch" role="group" aria-label="Elections layout (comparison build)">${[1,2,3].map(i=>`<button type="button" class="${i===v?"on":""}" aria-pressed="${i===v}" onclick="stSet('elx',${i})">${esc(RKN[i])}</button>`).join("")}<button type="button" aria-pressed="false" onclick="stSet('elx',0)" data-t="Return to the shipped Elections screen">Original</button></div>${CD.ask&&cdStepH()||rkHero()}${!G.camp&&!CD.ask?rkNext():""}${body}</div>`}
// The campaign file: everything the shipped Elections screen shows that a variant's own board does not.
// board: the race board above already holds the field, the primary result, the staff and the log, so the file does not print them again.
function rkFull(d,board){
 const {C,me}=d,ap=(G.apH||[]).slice(-24),mv=[],bits=[];
 if(d.inR&&!board){const b=campaignBriefH(C,d.pwhy,d.gp);if(b)bits.push(b)}
 if(d.primary&&!board)bits.push(primH(C,me,d.pst,d.pwhy));
 if(C.ind&&C.ind!==me)bits.push(`<div class="c"><h3>Third-party candidate</h3>${candH(C,C.ind)}<small class="m">An independent splits the vote${C.ind.ideo*(me.p=="D"?-1:1)>0?" against your party’s side":""}.</small></div>`);
 if(C.prim&&C.prim[me.p]&&!board)bits.push(`<div class="c"><h3>${PN(me.p)} primary result</h3>${C.prim[me.p].rounds.map(r=>`<div class="n"><small class="m">${esc(r.n)}</small> ${r.res.map(x=>`${esc((who(x.id)||{nm:"?"}).nm)} ${f1(x.sh)}%`).join(" · ")}${r.drop?` <small class="m">(${esc(dropTxt(r))})</small>`:""}</div>`).join("")}</div>`);
 if(!board)bits.push(`<div class="c"><h3>${ic("people",14)} ${d.primary?"Your rivals for the nomination":"Your opponents"}</h3>${d.riv.length?d.riv.map(c=>candH(C,c,{prim:d.pr&&Number.isFinite(d.pst[c.id])?f1(d.pst[c.id])+"%":""})).join(""):`<p class="m">${rkNoRival(d.primary)}</p>`}</div>`);
 if(d.inR&&!board)bits.push(`<div class="c">${hqStaffH(C)}</div>`);
 else if(!d.inR)bits.push(hqRetainedH(C));
 if(C.log.length&&!board)bits.push(`<div class="c"><h3>Campaign log</h3>${C.log.slice(0,8).map(l=>`<div class="n"><small class="m">${qlab(l.q)}</small> ${esc(l.t)}</div>`).join("")}</div>`);
 const rest=`${ladderH()}${recordH()}${ap.length>1&&!board?`<div class="c"><h3>${ic("chart",14)} Your approval ${hp("appr")}</h3>${lineChart([{n:"Approval",c:"var(--br)",d:ap}],{min:0,max:100,area:1,labels:ap.map((_,i)=>qlab(G.n.q-ap.length+1+i)),title:"Approval over time"})}</div>`:""}${lastH()}`;
 return`<section class="rk-file" aria-label="Campaign file">${rkFoldH("file","Campaign file","your standing, your record, past races and the map",0,`<div class="rk-file-g">${bits.length?`<div>${bits.join("")}</div>`:""}<div>${rest}</div></div>`)}</section>`}
function rkRoot(v){
 const d=rkData();if(!d)return rkFrame(v,rkNone(v));
 const body=[rkA,rkB,rkC][v-1](d);
 CD.top=CD.ask?1:0;/* the question stands at the top of this page, so the card below does not ask it again */let card;try{card=`<div class="rk-cd">${rkCdView()}</div>`}finally{CD.top=0}
 const filing=v===1&&d.inR&&d.C.fl?`<details class="pc-file" ${CD.open||CD.ask?"open":""}><summary>${d.primary?"Primary":"General election"} ballot · Review filing, switch office or withdraw</summary>${card}</details>`:card;
 const front=CD.open||CD.ask||!d.inR;/* while a race runs, the race comes first and the ways out of it last */
 return rkFrame(v,(G.en&&G.en.mine&&G.en.yr===d.C.yr?officialH():"")+(front?filing:"")+body+(front?"":filing)+rkFull(d,v===1&&d.inR))}

// The race's result when it is over for the player: the same wording as the shipped tab.
function rkOut(d){const C=d.C;return`<section class="rk-pane rk-out"><header><small>${esc(rkRaceName(C))}</small><h2>${C.out==="primary"?"You lost the primary.":"You are not on the November ballot."}</h2></header><p class="m">${C.nom[d.me.p]?esc(C.nom[d.me.p].nm)+" carries your party.":"The race goes on without you."}</p></section>`}
function rkTrend(d,h){const C=d.C;if(C.ind||!(C.hist&&C.hist.length>1))return"";
 // The line ends on the figure printed at the top of the page: the readings are taken as each quarter ends, so today's estimate is its own last point.
 const pub=d.pub&&d.pub.rows&&d.pub.rows.length>1,L=pub?d.pub.rows.map(x=>[x.q,x.two]):C.hist.map(x=>[x[0],d.me.p=="D"?x[1]:100-x[1]]);
 if(!pub&&!d.pres){if(L[L.length-1][0]===G.n.q)L.pop();L.push([G.n.q,d.sh])}
 const v=L.map(x=>x[1]);
 return lineChart([{n:pub?"Published polls, your share of the two-party vote":d.pres?"Polling for November in your home state, "+sn(G.home):d.pub?"Campaign estimate":"Polling estimate",c:"var(--br)",d:v}],{min:Math.min(30,...v),max:Math.max(70,...v),h:h||120,labels:L.map(x=>qlab(x[0])),title:"Polling trend"})}
function rkWhy(d){const C=d.C,M=C.mv||[],pt=x=>f1(Math.abs(x)),say=(L,w)=>L.length?`${w} ${L.map(m=>`${esc(m[0])} (${sg(m[1])})`).join(", ")}`:"",mv=[say(M.filter(m=>m[1]>0),"what helped you:"),say(M.filter(m=>m[1]<0),"what hurt you:")].filter(Boolean).join("; ");
 return`${!C.ind?(mv?`Since last quarter, ${mv}, in points of ${nomAsMe(C)?"your primary share":"the vote"}.`:rkStill(C)):""} ${C.ind?"See Poll Watch for all candidates and undecided voters.":nomAsMe(C)?"":esc(why((C.k=="pres"?shareOf(C,{st:G.home,dl:G.S[G.home].lean,poll:1}):d.p).P,d.me.p=="D"?1:-1))}`}
// What moves the race, one bar per measured term of the published poll, from the player's side. The names and points are the poll's own terms (termsOf with poll:1);
// the note says what the term reads and what can change it. The bars never print a total: a poll has a margin of error, and the difference would give away the exact count.
const RKFORCE={"Party loyalty and crossover":"Most voters stay with their party. Your record and campaign can persuade some to cross party lines.","Campaign reach":"Field teams and town halls build relationships. Ads reinforce those contacts. Repeat visits bring fewer new voters.","Statewide crossover":"In a Senate race, the party behind statewide can win over some voters through local visits, endorsements and a favorable reputation.","Partisan lean":"How the voters here usually vote. Campaigning does not change it.","Time for a change":"One party has held the White House for two terms or more. Voters lean toward the other one.","Economic mood":"How the economy feels to voters. The party in power gets the credit or the blame.","Ideology fit":"How close your politics are to these voters, against your opponent’s.","Incumbency":"What holding the seat is worth.","Personal following":"Voters who back the sitting member, not the party. It goes when that member leaves.","Name recognition":"Local press raises it.","Favorability":"What voters who know you think. Town halls and record ads move it.","Advertising":"Ads on both sides so far. They fade each quarter.","Ground game":"Volunteers and field organization, yours against theirs.","Local presence":"Days spent with city, suburban and rural voters.","Endorsements":"Officials and groups on each side.","Local issues":"Records and positions on what voters here care about.","National tide":"The country’s mood toward the president’s party.","Incumbent’s record":"How the sitting member’s record looks to voters.","Job approval":"Yours in office. Laws that work and kept deals lift it.","Debate":"How the debate went.","Public record":"The votes and laws voters connect with you.","Interest groups":"How organized groups feel about you.","Experience":"Your years in office. It grows with time.","Money still to spend":"Cash each side can still put into election-week ads.","Age and stamina":"Voters’ doubts about an older candidate.","Recent defeat":"A loss voters still remember. It fades."};
function rkForces(d){const C=d.C;if(C.ind||nomAsMe(C))return null;
 const s=d.me.p=="D"?1:-1,P=(C.k=="pres"?shareOf(C,{st:G.home,dl:G.S[G.home].lean,poll:1}):d.p).P.map(x=>[x[0],x[1]*s]).filter(x=>Math.abs(x[1])>=.05).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
 return P.length?P:null}
function rkForcesH(d){const P=rkForces(d);if(!P)return"";
 const top=P.slice(0,5),rest=P.slice(5),mx=Math.max(...top.map(x=>Math.abs(x[1]))),mv=d.C.mv||[],up=P.filter(x=>x[1]>0).length;
 const row=x=>{const t=mv.find(m=>m[0]===x[0]);return`<li class="${x[1]>0?"rf-up":"rf-dn"}"><b>${esc(x[0])}${t&&Math.abs(t[1])>=.05?` <em>${esc(sg(t[1]))} since last quarter</em>`:""}</b><span class="rf-bar" aria-hidden="true"><i style="--w:${(Math.abs(x[1])/mx*50).toFixed(1)}%"></i></span><strong>${esc(sg(x[1]))}</strong><small>${esc(RKFORCE[x[0]]||"")}</small></li>`};
 return`<div class="rk-forces"><p class="rf-h"><span>◀ Hurting you</span><b>Points of the vote${d.C.k=="pres"?" in "+esc(sn(G.home)):""}</b><span>Helping you ▶</span></p><ul>${top.map(row).join("")}</ul>${rest.length?`<details><summary>${rest.length} smaller ${rest.length===1?"factor":"factors"}</summary><ul>${rest.map(row).join("")}</ul></details>`:""}<p class="m rk-fine">${up} of ${P.length} measures help you. A poll has a margin of error, so the bars do not add up to it exactly.</p></div>`}
const rkTrack=d=>{const ph=d.ph,/* a step whose quarter is over is done: the next one is where the race stands */at=ph.cur>0&&ph.cur<ph.steps.length-1&&(ph.steps[ph.cur][1]<G.n.q||ph.steps[ph.cur][0]==="Primary"&&d.C.ph!=="prim"||ph.steps[ph.cur][0]==="Debate"&&d.C.debated)?ph.cur+1:ph.cur;return`<ol class="rk-track" aria-label="Race calendar">${ph.steps.map((s,i)=>`<li class="${i<at?"dn":i===at?"on":""}" ${i===at?'aria-current="step"':""}><span class="rk-dot"></span><b>${s[0]==="Primary"&&d.pres?"Last primaries":s[0]}</b><small>${i===0?(ph.cur>0?"under way":"now"):(i===at&&s[1]>G.n.q?"next, ":"")+qlab(s[1])}</small></li>`).join("")}</ol>`};
const rkSlots=()=>{const m=slotMax();return`<span class="rk-pips" role="img" aria-label="${G.cap} of ${m} schedule slots left">${Array.from({length:m},(_,i)=>`<i class="${i<G.cap?"on":""}"></i>`).join("")}</span>`};
const rkWallet=()=>`<div class="rk-wallet"><span><small>Campaign funds</small><b>${esc(hqMoney(G.cash))}</b></span><span><small>Schedule</small>${rkSlots()}</span></div>`;
const rkGaps=(d,n)=>d.pwhy&&d.pwhy.rows.length?`<h3 class="rk-h">Where the primary is decided</h3><p class="m rk-fine">Points you would gain by matching ${esc(d.pwhy.lead.nm)}:</p>${d.pwhy.rows.slice(0,n||9).map(r=>`<div class="rk-gap"><span><b>${esc(r.label)}</b><small>${esc(r.help)}</small></span><b class="up">+${f1(r.gain)}</b></div>`).join("")}`:"";

// ================= A · Race board =================
const rkStyle=(d,c)=>{const s=cs(d.C,c);return s&&STRAT[s.st]?"Style: "+STRAT[s.st]:""};
// The head-to-head card at the top of the page already gives both shares, the lead and the margin of error; the board then starts at what is new.
const rkVsShown=()=>typeof cpVersusTop==="function"&&!!cpVersusTop();
function rkField(d){
 const rows=(d.primary?[d.me,...d.riv]:d.riv).slice().sort((a,b)=>(d.pst[b.id]||0)-(d.pst[a.id]||0));
 const head=d.pr?"Standing in the party":"Candidate";
 return`<table class="rk-tbl"><caption class="sr">${d.pr?"Primary field":"Candidates"}</caption><thead><tr><th scope="col">${esc(head)}</th>${d.primary?"":`<th scope="col">Party</th>`}<th scope="col" class="r">${d.pr?"Primary":"Role"}</th></tr></thead><tbody>${rows.map(c=>{const you=c===d.me,i=rkCandInfo(d,c);
  return`<tr class="${you?"you":""}"><td><span class="rk-who">${rkFace(c,46)}<span><button class="lnk" onclick="openPro(${c.id})"><b>${esc(c.nm)}${you?" (you)":""}</b></button>${you?"":d.C.seat===c?" <small>incumbent</small>":""}<small>${esc(rkJob(c))}</small>${you?"":`${rkStyle(d,c)?`<small class="rk-fine">${esc(rkStyle(d,c))}</small>`:""}<small class="rk-fine">${esc((i.st?i.st+". ":"")+(/^Weak point unknown/.test(i.wk)&&d.riv.length>1?"":i.wk+"."))}</small>`}</span></span></td>${d.primary?"":`<td>${pb2(c.p)}</td>`}<td class="r">${d.pr&&Number.isFinite(d.pst[c.id])?`<b>${rkPct(d.pst[c.id])}</b><span class="rk-bar"><i style="width:${cl(d.pst[c.id],0,100)}%"></i></span>`:`<small>${you?"you":d.C.seat===c?"incumbent":"challenger"}</small>`}</td></tr>`}).join("")}</tbody></table>${d.riv.length>1&&d.riv.some(c=>/^Weak point unknown/.test(rkCandInfo(d,c).wk))?`<p class="m rk-fine">A town hall or a pollster can show you a rival’s weak point.</p>`:""}`}
// ---------- the moves as cards (same look as the campaign plans in the file below) ----------
// Every figure is the move tried on a copy of the race (campaignOutlook), so it is what the button does. Nothing here changes G, creates people or draws rnd().
const RKART={fund:"coin",vol:"home",press:"news",town:"people",debate:"mic",rec:"star",att:"target",fld:"pin"};
const RKDO={vol:id=>X=>driveOn(X,X.cs[id]),press:id=>X=>{const s=X.cs[id],g=pressGain(s);s.nid=cl(s.nid+g.dn,0,100);s.fav=cl(s.fav+g.df,-60,60)}};
function rkTry(d,k){return RKDO[k]?campaignOutlook(d.C,RKDO[k](d.me.id)):null}
// One quarter of a move is small in most districts. What it adds up to when it is kept up until the vote is what a player is really choosing.
function rkKeep(d,k){if(!RKDO[k]||d.ph.left<1)return null;const t=campKeep(d.C,RKDO[k](d.me.id));return t==null||t<.05?null:t}
// Ads and organizers fade, so the same money is worth more in the last quarter. The card says how much, because holding the money is a choice too.
function rkLate(d,m){const C=d.C;if(d.ph.left<2||(m.k==="att"&&!d.opp))return"";const o=m.k==="fld"?fieldOutlook(C,2,1):adOutlook(C,m.k,2,"nat",d.opp,1),now=m.see&&m.see[2];return o&&now&&o.fin>=now.fin+.1?`. In the last quarter, ${esc(m.tiers[2].cost)} would add ${rkPts(o.fin)}`:""}
const rkPts=v=>Math.abs(v)>=.05?sg(v):v>0?"&lt;0.1":"0";
function rkCard(d,m,top){
 const C=d.C,by=contestedPrimary(C)?"by the primary":"by election day",o=rkTry(d,m.k);let line=m.d,gain="",also="";
 const fig=(l,v,u,c,cls,bar)=>`<dl class="${cls}"><dt>${l}</dt><dd>${v}${u?` <i>${u}</i>`:""}</dd>${c?`<dd class="cp-l">${c}</dd>`:""}${bar!=null?`<dd class="cp-bar" aria-hidden="true"><span style="width:${cl(bar,0,100).toFixed(0)}%"></span></dd>`:""}</dl>`;
 const keep=o?rkKeep(d,m.k):null;
 if(o)gain=keep!=null?fig("If you keep it up",rkPts(keep),"points",`every quarter ${by.replace("by ","until ")}; this quarter alone ${rkPts(o.fin)}`,"cp-up",keep/top*100):fig("Your share",rkPts(o.fin),"points",`${by}${Math.abs(o.now-o.fin)>=.05?`; ${rkPts(o.now)} today`:""}`,o.fin<-.05?"cp-dn":"cp-up",o.fin>0?o.fin/top*100:0);
 if(m.k==="fund"){const k=contestOffice(C),lo=fundAmt(k,0),hi=fundAmt(k,1);line="Calls and dinners with donors. "+rushHint();gain=fig("You raise",mny(lo)+(mny(lo)===mny(hi)?"":" to "+mny(hi)),"","depends on who picks up","cp-up");also=fig("In hand",esc(hqMoney(G.cash)),"","","cp-na")}
 else if(m.k==="vol"){line=doorRace(C)?`You and your volunteers meet about ${Math.round(Math.min(DOORN,doorVoters(C)*DOORMAX))} voters. No money needed.`:"Volunteers knock on doors. No money needed.";also=fig("Organization","+"+f1(Math.min(driveGain(),100-d.s.gnd)),"",`now ${f1(d.s.gnd)} of 100`,"cp-na")}
 else if(m.k==="press"){line="Pitch local papers, radio and stations. No money needed.";also=pressGain(d.s).dn<.05?fig("Know your name",Math.round(d.s.nid)+"%","of voters","as high as it goes","cp-na"):fig("Know your name","+"+f1(pressGain(d.s).dn),"points",`now ${Math.round(d.s.nid)}% of voters`,"cp-na")}
 else if(m.k==="town"){const t=townPlan(C),nm=esc(CATS[t.k]);line=`They will ask about ${nm}.`;/* an evening also moves what voters care about, so the card gives the part that is certain */gain=fig("Favorability",sg(t.f),"points",t.f<0?"voters expected an answer":t.laws?"you can point to a result":t.filed?"credit for trying":"for showing up",t.f<0?"cp-dn":"cp-up");also=fig("Your answer",t.laws?"A law":t.filed?"A bill":t.pledged?"A promise":"Nothing yet","",t.laws?`${t.laws} you got passed`:t.filed?"nothing enacted yet":t.pledged?"with no bill behind it":"you can only listen","cp-na")}
 else if(m.k==="rec")line="Tell voters about your record. Half of an ad fades each quarter.";
 else if(m.k==="debate"){const shut=debateClosed(C);line=shut||"Practice against a stand-in. What you practice counts on the night.";const p=[0,1].map(i=>`<i class="${i<d.s.prep?"on":""}"></i>`).join("");gain=`<dl class="cp-na"><dt>Sessions done</dt><dd>${d.s.prep} <i>of 2</i></dd><dd class="rk-ses" aria-hidden="true">${p}</dd></dl>`;also=shut?"":fig("Debate",d.ph.steps.some(s=>s[0]==="Debate")?esc(qlab(d.ph.b+2)):"—","",C.ph==="prim"?"counts in the primary too":"","cp-na")}
 const doIt=rkDoW(d.C,m.k);
 const btn=m.tiers?`<div class="rk-tier">${m.tiers.map((x,i)=>{const T=m.see[i],off=x.off;return`<button class="s" onclick="${x.act}" ${off?`disabled title="${esc(x.why)}"`:x.tip?`title="${esc(x.tip)}"`:""}><b>${esc(x.cost)}</b><span>${T?`${rkPts(T.fin)} points`:"no target yet"}</span><i class="cp-bar" aria-hidden="true"><span style="width:${T?cl(T.fin/top*100,0,100).toFixed(0):0}%"></span></i></button>`}).join("")}</div>`
  :`<button class="s" onclick="${m.act}" ${m.off?`disabled title="${esc(m.why)}"`:""}>${m.off&&m.why&&!/slot is left/.test(m.why)?esc(m.why.replace(/\.$/,"")):m.off?"No slot left":doIt+" · 1 slot"}</button>`;
 return`<article class="rk-op camp-plan" data-move="${m.k}"><header><span class="rk-op-i" aria-hidden="true">${ic(RKART[m.k],20)}</span><b>${esc(m.t)}</b></header><small>${line}</small>${gain||also?`<div class="cp-fig">${gain}${also}</div>`:""}${m.tiers?`<small class="rk-tier-h">What it adds to your share ${by}${rkLate(d,m)}</small>`:""}${btn}</article>`}
function rkOps(d){
 const L=rkMoves(d),C=d.C;
 for(const m of L)if(m.tiers)m.see=m.tiers.map(x=>x.see);
 // one scale for every bar on the page
 const all=L.flatMap(m=>m.tiers?m.see:[rkTry(d,m.k),{fin:rkKeep(d,m.k)||0}]).filter(Boolean).map(o=>o.fin),top=Math.max(.5,...all);
 const time=L.filter(m=>!m.tiers),cash=L.filter(m=>m.tiers);
 return`<section class="rk-ops" id="campaign" aria-label="This quarter’s moves"><header class="rk-ops-h"><h3 class="rk-h">This quarter’s moves</h3><p>${d.ph.left===0?"The last quarter before "+esc(d.ph.target):nn(d.ph.left,"quarter")+" to go until "+esc(d.ph.target)}. Your message is <b>${esc(d.tr.t)}</b> (${d.tr.kind=="delivered"?"you delivered it":d.tr.kind=="tried"?"you only tried":"nothing behind it"}).</p>${rkWallet()}</header>
 <h4 class="rk-ops-g">Spend your time</h4><div class="rk-ops-r rk-ops-time">${time.map(m=>rkCard(d,m,top)).join("")}</div>
 <h4 class="rk-ops-g">Spend your money <small>${esc(hqMoney(G.cash))} in hand. What you keep buys ads in election week.</small></h4><div class="rk-ops-r rk-ops-cash">${cash.map(m=>rkCard(d,m,top)).join("")}</div></section>`}
// The same news twice is one line: the latest quarter, and how often it has happened.
function rkLog(L){const o=[];for(const l of L){const t=String(l.t).replace(" (Senior colleague)",""),x=o.find(y=>y.t===t);if(x){x.n++;x.q0=l.q}else o.push({t,q:l.q,q0:l.q,n:1})}return o.slice(0,8)}
function rkBattle(d){if(!d.pres)return"";const L=d.gp.close,sh=x=>d.C.ind?x[1]:d.me.p=="D"?x[1]:100-x[1],evs=x=>G.S[x[0]]?ev(G.S[x[0]]):3,head=`<h3 class="rk-h">Battleground states <small>${d.C.ind?"your share of decided voters":"your party’s share, and the electoral votes each state gives"}</small></h3>`;
 // With no money there is nothing to press: the states stand as a compact board, and one line says what an ad would cost.
 if(G.cash<=0){const P=L.map(x=>[campaignAdQuote(d.C,"rec",1,x[0],d.opp).cost,x[0]]).sort((a,b)=>a[0]-b[0]),lo=P[0],hi=P[P.length-1];return`${head}<ul class="rk-bg">${L.map(x=>`<li><b>${esc(sn(x[0]))}</b><span>${f1(sh(x))}%</span><small>${evs(x)} electoral votes</small></li>`).join("")}</ul>${lo?`<p class="m">You have no campaign money yet. Once you do, you can advertise here: ${P.length>1?`from ${mny(lo[0])} in ${esc(sn(lo[1]))} to ${mny(hi[0])} in ${esc(sn(hi[1]))}`:mny(lo[0])}.</p>`:""}`}
 return head+L.map(x=>`<div class="rk-mv"><span><b>${esc(sn(x[0]))}</b><small>${f1(sh(x))}% · ${evs(x)} electoral votes</small></span><span class="rk-mv-b">${campaignAdButton(d.C,"rec",1,d.opp,x[0],"Ads ")} ${campaignAdButton(d.C,"att",0,d.opp,x[0],"Attack ")}</span></div>`).join("")}
// A 100-mark share gauge. Each mark is one percentage point, not a seat.
function precinctGauge(share,other){
 let dots="";
 for(let i=0;i<100;i++){
  const col=Math.floor(i/4),row=i%4,r=88+row*10,a=Math.PI*(1-(col+.5)/25);
  const x=136+Math.cos(a)*r,y=128-Math.sin(a)*r;
  dots+=`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="3.75" fill="${i<Math.round(share)?"#80c9eb":i>=100-Math.round(other)?"#ef9975":"#586675"}"/>`
 }
 return `<svg viewBox="0 0 272 136" aria-hidden="true">${dots}</svg>`
}
function precinctMatch(d){
 const candidate=(c,side,label,value)=>`<div class="pc-person ${side}">${c?rkFace(c,82):""}<div><small>${label}</small>${c?`<button class="lnk" onclick="openPro(${c.id})">${esc(c.nm)}</button>`:""}<strong>${value}</strong></div></div>`;
 const electoral=d.pres&&!d.primary;
 const mine=d.primary?d.pst[d.me.id]:electoral?100*d.gp.ev/d.gp.total:d.pub?d.pub.you:d.sh;
 let rival=null,other=0,rivalEV=0;
 if(d.primary){
  rival=d.riv.slice().sort((a,b)=>d.pst[b.id]-d.pst[a.id])[0];
  if(rival)other=d.pst[rival.id]
 }else if(d.pres){
  const count=c=>d.gp.evByParty[c===d.C.ind?"I":c.p];
  rival=[d.C.nom.D,d.C.nom.R,d.C.ind].filter(c=>c&&c!==d.me).sort((a,b)=>count(b)-count(a))[0]||mainOpp(d.C)||null;
  if(rival){rivalEV=count(rival);other=100*rivalEV/d.gp.total}
 }else if(!d.pr){
  const value=c=>d.pub?rkPub(d,c):d.C.ind?100*(d.p.V[c===d.C.ind?"I":c.p]||0):100-mine;
  rival=d.riv.slice().sort((a,b)=>value(b)-value(a))[0];
  if(rival)other=value(rival)
 }
 const label=d.primary?"Primary standing":d.pres?`${d.gp.majority} needed to win${d.gp.ev<d.gp.majority?`; you are ${d.gp.majority-d.gp.ev} short`:""}`:d.pub?"Last published poll":d.C.ind?"Three-way estimate":"Polling estimate";
 const gap=mine-other,evd=electoral?d.gp.ev-rivalEV:0,verdict=electoral?evd===0?"A tie today":`You ${evd>0?"lead":"trail"} by ${Math.abs(evd)} electoral vote${Math.abs(evd)===1?"":"s"}`:!rival?d.primary?"Unopposed":"Projected share":Math.abs(gap)<.05?"Level":f1(Math.abs(gap))+" points "+(gap>0?"ahead":"behind");
 const fallback=d.primary?"No challenger":d.pres?"Winning threshold":"Other candidates";
 return `<section class="pc-match${electoral?" pc-ev":""}" aria-label="Race standings">
 ${candidate(d.me,"pc-home",electoral?"You, projected":"Your campaign",electoral?d.gp.ev:rkPct(mine))}
 <div class="pc-arc">${precinctGauge(mine,other)}<div><small>${label}</small><strong>${verdict}</strong></div></div>
 ${candidate(rival,"pc-away",rival?(d.riv.length>1?"Top rival":"Opponent"):fallback,rival?electoral?rivalEV:rkPct(other):d.primary?"—":d.pres?d.gp.majority+" EV":rkPct(100-mine))}
 </section>`
}
// Plans first, because a plan spends half a quarter; the single moves sit below, closed until the player asks for them, starts spending the quarter move by move, or has no plan left to choose.
// Once opened or closed by hand the fold stays that way for the quarter, because every move redraws the page. A view state only: never saved.
let RKF={q:-1,o:0};
function rkFold(e){RKF={q:G.n.q,o:e.parentNode.open?0:1}}
// The rest of the headquarters folds under one line each, so the page is the race and the plans; what was opened stays open while the game is on screen. Never saved.
const RKO={};
const rkFoldH=(k,t,sub,open,body)=>`<details class="rk-fold rk-sec" data-fold="${k}" ${(RKO[k]==null?open:RKO[k])?"open":""}><summary onclick="RKO['${k}']=!this.parentNode.open"><b>${t}</b> <small>${sub}</small></summary>${body}</details>`;
const rkAsk=n=>n?`${n} ${n===1?"person":"people"} you could ask`:"nobody left to ask now";
function rkPlansFirst(d){const b=campaignBriefH(d.C,d.pwhy,d.gp,1),ops=rkOps(d);if(!b)return ops;
 const plan=/onclick="campPlan\([^"]*"\s*>/.test(b),open=RKF.q===G.n.q?RKF.o:!plan||G.cap<slotMax();
 return`<div class="rk-plans">${b}</div><details class="rk-fold" ${open?"open":""}><summary onclick="rkFold(this)"><b>Or choose each move yourself</b> <small>${G.cap} of ${slotMax()} schedule slots · ${esc(hqMoney(G.cash))} left</small></summary>${ops}</details>`}
function rkA(d){
 const {C}=d;if(!d.inR)return rkOut(d);
 const ph=d.ph,F=rkForcesH(d);
 return`<div class="rk-phase"><header class="rk-bar-head"><div><small>${esc(rkRaceName(C))}${d.pr&&!nomSure(C)/* the headline says so then */?" · "+PN(d.me.p)+" nomination":""}</small><h2>${d.primary&&nomSure(C)?"Nobody is running against you for the nomination":d.primary?"Win the nomination":"Win the general election"}</h2></div><div class="rk-bar-left"><b>${ph.left}</b><small>quarter${ph.left===1?"":"s"} to ${ph.target}</small></div></header>
 ${rkTrack(d)}</div>
 ${rkVsShown()?"":precinctMatch(d)}
 ${rkPlansFirst(d)}
 ${typeof studioView==="function"?studioView(d):""}
 ${typeof debateDesk==="function"?debateDesk(d):""}
 ${rkTerrain(d)}
 <div class="rk-board${d.primary?" rk-early":""}">
  ${rkFoldH("poll","The polls and what moves them",d.primary?"your standing over time, and what a rival could use":"the trend, the reasons and the campaign log",d.pres&&d.primary?0:1,`<div class="rk-half"><section class="rk-pane rk-stand${F?" rk-wide":""}"><h3 class="rk-h">${rkVsShown()&&!d.pres?"What is moving the race":rkVsShown()?d.primary?"If you are nominated":"How November looks today":"Where you stand"}</h3>${rkVsShown()?d.pres?rkStandH(d,0,1):"":rkStandH(d)}${F?`<div class="rk-two rf-two"><div class="rf-poll">${rkTrend(d,215)}</div>${F}</div>`:`${d.pres&&rkTrend(d,110)?`<details class="rk-home"><summary>November polling in ${esc(sn(G.home))}, your home state</summary><div>${rkTrend(d,110)}</div></details>`:rkTrend(d,110)}<p class="m rk-why">${rkWhy(d)}</p>`}${rkGaps(d)}</section>
  <section class="rk-pane rk-moves">${typeof elWatchH=="function"?elWatchH(d.C):""}${C.log.length?`<h3 class="rk-h">Campaign log</h3>${rkLog(C.log).map(l=>`<div class="rk-log"><small>${qlab(l.q)}</small> ${esc(l.t)}${l.n>1?` <small>(${l.n} times since ${qlab(l.q0)})</small>`:""}</div>`).join("")}`:""}</section></div>`)}
  ${rkFoldH("ends",d.primary&&!d.riv.length?"Endorsements":d.riv.length>1?"Rivals and endorsements":"Opponent and endorsements",rkAsk(rkEnds(d).length),d.riv.length>1,`<section class="rk-pane rk-fieldp"><h3 class="rk-h">${d.primary?"Your rivals for the nomination":"Your opponents"}</h3>${d.riv.length?rkField(d):`<p class="m">${rkNoRival(d.primary)}</p>`}${d.primary?`<p class="m rk-fine">${C.k=="pres"?"Delegates are decided round by round. ":"The nomination is decided in one round. "}Your standing in the party, not the general-election poll, is what you have to move.</p>`:""}${C.prim&&C.prim[d.me.p]?`<h3 class="rk-h">${PN(d.me.p)} primary result</h3>${C.prim[d.me.p].rounds.map(r=>`<div class="rk-fine">${esc(r.n)}: ${r.res.map(x=>`${esc((who(x.id)||{nm:"?"}).nm)} ${f1(x.sh)}%`).join(" · ")}${r.drop?` (${esc(dropTxt(r))})`:""}</div>`).join("")}`:""}<h3 class="rk-h">Endorsements <small>worth ${f1(d.s?d.s.end:0)} points in November</small></h3>${rkEndBlock(d)}${rkBattle(d)}</section>`)}
  ${rkFoldH("crew","Your campaign team",(n=>n?`${n} of ${Object.keys(HQN).length} hired`:"nobody hired yet")(Object.keys(HQN).filter(k=>HQ()[k]).length),0,`<section class="rk-pane rk-crew"><div class="rk-staff">${hqStaffH(C)}</div></section>`)}
 </div>`}

// ================= B · Standings sheet (muted ballot-style paper) =================
function rkB(d){
 const {C}=d;if(!d.inR)return rkOut(d);
 const field=d.pr?(d.pe?d.riv:C.hop[d.me.p].slice()):[C.nom.D,C.nom.R,C.ind].filter(Boolean);
 const share=c=>d.pr?d.pst[c.id]:(()=>{if(d.pres||!d.p)return NaN;if(d.pub)return rkPub(d,c);if(!C.ind)return c.p===d.me.p?d.sh:100-d.sh;const V=d.p.V;return 100*(V[c===C.ind?"I":c.p]||0)})();
 const sorted=field.slice().sort((a,b)=>(share(b)||0)-(share(a)||0));
 const mx=Math.max(1,...sorted.map(c=>share(c)||0));
 const ballot=sorted.map((c,ix)=>{const you=c===d.me,v=share(c),i=rkCandInfo(d,c);
  return`<li class="rk-cand${you?" you":""}"><span class="rk-pos" aria-hidden="true">${ix+1}</span>${rkFace(c,44)}<span class="rk-cand-t"><button class="lnk" onclick="openPro(${c.id})"><b>${esc(c.nm)}</b></button><small>${c.aff==="I"||C.ind===c?"Independent":PN(c.p)}${you?" · you":d.C.seat===c?" · incumbent":""}</small><small>${esc(rkJob(c))}</small>${you?"":`<small class="rk-fine">${esc(i.st?i.st+". ":"")}${esc(i.wk)}.</small>`}</span><span class="rk-cand-n">${Number.isFinite(v)?`<b>${rkPct(v)}</b><span class="rk-bar"><i style="width:${cl(v/mx*100,0,100)}%"></i></span>`:`<small>—</small>`}</span></li>`}).join("");
 const S=rkStand(d);
 return`${rkTerrain(d)}<div class="rk-ballot-wrap">
  <article class="rk-ballot" aria-label="Polling standings, drawn as a ballot-style sheet">
   <header><small>Polling standings · ${esc(rkRaceName(C))}${d.pr?" · "+PN(d.me.p)+" primary":""}</small><h2>${esc(KN[contestOffice(C)]||"Race")}</h2><p>${d.pr?"This is the party-primary standing, not a vote. The nomination is settled before the autumn, so this standing, not the general-election poll, is the one to move.":"These are polling standings, not a vote. Polls carry a margin of error and cannot see turnout or late deciders."}</p></header>
   <ol class="rk-cands">${ballot||`<li class="rk-cand"><span class="rk-cand-t"><small>${rkNoRival(d.primary)}</small></span></li>`}</ol>
   ${d.pres?`<div class="rk-ev"><b>${d.gp.ev} EV</b> · your party’s projected electoral votes in the general election (a party projection, not your own chances${d.primary?" of winning the nomination":""}) · ${d.gp.tossups} EV in toss-up states · ${d.gp.majority} to win</div>`:""}
   <footer>${rkStandH(d)}${rkTrend(d,96)}<p class="m">${rkWhy(d)}</p></footer>
  </article>
  <aside class="rk-office" aria-label="Campaign office" id="campaign"><header><small>Campaign office · ${esc(qlab(G.n.q))}</small><h3>${d.ph.left} quarter${d.ph.left===1?"":"s"} to ${d.ph.target}</h3>${rkTrack(d)}${rkWallet()}</header>
   <div class="rk-todo">${rkMoves(d).map(m=>`<div class="rk-item"><span class="rk-box" aria-hidden="true"></span><div><b>${esc(m.t)}</b> <small class="rk-price">${esc(m.price)}</small><p>${m.d}</p><div class="rk-mv-b">${m.tiers?m.tiers.map(x=>rkBtn(x)).join(""):rkBtn({lab:rkDoW(d.C,m.k),act:m.act,off:m.off,why:m.why})}</div></div></div>`).join("")}</div>
   ${rkGaps(d)}
   <h3 class="rk-h">Endorsements</h3>${rkEndBlock(d)}${rkBattle(d)}</aside></div>`}

// ================= C · Terrain desk =================
const RKT=[["u","City precincts"],["s","Suburbs"],["r","Rural areas"]];
// Render the same one-pass projection for both the tiles and selected state.
function rkStates(d){return d.gp.states}
const rkMix=(h,a,bg)=>{const c=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),f=c(h),b=c(bg);return"#"+f.map((v,i)=>Math.round(v*a+b[i]*(1-a)).toString(16).padStart(2,"0")).join("")};
const rkLum=h=>{const L=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*L[0]+.7152*L[1]+.0722*L[2]};
const rkBest=h=>{const l=rkLum(h);return Math.max(1.05/(l+.05),(l+.05)/(rkLum("#10151c")+.05))};
const rkInk=h=>{const l=rkLum(h),w=1.05/(l+.05),k=(l+.05)/(rkLum("#10151c")+.05);return k>=w?"#10151c":"#ffffff"};
const rkSelId=(d,R)=>RKS&&R[RKS]?RKS:(d.gp.close[0]?d.gp.close[0][0]:Object.keys(R)[0]);
function rkTiles(d){
 const rows=typeof NVT_ROWS!=="undefined"?NVT_ROWS:null;if(!rows)return"";
 const R=rkStates(d),close=new Set(d.gp.close.map(x=>x[0])),sel=rkSelId(d,R);
 const cell=id=>{const r=R[id];if(!r)return"";let a=Math.min(1,Math.abs(r.mg)/12)*.7+.25,bg=rkMix(r.win?"#5d8fd4":"#d0605a",a,"#151d28");
  while(a>.2&&rkBest(bg)<4.7){a-=.04;bg=rkMix(r.win?"#5d8fd4":"#d0605a",a,"#151d28")}
  const ink=rkInk(bg),on=sel===id;
  return`<button class="rk-tile${close.has(id)?" bg":""}${on?" on":""}" style="background:${bg};color:${ink}" onclick="rkSel('${id}')" aria-pressed="${on}" data-t="${esc(sn(id))}: ${f1(r.sh)}% · ${nn(r.ev,"electoral vote")}. Select to see its polling and ad options.">${id}<small>${r.ev}</small><span class="sr"> ${esc(sn(id))}, ${f1(r.sh)} percent for your side, ${r.win?"ahead":"behind"} by ${f1(Math.abs(r.mg))} points, ${r.ev} electoral votes. Select to see its polling and ad options.</span></button>`};
 return`<div class="rk-tiles" role="group" aria-label="State polling map, select a state">${rows.map((r,y)=>Object.entries(r).map(([id,x])=>`<span style="grid-row:${y+1};grid-column:${x+1}">${cell(id)}</span>`).join("")).join("")}</div><p class="rk-fine rk-key"><i class="w"></i> your side ahead <i class="l"></i> behind <i class="bg"></i> within five points. Depth is the size of the lead. Selecting a state costs nothing.</p>`}
function rkStatePanel(d){
 const R=rkStates(d),K=rkSelId(d,R);
 const r=R[K],near=Math.abs(r.mg)<5;
 return`<div class="rk-sp" aria-live="polite"><div><small>Selected state</small><h4>${esc(sn(K))}</h4><p class="rk-fine">${r.ev} electoral votes</p></div><div><b class="rk-num sm">${f1(r.sh)}%</b><small class="rk-fine">${d.C.ind?"your decided-voter share":"your party’s two-party polling"}</small><small class="rk-fine">${r.win?"Ahead":"Behind"} by ${f1(Math.abs(r.mg))} points${near?" · within five points":""}</small></div><div class="rk-mv-b">${campaignAdButton(d.C,"rec",1,d.opp,K,"Record ads · ")} ${campaignAdButton(d.C,"att",0,d.opp,K,"Contrast ads · ")}</div></div>`}
// Where the campaign goes, in the poster style of character creation (printart.js): the same four tones, in the player's party color. Generic places; no randomness.
const PC_ART={
 u:()=>PA_C(304,46,30,3)+PA_N(17,i=>{const y=30+i*19%34;return PA_R(i*24-4,y,22,108-y,2)})+PA_N(12,i=>{const x=i*35-6,y=18+(i*31)%46,w=26+i%3*3;return PA_R(x,y,w,108-y,i%3?1:0)+(i%4===1?PA_R(x+w/2-1,y-14,2,14,0)+PA_R(x+5,y-4,w-10,4,0):PA_R(x-2,y-3,w+4,4,0))+PA_N(Math.floor((84-y)/11)+1,r=>PA_N(3,c=>PA_R(x+4+c*(w-6)/3,y+7+r*11,4.6,6,(i+r*2+c)%4===1?3:(i%3?0:1))))})
  +PA_R(0,94,400,14,0)+PA_N(10,i=>PA_R(8+i*42,100,22,2.4,2))+PA_R(170,74,60,20,3)+PA_R(170,74,60,5,1)+PA_N(4,i=>PA_R(175+i*13.5,81,10,7,0))+PA_C(182,95,5,1)+PA_C(218,95,5,1),
 s:()=>PA_C(92,40,28,3)+PA_P("M0 74q60-26 130-10t130-8 140 6v46H0z",2)+PA_N(4,i=>{const x=22+i*98,w=62,a=i%2;return PA_C(x+80,58,15,1)+PA_C(x+72,66,11,1)+PA_R(x+77,66,5,30,0)+PA_R(x+44,28,8,18,0)+PA_R(x,56,w,40,a?1:3)+PA_P(`M${x-7} 58l${w/2+7} -29 ${w/2+7} 29z`,0)+PA_C(x+w/2,48,4,3)+PA_R(x+7,64,15,14,0)+PA_R(x+9,66,11,10,a?3:2)+PA_R(x+w-22,64,15,14,0)+PA_R(x+w-20,66,11,10,a?3:2)+PA_R(x+w/2-6,70,12,26,0)+PA_C(x+w/2+3,84,1.2,3)})
  +PA_R(0,95,400,13,1)+PA_N(50,i=>PA_P(`M${i*8+1} 104V91l2.6-3 2.6 3v13z`,3))+PA_R(0,95,400,2.4,3)+PA_R(0,103,400,5,0),
 r:()=>PA_C(282,46,26,3)+PA_N(9,i=>{const a=Math.PI*(1+i/8),q=(r,t)=>(282+r*Math.cos(t)).toFixed(1)+" "+(46+r*Math.sin(t)).toFixed(1);return PA_P(`M${q(33,a-.06)}L${q(120,a-.06)}L${q(120,a+.06)}L${q(33,a+.06)}z`,3)})
  +PA_P("M0 70q80-24 170-6t230-10v54H0z",2)+PA_P("M0 86q120-18 400-8v30H0z",1)+PA_N(9,i=>PA_L(`M${232+i*7} 80L${150+i*36} 108`,0,2.6))
  +PA_R(122,34,22,54,3)+PA_P("M122 36a11 11 0 0 1 22 0z",0)+PA_R(122,50,22,2,1)+PA_R(122,66,22,2,1)
  +PA_R(44,50,76,42,0)+PA_P("M36 54l14-22h64l14 22z",1)+PA_P("M66 92V48l20-18 20 18v44z",1)+PA_P("M62 50l24-22 24 22-3 3-21-19-21 19z",0)+PA_R(75,66,22,26,3)+PA_L("M76 67l20 24M96 67L76 91",0,2.4)+PA_R(81,46,10,10,3)
  +PA_L("M352 92l8-46 8 46M355 76h10",0,2.4)+PA_N(6,i=>{const a=i*Math.PI/3,b=a+.36,p=(r,t)=>(360+r*Math.cos(t)).toFixed(1)+" "+(44+r*Math.sin(t)).toFixed(1);return PA_P(`M${p(3,a)}L${p(17,a)}L${p(17,b)}z`,0)})+PA_C(360,44,2.6,3)
  +PA_C(18,66,14,0)+PA_C(8,74,12,0)+PA_R(14,74,5,20,0)+PA_L("M0 100h400",0,1.6)+PA_N(14,i=>PA_R(6+i*30,94,3,14,0))};
function precinctScene(k){return`<svg class="pc-scenery" viewBox="0 0 400 108" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style="${paVars(G.me&&G.me.p)}"><rect width="400" height="108" fill="var(--t4)"/>${PC_ART[k]()}</svg>`}
function rkTerrain(d){
 const s=d.s;if(!s)return "";
 const full=G.cap<1,plans=RKT.map(([k])=>precinctPlan(d.C,s,k)),short=!plans.some(t=>t.left||t.reason!==plans[0].reason)&&/^you need /.test(plans[0].reason||"")?plans[0]:null;
 return `<section class="trail-map" aria-label="Campaign trail">
 <div class="trail-label"><strong>${d.pres?"National campaign trail":"Campaign trail"}</strong><span data-t="Your ground game: volunteers and organizers who knock on doors and bring your voters out.">Ground game ${Math.round(s.gnd)} of 100 · ${G.cap} slot${G.cap===1?"":"s"} left</span></div>
 <div class="trail-stops">${RKT.map(([k,l])=>{
  const team=precinctPlan(d.C,s,k),n=trailForecast(s,k),at=s.pr[k],worth=v=>{const w=((d.C.bl||{})[k]||0)*2.4*(v-at);return w>0&&w<.05?"under 0.1 points":`+${f1(w)} points`},
   // what a visit really adds today: the coverage, and the recognition and good will that come with it (the same change `appear` makes)
   vis=v=>{const o=d.pres?null:campaignOutlook(d.C,X=>{const c=cs(X,G.me);c.pr[k]=v;c.nid=cl(c.nid+roadGain(X,c),0,100);c.fav=cl(c.fav+1.5,-60,60)});return!o||o.prim||!Number.isFinite(o.now)?worth(v):o.now>0&&o.now<.05?"under 0.1 points":`+${f1(Math.max(0,o.now))} points`},pct=Math.round(at*100),max=n.ground===s.gnd&&at===n.presence;
  return `<div class="trail-stop">
   ${precinctScene(k)}
   <div class="trail-label"><strong>${d.pres?{u:"Cities",s:"Suburbs",r:"Small towns and farms"}[k]:l}</strong><span>${d.pres?`presence ${pct} of 100`:`${pct}% reached so far`}</span></div>
   <div class="trail-meter"><i style="width:${pct}%"></i></div>
   <div class="trail-pair">
   <button class="s" onclick="appear('${k}')" data-t="One slot. Meet voters here in person: builds recognition and coverage, with a risk of a gaffe. The points are what the visit is worth in the vote today; areas with more of your voters are worth more." ${full?"disabled":""}>${d.pres?"Tour":"Visit"} <span>${vis(Math.min(1,at+.4))}<br>${d.pres?`presence rises to ${Math.round(Math.min(1,at+.4)*100)}`:`brings reach to ${Math.round(Math.min(1,at+.4)*100)}%`}</span></button>
   <button class="s" onclick="trailShift('${k}')" data-t="One slot. Knock on doors: raises coverage and your ground game, which fades each quarter unless a field team holds it." ${full||max?"disabled":""}>${d.pres?"Organize":"Canvass"} <span>${worth(n.presence)}<br>${d.pres?`presence rises to ${Math.round(n.presence*100)}`:`brings reach to ${Math.round(n.presence*100)}%`}${n.ground>s.gnd?`<br>adds ${Math.round(n.ground-s.gnd)} to ground game`:""}</span></button>
   </div>
   ${short?"":`<button class="pc-team${team.left?" active":""}" onclick="precinctTeam('${k}')" ${team.reason?"disabled":""}>${team.left?`Team active through ${qlab(s.precinctUntil[k])}`:`Field team · ${mny(team.cost)}${team.reason?" ("+team.reason+")":""}`}</button>`}
   </div>`
 }).join("")}</div>
 <p>${full?"Schedule full. ":""}${d.pres?"Or spend slots on one kind of place at a time: a tour goes through several states in a quarter. Presence is how strong your campaign is in such places across the country, from 0 to 100"+(Object.values(s.pr).every(v=>v<.05)?"; it starts near zero because this campaign has not toured yet.":"."):"Or spend slots one area at a time: reach is how much of it your campaign has covered."}${short?` A field team (${mny(short.cost)}) keeps ${d.pres?"presence":"reach"} from fading for two quarters: ${short.reason}.`:""}</p></section>`
}
function rkC(d){
 const {C}=d;if(!d.inR)return rkOut(d);
 const pst=d.primary?[d.me,...d.riv].sort((a,b)=>(d.pst[b.id]||0)-(d.pst[a.id]||0)):null;
 const ladder=pst?`<ol class="rk-lad" aria-label="Primary standing">${pst.map((c,i)=>`<li class="${c===d.me?"you":""}"><span class="rk-rank">${i+1}</span>${rkFace(c,30)}<b>${esc(c.nm)}</b><span class="rk-bar"><i style="width:${cl(d.pst[c.id]||0,0,100)}%"></i></span><em>${rkPct(d.pst[c.id])}</em></li>`).join("")}</ol>`:"";
 const opps=d.pr?"":`<div class="rk-duel">${[d.me,...d.riv].map(c=>`<div class="rk-duel-c ${c===d.me?"you":""}">${rkFace(c,56)}<b>${esc(c.nm)}</b><small>${c.aff==="I"||C.ind===c?"Independent":PN(c.p)}${c===d.me?" · you":""}</small><small class="rk-fine">${esc(rkCandInfo(d,c).wk)}</small></div>`).join("")}</div>`;
 const mv=rkMoves(d);
 const map=d.pres?`<h3 class="rk-h">${d.primary?"General-election map if your party nominates you":"The electoral map"} <small>${d.C.ind?"your decided-voter share":"your party’s state polling"}${d.primary?" · a party projection":""}</small></h3>${rkTiles(d)}${rkStatePanel(d)}`:"";
 return`<div class="rk-terrain">
  <section class="rk-stage"><header><div><small>${esc(rkRaceName(C))}${d.pr?" · "+PN(d.me.p)+" nomination":""}</small><h2>${d.primary?"The nomination":d.pres?"The electoral map":"Where the votes are"}</h2></div>${rkStandH(d,1)}</header>
   ${d.primary?ladder:d.pres?"":opps}${map}
   ${rkTerrain(d)}
   <div class="rk-two">${rkTrend(d,100)}<p class="m">${rkWhy(d)}</p></div></section>
  <aside class="rk-dispatch" id="campaign"><header><small>Dispatch · ${esc(qlab(G.n.q))}</small>${rkWallet()}</header>
   ${rkTrack(d)}
   <div class="rk-dgroup">${["Money","Time"].map(g=>`<h3 class="rk-h">${g==="Money"?"Spend":"Spend time"}</h3>${mv.filter(m=>m.grp===g).map(m=>`<div class="rk-mv"><span><b>${esc(m.t)}</b><small>${m.d}</small></span><span class="rk-mv-b">${m.tiers?m.tiers.map(x=>rkBtn(x)).join(""):rkBtn({lab:rkDoW(d.C,m.k),act:m.act,off:m.off,why:m.why})}</span></div>`).join("")}`).join("")}</div>
   <h3 class="rk-h">Endorsements <small>worth ${f1(d.s?d.s.end:0)} points in November</small></h3>${rkEndBlock(d)}
   ${rkGaps(d,3)}
  </aside></div>`}
