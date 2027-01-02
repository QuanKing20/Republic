"use strict";
// Following a bill all the way (docs/research/following-a-bill.md).
// The machinery for the second chamber, conference and the executive's desk lives in congress.js and office.js. This file tells the player where their bill
// stands and who is in the way, asks the one question a second-chamber chair really asks (will you take my amendment?), and recalls the people when the
// executive signs or vetoes. It never creates people, never draws a random number and never changes a bill by rendering; every field it writes
// (b.fbs, b.fbw, b.fba, b.fbh) is optional, so older saves load unchanged.

const FBOPS=new Set(["fbpress","fbpay","fbnopay","fbwait","fbyes","fbno","fbhy","fbhn","fbpull","fbcarry","fbfight","dkcall","dkword","dkpub","dkcer"]);
const FBL={}; // this quarter's lines per bill, outside saved state
// A bill of the player's that has left its first chamber and has not yet become law or died.
function fbOwn(b){return !!b&&b.sp&&b.sp.id==0&&!b.req&&b.pass&&b.pass[b.org]&&["committee","calendar","conference","exec"].includes(b.st)&&(b.ch!=b.org||b.st=="conference"||b.st=="exec")}
// The executive who will act on it, or null when the player is that executive (the signing desk is theirs then).
function fbExec(b){const f=b.lvl=="F",x=f?G.prs:G.gov;if(!x||G.off==(f?2:1))return null;return x}
// The member most within reach of a Yea: not for it yet, closest to it, with the longest service winning a tie. Pure; ties break on id, never on a random number.
function fbHold(b,ch){try{const bb=bv(b,b.ver[ch]||b.p);let best=null;
 for(const m of members(ch)){if(m.P)continue;const v=vote(m,bb);if(v>.12)continue;const k=[v,m.yrs||0,-m.id];if(!best||k[0]>best.k[0]||k[0]==best.k[0]&&(k[1]>best.k[1]||k[1]==best.k[1]&&k[2]>best.k[2]))best={m,k}}
 return best&&best.m}catch(e){return null}}
// The count a followed bill needs: in the Senate that is the 60 to end a filibuster, unless reconciliation or cloture has settled it.
function fbCount(b,ch){const w=whipN(b,ch),l=lineOf(b,ch,w.need);return Object.assign(w,{need:l.n,t:l.t})}
function fbVotes(b){const r=(b.rc||[]).filter(x=>x.kind!="override"&&b.org&&x.ch==b.org).slice(-1)[0];return r?`${r.y} to ${r.n}`:""}
const fbNm=(m,ch)=>(["SS","USS"].includes(ch)?"Sen. ":"Rep. ")+m.nm;
// The leader's reason in plain words (the game's own numbers stay out of the text).
// A leader who has already answered gives the same answer again until something changes: pressing is offered again only when the answer would be different.
const fbNews=b=>{if(!b.lda)return true;const A=fbAnswer(b);return !!A&&b.lda!=A.k+(A.n||"")};
function fbLead(b,L){if(b.lda&&b.ch!=b.org){const A=fbAnswer(b);if(A&&A.k=="no")return"they are against the bill and told you so.";if(A&&A.n>0)return`they told you it needs ${A.n} more of their own caucus, and will call it up when it has them.`}
 const sc=b.sc||{},ym=sc.ym||0,pct=Math.round(ym*100);
 return(b.idle?"nobody has pressed for it lately, so it sits behind the leader’s own priorities.":b.fv&&b.fv>G.n.q?"the vote is set for next quarter.":b.cal<1?"the bill has only just reached the calendar.":pct>=50?`${pct} percent of the leader’s caucus back it, but other bills came first. Ask for a date.`:ym<.05?`nobody in the leader’s caucus backs it yet${b.sp.p!=G.ld[b.ch].maj?", and you are in the minority party":""}.`:`${pct} percent of the leader’s caucus back it, which is not yet enough for the leader to risk floor time.`)}
function fbLine(b){const o=b.ch,C=cmte(o,b.cm),chair=C&&who(C.chair),car=b.carry&&who(b.carry),first=CHN[b.org],second=CHN[b.ch],votes=fbVotes(b),
 came=`“${b.t}” passed the ${first}${votes?", "+votes:""}.`,carry=car?`${fbNm(car,o)} (${car.p}) is carrying it.${car.P||b.st!="committee"?"":[chDealSay(car),chShared(car)].filter(Boolean).map(t=>" "+t).join("")}`:"Nobody in the other chamber has taken it up yet.";
 if(b.st=="committee"){const ok=chair&&!chair.P&&chairOK(chair,b,0);
  return{short:`in the ${second} ${C?C.nm+" ":""}committee${chair&&!chair.P?`, Chair ${chair.nm} (${chair.p}) ${ok?"willing":"not yet willing"}`:""}`,stage:"the "+second+" committee",head:`Your bill is in the ${second} committee`,mid:chair&&!chair.P&&!ok?chair.id:null,
   body:`${came} It now sits in the ${second}${C?" "+C.nm+" Committee":""}. ${carry}${chair?` Chair ${chair.nm} (${chair.p}) ${chair.P?"is you":ok?"is willing to move it":"is not willing to hear it yet"}.`:""}`,
   talk:chair&&!chair.P&&!ok?`Meet Chair ${chair.nm}`:null}}
 if(b.st=="calendar"){const w=fbCount(b,o),near=w.yf<w.need,h=near?fbHold(b,o):null,L=G.ld[o]&&who(G.ld[o].lead),lead=!fbSet(b)&&L&&!L.P,gap=w.need-w.yf;
  return{short:`waiting for a ${second} vote, ${w.yf} Yea, ${w.t}, ${w.u} undecided${near&&h?`; ${fbNm(h,o)} is ${gap>1?"the closest":"within reach"}`:""}`,stage:"the "+second+" floor",head:`Your bill is waiting for a ${second} vote`,mid:lead?L.id:near&&h?h.id:null,
   body:`${came} ${carry} The ${second} count is ${w.yf} Yea, ${w.nf} Nay, ${w.u} undecided; ${w.t}. ${near?(h?`${fbNm(h,o)} (${h.p}) is ${gap>1?"the closest to a Yea":"the vote within reach"}.`:"Nobody is within reach."):"The bill has the votes."} ${fbSet(b)?"The vote is set for next quarter.":L&&!L.P?`The leader, ${fbNm(L,o)}, has not put it on the schedule: ${fbLead(b,L)}`:""}`,
   talk:lead?`Meet ${fbNm(L,o)}`:near&&h?`Talk to ${fbNm(h,o)}`:null,press:!!lead&&b.ch!=b.org&&fbNews(b)}}
 if(b.st=="conference")return{short:"in conference, the chambers must agree on one text",stage:"conference",head:"The two chambers passed different texts",mid:null,body:`${came} The ${second} amended it, so the two chambers must agree on one text before it can go to the ${b.lvl=="F"?"President":"Governor"}. ${carry}`,talk:null};
 const x=fbExec(b);if(!x)return null;const f=b.lvl=="F",ex=f?"President":"Governor",bb=bv(b,b.fin||b.p),vt=vetoes(x,b,bb);
 return{short:`on the ${ex}’s desk, ${vt?"a veto is expected":"a signature is expected"}`,stage:"the "+ex+"’s desk",head:`Your bill is on the ${ex}’s desk`,mid:null,
  body:`Both chambers passed “${b.t}”. ${ex} ${x.nm} (${x.p}) decides it next quarter and ${vt?"is expected to veto it: the bill sits far from the executive’s own position.":"is expected to sign it."}${car?` ${fbNm(car,oth(b.org))} carried it through the ${CHN[oth(b.org)]}.`:""}`,talk:null}}
