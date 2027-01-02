"use strict";
// ---- Working relationships (BL-100): service record, co-sponsorship, mentorship, cross-party record.
// Everything here acts through remember() (dated, decaying memories read by V()), the vote model and the contest terms; there is no flat bonus.
// State is the optional `G.me.al` (alliances) and `G.me.sv` (service record): older saves create them on first use, so SAVE_VER does not change.
// Rendering helpers (`svPeek`, `cosCands`, `mtCands`) only read state; they create nothing and use no random numbers.
HL.ally=40;HL.mentor=40;HL.bond=80; // a shared law or a mentor's sponsorship is remembered for years; ordinary favors are not
const COSMAX=4,wrS=()=>{const me=G.me;return me.al||(me.al={xp:0,mt:null,pr:[],cs:[],mq:-9})};
// ---- service: cumulative public service (G.yrs, never reset) against the current uninterrupted stint (seniority)
function svRec(){const me=G.me;if(!me.sv){const run=G.off>=0?Math.round((me.yrs||0)*4):0;me.sv={tot:Math.round((G.yrs||0)*4),run,gap:0,lq:null,d:me.lost||0}}return me.sv}
function svPeek(){const s=G.me.sv||{tot:Math.round((G.yrs||0)*4),run:G.off>=0?Math.round((G.me.yrs||0)*4):0,gap:0,lq:null,d:G.me.lost||0};return{tot:s.tot/4,run:s.run/4,gap:s.gap,lq:s.lq,d:s.d||0}}
// the recognition a former officeholder keeps: it fades but is not erased
function svFloor(s){return s.tot>0?Math.min(38,5+.4*s.tot)*rPower(.96,s.gap):0}
// Whole years in public life, the one figure every page prints. A term is recorded a quarter short (the first quarter is the oath), so four years in office reads as four.
const pubYrs=()=>Math.floor((G.yrs||0)+.25);
// tick() has already advanced G.yrs; a newly seeded total includes this quarter.
function svTick(){const me=G.me,fresh=!me.sv,s=svRec(),pc=G.off>=0&&[0,3,4,5].includes(G.off)?pch():null;if(s.pc&&s.pc!=pc)wrBonds(s.pc);s.pc=pc;if(pc&&s.run>0&&s.run%4===0)wrServe(pc);
 if(G.off>=0){if(!fresh)s.tot++;s.run++;s.gap=0;if([0,3,4,5].includes(G.off))me.yrs=+(s.run/4).toFixed(2)}
 else{if(s.run>0){s.lq=G.n.q;s.run=0;s.d=(me.lost||0);me.yrs=0;pchron(`Left office after ${pubYrs()} year${pubYrs()==1?"":"s"} in public life`)}s.gap++;const f=svFloor(s);if(f>(me.nid||0))me.nid=+f.toFixed(1)}}
const defeatFade=()=>{const s=G.me.sv;if(!s||s.lq==null||G.off>=0&&s.run>4)return 0;return Math.max(0,1-(G.n.q-s.lq)/12)};
// ---- co-sponsorship
const bOf=id=>G.bills.find(x=>x.id==id);
function cosWill(m,b){const P=b.ver[b.ch]||b.p,bb=bv(b,P),v=V(m,bb),x=m.p!=G.me.p,rel=relPeek(m);
 const cr=credOf(),need=(x?.3:.1)+(cr.b>=2&&cr.c<.5?(.5-cr.c)*.6:0),minRel=x?-5:-20,block=m.rv&&rel<-30?"the rivalry has to be dealt with first":(x&&m.loy>.8&&v<.6)?"a member that loyal to the other party will not cross over on this":null;
 let why=null;if(block)why=block;else if(v<need){const o=objOf(m,b,P);why=v>=(x?.3:.1)?"they have heard that you do not always follow through on what you promise":o&&o.txt?o.txt:"it does not fit their views"}else if(rel<minRel)why="they do not trust you enough yet";
 return{ok:!why,v,x,rel,why}}
function cosCands(b){const ch=b.ch,A=G.me.al||{},have=b.cos||[],sp=b.sp&&b.sp.id;if(b.sp.id!=0||b.req||!["committee","calendar"].includes(b.st))return[];
 const C=b.cm&&G.cm[ch]?cmte(ch,b.cm):null,M=members(ch).filter(m=>!m.P&&m.id!=sp&&!have.includes(m.id)&&(!C||b.st!="committee"||C.mem.includes(m.id)||true));
 const L=M.map(m=>({m,...cosWill(m,b)})).filter(x=>x.ok||x.v>-.6).sort((p,q)=>(q.ok-p.ok)||q.v-p.v).slice(0,40),out=[];
 // a chair who has declined an other-party bill answers to their own side: put the chair's party first, since their signatures are what move the chair (coRelief)
 const C2=b.cm&&G.cm[ch]?cmte(ch,b.cm):null,chair=C2&&who(C2.chair),deadlock=!!(b.hs&&chair&&!chair.P&&chair.p!=G.me.p);
 const same=L.filter(x=>!x.x).slice(0,deadlock?1:3),cross=L.filter(x=>x.x).slice(0,deadlock?4:2);return[...same,...cross].sort((p,q)=>deadlock?((q.x&&q.m.p==chair.p)-(p.x&&p.m.p==chair.p))||(q.ok-p.ok)||q.v-p.v:(q.ok-p.ok)||q.v-p.v)}
