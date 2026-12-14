"use strict";
// The living world: NPC-to-NPC politics (favors, whipping, feuds), biographies, voting records, and the press.
const PRE=["Maple","River","Oak","Cedar","Lake","Fair","Green","Stone","Pine"],SUF=["ton","field","ville","port","burg","dale","wood","ford"];
const homeTown=m=>PRE[Math.floor(hs(m.id,21)*PRE.length)]+SUF[Math.floor(hs(m.id,22)*SUF.length)];
const chOf=m=>CHALL.find(c=>members(c).includes(m))||"";
const ideoW=v=>v<-.55?"a committed liberal":v<-.2?"a liberal":v<.2?"a moderate":v<.55?"a conservative":"a hard-line conservative";
function traits(m){const t=[];if(m.amb>.7)t.push("openly ambitious");else if(m.amb<.25)t.push("content to stay where they are");if(m.loy>.72)t.push("a dependable party vote");else if(m.loy<.28)t.push("an independent streak leadership resents");if(m.int>.72)t.push("known for keeping their word");else if(m.int<.28)t.push("known for deals that do not always hold");if(m.rsk>.72)t.push("quick to pick a fight");return t.slice(0,2)}
function bioOf(m){const f=isF(m),first=m.nm.split(" ")[0],town=homeTown(m),v=Math.floor(hs(m.id,23)*4),tr=traits(m),sub=f?"She":"He",yr=2027+Math.floor(G.n.q/4)-(m.yrs||0);
 const an=/^[aeiou]/i.test(m.job)?"an":"a",o=[`${first} grew up in ${town} and spent years as ${an} ${m.job} before running for office.`,`${an[0].toUpperCase()+an.slice(1)} ${m.job} from ${town}, ${first} entered politics after a fight over a local ${CATS[m.cat]} decision.`,`${first} is ${an} ${m.job} from ${town} who was recruited to run by neighbors.`,`Before politics, ${first} worked as ${an} ${m.job} in ${town}.`][v];
 return`${o} ${sub} first won office in ${yr} and is ${ideoW(m.ideo)} in the ${FNAME(m.fac)}${tr.length?`, ${tr.join(" and ")}`:""}. ${CATS[m.cat]?`${sub==="She"?"Her":"His"} district cares most about ${CATS[m.cat]}.`:""}`}
function careerOf(m){const out=[],ch=chOf(m),y0=2027+Math.floor(G.n.q/4)-(m.yrs||0);out.push([(y0-2027)*4,`First elected${m.st?" to represent "+m.st:""}`+(m.dist?`, district ${m.dist}`:"")]);
 if(ch){const ld=G.ld[ch];if(ld.lead==m.id)out.push([G.n.q-1,`${CHN[ch]} ${LEADN[ch]}`]);else if(ld.min==m.id)out.push([G.n.q-1,`${CHN[ch]} minority leader`]);for(const c of G.cm[ch||"SH"]||[]){if(c.chair==m.id)out.push([G.n.q-1,`Chairs the ${c.nm} committee`]);else if(c.rank==m.id)out.push([G.n.q-1,`Ranking member, ${c.nm}`]);else if(c.mem.includes(m.id)&&out.length<7)out.push([G.n.q-2,`Sits on ${c.nm}`])}}
 (m.car||[]).forEach(e=>out.push([e.q,e.t]));for(const s of G.sto||[])if(s.mid==m.id&&s.lines&&s.lines[0])out.push([s.q||0,s.lines[0].t]);if(typeof hxLine=="function"){const l=hxLine(m);if(l)out.push([G.n.q,l])}return out.sort((a,b)=>b[0]-a[0]).slice(0,9)}
function chron(m,t){if(!m||m.P)return;m.car=m.car||[];m.car.push({q:G.n.q,t});if(m.car.length>8)m.car.shift()}
// Voting record: rows [quarter, bill id, code, title] with code 1 Yea / 0 Nay / 2 Present / 3 Not Voting (older saves hold 0/1 only). Legislators keep their last 120 roll calls,
// the player keeps 800 (rows carry the bill title because old bills leave the archive); every person also keeps lifetime totals m.vs=[Yeas,Nays,Present,Not Voting].
function recVote(M,b,yes){const pm={};for(const m of M){if(!pm[m.p])pm[m.p]=[0,0];if(m.v===1)pm[m.p][0]++;else if(m.v===0)pm[m.p][1]++}
 for(const m of M){const c=m.v===0||m.v===1||m.v===2||m.v===3?m.v:yes.has(m.id)?1:0,r=m.vr=m.vr||[],vs=m.vs=m.vs||[0,0,0,0];vs[c===1?0:c===0?1:c]++;
  if(m.P){const t=pm[m.p]||[0,0],maj=t[0]>t[1]?1:t[1]>t[0]?0:-1,u=c>1||maj<0?2:c===maj?1:0;m.vu=m.vu||[0,0];if(u<2)m.vu[u?0:1]++;r.push([G.n.q,b.id,c,String(b.t).slice(0,70),u])}else r.push([G.n.q,b.id,c]);
  const cap=m.P?800:120;if(r.length>cap)r.splice(0,r.length-cap)};if(typeof hxVote=="function")hxVote(M)}
