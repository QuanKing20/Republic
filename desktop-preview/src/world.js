"use strict";
// The living world: NPC-to-NPC politics (favors, whipping, feuds), biographies, voting records, and the press.
const PRE=["Maple","River","Oak","Cedar","Lake","Fair","Green","Stone","Pine"],SUF=["ton","field","ville","port","burg","dale","wood","ford"];
const homeTown=m=>PRE[Math.floor(hs(m.id,21)*PRE.length)]+SUF[Math.floor(hs(m.id,22)*SUF.length)];
const chOf=m=>CHALL.find(c=>members(c).includes(m))||"";
const ideoW=v=>v<-.55?"a committed liberal":v<-.2?"a liberal":v<.2?"a moderate":v<.55?"a conservative":"a hard-line conservative";
// how someone deals is for the player to find out; once it is known (chKnown, character.js) the biography says it
const BIOK={keeper:"known for keeping their word",dealer:"known for never giving a vote away",fighter:"quick to pick a fight",loyalist:"a dependable party vote",climber:"openly ambitious",crusader:"here for one cause above all",homebody:"happiest close to home"};
function traits(m){return chKnown(m)?[heT(m,BIOK[chType(m)])]:[]}
// (Years served go up in the last quarter of a year, so a year in progress is counted from the quarter after: without that the year of the first win moved back by one every fourth quarter.)
// The year of the first win. Years in office count only years served, so the first year is kept (m.fw) when somebody leaves; careers saved before that read the gap from the record.
// Full years somebody has served, for the page only. The stored count (m.yrs) starts in the year of the first win and turns over at the November election, but the game swears winners in the January after,
// so printed as it stands it read a year or two high for everybody in office when the career began. Whatever ranks people (leaders, committees, polls, term limits) keeps the stored count, so older careers play on the same.
// leaving: the count when the term being served runs out in January. Somebody already gone is counted to the year they left.
// A governor and a President serve by the term, which the stored count never followed: their years come from the day they took the office, or from the last election before the career began.
function execYrs(m){const k=m===G.gov?"gov":m===G.prs?"pres":"";if(!k||m.out)return null;const e=(m.car||[]).filter(x=>new RegExp("^Became "+(k=="gov"?"governor":"president")).test(x.t||"")).slice(-1)[0];if(e)return Math.max(0,Math.floor((G.n.q-e.q-(e.q%4==3?1:0))/4));
 let y=2026;while(y>2018&&!(k=="pres"?y%4==0:govUpC(G.home,y)))y--;return Math.max(0,careerYear()-y-1)}
function servedYrs(m,leaving){const x=m&&!m.P&&typeof G!=="undefined"&&G&&execYrs(m);if(Number.isFinite(x))return x+(leaving?1:0);const y=Math.floor(m&&m.yrs||0);return m&&m.fw!=null&&!m.jlv&&!m.ent?Math.max(0,Math.min(y,(m.out?2027+Math.floor(m.out.q/4):careerYear())-m.fw-(leaving||m.out?0:1))):y}
const servedSay=(m,leaving)=>{const n=servedYrs(m,leaving);return n?`${n} year${n==1?"":"s"}`:"first year"};
// The newspapers read this sentence back (pressfacts.js, pressdesk.js), so it keeps its shape: "a 6-year member", "an 8-year member".
// Years in the seat they hold: somebody who came up from local office served fewer years here than in public life.
const servedHere=m=>{const n=servedYrs(m,1);return m&&m.mv!=null?Math.min(n,Math.max(0,Y0()-m.mv)):n};
const servedMem=m=>{const n=Math.max(1,servedHere(m));return`${/^(?:8|11$|18$)/.test(n)?"an":"a"} ${n}-year member`};
function firstYr(m){if(m.fw!=null)return m.fw;let y=2027+Math.floor(((m.out?m.out.q:G.n.q)+(m.out||chOf(m)?1:0))/4)-(m.yrs||0),out=null;for(const e of m.car||[]){if(/^(?:Lost the .+ seat to|Retired from the|Term-limited out of the|Resigned from the|Gave up the|Left the) /.test(e.t||""))out=e.q;else if(out!=null&&/^Comeback: won /.test(e.t||"")){y-=Math.floor((e.q+1)/4)-Math.floor((out+1)/4);out=null}}return y}
function bioOf(m){if(isJudge(m))return judgeBio(m);if(typeof apptd==="function"&&apptd(m))return apptBio(m);const f=isF(m),first=m.nm.split(" ")[0],tr=traits(m),sub=f?"She":"He",yr=firstYr(m);
 const o=lvBio(m);
 const gone=!!m.out;return`${o} ${sub} ${lifeFirst(m,yr)} and ${gone?"was":"is"} ${ideoW(m.ideo)} ${FNAME(m.fac)==="Independent"?"and an independent":"in the "+FNAME(m.fac)}${tr.length?`, ${tr.join(" and ")}`:""}. ${CATS[m.cat]?`${sub==="She"?"Her":"His"} district ${gone?"cared":"cares"} most about ${CATS[m.cat]}.`:""}`}