function fbTick(){try{if(G.off<0||!G.bills)return;
 for(const i of G.inbox)if(i.st==="open"&&(i.sub==="fb"||i.sub==="fbam"||i.sub==="gut"||i.sub==="fbhold"||i.sub==="fbdoom"||i.sub==="fbdesk"||i.sub==="fbstall"||i.sub==="fbprice")){const b=G.bills.find(x=>x.id===i.bill);if(!b||(i.sub==="fb"?!fbOwn(b):i.sub==="fbam"?b.st!=="committee":i.sub==="gut"?!b.gut:i.sub==="fbhold"?b.st!=="calendar":i.sub==="fbdoom"?!["committee","calendar"].includes(b.st):i.sub==="fbstall"||i.sub==="fbprice"?(b.st!=="calendar"||fbSet(b)):b.st!=="exec")){i.st="expired";i.end=G.n.q;i.res="That stage of the bill is over."}}
 const live=G.bills.filter(fbOwn),many=live.length>1;
 for(const b of live){const L=fbLine(b);if(!L)continue;if(b.st=="calendar"&&L.mid)b.fbh=L.mid;fbHoldAsk(b);fbDoomCheck(b);fbStallCheck(b);fbDeskCheck(b);
  for(const i of G.inbox)if(i.st==="open"&&i.key==="cc"+b.id){i.st="expired";i.end=G.n.q;i.res="The Following card covers this bill."} // one card per stall: the older calendar notice is replaced
  const urgent=G.inbox.some(i=>i.st==="open"&&i.bill===b.id&&["fbstall","fbprice","fbdoom","fbam","gut","fbhold","fbdesk"].includes(i.sub));
  if(urgent){const o=G.inbox.find(i=>i.st==="open"&&i.key==="fb"+b.id);if(o){o.st="expired";o.end=G.n.q;o.res="The card about this bill's problem covers it."}b.fbs=b.st+":"+b.ch}
  FBL[b.id]=L; // read by the digest below; never saved with meaning (rebuilt every quarter)
  if(urgent)continue;
  if(many){const o=G.inbox.find(i=>i.st==="open"&&i.key==="fb"+b.id);if(o){o.st="expired";o.end=G.n.q;o.res="This bill is now in the combined card."}continue}
  const stage=b.st+":"+b.ch,open=G.inbox.find(i=>i.st==="open"&&i.key==="fb"+b.id),opts=fbOpts(b,L);
  if(open){open.t=L.head;open.body=L.body;open.mid=L.mid;open.opts=opts;open.due=G.n.q+2;b.fbs=stage;continue}
  if(G.inbox.some(i=>i.st==="open"&&i.k==="carry"&&i.bill===b.id)&&fbOpts(b,L).every(o=>o.id==="ok"||o.id==="talk"||o.id==="signask"&&G.inbox.some(i=>i.st==="open"&&i.k==="vetow"&&i.bill===b.id)/* the veto warning already asks that */))continue; // who carries it is asked first, on a card that also names the chair; this card follows a quarter later
  if(b.fbs===stage)continue; // dealt with: it returns only when the bill reaches a new stage
  b.fbs=stage;
  post("chair",{key:"fb"+b.id,sub:"fb",tag:"Your bill",mid:L.mid||undefined,bill:b.id,ch:b.ch,pri:8,dl:3,t:L.head,body:L.body,
   why:"The people named here decide what happens to your bill next. You can meet them from the bill’s page in the Chamber.",opts})}
 // Two or more bills in the other chamber share one card, so the desk never fills with one card per bill.
 const dg=G.inbox.find(i=>i.st==="open"&&i.key==="fbd");
 if(!many){if(dg){dg.st="expired";dg.end=G.n.q;dg.res="Only one bill is left in the other chamber."}return}
 const changed=live.some(b=>b.fbs!==b.st+":"+b.ch);live.forEach(b=>{b.fbs=b.st+":"+b.ch});
 const body=live.map(b=>`“${b.t}”: ${FBL[b.id].short}.`).join(" "),opts=[];
 for(const b of live)if(FBL[b.id].mid&&FBL[b.id].talk&&opts.length<3)opts.push({id:"t"+b.id,l:`${FBL[b.id].talk} about “${b.t}”`});
 for(const b of live){const o=fbOpts(b,FBL[b.id]).find(o=>o.id=="signask");if(o&&opts.length<4)opts.push({id:"s"+b.id,l:`Ask the ${b.lvl=="F"?"President":"Governor"} about “${b.t}” (1 slot)`})}
 opts.push({id:"ok",l:"Noted"});
 const head=`${live.length} of your bills are in the other chamber`;
 if(dg){dg.t=head;dg.body=body;dg.opts=opts;dg.due=G.n.q+2;return}
 if(!changed)return;
 post("chair",{key:"fbd",sub:"fbd",tag:"Your bills",pri:8,dl:3,t:head,body,why:"One card follows every bill that has left your chamber. A bill that needs a decision, such as an amendment, gets its own card.",opts})
}catch(e){}}
function fbOpts(b,L){const opts=[];if(L.mid&&L.talk)opts.push({id:"talk",l:L.talk});if(L.press&&L.mid)opts.push({id:"fbpress",l:`Press ${L.talk.replace(/^Meet /,"")} for a vote (1 slot)`});
 const x=fbExec(b);if(x&&["committee","calendar","conference"].includes(b.st)&&vetoes(x,b,bv(b,b.ver[b.ch]||b.p))&&!G.dl.some(d=>d.st=="open"&&d.k=="sign"&&d.bill==b.id)&&!G.inbox.some(i=>i.st==="open"&&i.k==="sign"&&i.bill===b.id))opts.push({id:"signask",l:`Ask ${b.lvl=="F"?"the President":"the Governor"} what it would take (1 slot)`});
 opts.push({id:"ok",l:"Noted"});return opts}
