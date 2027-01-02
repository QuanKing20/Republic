"use strict";
// ===== Outlook: what a decision does in the world, and what came of it later (2026-12-28) =====
// Before: some decisions are about one question ("does Hannah Dunn get a decision?"). CXA names that question for each kind of story, and says how the finished
//   story answers it. The answer is tried on a copy of the game and the story alone is then played forward there, again and again with new dice (choices.js).
//   The player reads a word, never a number. Nothing here changes an outcome or decides one: a question is answered only by what the story itself recorded.
// Limits: only the story moves on the copy, so new laws, elections or a turn in the economy are not foreseen ("as things stand"). Where the honest answer would give
//   away a secret (is the official in a corruption file guilty?), the kind is left out on purpose; so are kinds whose end depends on the whole state (a failing agency, a housing market).
// After: chxCame() reads the story log, the roll calls, the casework and the promises, and says in the quarter report what earlier choices led to. It writes nothing.

// q: the question as a statement; r: 1 yes, 0 no, null not settled yet; b: what base() noted before the answer; now: settled by the answer itself; run: a way forward other than step().
// num/say: a figure instead of a yes or no.
const CXA={
 con:{s:"Decision",q:s=>`${sxWho(s,"c").nm} gets a decision`,r:s=>s.d.res?1:s.open?null:0},
 clo:{s:"Jobs stay",q:s=>s.d.res?null:`${sxWho(s,"b").nm} keeps all ${s.d.jobs.toLocaleString("en-US")} jobs in ${sn(s.sc)}`,r:s=>s.d.res?(s.d.res.k=="stay"?1:0):s.open?null:0},
 site:{s:"Comes here",q:(s,o)=>o=="bill"?null:`${sxWho(s,"b").nm} builds in ${sn(G.home)}`,r:s=>s.d.win?(s.d.win==G.home?1:0):s.open?null:0},
 chr:{s:"You win",q:s=>s.d.cand.includes(0)?"You win the chair":null,r:s=>s.d.win!=null?(s.d.win===0?1:0):s.open?null:0},
 fed:{s:"Money back",q:(s,o)=>`${sn(G.home)} gets the money back`,base:s=>G.S[G.home].fg[s.d.k],r:(s,b)=>G.S[G.home].fg[s.d.k]>b+1e-6?1:s.open?null:0},
 inf:{s:"Repaired in time",q:s=>`${s.d.nm} is repaired before it fails`,r:s=>s.d.fail?0:s.d.fix?1:s.open?null:0},
 prj:{s:"It opens",q:s=>s.stg<3?null:"The project opens",base:()=>oo().proj||0,run:s=>{s.stg=3;s.d.done=1},r:(s,b)=>s.open?null:(oo().proj||0)>b?1:0},
 spe:{q:(s,o)=>o=="run"?"Your party backs you":null,now:1,r:s=>s.d.run>0?1:0},vac:{q:(s,o)=>o=="run"?"They choose you":null,now:1,r:s=>s.d.run>0?1:0},
 bud:{q:(s,o)=>s.stg==0&&o=="tax"?"The legislature passes it":s.stg==1&&o=="stand"?"The legislature gives way":null,now:1,r:(s,b,o)=>o=="tax"?(s.d.taxFail?0:1):/blinked/.test((s.log[s.log.length-1]||{}).t||"")?1:0},
 ins:{num:s=>s.stg?s.d.pol:null,q:s=>s.stg==0?1:null,say:n=>`<b>In a year</b> the state plan covers about ${Math.round(n*100)}% of homes.`},
 rate:{q:()=>1,now:1,num:s=>{const E=enHome();if(!E.rc)return null;enRateDecide(G.S[G.home],E.rc.a==null?E.pa:E.rc.a);const r=E.rl[0];return s.d.bill*r.got/Math.max(.01,r.ask)},say:(n,s)=>`<b>Household bills</b> rise about $${Math.round(n)} a year${n<s.d.bill-1?`, not the $${s.d.bill} asked for`:""}.`}};
// A question about one answer of one story, or null. fwd plays the story on and returns the reading.
function cxaOf(s,oid){const A=CXA[s.k];if(!A||s.sc!=G.home)return null;let q=null;try{q=A.q(s,oid)}catch(e){}if(!q)return null;const b=A.base?A.base(s):null,sid=s.id;
 const read=()=>{const z=G.sx.st.find(x=>x.id==sid);if(!z)return null;const get=()=>A.num?A.num(z):A.r(z,b,oid);if(A.now)return get();if(A.run&&z.open)A.run(z);
  for(let i=0;i<12;i++){const v=get();if(v!=null)return v;if(!z.open)return null;G.n.q++;sxRng(()=>STY[z.k].step(z))}return get()};
 return{q:typeof q=="string"?q:"",s:A.s||"",read,num:!!A.num,say:A.num?n=>A.say(n,s):null}}
// A vote: does the chamber pass it?
function cxaVote(b){const ch=b.ch,o=oth(ch),lead=b.lvl=="F"?"President":"governor";return{q:`The ${CHN[ch]} passes it`,s:"It passes",num:false,next:b.pass&&o&&b.pass[o]||!o?`the ${lead}`:`the ${CHN[o]}, then the ${lead}`}}
function cxaPassed(b,ch,path,r){if(path=="susp")return suspOK(r)?1:0;if(ch=="USS"&&r.y<60&&!b.clo)return r.y>r.n&&(b.ver[ch]||b.p).some(p=>FISC.includes(p.t))?null:0;return carried(ch,r,b.ver[ch]||b.p)||vpTie(ch,r,b)&&vpYea(b,bv(b,b.ver[ch]||b.p))?1:0}
// Casework taken from a letter is answered at the next quarter's tick.
function cxaCase(cid){const c=(G.con||[]).find(x=>x.id==cid);return c?{q:`${c.nm}’s case is closed next quarter`,num:false,cid,read:()=>{const z=G.con.find(x=>x.id==cid);if(!z||!z.cs)return null;delete z.ck;G.n.q++;caseTick();return z.ck?1:0}}:null}