// Came into this game's chambers with earlier service behind them: the record opens with that office, not with the seat they won later.
function localFirst(m,y0){const c=m.car||[];if(m.P||c.length>=8)return false;const e=c.find(x=>/^(?:Elected to|Took the|Moved up|Comeback|Lost the|Retired|Left)/.test(x.t||""));return!!e&&/^(?:Elected to|Took the)/.test(e.t)&&y0<2027+Math.floor(e.q/4)}
function careerOf(m){if(isJudge(m))return[[m.apt.q,(m.apt.by==="the voters"?`Elected to the ${CTN(m.jlv)}`:jSeated(m).replace(/^was /,"").replace(/ in \d{4}(?= by|$)/,"")).replace(/^./,c=>c.toUpperCase())]].concat((m.car||[]).filter(c=>c.q>0&&!/^Appointed to the/.test(c.t)).map(c=>[c.q,c.t]));const out=[],ch=chOf(m),y0=firstYr(m),ap=typeof apptd==="function"&&apptd(m);if(m.P&&G.me.cit&&!G.me.held)out.push([0,`Began public life as ${G.me.cit==2?"a community organizer":"a private citizen"}${G.home?" in "+sn(G.home):""}`]);else if(!lifeNever(m)&&(!ap||m.yrs))out.push([(y0-2027)*4,ap?"Entered government service":lifeAppt(m)?"Entered public life":localFirst(m,y0)?"First won local office":`First elected${m.st?" to represent "+m.st:""}`+(m.dist&&!localFirst(m,y0)?`, district ${m.dist}`:"")]);
 if(ch){const ld=G.ld[ch];if(ld.lead==m.id)out.push([G.n.q,`${CHN[ch]} ${LEADN[ch]}`]);else if(ld.min==m.id)out.push([G.n.q,`${CHN[ch]} minority leader`]);for(const c of G.cm[ch||"SH"]||[]){if(c.chair==m.id)out.push([G.n.q,`Chairs the ${c.nm} committee`]);else if(c.rank==m.id)out.push([G.n.q,`Ranking member, ${c.nm}`]);else if(c.mem.includes(m.id)&&out.length<7)out.push([G.n.q,`Sits on the ${c.nm} Committee`])}}
 {const seen=new Set();(m.car||[]).forEach(e=>{const t=String(e.t||"");if(/^Chair .* held up “/.test(t)){if(seen.has(t))return;seen.add(t)}/* careers saved before 2026-12-28 hold the same line up to six times */out.push([e.q,e.t])})}for(const s of G.sto||[])if(s.mid==m.id&&s.lines&&s.lines[0])out.push([s.q||0,s.lines[0].t]);return out.sort((a,b)=>b[0]-a[0]).slice(0,9)}
function chron(m,t){if(!m||m.P)return;m.car=m.car||[];m.car.push({q:G.n.q,t});if(m.car.length>8)m.car.shift()}
// Voting record: rows [quarter, bill id, code, title] with code 1 Yea / 0 Nay / 2 Present / 3 Not Voting (older saves hold 0/1 only). Legislators keep their last 120 roll calls,
// the player keeps 800 (rows carry the bill title because old bills leave the archive); every person also keeps lifetime totals m.vs=[Yeas,Nays,Present,Not Voting].
function recVote(M,b,yes){const pm={};for(const m of M){if(!pm[m.p])pm[m.p]=[0,0];if(m.v===1)pm[m.p][0]++;else if(m.v===0)pm[m.p][1]++}
 const sd=p=>pm[p]&&pm[p][0]!==pm[p][1]?pm[p][0]>pm[p][1]:null,pl=sd("D")!=null&&sd("R")!=null&&sd("D")!==sd("R")?{D:sd("D"),R:sd("R")}:null; // a party-line vote: most Democrats on one side, most Republicans on the other
 for(const m of M){const c=m.v===0||m.v===1||m.v===2||m.v===3?m.v:yes.has(m.id)?1:0,r=m.vr=m.vr||[],vs=m.vs=m.vs||[0,0,0,0];vs[c===1?0:c===0?1:c]++;if(pl&&!m.P&&c<2&&(m.p==="D"||m.p==="R")){const z=m.pb=m.pb||[0,0];z[1]++;if((c===1)!==(pl[m.p]))z[0]++}
  if(m.P){const t=pm[m.p]||[0,0],maj=t[0]>t[1]?1:t[1]>t[0]?0:-1,u=c>1||maj<0?2:c===maj?1:0;m.vu=m.vu||[0,0];if(u<2)m.vu[u?0:1]++;r.push([G.n.q,b.id,c,String(b.t).slice(0,70),u])}else r.push([G.n.q,b.id,c]);
  const cap=m.P?800:120;if(r.length>cap)r.splice(0,r.length-cap)}}
function billBy(id){return G.bills.find(b=>b.id==id)||G.done.find(b=>b.id==id)||(G.arch||[]).find(b=>b.id==id)}
function recOf(m){
 const votes=m.vr||[],out=[];
 // Build a local index only for longer records. Keep the first match in docket order.
 // Never retain bill references across a new quarter or a save reload.
 let lookup;
 if(votes.length>=160){
  lookup=new Map();
  for(const list of [G.bills,G.done,G.arch||[]])for(const b of list){
   const key=String(b.id);if(!lookup.has(key))lookup.set(key,b);
  }
 }
 for(let i=votes.length-1;i>=0;i--){
  const [q,id,y,t0,u]=votes[i],b=lookup?lookup.get(String(id)):billBy(id);
  if(b)out.push({q,id,y,u,t:b.t,sp:b.sp,own:b.sp.id==m.id,law:b.st=="law",st:b.st});
  else if(t0)out.push({q,id,y,u,t:t0,sp:null,own:false,law:false,st:"gone"});
 }
 return out;
}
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
// The sponsor receives the commitment and owes the supporting colleague the return favor.
function favOwed(b,sp,c,why){G.fav.push({c:sp.id,d:c.id,q:G.n.q,bill:b.id});G.favMade=(G.favMade||0)+1;if(G.fav.length>60)G.fav.shift();
 buzz("deal",`${[`${nm2(sp)} won ${nm2(c)}’s vote for “${b.t}” and now owes a favor in return.`,`${nm2(c)} will vote for “${b.t}”, and ${nm2(sp)} owes a favor for it.`,`${nm2(sp)} got ${nm2(c)} on “${b.t}” by promising a favor later.`][Math.floor(hn(c.id+sp.id,b.id)*3)%3]}${why?` ${why}`:""}`,[sp.id,c.id])}