// ---- Splitting a bill the chair will not hear (state legislatures: most state constitutions limit a bill to one subject; all 50 were read on 2027-01-02, docs/research/state-votes.md; a sponsor carries the part a committee will take).
// The plan tests every provision on its own with the chair's own test. Only provisions the chair would hear leave; a spending item split from the tax that paid for it can fail the chair's fiscal test, so a split can come up empty.
// What stays behind with the original: the rest of the text, its co-sponsors and committed votes. The carried part starts a fresh bill with a fresh clock and no commitments.
function splitPlan(b){if(!b||b.sp.id!=0||b.req||b.st!="committee"||b.hn||!b.hs||G.off<0||pch()!=b.ch)return null;const P=b.ver[b.ch]||b.p,C=b.cm&&G.cm[b.ch]?cmte(b.ch,b.cm):null,chair=C&&who(C.chair);if(!chair||chair.P)return null;
 if(P.length<2)return{no:"A one-provision bill cannot be split."};const H=[],R=[];
 P.forEach((p,i)=>{const t={id:b.id,t:b.t,p:[p],ver:{},sp:b.sp,cmt:{},cos:b.cos||[],ch:b.ch,lvl:b.lvl,cm:b.cm,fast:b.fast};(chairOK(chair,t,0)?H:R).push(i)});
 if(!H.length)return{no:`Chair ${chair.nm} would not hear any single part of it either.`,chair};
 if(!R.length)return{no:`Chair ${chair.nm} would hear each part alone, so the objection is to the bill as a whole: change its text instead.`,chair};
 // The carried bill is a new bill with a new id, and a chair's mood depends on the bill: test the real combination under the id it will get, drop parts until the chair would hear it, and name the committee it would really go to.
 const id=G.bid,tryIdx=ix=>{const t=Object.assign(mkB(String(b.t).slice(0,48)+" (carried part)",ix.map(i=>({...P[i]})),{id:0,p:G.me.p},h0(),id),{lvl:FEDQ(b.ch)?"F":"S",ch:b.ch,org:b.org||b.ch,st:"committee",age:0,hn:0,pass:{},ver:{},cmt:{},rc:[],hist:[],cos:[]});t.cm=commOf(t);const C2=G.cm[b.ch]&&cmte(b.ch,t.cm),c2=C2&&who(C2.chair);return c2&&(c2.P||chairOK(c2,t,0))?{ix,chair:c2,cm:t.cm}:null};
 const cand=[H,...H.map(i=>H.filter(j=>j!=i)).filter(x=>x.length),...H.map(i=>[i])];let pick=null;for(const ix of cand){if(pick=tryIdx(ix))break}
 if(!pick)return{no:`Chair ${chair.nm} would hear each part alone, but not once the parts are filed together as a bill of their own.`,chair};
 return{H:pick.ix,R:P.map((_,i)=>i).filter(i=>!pick.ix.includes(i)),chair:pick.chair,P,id}}
function billSplit(bid){const b=bOf(bid),pl=splitPlan(b);if(!pl||pl.no){msg=pl&&pl.no||"That bill cannot be split.";return render()}
 if((G.fl||0)>=fileMax()){msg="You have no bill slots left this quarter to file the carried part.";return render()}
 G.fl=(G.fl||0)+1;const carry=pl.H.map(i=>({...pl.P[i]})),rest=pl.P.filter((_,i)=>!pl.H.includes(i)).map(p=>({...p}));
 const nb=mkB(String(b.t).slice(0,48)+" (carried part)",carry,{id:0,p:G.me.p},h0(),G.bid++);fileBill(nb,b.org||b.ch,false);nb.att=.3;nb.split=b.id;
 b.p=rest;if(b.ver&&b.ver[b.ch])b.ver[b.ch]=rest.map(p=>({...p}));b.i=bi(rest);
 log(b,b.ch,"split",`You split ${pl.H.length} provision${pl.H.length==1?"":"s"} off to carry as a separate bill that Chair ${pl.chair.nm} would hear; ${rest.length} stay${rest.length==1?"s":""} here. Co-sponsors and committed votes stay with this bill.`);
 log(nb,nb.ch,"split",`Carried out of “${b.t}” after Chair ${pl.chair.nm} declined it as a whole. Starts with no co-sponsors and no committed votes.`);
 msg=`You split “${b.t}”. The part Chair ${pl.chair.nm} would hear is now “${nb.t}”, filed fresh; the rest stays where it was.`;render()}
function splitH(b){const pl=splitPlan(b);if(!pl)return"";
 return`<div class="n"><b>Split the bill</b> <small>(costs one of your bill slots; the part you carry starts over with no co-sponsors or committed votes)</small><br>${pl.no?`<small class="m">${esc(pl.no)}</small>`:`<small class="m">Chair ${esc(pl.chair.nm)} would hear ${pl.H.length} of the ${pl.P.length} provisions on their own: ${pl.H.map(i=>esc(D(pl.P[i],h0(),b.lvl=="F"))).join("; ")}. The rest would stay where it is.</small> <button class="s" onclick="billSplit(${b.id})" ${(G.fl||0)>=fileMax()?"disabled":""}>Carry that part (1 bill slot)</button>`}</div>`}
function cosAsk(bid,mid){const b=bOf(bid);if(!b||!b.sp||b.sp.id!=0||b.req||pch()!==b.ch||!["committee","calendar"].includes(b.st))return;
 // A full bill cannot accept any new signature. Reject before roster lookup,
 // while retaining the specific duplicate message for an existing signer.
 if((b.cos||[]).length>=COSMAX&&!(b.cos||[]).some(id=>id==mid)){msg=`A bill carries at most ${COSMAX} co-sponsors besides you.`;return render()}
 // Only current colleagues in the bill’s chamber can sign. who() also resolves former members and officials in the pool.
 const m=members(b.ch).find(x=>x.id==mid&&!x.P);if(!m)return;mid=m.id;
 b.cos=b.cos||[];if(b.cos.includes(mid)){msg=`${m.nm} has already signed on.`;return render()}
 if(b.cos.length>=COSMAX){msg=`A bill carries at most ${COSMAX} co-sponsors besides you.`;return render()}
 G.cq=G.cq||{};if(G.cq[mid]==G.n.q){msg=`${m.nm} has already answered a request from you this quarter.`;return render()}
 const rel=relOf(m);if(rel<30){if(G.cap<1){msg="Your schedule is full this quarter. Only people who already trust you take your calls.";return render()}G.cap--}
 G.cq[mid]=G.n.q;const w=cosWill(m,b),A=wrS();
 if(w.ok){b.cos.push(mid);remember(m,"ally",w.x?3:2,`agreed to co-sponsor your ${b.t}`,b.id);if(w.x){A.xp=Math.min(8,+(A.xp+.8).toFixed(1));chron(m,`Co-sponsored a bill with ${G.me.nm} across party lines`)}
  log(b,b.ch,"cosp",`${m.nm} (${m.p}) signed on as a co-sponsor.`);const ld=G.ld[b.ch],debt=(w.x||ld&&m.p==ld.maj)&&obMake(m,G.me,b,"cosponsor");b.att=cl((b.att||0)+.15,0,1);msg=`${m.nm} agrees to co-sponsor “${b.t}”${w.x?"; a colleague from the other party signing on will be noticed on both sides":""}.${debt?" They will expect you to return the favor on a bill they sponsor or support.":""}`}
 else{if(rel<10&&w.v<-.3)remember(m,"note",-.3,`you asked them to co-sponsor ${b.t}, which they could not support`,b.id);msg=`${m.nm} declines to co-sponsor: ${String(w.why).replace(/^[A-Z](?=[a-z ])/,c=>c.toLowerCase())}`.replace(/\.?$/,".")+` “${chVoice(m,"half",b.id)}”`}
 render()}