// An answer to a dismissed official is believed or not at once; the known chance gives the word.
const cxaFired=it=>({q:"Reporters believe you",num:false,read:()=>{const e=G.pub.find(x=>x.k=="ethics"&&x.q==G.n.q);return e?e.w>0?1:0:null}});
// low, high: the answer with every die loaded; fair: the honest tries. Settled only when all of them agree.
const CXAW=["almost no chance for now","a long shot","unlikely","could go either way","likely","very likely","almost certain for now"];
function cxaLevel(low,high,fair){const f=fair.filter(v=>v!=null);if(f.length<fair.length/2||!f.length)return null;const p=f.reduce((a,b)=>a+b,0)/f.length;if((p==0||p==1)&&low===p&&high===p)return p?6:0;const e=cxaEst(f);return p<=.1&&e<.2?1:e<=.35?2:e<.65?3:p>=.9&&e>.8?5:4}
// How sure a handful of tries can make anyone: a known chance is taken as it is, a count of yes and no is drawn toward even until there are enough tries to say more.
const cxaKnown=f=>f.some(v=>v>0&&v<1),cxaEst=f=>{const k=f.reduce((a,b)=>a+b,0);return cxaKnown(f)?k/f.length:(k+2)/(f.length+4)};
const cxaMore=(low,high,fair)=>{const f=fair.filter(v=>v!=null),n=fair.length;if(n<5)return true;if(cxaKnown(f))return n<12&&Math.max(...f)-Math.min(...f)>.15;if(n<12)return!(fair.every(v=>v===fair[0])&&low===fair[0]&&high===fair[0]);
 // twelve tries settle a lopsided question; a close one is tried up to twice as often before a word is chosen
 const e=cxaEst(f),d=Math.min(Math.abs(e-.35),Math.abs(e-.65));return n<24&&d<1.2*Math.sqrt(e*(1-e)/f.length)};
function cxaH(a,card){if(!a)return"";if(a.num)return a.n==null?"":`<p class="chx-aim"><span>${a.say(a.n)}</span></p>`;if(a.lv==null)return"";const on=[0,1,2,3,4,5,5][a.lv];
 return`<p class="chx-aim" data-l="${a.lv}"><span>${card&&a.s?`<b>${esc(a.s)}</b>`:`<b>${esc(a.q)}</b>`}: ${CXAW[a.lv]}.</span><span class="chx-mt" aria-hidden="true">${[0,1,2,3,4].map(i=>`<i class="${i<on?"on":""}"></i>`).join("")}</span></p>`}