// a promise given on the merits: nothing is owed for it
function gaveWord(b,sp,c){G.wordN=(G.wordN||0)+1;const k=Math.floor(hn(c.id,b.id)*3)%3,own=chType(c)=="keeper";
 buzz("deal",own?[`${nm2(c)} read “${b.t}”, asked ${nm2(sp)} two questions and promised a vote. Nothing is owed for it.`,`${nm2(c)} will vote for ${nm2(sp)}’s “${b.t}” and turned down a favor in return.`,`${nm2(sp)} has ${nm2(c)}’s word on “${b.t}”. ${nm2(c)} does not take favors for votes.`][k]
  :[`${nm2(sp)} asked ${nm2(c)} for a vote on “${b.t}” and offered nothing but the bill. It was enough.`,`${nm2(c)} will vote for “${b.t}”. ${nm2(sp)} made the case and made no promises.`,`${nm2(sp)} does not trade votes, and won ${nm2(c)} over to “${b.t}” without one.`][k],[sp.id,c.id])}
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
function obMake(cr,db,b,kind){if(!cr||cr.P||cr.out?.how==="died"||db?.out?.how==="died"||!b||cr.id==null)return null;G.ob=G.ob||[];const dbid=db&&db.id!=null?db.id:0;if(G.ob.some(o=>o.cr==cr.id&&o.db==dbid&&o.st=="open"))return null;
 const o={id:(G.obId=(G.obId||0)+1),cr:cr.id,db:dbid,q:G.n.q,bill:b.id,kind:kind||"cosponsor",st:"open"};G.ob.push(o);if(G.ob.length>80)G.ob=G.ob.filter(x=>x.st=="open").concat(G.ob.filter(x=>x.st!="open").slice(-30));return o}
function obBreak(o,why){const cr=who(o.cr),db=o.db?who(o.db):G.me;o.st="broken";o.end=G.n.q;if(!cr||!db)return;
 if(o.db&&!db.P){db.wb=(db.wb||0)+1;db.int=cl((db.int||.5)-.07,.05,.95);mdMark(cr,db,-.65,"broke their word after a co-sponsorship");G.favBroken=(G.favBroken||0)+1;chron(cr,`${db.nm} did not return a co-sponsorship`)}
 else{remember(cr,"betray",-6,o.kind=="vote"?"you did not return the favor you owed them":why||"you did not return their co-sponsorship",o.bill)}
 // durability: the creditor takes their name off the debtor's bills that are still in play
 let n=0;for(const b of G.bills){if(!b.cos||!["committee","calendar"].includes(b.st)||b.sp.id!=o.db||!b.cos.includes(cr.id))continue;b.cos=b.cos.filter(i=>i!=cr.id);n++;log(b,b.ch,"cosp",`${cr.nm} withdrew as a co-sponsor.`)}
 if(n)buzz("deal",`${nm2(cr)} withdraws support from ${o.db?nm2(db):"you"} after a co-sponsorship was not returned.`,[cr.id,o.db||0])}
function obKept(o){const cr=who(o.cr);o.st="kept";o.end=G.n.q;if(!cr)return;const db=o.db?who(o.db):null;if(db&&!db.P){db.kept=(db.kept||0)+1;mdMark(cr,db,.3,"returned a co-sponsorship")}else remember(cr,"help",3,o.kind=="vote"?"you paid back the favor you owed them":"you returned their co-sponsorship",o.bill)}
function obTick(){G.ob=G.ob||[];
 // Historical people remain resolvable by who(), but death ends unfulfilled personal debts.
 for(const o of G.ob){if(o.st!=="open")continue;const cr=who(o.cr),db=o.db?who(o.db):G.me;
  if(cr?.out?.how!=="died"&&db?.out?.how!=="died")continue;
  o.st="lapsed";o.end=G.n.q;
  for(const it of G.inbox||[])if(it.st==="open"&&it.k==="ask"&&it.sub==="trade"&&it.ob===o.id){
   it.st="done";it.end=G.n.q;it.res="The co-sponsorship obligation ended because a participant died.";
  }
 }
 // 1) NPC sponsors in the minority recruit a majority co-sponsor, the same way the player can
 let made=0;
 for(const b of G.bills){if(made>=2)break;if(b.sp.id<=0||b.req||b.st!="committee"||b.hn||!G.ld[b.ch]||(b.cos||[]).length>=COSMAX)continue;const ld=G.ld[b.ch],sp=who(b.sp.id);if(!sp||sp.P||sp.out?.how==="died"||sp.p==ld.maj)continue;
  if((b.cos||[]).some(i=>{const x=who(i);return x&&x.p==ld.maj}))continue;if(hn(b.id,G.n.q+41)>.3)continue;
  const bb=bv(b,b.ver[b.ch]||b.p),pool=members(b.ch).filter(m=>!m.P&&m.p==ld.maj&&m.id!=sp.id&&!G.ob.some(o=>o.cr==m.id&&o.db==sp.id&&o.st=="open")).map(m=>({m,v:V(m,bb)+mdTie(m,sp)[0]*.5})).filter(x=>x.v>.3).sort((a,c)=>c.v-a.v||a.m.id-c.m.id);
  if(!pool.length)continue;const m=pool[0].m;b.cos=(b.cos||[]).concat([m.id]);obMake(m,sp,b,"cosponsor");made++;log(b,b.ch,"cosp",`${m.nm} (${m.p}) signed on as a co-sponsor, sharing the credit with the majority.`)}
 // 2) creditors collect
 let coll=0;
 for(const o of G.ob){if(o.st!="open")continue;if(G.n.q-o.q>24){o.st="lapsed";continue}if(coll>=2||G.n.q-o.q<2+(o.id%3)||o.called!=null)continue;
  const cr=who(o.cr);if(!cr||cr.P){o.st="lapsed";continue}const dbm=o.db?who(o.db):G.me;if(!dbm){o.st="lapsed";continue}
  const b=G.bills.find(x=>!x.req&&x.sp.id!=o.db&&["committee","calendar"].includes(x.st)&&members(x.ch).some(m=>m.id==o.db)&&!(x.cos||[]).includes(o.db)&&!(x.cmt&&x.cmt[o.db])&&!(o.db==0&&(G.dl||[]).some(d=>d.by=="me"&&d.bill==x.id&&d.st=="open"))&&(x.sp.id==cr.id||V(cr,bv(x,x.ver[x.ch]||x.p))>.35));
  if(!b)continue;
  if(o.db==0){if(G.off<0)continue;const it=post("ask",{key:"ob"+o.id,mid:cr.id,bill:b.id,ch:b.ch,sub:"trade",ob:o.id,t:`${cr.nm} asks you to return the favor on “${b.t}”`,body:`${cr.nm} (${cr.p}, ${FNAME(cr.fac)}) ${o.kind=="vote"?"did you a favor on a bill of yours":"put their name on your bill"} and now ${b.sp.id===cr.id?"sponsors":"supports"} “${b.t}” (${b.p.map(p=>D(p,h0(),b.lvl=="F")).join("; ")}). Your own instinct: ${V(G.me,bv(b,b.ver[b.ch]||b.p))>.3?"you like it":V(G.me,bv(b,b.ver[b.ch]||b.p))>-.2?"you are undecided":"you would normally oppose it"}.`,why:`${o.kind=="vote"?"You owe them one.":"Co-sponsorship is a trade."} Promise your vote and ${cr.nm} keeps standing by your bills; refuse and they take their name off them and remember it.`,dl:3,opts:[{id:"yes",l:"Promise your vote"},{id:"no",l:"Decline"}],pri:2});if(it){o.called=G.n.q;coll++}continue}
  const v=V(dbm,bv(b,b.ver[b.ch]||b.p));o.called=G.n.q;coll++;
  // honest members repay unless the bill is far from their views; a low-integrity member is likelier to walk away
  if(v>-.8&&hn(o.db,b.id+G.n.q)<.45+(dbm.int||.5)*.5+(v>0?.1:0)){b.cmt=b.cmt||{};b.cmt[o.db]=1;if(v>.1&&b.cos&&b.cos.length<COSMAX&&!b.cos.includes(o.db))b.cos.push(o.db);obKept(o);buzz("favor",`${nm2(dbm)} returns ${nm2(cr)}’s co-sponsorship and backs “${b.t}”.`,[o.db,cr.id])}
  else obBreak(o)}}