// joining a colleague's bill: it costs a slot, ties you to the sponsor, and puts your name on the record
// A member can put their name on a colleague's bill from the chamber page: 1 slot, remembered by the sponsor; across the aisle it is a visible step the member's own leaders dislike. Chamber lists call this next to each other member's bill.
function coSignBtn(b){if(!b||!b.sp||!b.sp.id||b.req||!["committee","calendar"].includes(b.st)||pch()!==b.ch||G.off<0)return"";
 if((b.cos||[]).includes(0))return`<small class="lgx-note">You are a co-sponsor</small>`;
 const x=b.sp.p!==G.me.p,full=(b.cos||[]).length>=COSMAX,none=G.cap<1;
 return`<button type="button" class="lgx-btn secondary small" onclick="cosJoin(${b.id})" ${full||none?"disabled":""} data-t="${esc(none?"Your schedule is full this quarter.":full?"The bill has its maximum number of co-sponsors.":"Costs one schedule slot. The sponsor will remember it"+(x?". It comes from the other party, so your own leaders will like it less.":"."))}" aria-label="Co-sponsor ${esc(b.t)}">Co-sponsor (1 slot)</button>`}
function cosJoin(bid){const b=bOf(bid),sp=b&&b.sp&&b.sp.id?who(b.sp.id):null;if(!b||!sp||sp.P||b.req||!["committee","calendar"].includes(b.st)||pch()!=b.ch)return;
 b.cos=b.cos||[];if(b.cos.includes(0)){msg="You are already a co-sponsor.";return render()}
 // Joining a colleague’s bill uses the same limit as asking or NPC recruitment.
 if(b.cos.length>=COSMAX){msg=`This bill already has the maximum ${COSMAX} co-sponsors.`;return render()}
 if(G.cap<1){msg="Your schedule is full this quarter.";return render()}if(sp.rv&&sp.rel<-30){msg=`${sp.nm} will not accept your name on their bill while the rivalry stands.`;return render()}
 G.cap--;b.cos.push(0);const A=wrS(),x=sp.p!=G.me.p;A.cs=(A.cs||[]).concat(bid).slice(-12);
 remember(sp,"ally",x?3:2.2,`you co-sponsored their ${b.t}`,b.id);log(b,b.ch,"cosp",`${G.me.nm} (${G.me.p}) joined as a co-sponsor.`);
 if(x){A.xp=Math.min(8,+(A.xp+.8).toFixed(1));const ld=G.ld[b.ch],lead=ld&&who(ld[G.me.p==ld.maj?"lead":"min"]);if(lead&&!lead.P)remember(lead,"slight",-.8,`you co-sponsored ${sp.nm}’s bill from the other party`,b.id);pub("press",.2,`You co-sponsored ${sp.nm}’s ${b.t}`)}
 msg=`You signed on as a co-sponsor of “${b.t}”.${x?" Colleagues from the other party noticed; your own leaders will not forget it either.":""}`;render()}
// a bill's life ends: co-sponsors remember what became of it (called from lawOf and kill in congress.js)
function wrLaw(b){if(!b.cos||!b.cos.length)return;const A=wrS(),sp=b.sp&&b.sp.id?who(b.sp.id):null;
 if(b.sp.id==0&&!b.req)for(const id of b.cos){const m=who(id);if(!m||m.P)continue;remember(m,"ally",3.5,`worked with you to pass ${b.t}`,b.id);if(m.p!=G.me.p)A.xp=Math.min(8,+(A.xp+1).toFixed(1))}
 else if(sp&&b.cos.includes(0)){remember(sp,"ally",3,`you stood with their ${b.t} until it became law`,b.id);const x=sp.p!=G.me.p;if(x)A.xp=Math.min(8,+(A.xp+1).toFixed(1));
  // A bill you put your name on that becomes law is a small, visible win. The research (Selective Reciprocity in Bipartisan Collaboration, SPPQ 2025, 43 legislatures, 2009-2018) finds that minority members build standing by co-sponsoring majority bills and that this pays off later, though rarely as passage of their own bills when the majority is secure; the credit here is reputation, not a law of your own.
  (G.me.cl=G.me.cl||[]).push({q:G.n.q,t:b.t,by:sp.nm,p:sp.p,x:x?1:0});G.me.cl=G.me.cl.slice(-40);pub("record",x?1.2:.6,`You co-sponsored ${b.t}, which became law`);
  const first=!G.ms.some(m=>m.k=="cosl");milestone("cosl","Your first co-sponsored bill became law: "+b.t);if(!first)news(`${b.t} becomes law with your name on it`,`${G.me.nm} (${G.me.p}) was a co-sponsor of ${sp.nm}’s (${sp.p}) bill${x?", a step across the aisle that "+sp.nm+" will remember":""}.`,undefined,G.me)}}