// A bill that is short of a majority on the second chamber's floor, with a member within reach: that member would vote Yea if the bill carried one change.
// The change sends the text back to the first chamber, so it is a real cost, and the player may refuse it. Once per bill; never random.
function fbHoldAsk(b){if(b.st!="calendar"||b.ch==b.org||b.fbq2||G.off<0)return;const o=b.ch,w=fbCount(b,o);if(w.y>=w.need||w.need-w.y>1)return;const h=fbHold(b,o);if(!h)return;
 const P=b.ver[o]||b.p;let best=null;for(const a of amendOpts(b,P)){const Q=a.fn(P);if(vote(h,bv(b,Q))>0){const d=dist(b,P,Q);if(!best||d<best.d)best={a,d}}}
 b.fbq2=1;if(!best)return;
 post("chair",{key:"fh"+b.id,sub:"fbhold",tag:"Your bill",mid:h.id,bill:b.id,ch:o,aid:best.a.id,pri:12,dl:2,t:`${fbNm(h,o)} is the vote you are missing`,
  body:`“${b.t}” has ${w.y} of the ${w.need} ${CHN[o]} votes it needs. ${fbNm(h,o)} (${h.p}) will vote Yea if ${fbWords(b,P,best.a)}. It would go back to the ${CHN[b.org]} for agreement.`,
  why:"A member who is short of a yes can often be won by one concrete change. It costs you the text as you wrote it and sends the bill back across the building; refusing keeps the text and leaves the vote where it is.",
  opts:[{id:"fbhy",l:`Accept the change for ${h.nm}`},{id:"fbhn",l:"Keep my text"},{id:"talk",l:`Talk to ${fbNm(h,o)} first`}]})}
function fbHoldAct(it,oid){const b=G.bills.find(x=>x.id==it.bill);if(!b||b.st!="calendar")return"The bill is no longer waiting for a vote.";
 const h=who(it.mid);if(oid=="fbhn")return"You kept your text. The vote stays where it is.";
 const a=amend(b,it.aid,`${h?fbNm(h,b.ch)+"’s":"A member’s"}`,it.mid);if(!a)return"That change no longer fits the bill.";
 if(h&&!h.P)remember(h,"help",1,"you took their amendment to win their vote",b.id);return`The change is in the text. ${h?fbNm(h,b.ch):"The member"} is now expected to vote Yea, and the ${CHN[b.org]} must agree to the new text.`}

// The chair of the second chamber's committee will report the bill only if it carries an amendment. The player decides; with no decision the staff accepts,
// which is what the committee did before this card existed. Returns "" (go on with the amended text), "hold" (the bill goes on as filed; the committee vote then decides) or "wait".
function fbAmend(b,ch,c,chair,C,need,orig,M){
 if(!(b.sp.id==0&&!b.req&&b.pass&&b.pass[b.org]&&ch!=b.org&&c&&c.names.length&&G.off>=0))return"";
 if(yesN(M,b,c.P)<need)return""; // an amendment that would not win the committee is no offer: the existing markup rules decide
 if(b.fba===1)return"";
 if(b.fba===0)return"hold";
 if(b.fbw==null){b.fbw=G.n.q;if(gutted(b,c.P))b.gx=1;const am=fbAmendOf(b,b.ver[ch]||b.p,c.names[0]),what=am?fbWords(b,b.ver[ch]||b.p,am):c.names[0].replace(/^.*? offered an amendment: /,"").replace(/[.;]+$/,""),who0=c.names[0].replace(/ offered an amendment:.*$/,"");
  post("chair",{key:"fa"+b.id,sub:"fbam",tag:"Your bill",mid:chair.id,bill:b.id,ch,pri:12,dl:1,t:`The ${C.nm} Committee wants an amendment to “${b.t}”`,
   body:`Chair ${chair.nm} (${chair.p}) will not report “${b.t}” as passed: it has ${orig} of the ${need} committee votes it needs. ${who0} would vote for it if ${what}.${gutted(b,c.P)?" That takes out the main point of your bill.":""} If you accept, the ${CHN[b.org]} has to agree to the changed text.${b.carry&&who(b.carry)?` ${fbNm(who(b.carry),ch)} will carry either answer.`:""}`,
   why:"A bill that changes in the second chamber goes back to the first. Holding your text means the committee votes on it as it is, and a committee short of a majority kills it.",
   opts:[{id:"fbyes",l:"Accept the amendment"},{id:"fbno",l:"Hold my text"}]});return"wait"}
 if(G.n.q>b.fbw){b.fba=1;return""}return"wait"}
