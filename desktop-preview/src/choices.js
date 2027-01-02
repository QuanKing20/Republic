"use strict";
// ===== Choices: what a decision touches before you make it, and what it did after (2026-12-28) =====
// One shared piece for every desk card (itemH) and every story (sxOptsH); no card is described by hand.
//   Before: each answer is tried on a COPY of the game: as things stand, with every die rolled low, with every die rolled high, and once reloaded.
//           Only what happens every time is stated as fact; what depends on the dice is listed as "Not certain"; no odds and no result are shown.
//           The copy is thrown away: the real game, its random stream and the save never change because a card was looked at.
//   After:  the real answer is recorded while it is applied, and the receipt (CXR) lists what actually changed. It is view state, never saved.
// Hooks: CXW (util.js) is the recorder that remember() and pub() write to; hnK reloads hn(), the game's fixed dice; rndB loads every die low or high.
// What the answer does in the world comes first: jobs, agencies, reserves, laws, and the question the matter is about (outlook.js).
// Limits: who minds and who gains is read at once. Votes and signatures are the exception: the roll call or the signing is held on
// the copy, because that is when people react to it. How a matter ends is foreseen only for the kinds outlook.js names, in words and as things stand.
const CXN=3,CXC=new Map(),CXNAV=new Set(["go","bill","talk","signask","hq","ok","norun"]);// "norun" opens the two-step decision not to run again, which says what it means; "ok" (Noted) only puts a notice away: it decides nothing, so it gets no consequences
let CXNO="",CXR=null,CXPRE=null,CXDRY=0,CXSIG="",CXT=0;

// ---------- reading a game: light, no writes ----------
// what an answer can set up for later without anyone reacting yet
const chxLater=()=>JSON.stringify([G.act,(G.sto||[]).map(s=>[s.id,s.st,s.stance]),(G.me.oo||{}),G.plat,G.ex&&[G.ex.pr,G.ex.cr],G.ct&&(G.ct.cs||[]).map(c=>[c.id,c.st,c.arg,c.theory,c.brief])]);
const chxAg=()=>{const o={};if(G.ex&&G.ex.ag&&G.off>=0){const l=G.off===2?"F":"S";for(const a of Object.values(G.ex.ag[l]||{}))if(a&&a.id)o[l+"|"+a.id]=[a.mor||0,a.stf||0,a.head,a.bk||0]}return o};
function chxSnap(sid){const s=sid!=null&&G.sx?G.sx.st.find(x=>x.id==sid):null,o={cap:G.cap,bud:G.bud||0,cash:G.cash||0,cr:G.cr,grp:{},dl:new Map(),ob:new Set(),cmt:new Map(),news:(G.news||[])[0]||null,fav:null,res:null,nid:null,org:(G.me.oo||{}).org,act:chxLater(),std:new Map((G.sto||[]).map(s=>[s.id,s.stance])),con:new Map((G.con||[]).map(c=>[c.id,{m:c.mood||0,cs:!!c.cs}])),ag:chxAg(),eg:G.camp&&!G.camp.dead?(G.camp.eg||[]).length:0,law:new Set((G.laws||[]).slice(0,40)),oid:G.ex?G.ex.oid||0:0,rm:{...(G.ex&&G.ex.rm)},s:s?{open:s.open,stg:s.stg,d:JSON.stringify(s.d||{})}:null};
 for(const g in G.grp||{})o.grp[g]=G.grp[g].rel;for(const d of G.dl||[])o.dl.set(d.id,d.st);for(const x of G.ob||[])o.ob.add(x.id+x.st);
 for(const b of G.bills||[])if(b.sp&&b.sp.id===0)o.cmt.set(b.id,Object.keys(b.cmt||{}).filter(k=>b.cmt[k]>0).length);
 try{if(G.camp&&!G.camp.dead){const c=G.camp.cs[G.me.id];if(c)o.fav=c.fav,o.cp={gnd:c.gnd||0,nid:c.nid||0,prep:Math.min(2,c.prep||0),vl:G.camp.vl||0}}}catch(e){}
 if(G.S[G.home])o.res=G.S[G.home].res*G.S[G.home].pop;/* res is dollars per resident, pop is millions */if(typeof G.me.nid=="number")o.nid=G.me.nid;o.sig=typeof petHave=="function"?petHave("seat"):0;return o}
// The difference between two moments, as facts. k identifies the same fact across tries, d is its direction, w its size.
function chxFacts(a,rec,sid){const b=chxSnap(sid),F=[],put=x=>F.push(x),who1=new Map();
 for(const e of rec){if(e.jobs){if(e.st!=G.home)continue;const p=F.find(x=>x.t=="jobs");if(p)p.w+=e.jobs;else put({t:"jobs",k:"jobs",w:e.jobs});continue}
  if(e.pub){if(!e.w)continue;const p=F.find(x=>x.t=="pub");if(p){p.w+=e.w;if(Math.abs(e.w)>Math.abs(p.top||0)){p.txt=e.tx;p.top=e.w}}else put({t:"pub",k:"pub",w:e.w,top:e.w,txt:e.tx});continue}
  if(!e.w)continue;const key=e.id!=null?e.id:e.nm,p=who1.get(key);if(p){p.w+=e.w;if(Math.abs(e.w)>=Math.abs(p.top)){p.txt=e.tx;p.top=e.w}}else{const x={t:"who",k:"who:"+key,id:e.id,nm:e.nm,w:e.w,top:e.w,txt:e.tx};who1.set(key,x);put(x)}}
 for(const g in b.grp){const w=b.grp[g]-(a.grp[g]||0);if(Math.abs(w)>=.5)put({t:"grp",k:"grp:"+g,g,w})}
 for(const d of G.dl||[]){const was=a.dl.get(d.id);if(was===undefined){if(d.st=="open"&&(d.by=="me"||d.by=="them"))put({t:"deal",k:"deal:"+d.by+d.k+":"+d.t,by:d.by,dk:d.k,txt:d.t,due:d.due,bill:d.bill,mid:d.mid,w:0})}
  else if(was=="open"&&(d.st=="kept"||d.st=="broken"))put({t:"word",k:"word:"+d.id+d.st,by:d.by,ok:d.st=="kept",txt:d.t,mid:d.mid,w:d.st=="kept"?1:-1})}
 for(const x of G.ob||[])if(x.st=="open"&&!a.ob.has(x.id+x.st)&&x.db===0)put({t:"owe",k:"owe:"+x.cr,id:x.cr,w:0});
 for(const q of G.bills||[])if(b.cmt.has(q.id)&&a.cmt.has(q.id)){const n=b.cmt.get(q.id)-a.cmt.get(q.id);if(n)put({t:"cmt",k:"cmt:"+q.id,txt:q.t,w:n})}
 for(const[k,l]of[["bud","Office budget"],["cash","Campaign funds"]]){const w=k=="cash"&&a.cr!=null&&b.cr!=null?(b.cr-a.cr)/cashF():b[k]-a[k];/* funds are shown in the units of the race; a change of race alone moves no money */if(Math.abs(w)>=.5)put({t:"mny",k:"mny:"+k,f:k,lab:l,w})}
 for(const[id,c]of b.con){const p=a.con.get(id);if(!p)continue;if(Math.abs(c.m-p.m)>=.1)put({t:"con",k:"con:"+id,id,w:c.m-p.m});if(c.cs&&!p.cs)put({t:"case",k:"case:"+id,id,w:0})}
 for(const k in b.ag){const p=a.ag[k],c=b.ag[k];if(!p||p[2]!==c[2])continue;const m=c[0]-p[0],f=c[1]-p[1],n=Math.round((c[3]-p[3])*12);if(Math.abs(n)>=6)put({t:"agb",k:"agb:"+k,ag:k,w:n});if(Math.abs(f)>=1)put({t:"agf",k:"agf:"+k,ag:k,w:f});else if(Math.abs(m)>=1)put({t:"agm",k:"agm:"+k,ag:k,w:m})}
 if(b.eg>a.eg)put({t:"eg",k:"eg",w:1});
 for(const l of(G.laws||[]).slice(0,3))if(!a.law.has(l))put({t:"law",k:"law:"+l.t,txt:l.t,w:0});
 for(const x of(G.ex&&G.ex.ord)||[])if(x.id>=a.oid&&x.st=="active"){const y=x.kind=="rule"&&x.refs[0],L=y&&((G.S[y[0]]||{}).laws||[]).find(l=>l.id==y[1]),d=L&&((L.items||[]).map(i=>i.p).find(p=>p.t=="reg")||{}).d;put({t:"ord",k:"ord:"+x.nm,txt:x.nm,w:0,d,half:/^Revised/.test(x.nm)})}
 // A department rule: dropped, or adopted without changing the rules on business (then no order records it).
 for(const[k,v]of Object.entries(b.rm)){const p=a.rm[k],nm=k.slice(2);if(p&&p[0]==v[0]&&p[1]==v[1]||v[1]&&F.some(f=>f.t=="ord"&&f.txt.endsWith(nm)))continue;put({t:"rul",k:"rul:"+nm+v[1],txt:nm,ok:v[1],w:0})}
 if(b.cap!==a.cap)put({t:"cap",k:"cap",w:b.cap-a.cap});
 if(a.res!=null&&b.res!=null&&Math.abs(b.res-a.res)>=.5)put({t:"res",k:"res",w:b.res-a.res});
 if(b.sig>a.sig)put({t:"sig",k:"sig",w:b.sig-a.sig});
 if(a.fav!=null&&b.fav!=null&&Math.abs(b.fav-a.fav)>=.1)put({t:"fav",k:"fav",w:b.fav-a.fav});
 if(a.nid!=null&&b.nid!=null&&Math.abs(b.nid-a.nid)>=.05)put({t:"nid",k:"nid",w:b.nid-a.nid});
 if(a.cp&&b.cp){const d=k=>b.cp[k]-a.cp[k];if(Math.abs(d("gnd"))>=.5)put({t:"gnd",k:"gnd",w:d("gnd")});if(Math.abs(d("nid"))>=.5&&!F.some(f=>f.t=="nid"))put({t:"nid",k:"nid",race:1,w:d("nid")});if(d("prep"))put({t:"prep",k:"prep",w:d("prep"),n:b.cp.prep});if(d("vl")>0)put({t:"vl",k:"vl",w:d("vl")})}
 if(typeof a.org=="number"&&typeof b.org=="number"&&Math.abs(b.org-a.org)>=.01)put({t:"org",k:"org",w:b.org-a.org});
 if((G.news||[])[0]&&G.news[0]!==a.news)put({t:"news",k:"news",txt:G.news[0].h,w:0});
 if(a.s&&b.s){if(a.s.open&&!b.s.open)put({t:"end",k:"end",w:0});else if(a.s.stg!==b.s.stg)put({t:"stg",k:"stg",w:0});else if(a.s.d!==b.s.d||a.act!==b.act)put({t:"set",k:"set",w:0})}
 else if(a.act!==b.act){const L=(G.sto||[]).find(x=>x.k=="lead"&&x.st=="open"&&x.stance&&x.stance!==a.std.get(x.id));put(L?{t:"side",k:"side",w:0,side:L.stance,a:L.lid,b:L.mid}:{t:"set",k:"set",w:0})}
 return F}