function obSettle(id,ok){const o=(G.ob||[]).find(x=>x.id==id);if(!o||o.st!="open")return;if(ok)obKept(o);else obBreak(o,"you turned down their request after they co-sponsored your bill")}
function favBroken(f,b,sp,c){const i=G.fav.indexOf(f);if(i>=0)G.fav.splice(i,1);c.wb=(c.wb||0)+1;G.favBroken=(G.favBroken||0)+1;mdMark(sp,c,-.65,"broke a promised vote");c.int=cl((c.int||.5)-.07,.05,.95);
 G.fd=G.fd||[];
 if(c.fd==null&&sp.fd==null){c.fd=sp.id;sp.fd=c.id;G.fd.push({a:c.id,b:sp.id,q:G.n.q});
  buzz("broke",`${nm2(c)} refused ${nm2(sp)} a vote on “${b.t}” despite a favor owed. ${nm2(sp)} will not forget it, and colleagues will ask what ${c.nm.split(" ")[0]}’s word is worth.`,[c.id,sp.id]);
  news(`${c.nm} and ${sp.nm} fall out over a broken promise`,`${c.nm} owed ${sp.nm} a favor and voted the other way on “${b.t}”. Neither will work with the other again soon.`,undefined,c)}
 else buzz("broke",`${nm2(c)} refused ${nm2(sp)} a vote on “${b.t}” despite a favor owed.`,[c.id,sp.id]);
 chron(c,`Refused ${sp.nm} a vote despite owing a favor`)}