function billBy(id){return G.bills.find(b=>b.id==id)||G.done.find(b=>b.id==id)||(G.arch||[]).find(b=>b.id==id)}
function recOf(m){const out=[];for(const [q,id,y,t0,u] of (m.vr||[]).slice().reverse()){const b=billBy(id);if(b)out.push({q,id,y,u,t:b.t,sp:b.sp,own:b.sp.id==m.id,law:b.st=="law",st:b.st});else if(t0)out.push({q,id,y,u,t:t0,sp:null,own:false,law:false,st:"gone"})}return out}
// ---- Alliances, favors, whip operations, feuds
const buzzOf=()=>{G.buzz=G.buzz||[];return G.buzz};
function buzz(k,t,ids){const B=buzzOf();B.unshift({q:G.n.q,k,t,ids:ids||[]});if(B.length>80)B.length=80}
// ---- the favor ledger (NPC to NPC). One record is {c: the member who owes it, d: the member owed, q, bill}. The debt is called
// in when the creditor needs that member's vote, so a favor is a real asset: it flips a member who would otherwise refuse.
// It lapses after four years (politicians forget), and a member who refuses to honor it while it is live has broken a
// commitment: the chamber hears about it, the creditor becomes a rival, and their own word is worth less in future deals.
const FAVAGE=24;
const favDebt=(c,sp)=>(G.fav||[]).find(f=>f.c==c.id&&f.d==sp.id&&f.called==null)||null;
function favPrune(){if(!G.fav)return;for(const f of G.fav)if(f.called!=null&&!G.bills.some(b=>b.id==f.bill)){delete f.called;delete f.bill} // a bill that died never called the vote: the debt is still collectible
 G.fav=G.fav.filter(f=>G.n.q-(f.q||0)<FAVAGE&&f.c!=null&&f.d!=null&&who(f.c)&&who(f.d))}
function favOwed(b,sp,c){G.fav.push({c:c.id,d:sp.id,q:G.n.q,bill:b.id});G.favMade=(G.favMade||0)+1;if(G.fav.length>60)G.fav.shift();
 buzz("deal",`${nm2(sp)} won ${nm2(c)}’s vote for “${b.t}” and now owes a favor in return.`,[sp.id,c.id])}
function favPaid(f,b,sp,c){const i=G.fav.indexOf(f);if(i>=0)G.fav.splice(i,1);c.fv=(c.fv||0)+1;G.favPaid=(G.favPaid||0)+1;mdMark(sp,c,.35,"kept their word on a favor");mdMark(c,sp,.15,"was treated fairly");
 buzz("favor",`${nm2(c)} repays ${nm2(sp)} and backs “${b.t}”.`,[c.id,sp.id])}
// ---- Co-sponsorship obligations (G.ob, optional saved field).
// A member who signs onto a colleague's bill, above all a majority member joining a minority sponsor so the majority shares the credit
// (creditCost, congress.js), spends their name and expects reciprocity: a vote on a bill they sponsor or strongly support. The ledger is used by
// NPC sponsors against each other exactly as it is used against the player. An obligation is collected once, after at least two quarters,
// on a live bill of the creditor in the debtor's chamber. An NPC debtor honors it by committing a vote (and signing on when they like the
// bill); a debtor who refuses breaks their word: the creditor stops trusting them (mdMark, c.wb), their credibility (c.int) falls, and the
// creditor withdraws from the debtor's live bills, which can reopen the credit problem the co-sponsorship had solved. The player's debts
// arrive as an ordinary request in the inbox (sub "trade", it.ob) and are settled by the same roll-call deal machinery as any promise.
function obMake(cr,db,b,kind){if(!cr||cr.P||!b||cr.id==null)return null;G.ob=G.ob||[];const dbid=db&&db.id!=null?db.id:0;if(G.ob.some(o=>o.cr==cr.id&&o.db==dbid&&o.st=="open"))return null;
 const o={id:(G.obId=(G.obId||0)+1),cr:cr.id,db:dbid,q:G.n.q,bill:b.id,kind:kind||"cosponsor",st:"open"};G.ob.push(o);if(G.ob.length>80)G.ob=G.ob.filter(x=>x.st=="open").concat(G.ob.filter(x=>x.st!="open").slice(-30));return o}
function obBreak(o,why){const cr=who(o.cr),db=o.db?who(o.db):G.me;o.st="broken";o.end=G.n.q;if(!cr||!db)return;
 if(o.db&&!db.P){db.wb=(db.wb||0)+1;db.int=cl((db.int||.5)-.07,.05,.95);mdMark(cr,db,-.65,"broke their word after a co-sponsorship");G.favBroken=(G.favBroken||0)+1;chron(cr,`${db.nm} did not return a co-sponsorship`)}
 else{remember(cr,"betray",-6,why||"you did not return their co-sponsorship",o.bill)}
 // durability: the creditor takes their name off the debtor's bills that are still in play
 let n=0;for(const b of G.bills){if(!b.cos||!["committee","calendar"].includes(b.st)||b.sp.id!=o.db||!b.cos.includes(cr.id))continue;b.cos=b.cos.filter(i=>i!=cr.id);n++;log(b,b.ch,"cosp",`${cr.nm} withdrew as a co-sponsor.`)}
 if(n)buzz("deal",`${nm2(cr)} withdraws support from ${o.db?nm2(db):"you"} after a co-sponsorship was not returned.`,[cr.id,o.db||0])}