// ---------- trying an answer on a copy ----------
// Tries the answer behind a key on a copy of the game: {facts, roll, sid}, or null if the answer refused or failed. Everything outside G that an answer can touch is put back.
// The plan is made INSIDE the trial, when G is already the copy, so nothing it looks up can be a piece of the real game. (A plan made outside once held the real bill, and drawing the card signed and vetoed it.)
function chxTry(key,seed){const g0=G,keep=[ICH,STC,CD,R,tab,msg,IX,SXV,CHV,PRO,TTL,TXT,TTLX,DR,DRC,DFID,CXW,CXREV,hnK,rndB,rndH,rndN,CXO,CBCQ,CBCM,HM,CHVO,DKS,QREP],why=[...CHWHY],q0=typeof CAST!="undefined"?CAST.quiet:0,rk=typeof CAST!="undefined"?[...CAST.rank]:null;
 const f0=[render,talk,signAsk,sxOpenFile,qrOpen,sv];let out=null;CXDRY++;
 try{G=structuredClone(g0);if(G.cr!=null)cashInit(G);/* a copy loses the link between campaign funds and the account behind them (contest.js) */IX=null;cbcReset();if(typeof CAST!="undefined")CAST.quiet=1;
  render=talk=signAsk=sxOpenFile=qrOpen=()=>{};sv=()=>true;
  if(seed){R=(R^Math.imul(seed,0x9e3779b1))|0;if(G.sx&&G.sx.r!=null)G.sx.r=(G.sx.r^Math.imul(seed,0x85ebca6b))|0;hnK=seed*1.618;rndN=0;rndB=seed==1||seed==-1?-1:seed==2||seed==-2?1:0;rndH=seed==1||seed==-2?-1:seed==2||seed==-1?1:0}
  const p=chxPlan(key);if(!p)return null;const sid=p.sid,a=chxSnap(sid);CXW=[];CXO={p:null,cid:p.aim&&p.aim.cid};const ok=p.fn();out=chxFacts(a,CXW,sid);out.roll=p.roll;out.auto=p.auto;if(p.aim)out.ask={...p.aim,read:null};if(ok===false){if(out.some(f=>f.t!="set"))out.push({t:"open",k:"open",w:0,sig:out.some(f=>f.t=="sig")});else{out=null;CXNO=String(msg||"")}}
  if(out&&p.aim){CXW=null;rndN=0;try{out.aim=p.aim.read()}catch(e){out.aim=null}out.far=G.n.q>g0.n.q;
   // with fair dice a chance that was noted says more than the way this one try fell
   if(!rndB&&out.aim!=null&&!p.aim.num&&CXO.p!=null)out.aim=CXO.p}if(out&&p.auto)out.you=p.you()}
 catch(e){out=null}
 finally{G=g0;[ICH,STC,CD,R,tab,msg,IX,SXV,CHV,PRO,TTL,TXT,TTLX,DR,DRC,DFID,CXW,CXREV,hnK,rndB,rndH,rndN,CXO,CBCQ,CBCM,HM,CHVO,DKS,QREP]=keep;[render,talk,signAsk,sxOpenFile,qrOpen,sv]=f0;CHWHY.clear();for(const[k,v]of why)CHWHY.set(k,v);if(rk){CAST.quiet=q0;CAST.rank.clear();for(const[k,v]of rk)CAST.rank.set(k,v)}CXDRY--}
 return out}
// What "do this answer" means for a key: i:<item>:<answer>, s:<story>:<answer>, and ~ for leaving it unanswered.
// Other panels join with a prefix of their own: CXP.<prefix>=rest=>fn, where fn applies the choice (and returns false if it is refused). See chxAct.
const CXP={};
function chxPlan(key){const x=/^([a-z]{2,}):(.*)$/.exec(key);if(x)return CXP[x[1]]?{sid:null,fn:CXP[x[1]](x[2])}:null;const m=/^([is]):(\d+):(.+)$/.exec(key);if(!m)return null;const id=+m[2],oid=m[3];
 if(m[1]=="s"){const s=G.sx.st.find(x=>x.id==id);if(!s)return null;
  if(oid=="~"){const it=G.inbox.find(i=>i.st=="open"&&sxReceiptMatches(s,i));return it?{sid:id,aim:cxaOf(s,"~"),fn:()=>chxLapse(it.id)}:null}
  if(s.k=="pvs"&&(oid=="sign"||oid=="veto")){const bid=s.d.bid;if(G.bills.some(x=>x.id==bid))return{sid:null,roll:"When the quarter ends",fn:()=>{const b=G.bills.find(x=>x.id==bid);xSet(bid,oid=="sign"?1:0);execStep(b)}}}
  return{sid:id,aim:cxaOf(s,oid),fn:()=>sxDo(id,oid)!==""}}
 const it=G.inbox.find(i=>i.id==id);if(!it||it.st!="open")return null;const sid=it.k=="sx"?it.sid:null,aim=sid!=null?cxaOf(G.sx.st.find(x=>x.id==sid)||{},oid):null;
 if(oid=="~")return{sid,aim,fn:()=>chxLapse(id)};
 if(it.k=="vote"){let won=null,you=null;const b0=G.bills.find(x=>x.id==it.bill),aim=b0?{...cxaVote(b0),read:()=>won}:null;
  return{sid,aim,auto:oid=="auto",you:()=>you,roll:"When the roll is called",fn:()=>{inboxAct(id,oid);const b=G.bills.find(x=>x.id==it.bill);if(!b||b.ch!==pch())return false;const path=fpath(b),r=chamberVote(b,b.ch,b.ver[b.ch]||b.p,"passage");won=cxaPassed(b,b.ch,path,r);you=(r.M.find(m=>m.P)||{}).v;relUpdate(r.M,b,r.yes)}}}
 return{sid,aim:it.k=="con"&&oid=="help"?cxaCase(it.cid):it.sub=="frd"&&oid=="rebut"?cxaFired(it):aim,fn:()=>{inboxAct(id,oid);const x=G.inbox.find(i=>i.id==id);if(x&&/no longer (available|applicable|pending)/.test(x.res||"")){msg=x.res;return false}return!x||x.st!="open"}}}