// ---------- what came of it ----------
// Kinds whose ending says nothing the player does not already know: the out-of-office menu, a post being filled, a draft being opened.
const CXMUTE=new Set(["out","pag","pns"]);
const cxmNow=t=>t.replace(/^.*? wins the (.*?) chair — you\.?$/,"You won the $1 chair.").replace(/(^|[.!?] )([a-z])/g,(m,a,b)=>a+b.toUpperCase()),cxmEnd=t=>/[….!?][”’)]?$/.test(t)?t:t+".";
const cxmLab=t=>{t=chxPlain(String(t||"").replace(/\s*\((?:1 slot|state funds)[^)]*\)/gi,""));return t};
// Noted before time moves: which promises were open.
const chxMark=()=>({dl:(G.dl||[]).filter(d=>d.st=="open").map(d=>d.id)});
// What this advance settled that the player had a hand in. s0 is qrSnap() from before it. Each: {ask, now, id (face), sid (story)}.
// A sentence said twice in one line is said once.
const onceSay=t=>{const seen=new Set();return String(t||"").split(/(?<=[.!?”])\s+(?=[A-Z“])/).filter(x=>x.length<12||!seen.has(x)&&seen.add(x)).join(" ")};
function chxCame(s0){const out=[],put=(w,x)=>out.push({w,...x}),q0=s0.q,me=G.me,said=new Set(),qn=new Set();for(let q=q0+1;q<=G.n.q;q++)qn.add(qlab(q));
 for(const s of(G.sx&&G.sx.st)||[]){if(CXMUTE.has(s.k)||s.sc!=G.home&&!s.act.length)continue;const A=s.act.filter(a=>a.q<=q0&&a.id!="ign"),N=s.log.filter(e=>e.q>q0&&!e.y&&e.t);if(!A.length||!N.length)continue;
  const L=N.filter(e=>/[.!?”]$/.test(e.t)||e.t.length>40);if(!L.length)continue;const labs=[...new Set(A.map(a=>cxmLab(a.t)))].slice(-2),now=String(L[L.length-1].t).replace(/ ?Your steps: .*?\.(?= [A-Z]|$)/,"").replace(/ ?You took no action\./,"").trim();if(!now)continue;const pc=Object.values(s.cast||{}).find(c=>c.k=="p"&&who(c.id));
  put(s.open?2:4,{ask:`${qlab(A[A.length-1].q)}, you chose: ${labs.join("; ")}`,on:s.t||"",now,id:pc?pc.id:null,sid:s.id})}
 // the votes the player decided at the desk, and later what became of those bills
 const dec=id=>G.inbox.find(i=>i.k=="vote"&&i.bill==id&&/^You decided to vote/.test(wdPlain(i,"res"))),V=me.vr||[],cw=["Nay","Yea","Present"];
 for(const[q,id,c]of V){if(c>2)continue;const b=billBy(id);if(!b)continue;
  if(q>q0&&dec(id)&&!said.has(id)){const L=(b.rc||[]).filter(r=>r.kind=="passage"||r.kind=="suspension"),r=L.find(x=>x.ch==pch())||L[L.length-1];if(!r)continue;said.add(id);const ok=!!(b.pass&&b.pass[r.ch])||b.st=="law"||b.st=="exec",need=rcPr(r.ch,r).b=="e"?Math.floor(members(r.ch).length/2)+1:null,min=rcNeed(r.ch,r);
   put(5,{ask:`You voted ${cw[c]}`,on:b.t,id:b.sp&&b.sp.id?b.sp.id:null,now:`${ok?"It passed":"It failed"} the ${CHN[r.ch]}, ${r.y} to ${r.n}${!isFedCh(r.ch)&&!ok&&r.y>r.n&&r.y<min?`; it needed ${min} Yeas`:""}.${need&&ok&&c===1&&r.y===need?" Without your vote it would have failed.":need&&!ok&&c!==1&&r.y===need-1?" One more Yea would have passed it.":""}`.replace("It failed the","It failed in the")})}
  else if(q<=q0&&!said.has(id)&&(b.st=="law"||b.st=="dead")&&c<2&&dec(id)&&qn.has(((b.hist||[]).slice(-1)[0]||{}).q)){said.add(id);
   put(3,{ask:`${qlab(q)}, you voted ${cw[c]}`,on:b.t,id:b.sp&&b.sp.id?b.sp.id:null,now:b.st=="law"?cxmEnd(`It is now law. ${chxCut(provSent(b.fin||b.p,b.lvl=="F"),150)}`):cxmEnd(`It did not become law. ${chxCut(vetoSay(b.why),190)}`)})}}
 // letters whose case the office took
 for(const i of G.inbox)if(i.k=="con"&&i.sub=="res"&&i.q>q0&&/^cr/.test(i.key||"")){const c=(G.con||[]).find(x=>x.id==i.cid);put(3,{ask:"You took this case on",on:c?`${c.nm} of ${c.town}`:i.t,now:String(i.body||"").split(/(?<=[.])\s/)[0],id:null})}
 for(const d of G.dl||[])if((s0.cx?s0.cx.dl:[]).includes(d.id)&&(d.st=="kept"||d.st=="broken")&&!(d.bill&&said.has(d.bill)&&d.by=="me")){const m=d.mid?who(d.mid):null;
  put(d.st=="broken"?4:3,d.by=="me"?{ask:`${qlab(d.q)}, you gave your word`,on:d.t,now:d.st=="kept"?"You kept it.":"You did not keep it.",id:m?m.id:null}:{ask:`${qlab(d.q)}, ${m?m.nm:"they"} promised you`,on:d.k=="vote"?`a vote for “${d.t}”`:d.t,now:d.st=="kept"?"The promise was kept.":"The promise was broken.",id:m?m.id:null,pn:m?m.nm:""})}
 // several colleagues who kept (or broke) the same word about the same bill are one line
 for(let i=0;i<out.length;i++){const e=out[i];if(!e.pn)continue;const T=out.filter(x=>x.pn&&x.on===e.on&&x.now===e.now);if(T.length<2)continue;e.ask=`${andList(T.map(x=>x.pn))} promised you`;e.now=e.now=="The promise was kept."?T.length==2?"Both kept their word.":"All of them kept their word.":T.length==2?"Both broke their word.":"All of them broke their word.";for(const x of T)if(x!==e)out.splice(out.indexOf(x),1)}
 return out.sort((a,b)=>b.w-a.w).slice(0,4)}
