"use strict";
// Poll Watch (Press tab): the public numbers behind a career. Read-only: it never creates people, consumes rnd() or changes G.
// It shows only what a pollster could measure (approval, what moved it, group standing, issue priorities), never the hidden terms of an election.
let PWV=0;
const PWL={law:"Laws you passed",fail:"Failed bills",tax:"Tax increases",kept:"Promises kept",betray:"Broken promises",pledge:"Pledges made",service:"Constituent service",review:"How your laws worked",scandal:"Scandals and how you handled them",silence:"Unanswered letters",lead:"Leadership fights",platform:"Platform promises",vote:"Your floor votes",econ:"The economy",news:"News coverage"};
const pwLab=a=>a>=62?"Strong":a>=54?"Solid":a>=46?"Divided":a>=38?"Weak":"Critical";
const pwSgn=v=>(v>0?"+":v<0?"−":"")+Math.abs(v).toFixed(1);
// a signed bar: the center mark is zero, gold/green grows right, red grows left
const pwBar=(v,max,tip)=>{const w=Math.min(50,Math.abs(v)/max*50);return`<span class="mtb sg" data-t="${esc(tip||"")}" tabindex="0"><u></u><i style="${v>=0?`left:50%;width:${w}%;background:var(--ok)`:`right:50%;width:${w}%;background:var(--no)`}"></i></span>`};
const pwPos=(v,max,tip)=>`<span class="mtb" data-t="${esc(tip||"")}" tabindex="0"><i style="left:0;width:${Math.min(100,v/max*100)}%;background:var(--br)"></i></span>`;
function pwDrivers(){const dr={};for(const e of G.pub||[])dr[e.k]=(dr[e.k]||0)+wt(e);return Object.entries(dr).filter(x=>Math.abs(x[1])>=.3).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,8)}
// One row of press navigation. The mastheads and Poll Watch used to be two stacked rows of tabs, and the right 40 % of
// both rows was empty. The mastheads are the papers, not a second level, so they share the row with the report; the
// edition date closes it on the right so the bar reads as front matter, not as a settings panel.
function pwHead(){const o=OUT[NWS]?NWS:"led";
 return `<div class="tabs press-tabs" role="group" aria-label="Press views">${Object.keys(OUT).map(k=>`<button class="${!PWV&&k===o?"on":""}" aria-pressed="${!PWV&&k===o}" onclick="NWS='${k}';PWV=0;render()">${esc(OUT[k].n)}</button>`).join("")}<span class="press-tabs-sep" aria-hidden="true"></span><button class="${PWV?"on":""}" aria-pressed="${!!PWV}" onclick="PWV=1;render()">Poll Watch</button><span class="press-tabs-meta">${esc(dt())} · ${esc(sn(G.home))} edition</span></div>`}