// Letting an answer lapse: only this item reaches its deadline on the copy.
function chxLapse(id){for(const i of G.inbox)if(i.st=="open")i.due=i.id==id?G.n.q:G.n.q+99;const it=G.inbox.find(i=>i.id==id);if(it.k=="sx"){const s=G.sx.st.find(x=>x.id==it.sid);if(s){s.due=G.n.q;delete it.stage;it.dl=0;it.q=G.n.q;it.stage=s.stg}}expireInbox()}
// Facts seen in every try (the real one included) are sure; the rest are possible. A fact that changes direction between tries is possible, not sure.
const chxSg=x=>x.w>0?1:x.w<0?-1:0;
function chxMerge(runs){const sure=[],may=[],seen=new Set();for(const r of runs)for(const f of r){const id=f.k+"|"+chxSg(f);if(seen.has(id))continue;seen.add(id);const all=runs.map(z=>z.find(x=>x.k===f.k&&chxSg(x)===chxSg(f)));
  if(all.every(Boolean)){const lo=all.reduce((p,c)=>Math.abs(c.w)<Math.abs(p.w)?c:p),x={...lo};if(!all.every(c=>c.txt===lo.txt)&&f.t!="deal"&&f.t!="word")delete x.txt;sure.push(x)}else may.push(f)}
 return{sure,may}}
const chxSig=()=>[G.careerId||"",G.n.q,CXREV,G.cap,G.bud,G.cash,R,G.sx?G.sx.r:0,G.iid,G.did,G.off,G.inbox.filter(i=>i.st=="open").length].join("|");
// One try per call, so the page never waits; returns the finished answer or null while there is more to do.
function chxStep(key){const sg=chxSig();if(sg!==CXSIG){CXC.clear();CXSIG=sg}let c=CXC.get(key);if(!c)CXC.set(key,c={runs:[]});if(c.out)return c.out;
 CXNO="";const n=c.runs.length+(c.fair?c.fair.length:0),/* an answer that works with today's facts can be missing from a try with other hidden facts; the working try stands in */r=chxTry(key,n)||c.runs[0]||null;if(!r)return c.out={none:1,no:CXNO};
 if(c.fair)c.fair.push(r?r.aim:null);else{c.runs.push(r);if(c.runs.length<=CXN)return null;c.fair=[r.aim]}
 // a yes-or-no question about the world is asked again with fresh dice until the word for it is safe; the try with the game's real dice never counts
 const A=c.runs[0].ask,lo=c.runs[1].aim,hi=c.runs[2].aim,/* an answer settled in a later quarter is never called certain: a rival, a storm or the player's own next step can still change it */far=c.runs.some(x=>x&&x.far);// "yes" and "no" are only said when luck and hidden facts could not have changed it: the same answer must also hold for good dice on a bad hidden fact, and the reverse
 if(A&&!A.num&&!far&&!c.x&&lo!=null&&lo===hi&&c.fair.length>=5&&c.fair.every(v=>v===lo)){c.x=[-1,-2].map(k=>{const t=chxTry(key,k);return t?t.aim:null});c.xs=c.x.every(v=>v===lo)}
 const lv=far||c.x&&!c.xs?null:hi;if(A&&!A.num&&!c.fair.every(v=>v==null)&&cxaMore(lo,lv,c.fair))return null;
 const aim=!A?null:A.num?{num:1,n:c.runs[3].aim,say:A.say}:{q:A.q,s:A.s,lv:cxaLevel(lo,lv,c.fair)},you=c.runs[0].auto&&c.runs.every(x=>x.you===c.runs[0].you)?c.runs[0].you:null;
 c.out={...chxMerge(c.runs),roll:c.runs[0].roll,aim,you,torn:!!c.runs[0].auto&&you==null,why:cxlOf(key)};return c.out}
function chxNow(key){let o=null;for(let i=0;i<40&&!o;i++)o=chxStep(key);return o}