function wrFail(b){if(!b.cos||!b.cos.length)return;if(b.sp.id==0&&!b.req)for(const id of b.cos){const m=who(id);if(m&&!m.P)remember(m,"ally",.8,`stood with you on ${b.t}, which failed`,b.id)}
 else if(b.cos.includes(0)){const sp=who(b.sp.id);if(sp&&!sp.P)remember(sp,"ally",.8,`you stood with their ${b.t}, which failed`,b.id)}}
// the vote model: colleagues take cues from members of their own party who have signed on, and a co-sponsor votes for their own bill
function cosTerm(m,b,sp,add){let c=0;for(const id of b.cos){if(id==m.id){add("cosponsor",.9,"they signed on as a co-sponsor");return}const q=who(id);if(q&&q!==m&&q.p==m.p)c+=.1*(.5+.5*(q.loy||.5))}if(c)add("cosponsors",Math.min(.3,c),"colleagues of their own party have signed on")}
// ---- mentorship
function mtCands(){const me=G.me,ch=pch();if(G.off<0||!ch)return[];const A=G.me.al||{};
 return members(ch).filter(m=>!m.P&&m.p==me.p&&(m.yrs||0)>=6&&!m.rv&&relPeek(m)>-10&&Math.abs(m.ideo-me.ideo)<.5&&!(A.mt&&A.mt.id==m.id)).map(m=>{const ld=G.ld[ch],leader=ld&&(m.id==ld.lead||m.id==ld.min);return{m,s:.4*m.yrs+3*m.amb+2*(m.int||.5)-2*Math.abs(m.ideo-me.ideo)+.05*relPeek(m)+(leader?3:0)}}).sort((a,b)=>b.s-a.s||a.m.id-b.m.id).slice(0,4)}
function mtP(m){const me=G.me;return cl(.28+.02*relPeek(m)+.2*(1-Math.abs(m.ideo-me.ideo))+(m.cat==me.exp?.1:0)+.001*(me.nid||0)-.12*(m.amb>.7?1:0),.1,.85)}
function mtAsk(mid){const A=wrS(),m=who(mid);if(!m||m.P||m.out?.how==="died"||G.off<0)return;if(A.mt){const prior=who(A.mt.id);if(!prior||prior.out?.how==="died")mtEnd(prior?"they have died":"they are no longer available")}if(A.mt){msg="You already have a mentor.";return render()}
 if(!mtCands().some(c=>c.m.id===mid)){msg="That mentorship request is no longer available.";return render()}
 if(G.n.q-A.mq<4){msg="You asked recently; a request that keeps coming back looks needy. Wait a year.";return render()}
 if(G.cap<1){msg="Your schedule is full this quarter.";return render()}G.cap--;A.mq=G.n.q;
 if(hn(mid,G.n.q*7+3)<mtP(m)){A.mt={id:mid,q:G.n.q,n:0,mq:-9,in:[]};remember(m,"mentor",3,"agreed to mentor you",0);chron(m,`Took ${G.me.nm} under their wing`);digest(`${m.nm} agrees to be your mentor.`);msg=`${m.nm} agrees to mentor you. Meet them each quarter; they will vouch for you with people who do not know you yet.`}
 else{remember(m,"note",-.2,"you asked them to mentor you before they knew you well enough",0);msg=`${m.nm} says it is too early: they want to see you deliver something first.`}render()}
function mtMeet(){const A=wrS(),m=A.mt&&who(A.mt.id);if(!m||m.out?.how==="died"){if(A.mt)mtEnd(m?"they have died":"they are no longer available");msg="You have no mentor.";return render()}
 if(A.mt.mq==G.n.q){msg=`You have already met ${m.nm} this quarter.`;return render()}if(G.cap<1){msg="Your schedule is full this quarter.";return render()}G.cap--;A.mt.mq=G.n.q;A.mt.n++;
 remember(m,"mentor",+(1.2*cl(1-relPeek(m)/50,.15,1)).toFixed(2),"met with you for advice",0);/* a close tie grows slowly: the tenth coffee counts for less than the first */let t="";
 const ch=pch();
 if(A.mt.n%2==0&&ch&&G.cm&&Array.isArray(G.cm[ch])){const ld=G.ld&&G.ld[ch],ids=[ld&&ld.lead,ld&&ld.min,...G.cm[ch].map(c=>c.chair)].filter(id=>id!=null&&id!=0&&id!=m.id),pool=[...ids.map(who),...members(ch).filter(x=>!x.P&&(x.yrs||0)>=4)].filter(x=>x&&!x.P&&x.id!=m.id&&x.p==G.me.p&&!A.mt.in.includes(x.id)&&relPeek(x)<20),c=pool.sort((a,b)=>(ids.includes(b.id)-ids.includes(a.id))||relPeek(a)-relPeek(b)||a.id-b.id)[0];
  if(c){A.mt.in.push(c.id);remember(c,"note",2.5,`${m.nm} vouched for you`,0);t=` ${m.nm} also made a call to ${c.nm} on your behalf.`}}
 const said=vxQ(m,1);const tip=dlTip(m);t+=said?tip.replace(`${m.nm}: “`,"Before you left: “"):tip;msg=`You spent an afternoon with ${m.nm}.${said}${t}`;render()}
function mtEnd(why){const A=wrS();if(!A.mt)return;const m=who(A.mt.id);A.mt=null;if(why)digest(m?`${m.nm} is no longer your mentor: ${why}`:"Your mentor is no longer available. You can ask another colleague after the usual waiting period.")}
// the junior colleague who asks you to take them on
function wrMentee(it,oid,m,done){
 if(oid!=="yes"&&oid!=="no")return;
 // Historical people remain resolvable by who(); an unavailable inviter cannot accept a new commitment.
 if(!m||m.P||m.out?.how==="died")return done("That mentorship invitation is no longer available.");
 const A=wrS();if(oid=="yes"){if(G.cap<1){msg="Your schedule is full this quarter.";return render()}G.cap--;A.pr=(A.pr||[]).concat(m.id);remember(m,"mentor",4,"you agreed to mentor them",0);chron(m,`Was mentored by ${G.me.nm}`);return done(`You took ${m.nm} on. They will remember who gave them a start.`)}
 remember(m,"note",-.4,"you turned them down when they asked for guidance",0);done("You declined.")}