function chxCameH(L){return L&&L.length?`<h3>What came of your choices</h3><ul class="qr-ev qr-came">${L.map(e=>{const m=e.id!=null?who(e.id):null;return`<li${m?"":` style="grid-template-columns:1fr auto"`}>${m?`<button class="lnk qr-face" onclick="openPro(${m.id})" aria-label="Open ${esc(m.nm)}">${portrait(m,56)}</button>`:""}<div><small>${esc(e.ask)}</small><b>${esc(e.on.replace(/^./,c=>c.toUpperCase()))}</b><p>${esc(onceSay(cxmNow(e.now)))}</p></div>${e.sid!=null?`<button class="qr-open" onclick="qrOpen(${+e.sid})" aria-label="Open the story: ${esc(e.on)}">Open</button>`:""}</li>`}).join("")}</ul>`:""}
// On a later question of the same story: the earlier choice that this one follows.
// "Veto sustained: override failed (State House, Yeas 50, Nays 47; ...; two-thirds ... needed in each chamber)." as a sentence with the counts.
const vetoSay=w=>{const m=/^Veto sustained: override failed \((.+); [^;]+ needed in each chamber\)\.?$/.exec(w||"");return m?"It was vetoed, and the override fell short: "+m[1].split("; ").map(x=>x.replace(/^(.+), Yeas (\d+), Nays (\d+)$/,"$2 to $3 in the $1")).join(" and "):String(w||"")};
function chxEarlierH(s){const a=s&&(s.act||[]).filter(x=>x.q<G.n.q&&x.id!="ign").slice(-1)[0];if(!a)return"";const l=(s.log||[]).slice(-1)[0];if(l&&l.y&&String(l.t).startsWith("You: "+a.t))return"";/* the card already opens with that step */return`<p class="chx-e"><b>Earlier, ${esc(qlab(a.q))}:</b> you chose “${esc(cxmLab(a.t))}”.${a.r&&a.r!==a.t?` ${esc(cxmEnd(chxCut(a.r,170)))}`:""}</p>`}
// Above the answers of a story: the one question they are all about, said once.
function cxaAskH(s){const A=CXA[s.k];if(!A||!A.s)return"";const a=cxaOf(s,"~");return a&&a.q?`<p class="chx-e"><b>At stake:</b> ${esc(a.q.replace(/^You win/,"whether you win").replace(/^(?!whether)/,"whether ").replace(/^whether The /,"whether the "))}.</p>`:""}
// Above the answers of a vote card: what the vote leads to, said once for all of them.
function chxNextH(it){const b=G.bills.find(x=>x.id==it.bill);if(!b)return"";const w=b.ch===pch()?whipN(b,b.ch):null,c=w?[w.yf,w.nf,w.u,w.need]:it.cnt;return`<div class="chx-ns">${c?`<dl class="chx-n">${[["Yea",c[0]],["Nay",c[1]],["Undecided",c[2]],["Needed to pass",c[3]]].map(x=>`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join("")}</dl>${((n,k)=>n?`<div class="chx-bar" aria-hidden="true"><i class="y" style="flex:${c[0]}"></i><i class="u" style="flex:${c[2]}"></i><i class="n" style="flex:${c[1]}"></i><b style="left:${cl(k/n*100,0,100).toFixed(1)}%"></b></div>`:"")(c[0]+c[1]+c[2],c[3])}`:""}<p class="chx-e"><b>At stake:</b> whether the ${esc(CHN[b.ch])} passes it. If it does, it goes to ${esc(cxaVote(b).next)}. Nothing changes for anyone until it is law.</p></div>`}
// ---------- what an answer aims for ----------
// Some big moments touch nobody on the day they are answered (an argument in court, an inquiry), and trying them on the copy finds nothing to say. For those, one line
//   says what the answer is for, taken from what the game does with it later. Rules: only what the code does; never how it will end; never what the player cannot know.
//   Key: kind/stage:answer (stories, papers) or kind/sub:answer (desk items); a line may be left out. The numbers behind each line are in the act() and step() of that kind.
const CXL_COR={meet:"Learn what the paper has before you say anything in public. Reporters can be wrong.",hear:"Open the invoices to the public. If the charge is true, you get credit and it ends sooner.",ins:"Have the facts checked before you take a side. The finding comes sooner.",
  fire:"Act at once. If they are cleared, you will have removed someone who did nothing wrong.",call:"Be early if the charge is true. If they are cleared, you attacked an innocent official.",def:"Stay loyal until there is proof. If the charge is true, voters will hold it against you.",ign:"Keep your name out of it, and out of the credit if the charge is proven."};
const CXL_PRJ={hear:"Win the site yourself, in front of the neighbors. If it goes badly, you wait and get worse terms.",spon:"Borrow someone else’s standing. They will expect a seat at the opening.",law:"Pay for a sure way through the permits.",fund:"Close the gap in the budget. Falling short leaves the project weaker, not dead.",gnt:"Ask for the whole gap at once. A no sets the project back a little.",
  cut:"Stay inside the money you have. It will be smaller, and less likely to open.",kit:"Change minds one at a time, so fewer people stand in the way at the opening.",rally:"Outnumber the opponents at the next meeting. A thin turnout helps them.",push:"Save the quarter. The opponents stay opponents, and the opening gets harder.",
  share:"Share the credit. It helps the opening, and they will remember it if the project opens.",own:"Keep the credit with the people who did the work. It helps the opening a little less."};
const CXL={
 "frc/0:strike":"Shut the hackers’ networks down for a few days. No troops, little money. If the reports are wrong, you will have hit the wrong country.","frc/0:deploy":"Push the rival back with force. It costs billions, wears on readiness and starts the 60-day limit on fighting without Congress.","frc/0:sanction":"Squeeze the rival without troops. Prices rise at home, and allies like it less.",
 "frc/0:talks":"Calm things down and keep allies close. It works better the more they trust you.","frc/0:intel":"Find out whether the reports are right before you act. The crisis grows while you wait.",
 "exec/ctarg:a_text":"Tell the judges the words of the law allow it. Works best on judges who read the text closely.","exec/ctarg:a_purp":"Tell the judges what the law is for and what happens without it. Works best on judges who weigh results.",
 "agf/0:~":"If the department does not recover, people will say you did nothing.","pgv/0:~":"The governor hears nothing back. They will hold it against you next quarter, and may say so in public.",
 "exec/ctarg:narrow":"Give up half of the order so the suit ends now. No judge rules on it, for you or against you.",
 "frc/0:~":s=>G.n.q-s.t0>=2?"The crisis is settled without you: it counts as waiting, and voters will hold that against you.":"The crisis stays on your desk. If you never answer, it is settled as “Wait and watch”.",
 "exec/ctarg:~":"Your lawyers pick the argument that fits this case best.",
 "exec/ctarg:a_prec":"Tell the judges that earlier rulings point your way. Works best when the court has ruled on this before.","exec/ctarg:a_def":"Tell the judges this is a choice for elected officials and experts. Works best on judges who are slow to overrule them.",
 "exec/adr:none":"Promise nothing. No one can say next year that you failed to deliver.",
 "exec/probe:coop":"Limit the damage if the department did something wrong.","exec/probe:stone":"Keep the papers private. If the department did something wrong, this costs you the most.","exec/probe:fire":"Get ahead of the report. If the department is cleared, you removed someone for nothing.",
 "exec/eth:fire":"End it today. If the complaint is thin, you lose a capable person.","exec/eth:ig":"Find out first. The review reports in two quarters.","exec/eth:def":"Trust them. If the complaint is true, reporters will keep digging.",
 "exec/pdn:pardon":(s,it)=>it.pn?clemLost(it.pn)||`Forgive the crime and give back every right. ${clemWord(it.pn,1)}`:"","exec/pdn:commute":(s,it)=>it.pn?clemLost(it.pn)||`Let them out, and leave the conviction standing. ${clemWord(it.pn,0)}`:"","exec/pdn:~":(s,it)=>it.pn?it.pn.mode&&clemSeats(it.pn.mode,it.pn)==2?`the others on the board free ${it.pn.nm} without your vote.`:`${it.pn.nm} stays in prison.`:"","exec/dispF:~":"the state goes on refusing, and nothing is done about it.","exec/pdn:deny":(s,it)=>it.pn?it.pn.mode&&clemSeats(it.pn.mode,it.pn)==2?"Go on record against it. The others will free them anyway.":`${it.pn.nm} stays in prison, with ${nn(it.pn.yrs-it.pn.srv,"year")} left to serve.`:"",
 "exec/enf:pro":"Go for a full win in court. The thinner the file, the bigger the risk of losing in public.",
 "exec/emx:ext":(s,it)=>it.l=="F"&&G.ex&&G.ex.em&&G.ex.em.F&&G.ex.em.F.nat?"Keep the powers, and the orders that depend on them, for another year.":"Keep the powers, and the orders that depend on them. The legislature can say no.","exec/emx:lapse":"Give the powers back. Orders that depend on them end too.",
 "sto/:call":"Be early if the charge is proven. If they are cleared, they will not forgive it.","sto/:defend":"Win a friend if they are cleared. If the charge is proven, voters will hold it against you.","sto/:quiet":"Take no side. Nothing to gain and nothing to answer for.",
 "ask/summit:yes":"Spend two days with people who can help you later, and keep old ties from fading.","ask/summit:no":"Keep the slot. The ties you do not renew will fade.","ask/deleg:no":"Keep the slot for something else.",
 "bur/1:clean":"Put it right. The case goes ahead, and voters give you some credit for it.","bur/1:stone":"Hope it fades. If it does, the refusal still stays on your record.","bur/1:spin":"Win the argument that the evidence was thin. If the legislature finds memos that say otherwise, it is worse.","bur/1:blame":"Move the blame off yourself. They lose their post over it.",
 "bur/2:coop":s=>s.d.denied?"Let the memos speak. They may not match what you told the reporter.":"Let the memos speak, and close it with a critical report at worst.","bur/2:priv":"Keep the memos private. The legislature will call it a cover-up.",
 "pag/0:bill":"Turn it into law. This opens a draft for you to finish and send.","pag/0:meet":"Get the leaders on your side before you ask them for votes.","pag/0:pub":"Make voters care more about it. Speeches alone pass nothing.",
 "pcb/0:stand":"Show you do not run from a decision. Critics will keep quoting it.","pcb/0:admit":"Take a smaller hit now and let the story cool.","pcb/0:pause":"Stop new petitions for two years while the Justice Department reviews the files.",
 "pro/1:spon":"Be there the first time. A protégé remembers who was.","pro/1:adv":"Help without putting your own name on it.","pro/1:wait":"Keep your slot and your distance. They will remember that too.",
 "pro/2:free":"Raise a colleague who thinks for themselves and will stand up for you.","pro/2:press":"Keep them in line today, at the price of the friendship.","pro/2:quiet":"Avoid a fight. They may read it as not caring.",
 "crt/0:fix":"Write a version the court might accept. This opens a draft for you to finish.","crt/0:wind":"Give people time to adjust, so fewer cases pile up.","crt/0:ign":"Leave it to the department. Cases may pile up while it works out the rules.",
 "sig/0:ign":"Stay free to work on anything, and be known for nothing in particular.","sig/1:bill":"The one step that can change the numbers. This opens a draft for you to finish.","sig/1:hear":"Keep the cause in the news.","sig/1:coal":"Find colleagues who will vote with you when the bill comes.","sig/1:tour":"Show people at home you are working on it.",
 "rvl/0:meet":"End it in private. If the lunch goes badly, the feud gets worse.","rvl/0:ans":"Show everyone else you will not be pushed around. This rival will not forget it.","rvl/0:bloc":"Reach the colleagues first, so fewer doubts spread.","rvl/0:ign":"Let them talk. More colleagues will hear their side.",
 "rvl/1:meet":"End it in the open. If they refuse, the feud gets worse.","rvl/1:ans":"Hit back where everyone can see. This rival will not forget it.","rvl/1:bloc":"Reach the colleagues first, so fewer doubts spread.","rvl/1:ign":"Let it settle into a cold war.",
 "vpa/0:port":"Make them a partner. A vice president with real work has less reason to work against you.","vpa/0:cer":"Keep control of everything yourself. Resentment can turn into a rival.","vpa/0:trips":"Buy a few quiet months. They may see it as exile.",
 "vpa/1:rem":"Remind everyone who is in charge. It can turn them into a rival.","vpa/1:say":"Keep both doors open, and let the talk go on.",
 "run/:yes":"Try to win your old seat back. The voters decide in November.","run/:no":"Stay a private citizen for now. You can still change your mind until filing closes.",
 "run/file:yes":(s,it)=>`Get in while you still can. Your name goes on the ${it.yr} ballot when filing closes.`,
 "run/file:no":(s,it)=>`Stay off the ${it.yr} ballot. ${cxlNext()}`,
 "run/file:~":(s,it)=>G.run=="seat"&&G.camp&&!G.camp.dead?`you stay in the race, but without enough signatures your name is not on the ${it.yr} ballot. ${cxlNext()}`:`you are not on the ${it.yr} ballot. ${cxlNext()}`,
 "ask/endorse:yes":(s,it)=>who(it.mid)?endorseStake(who(it.mid)):"","ask/endorse:riv":(s,it)=>who(it.rv)?endorseStake(who(it.rv)):"","ask/endorse:no":"Keep your name out of it: no credit if they win, no blame if they lose.",
 "ask/hello:yes":(s,it)=>who(it.mid)?dlLunch(who(it.mid)):"","ask/hello:two":(s,it)=>who(it.m2)?dlLunch(who(it.m2)):"","ask/hello:no":"Offend neither of them, and learn nothing about either.","bye/stump:yes":"Have someone voters believe say they back you. It helps a little in this race.","bye/stump:no":"Leave them in peace, and run this race without their help.","bye/oldkept:ok":"Say thank you. Their vote is already promised.","bye/visit:none":"Give them the last word. Nothing between you is settled.",
 "camp/season:later":"Let the campaign wait. You can open it at any time under Elections.","camp/behind:later":"Leave the campaign as it is. You can change it at any time under Elections.","camp/eg:no":"Stay free of their agenda, and go without their help.",
 "exec/cab:auto":"Fill the posts that have a name with the votes today. You do not choose who they are, and the other posts stay yours to fill.","exec/disp:comp":"Carry out the order. Your agencies follow it for as long as it stands.",
 "frc/1:auth":"Put it to a vote of the House and Senate. A yes ends the clock. A no costs you with voters, and you must then choose.",
 "exec/imp:defend":"Tell your side before the trial. It can win over a few of the people who decide if you keep your job.","exec/imp:quiet":"Say nothing and rest on your record. If two thirds vote against you, you are out of office.",
 "gra/0:inc":"Get a letter from their office to the county. They may say it is not their matter.","gra/0:ign":"Let others speak up. Without more support the cause may lose.",
 "grb/0:ign":"Keep your distance for now. The party moves on to other business.",
 "hou/0:sup":"Get more homes built, which takes years. This opens a draft for you to finish.","hou/0:cap":"Hold down rent increases by law. This opens a draft for you to finish.","hou/0:ign":"Spend nothing on it now. If prices keep climbing, voters hold it against you.",
 "lt/ltword:ltnoword":"Go quietly. The agencies take their lead from the next administration.",
 "lt/ltlimit:ltroad":"Look at the offices the law still leaves open, and what each race asks for.","lt/ltlimit:ltstay":(s,it)=>/^ltG/.test(it.key||"")?"Run this race as planned. If you win, that term is your last in this office.":"Finish this term first. Any other race open to you waits under Elections.",
 "out/0:paper":()=>ooYearSay("paper"),"out/0:party":()=>ooYearSay("party"),"out/0:chair":"You have enough support to try. The committee votes once a year, and you can lose.","out/0:camp":()=>ooYearSay("camp"),"out/0:adv":"Borrow a group’s members and stage for two years. You are expected to stay on message.","out/0:door":()=>ooYearSay("door"),"out/0:meet":()=>ooYearSay("meet"),
 "out/0:fund":()=>ooYearSay("fund"),"out/0:ign":()=>Math.round(oo().org||0)>0?"Rest. The volunteer group you have built shrinks a little.":"Rest. You keep your time, and nobody new hears your name.","out/0:replan":"Pick something else for the coming quarters. What you have built stays.",
 "pag/0:ign":"Leave it for now. Nothing moves on it until you act.","pcb/0:ign":"Say nothing. The story runs without you.","pns/0:ign":"Leave the post empty for now.",
 "pcl/0:ign":"Keep out of it. If nobody settles it, it becomes public and both departments suffer.","pcl/1:ign":"Keep out of it. Without a ruling, one of them quits.",
 "pgv/0:ign":"Put it off. If you never call, the governor will remember it.","pvs/0:ign":"Put it off for now. The bill still needs your decision this quarter.",
 "spe/0:ign":"Stay a private citizen. Someone else takes the seat.","vac/0:ign":"Stay a private citizen. Someone else takes the seat.",
 "agf/0:hear":"Put pressure on the department in public. Pressure alone does not shorten the line.","agf/0:case":"Help people who are waiting now. It does not fix the department.","agf/0:fire":"Try a new head. The department gets better or worse with who follows.","agf/0:fund":"Hire more people to work through the backlog.","agf/0:bill":"Pay for a lasting fix. This opens a draft for you to finish.","agf/0:ign":"Trust the department to recover without you. If it does not, people will say you did nothing.",
 "grid/0:hold":"Keep old plants running so the lights stay on. They are also the dirtiest ones.","grid/0:dr":"Ease the summer peak quickly. Factories lose some output.","grid/0:imp":"Buy enough power for this season. It fixes nothing after that.","grid/0:harden":"Upgrade lines and substations over two years.","grid/0:hurry":"Get plants that are already waiting built sooner.","grid/0:build":"Order a new gas plant. It takes years to run.","grid/0:ign":"Hope for a mild summer.",
 "ind/0:rate":"Keep the employer with a discount. Other customers pay for it.","ind/0:build":"Promise steadier power. The plant takes years to run.","ind/0:self":"Have the state help them make their own power.","ind/0:ign":"Spend nothing. The company may look elsewhere later.",
 "audit/0:brief":"Tell the public what is known and what is not.","audit/0:meet":"Go over the results with someone who voted for it.","audit/0:ign":"Let the numbers speak for themselves.","audit/1:brief":"Tell the public what is known and what is not.","audit/1:meet":"Go over the results with someone who voted for it.","audit/1:ign":"Let the numbers speak for themselves.","audit/1:revise":"Open the law and see what you would change.",
 "ins/1:ign":"Spend nothing now. A bad storm season would fall on the plan.","pcb/0:meet":"Say in public that the decision was right.",
 "clo/0:bill":"Go after the reason they want to leave. This opens a draft, and a new law takes time.","clo/0:meet":"Hear what it would take to keep them.","clo/0:union":"Put pressure on the company, and be on the workers’ side either way.","clo/0:urge":"Say it in public. It costs nothing and settles little.","clo/0:inc":"Pay to keep the plant. The state pays now, before the company decides.",
 "crw/0:ign":s=>s.d.kd=="fight"?"Keep your slot for something else. Someone there may ask where you were.":"","crw/0:bthx":"Be polite and keep your time. They may not call again.","crw/0:brun":"Gain a leader who believes in you but is still learning the work.",
 "site/0:bill":"Take away what stands in the way, for this company and the next. It counts here only if it is law before they choose.","site/0:back":"Get the state to offer more, out of its reserve. If the jobs do not come, people will remember you wanted it.","site/0:opp":"Speak against giving the company public money. The plant may go elsewhere, and you will hear about it.",
 "con/0:order":"Get an answer within days, by putting them ahead of everyone else in the line. A reporter may ask why them.",
 "frc/0:sanction":"Squeeze the rival without sending anyone. Prices at home go up too, and allies who trade there will grumble.","frc/0:talks":"Calm it with no shots fired. This works better when allies trust you.",
 "frc/0:intel":"Find out how sure your staff really are before you act. Tension keeps climbing while you wait.",
 "frc/1:own":s=>s.d.wp===3?"Keep the forces there against the vote of Congress. It keeps costing money, and lawmakers will push back hard.":"Keep the forces there without asking. It keeps costing money, and if the clock runs out lawmakers will push back.",
 "frc/1:recall":"Bring the forces home and end the bill for them. The rival may grow bolder.",
 "exec/fda:full":(s,it)=>cxlFda(it,d=>`Washington pays ${moneyM(drfCost(d,1))}. ${sn(d.st)} can rebuild without draining its savings.`),
 "exec/fda:part":(s,it)=>cxlFda(it,d=>`Washington pays ${moneyM(drfCost(d,.5))}. ${sn(d.st)} finds the other ${moneyM(drfCost(d,1)-drfCost(d,.5))} itself.`),
 "exec/fda:deny":(s,it)=>cxlFda(it,d=>`${sn(d.st)} finds the whole ${moneyM(drfCost(d,1))} itself, and recovers more slowly.`),
 "exec/frd:rebut":(s,it)=>["Give your side for the first time. With no finding behind you, it is your word against theirs.","Point to the record. They have an answer ready.","Point to the finding. It says most of what you need."][it.fx||0],
 "exec/frd:ignore":(s,it)=>["Leave the only account of it to them.","Let the record speak, and accept that some will doubt you.","Let the finding speak for you."][it.fx||0],
 "ecn/lay:visit":"Hear both sides and learn what is really costing the jobs. Neither side gets a promise.","ecn/hou:visit":"Hear both sides and learn what is really pushing prices up. Neither side gets a promise.","ecn/hot:visit":"Hear both sides and learn how far behind the firms are. Neither side gets a promise.","ecn/tar:visit":"Hear both sides and learn what the tariffs have done. Neither side gets a promise.",
 "con/0:ign":s=>{const c=who(s.cast.c.id);return`Costs nothing, but rarely settles a case. If the agency still has not decided after three quarters, ${c?c.nm:"the resident"} gives up on it and goes to the paper.`},
 "con/0:press":s=>{const c=who(s.cast.c.id),pv=c&&conPriv(c);return`${pv?`Break a confidence through ${jr0().nm}, a reporter: you lose ${c.nm}’s trust and some of the public’s`:`Put pressure on the department in public, through ${jr0().nm}, a reporter`}. The department takes your calls less readily for two years.${s.d.tried?"":` You have not asked the agency yet, so if it was already working you ${pv?"also ":""}look hasty and lose public trust.`}`},"site/0:term":"Make sure any deal pays off in local jobs, or gets the money back.",
 "rate/0:bill":"Change the rules for later cases. This opens a draft for you to finish.",
 "plant/0:fast":"Get the power sooner. Opponents are more likely to sue.","plant/0:meet":"Buy peace with the neighbors. It adds a little to the cost.","plant/0:side":"Stop the plant, and give up the power it would have made.","plant/0:ign":"Let the permit office decide."};
for(const k in CXL_COR)CXL["cor/0:"+k]=CXL["cor/1:"+k]=CXL_COR[k];
for(const k in CXL_PRJ)for(let i=0;i<4;i++)CXL["prj/"+i+":"+k]=CXL_PRJ[k];
for(const k in CXL)if(/^grid\/0:/.test(k))CXL[k.replace("/0:","/1:")]=CXL[k];
for(const k of["sup","cap","ign"])CXL["hou/1:"+k]=CXL["hou/0:"+k];
for(const k of["inc","ign"])for(let i=1;i<4;i++)CXL[`gra/${i}:${k}`]=CXL["gra/0:"+k];
for(let i=1;i<4;i++)CXL[`grb/${i}:ign`]=CXL["grb/0:ign"];
// When the seat is next on the ballot after the coming election.
function cxlNext(){const y=nextBallotYr("seat");return y?`The next chance is the ${y} election.`:"The next chance is the next election for the seat."}
for(const k of["back","opp","term","bill"])CXL["site/1:"+k]=CXL["site/0:"+k];
// The issues of an annual address, a cause or a community project differ in how much voters care about them now.
function cxlCare(k){const i=careTop().indexOf(k);return i==4?"voters raise it least of the five":i==0?"it is what voters raise most":i<3?"it is among the things voters raise most":"some voters raise it, more raise other things"}
// The three issues of an annual address: how much voters raise each, then the state of your own department for it, so no two answers read alike. Pure.
function cxlAdr(k,l){const L=careTop(l).indexOf(k),care=["What voters raise most.","Second on voters’ minds.","Third on voters’ minds."][L]||"Voters raise other things more.";
 const done=agDone(l,k,G.n.q-4)[0],D=((G.ex&&G.ex.ag&&G.ex.ag[l])||[]).filter(a=>CATS[a.id]),a=D.find(x=>x.id===k),by=D.slice().sort((x,y)=>x.perf-y.perf);if(!a)return care;
 const N=`Your Department of ${AGD.find(x=>x[0]===k)[1]}`,dep=!headOf(a)?`${N} has no one in charge`:a===by[0]?`${N} is ${a.perf>=55?"the weakest of your five":"your weakest, and "+(a.perf>=42?"struggling":"failing")}`:a===by[by.length-1]?`${N} is your strongest`:`${N} is ${a.perf>=72?"doing well":a.perf>=55?"doing an ordinary job":a.perf>=42?"struggling":"failing"}`;
 return`${care} ${dep}${done?`, and ${done} is already law`:""}.`}
const CXL_PJ={edu:"Free tutoring for local children.",hlt:"Care closer to home for people who go without.",wel:"Help for people who miss out on benefits they are owed.",hou:"Warmer, safer homes for older neighbors.",inf:"A safer way across for people on foot."};
function cxlFda(it,f){const d=((G.ex&&G.ex.dis)||[]).find(x=>x.id==it.did);return d&&G.S[d.st]?f(d):""}
const CXL_JUD={text:"goes by the words of the law",purp:"weighs what a law is for",prec:"follows earlier rulings",def:"is slow to overrule lawmakers"};
// What sets the three causes apart is where the state stands on each; the figure is the one the cause is judged on in two years.
function sigStand(k){
 const v=sigVal(k),home=sn(G.home),issue=SIGK[k],goal={job:"Lower unemployment",hou:"Bring housing costs down",cri:"Reduce violent crime"}[k];
 const others=Object.keys(G.S).filter(z=>z!==G.home).map(z=>issue.g(G.S[z])).filter(Number.isFinite);
 const n=others.filter(x=>x<v).length;
 const rank=!Number.isFinite(v)||!others.length?"":n>=others.length/2?`${home} has ${issue.by} than ${n} of the other ${others.length} states. `:
 n?`Only ${n} other state${n===1?"":"s"} ${n===1?"does":"do"} better than ${home}. `:`No other state does better than ${home}. `;
 return rank+goal+" and pass a law on it within two years.";
}
// Silence does what the "stay out of it" answer does, so the line under the card repeats what that answer warns of, instead of "nobody holds it against you".
function cxlHush(k){const t=CXL[k+":ign"];return typeof t=="string"?t.split(/(?<=\.) /).slice(1).join(" "):""}
function cxlOf(key){const m=/^([is]):(\d+):(.+)$/.exec(key);if(!m)return"";if(m[3]=="~"&&m[1]!="i"){/* what silence does to a story, where the game knows it */const z=G.sx.st.find(x=>x.id==+m[2]),w=z&&CXL[z.k+"/"+z.stg+":~"];return typeof w=="function"?w(z):w||(z?cxlHush(z.k+"/"+z.stg):"")}let s=null,it=null,k="",oid=m[3];if(m[1]=="s"){s=G.sx.st.find(x=>x.id==+m[2])}else{it=G.inbox.find(i=>i.id==+m[2]);if(it&&it.k=="sx")s=G.sx.st.find(x=>x.id==it.sid)}if(!s&&!it)return"";
 if(s){k=s.k+"/"+s.stg;if(s.k=="out"&&/^proj/.test(oid)){const pk=prjChoices().find((x,i)=>prjOption(x,i)===oid);return pk?`${CXL_PJ[pk]} It takes about a year and four decisions, and it may not open.`:""}if(s.k=="out"&&oid=="rv_meet")return"End the feud before the next race. They may turn you down.";if(s.k=="out"&&oid=="brd")return"Get a public post while you are out of office. The governor may say no.";
  if(s.k=="sig"&&/^k_/.test(oid))return sigStand(oid.slice(2));if(s.k=="pns"&&/^n\d/.test(oid))return"Their voice is one of the two you hear when a crisis comes."}
 else{k=it.k+"/"+(it.sub||"");if(it.k=="sto"&&(G.sto.find(x=>x.id==it.sid)||{}).k!="scandal")return"";if(it.sub=="nom"){const n=(G.ex&&G.ex.nom||[]).find(n=>n.id==it.nid);if(!n||!n.jud)return"";if(oid=="~"){const p=n.cands[nomStaffPick(n)];return p?`Your staff nominate ${p.nm}.`:""}if(oid=="auto")return"Let your staff weigh the record and the count for you.";const c=n.cands[+oid.slice(1)];return c?`Put a ${ph(c.ph)} judge who ${CXL_JUD[c.me]||"decides case by case"} on the court for years to come.`:""}
  if(it.k=="carry")return carrySay(it,oid);if(it.sub=="adr"&&/^k:/.test(oid)){const c=oid.slice(2);return cxlAdr(c,it.l||exLv())}}
 const x=CXL[k+":"+oid]||(oid==="~"?cxlHush(k):"");return typeof x=="function"?x(s,it):x||""}