function fbAmendAct(it,oid){const b=G.bills.find(x=>x.id==it.bill);if(!b)return"That bill is no longer before the committee.";
 const ch=who(it.mid);if(oid=="fbyes"){if(b.gx)b.gc=1;b.fba=1;b.fbd=1;if(ch&&!ch.P)remember(ch,"help",1,"you accepted the amendment they needed",b.id);return"You accepted the amendment. The committee can report the bill next quarter, and the "+CHN[b.org]+" must then agree to the new text."}
 b.fba=0;return"You held your text. The committee votes on the bill as it is."}

// The people behind a bill once the executive has acted: one row for the signing moment (lawOf) and the veto moment (deskMoment).
function fbRow(b){try{if(!b||b.req||!b.sp||b.sp.id!=0||!b.org||!b.pass||!b.pass[b.org])return null;const second=b.ch!=b.org,car=b.carry&&who(b.carry),C=second?cmte(b.ch,b.cm):null,chair=C&&who(C.chair),h=b.fbh&&who(b.fbh),yea=!!(h&&b.rcl&&(b.rcl.y||[]).includes(h.id)),parts=[];
 if(car)parts.push(`${fbNm(car,oth(b.org))} carried it through the ${CHN[oth(b.org)]}`);
 if(chair&&!chair.P&&chair===car){parts.length=0;parts.push(`${fbNm(car,oth(b.org))}, who chairs the ${C.nm} Committee, took it up and carried it through the ${CHN[oth(b.org)]}`)}else if(chair&&!chair.P)parts.push(`Chair ${chair.nm} (${chair.p}) ${b.fba===1?(b.fbd?"moved it with the amendment you accepted":"moved it with the amendment your staff accepted"):"reported it from committee"}`);
 if(h&&!h.P&&yea)parts.push(`${fbNm(h,oth(b.org))} was the vote within reach and voted Yea`);
 return parts.length?["The people behind it:",parts.join("; ")+"."]:null}catch(e){return null}}
// A bill that dies in the second chamber: who carried it there and who stood in the way, added to the "failed" card.
function fbEnd(b,ch){try{if(!b||b.req||!b.sp||b.sp.id!=0||!b.org||ch==b.org||!b.pass||!b.pass[b.org])return"";const car=b.carry&&who(b.carry);if(b.fbfight&&car&&!car.P)remember(car,"help",2,"you kept fighting for the bill to a vote",b.id);const C=cmte(ch,b.cm),chair=C&&who(C.chair),v=fbVotes(b),parts=[];
 parts.push(`It had passed the ${CHN[b.org]}${v?", "+v:""}${car?`, and ${fbNm(car,ch)} (${car.p}) carried it in the ${CHN[ch]}`:""}.`);
 if(b.hist.some(h=>h.ev=="markup"||h.ev=="calendar")&&b.hist.some(h=>h.ev=="passage"&&h.ch==ch))return"";
 if(/Committee/.test(b.why||"")&&chair&&!chair.P){if(car&&car.id==chair.id)parts.splice(0,1,`It had passed the ${CHN[b.org]}${v?", "+v:""}. Chair ${chair.nm} (${chair.p}) carried it, and the ${C.nm} Committee that ${chair.nm} chairs voted it down anyway.`);else parts.push(`Chair ${chair.nm} (${chair.p}) led the ${C.nm} Committee that stopped it.`)}
 else{const h=b.fbh&&who(b.fbh);if(h&&!h.P&&!(car&&car.id===h.id)/* whoever carried the bill was not its missing vote */)parts.push(`${fbNm(h,ch)} (${h.p}) was the vote within reach and did not come.`)}
 return" "+parts.join(" ")}catch(e){return""}}

// An amendment in plain words, finishing the sentence "would vote for it if ...". The provision is named by what it does, never by the editor's label.
function fbWords(b,P,a){try{const sm=h0(),p=a.i!=null?P[a.i]:null,low=t=>t.replace(/^./,c=>c.toLowerCase()),prov=p?`the provision to ${low(D(p,sm,b.lvl==="F"))}`:"";
 const f=/sc\d+:([.\d]+)/.exec(a.id);
 if(a.kind=="scale")return`${prov} were cut to ${f&&+f[1]==.5?"half":"three-quarters"} of its size`;
 if(a.kind=="means")return`${prov} were limited to households earning under $40,000`;
 if(a.kind=="audit")return`${prov} carried audits and anti-fraud enforcement`;
 if(a.kind=="sunset")return`${prov} were run as a two-year pilot`;
 if(a.kind=="delay")return`${prov} were to start a year later`;
 if(a.kind=="strike")return`${prov} were struck from the bill`;
 if(a.kind=="offset")return`it were paid for: ${low(a.d).replace(/\.$/,"")}`;
 if(a.kind=="earmark")return`it carried ${low(a.d).replace(/\.$/,"").replace(" is added for "," for ")}`;
 return low(a.d).replace(/\.$/,"")}catch(e){return String(a.d||"").replace(/\.$/,"")}}
// The amendment the chair's compromise chose: the one whose description ends the offer text.
function fbAmendOf(b,P,name){return amendOpts(b,P).find(a=>name.endsWith(a.d))||null}