// ---------- words ----------
const chxAmt=(w,a,b,c)=>{const x=Math.abs(w);return x>=c?"much ":x>=b?"":x>=a?"a little ":"slightly "};
const chxCut=(t,n)=>{t=String(t||"").trim().replace(/[.]$/,"");return t.length>n?t.slice(0,n-1).replace(/\s+\S*$/,"")+"…":t};
const chxNm=f=>{const m=f.id!=null?who(f.id):null;return m?m.nm:f.nm||"Someone"};
// One fact as {dir, m (whose face), h (html)}. past=1 for the receipt.
function chxSay(f,past,o={}){const up=f.w>0,dir=f.w>0?"up":f.w<0?"dn":"eq",B=t=>`<b>${esc(t)}</b>`;
 switch(f.t){
  case"who":{const m=f.id!=null?who(f.id):null;return{dir,m,h:`${B(chxNm(f))} ${past?"is":"will be"} ${chxAmt(f.w,1,2.5,6)}${up?"warmer":"cooler"} toward you.${f.txt&&!o.brief?` <i>${past?"Remembers":"Will remember"}: ${esc(chxCut(f.txt,96))}.</i>`:""}`}}
  case"grp":return{dir,ic:"handshake",h:`${B("The "+GNAME(f.g).replace(/^The /,""))} ${past?(/ers$/.test(GNAME(f.g))?"think":"thinks"):"will think"} ${chxAmt(f.w,1.5,3,8)}${up?"better":"worse"} of you.`};
  case"pub":return{dir,ic:"people",h:`${B("Voters")} ${past?"hold":"will hold"} it ${up?"in your favor":"against you"}${Math.abs(f.w)<.5?", mildly":Math.abs(f.w)>=2?", strongly":""}.${f.txt&&!o.brief?` <i>On your record: ${esc(chxCut(f.txt,96))}.</i>`:""}`};
  case"deal":return f.by=="me"?{dir:"tie",ic:"quill",h:`${B(past?"You gave your word":"You give your word")}: ${esc(chxCut(f.txt,100))}${f.due!=null?`, by ${esc(qlab(f.due))}`:""}.${past?"":{trade:" Break it and they turn on you, and word gets around.",pledge:" Break it and it costs you far more than you gain today."}[f.dk]||""}`}:{dir:"up",ic:"quill",h:chxTheirs(f,past)};
  case"jobs":return{dir,h:`${B("About "+Math.max(1,Math.round(Math.abs(f.w)/(Math.abs(f.w)>=1000?100:10))*(Math.abs(f.w)>=1000?100:10)).toLocaleString("en-US")+" jobs")} ${past?(up?"saved or added":"lost"):(up?"will be saved or added":"will be lost")} in ${esc(sn(G.home))}.`};
  case"agb":{const[l,a]=f.ag.split("|");return{dir:up?"dn":"up",h:`${B("The "+agNm(l,a))}: about ${Math.abs(f.w)} ${up?"more":"fewer"} people waiting on their cases.`}}
  case"word":return f.by=="me"?{dir:f.ok?"up":"dn",ic:"quill",h:(f.ok?`${B(past?"You kept your word":"Keeps your word")}: ${esc(chxCut(f.txt,100))}.`:`${B(past?"You broke your word":"Breaks your word")}: ${esc(chxCut(f.txt,100))}.`)+chxHeld(f,past)}:{dir:f.ok?"up":"dn",ic:"quill",h:f.ok?`${B("A promise to you is kept")}: ${esc(chxCut(f.txt,80))}.`:`${B("A promise to you is broken")}: ${esc(chxCut(f.txt,80))}.`};
  case"owe":return{dir:"tie",m:who(f.id),h:`${past?"You now owe":"You will owe"} ${B(chxNm(f))} a favor.`};
  case"cmt":return{dir,ic:"ballot",h:`${B(Math.abs(f.w)==1?"One vote":Math.abs(f.w)+" votes")} ${past?(up?"committed to":"lost on"):(up?"will be committed to":"will be lost on")} your “${esc(chxCut(f.txt,60))}”.`};
  case"mny":return{dir,ic:"coin",h:`${B(f.lab)} ${up?"+":"−"}${esc(f.f=="bud"?omny(Math.abs(f.w)):hqMoney(Math.abs(f.w)))}.`};
  case"cap":return{dir:"cost",ic:"clock",h:`${B(Math.abs(f.w)==1?"One schedule slot":Math.abs(f.w)+" schedule slots")} ${up?"freed":past?`used; ${G.cap} left this quarter`:"used"}.`};
  case"res":return{dir,ic:"coin",h:`${B("State reserves")} ${up?"+":"−"}${esc(usdM(Math.abs(f.w)))}.`};
  case"fav":return{dir,ic:"people",h:`${B("Your image in this race")} ${past?(up?"improved":"slipped"):(up?"improves":"slips")}.`};
  case"nid":return{dir,ic:"mic",h:`${B(up?"More":"Fewer")} ${f.race?"voters in this race":"people"} ${past?"know":"will know"} your name.`};
  case"gnd":return{dir,ic:"people",h:`${B("Your campaign organization")} ${past?(up?"grew":"shrank"):(up?"grows":"shrinks")}${Math.abs(f.w)<3?" a little":""}.`};
  case"prep":return{dir,ic:"mic",h:`${B("Debate practice")}: ${f.n} of 2 sessions done.`};
  case"vl":return{dir,ic:"people",h:`${B("A class of volunteer leaders")} ${past?"is trained":"will be trained"}.`};
  case"org":return{dir,ic:"people",h:`${B("Your organization")} ${past?(up?"grew":"shrank"):(up?"grows":"shrinks")}.`};
  case"con":{const J=(f.ids||[f.id]).map(i=>(G.con||[]).find(x=>x.id==i)).filter(Boolean),N=J.map(c=>B(c.nm)+(c.job&&!past&&J.length<3?`, ${esc(c.job)},`:"")),nm=N.length?N.length<3?N.join(" and "):N.slice(0,-1).join(", ")+" and "+N[N.length-1]:B("The writer"),many=J.length>1;return{dir,ic:"people",h:`${nm} ${past?many?"are":"is":"will be"} ${Math.abs(f.w)<.6?"a little ":""}${up?"more satisfied with you":"let down"}.`}}
  case"side":{const w=who(f.side=="chal"?f.b:f.a),l=who(f.side=="chal"?f.a:f.b);return{dir:"tie",ic:"people",h:f.side=="stay"||!w||!l?`${B("Whoever wins")} will remember, mildly, that you stayed out. The caucus votes next quarter.`:`${B("You take a side.")} If ${B(w.nm)} wins, you have a friend at the top. If ${B(l.nm)} wins, that is remembered against you. The caucus votes next quarter.`}}
  case"case":return{dir:"tie",ic:"quill",h:`${B("Your office takes the case.")} A report comes next quarter.`};
  case"agf":case"agm":{const[l,a]=f.ag.split("|");return{dir,ic:"book",h:`${B("The "+agNm(l,a))}: ${f.t=="agf"?(up?"more staff":"fewer staff"):`morale ${past?(up?"rose":"fell"):(up?"rises":"falls")}`}.`}}
  case"eg":return{dir:"up",ic:"people",h:`${B("The endorsement")} ${past?"counts":"will count"} for you in this race.`};
  case"law":return{dir:"eq",ic:"book",h:`${B(chxCut(String(f.txt).replace(/^\[Federal\] /,""),80))} becomes law.`};
  case"ord":return{dir:"eq",ic:"book",h:`${B(chxCut(f.txt,80))} ${past?"is now in force":"takes effect"}.${f.d?` ${G.off==2?"Federal":"State"} regulation ${past?"got":"gets"} ${f.d>0?"tighter":"looser"}${f.half?", half as much as drafted":""}.`:""}`};
  case"rul":return{dir:"eq",ic:"book",h:f.ok?`${B("The department "+(past?"adopted":"adopts")+" the rule.")} It changes how its programs run.`:`${B("The rule "+(past?"was":"is")+" dropped.")} The department cannot propose it again for two years.`};
  case"open":return{dir:"eq",ic:"book",h:f.sig?B("The decision stays open."):`${B("You learn more first.")} The decision stays open.`};
  case"sig":return{dir:"up",ic:"book",h:`${B(Math.round(f.w)+" valid signatures")} ${past?"were added to":"for"} your petition.`};
  case"news":return{dir:"eq",ic:"news",h:past?`${B("In the papers")}: “${esc(chxCut(f.txt,110))}”.`:`${B("The papers")} will report it.`};
  case"end":return{dir:"eq",ic:"book",h:past?`${B("This file is closed.")}`:`${B("Closes this file")} for good.`};
  case"stg":return{dir:"eq",ic:"book",h:past?`${B("The matter has moved on")} to its next stage.`:`${B("Opens the next part")} of this story.`};
  case"set":return{dir:"eq",c:" chx-set",ic:"clock",h:`${B("The result comes later.")} You will see it in a quarter or more.`}}
 return null}
function chxTheirs(f,past){const n=`<b>${esc(f.mid!=null&&who(f.mid)?who(f.mid).nm:f.dk=="sign"?"The executive":"They")}</b>`;return f.dk=="vote"?`${n} ${past?"promised you":"will promise you"} a vote for “${esc(chxCut(f.txt,80))}”.`:`${n} ${past?"owes you":"will owe you"} this: ${esc(chxCut(f.txt,100))}.`}
const CXORD={jobs:.05,agb:.3,side:1,ord:.2,rul:.2,open:1,con:2.5,case:1.4,agf:.3,agm:1,eg:1.3,law:.1,word:0,deal:1,owe:1.5,who:2,grp:3,pub:3.5,cmt:1.2,fav:3.2,gnd:2.8,vl:2.7,prep:2.9,nid:4,org:4,res:.4,mny:5,cap:6,news:7,end:8,stg:8,set:9};
// Most telling first. People count by how strongly they react; a crowd is summed up in one line.
function chxOrder(F){const w=f=>f.t=="pub"&&Math.abs(f.w)>=2?.5:CXORD[f.t]-(f.t=="who"||f.t=="grp"||f.t=="pub"?Math.min(1.9,Math.abs(f.w)/5):0);return F.slice().sort((a,b)=>w(a)-w(b)||Math.abs(b.w)-Math.abs(a.w))}
// Your word, the voters who hold it against you and the group you gave it to are one matter, said once.
function chxFold(F){const W=F.find(f=>f.t=="word"&&f.by=="me"&&f.txt);if(!W)return F;const g=F.find(f=>f.t=="grp"&&String(W.txt).includes(GNAME(f.g).replace(/^The /,""))&&(f.w>0)==!!W.ok),p=F.find(f=>f.t=="pub"&&f.txt&&String(f.txt).includes(String(W.txt).slice(0,40))&&(f.w>0)==!!W.ok);
 return g||p?F.filter(f=>f!==g&&f!==p).map(f=>f===W?{...W,held:[g&&1,p&&1,(g&&Math.abs(g.w)>=8)||(p&&Math.abs(p.w)>=2)?1:0]}:f):F}
function chxHeld(f,past){if(!f.held)return"";const[g,p,s]=f.held;return` ${g&&p?"The group and the voters":g?"The group":"Voters"} ${past?(g&&!p?"holds":"hold"):"will hold"} it ${f.ok?"in your favor":"against you"}${s?", strongly":""}.`}
function chxCrowd(F,max){const P=F.filter(f=>f.t=="who").sort((a,b)=>Math.abs(b.w)-Math.abs(a.w));if(P.length<=max)return{F,more:""};const drop=new Set(P.slice(max)),u=[...drop].filter(f=>f.w>0).length,d=drop.size-u;
 return{F:F.filter(f=>!drop.has(f)),more:`${drop.size} other${drop.size==1?"":"s"} will notice: ${[u?u+" warmer":"",d?d+" cooler":""].filter(Boolean).join(", ")}.`}}