function wrTick(){const me=G.me,A=me.al;if(A)A.xp=+(A.xp*.985).toFixed(2);
 // The historical pool keeps deceased people resolvable; close the active tie even between offices.
 if(A&&A.mt&&who(A.mt.id)?.out?.how==="died")mtEnd("they have died");if(G.off<0)return;
 if(A&&A.mt){const m=who(A.mt.id);if(!m)mtEnd("they are no longer available");else if(!m.id||relOf(m)<0)mtEnd("the relationship has soured")}
 for(const id of A?A.pr||[]:[]){const m=who(id);if(m&&!m.P&&(m.hi||0)>=1&&!(A.pd||[]).includes(id)){A.pd=(A.pd||[]).concat(id);digest(`${m.nm}, whom you mentored, has moved up.`);pub("press",.3,`${m.nm}, whom you mentored, has moved up`)}}
 if(pch()&&(me.yrs||0)>=4&&((A&&A.pr)||[]).length<2&&G.n.q%2==0&&hn(me.id||1,G.n.q+211)<.25){const ch=pch(),c=members(ch).filter(m=>!m.P&&m.p==me.p&&(m.yrs||0)<=3&&(typeof ageOf!=="function"||ageOf(m)<=48)&&!/^retired/.test(m.job||"")&&!((A&&A.pr)||[]).includes(m.id)&&Math.abs(m.ideo-me.ideo)<.5&&!G.inbox.some(i=>i.mid==m.id&&i.sub=="mentee")&&!(m.mem||[]).some(e=>/^you turned them down when they asked for guidance/.test(e.t||""))).sort((a,b)=>a.id-b.id)[0];
  if(c)post("ask",{key:"mn"+c.id,mid:c.id,sub:"mentee",t:`${c.nm} asks you for guidance`,body:`${c.nm} (${c.p}), in their first years in the ${CHN[ch]}, wants to learn from you how the place works. Taking them on costs you a slot; they will remember who gave them a start.`,why:"Mentoring builds a lasting tie that outlasts most favors, and a protégé votes with people who helped them.",dl:3,opts:[{id:"yes",l:"Take them on (1 slot)"},{id:"no",l:"Decline"}],pri:1})}}
// ---- the campaign: allies endorse a run for higher office
function wrSlate(C,s){const me=G.me,A=me.al;if(!A)return[];const out=[];let t=0;
 const T=wrTies().filter(x=>x.m.p==me.p&&x.r>=12).slice(0,5),list=T.map(x=>x.m);
 if(A.mt){const m=who(A.mt.id);if(m&&!m.P&&m.out?.how!=="died"&&relPeek(m)>=5&&!list.includes(m))list.unshift(m)}
 for(const m of list){const role=(T.find(x=>x.m===m)||{}).role,v=(A.mt&&A.mt.id==m.id?.3:.12+.002*Math.min(40,relPeek(m)))*(role=="gov"||role=="sen"||role=="ldr"?1.3:1);t+=v;out.push(m.nm)}
 const x=wrTies().filter(y=>y.m.p!=me.p&&y.r>=18)[0];
 if(x){t+=.18;out.push(`${x.m.nm} (${x.m.p})`);C.xe=(C.xe||[]).concat(x.m.id)}
 t=Math.min(.9,t);if(t>0){s.end=Math.min(3,(s.end||0)+t);C.ae=out;digest(`Colleagues who will speak for you in this race: ${out.join(", ")}.`)}return out}
// ---- contest terms (shown after the race with the other reasons): cross-party record and a recent defeat
function wrTerms(C,s1){const A=G.me.al,k=C.k,ex=[];const xp=A?cl(A.xp,0,6):0;
 if(xp>0){const gen=C.ph!="prim",wide=k=="gov"||k=="pres"||Math.abs(C.dl||0)<12,v=gen?xp*.12*(wide?1:.5):-xp*.05*(Math.abs(C.dl||0)>8?1:.4);ex.push(["Record of working across party lines",s1*v])}
 const f=defeatFade();if(f>0)ex.push(["Recent defeat",-s1*.55*f]);return ex}
// ---- screens (read-only)
// the co-sponsor panel on a bill in committee or on the calendar: invite colleagues to your own bill, or put your name on a colleague's
function coH(b){if(!["committee","calendar"].includes(b.st)||pch()!=b.ch||G.off<0)return"";
 const have=(b.cos||[]).map(who).filter(Boolean),names=have.map(m=>m.P?"you":`${PB(m.p)} ${esc(m.nm)}`).join(", ");
 if(b.sp.id==0&&!b.req){const C=b.cos&&b.cos.length>=COSMAX?[]:cosCands(b);
  return`${splitH(b)}<div class="n cos-list" tabindex="-1" aria-label="Co-sponsors"><b>Co-sponsors</b> <small>${have.length} of ${COSMAX} signed. A signature brings more of that party along, and the signer remembers it.${b.hs?" The chair answers to their own side, so signatures from the chair’s party count most.":""} Asking takes a slot unless they already trust you.</small>${have.length?`<div class="row"><span>${names}</span></div>`:""}${C.map(x=>`<div class="row cmp-p">${portrait(x.m,40)}<span>${PB(x.m.p)} <button class="lnk" onclick="openPro(${x.m.id})">${esc(x.m.nm)}</button> <small>${FNAME(x.m.fac)}${relBit(x.m)}${x.x?" · other party":""}</small><br><small class="m">${x.ok?(x.x?"Open to crossing the aisle on this.":"Likely to sign on."):esc(String(x.why||"").replace(/^./,c=>c.toUpperCase()))+(/[.!?]$/.test(x.why||"")?"":".")}</small></span><button class="s" onclick="cosAsk(${b.id},${x.m.id})">Ask${relOf(x.m)<30?" (1 slot)":""}</button></div>`).join("")}</div>`}
 const sp=b.sp.id?who(b.sp.id):null;if(!sp||sp.P)return"";
 return`<div class="n"><b>Co-sponsors</b> <small>${have.length?`${names} and the sponsor ${esc(sp.nm)}. `:""}Putting your name on ${esc(sp.nm)}’s bill (1 slot) earns their lasting goodwill${sp.p!=G.me.p?`; it is a visible step across the aisle, and your own leaders will not like it`:""}.</small> ${have.includes(G.me)?"<small class='m'>You are a co-sponsor.</small>":`<button class="s" onclick="cosJoin(${b.id})">Sign on as a co-sponsor (1 slot)</button>`}</div>`}