// ---- A bill that is headed for a loss: the player is told while something can still be done (once per bill and stage).
// Three honest ways out: pull it and refile (no recorded loss), ask a different member to carry it (a slot; the carrier's standing with the chair is the gate), or let it
// go to the vote and lose on the record (allies remember who kept fighting).
// The objections and the executive's price stand on their own; the Following card and the opposition's whip card step aside. Runs last in the quarter, after the cards that other systems post.
function fbCover(){try{if(G.off<0||!G.bills)return;for(const i of G.inbox)if(i.st==="open"&&/^c[hix]\d+$/.test(i.key||"")&&G.inbox.some(j=>j!==i&&j.st==="open"&&j.bill===i.bill&&(/^(mccarry|mfold|mhear)$/.test(j.sub||"")||(j.key==="cx"+i.bill&&i.key!=="cx"+i.bill)))){i.st="expired";i.end=G.n.q;i.res="Another card about the same stall covers this bill."} /* one card per stall: a way around the chair, or the last-chance notice, covers the plain "will not schedule" and "is waiting" cards */
for(const b of G.bills.filter(fbOwn)){for(const i of G.inbox)if(i.st==="open"&&i.k==="carry"&&i.bill===b.id&&b.carry&&G.n.q>i.q){i.st="expired";i.end=G.n.q;i.res="The carrier has agreed."} /* the choice stays for a quarter, then the Following card carries the name */
 if(!G.inbox.some(i=>i.st==="open"&&i.bill===b.id&&(i.key==="obj"+b.id||i.key==="sg"+b.id)))continue;
 for(const i of G.inbox)if(i.st==="open"&&i.bill===b.id&&(i.key==="fb"+b.id||i.key==="wh"+b.id)){i.st="expired";i.end=G.n.q;i.res="A more specific card covers this bill.";b.fbs=b.st+":"+b.ch}}}catch(e){}}
// What a different carrier would change in the committee, worked out on a copy of the bill's sponsors and put back (pure). Only a carrier who adds votes is offered.
function fbCarrierBest(b){try{const o=b.ch,C=cmte(o,b.cm);if(!C)return null;const M=C.mem.map(who).filter(Boolean),V0=b.ver[o]||b.p,need=Math.floor(M.length/2)+1,base=yesN(M,b,V0),bb=bv(b,V0),c0=b.carry,cos0=b.cos;let best=null;
 const cand=members(o).filter(m=>!m.P&&m.id!=c0&&vote(m,bb)>.05).sort((x,y)=>((C.mem.includes(y.id)?1:0)-(C.mem.includes(x.id)?1:0))||((y.yrs+2*y.amb)-(x.yrs+2*x.amb))||x.id-y.id).slice(0,8);
 for(const m of cand){let n;try{b.carry=m.id;b.cos=(cos0||[]).includes(m.id)?cos0:(cos0||[]).concat([m.id]);n=yesN(M,b,V0)}finally{b.carry=c0;b.cos=cos0}if(n>base&&(!best||n>best.n))best={m,n,of:M.length,need}}
 return best}catch(e){return null}}
// The committee member closest to a Yea who is not one already (for a talk when no carrier would change the count).
function fbWaverer(b){try{const o=b.ch,C=cmte(o,b.cm);if(!C)return null;const bb=bv(b,b.ver[o]||b.p);let best=null;
 for(const id of C.mem){const m=who(id);if(!m||m.P)continue;const v=vote(m,bb);if(v>0||v<-.4)continue;if(!best||v>best.v||v==best.v&&m.id<best.m.id)best={m,v}}return best&&best.m}catch(e){return null}}
function fbDoomCheck(b){if(b.fbq3===b.st+":"+b.ch||G.off<0||b.ch==b.org)return;const o=b.ch;let msg=null;
 if(b.st=="committee"&&b.hn&&!b.fbq5){const C=cmte(o,b.cm),chair=C&&who(C.chair);
  if(chair&&!chair.P&&!chairOK(chair,b,-.3)){b.fbq5=1;
   post("chair",{key:"fz"+b.id,sub:"fbdoom",tag:"Your bill",mid:chair.id,bill:b.id,ch:o,pri:12,dl:2,t:`Chair ${chair.nm} will not take up “${b.t}”`,
    body:`“${b.t}” has passed the ${CHN[b.org]}, but Chair ${chair.nm} (${chair.p}) of the ${CHN[o]} ${C.nm} Committee refuses to bring it to a markup, so the committee never votes. ${b.carry&&who(b.carry)?fbNm(who(b.carry),o)+" is carrying it.":""}`.trim(),
    why:"A chair who refuses to schedule a markup can only be moved by trust or by a change that answers the objection. Meeting the chair is one slot. The bill has already passed one chamber, so it is no longer yours to withdraw, but leaders seldom refuse to set aside a bill that cannot pass. That leaves no recorded loss; waiting lets the session clock decide.",
    opts:[{id:"talk",l:`Meet Chair ${chair.nm} (1 slot)`},{id:"fbpull",l:"Ask the leaders to set it aside and refile next session"},{id:"ok",l:"Wait and see"}]});return true}}
 if(b.st=="committee"){const C=cmte(o,b.cm);if(!C)return;const M=C.mem.map(who).filter(Boolean),need=Math.floor(M.length/2)+1,V0=b.ver[o]||b.p,orig=yesN(M,b,V0);if(orig>=need)return;
  const c=compromise(b,V0,M,need);if(yesN(M,b,c.P)>=need)return; // a winnable amendment is the chair's offer instead
  const chair=who(C.chair);msg={t:`“${b.t}” is headed for a loss in the ${CHN[o]}`,body:`${orig} of the ${M.length} members of the ${CHN[o]} ${C.nm} Committee would vote to report it; ${need} are needed, and no amendment gets it there.${b.carry&&chair&&b.carry===chair.id?` Chair ${chair.nm} (${chair.p}) is carrying it, but the committee will not go along.`:`${chair&&!chair.P?` Chair ${chair.nm} (${chair.p}) is not going to move it.`:""} ${b.carry&&who(b.carry)?fbNm(who(b.carry),o)+" is carrying it.":""}`}`}}
 else if(b.st=="calendar"){const w=fbCount(b,o);if(w.y>=w.need-4)return;msg={t:`“${b.t}” is headed for a loss in the ${CHN[o]}`,body:`The ${CHN[o]} count is ${w.yf} Yea, ${w.nf} Nay, ${w.u} undecided; ${w.t}. ${b.carry&&who(b.carry)?fbNm(who(b.carry),o)+" is carrying it.":""}`}}
 if(!msg)return;b.fbq3=b.st+":"+b.ch;
 const opts=[{id:"fbpull",l:"Ask the leaders to set it aside and refile next session"}];let mid;b.fbalt=null;
 if(b.st=="committee"){const g=fbCarrierBest(b);if(g){b.fbalt=g.m.id;opts.push({id:"fbcarry",l:`Ask ${fbNm(g.m,o)} to carry it instead: ${g.n} of ${g.of} votes, ${g.need} needed (1 slot)`})}
  else{const h=fbWaverer(b);if(h){mid=h.id;opts.push({id:"talk",l:`Talk to ${fbNm(h,o)}, the member closest to a Yea (1 slot)`})}}}
 else{const alt=fbAltCarrier(b);if(alt){b.fbalt=alt.id;opts.push({id:"fbcarry",l:`Ask ${fbNm(alt,o)} to carry it instead (1 slot)`})}}
 opts.push({id:"fbfight",l:"Let it go to the vote and lose on the record"});
 post("chair",{key:"fd"+b.id,sub:"fbdoom",tag:"Your bill",mid,bill:b.id,ch:o,pri:12,dl:2,t:msg.t,body:msg.body.trim(),
  why:"The bill has already passed one chamber, so it is no longer yours to withdraw, but leaders seldom refuse to set aside a bill that is about to lose. There is no recorded loss, and the lessons carry over to the next filing. A different carrier changes who speaks to the chair. Losing on the record costs the bill, but the members who fought beside you remember it.",opts});return true}