const CXARR={up:"▲",dn:"▼",tie:"●",cost:"●",eq:"●"},CXARL={up:"Good for you: ",dn:"Costs you: ",tie:"Binds you: ",cost:"Costs: ",eq:""};
// Someone without a painting has a name plate, which is unreadable this small: then the name alone is enough.
function chxFace(m){const p=m&&typeof portrait=="function"?portrait(m,26):"";return p&&!/pf-plate/.test(p)?`<span class="chx-p" aria-hidden="true">${p}</span>`:""}
function chxLi(x){return x?`<li class="chx-${x.dir}${x.c||""}"><span class="chx-a" aria-hidden="true">${CXARR[x.dir]}</span>${chxFace(x.m)}<span><span class="chx-sr">${CXARL[x.dir]}</span>${x.h}</span></li>`:""}
// A price is never folded away: when the leading lines show nobody minding, the person, group or voters who mind most are shown with them.
const chxMinds=f=>f.w<0&&["who","grp","pub","con"].includes(f.t);
function chxTop(S,n){const top=S.slice(0,n),bad=top.some(f=>chxMinds(f)||f.t=="word"&&!f.ok)?null:S.slice(n).find(chxMinds);return bad?[...top,bad]:top}
// The lines under one answer: the two things that matter most, what is not certain, and the rest on request.
// First what it does in the world and what it aims for, then who minds; the rest opens on request.
// The facts of an answer that are told (S), and what depends on the dice (may).
function chxTold(o,lab){const paid=/slot|\$/i.test(lab||"");let S=chxFold(o.sure).filter(f=>!(f.t=="cap"||f.t=="mny"&&paid||(f.t=="set"||f.t=="stg")&&(o.roll||o.why||cxaH(o.aim,1))));const c=chxCrowd(S,4);S=chxOrder(c.F);{const A=S.filter(f=>f.t=="con"),a=A[0],T=a?A.filter(x=>x.w>0==a.w>0&&Math.abs(x.w)<.6==Math.abs(a.w)<.6):[];if(T.length>1)S=S.filter(f=>f===a||!T.includes(f)).map(f=>f===a?{...a,ids:T.map(x=>x.id)}:f)}/* writers who feel the same are one line */const real=S.filter(f=>f.t!="set");if(real.length>1||real.some(f=>["deal","case","open","law","ord","rul","eg","side"].includes(f.t)))S=real;
 return{S,c,may:chxMays(o.may.filter(f=>!["cap","mny","set","news"].includes(f.t)&&!S.some(x=>x.k==f.k)))}}
// "Not certain" lines that stand under every answer of a card help nobody choose: they are said once, at the foot of the card. Only when every answer has been read.
function chxSame(key){const m=/^([is]):(\d+):/.exec(key);if(!m||CXSIG!==chxSig())return[];let O=null;if(m[1]=="i"){const it=G.inbox.find(i=>i.id==+m[2]);O=it&&it.k!="vote"&&it.opts.filter(o=>!CXISNAV(o.id))}else{const s=G.sx&&G.sx.st.find(x=>x.id==+m[2]),a=s&&sxStatus(s).a;O=a&&a.opts.filter(o=>!o.lock)}
 if(!O||O.length<2)return[];const L=[];for(const o of O){const x=chxOut(m[0]+o.id);if(!x||x.none||x.torn||x.you!=null)return[];L.push(chxTold(x,o.l).may)}return L[0].filter(t=>L.every(l=>l.includes(t)))}
function chxBodyH(o,lab,same,one){if(!o)return"";if(o.none)return o.no?`<p class="chx-0">${esc(chxCut(o.no.replace(/([.!?])\s.*$/,"$1"),170))}.</p>`:"";const aim=cxaH(o.aim,1),why=o.why?`<p class="chx-w0">${esc(o.why)}</p>`:"";
 if(o.torn)return`<p class="chx-0">You have not made up your mind. It could go either way.</p>`;
 if(o.you!=null)return`<p class="chx-0">You would vote <b>${["Nay","Yea","Present"][o.you]||"Not Voting"}</b>.</p>`;
 const T=chxTold(o,lab),S=T.S,c=T.c,may=T.may.filter(t=>!(same||[]).includes(t)),fold=!!aim&&may.length>0,top=one&&(aim||why||may.length)?[]:chxTop(S,one||may.length&&!fold?1:2),rest=S.filter(f=>!top.includes(f)),k=rest.length+(c.more?1:0)+(fold?1:0);
 const li=top.map(f=>chxLi(chxSay(f,0,{brief:1}))).join(""),more=rest.map(f=>chxLi(chxSay(f,0))).join("")+(c.more?`<li class="chx-eq chx-more"><span class="chx-a" aria-hidden="true">●</span><span>${esc(c.more)}</span></li>`:""),mayH=may.length?`<p class="chx-m"><b>Not certain:</b> ${may.join("; ")}.</p>`:"";
 return`${aim}${why}${o.roll&&li&&!aim?`<small class="chx-k">${esc(o.roll)}</small>`:""}${li?`<ul>${li}</ul>`:may.length||aim||why||T.may.length?"":`<p class="chx-0">Nobody holds it for or against you right away.</p>`}${fold||one?"":mayH}${k||one&&mayH?`<details class="chx-d"><summary>${one&&!top.length?"What it changes":`${k} more effect${k==1?"":"s"}`}</summary>${more?`<ul>${more}</ul>`:""}${fold||one?mayH:""}</details>`:""}`}
// What depends on the dice. The same person or crowd that could go either way is said once, that way.
function chxMays(M){const both=new Set(M.filter(f=>M.some(g=>g.k===f.k&&chxSg(g)===-chxSg(f)&&f.w)).map(f=>f.k)),out=[],seen=new Set(),L=chxOrder(M),P=L.filter(f=>f.t=="who");
 for(const f of L){if(seen.has(f.k)||f.t=="who"&&P.length>2&&f!==P[0])continue;seen.add(f.k);const t=both.has(f.k)&&["who","pub","grp","fav"].includes(f.t)?`${f.t=="who"?esc(chxNm(f)):f.t=="pub"?"voters":f.t=="grp"?"the "+esc(GNAME(f.g).replace(/^The /,"")):"your image"} could go either way`:chxMay(f);if(t)out.push(t)}
 return out.slice(0,2)}
function chxMay(f){const up=f.w>0;switch(f.t){case"who":return`${esc(chxNm(f))} may ${up?"warm":"cool"} to you`;case"grp":return`the ${esc(GNAME(f.g).replace(/^The /,""))} may think ${up?"better":"worse"} of you`;case"pub":return`voters may hold it ${up?"in your favor":"against you"}`;case"end":return"it may close the file";case"stg":return"it may move the matter on";case"deal":return f.by=="me"?"you may give your word":"you may be promised a vote";case"word":return f.ok?"a promise may be kept":"a promise may be broken";case"cmt":return up?"you may gain a vote":"you may lose a vote";case"fav":return`your image may ${up?"improve":"slip"}`;case"nid":return"more people may learn your name";case"owe":return`you may owe ${esc(chxNm(f))} a favor`;case"res":return`state reserves may ${up?"grow":"shrink"}`;case"con":return`the writer may think ${up?"better":"worse"} of you`;case"ord":case"law":return"it may take effect";case"eg":return"";case"agf":case"agm":{const[l,a]=f.ag.split("|");return`the ${esc(agNm(l,a))} may ${f.t=="agf"?(up?"gain":"lose")+" staff":(up?"gain":"lose")+" morale"}`};case"gnd":case"org":return`your organization may ${up?"grow":"shrink"}`}return""}