// the People tab card: the service record, the mentor, protégés and the cross-party record
function wrCard(){if(!G.me||G.off==null)return"";const me=G.me,A=me.al||{xp:0,pr:[],mt:null},S=svPeek(),f1=x=>(Math.round(x*10)/10);
 const yrs=n=>n<1?"less than a year":`${f1(n)} year${f1(n)==1?"":"s"}`,mt=A.mt&&who(A.mt.id),cands=!mt&&G.off>=0&&G.n.q-(A.mq==null?-9:A.mq)>=4?mtCands():[];
 const rows=[];
 if(S.tot>=1||me.held&&S.tot>0)rows.push(`<div class="row n"><span><b>Service record</b><br><small class="m">${S.tot<1&&G.off>=0?"You are in your first year of public office":`${yrs(S.tot)} in public office in all`}${G.off>=0?yrs(S.run)===yrs(S.tot)?pch()?", which sets your seniority":"":`; ${yrs(S.run)} in your current stint${pch()?", which sets your seniority":""}`:S.lq!=null?`; out of office for ${yrs(S.gap/4)} since your last term, but the record, your allies and part of your name recognition remain`:""}${S.d?`; ${S.d} defeat${S.d==1?"":"s"}`:""}.</small></span></div>`);
 if(mt)rows.push(`<div class="row n"><span><b>Mentor:</b> ${PB(mt.p)} <button class="lnk" onclick="openPro(${mt.id})">${esc(mt.nm)}</button> <small class="m">${relLbl(mt)} · ${A.mt.n} meeting${A.mt.n==1?"":"s"}${A.mt.in&&A.mt.in.length?` · has vouched for you with ${A.mt.in.length} colleague${A.mt.in.length==1?"":"s"}`:""}</small><br><small class="m">Each meeting takes a slot. While you serve in a legislature, every second meeting can lead to an introduction to a leader or senior colleague. Outside the chamber, meetings maintain the relationship.</small></span><button class="s" onclick="mtMeet()" ${A.mt.mq==G.n.q?"disabled":""}>${A.mt.mq==G.n.q?"Met this quarter":"Meet (1 slot)"}</button></div>`);
 else if(pch())rows.push(`<div class="row n"><span><b>Mentor:</b> <small class="m">none. A senior member of your party can teach you how the chamber works and vouch for you, and will speak for you if you run for higher office. You can ask at any time. They are likelier to say yes once they know and like you, and when you see things alike.</small></span></div>${cands.map(c=>`<div class="row mt-row"><span class="mt-face" aria-hidden="true">${portrait(c.m,56)}</span><span>${PB(c.m.p)} <button class="lnk" onclick="openPro(${c.m.id})">${esc(c.m.nm)}</button><br><small class="m">${esc(FNAME(c.m.fac))}${jobSay(c.m)?", "+esc(jobSay(c.m)):""}${[/^has not dealt/.test(relLbl(c.m))?"":relLbl(c.m),mtP(c.m)>=.5?"may well say yes":mtP(c.m)>=.3?"":"unlikely yet"].filter(Boolean).map(t=>" · "+t).join("")}</small></span><button class="s" onclick="mtAsk(${c.m.id})">Ask to mentor you (1 slot)</button></div>`).join("")}`);
 const pr=(A.pr||[]).map(who).filter(m=>m&&!m.P);if(pr.length)rows.push(`<div class="row n"><span><b>Protégés:</b> ${pr.map(m=>`${PB(m.p)} <button class="lnk" onclick="openPro(${m.id})">${esc(m.nm)}</button>`).join(", ")}</span></div>`);
 if(G.off>=0){const T=wrTies().slice(0,5);if(T.length)rows.push(`<div class="row n"><span><b>Your network</b> <small class="m">(${wrTies().length} ${wrTies().length==1?"person":"people"} across the chambers and the governors' offices; ties you do not renew fade, but serving together leaves a bond that lasts)</small></span><button class="s" style="white-space:nowrap;flex:none" onclick="wrRound()" ${A.rd==G.n.q?"disabled":""}>${A.rd==G.n.q?"Called this quarter":"Call round · 1 slot"}</button></div>${T.map(x=>`<div class="row"><span>${PB(x.m.p)} <button class="lnk" onclick="openPro(${x.m.id})">${esc(x.m.nm)}</button> <small class="m">${esc(ROLEN[x.role]||FNAME(x.m.fac))}${x.m.st?" · "+x.m.st:""} · ${relLbl(x.m)}${x.lt?" · lasting bond":""}</small></span><button class="s" style="white-space:nowrap;flex:none" onclick="wrReach(${x.m.id})" ${x.cool?"disabled":""}>${x.cool?"In touch":"Visit · 1 slot"}</button></div>`).join("")}`)}
 const x=cl(A.xp||0,0,6);rows.push(`<div class="row n"><span><b>Record of working across party lines:</b> <small class="m">${x<.5?"none yet":x<2?"a few joint bills":x<4?"an established record":"a well-known bridge-builder"}. It helps in competitive general elections and is held against you in partisan primaries; it fades slowly if not renewed.</small></span></div>`);
 if(rows.length<2&&x<.5&&!(S.tot>=1))return"";/* nothing has happened yet */return`<div class="c" id="wr-card"><h3>${ic("people",14)} Working relationships</h3>${rows.join("")}</div>`}