function obKept(o){const cr=who(o.cr);o.st="kept";o.end=G.n.q;if(!cr)return;const db=o.db?who(o.db):null;if(db&&!db.P){db.kept=(db.kept||0)+1;mdMark(cr,db,.3,"returned a co-sponsorship")}else remember(cr,"help",3,"you returned their co-sponsorship",o.bill)}
function obTick(){G.ob=G.ob||[];
 // 1) NPC sponsors in the minority recruit a majority co-sponsor, the same way the player can
 let made=0;
 for(const b of G.bills){if(made>=2)break;if(b.sp.id<=0||b.req||b.st!="committee"||b.hn||!G.ld[b.ch])continue;const ld=G.ld[b.ch],sp=who(b.sp.id);if(!sp||sp.P||sp.p==ld.maj)continue;
  if((b.cos||[]).some(i=>{const x=who(i);return x&&x.p==ld.maj}))continue;if(hn(b.id,G.n.q+41)>.3)continue;
  const bb=bv(b,b.ver[b.ch]||b.p),pool=members(b.ch).filter(m=>!m.P&&m.p==ld.maj&&m.id!=sp.id&&!G.ob.some(o=>o.cr==m.id&&o.db==sp.id&&o.st=="open")).map(m=>({m,v:V(m,bb)+mdTie(m,sp)[0]*.5})).filter(x=>x.v>.3).sort((a,c)=>c.v-a.v||a.m.id-c.m.id);
  if(!pool.length)continue;const m=pool[0].m;b.cos=(b.cos||[]).concat([m.id]);obMake(m,sp,b,"cosponsor");made++;log(b,b.ch,"cosp",`${m.nm} (${m.p}) signed on as a co-sponsor, sharing the credit with the majority.`)}
 // 2) creditors collect
 let coll=0;
 for(const o of G.ob){if(o.st!="open")continue;if(G.n.q-o.q>24){o.st="lapsed";continue}if(coll>=2||G.n.q-o.q<2+(o.id%3)||o.called!=null)continue;
  const cr=who(o.cr);if(!cr||cr.P){o.st="lapsed";continue}const dbm=o.db?who(o.db):G.me;if(!dbm){o.st="lapsed";continue}
  const b=G.bills.find(x=>!x.req&&x.sp.id!=o.db&&["committee","calendar"].includes(x.st)&&members(x.ch).some(m=>m.id==o.db)&&!(x.cos||[]).includes(o.db)&&!(x.cmt&&x.cmt[o.db])&&(x.sp.id==cr.id||V(cr,bv(x,x.ver[x.ch]||x.p))>.35));
  if(!b)continue;
  if(o.db==0){if(G.off<0)continue;const it=post("ask",{key:"ob"+o.id,mid:cr.id,bill:b.id,ch:b.ch,sub:"trade",ob:o.id,t:`${cr.nm} asks you to return the favor on “${b.t}”`,body:`${cr.nm} (${cr.p}, ${FNAME(cr.fac)}) put their name on your bill and now sponsors “${b.t}” (${b.p.map(p=>D(p,h0(),b.lvl=="F")).join("; ")}). Your own instinct: ${V(G.me,bv(b,b.ver[b.ch]||b.p))>.3?"you like it":V(G.me,bv(b,b.ver[b.ch]||b.p))>-.2?"you are undecided":"you would normally oppose it"}.`,why:`Co-sponsorship is a trade. Promise your vote and ${cr.nm} keeps standing by your bills; refuse and they take their name off them and remember it.`,dl:3,opts:[{id:"yes",l:"Promise your vote"},{id:"no",l:"Decline"}],pri:2});if(it){o.called=G.n.q;coll++}continue}
  const v=V(dbm,bv(b,b.ver[b.ch]||b.p));o.called=G.n.q;coll++;
  // honest members repay unless the bill is far from their views; a low-integrity member is likelier to walk away
  if(v>-.8&&hn(o.db,b.id+G.n.q)<.45+(dbm.int||.5)*.5+(v>0?.1:0)){b.cmt=b.cmt||{};b.cmt[o.db]=1;if(v>.1&&b.cos&&b.cos.length<COSMAX&&!b.cos.includes(o.db))b.cos.push(o.db);obKept(o);buzz("favor",`${nm2(dbm)} returns ${nm2(cr)}’s co-sponsorship and backs “${b.t}”.`,[o.db,cr.id])}
  else obBreak(o)}}
function obSettle(id,ok){const o=(G.ob||[]).find(x=>x.id==id);if(!o||o.st!="open")return;if(ok)obKept(o);else obBreak(o,"you turned down their request after they co-sponsored your bill")}
function favBroken(f,b,sp,c){const i=G.fav.indexOf(f);if(i>=0)G.fav.splice(i,1);c.wb=(c.wb||0)+1;G.favBroken=(G.favBroken||0)+1;mdMark(sp,c,-.65,"broke a promised vote");c.int=cl((c.int||.5)-.07,.05,.95);
 G.fd=G.fd||[];
 if(c.fd==null&&sp.fd==null){c.fd=sp.id;sp.fd=c.id;G.fd.push({a:c.id,b:sp.id,q:G.n.q});
  buzz("broke",`${nm2(c)} refused ${nm2(sp)} a vote on “${b.t}” despite a favor owed. ${nm2(sp)} will not forget it, and colleagues will ask what ${c.nm.split(" ")[0]}’s word is worth.`,[c.id,sp.id]);
  news(`${c.nm} and ${sp.nm} fall out over a broken promise`,`${c.nm} owed ${sp.nm} a favor and voted the other way on “${b.t}”. Neither will work with the other again soon.`)}
 else buzz("broke",`${nm2(c)} refused ${nm2(sp)} a vote on “${b.t}” despite a favor owed.`,[c.id,sp.id]);
 chron(c,`Refused ${sp.nm} a vote despite owing a favor`)}
function allyOf(m,persist=true){if(m.al!=null){const a=who(m.al);if(a&&a!==m&&!a.P&&chOf(a)&&chOf(a)===chOf(m)&&a.p===m.p)return a}const ch=chOf(m);if(!ch)return null;let best=null,bd=9;for(const o of members(ch)){if(o===m||o.P||o.p!=m.p)continue;const d=Math.abs(o.ideo-m.ideo)+(o.fac==m.fac?0:.25)+hs(m.id*7+o.id,3)*.18;if(d<bd){bd=d;best=o}}if(persist){if(best)m.al=best.id;else delete m.al}return best}
function nm2(m){const c=chOf(m);return(c=="SS"||c=="USS"?"Sen. ":"Rep. ")+m.nm}
function platTick(){if(G.off<0||!G.plat||!G.plat.length||G.n.q%4!=3)return;const xl=G.off===1?"S":G.off===2?"F":null,mine=[...G.bills,...G.done].filter(b=>b.sp&&(xl?!!b.req&&b.lvl==xl:b.sp.id==0&&!b.req)&&b.qn!=null&&G.n.q-b.qn<4&&b.p);
 const miss=[];
 for(const c of G.plat){if(mine.some(b=>bx(b).iss.has(c)))pub("platform",.5,`You acted on ${CATS[c]}, as you promised`);else miss.push(c)}
 if(!miss.length)return;
 for(const c of miss)pub("platform",-.6,`You promised to focus on ${CATS[c]} and did nothing this year`);
 const names=miss.map(c=>CATS[c]),one=names.length==1,list=one?names[0]:names.slice(0,-1).join(", ")+" and "+names[names.length-1];
 post("sto",{key:"pl"+miss.join("")+G.n.q,off:G.off,tab:"Draft",t:one?`Your platform on ${list} is slipping`:`Your platform is slipping on ${list}`,body:one?`Voters expected action on ${list} this year. Opponents say your platform was only words.`:`Voters expected action on ${list} this year, and none of those promises produced ${xl?"a proposal":"a bill"}. Opponents say the platform was only words.`,why:`Platform promises are checked each year. ${xl?"Sending the legislature a proposal on":"Filing a bill on"} ${one?"the issue":"any of them"} answers the criticism.`,dl:3,opts:[{id:"go",l:xl?"Send a proposal":"Draft a bill"},{id:"ok",l:"Noted"}],pri:2})}