// ---- Poll Watch: four separate measurements, then the race analysis
const pwCard=(lab,val,sub,tip,cls)=>`<div class="pwc ${cls||""}" data-t="${esc(tip)}" tabindex="0"><small>${lab}</small><b>${val}</b><span>${sub}</span></div>`;
// Round the labels consistently, without changing the underlying estimate or
// the actual segment widths. Largest remainder keeps the visible total at 100.
function pwStack(L){
 const q=L.map(x=>x[0]),n=q.map(Math.floor),order=q.map((v,i)=>({i,r:v-n[i]})).sort((a,b)=>b.r-a.r||a.i-b.i);
 for(let i=0,left=Math.round(q.reduce((a,b)=>a+b,0))-n.reduce((a,b)=>a+b,0);i<left;i++)n[order[i].i]++;
 return `<div class="stk" role="img" aria-label="${L.map((x,i)=>x[2]+" "+n[i]+"%").join(", ")}">${L.map((x,i)=>`<i style="width:${Math.max(0,x[0])}%;background:${x[1]}" data-t="${esc(x[2]+": "+n[i]+"%")}" tabindex="0"></i>`).join("")}</div><div class="legend">${L.map((x,i)=>`<span><i style="background:${x[1]}"></i>${x[2]} ${n[i]}%</span>`).join("")}</div>`
}
// Build counts in one pass per source, rather than scanning all career records
// once per issue. A law with duplicate issue tags still counts only once.
function pwIssueRows(){
 const keys=Object.keys(CATS),counts=Object.create(null),plat=new Set(G.plat||[]);
 for(const k of keys)counts[k]={k,mail:0,laws:0,plat:plat.has(k)};
 for(const c of G.con||[])if(counts[c.iss])counts[c.iss].mail++;
 for(const law of G.me.acc||[])if(law.iss)for(const k of Array.isArray(law.iss)?new Set(law.iss):keys.filter(k=>law.iss.includes(k)))if(counts[k])counts[k].laws++;
 return keys.map(k=>{const x=counts[k];return {...x,v:x.mail+((G.sal||{})[k]||0)*2+x.plat*.5}}).sort((a,b)=>b.v-a.v)
}
const pwPhase=ph=>ph=="prim"?"primary":ph=="gen"?"general election":"election";
const pwRaceName=R=>(R.k=="seat"?(G.off>=0&&pwKey()=="seat"?"your legislative seat":"the legislative seat in your district"):KN[R.k])+", "+R.yr+" "+pwPhase(R.ph);
const pwWho=(m)=>m?esc(m.nm)+" ("+m.p+")":"an unnamed opponent";
function pollWatchH(){const me=G.me,h=h0(),job=pwJob(),P=G.pw||[],t=pwTrue(),R=pwRace(),RP=pwHere(R),Lr=RP.at(-1),rt=pwRating(RP),
 B=Lr?null:pwDisplayBallot(pwBallot(R,t)),current=new Set(RP),
 H=(G.apH||[]).slice(-40),dr=pwDrivers(),mx=Math.max(1,...dr.map(x=>Math.abs(x[1]))),ev=(G.pub||[]).filter(e=>Math.abs(wt(e))>=.4&&e.t).slice(0,6),
 dl=R.k==="pres"?null:R.k==="gov"||R.k==="uss"?h.lean:R.C&&Number.isFinite(R.C.dl)?R.C.dl:me.dst&&Number.isFinite(me.dst.dl)?me.dst.dl:h.lean,scope=R.scope,lean=dl>=0?"Democratic":"Republican",
 edge=me.aff=="I"?"as measured on the two-party scale":(me.p=="D")==(dl>0)?"in your party’s favor":"against your party",
 iss=pwIssueRows(),imx=Math.max(1,...iss.map(x=>x.v));
 const inc=R.C?R.C.seat:R.opp,held=R.C?!!(inc&&inc.P):G.off>=0&&!inc,vb=held?null:viab(R.k),lab=x=>qlab(x.q),avg=pwAvg(x=>x.you,3,RP),avgO=pwAvg(x=>x.opp,3,RP);
 const gap=Math.abs(avg-avgO),recent=RP.slice(-3);
 const moeG=recent.length===1&&Number.isFinite(Lr.moe)?Math.round(Lr.moe*20)/10:null;
 const gapText=!rt?"":avg===avgO?`tied at ${avg.toFixed(1)}% each.`:`you ${avg>avgO?"lead":"trail"} by ${gap.toFixed(1)} points.`;
 const gapNote=moeG===null?"":` The margin of error on this gap is about ±${moeG} points. The gap is ${gap<=moeG?"within":"outside"} that range.`;
 const fld=Lr?(Array.isArray(Lr.f)?Lr.f.map(x=>({nm:x[0],p:x[1],sh:x[2],you:!!x[3]})):[{nm:me.nm,p:me.p,sh:Lr.you,you:true},{nm:"Opponent",p:me.p==="D"?"R":"D",sh:Lr.opp}]):B.field,fund=Lr?Lr.und:B.und;
 const listed=fld.some(c=>c.you),solo=listed&&fld.length===1;
 const comparison=!listed?"Not on ballot":solo?"Only candidate listed":fld.length>2?fld.find(c=>c.you).sh+"%":Lr?Lr.you+"% – "+Lr.opp+"%":B.you+"% – "+B.opp+"%";
 const modelPrimary=B?B.prim:me.aff!=="I"&&inc&&!inc.P&&inc.p===me.p;
 const nidL=Lr?Lr.nid:Math.round(t.nid),favL=Lr?Lr.fav:Math.round(t.fav),unfL=Lr?Lr.unf:Math.round(t.unf);
 const weak=vb&&vb.items&&vb.items.length?vb.items.slice().sort((a,b)=>a.fr-b.fr)[0]:null;
 return`${pwHead()}
 <p class="m" style="margin:0 0 10px">${job?"Four different questions, asked separately: do voters know you, do they like you, do they approve of the job you do, and would they vote for you?":"You hold no office, so there is no job to rate. Pollsters ask four different questions: do voters know you, do they like you, would they vote for you, and, once you hold office, do they approve of your work?"}</p>
 <div class="pwcs">
  ${pwCard("Name identification",nidL+"%","of voters in "+esc(scope)+" can place your name"+(Lr?" · latest poll":" · estimate"),"Name identification is the share of voters who have heard of you. It is the first hurdle for a new candidate: a stranger cannot win votes on a record nobody has seen.")}
  ${pwCard("Favorability",favL+"% / "+unfL+"%","favorable / unfavorable · of all voters","These are shares of all voters, not just people who know your name. Voters who have never heard of you are counted separately, not as unfavorable.")}
  ${pwCard("Job approval",job?appr()+"%":"Not applicable",job?pwLab(appr())+" · how you are doing the job":"you do not hold an office","Job approval is asked only about someone who holds an office. It moves with laws, promises, scandals and the economy. A private citizen has no job and therefore no approval rating.",job?"":"na")}
  ${pwCard("Ballot test",comparison,(fld.length>2?fld.length+" candidates · ":"")+fund+"% undecided"+(Lr?(Number.isFinite(Lr.moe)?" · ±"+Lr.moe+" points":" · published poll"):" · model estimate"),"If the election were held today, whom would voters pick? The margin of error applies to each number; the gap between two candidates carries about double.")}
 </div>
 <div class="cols" style="grid-template-columns:minmax(0,1.6fr) minmax(260px,1fr);gap:16px"><div>
 <div class="c"><h3>${ic("trend",14)} How people see you</h3><p class="m">Current electorate estimate</p>${pwStack([[t.fav,"var(--ok)","Favorable"],[t.unf,"var(--no)","Unfavorable"],[t.nev,"#56627a","Never heard of you"]])}
  <p class="m">${t.nev>=60?"Most voters have never heard of you. That is the main fact of your campaign: every other number is measured among a small group.":t.nev>=30?"A large share of voters still do not know who you are, and every one of them is open to someone else’s description of you.":"Most voters know who you are. From here, how they feel about you matters more than how many have heard of you."} Among those who know you, ${Math.round(t.favA)}% view you favorably.</p></div>
 <div class="c"><h3>${ic("chart",14)} Ballot test: ${esc(pwRaceName(R))}</h3>
  <p class="m" style="margin:0 0 6px">${esc(R.scope)} · ${Lr?"latest published poll":"estimate: no poll of this race has been published yet"}</p>
  ${pwStanding(Lr)}
  ${fld.map(c=>`<div class="pwr"><span><b>${esc(c.nm)}</b> <small class="m">${c.p=="I"?"Independent":c.p=="D"?"Democratic":"Republican"}${c.you?" · you":""}</small></span>${pwPos(c.sh,pw106On()?100:60,c.nm+": "+c.sh+"% of all voters "+(Lr?"sampled":"estimated"))}<b>${c.sh}%</b></div>`).join("")}
  <div class="pwr"><span><b>Undecided</b></span>${pwPos(fund,pw106On()?100:60,"Undecided voters have not chosen. They usually decide late.")}<b>${fund}%</b></div>
  <p class="m">${RP.length&&!rt?(pwMultiField(RP)?"Multiple candidates: no two-candidate race rating.":"No reliable two-candidate average for this field."):"Average of this race’s recent polls:"}${RP.length&&!rt?"":` ${avg!=null?Math.round(avg)+"% to "+Math.round(avgO)+"%":"not yet available"}.`} ${R.C==null?(modelPrimary?"This is a primary matchup: you and your opponent share a party, so party gives voters no cue and the better-known name starts far ahead.":R.ph=="pre"&&!inc&&G.off>=0?"No challenger has filed. Until one does, the poll tests you against a generic challenger from the other party.":"No campaign exists yet, so this tests a hypothetical matchup. Voters who do not know you fall back on party and on what they think of the incumbent."):R.ph=="prim"?"This is the primary electorate only, not the general election. Several candidates split the vote.":"This is your live campaign. The result on election night also depends on turnout, money, opponents and events that have not happened yet."}</p>
  ${rt?`<div class="rate ${rt.w.toLowerCase().replace("-","")}"><b>Race rating: ${esc(rt.lab)}</b><span>Polling average: ${gapText}${gapNote}</span></div>`:""}
  </div>
 ${P.length>1?`<div class="c"><h3>${ic("trend",14)} Trends</h3>${lineChart([{n:"Name identification",c:"#e0bd66",d:P.map(x=>current.has(x)?x.nid:null)},{n:"Favorable",c:"#5fbf86",d:P.map(x=>current.has(x)?x.fav:null)},{n:"Ballot: you (this race)",c:"#7fa6e0",d:P.map(x=>current.has(x)&&(!pw106On()||pw106Chartable(x,"you"))?x.you:null)}].concat(job?[{n:"Job approval",c:"#d8d2c0",d:P.map(x=>x.job)}]:[]),{min:0,max:100,h:170,labels:P.map(lab),title:"Poll trends"})}<p class="m">Name identification, favorability and ballot trends show only this race. Job approval measures your work in office. Gaps separate other races${pw106On()?" and ballot samples that do not balance":""}; each reading has sampling error.</p></div>`:""}
 <div class="c"><h3>${ic("news",14)} Published polls</h3>${RP.length?`<p class="m" style="margin:0 0 6px">Polls of ${esc(pwRaceName(R))} in ${esc(R.scope)} only. Polls of other races are kept below and never averaged in.</p><table class="tb pwt"><thead><tr><th>Quarter</th><th>Pollster</th><th>Sample</th><th>Field</th><th>Undecided</th><th>Name ID</th></tr></thead><tbody>${RP.slice(-8).reverse().map(x=>`<tr><td>${qlab(x.q)}</td><td>${esc(PWF[x.p][0])}</td><td>${Number.isFinite(x.n)?x.n+" likely voters":"Sample unavailable"}${Number.isFinite(x.moe)?", ±"+x.moe:""}</td><td style="white-space:normal;min-width:240px">${x.f?x.f.map(c=>`${x.k==R.k&&c[3]?"<b>":""}${esc(c[0])} (${c[1]}) ${c[2]}%${c[3]?"</b>":""}`).join(", "):`<b>${x.you}%</b> – ${x.opp}%`}</td><td>${x.und}%</td><td>${x.nid}%</td></tr>`).join("")}</tbody></table><p class="m">Pollsters differ slightly in method. A single poll is a snapshot with a margin of error; averages of several are more reliable.</p>`:`<p class="m">${P.length?"No poll of this race has been published yet; the first appears after the next quarter.":"The first poll is published after the first quarter."}</p>`}${P.length>RP.length?`<details class="pwold"><summary>Earlier polls of other races (${P.length-RP.length})</summary>${P.filter(x=>!current.has(x)).slice(-8).reverse().map(x=>`<div class="pwr"><span>${qlab(x.q)} · ${esc(x.rk?(KN[x.k]||x.k)+", "+x.yr+" "+pwPhase(x.ph)+", "+(x.sc||""):KN[x.k]||x.k)}</span><small class="m">${x.f?x.f.map(c=>esc(c[0])+" "+c[2]+"%").join(" · "):x.you+"% – "+x.opp+"%"}</small></div>`).join("")}</details>`:""}</div>
 <div class="c"><h3>${ic("target",14)} Race analysis</h3>
  <div class="pwr"><span>Electorate</span><small class="m w9">${dl===null?"A nationwide race has no single district lean.":esc(scope)+" "+(Math.abs(dl)<.5?"is evenly divided":"leans "+lean+" by "+Math.round(Math.abs(dl))+" point"+(Math.round(Math.abs(dl))==1?"":"s")+", "+edge)+"."}</small></div>
  <div class="pwr"><span>Incumbent</span><small class="m w9">${held?"You currently hold this office.":R.C&&R.C.runs===false?"The incumbent is not running for this office.":inc?pwWho(inc)+" currently holds this office.":"The seat is open."}</small></div>
  <div class="pwr"><span>Your base</span><small class="m w9">${vb&&vb.items&&vb.items.length?vb.items.map(i=>i.t.replace(/ \(.*\)/,"").toLowerCase()+" "+i.have+" of "+i.need).join(", ")+".":"Your record in office is your base."}</small></div>
  ${weak&&weak.fr<1?`<div class="pwr"><span>Biggest gap</span><small class="m w9">${esc(weak.t.replace(/ \(.*\)/,""))}: ${weak.have} against ${weak.need} that a credible campaign usually has. This is a political benchmark, not a filing requirement.</small></div>`:""}
  <p class="m" style="margin-bottom:0">Polls measure opinion now. They cannot show what a campaign, a debate or a scandal will do to it.</p></div>
 </div><div>
 ${job?`<div class="c"><h3>${ic("chart",14)} What is moving your approval</h3>${dr.length?`<div class="legend"><span><i style="background:var(--ok)"></i>Helping you</span><span><i style="background:var(--no)"></i>Hurting you</span><span>Points of approval, after fading</span></div>`+dr.map(([k,v])=>`<div class="pwr"><span>${PWL[k]||k}</span>${pwBar(v,mx,`${PWL[k]||k}: ${pwSgn(v)} points of approval right now.`)}<b class="${v>=0?"up":"dn"}">${pwSgn(v)}</b></div>`).join(""):`<p class="m">Nothing has moved your numbers yet. Votes, laws, promises and scandals all show up here once they happen.</p>`}</div>`:""}
 ${job&&ev.length?`<div class="c"><h3>${ic("news",14)} Recent events that mattered</h3>${ev.map(e=>`<div class="pwr ev"><span>${esc(e.t)}<small class="m"> · ${qlab(e.q)}</small></span><b class="${wt(e)>=0?"up":"dn"}">${pwSgn(wt(e))}</b></div>`).join("")}</div>`:""}
 <div class="c"><h3>${ic("people",14)} Standing with groups</h3><div class="legend"><span>Center mark = neutral</span></div>${GROUPS.map(g=>{const r=G.grp[g[0]].rel;return`<div class="pwr"><span>${g[1]}</span>${pwBar(r,100,`${g[1]}: standing ${msign(Math.round(r))}${Math.abs(Math.round(r))} on a scale from −100 (opposed) to +100 (strong supporter).`)}<small class="m w9">${r>=20?"Supports you":r<=-20?"Opposes you":"Neutral"}</small></div>`}).join("")}</div>
 <div class="c"><h3>${ic("target",14)} What voters want</h3><p class="m">Issues your constituents write about and the public is watching. Longer bars mean more pressure on you to act.</p>${iss.map(x=>`<div class="pwr"><span>${CATS[x.k][0].toUpperCase()+CATS[x.k].slice(1)}</span>${pwPos(x.v,imx,`Pressure on ${CATS[x.k]}: ${x.mail} letter${x.mail==1?"":"s"} from constituents${x.plat?", and it is on your platform":""}.`)}<small class="m w9">${x.laws?`${x.laws} law${x.laws==1?"":"s"} passed`:x.plat?"On your platform":"No action yet"}</small></div>`).join("")}</div>
 <div class="c"><h3>${ic("info",14)} How to read a poll</h3><p class="m" style="margin:0"><b>Margin of error</b> is the range within which the true figure usually falls (about 19 times in 20). <b>Likely voters</b> are those a pollster expects to vote. <b>Undecided</b> voters usually decide late, and mostly toward the better-known candidate. See the guide for worked examples.</p></div>
 </div></div>`}