// The next-best supporter in the second chamber who is not already carrying it (same ordering as carryPick).
function fbAltCarrier(b){const o=b.ch,bb=bv(b,b.ver[o]||b.p),C=cmte(o,b.cm),onC=m=>!!(C&&C.mem.includes(m.id));
 return members(o).filter(m=>!m.P&&m.id!=b.carry&&vote(m,bb)>.05).sort((x,y)=>(onC(y)-onC(x))||((y.yrs+2*y.amb)-(x.yrs+2*x.amb))||x.id-y.id)[0]||null}
// ---- On the executive's desk: the wait is the player's. Every option costs something and none is certain; the chance is a deterministic roll (hn on bill and executive),
// shifted by the party, the distance from the veto line and what the option asks of people. It can only ever turn a veto into a promise to sign.
function fbDeskChance(b,x,code){const bb=bv(b,b.fin||b.p),line=x.p!=b.sp.p?1.0:1.4,over=Math.max(0,xgap(x,bb)-line),same=x.p==b.sp.p?.2:0;
 const base={dkcall:.3,dkword:.45,dkpub:.2}[code]||0;return Math.max(.05,Math.min(.8,base+same-.25*over))}
const fbOdds=p=>p>=.6?"a good chance":p>=.4?"about even odds":p>=.2?"a long shot":"very unlikely";
function fbDeskCheck(b){if(b.st!="exec"||b.fbq4||G.off<0)return;const x=fbExec(b);if(!x)return;const bb=bv(b,b.fin||b.p),veto=vetoes(x,b,bb)&&!ovSafe(b),f=b.lvl=="F",ex=f?"President":"Governor",opts=[];b.fbq4=1;
 if(!veto){opts.push({id:"dkcer",l:`Invite the ${ex} to sign it with the people who backed it (1 slot)`});opts.push({id:"ok",l:"Noted"});
  return post("chair",{key:"fx"+b.id,sub:"fbdesk",tag:"Your bill",bill:b.id,pri:10,dl:1,t:`The ${ex} is about to sign “${b.t}”`,body:`${ex} ${x.nm} (${x.p}) is expected to sign it next quarter. A signing ceremony is the executive's to give; asking costs a schedule slot and puts you and the people who carried it in the picture.`,why:"Nothing here changes the outcome. It changes who is remembered with the law.",opts})}
 const pc=fbDeskChance(b,x,"dkcall"),pw=fbDeskChance(b,x,"dkword"),pp=fbDeskChance(b,x,"dkpub");
 opts.push({id:"dkcall",l:`Call the ${ex}’s office (1 slot): ${fbOdds(pc)}`});opts.push({id:"dkword",l:`Ask someone the ${ex} trusts to speak for it: ${fbOdds(pw)}`});opts.push({id:"dkpub",l:`Go public and ask for a signature: ${fbOdds(pp)}`});opts.push({id:"ok",l:"Let it go to the desk"});
 post("chair",{key:"fx"+b.id,sub:"fbdesk",tag:"Your bill",bill:b.id,pri:12,dl:1,t:`The ${ex} is expected to veto “${b.t}”`,body:`${ex} ${x.nm} (${x.p}) acts next quarter and is expected to veto it. A veto needs ${ovLab(chs(f)[0])} in each chamber to override, and the count is short. Until then you can try each of these once; each costs something and none is certain.`,why:"A call costs a schedule slot and may be taken as pressure. A word from a colleague the executive trusts costs you a favor with that colleague. Going public costs nothing at first, but an executive pushed in public can dig in.",opts})}