// ---------- on the page ----------
const chxLive=()=>typeof document!="undefined"&&!!document.body&&typeof document.body.appendChild=="function"&&typeof structuredClone=="function"&&typeof setTimeout=="function";
// A card fills in all at once, when every answer on it has been read, and then each row is as tall as its longest answer: no room is left over.
// Shown for the first time, it is read before the page is painted if that takes no longer than CXFIRST ms (chxFirst). In a long career a try takes longer; then the answers hold room (choices.css) and settle once.
// Drawn again after an action, an answer holds the height it had last time (CXH), so nothing moves.
const CXH=new Map(),CXHD=new Map(),CXFIRST=600,chxCard=e=>e.closest(".dec,.it")||e.closest(".opts,.chx-g")||e,chxOut=k=>CXSIG===chxSig()&&(CXC.get(k)||{}).out||null;
function chxSlot(key,lab){if(CXDRY||!chxLive())return"";const c=CXC.get(key),o=c&&CXSIG===chxSig()?c.out:null;chxSoon();chxDrawn();return`<div class="chx-f${o?"":" chx-r"}" data-chx="${esc(key)}" data-lab="${esc(lab||"")}" aria-live="off"${o?' data-done="1"':""}${!o&&(CXHD.has(key)||CXH.has(key))?` style="min-height:${CXHD.get(key)||CXH.get(key)}px"`:""}>${o?chxFillH(key,o,lab):`<span class="chx-w">Reading who this touches…</span>`}</div>`}
function chxFillH(key,o,lab){const same=chxSame(key);if(!/:~$/.test(key)){const m=/^s:(\d+):/.exec(key),s=m&&G.sx&&G.sx.st.find(x=>x.id==+m[1]);return chxBodyH(o,lab,same,!!s&&s.k=="out")}/* a bill on the desk: what the Constitution does with it when the executive does nothing (unsgLine, congress.js) */{const m=/^s:(\d+):/.exec(key),s=m&&G.sx&&G.sx.st.find(x=>x.id==+m[1]),b=s&&s.k=="pvs"&&G.act["x"+s.d.bid]===undefined&&G.bills.find(z=>z.id===s.d.bid);if(b){const t=unsgLine(b).replace(/^If you do nothing, /,"");return`<p><b>If you give no answer:</b> ${esc(t)}</p>`}}/* a list of a dozen plans says what each is for; the effects open on request */const all=same.length?`<p class="chx-all"><b>Whatever you choose:</b> ${same.join("; ")}.</p>`:"";if(!o||o.none)return all;const am=o.aim&&o.aim.lv!=null?` ${esc(o.aim.q)}: ${CXAW[o.aim.lv]}.`:"",S=chxOrder(chxCrowd(chxFold(o.sure).filter(f=>f.t!="cap"&&f.t!="set"),2).F).slice(0,2),x=S.map(f=>chxSay(f,0,{brief:1})).filter(Boolean);
 return`<p><b>If you give no answer:</b> ${o.why?esc(o.why)+" ":""}${x.length?x.map(z=>z.h.replace(/^<b>(.*?)<\/b>/,"$1")).join(" "):o.why||am?"":"nobody holds it against you."}${am}</p>${all}`}
function chxSoon(){if(CXT||!chxLive())return;CXT=setTimeout(chxWork,90)}
const chxWait=()=>[...document.querySelectorAll("[data-chx]:not([data-done])")].filter(e=>e.offsetParent!==null||e.offsetHeight>0),chxInView=e=>{const r=chxCard(e).getBoundingClientRect();return r.bottom>0&&r.top<innerHeight};
// Fills every waiting card whose answers have all been read. While the pointer is on an answer, every card keeps its room (one above could move it too), so nobody presses the wrong one; it goes when the pointer leaves.
// Asked by place, not by :hover: after the page is drawn again the browser can take a while to notice what lies under a pointer that has not moved.
// The room is held while the pointer is anywhere among the answers (the gaps too), or has moved in the last CXCALM ms, because it may be on its way to one.
const CXBOX=".chx,.pp-c";/* an answer, or a person to choose */const CXCALM=500;let CXPT=null,CXMOV=-1e9,CXLT=0,CXWAS=null;const chxKeep=()=>{if(performance.now()-CXMOV<CXCALM)return true;if(!CXPT)return false;const e=document.elementFromPoint(CXPT[0],CXPT[1]);return!!e&&!!e.closest(".chx-g,.opts,.pp,.sty-row,"+CXBOX)};
// The list of stories lies under the answers: with the pointer on one of its rows, the last answer may not grow either.
const chxBelow=()=>{const e=CXPT&&document.elementFromPoint(CXPT[0],CXPT[1]);return!!e&&!!e.closest(".sty-row")};
// Last safeguard, for a finger or a very quick press: rows that move are remembered, and for CXSAFE ms a press does nothing where another answer stood a moment ago.
const CXSAFE=400,chxBoxes=()=>[...document.querySelectorAll("[data-chx]")].map(e=>e.closest(CXBOX)).filter(e=>e&&e.offsetParent).map(e=>[e,e.getBoundingClientRect()]);
function chxMoved(B){if(B.some(([e,r])=>Math.abs(e.getBoundingClientRect().top-r.top)>3))CXWAS={t:performance.now(),B}}
function chxStray(x,y,el){if(!CXWAS||performance.now()-CXWAS.t>CXSAFE)return false;const now=el.closest&&el.closest(CXBOX);if(!now)return false;const w=CXWAS.B.find(([e,r])=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom);return!!w&&w[0]!==now}
// Someone who chooses with the keyboard has no pointer to protect the place: the answer they stand on stays where it is on the screen while the cards above fill in
// (on a slow computer it slid under the top bar).
function chxFill(L){const a=document.activeElement,f=a&&a.closest&&a.closest(CXBOX)?a:null,y=f?f.getBoundingClientRect().top:0;chxFill0(L);if(!f||!f.isConnected)return;const d=f.getBoundingClientRect().top-y,m=typeof appMain=="function"?appMain():null;if(m&&Math.abs(d)>1&&y>0&&y<innerHeight)m.scrollTop+=d}
function chxFill0(L){const by=new Map(),done=[];for(const e of L){const c=chxCard(e);by.has(c)?by.get(c).push(e):by.set(c,[e])}
 for(const E of by.values())if(E.every(e=>chxOut(e.dataset.chx))){const hold=chxKeep(),B=chxBoxes(),H=E.map(e=>e.getBoundingClientRect().height);E.forEach((e,i)=>{e.dataset.done="1";e.classList.remove("chx-r");e.style.minHeight="";if(!hold)done.push(e);e.innerHTML=chxFillH(e.dataset.chx,chxOut(e.dataset.chx),e.dataset.lab)});if(hold)chxHold(E,H);if(hold)chxTight(E,H,B);chxMoved(B);if(hold)chxRelax()}
 chxNote(done)}
// The held room is a guess, and about a third of rows need more. A row that would push another answer down shows the lines that fit, and the rest when the pointer leaves the answers.
function chxTight(E,H,B){const end=B.reduce((z,b)=>b[1].width?b[0]:z,null);E.forEach((e,i)=>{if(/:~$/.test(e.dataset.chx)){e.classList.add("chx-one");e.style.maxHeight=H[i]+"px";return}const b=B.find(z=>z[0]===e.closest(CXBOX));if(!b||b[0]===end&&!chxBelow()||e.getBoundingClientRect().height<=H[i]+.5)return;
  const L=[...e.querySelectorAll(":scope>p,:scope>details,:scope>ul>li,:scope>div")].filter(x=>x.offsetHeight),n=document.createElement("p");n.className="chx-rest";n.textContent="Move the pointer off the cards to read the rest.";e.append(n);
  while(L.length>1&&e.getBoundingClientRect().height>H[i]+.5){const x=L.pop();x.dataset.wait="1";x.hidden=true}})}