function worldTick(){if(typeof hxTick=="function")hxTick();if(G.me&&G.me.cit&&G.off>=0&&!G.me.held){G.me.held=1;try{grSworn()}catch(e){}}platTick();try{pwRecord()}catch(e){}cauTick();mdLeadTick();G.fav=G.fav||[];favPrune();obTick();G.apH=G.apH||[];G.apH.push(appr());if(G.apH.length>160)G.apH.shift();
 // 1) NPC bills: sponsors line up undecided colleagues; favors are promised and later repaid
 const act=G.bills.filter(b=>b.sp.id!=0&&!b.req&&(b.st=="committee"||b.st=="calendar")&&members(b.ch).length);let n=0;
 for(const b of act){if(n>=3)break;if(hn(b.id,G.n.q+11)>.38)continue;const sp=who(b.sp.id),M=members(b.ch),P=b.ver[b.ch]||b.p,bb=bv(b,P);if(!sp||sp.P)continue;
  const pool=M.filter(m=>!m.P&&m.id!=sp.id&&!(b.cmt&&b.cmt[m.id])).map(m=>({m,v:V(m,bb)})).filter(x=>x.v<.15&&x.v>-.7).sort((a,c)=>c.v-a.v);if(!pool.length)continue;
  const cand=pool.slice(0,5);
  // a sponsor remembers who owes them: the whip round starts with a debtor when there is one, which is how a favor is collected
  const owing=pool.filter(x=>favDebt(x.m,sp));
  const pick1=owing.length&&hs(b.id,G.n.q+3)<.7?owing[0]:cand[Math.floor(hs(b.id,G.n.q)*cand.length)],c=pick1.m,close=(c.p==sp.p?.25:-.15)+(c.fac==sp.fac?.2:0)+(b.ag!=null?.3-.18*Math.abs(posOf(c)[b.ag]-posOf(sp)[b.ag]):0)+(c.al==sp.id||sp.al==c.id?.3:0)+(c.int-.5)*.1+mdTie(c,sp)[0];
  const debt=favDebt(c,sp),willing=hs(c.id,b.id+G.n.q)<.45+close;
  if(willing||(debt&&hs(c.id,b.id+G.n.q+5)<.88)){b.cmt=b.cmt||{};b.cmt[c.id]=1;n++;if(debt)favPaid(debt,b,sp,c);else favOwed(b,sp,c)}
   else if(debt&&hs(c.id,b.id+G.n.q+9)<.55)favBroken(debt,b,sp,c)}
// (the ledger is pruned each quarter: an unused favor lapses after four years, so old debts stop mattering)
 // 1b) creditors collect: a favor is a vote the creditor can call in when their own bill needs it. The roll call decides
 // whether the debtor honors the debt (favSettle), so a member who takes the favor and votes Nay has broken their word.
 let coll=0;
 for(const f of (G.fav||[]).slice()){if(coll>=2)break;if(G.n.q-(f.q||0)<2||f.called!=null)continue;
  const cr=who(f.d),db=who(f.c);if(!cr||!db||cr.P||db.P)continue;
  // the creditor collects on a bill they are carrying or one they strongly support, in the debtor's own chamber
  const b=G.bills.find(x=>!x.req&&(x.st=="committee"||x.st=="calendar")&&members(x.ch).includes(db)&&!(x.cmt&&x.cmt[db.id])&&(x.sp.id==cr.id||V(cr,bv(x,x.ver[x.ch]||x.p))>.25));
  if(!b)continue;
  const v=V(db,bv(b,b.ver[b.ch]||b.p));if(v>.1||v<-.8)continue;
  if(hs(db.id,b.id+G.n.q+13)>.8)continue;
  b.cmt=b.cmt||{};b.cmt[db.id]=1;f.called=G.n.q;f.bill=b.id;coll++;
  buzz("favor",`${nm2(cr)} calls in a favor from ${nm2(db)} on “${b.t}”.`,[cr.id,db.id])}
 // 2) the opposition whips against your bills
 for(const b of G.bills){if(b.sp.id!=0||b.req||!["committee","calendar"].includes(b.st)||(b.wq&&G.n.q-b.wq<2))continue;const M=members(b.ch),bb=bv(b,b.ver[b.ch]||b.p),opp=M.filter(m=>!m.P&&m.p!=G.me.p&&m.loy>.5).map(m=>({m,v:V(m,bb)})).sort((a,c)=>a.v-c.v)[0];
  if(!opp||opp.v>-.2||hs(b.id,G.n.q+31)>.34)continue;const tgt=M.filter(m=>!m.P&&!(b.cmt&&b.cmt[m.id])&&m.p!=G.me.p&&m.loy<.7).map(m=>({m,v:V(m,bb)})).filter(x=>x.v>-.5&&x.v<.5).sort((a,c)=>Math.abs(a.v)-Math.abs(c.v))[0];
  if(!tgt)continue;b.wq=G.n.q;b.cmt=b.cmt||{};b.cmt[tgt.m.id]=-1;buzz("whip",`${nm2(opp.m)} is working against “${b.t}” and has pressed ${nm2(tgt.m)} to vote against it.`,[opp.m.id,tgt.m.id]);
  // one open item per bill: further pressure on the same bill is added to it (a count and the newest target), not posted again
  const open=G.inbox.find(x=>x.k=="sto"&&x.key=="wh"+b.id&&x.st=="open");
  if(open){open.n=(open.n||1)+1;open.mid=tgt.m.id;open.t=`The opposition is whipping against “${b.t}”`;open.body=`${open.n} colleagues have now been pressed to vote against it. The latest is ${tgt.m.nm}, who heard from ${opp.m.nm} (${opp.m.p}) that a Yea vote on your bill will be remembered by the caucus and is now leaning against it.`;open.due=Math.max(open.due,G.n.q+2)}
  else if(!G.inbox.some(x=>x.k=="sto"&&x.key=="wh"+b.id&&G.n.q-x.q<8))post("sto",{key:"wh"+b.id,bill:b.id,mid:tgt.m.id,n:1,t:`${opp.m.nm} is whipping against “${b.t}”`,body:`${opp.m.nm} (${opp.m.p}) has told ${tgt.m.nm} that a Yea vote on your bill will be remembered by the caucus. ${tgt.m.nm} is now leaning against it.`,why:"A promise to oppose counts against you until you answer it. Talking to them takes a slot in your schedule unless they already trust you; it tells you what it would take.",dl:2,opts:[{id:"talk",l:`Talk to ${tgt.m.nm}`},{id:"go",l:"Open the bill"},{id:"ok",l:"Noted"}],pri:3})}
 // 3) feuds between rival members; they last and cost each other votes
 G.fd=G.fd||[];G.fd=G.fd.filter(f=>G.n.q-f.q<12&&who(f.a)&&who(f.b));
 if(G.fd.length<3&&hs(G.n.q,77)<.22){const ch=CHALL[Math.floor(hs(G.n.q,78)*4)];const M=members(ch).filter(m=>!m.P&&m.amb>.55&&m.fd==null);const a=M[Math.floor(hs(G.n.q,79)*M.length)];
  if(a){const rv=mdRival(a),b2=rv?rv.o:M.filter(o=>o!==a&&o.fac!=a.fac&&(o.p!=a.p||Math.abs(o.ideo-a.ideo)>.35)).sort((x,y)=>hs(x.id,G.n.q)-hs(y.id,G.n.q))[0];
   if(b2){a.fd=b2.id;b2.fd=a.id;G.fd.push({a:a.id,b:b2.id,q:G.n.q});mdMark(a,b2,-.5,"a public feud");mdMark(b2,a,-.5,"a public feud");chron(a,`Feud with ${b2.nm}`);chron(b2,`Feud with ${a.nm}`);buzz("feud",`${nm2(a)} and ${nm2(b2)} are feuding over ${CATS[a.cat]}. Expect them to vote against each other’s bills.`,[a.id,b2.id]);
    news(`${a.nm} and ${b2.nm} clash`,`The ${CHN[ch]} members, ${a.p==b2.p?"both "+a.p+" but of rival wings":a.p+" and "+b2.p}, are in a public feud over ${CATS[a.cat]}. Colleagues say it is now personal.`)}}}
 for(const m of CHALL.flatMap(members))if(m.fd!=null&&!G.fd.some(f=>f.a==m.id||f.b==m.id))m.fd=null}