function fbDeskAct(it,oid){const b=G.bills.find(x=>x.id==it.bill);if(!b||b.st!="exec")return"The bill is no longer on the desk.";const x=fbExec(b);if(!x)return"It is your own signature to give.";const f=b.lvl=="F",ex=f?"President":"Governor";
 b.fbdk=b.fbdk||{};if(b.fbdk[oid])return"You already tried that.";b.fbdk[oid]=1;
 if(oid=="dkcer"){if(G.cap<1)return"Your schedule is full this quarter.";G.cap--;pub("press",.3,`You asked the ${ex} to sign ${b.t} with its backers`);const car=b.carry&&who(b.carry);if(car&&!car.P)remember(car,"help",1,`you put them beside the ${ex.toLowerCase()} for ${b.t}`,b.id);return`The ${ex}’s office will set a place for the people who carried the bill.`}
 const p=fbDeskChance(b,x,oid),hit=hn(b.id,x.id*7+oid.length*13+oid.charCodeAt(2))<p,promise=()=>{mkDeal({k:"sign",by:"them",mid:null,exec:b.lvl,bill:b.id,t:`sign ${b.t}`});log(b,b.ch,"sign",`The ${ex} agreed to sign the bill after the player pressed for it.`)};
 if(oid=="dkcall"){if(G.cap<1){delete b.fbdk[oid];return"Your schedule is full this quarter."}G.cap--;
  if(hit){promise();return`The ${ex}’s office listened. ${x.nm} will sign “${b.t}”.`}
  if(hn(b.id,x.id+91)>.85){pub("press",-.4,`The ${ex}’s office said you pressed for a signature on ${b.t}`);return`The ${ex}’s office was polite and unmoved, and word got out that you pressed. It will not help you.`}
  return`The ${ex}’s office was polite and unmoved.`}
 if(oid=="dkword"){const gm=[...members(b.org),...members(oth(b.org))].filter(m=>!m.P&&m.p==x.p&&vote(m,bv(b,b.fin||b.p))>0).sort((a,c)=>(c.yrs||0)-(a.yrs||0)||a.id-c.id)[0];
  if(!gm){delete b.fbdk[oid];return`Nobody in the ${x.p} caucus who voted for the bill is close enough to the ${ex.toLowerCase()} to speak for it.`}
  remember(gm,"help",-1,`you asked them to carry a message to the ${ex.toLowerCase()} about ${b.t}`,b.id);
  if(hit){promise();return`${fbNm(gm,chOf(gm)||b.org)} (${gm.p}) went to ${x.nm}. The ${ex} will sign “${b.t}”, and ${gm.nm} is owed a favor.`}
  return`${fbNm(gm,chOf(gm)||b.org)} went to ${x.nm} and came back with nothing. You owe ${gm.nm} for the try.`}
 if(oid=="dkpub"){if(hit){promise();return`The public pressure worked. ${x.nm} will sign “${b.t}”.`}
  pub("press",-.6,`The ${ex} dug in on ${b.t} after public pressure`);return`${x.nm} did not like being pushed in public and dug in. The veto stands as expected.`}
 return"Noted."}
// the floor vote is already set, by the leader's own schedule or by a date given to the player
const fbSet=b=>!!b.sched||b.fv!=null&&b.fv>G.n.q;
function fbAct(it,oid){if(it.sub=="fbprice")return fbPriceAct(it,oid);if(it.sub=="fb"&&oid=="fbpress")return fbPressAct(it);if(it.sub=="fbam"||it.sub=="fbhold")return it.sub=="fbam"?fbAmendAct(it,oid):fbHoldAct(it,oid);
 if(it.sub=="fbdesk")return fbDeskAct(it,oid);
 if(it.sub=="fbstall")return oid=="fbpress"?fbPressAct(it):"You let it wait. The session clock keeps running.";
 const b=G.bills.find(x=>x.id==it.bill);if(!b||!["committee","calendar"].includes(b.st))return"The bill is no longer waiting in the other chamber.";
 if(oid=="fbpull"){const ch=b.ch;b.st="dead";b.why="The leaders set it aside at your request before a vote; no loss is on the record.";b.end=G.n.q;log(b,ch,"dead","The leaders set the bill aside at the sponsor’s request, so no loss is recorded. It can be refiled next session.");if(typeof learnFrom=="function")learnFrom(b);
  const car=b.carry&&who(b.carry);if(car&&!car.P)remember(car,"note",0,"you had the bill set aside rather than lose it",b.id);return"The leaders set it aside at your request. The record shows no vote, and the hearing record and objections carry over when you refile."}
 if(oid=="fbcarry"){if(G.cap<1)return"Your schedule is full this quarter.";const alt=(b.fbalt&&who(b.fbalt))||fbAltCarrier(b);if(!alt)return"No other member is willing to carry it.";G.cap--;b.carry=alt.id;b.cos=(b.cos||[]).includes(alt.id)?b.cos:(b.cos||[]).concat([alt.id]);
  log(b,b.ch,"carry",`${fbNm(alt,b.ch)} took over carrying the bill in the ${CHN[b.ch]}.`);return`${fbNm(alt,b.ch)} will carry it from here.`}
 if(oid=="fbfight"){b.fbfight=1;return"You let it go to the vote. Whatever the count, the members who fight beside you will remember."}
 return"Noted."}

// A bill with the votes that the other chamber's leader has not scheduled, because nobody is pressing for it: the player can press now or let the session clock run.
function fbStallCheck(b){if(b.st!="calendar"||b.ch==b.org||fbSet(b)||!fbNews(b)||b.fbq6||!(b.idle||b.cal>=1)||G.off<0)return;const o=b.ch,L=G.ld[o]&&who(G.ld[o].lead);if(!L||L.P)return;
 const w=fbCount(b,o);if(w.y<w.need-4)return; // a bill that cannot pass is the loss warning, not this
 b.fbq6=1;
 post("chair",{key:"fs"+b.id,sub:"fbstall",tag:"Your bill",mid:L.id,bill:b.id,ch:o,pri:11,dl:2,t:`${fbNm(L,o)} has not scheduled “${b.t}”`,
  body:`“${b.t}” ${w.y>=w.need?`has the votes (${w.y} Yea, ${w.need} needed)`:`has ${w.y} of the ${w.need} ${CHN[o]} votes it needs`}, but ${fbNm(L,o)} (${L.p}) sets the calendar and has not put it on. Nobody has pressed for it lately. It dies ${dieSay(b,floorLeft(b))}.`,
  why:"A leader schedules the bills that members are asking about. Pressing costs a schedule slot and gets you an answer: a date, what it would take, a price, or a no.",
  opts:[{id:"fbpress",l:`Press ${fbNm(L,o)} for a vote (1 slot)`},{id:"talk",l:`Meet ${fbNm(L,o)} first (1 slot)`},{id:"fbwait",l:"Let it wait"}]})}