// ---- lasting ties and the national network (independent playtest 01: supportive colleagues fell 84 -> 5 -> 0 within eight quarters of leaving Congress)
// Cause, measured: ties made by voting and favors halve every 10-12 quarters, and a governor has no chamber to renew them in. Serving together leaves a bond that lasts
// years; keeping a tie warm takes your time, and a governor or president can choose to spend it on the delegation, the party's governors and old colleagues who run for office.
// The bond is one memory per person, never a stack. It builds each year you serve together (wrServe, half of the way toward the tie you have earned by votes, favors
// and talk), and leaving settles it (wrBonds). Until 2026-12 it appeared only on the last day, so six years of good work left a member without a friend.
// docs/research/working-ties.md
const BONDMAX=20,BONDMIN=8;
const wrBondOf=m=>(m.mem||[]).filter(e=>e.k==="bond").pop();
function wrBondSet(m,ch,w){const e=wrBondOf(m),t=`served with you in the ${CHN[ch]}`;w=+Math.min(BONDMAX,w).toFixed(1);if(e){e.w=w;e.q=G.n.q;e.t=t;CXREV++;relOf(m)}else remember(m,"bond",w,t,0)}
function wrServe(ch){for(const m of members(ch)){if(m.P)continue;const e=wrBondOf(m),had=e?wt(e):0,r=relPeek(m)-had;if(r<BONDMIN)continue;const goal=Math.min(BONDMAX,r);if(goal<=had)continue;wrBondSet(m,ch,had+(goal-had)/2)}}
function wrBonds(ch){const out=[];for(const m of members(ch)){if(m.P)continue;const r=relPeek(m);if(r<12)continue;wrBondSet(m,ch,r);out.push(m.id)}
 if(out.length)digest(`You leave the ${CHN[ch]}. ${out.length} colleague${out.length==1?"":"s"} you worked with will remember it for years.`);return out}
// the people worth keeping: every chamber and the other governors, ranked by what they could do for you and how much attention the tie needs (read-only)
function wrTies(){const me=G.me,A=me.al||{},seen=new Set(),out=[];
 const push=(m,role)=>{if(!m||m.P||m.out?.how==="died"||!m.id||seen.has(m.id))return;seen.add(m.id);const r=relPeek(m);if(r<5)return;
  const rc=(A.rc||{})[m.id],cool=rc!=null&&G.n.q-rc<4,lt=(m.mem||[]).some(e=>e.k=="bond"||e.k=="ally"||e.k=="mentor");
  out.push({m,r,role,cool,lt,s:r*.1+({gov:3,ldr:3,sen:2.5,chair:1.5}[role]||0)+(m.p==me.p?1:0)+(lt?1.5:0)-(cool?9:0)})};
 for(const c of CHALL){const ld=G.ld[c];for(const m of members(c))push(m,ld&&(m.id==ld.lead||m.id==ld.min)?"ldr":c=="USS"?"sen":(G.cm[c]||[]).some(x=>x.chair==m.id)?"chair":"")}
 for(const st in (G.sx&&G.sx.gv)||{})push(who(G.sx.gv[st]),"gov");
 return out.sort((a,b)=>b.s-a.s||a.m.id-b.m.id)}
const ROLEN={gov:"governor",ldr:"party leader",sen:"U.S. senator",chair:"committee chair"};
function wrReach(mid){const m=who(mid);if(!m||m.P||G.off<0)return;if(m.out?.how==="died"){msg="That contact is no longer available.";return render()}const A=wrS();A.rc=A.rc||{};
 if(A.rc[mid]!=null&&G.n.q-A.rc[mid]<4){msg=`You were in touch with ${m.nm} recently; calling again so soon would feel forced.`;return render()}
 if(m.rv&&relOf(m)<-30){msg=`${m.nm} will not take your call while the rivalry stands.`;return render()}
 if(G.cap<1){msg="Your schedule is full this quarter.";return render()}G.cap--;A.rc[mid]=G.n.q;
 const r=relOf(m),w=+(2.6*cl(1-r/45,.2,1)).toFixed(2);remember(m,"ally",w,"you made time for them",0);msg=`You spent an hour with ${m.nm}${r>=25?"; the friendship needs little more than that":"; the tie is warmer for it"}.${vxQ(m)}`;render()}
// one slot, three calls: the cheap way to keep a network warm, at about two-thirds of the effect of a personal visit
function wrRound(){const A=wrS();if(G.off<0)return;if(A.rd==G.n.q){msg="You already made your round of calls this quarter.";return render()}
 const L=wrTies().filter(x=>!x.cool&&!(x.m.rv&&x.r<-30)).slice(0,3);if(!L.length){msg="Nobody needs a call right now.";return render()}
 if(G.cap<1){msg="Your schedule is full this quarter.";return render()}G.cap--;A.rd=G.n.q;A.rc=A.rc||{};
 const S=[];for(const x of L){A.rc[x.m.id]=G.n.q;remember(x.m,"ally",+(1.7*cl(1-x.r/45,.2,1)).toFixed(2),"you called to stay in touch",0);S.push([x.m.nm,vxVisit(x.m)])}
 const quiet=S.filter(x=>!x[1]).map(x=>x[0]);
 msg=`You spent the afternoon on the phone.${S.filter(x=>x[1]).map(([n,t])=>` ${n}: “${t}”`).join("")}${quiet.length?` ${quiet.length==S.length?"You spoke with":"You also spoke with"} ${quiet.join(" and ").replace(/ and (?=.* and )/g,", ")}.`:""}`;render()}