// ---- the press: three outlets cover the same events differently
const OUT={led:{n:"The Capitol Ledger",s:"Independent · Since the first session",c:"var(--br)",lean:0},her:{n:"Commonwealth Herald",s:"Progressive daily",c:"var(--D)",lean:-1},dis:{n:"The Free Dispatch",s:"Conservative weekly",c:"var(--R)",lean:1}};
function nkind(x){const h=x.h;return/Federal law|State law|adopts/.test(h)?"law":/dies|vetoed/.test(h)?"fail":/Ethics|resigns|cleared|scandal/i.test(h)?"scandal":/Hurricane|Wildfire|Flood|Tornado/.test(h)?"disaster":/elections|wins|ousts|challenges|switches|clash/.test(h)?"politics":/budget|in review|working/.test(h)?"econ":"misc"}
function framed(x,o){const k=nkind(x),l=OUT[o].lean,pt=(x.b.match(/\((D|R)\)/)||x.h.match(/\((D|R)\)/)||[])[1]||(/Democratic/.test(x.b)?"D":/Republican/.test(x.b)?"R":""),side=pt=="D"?-1:pt=="R"?1:0;
 if(!l||k=="disaster"||k=="misc")return{h:x.h,d:""};
 const ally=side==l,foe=side==-l;
 const T={law:[ally?"Lawmakers deliver: ":foe?"Critics warn as ":"",ally?" — a win for voters.":foe?" — opponents promise a fight.":""],fail:[foe?"Setback: ":ally?"Stalled again: ":"","" ],scandal:[ally?"Questions mount: ":foe?"Smear or substance? ":"",""],politics:[ally?"Momentum: ":"",""],econ:["",l<0?" Workers feel it first.":" Taxpayers are watching."]}[k]||["",""];
 return{h:T[0]+x.h,d:T[1]}}
function pressOf(o){const seen=new Set(),arr=G.news.filter(x=>{const k=JSON.stringify([x.h,x.b]);if(seen.has(k))return false;seen.add(k);return true}).map(x=>({...x,k:nkind(x)})),pri={law:5,scandal:5,politics:4,fail:4,econ:3,disaster:4,misc:1};
 const sc=x=>(pri[x.k]||1)+(x.h.includes(G.home)||x.b.includes(G.home)?3:0)+(x.h.includes(G.me.nm)||x.b.includes(G.me.nm)?4:0)-(/ adopts:/.test(x.h)&&!x.h.startsWith(G.home)?3:0),lead=arr.slice(0,14).sort((a,b)=>sc(b)-sc(a))[0];return{lead,rest:arr.filter(x=>x!==lead).slice(0,9)}}