function chxLoosen(e){e.classList.remove("chx-one");e.style.maxHeight="";for(const x of e.querySelectorAll("[data-wait]")){delete x.dataset.wait;x.hidden=false}const n=e.querySelector(":scope>.chx-rest");if(n)n.remove()}
function chxHold(E,H){chxNote(E);E.forEach((e,i)=>{e.dataset.held="1";e.style.minHeight=H[i]+"px";CXHD.set(e.dataset.chx,H[i])})}
// The page is drawn again (after an action, or by the automatic save), and chamber-ch67.js then builds the Stories cards once more: so every drawing of an answer (chxSlot) asks for this to run again as soon as the drawing is in the page, before the screen is painted.
// The height of every answer drawn with its lines is remembered, and rows that were held (CXHD) stay held at the same height while the pointer is among the answers.
let CXDW=0;function chxDrawn(){if(CXDW||typeof queueMicrotask!="function")return;CXDW=1;queueMicrotask(()=>{CXDW=0;chxRehold()})}
function chxRehold(){if(!chxCan())return;const L=[...document.querySelectorAll("[data-chx][data-done]:not([data-held])")].filter(e=>e.offsetParent),E=L.filter(e=>CXHD.has(e.dataset.chx));if(!L.length)return;chxNote(L);if(!E.length)return;const H=E.map(e=>CXHD.get(e.dataset.chx));chxHold(E,H);chxTight(E,H,chxBoxes());chxRelax()}
function chxNote(L){if(CXH.size>400)CXH.clear();for(const e of L)CXH.set(e.dataset.chx,e.offsetHeight)}
function chxRelax(){if(!CXLT)CXLT=setTimeout(()=>{CXLT=0;if(document.querySelector("[data-held]"))chxLoose()},CXCALM/2)}
function chxLoose(){const L=[...document.querySelectorAll("[data-held]")];if(chxKeep())return L.length?chxRelax():undefined;CXHD.clear();if(!L.length)return;const B=chxBoxes();for(const e of L){delete e.dataset.held;e.style.minHeight="";chxLoosen(e);if(!e.getAttribute("style"))e.removeAttribute("style")/* the finished card is the same whether or not it was held for a moment */}chxMoved(B);chxNote(L)}
if(typeof addEventListener=="function"){const at=e=>{CXPT=[e.clientX,e.clientY];CXMOV=performance.now()};for(const n of["pointermove","pointerdown"])addEventListener(n,at,{passive:true,capture:true});
 document.addEventListener("pointerleave",()=>{CXPT=null},{passive:true});
 addEventListener("click",e=>{if(e.detail&&chxStray(e.clientX,e.clientY,e.target)){e.stopPropagation();e.preventDefault()}},true)}
const chxCan=()=>!!G&&!!G.me&&!MN.on&&!CXDRY;
function chxWork(){CXT=0;if(!chxCan())return;const L=chxWait();if(!L.length)return chxAhead();chxFill(L);
 const W=L.filter(e=>!chxOut(e.dataset.chx)),e=W.find(chxInView)||W[0];if(e)chxStep(e.dataset.chx);CXT=setTimeout(chxWork,4)}
// Cards the player is about to see for the first time are read before the page is painted, for at most CXFIRST ms. Not under a report or an election night, which must open at once.
function chxFirst(){if(!chxLive()||!chxCan())return;const L=chxWait().filter(e=>!CXH.has(e.dataset.chx)&&chxInView(e));if(!L.length)return;
 const r=chxCard(L[0]).getBoundingClientRect(),x=document.elementFromPoint(r.left+r.width/2,(Math.max(r.top,0)+Math.min(r.bottom,innerHeight))/2);if(!x||!chxCard(L[0]).contains(x))return;
 const t=performance.now(),N=L.filter(e=>!chxOut(e.dataset.chx)).length;let n=0;for(const e of L)while(!chxOut(e.dataset.chx)){const d=performance.now()-t;if(d>CXFIRST||n==2&&d/2*4*N>CXFIRST)return void chxFill(L);chxStep(e.dataset.chx);n++}chxFill(L)}
// Nothing on the page is waiting: read the other open cards ahead while the player is idle, so they open with their lines in place and no room has to be kept for them.
let CXIN=0;const chxAheadKeys=()=>{const K=[];if(G.en&&!G.en.seen)return K;for(const it of G.inbox)if(it.st=="open"&&it.k!="sx"&&!it.even&&it.opts.length>1&&officeInboxItem(it))for(const o of it.opts)if(!CXNAV.has(o.id))K.push("i:"+it.id+":"+o.id);
 for(const s of sxOpen()){const a=sxStatus(s).a;if(a&&!a.even){for(const o of a.opts)if(!o.lock)K.push("s:"+s.id+":"+o.id);K.push("s:"+s.id+":~")}}return K};
function chxAhead(){if(document.hidden||typeof requestIdleCallback!="function")return;if(Date.now()-CXIN<700){CXT=setTimeout(chxWork,350);return}
 const ok=CXSIG===chxSig(),key=chxAheadKeys().find(k=>!ok||!(CXC.get(k)||{}).out);if(!key)return;CXT=-1;requestIdleCallback(()=>{CXT=0;if(!G||!G.me||MN.on||CXDRY)return;chxStep(key);CXT=setTimeout(chxWork,30)},{timeout:2000})}
if(typeof addEventListener=="function")for(const e of["pointerdown","keydown","wheel"])addEventListener(e,()=>{CXIN=Date.now()},{passive:true,capture:true});
// One answer: the button exactly as the card draws it, with its consequences under it.
function chxWrap(btn,key,lab){const f=chxSlot(key,lab);return f?`<div class="chx">${btn}${f}</div>`:btn}
// What taking this on means for the rest of the quarter: the slots left and who else wants one.
function chxQuarterH(skip){if(CXDRY||G.off<0&&!G.cap&&G.cap!==0)return"";const max=typeof slotMax=="function"?slotMax():G.cap;let n=0;
 for(const it of G.inbox)if(it.st=="open"&&it.k!="sx"&&"i"+it.id!==skip&&officeInboxItem(it)&&it.opts.some(o=>/slot/i.test(optL(it,o))))n++;
 for(const s of sxOpen()){if("s"+s.id===skip)continue;const a=sxStatus(s).a;if(a&&a.opts.some(o=>!o.lock&&/slot/i.test(o.l)))n++}
 return`<div class="chx-q"><span class="chx-pips" role="img" aria-label="${G.cap} of ${max} schedule slots left">${Array.from({length:Math.max(max,G.cap)},(_,i)=>`<i class="${i<G.cap?"on":""}"></i>`).join("")}</span><span>${G.cap<1?"Your schedule is full.":`${G.cap} schedule slot${G.cap==1?"":"s"} left this quarter.`} ${n?`${n} other matter${n==1?"":"s"} on your desk could use one${n>G.cap&&G.cap>0?`, so you cannot do everything`:""}.`:"Nothing else on your desk needs one."}</span></div>`}

// ---------- the receipt ----------
const _chxInbox=inboxAct,_chxSx=sxDo,_chxRender=render;
function chxOpen(src,id,oid,lab,t,sid,it){CXPRE={src,id,oid,lab,t,sid,q:G.n.q,g:G,snap:chxSnap(sid),it,fore:null,tab,why:src=="x"?"":cxlOf((src=="s"?"s:":"i:")+id+":"+oid)};const c=CXC.get((src=="s"?"s:":"i:")+id+":"+oid);if(c&&c.out&&CXSIG===chxSig()){if(c.out.roll)CXPRE.fore=c.out;else CXPRE.aim=c.out.aim}CXR=null;CXW=[]}
function chxSettle(){const p=CXPRE;if(!p||p.g!==G||!CXW)return;let res="",ok=false;
 if(p.src=="x"){ok=!p.no;res=ok?String(msg||""):""}
 else if(p.src=="s"){const s=G.sx.st.find(x=>x.id==p.id),a=s&&s.act[s.act.length-1];ok=!!(s&&s.act.length>p.n);res=ok?a.r||"":""}
 else{const it=G.inbox.find(i=>i.id==p.id)||p.it;ok=it.st!="open";res=ok?it.res||"":""}
 if(!ok)return;CXR={...p,res,facts:chxFacts(p.snap,CXW,p.sid),msg};delete CXR.snap}
inboxAct=function(id,oid,...rest){/* rest: the helper an option names (projects.js) */if(CXDRY||CXPRE||CXNAV.has(oid))return _chxInbox(id,oid,...rest);const it=G.inbox.find(i=>i.id==id);if(!it||it.st!="open")return _chxInbox(id,oid,...rest);
 const o=(it.opts||[]).find(x=>x.id==oid);if(it.k=="sx"){const s=G.sx.st.find(x=>x.id==it.sid);if(!s)return _chxInbox(id,oid,...rest);chxOpen("s",s.id,oid,o?o.l:"",s.t||it.t,s.id,it);CXPRE.n=s.act.length}else chxOpen("i",id,oid,o?optL(it,o):"",it.t,null,it);
 try{return _chxInbox(id,oid,...rest)}finally{chxDone()}};