function allyOf(m,persist=true){if(m.al!=null){const a=who(m.al);if(a&&a!==m&&!a.P&&chOf(a)&&chOf(a)===chOf(m)&&a.p===m.p)return a}const ch=chOf(m);if(!ch)return null;let best=null,bd=9;for(const o of members(ch)){if(o===m||o.P||o.p!=m.p)continue;const d=Math.abs(o.ideo-m.ideo)+(o.fac==m.fac?0:.25)+hs(m.id*7+o.id,3)*.18;if(d<bd){bd=d;best=o}}if(persist){if(best)m.al=best.id;else delete m.al}return best}
function nm2(m){const c=chOf(m);return(c=="SS"||c=="USS"?"Sen. ":"Rep. ")+m.nm}
// procTick resolves votes and signatures before the Q4 check. Players file after it,
// so last Q4's filings count now, whereas last Q4's decisions already counted.
function platformActions(){
 const mine=[];
 const now=G.n.q,xl=G.off===1?"S":G.off===2?"F":null,issues=new Set();
 const count=P=>{for(const c of bx({p:P}).iss)issues.add(c)};
 for(const b of [...G.bills,...G.done]){
  if(!b.sp||!b.p||!(xl?b.req&&b.lvl===xl:b.sp.id===0&&!b.req))continue;
  if(Number.isInteger(b.qn)&&b.qn>=0&&b.qn>=now-4&&b.qn<now){mine.push(b);count(b.p)}
  for(const h of b.hist||[]){
   if(h.ev!=="law"&&h.ev!=="passage")continue;
   const q=billEventQuarter(h);
   if(q==null||q<=now-4||q>now||b.qn!=null&&q<b.qn)continue;
   const chamber=b.ver&&b.ver[h.ch||b.ch];
   count(h.ev==="law"?(b.fin||chamber||b.p):(chamber||b.p));
  }
 }
 return {acted:issues,mine,xl};
}
// A pledge to a group names its own date. Until that date nobody can say the promise on that issue was broken.
const platDue=c=>(G.dl||[]).some(d=>d.k==="pledge"&&d.by==="me"&&d.st==="open"&&d.iss===c&&d.due>=G.n.q);
// Has a bill of the player's own on the issue become law? Then the yearly card may not call the promise unanswered: it says how long ago the player last acted.
// A law on this issue that the player wrote or, from an executive office, asked for.
const ownLawOn=c=>[...G.bills,...G.done,...(G.arch||[])].some(b=>b&&b.sp&&(b.sp.id===0||b.req)&&b.p&&(b.hist||[]).some(h=>h.ev==="law")&&bx({p:b.fin||b.p}).iss.has(c));
const platLaw=c=>G.off!==1&&G.off!==2&&[...G.bills,...G.done,...(G.arch||[])].some(b=>b&&b.sp&&b.sp.id===0&&!b.req&&b.p&&(b.hist||[]).some(h=>h.ev==="law")&&bx({p:b.fin||b.p}).iss.has(c));
function platTick(){if(G.off<0||!G.plat||!G.plat.length||G.n.q%4!=3)return;const {acted,mine,xl}=platformActions(),did=mine.length;
 const miss=[];
 G.pls=G.pls||{};for(const c of Object.keys(G.pls))if(!G.plat.map(String).includes(c))delete G.pls[c];for(const c of G.plat){if(acted.has(c)||xl&&adrKept({l:xl,k:c,q:G.n.q-3})/* an executive also acts by order and by signature: the same test the annual address uses, so the two never contradict each other */){delete G.pls[c];pub("platform",.5,`You acted on ${CATS[c]}, as you promised`)}else if(!platDue(c)){miss.push(c);G.pls[c]=(G.pls[c]||0)+1}}
 if(!miss.length)return;
 for(const c of miss)pub("platform",-.6,`You promised to focus on ${CATS[c]} and did nothing this year`);
 const run=Math.max(...miss.map(c=>G.pls[c]||1)),names=miss.filter(c=>(G.pls[c]||1)==run)/* only the promises that waited that long */.map(c=>CATS[c]),one=names.length==1,list=one?names[0]:names.slice(0,-1).join(", ")+" and "+names[names.length-1];
 if(run>3&&run%2)return;
 // A first missed year with other bills filed is only a press line; the desk card is for a year with nothing filed, or for a promise left unanswered a second year.
 if(run<2&&mine.length)return;const yrs=run>10?String(run):["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten"][run]||run,kind=xl?"proposal":"bill",other=did?`You did file ${did===1?"one "+kind:did+" "+kind+"s"} this year, but none on ${one?"it":"those issues"}.`:`You filed no ${kind}s of any kind this year.`;
 post("sto",{key:"pl"+miss.join("")+G.n.q,off:G.off,tab:"Draft",t:run<2?(one?`Your platform on ${list} is slipping`:`Your platform is slipping on ${list}`):run==2?`A second year without action on ${list}`:`Opponents are running against your record on ${list}`,body:run<2?(one?`Voters expected action on ${list} this year, and you filed no ${kind}s at all. Opponents say your platform was only words.`:`Voters expected action on ${list} this year, and none of those promises produced ${xl?"a proposal":"a bill"}. Opponents say the platform was only words.`):`${run==2?"Another year has passed":yrs+" years have passed"} ${miss.some(c=>(G.pls[c]||1)==run&&platLaw(c))?`since you last acted on your ${one?"promise":"promises"} on ${list}`:`with ${one?"your promise on "+list:"your promises on "+list} unanswered`}. ${other} ${run==2?"Local columnists have started to notice.":run==3?"Challengers now quote the platform back to you.":"The promise has become a line in your opponents’ speeches."}`,why:`Platform promises are checked each year. ${xl?"Sending the legislature a proposal on":"Filing a bill on"} ${one?"the issue":"any of them"} answers the criticism.`,dl:3,opts:[{id:"go",l:xl?"Send a proposal":"Draft a bill"},{id:"ok",l:"Noted"}],pri:2})}