function actorOf(x){const s=x.h+" "+x.b,names=[];for(const c of CHALL)for(const m of members(c))if(m.nm.length>5&&s.includes(m.nm)){names.push(m);if(names.length>1)break}if(names.length)return names[0];return null}
function opinion(o,lead){const a=appr(),h0_=h0(),mood=G.n.mood,l=OUT[o].lean;const t=G.off<0?"the political field open to challengers":a>58?"approval high":a<42?"approval falling":"opinion divided";
 const e=h0_.u>6?"unemployment is a worry":h0_.u<4.2?"jobs are plentiful":"the economy is steady";
 if(lead){const kind=nkind(lead),takes={
 law:["The next test is how the law affects public services and working households.","The next test is whether the law’s costs are justified and its obligations enforceable.","Enactment is only one milestone; implementation, legal challenges and measured outcomes matter."],
 fail:["Those who expected help from the proposal will want to know what lawmakers try next.","A defeated proposal is an opportunity to reconsider its costs and scope.","The outcome leaves open whether a narrower compromise could command a majority."],
 scandal:["Public office requires accountability even when it is politically inconvenient.","The same evidentiary standard should apply regardless of party.","Distinguish established findings from allegations as the investigation proceeds."],
 politics:["Look beyond the personalities to what their choices mean for public services and voters.","The campaign should be judged on its record and the commitments it can afford to keep.","Watch which coalitions form and what their participants ask for in return."],
 disaster:["The first concern is whether households can recover and basic services are restored.","Emergency resources should reach those affected without losing fiscal oversight.","Recovery and the effectiveness of public decisions will be the next developments to track."],
 econ:["The household impact matters as much as national aggregates.","Revenue, borrowing costs and the durability of growth matter alongside the headline.","Compare the latest figures with prior quarters and separate observed changes from policy claims."]};
 if(takes[kind])return `On today’s lead: “${lead.h}”. ${takes[kind][l<0?0:l>0?1:2]} ${kind==="econ"?sn(G.home)+" unemployment is "+f1(h0_.u)+"%.":""}`.trim();
 }
 return l<0?`Working families will judge ${G.home}’s leaders on whether ${e}. With ${t}, the question is who gets the benefit of the doubt.`:l>0?`The budget office keeps score even when politicians do not. ${e[0].toUpperCase()+e.slice(1)}. With ${t}, the bills now moving will show who is serious about spending.`:`${e[0].toUpperCase()+e.slice(1)}. With ${t}, the next session will test whether the parties can still cut deals.`}

// ---- caucuses (M11): persistent coalitions of members who share a concern. Their chairs read bills and the caucus backs or opposes them; members follow, loyal members more than free agents.
// The stance is stored on the bill (b.cau) and enters every member's vote through V() as an explainable "caucus" term.
const cauUp=s=>s[0].toUpperCase()+s.slice(1);
function cauTick(){G.cau=G.cau||[];const ch=pch(),q=G.n.q;if(!ch)return;const M=members(ch),ids=new Set(M.map(m=>m.id));
 for(const c of G.cau){c.mem=c.mem.filter(id=>ids.has(id));if(!ids.has(c.lead)){const L=M.filter(m=>!m.P&&c.mem.includes(m.id)).sort((a,b)=>(b.yrs+3*b.amb)-(a.yrs+3*a.amb))[0];if(L){c.lead=L.id;chron(L,`Became chair of the ${c.nm}`);buzz("caucus",`${nm2(L)} takes over the ${c.nm}.`,[L.id])}}}
 G.cau=G.cau.filter(c=>c.mem.filter(id=>id).length>=3&&ids.has(c.lead));
 if(q>=4&&q%4==2&&G.cau.length<4){const cnt={};M.forEach(m=>{if(!m.P&&m.cat)(cnt[m.cat]=cnt[m.cat]||[]).push(m)});
  const ks=Object.keys(cnt).filter(k=>cnt[k].length>=4&&!G.cau.some(c=>c.k==k)).sort((a,b)=>cnt[b].length-cnt[a].length||(a<b?-1:1));
  if(ks.length&&hn(q,91)<.7){const k=ks[0],set=cnt[k].slice().sort((a,b)=>(b.yrs+3*b.amb)-(a.yrs+3*a.amb)||a.id-b.id).slice(0,9),L=set[0],bip=new Set(set.map(m=>m.p)).size>1;
   const c={id:(G.cid=(G.cid||0)+1),k,nm:`${cauUp(CATS[k])} Caucus`,lead:L.id,mem:set.map(m=>m.id),q,bip};G.cau.push(c);
   set.forEach(m=>chron(m,m===L?`Founded the ${c.nm}`:`Joined the ${c.nm}`));buzz("caucus",`${nm2(L)} founds the ${c.nm}, ${bip?"a bipartisan group of":"made up of"} ${set.length} members who share a concern for ${CATS[k]}.`,[L.id]);
   news(`${c.nm} formed in the ${CHN[ch]}`,`${L.nm} (${L.p}) and ${set.length-1} colleagues${bip?" from both parties":""} will push ${CATS[k]} bills and tell the chamber which ones the caucus backs.`)}}
 cauEval(ch)}
// the chair reads each live bill on the caucus's subject; stance +1 backs, -1 opposes, 0 neutral. Re-read every quarter so an amendment can win the caucus over.
function cauEval(ch){for(const c of G.cau){const L=who(c.lead);if(!L)continue;for(const b of G.bills){if(b.ch!=ch||b.req||!["committee","calendar","floor"].includes(b.st))continue;const P=b.ver[b.ch]||b.p,bb=bv(b,P);if(!bx(bb).iss.has(c.k))continue;
  const v=V(L,bb),s=v>.25?1:v<-.3?-1:0,old=(b.cau&&b.cau[c.id])||0;if(s==old)continue;b.cau=b.cau||{};b.cau[c.id]=s;
  const t=`the ${c.nm} ${s>0?"now backs":s<0?"now opposes":"has withdrawn its position on"} “${b.t}”`;buzz("caucus",`${cauUp(t)}.`,[L.id]);if(b.sp.id==0){digest(`${cauUp(t)}.`);pub("press",s*.2,`The ${c.nm} ${s>0?"backed":"opposed"} your bill`)}}}}