sxDo=function(sid,oid){if(CXDRY||CXPRE)return _chxSx.apply(this,arguments);const s=G.sx.st.find(x=>x.id==sid);if(!s)return _chxSx.apply(this,arguments);const a=sxAskOf(s),o=a&&a.opts.find(x=>x.id==oid);
 chxOpen("s",sid,oid,o?o.l:"",s.t||"",sid,null);CXPRE.n=s.act.length;try{return _chxSx.apply(this,arguments)}finally{chxDone()}};
render=function(){if(CXPRE&&!CXDRY)chxSettle();const live=!CXDRY&&chxLive();if(live&&CXHD.size&&!chxKeep())CXHD.clear();const fr=live&&document.activeElement&&document.activeElement.closest&&!!document.activeElement.closest(".chr h3");const r=_chxRender.apply(this,arguments);if(fr&&document.activeElement===document.body){/* the automatic save draws the page again: whoever was reading the receipt stays on it */const h=[...document.querySelectorAll(".chr h3")].find(e=>e.offsetParent);if(h)try{h.focus({preventScroll:true})}catch(e){}}if(!CXDRY&&G&&G.me){if(live)chxRehold();chxFirst();chxSoon()}return r};
// Applies a choice of a panel that joined through CXP and leaves its receipt: chxAct("plan:2","Knock on doors","This quarter’s campaign plan").
// The choice sets msg to one sentence saying what happened. Put chxReceiptH() in the panel where chxHas("x") is true.
function chxAct(key,lab,title){const p=chxPlan(key);if(!p||CXDRY||CXPRE)return;msg="";chxOpen("x",key,"",lab,title,null,null);let ok;try{ok=p.fn()}finally{if(ok===false&&CXPRE)CXPRE.no=1;if(ok===false)CXR=null;chxDone()}render();if(chxHas("x"))chxSeen()}
function chxDone(){if(!CXR)chxSettle();const had=!!CXR;CXPRE=null;CXW=null;if(had)chxSeen()}
function chxSeen(){if(!chxLive()||!document.querySelectorAll)return;
 // the Stories page is laid out again a moment after render(), which replaces the receipt: find it once more when that has settled
 const show=()=>{const L=[...document.querySelectorAll(".chr")].filter(e=>e.offsetParent);if(L.length&&!L.some(e=>e.contains(document.activeElement)))chxShow(L[0])};show();setTimeout(show,90)}
// The receipt must be on screen after the click, or the answer looks as if it did nothing.
function chxShow(c){if(!c.getBoundingClientRect)return;const r=c.getBoundingClientRect(),hd=document.querySelector(".top"),ft=document.querySelector("#bar"),top=hd?hd.getBoundingClientRect().bottom:0,bot=ft?ft.getBoundingClientRect().top:innerHeight;
 if(r.top<top+4||r.bottom>bot){const m=typeof appMain=="function"?appMain():null,d=Math.round(r.top-top-14);if(m)m.scrollTop+=d;else window.scrollBy(0,d)}
 try{const h=c.querySelector("h3");if(h)h.focus({preventScroll:true})}catch(e){}}
const chxHas=src=>!!(CXR&&CXR.g===G&&CXR.q===G.n.q&&(!src||CXR.src===src));
function chxClear(){CXR=null}
function chxClose(){CXR=null;msg="";render()}
const chxPlain=l=>String(l||"").replace(/\s*[(][^)]*(slot|costs|rides|promise|pledge|\$)[^)]*[)]\s*$/i,"").trim();
// The answer itself said how it went (somebody chose you for a vacant seat, or did not): nothing more is to come of it.
const chxSaid=r=>{const s=r.src=="s"&&G.sx.st.find(x=>x.id==r.id);return !!s&&s.k==="vac"&&!!s.d.run};
function chxNext(){const r=CXR;if(r.src=="s"){const s=G.sx.st.find(x=>x.id==r.id),st=s?sxStatus(s).k:"";return!s||!s.open||s.k==="pns"&&s.d.res/* an appointment is done when it is made */||chxSaid(r)?"":st=="decide"?"You can still do more on this before the quarter ends.":"The people involved will answer in the quarters ahead."+(ST.qr==="brief"?"":" The quarter report will say what came of this.")}
 if(r.fore&&r.fore.roll&&!(r.it&&r.it.k=="vote"))return"You can change this until the quarter ends.";if(r.it&&r.it.k=="vote")return"The roll is called when you advance the quarter. Until then nobody knows how you will vote.";return""}
// "Would now endorse you if you asked": the asking stands right under that sentence. Pure.
function chxEndAsk(r){if(!/would now endorse you if you asked/.test(String(r.res||""))||!G.camp||typeof endTargets!="function")return"";const t=endTargets().find(x=>{const m=who(x.id);return m&&endYes(m)&&String(r.res).includes(m.nm)}),m=t&&who(t.id);if(!m)return"";const free=m.rel>=30;return`<button class="chr-go" ${!free&&G.cap<1?`disabled title="Your schedule is full this quarter."`:""} onclick="chxClose();askEnd(${m.id})">Ask ${esc(m.nm)} for an endorsement${free?"":" (1 slot)"}</button> `}
function chxReceiptH(){if(!chxHas())return"";const r=CXR,fore=r.fore?chxFold(r.fore.sure).filter(f=>f.t!="set"):null,F0=chxFold(r.facts).filter(f=>f.t!="end"&&!(f.t=="set"&&r.it&&r.it.k=="vote")),c=chxCrowd(F0,4),F=chxOrder(c.F).slice(0,7).filter(f=>f.t!="set"||!r.why&&!chxSaid(r)),nx=chxNext(),fc=fore?chxCrowd(fore,3):null;
 const lead=String(r.res||"").trim(),li=F.map(f=>chxLi(chxSay(f,1))).join("")+(c.more?`<li class="chx-eq chx-more"><span class="chx-a" aria-hidden="true">●</span><span>${esc(c.more.replace("will notice","noticed"))}</span></li>`:"");
 const fl=fc?chxOrder(fc.F).slice(0,5).map(f=>chxLi(chxSay(f,0))).join("")+(fc.more?`<li class="chx-eq chx-more"><span class="chx-a" aria-hidden="true">●</span><span>${esc(fc.more)}</span></li>`:""):"";
 let go="";if(r.src=="i"||tab=="Office"){const Q=typeof dkQueue=="function"?dkQueue(officeWork()):[];go=Q.length?`<button class="chr-go" onclick="dkSel('${Q[0].k}')">Next: ${esc(chxCut(Q[0].t,64))}</button>`:`<button class="chr-go" onclick="chxClose()">Back to your desk</button>`}else go=chxEndAsk(r)+`<button class="chr-go" onclick="chxClose()">Done</button>`;
 return`<section class="chr" role="status" aria-label="What you decided"><small class="chr-k">Decided · ${esc(qlab(r.q))}</small><h3 tabindex="-1">${esc(chxPlain(r.lab)||"Your answer")}</h3><p class="chr-on">${esc(r.t||"")}</p>${lead?`<p class="chr-res">${esc(lead)}</p>`:""}
 ${r.why&&!li&&!fl?`<h4>What this is for</h4><p class="chx-0">${esc(r.why)}</p>`:li?`<h4>What changed</h4><ul class="chr-l">${li}</ul>`:fl||r.it&&(r.it.even||r.it.k=="vote")?"":`<p class="chx-0">Nobody holds it for or against you right away.</p>`}${fl?`<h4>${esc(r.fore.roll)}${r.fore.you!=null?`, you would vote ${["Nay","Yea","Present"][r.fore.you]||"Not Voting"}`:""}</h4>${cxaH(r.fore.aim)}<ul class="chr-l">${fl}</ul>`:""}${!r.fore&&r.aim?cxaH(r.aim):""}${nx?`<p class="chr-n">${esc(nx)}</p>`:""}<div class="chr-b">${go}</div></section>`}