// What the other chamber's leader answers when pressed. It reads the same facts schedule() (congress.js) decides on, so the answer is what will happen:
// "date": the leader and half of their caucus are for it, and the vote is set for the end of this quarter (b.ldp, honored by schedule()). "votes": the caucus is short by n; the bill is
// called up the quarter it gets there, with no more pressing (b.ldw). "price": the same, but the bill would pass and this leader trades. "no": the leader is against it. Pure.
function fbAnswer(b){const o=b.ch,ld=G.ld[o],L=ld&&who(ld.lead);if(!L||L.P)return null;const bb=bv(b,b.ver[o]||b.p),M=members(o),maj=M.filter(m=>m.p==ld.maj),yes=maj.filter(m=>!m.P&&vote(m,bb)>0).length,all=M.filter(m=>!m.P&&vote(m,bb)>0).length/Math.max(1,M.length),w=fbCount(b,o),n=Math.ceil(maj.length/2)-yes,
  pet=!!(b.disch||G.act["d"+b.id]&&all>=.5),wait=pet?0:o!="USH"&&all>=.6?Math.max(0,6-(b.cal||0)):null; // the two ways a chamber takes a bill from its leader, as schedule() applies them
 if(b.lref||vote(L,bb)>-.1){if(b.lref||n<=0)return{k:"date",L,w};
  const near=maj.filter(m=>!m.P&&m.id!=L.id&&vote(m,bb)<=0).map(m=>[vote(m,bb),m]).sort((x,y)=>y[0]-x[0]||x[1].id-y[1].id).slice(0,2).map(x=>x[1]),t=typeof chType=="function"?chType(L):"",owe=(G.ob||[]).some(x=>x.st=="open"&&x.db===0&&x.cr===L.id);
  return{pet,wait,k:w.y>=w.need&&!owe&&(t=="dealer"||t=="keeper"&&(L.rel||0)>=0)?"price":"votes",L,w,n,yes,tot:maj.length,near}}
 return{k:"no",L,w,pet,wait}}
// What can still happen without the leader: a petition that has the names, or three fifths of the members once the bill has waited six quarters.
const fbOver=A=>A.pet?"Enough members have signed to take it up anyway, so the vote comes when this quarter ends.":A.wait!=null?`Three fifths of the members back it, so they can call it up without the leader ${A.wait?`after ${nn(A.wait,"more quarter")}`:"when this quarter ends"} if they hold.`:"";
function fbSetVote(b,L){b.ldp=L.id;b.disch=0;delete b.ldw;b.fv=G.n.q+1;const w=fbCount(b,b.ch);log(b,b.ch,"calendar",`${fbNm(L,b.ch)} set a floor vote for ${qlab(b.fv)}. Current count: ${w.yf} Yea, ${w.nf} Nay (${w.u} undecided; ${w.need} needed).`);return qlab(b.fv)}
function fbPressAct(it){const b=G.bills.find(x=>x.id==it.bill);if(!b||b.st!="calendar")return"The bill is no longer waiting for a vote.";if(fbSet(b))return"The vote is already set.";if(G.cap<1)return"Your schedule is full this quarter.";
 const A=fbAnswer(b);if(!A)return"Nobody is setting that calendar right now.";G.cap--;const L=A.L,nm=fbNm(L,b.ch),q=`“${b.t}”`;
 b.idle=0;b.att=Math.max(b.att||0,.45);b.pq=G.n.q;b.lda=A.k+(A.n||"");log(b,b.ch,"press",`The sponsor pressed ${nm} to schedule the bill.`);remember(L,"note",0,"you pressed them to schedule your bill",b.id);
 const count=`${A.w.yf} Yea, ${A.w.nf} Nay, ${A.w.u} undecided; ${A.w.need} needed`;
 if(A.k=="date"){const d=fbSetVote(b,L);return`${nm} gave you a date: the ${CHN[b.ch]} takes up ${q} in ${d}, when this quarter ends. ${A.w.yf>=A.w.need?`It has the votes today: ${count}.`:`It does not have the votes in hand yet: ${count}. Use the quarter to win them.`}`}
 if(A.k=="no"){return`${nm} said no: “I am against it, and I set the calendar.” ${fbOver(A)||`Unless ${L.nm} or the text changes, or ${b.ch=="USH"?"a majority signs a discharge petition":"three fifths of the members come around"}, it dies ${dieSay(b,floorLeft(b))}.`}`}
 b.ldw=L.id;const need=`Only ${A.yes} of the ${A.tot} members of ${L.nm}’s own party there back it. ${A.n==1?"One more":`${A.n} more`} and ${nm} calls it up, without being asked again.${A.near.length?` The closest: ${A.near.map(m=>fbNm(m,b.ch)).join(" and ")}.`:""}${fbOver(A)?" "+fbOver(A):""}`;
 if(A.k=="price"){post("chair",{key:"fp"+b.id,sub:"fbprice",tag:"Your bill",mid:L.id,bill:b.id,ch:b.ch,pri:12,dl:1,t:`${nm} will call up ${q} for a favor`,
   body:`${q} looks likely to pass (${count}), but most of ${L.nm}’s party is not for it. ${nm} will spend that credit if you owe a vote on a bill ${L.nm} brings you later. ${need}`,
   why:"A favor goes on the ledger and is called in later. Keep it and the leader remembers; break it and word gets around. Refusing costs nothing: the leader still calls the bill up if enough of the caucus comes over.",
   opts:[{id:"fbpay",l:"Owe the leader a vote"},{id:"fbnopay",l:"No deal; win over the caucus"},{id:"talk",l:`Meet ${nm} first (1 slot)`}]});return`${nm} named a price: a favor, owed. The offer is on your desk.`}
 return`${nm} told you what it takes. ${need}`}
function fbPriceAct(it,oid){const b=G.bills.find(x=>x.id==it.bill),L=who(it.mid);if(!b||b.st!="calendar"||fbSet(b))return"The bill has moved on. You owe nothing.";
 if(oid!="fbpay")return"You made no promise. The bill waits for the caucus to come around.";
 if(!L||!G.ld[b.ch]||G.ld[b.ch].lead!=L.id)return"The leadership has changed, so the offer is gone. You owe nothing.";
 if(!obMake(L,G.me,b,"vote"))return"You already owe them a favor, and they will not take a second.";
 remember(L,"help",3,`you promised a vote in return for a floor vote on “${b.t}”`,b.id);const d=fbSetVote(b,L);return`${fbNm(L,b.ch)} set the vote for ${d}. You owe ${L.nm} a vote on one of their bills; it is on the ledger.`}