function cauVote(M,b,yes){const me=M.find(m=>m.P);if(!me||me.v>1||!b.cau)return;const y=me.v===1;for(const c of G.cau||[]){const s=b.cau[c.id];if(!s||!c.mem.includes(0))continue;const L=who(c.lead);if(!L||L.P)continue;const ok=y==(s>0);remember(L,ok?"help":"slight",ok?1.5:-3,ok?`you stood with the ${c.nm} on “${b.t}”`:`you voted against the ${c.nm} on “${b.t}”`,b.id);if(!ok)pub("lead",-.3,`You broke with the ${c.nm}`)}}
function cauJoin(id){const c=(G.cau||[]).find(x=>x.id==id),L=c&&who(c.lead);if(!c||!L||c.mem.includes(0))return;if(G.cap<1){msg="Your schedule is full this quarter.";return render()}
 if(L.rel<0||(L.p!=G.me.p&&L.rel<8&&!(G.plat||[]).includes(c.k))){remember(L,"note",-.5,"you asked to join their caucus before earning their trust",0);msg=`${L.nm} says the caucus is not ready to take you yet; work with its members first.`;return render()}
 G.cap--;c.mem.push(0);remember(L,"help",2,`you joined their ${c.nm}`,0);pub("lead",.4,`You joined the ${c.nm}`);msg=`You joined the ${c.nm}. Its members will lean toward your ${CATS[c.k]} bills, and ${L.nm} will expect you to stand with the caucus on its priorities.`;render()}
function cauLeave(id){const c=(G.cau||[]).find(x=>x.id==id),L=c&&who(c.lead);if(!c||!c.mem.includes(0))return;c.mem=c.mem.filter(x=>x);if(L&&!L.P)remember(L,"slight",-2,`you left the ${c.nm}`,0);msg=`You left the ${c.nm}.`;render()}

// ---- Per-official political history (experiment HXS; kept in this file so the shipped index.html is unchanged)
// Per-official political history (experiment switch HXS, not saved: 0 = off, 1 = on).
// Optional field `hx` on a non-player official, created lazily, never at load, with no random numbers:
//   ap = tenure approval estimate (0-100), vn/ab/pb = votes cast, missed and cast against the party majority (decayed, so the record stays
//   bounded and recent), s = quarters in which an ethics probe opened (at most 3). Laws carried come from the almanac (npcLaws), promises
//   kept or broken from `kept`/`wb`; nothing is stored twice. Approval moves toward a target built from the conditions the official governs
//   under, the fit with the district, laws, attendance, promises and any open probe, and it is what the electoral and profile text reads.
const HXD=.97; // per-quarter decay of vote counts (half-life about 23 quarters)
const hxOn=()=>typeof HXS!="undefined"&&HXS===1;
function hxOf(m,make){if(!m||m.P)return null;if(!m.hx&&make)m.hx={ap:50,pf:0,vn:0,ab:0,pb:0,s:[],on:0,q0:G.n.q};return m.hx||null}
// Two numbers. `ap` is the tenure approval a voter would report: it includes the economy under the official's party and the fit with the
// district. `pf` is conduct only (laws, probe, attendance, promises, breaking with the party where the district leans the other way, in points): the election model already prices the economy, the tide and
// ideology fit as their own terms, so only `pf` may enter a race or the same fact would be counted twice.
function hxParts(m,fed){const pp=fed?G.n.pp:(G.gov&&G.gov.p),mood=fed?G.n.mood||0:((G.S[G.home]||{}).mood||0),h=m.hx;
 const econ=pp?(m.p===pp?1:-1)*cl(mood,-1,1)*8:0,dist=Math.abs(cl(-(m.dl||0)/40,-1,1)-(m.ideo||0)),fit=cl(8*(.6-dist),-8,8),
  laws=3*cl((typeof npcLaws=="function"?npcLaws()[m.id]:0)||0,0,2),sc=m.sc?-15:0,rate=h.vn>3?h.ab/h.vn:0,att=-cl(rate*30,0,6),
  pr=1.5*Math.min(3,m.kept||0)-2*Math.min(3,m.wb||0),opp=(m.p=="D")===((m.dl||0)<0),br=h.vn>8?h.pb/h.vn:.1,bk=cl(8*(br-.1),-2,3)*(opp?1:-.5);
 return{ap:cl(50+econ+fit+laws+sc+att+pr+bk,5,95),pf:(laws+sc+att+pr+bk)/10}}
function hxTick(){if(!hxOn()||!G.me)return;for(const ch of["SH","SS","USH","USS"]){const M=members(ch),fed=FEDQ(ch);if(!M)continue;
  for(const m of M){if(!m||m.P)continue;const h=hxOf(m,true);h.vn*=HXD;h.ab*=HXD;h.pb*=HXD;
   if(m.sc&&!h.on){h.on=1;h.s.push(G.n.q);if(h.s.length>3)h.s.shift()}else if(!m.sc)h.on=0;
   const P=hxParts(m,fed);h.ap=+(h.ap+.15*(P.ap-h.ap)).toFixed(1);h.pf=+(h.pf+.25*(P.pf-h.pf)).toFixed(2);h.vn=+h.vn.toFixed(2);h.ab=+h.ab.toFixed(2);h.pb=+h.pb.toFixed(2)}}}