function worldTick(){try{vpEnsure();presExit()}catch(e){}try{ltEnsure();govExit()}catch(e){}try{econAppr()}catch(e){}if(G.me&&G.me.cit&&G.off>=0&&!G.me.held){G.me.held=1;try{grSworn()}catch(e){}}platTick();try{pwRecord()}catch(e){}cauTick();mdLeadTick();G.fav=G.fav||[];favPrune();obTick();homeHDset();G.apH=G.apH||[];G.apH.push(appr());if(!pwJob()){(G.apO=G.apO||[]).push(G.n.q);/* optional: quarters without an office, which nobody rates (cpRecordH) */if(G.apO.length>160)G.apO.shift()}if(G.apH.length>160)G.apH.shift();
 // 1) NPC bills: sponsors line up undecided colleagues; favors are promised and later repaid
 const act=G.bills.filter(b=>b.sp.id!=0&&!b.req&&(b.st=="committee"||b.st=="calendar")&&members(b.ch).length);let n=0;
 for(const b of act){if(n>=3)break;if(hn(b.id,G.n.q+11)>.38)continue;const sp=who(b.sp.id),M=members(b.ch),P=b.ver[b.ch]||b.p,bb=bv(b,P);if(!sp||sp.P)continue;
  const pool=M.filter(m=>!m.P&&m.id!=sp.id&&!(b.cmt&&b.cmt[m.id])).map(m=>({m,v:V(m,bb)})).filter(x=>x.v<.15&&x.v>-.7).sort((a,c)=>c.v-a.v);if(!pool.length)continue;
  const cand=pool.slice(0,5);
  // a sponsor remembers who owes them: the whip round starts with a debtor when there is one, which is how a favor is collected
  const owing=pool.filter(x=>favDebt(x.m,sp));
  const deal=chType(sp)!="keeper"&&hs(b.id,G.n.q+17)<.45?pool.slice(0,12).find(x=>chType(x.m)=="dealer"):null, // everyone knows whose vote can be had for a favor
   pick1=owing.length&&hs(b.id,G.n.q+3)<.7?owing[0]:deal||cand[Math.floor(hs(b.id,G.n.q)*cand.length)],c=pick1.m,close=(c.p==sp.p?.25:-.15)+(c.fac==sp.fac?.2:0)+(b.ag!=null?.3-.18*Math.abs(posOf(c)[b.ag]-posOf(sp)[b.ag]):0)+(c.al==sp.id||sp.al==c.id?.3:0)+(c.int-.5)*.1+mdTie(c,sp)[0];
  const debt=favDebt(c,sp),dw=dlWill(c,sp,b),merits=chType(c)=="keeper"||chType(sp)=="keeper", // someone who keeps their word neither sells a vote nor buys one: the bill has to be close to the other's own view
   willing=(!merits||pick1.v>-.2&&chType(c)!="dealer")&&hs(c.id,b.id+G.n.q)<.45+close+dw[0];
  if(willing||(debt&&hs(c.id,b.id+G.n.q+5)<dlHonor(c,b))){b.cmt=b.cmt||{};b.cmt[c.id]=1;n++;if(debt){debt.called=G.n.q;debt.bill=b.id;buzz("favor",`${nm2(sp)} calls in a favor from ${nm2(c)} on “${b.t}”.`,[sp.id,c.id])}else if(merits)gaveWord(b,sp,c);else favOwed(b,sp,c,dw[1])}
   else if(debt&&chType(c)!="keeper"&&hs(c.id,b.id+G.n.q+9)<.55)favBroken(debt,b,sp,c)}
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
  if(hs(db.id,b.id+G.n.q+13)>(chType(cr)=="dealer"?.95:.75))continue;
  b.cmt=b.cmt||{};b.cmt[db.id]=1;f.called=G.n.q;f.bill=b.id;coll++;
  buzz("favor",`${nm2(cr)} calls in a favor from ${nm2(db)} on “${b.t}”.`,[cr.id,db.id])}
 // 2) the opposition whips against your bills
 for(const b of G.bills){if(b.sp.id!=0||b.req||!["committee","calendar"].includes(b.st)||(b.wq&&G.n.q-b.wq<2))continue;const M=members(b.ch),bb=bv(b,b.ver[b.ch]||b.p),opp=M.filter(m=>!m.P&&m.p!=G.me.p&&m.loy>.5).map(m=>({m,v:V(m,bb)})).sort((a,c)=>a.v-c.v)[0];
  if(!opp||opp.v>-.2||hs(b.id,G.n.q+31)>.34)continue;const tgt=M.filter(m=>!m.P&&!(b.cmt&&b.cmt[m.id])&&m.p!=G.me.p&&m.loy<.7).map(m=>({m,v:V(m,bb)})).filter(x=>x.v>-.5&&x.v<.5).sort((a,c)=>Math.abs(a.v)-Math.abs(c.v))[0];
  if(!tgt)continue;b.wq=G.n.q;b.cmt=b.cmt||{};b.cmt[tgt.m.id]=-1;buzz("whip",`${nm2(opp.m)} is working against “${b.t}” and has pressed ${nm2(tgt.m)} to vote against it.`,[opp.m.id,tgt.m.id]);
  // the count is repeated in every version of the item, so pressure on a bill always says where the bill stands
  const needY=Math.floor(M.length/2)+1,w=whipN(b,b.ch)/* the same count every other card about the bill shows */,yea=w.yf,stand=`“${b.t}” now has ${yea} Yea${yea==1?"":"s"}${w.u?` and ${w.u} undecided`:""} in a chamber where ${needY} are needed.`;
  // the same message every time taught the player nothing; three accounts of the same whip round, chosen by the bill's own draw
  // and rotated as the pressure continues, so an updated item is not a copy of its first version either
  const VAR=[
    (o,t)=>`${o.nm} (${o.p}) has told ${t.nm} that a Yea vote on your bill will be remembered by the caucus`,
    (o,t)=>`${o.nm} (${o.p}) is counting the votes against your bill and has put ${t.nm} on the list`,
    (o,t)=>`${o.nm} (${o.p}) has warned ${t.nm} that backing your bill will not be forgotten at the next organizing meeting`],
   vi=Math.floor(hn(b.id,7)*3)%3;
  // one open item per bill: further pressure on the same bill is added to it (a count and the newest target), not posted again
  const open=G.inbox.find(x=>x.k=="sto"&&x.key=="wh"+b.id&&x.st=="open");
  if(open){open.n=(open.n||1)+1;open.mid=tgt.m.id;open.t=`The opposition is whipping against “${b.t}”`;open.body=`${open.n} colleagues have now been pressed to vote against it. ${VAR[(vi+open.n)%3](opp.m,tgt.m)}. ${tgt.m.nm} is now leaning against it. ${stand}`;open.due=Math.max(open.due,G.n.q+2)}
  else if(!(b.st=="committee"&&!b.hn&&b.hs)&&!G.inbox.some(x=>x.k=="sto"&&x.key=="wh"+b.id&&G.n.q-x.q<8))post("sto",{key:"wh"+b.id,bill:b.id,mid:tgt.m.id,n:1,t:`${opp.m.nm} is whipping against “${b.t}”`,body:`${VAR[vi](opp.m,tgt.m)}. ${tgt.m.nm} is now leaning against it. ${stand}`,why:"A promise to oppose counts against you until you answer it. Talking to them takes a slot in your schedule unless they already trust you; it tells you what it would take.",dl:2,opts:[{id:"talk",l:`Talk to ${tgt.m.nm}`},{id:"go",l:"Open the bill"},{id:"ok",l:"Noted"}],pri:3})}
 // 2b) members deal with each other according to what they are, and the player's own people act (dealings.js)
 dlFloor();dlPeople();dlHello();
 // 3) feuds between rival members; they last and cost each other votes
 // Historical identities remain resolvable through who(), but only sitting members can maintain a legislative feud.
 const seated=CHALL.flatMap(members),seatedIds=new Set(seated.map(m=>m.id)),priorFeuds=G.fd||[];
 G.fd=priorFeuds.filter(f=>G.n.q-f.q<12&&seatedIds.has(f.a)&&seatedIds.has(f.b));
 // Release expired/departed rivals before selecting new ones; preserve the separate, fading grudge ledger.
 const affected=new Set(seated);
 for(const f of priorFeuds)if(!G.fd.includes(f)){const a=who(f.a),b=who(f.b);if(a)affected.add(a);if(b)affected.add(b)}
 for(const m of affected)if(m.fd!=null&&!G.fd.some(f=>(f.a==m.id&&f.b==m.fd)||(f.b==m.id&&f.a==m.fd)))m.fd=null;
 if(G.fd.length<3&&hs(G.n.q,77)<.22){const ch=CHALL[Math.floor(hs(G.n.q,78)*4)];const M=members(ch).filter(m=>!m.P&&m.amb>.55&&m.fd==null);const a=M[Math.floor(hs(G.n.q,79)*M.length)];
  if(a){const rv=mdRival(a),b2=rv?rv.o:M.filter(o=>o!==a&&o.fac!=a.fac&&(o.p!=a.p||Math.abs(o.ideo-a.ideo)>.35)).sort((x,y)=>hs(x.id,G.n.q)-hs(y.id,G.n.q))[0];
   if(b2){a.fd=b2.id;b2.fd=a.id;G.fd.push({a:a.id,b:b2.id,q:G.n.q});mdMark(a,b2,-.5,"a public feud");mdMark(b2,a,-.5,"a public feud");chron(a,`Feud with ${b2.nm}`);chron(b2,`Feud with ${a.nm}`);buzz("feud",`${nm2(a)} and ${nm2(b2)} are feuding over ${CATS[a.cat]}. Expect them to vote against each other’s bills.`,[a.id,b2.id]);
    news(`${a.nm} and ${b2.nm} clash`,`The ${CHN[ch]} members, ${a.p==b2.p?"both "+PTYN[a.p][1]+" but of rival wings":PTYN[a.p][0]+" and "+PTYN[b2.p][0]}, are in a public feud over ${CATS[a.cat]}. ${["Colleagues say it is now personal.","Each has asked to be moved away from the other in committee.","Their staffs no longer return each other’s calls.",`${a.p==b2.p?"Their party’s leaders":"Leaders on both sides"} have asked them to stop, without luck.`,"It began with a remark in the hallway that neither will repeat."][a.id%5]}`,undefined,a)}}}
}
// ---- the press: three outlets cover the same events differently
const OUT={led:{n:"The Capitol Ledger",s:"Independent · Since the first session",c:"var(--br)",lean:0},her:{n:"Commonwealth Herald",s:"Progressive daily",c:"var(--D)",lean:-1},dis:{n:"The Free Dispatch",s:"Conservative weekly",c:"var(--R)",lean:1}};
function nkind(x){const h=x.h;return/Federal law|State law|adopts|\benacts\b|\bbecomes law\b|^New law in |^Congress sends|clears Congress/.test(h)||/^(?:Gov\.|President) .+ (?:signs|signed) the .+\d+[–-]\d+/.test(x.b||"")?"law":/dies|vetoed/.test(h)?"fail":/Ethics|resigns|cleared|scandal/i.test(h)?"scandal":/Hurricane|Wildfire|Flood|Tornado/.test(h)?"disaster":/elections|wins|ousts|challenges|switches|clash/.test(h)?"politics":/budget|in review|working|^Recession|^Recovery|^Jobless|^Layoffs|^Paychecks|^Fed (?:raises|cuts)|^Debt passes|^Deficit tops|[Hh]ousing costs|is hiring across|cannot find workers|^Trade partners|[Bb]anking stress|[Gg]lobal slowdown/.test(h)?"econ":"misc"}
// What each paper runs, leads with and says is worked out in pressdesk.js (pressOf, framed, pdEditorial).
// The person a story is about: a name in the headline wins, then "You …" means the player, then whoever is named first in the text.
// (It used to take the first member in chamber order, so "You win the Governor race" carried the defeated rival's face.)
// "Gov. Taylor Yoder cleared in Kansas" is about the governor of Kansas, not a namesake in the House. Governors of other states are known by their state.
function govNamed(t){if(typeof G==="undefined"||!G)return null;const G1=(G.sx&&G.sx.gv)||{};if(!/\bGov(\.|ernor)/.test(t))return null;let hit=null;for(const st in G1){const m=who(G1[st]);if(!m||!m.nm||!(t.includes("Gov. "+m.nm)||t.includes("Governor "+m.nm)))continue;if(t.includes(sn(st)))return m;hit=hit||m}if(!hit&&G.gov&&G.gov.nm&&(t.includes("Gov. "+G.gov.nm)||t.includes("Governor "+G.gov.nm)))hit=G.gov;return hit}
// A story keeps the id of the person it is about (`pid`, stored by news()), so a namesake never gets their face; -1 is somebody who is not a person of the game with a portrait (a Fed chair, a petitioner).
// Stories written before that are matched by name, and show nobody when the name fits more than one person.
function actorOf(x){if(x.pid!=null)return x.pid===0?G.me:x.pid<0?null:who(x.pid)||null;return actorByName(x)}
function actorByName(x){const h=String(x.h||""),b=String(x.b||""),gv=govNamed(h+" ")&&govNamed(h+" "+b);if(gv)return gv;if(typeof G==="undefined"||!G)return null;
 const pick=(txt,all)=>{let best=null,bi=1e9,two=0;const look=m=>{if(!m||!m.nm||m.nm.length<=5)return;const i=txt.indexOf(m.nm);if(i<0||i>bi)return;if(i<bi){best=m;bi=i;two=0}else if(m!==best&&!(m.id!=null&&m.id===best.id)){if(m.nm===best.nm)two=1;else if(m.nm.length>best.nm.length){best=m;two=0}}};
  for(const c of CHALL)for(const m of members(c))look(m);if(best||all){const pl=G.pool||{};for(const id in pl)look(pl[id]);look(G.gov);look(G.prs)}return best?{m:two?null:best}:null};
 const fh=pick(h,1);if(fh)return fh.m;if(/^You\b/.test(h)&&G.me)return G.me;const fb=pick(b);return fb&&fb.m}