// opportunities that arrive on their own: an old colleague asks you to appear with them, the party's governors meet, the delegation wants a meeting
function wrAsk(){const me=G.me;if(G.off<0||hn((me.id||1)+(G.pws||0),G.n.q+311)>.24||G.inbox.filter(i=>i.k=="ask"&&i.st=="open").length>=2)return;
 const T=wrTies(),exec=G.off>=1&&G.off<=2,k=hn(me.id||1,G.n.q*3+7);
 if(exec&&k<.35){if(G.inbox.some(i=>i.sub=="summit"&&i.st=="open")||G.n.q-(wrS().sm??-9)<6)return;const gv=T.filter(x=>x.m.p==G.me.p&&(x.role=="gov"||x.role=="ldr")).length;
  return post("ask",{key:"sm"+G.n.q,sub:"summit",t:exec&&G.off==2?"The party’s leaders meet at the national committee":"The party’s governors meet",body:`Your party’s ${G.off==2?"leaders":"governors"} and the national committee are gathering for two days. The sessions that matter happen over dinner. ${G.off==2?"Everyone there knows you; what they want is your time.":gv?`${gv} of the people there already know you.`:"You know nobody there yet."}`,why:"Staying away costs nothing now and is noticed later; a tie that is never renewed fades. Attending takes a slot.",dl:3,opts:[{id:"yes",l:"Attend (1 slot)"},{id:"no",l:"Send a deputy"}],pri:1})}
 if(exec&&G.off===1&&k<.6){if(G.inbox.some(i=>i.sub=="deleg"&&i.st=="open"))return;const d=members("USH").concat(members("USS")).filter(m=>!m.P&&m.st==G.home&&relPeek(m)>=-5);if(d.length<2||G.n.q-(wrS().dg??-9)<6)return;
  return post("ask",{key:"dg"+G.n.q,sub:"deleg",t:"Your congressional delegation asks for a meeting",body:`${d.length} member${d.length==1?"":"s"} of Congress from ${sn(G.home)} want${d.length==1?"s":""} a working session on federal money and pending bills. Hosting them is a courtesy that pays off the next time you need a vote or an endorsement.`,why:"Taking the meeting renews ties with the people who speak for your state in Washington. Declining costs nothing immediately.",dl:3,opts:[{id:"yes",l:"Host them (1 slot)"},{id:"no",l:"Decline"}],pri:1})}
 const c=T.filter(x=>x.m.p==me.p&&x.r>=12&&!x.cool&&!G.inbox.some(i=>i.mid==x.m.id&&i.st=="open")&&typeof mdBest=="function"&&mdBest(x.m)&&!(G.camp&&!G.camp.dead&&!G.camp.out&&inRace(G.camp)&&(G.camp.cs&&G.camp.cs[x.m.id]||mdBest(x.m).k===contestOffice(G.camp)))&&(!pch()||chOf(x.m)!=pch())&&!(G.n.q-(((wrS().sp||{})[x.m.id])??-99)<12)).sort((a,b)=>b.s-a.s)[0];
 if(c&&((wrS().sp=wrS().sp||{})[c.m.id]=G.n.q,1))post("ask",{key:"st"+c.m.id,mid:c.m.id,sub:"stump",t:`${c.m.nm} asks you to campaign with them`,body:`${c.m.nm} (${c.m.p}), ${jobSay(c.m)||"an old colleague"}, is preparing a run for ${MDN[mdBest(c.m).k]||"higher office"} and wants you at their side. ${c.r>=30?"You are close.":"You have worked together."}`,why:"An appearance costs a slot and ties your name to theirs; they remember who showed up. A letter is the lighter way to help.",dl:3,opts:[{id:"yes",l:"Appear with them (1 slot)"},{id:"letter",l:"Send a letter of support"},{id:"no",l:"Decline"}],pri:1})}
function wrAskAct(it,oid,m,done){
 if(it.sub==="stump"&&(!m||m.P||m.out?.how==="died"))return done("That campaign invitation is no longer available.");
 const A=wrS();
 if(it.sub=="stump"&&m){if(oid=="yes"){if(G.cap<1){msg="Your schedule is full this quarter.";return render()}G.cap--;remember(m,"ally",4,"you campaigned at their side",0);pub("press",.15,`You campaigned with ${m.nm}`);return done(`You appeared with ${m.nm}. They will not forget it.`)}
  if(oid=="letter"){remember(m,"ally",1.4,"you wrote to support their campaign",0);return done("You sent a letter of support.")}
  if(relPeek(m)>=10)remember(m,"slight",-.8,"you declined to campaign with them",0);return done("You declined.")}
 if(it.sub=="summit"){A.sm=G.n.q;if(oid!="yes")return done("You sent a deputy; the dinners went on without you.");if(G.cap<1){msg="Your schedule is full this quarter.";return render()}G.cap--;
  const L=wrTies().filter(x=>x.m.p==G.me.p/* the gathering is the party's own */).slice(0,5);for(const x of L)remember(x.m,"ally",+(2.4*cl(1-x.r/45,.25,1)).toFixed(2),"you met at the party’s gathering",0);return done(!L.length?"You spent two days with the party. You knew nobody there well enough for it to change much.":`You spent two days with the party. ${L.length} ${L.length==1?"person":"people"} you already knew now know${L.length==1?"s":""} you better.`)}
 if(it.sub=="deleg"){A.dg=G.n.q;if(oid!="yes")return done("You declined.");if(G.cap<1){msg="Your schedule is full this quarter.";return render()}G.cap--;
  const d=members("USH").concat(members("USS")).filter(x=>!x.P&&x.st==G.home&&relPeek(x)>=-5).sort((a,b)=>relPeek(b)-relPeek(a)).slice(0,6);for(const x of d)remember(x,"ally",+(2.2*cl(1-relPeek(x)/45,.25,1)).toFixed(2),"you hosted the delegation",0);return done(`The delegation came to the mansion: ${d.length} member${d.length==1?"":"s"} of Congress left knowing where you stand.`)}}