// a roll call: attendance and breaks with the party majority (Present counts as attending; Not Voting as missed)
function hxVote(M){if(!hxOn())return;const pm={};for(const m of M){if(!pm[m.p])pm[m.p]=[0,0];if(m.v===1)pm[m.p][0]++;else if(m.v===0)pm[m.p][1]++}
 for(const m of M){if(m.P)continue;const h=hxOf(m,true);h.vn++;if(m.v===3)h.ab++;else if(m.v===0||m.v===1){const t=pm[m.p]||[0,0],maj=t[0]>t[1]?1:t[1]>t[0]?0:-1;if(maj>=0&&m.v!==maj)h.pb++}}}
// conduct as electoral points for the official: +/-2, with an open probe taken out for an incumbent (mdVuln already counts it)
function hxRec(m,inc){const h=hxOf(m,false);if(!h)return null;let v=h.pf||0;if(inc&&m.sc)v+=1.5;return +cl(v,-2,2).toFixed(2)}
function hxFav(c){if(!hxOn()||!c||c.P||!c.hx)return 0;return Math.round((c.hx.ap-50)/5)}
// plain-language summary for a profile; empty until there is something to say
function hxLine(m){const h=hxOf(m,false);if(!h||G.n.q-h.q0<4)return"";const bits=[`Tenure approval about ${Math.round(h.ap)}%`];
 if(h.vn>8)bits.push(`missed ${Math.round(100*h.ab/h.vn)}% of recent votes, broke with the party on ${Math.round(100*h.pb/h.vn)}%`);
 const L=Math.round(((typeof npcLaws=="function"?npcLaws()[m.id]:0)||0)*10)/10;if(L>=.5)bits.push("carried recent legislation");
 if(m.wb)bits.push(`broke their word ${m.wb===1?"once":m.wb+" times"}`);if(h.s.length)bits.push(`an ethics probe opened in ${qlab(h.s[h.s.length-1])}`);
 return bits.join("; ")+"."}

// ---- Distinct personal behaviour (experiment switch PRS, not saved: 0 off, 1 on). The traits every official already has (ambition, loyalty,
// integrity, ideology) and a fixed personal habit, `hn(id)`, now show up in conduct that the record keeps: how often they miss a roll call,
// how often a Nay becomes Present, and who backs them. Averages are unchanged; nobody is fixed by one trait, because each rate mixes the habit
// with a trait and each endorsement source mixes two traits. No random numbers: all draws are hashes of id and quarter.
const prsOn=()=>typeof PRS!="undefined"&&(PRS===1||PRS===2);
// PRS=2 is a placebo for paired experiments: the same distributions drawn with different hashes, so the world is perturbed exactly as much but no systematic effect is intended
const prsSalt=()=>typeof PRS!="undefined"&&PRS===2?1000:0;
// absence: a personal habit times ambition (campaigning, travelling); a close vote still brings everyone in (the caller's rate)
function prsAbs(m){if(!prsOn())return 1;return(.3+1.4*hn(m.id,555+prsSalt()))*(.6+.8*(prsSalt()?hn(m.id,557):m.amb==null?.5:m.amb))}
// Present instead of Nay: more common for moderates, who are least at ease with a flat no
function prsPres(m){if(!prsOn())return 1;return .4+1.2*(1-Math.min(1,Math.abs(m.ideo||0)))*(.5+hn(m.id,556+prsSalt()))}
// endorsements as points: the party establishment (loyalty, and the weight of a leadership or chair role) and independent validators
// (integrity, and a record of working across the aisle: the break rate in the ledger). Each source is bounded; the sum is +/-2.
function prsEnd(c){if(!prsOn()||!c||c.P)return 0;const pl=prsSalt()?hn(c.id,601):c.loy==null?.5:c.loy,pi=prsSalt()?hn(c.id,602):c.int==null?.5:c.int,est=((pl-.5)*2)*.8+(prsSalt()?0:prsRole(c)),h=c.hx,ind=((pi-.5)*2)*.7+(h&&h.vn>8?cl((h.pb/h.vn-.1)*6,-.4,.6):0);return+cl(est+ind,-2,2).toFixed(2)}
function prsRole(c){try{const ch=chOf(c);if(!ch)return 0;const ld=G.ld&&G.ld[ch];if(ld&&(ld.lead==c.id||ld.min==c.id))return .6;for(const k of G.cm[ch]||[])if(k.chair==c.id||k.rank==c.id)return .3}catch(e){}return 0}

// Personal attendance and Present votes are applied after the chamber's ballots are cast, using the same hashes as the flat rates in
// ballots() (congress.js is left untouched): an official whose personal rate is lower than the flat rate is brought back, one whose rate is
// higher is marked absent. The flat rate is the neutral case, so with PRS off nothing changes.
const _ballotsFlat=ballots;
ballots=function(M,bb,b){const yes=_ballotsFlat(M,bb,b);if(!prsOn()||!b._bl)return yes;const L=b._bl,n=M.length,close=Math.abs(2*yes.size-n)<=Math.max(4,n*.06),rate=close?.008:.03,drop=(a,id)=>{const i=a.indexOf(id);if(i>=0)a.splice(i,1)};
 for(const m of M){if(m.P)continue;const u=hn(m.id*1.37,b.id*5+G.n.q),u2=hn(m.id*.71,b.id*7+G.n.q),f=prsAbs(m),g=prsPres(m);
  if(m.v===3&&u>=rate*f){const v=vote(m,bb)>0?1:0;drop(L.nv,m.id);m.v=v;if(v){yes.add(m.id);L.y.push(m.id)}else L.n.push(m.id)}
  else if(m.v!==3&&u<rate*f){drop(L.y,m.id);drop(L.n,m.id);drop(L.p,m.id);yes.delete(m.id);L.nv.push(m.id);m.v=3}
  if(m.v===2&&u2>=.012*g){drop(L.p,m.id);m.v=0;L.n.push(m.id)}else if(m.v===0&&u>=rate*f&&u2<.012*g){drop(L.n,m.id);m.v=2;L.p.push(m.id)}}
 return yes};