// whose story it is, as news() stores it: the writer's word first, else the one person the text can mean
function newsWho(m,x){if(m){if(m.P||m===G.me)return 0;if(m.id&&who(m.id)===m)return m.id;if(m!==G.gov&&m!==G.prs)return-1}const a=actorByName(x);return a?a.P||a===G.me?0:a.id&&who(a.id)===a?a.id:undefined:undefined}
function opinion(o,lead,kindOverride){const a=appr(),h0_=h0(),mood=G.n.mood,l=OUT[o].lean;const t=G.off<0?"the political field open to challengers":a>58?"approval high":a<42?"approval falling":"opinion divided";
 const uy=h0_.hist&&h0_.hist.length>4?h0_.hist[h0_.hist.length-5][0]:h0_.u,e=h0_.u>6?"unemployment is a worry":h0_.u-uy>.8?"jobs are getting harder to find":h0_.u<4.2?"jobs are plentiful":"the economy is steady";
 if(lead&&/\bcleared\b/.test(lead.h||"")&&/ended without charges/.test(lead.b||""))return "The probe is over and brought no charges. That settles the legal question; whether the public’s trust returns depends on what the office does next.";
 if(lead&&/\bresigns\b/.test(lead.h||""))return "A resignation answers one question and leaves others open. The public is owed a full account of what happened, and a successor who can restore confidence in the office.";
 if(lead){const kind=kindOverride||nkind(lead);
 const R=G.rwl&&lead.rk&&G.rwl[lead.rk];
 if(R&&R.p&&(R.who||R.won)){const win=R.who||"You",d=R.p=="D",r=R.p=="R",off=R.k=="pres"?"the presidency":R.k=="gov"?"the governorship":R.k=="seat"?"the seat":"the office",own=l<0?d:l>0?r:null;
  if(own===true)return `${R.who?R.who+" wins":"You win"} ${off}, and this paper’s readers will say it was earned. A mandate is only a promise to deliver: the first budget and the first appointments will show whether it is kept.`;
  if(own===false)return `This paper did not back ${R.who||"the winner"}, and says so plainly. The result is the voters’ to give. ${R.who?"The winner":"You"} will now be judged on the budget and the appointments, not the campaign.`;
  return `The voters have chosen, and the paper’s job now is to hold the result to account. ${R.who?"The winner":"You"} will be measured by the first budget, the first appointments and whether campaign promises survive contact with the legislature.`}
 return pdEditorial(o,lead,kind);
 }
 return l<0?`Working families will judge ${sn(G.home)}’s leaders on whether ${e}. With ${t}, the question is who gets the benefit of the doubt.`:l>0?`The budget office keeps score even when politicians do not. ${e[0].toUpperCase()+e.slice(1)}. With ${t}, the bills now moving will show who is serious about spending.`:`${e[0].toUpperCase()+e.slice(1)}. With ${t}, the next session will test whether the parties can still cut deals.`}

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
   news(`${c.nm} formed in the ${CHN[ch]}`,`${L.nm} (${L.p}) and ${set.length-1} colleagues${bip?" from both parties":""} will push ${CATS[k]} bills and tell the chamber which ones the caucus backs.`,undefined,L)}}
 cauEval(ch)}
// the chair reads each live bill on the caucus's subject; stance +1 backs, -1 opposes, 0 neutral. Re-read every quarter so an amendment can win the caucus over.
function cauEval(ch){for(const c of G.cau){const L=who(c.lead);if(!L)continue;for(const b of G.bills){if(b.ch!=ch||b.req||!["committee","calendar","floor"].includes(b.st))continue;const P=b.ver[b.ch]||b.p,bb=bv(b,P);const relevant=bx(bb).iss.has(c.k);
  const v=relevant?V(L,bb):0,s=v>.25?1:v<-.3?-1:0,old=(b.cau&&b.cau[c.id])||0;if(s==old)continue;b.cau=b.cau||{};b.cau[c.id]=s;
  const t=`the ${c.nm} ${s>0?"now backs":s<0?"now opposes":"has withdrawn its position on"} “${b.t}”`;buzz("caucus",`${cauUp(t)}.`,[L.id]);if(b.sp.id==0){digest(`${cauUp(t)}.`);if(s)pub("press",s*.2,`The ${c.nm} ${s>0?"backed":"opposed"} your bill`)}}}}
function cauVote(M,b,yes){const me=M.find(m=>m.P);if(!me||me.v>1||!b.cau)return;const y=me.v===1,issues=bx(bv(b,b.ver[b.ch]||b.p)).iss;for(const c of G.cau||[]){const s=b.cau[c.id];if(!s||!c.mem.includes(0)||!issues.has(c.k))continue;const L=who(c.lead);if(!L||L.P)continue;const ok=y==(s>0);remember(L,ok?"help":"slight",ok?1.5:-3,ok?`you stood with the ${c.nm} on “${b.t}”`:`you voted against the ${c.nm} on “${b.t}”`,b.id);if(!ok)pub("lead",-.3,`You broke with the ${c.nm}`)}}
function cauJoin(id){const c=(G.cau||[]).find(x=>x.id==id),L=c&&who(c.lead);if(!c||!L||c.mem.includes(0))return;if(G.cap<1){msg="Your schedule is full this quarter.";return render()}
 if(L.rel<0||(L.p!=G.me.p&&L.rel<8&&!(G.plat||[]).includes(c.k))){remember(L,"note",-.5,"you asked to join their caucus before earning their trust",0);msg=`${L.nm} says the caucus is not ready to take you yet; work with its members first.`;return render()}
 G.cap--;c.mem.push(0);remember(L,"help",2,`you joined their ${c.nm}`,0);pub("lead",.4,`You joined the ${c.nm}`);msg=`You joined the ${c.nm}. Its members will lean toward your ${CATS[c.k]} bills, and ${L.nm} will expect you to stand with the caucus on its priorities.`;render()}
function cauLeave(id){const c=(G.cau||[]).find(x=>x.id==id),L=c&&who(c.lead);if(!c||!c.mem.includes(0))return;c.mem=c.mem.filter(x=>x);if(L&&!L.P)remember(L,"slight",-2,`you left the ${c.nm}`,0);msg=`You left the ${c.nm}.`;render()}
