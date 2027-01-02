// Federalis — Milestone 13: multidimensional political positions.
// Every politician (and the player) holds a position from -2 (activist-government / left pole) to +2 (market / order / right pole) on 14 policy areas.
// Positions are derived deterministically from id, ideology, district archetype and a personality twist (so saves need no migration), are cached on the person
// (`m.pos`), and drive votes (`beliefs` term in V), bill-writing, coalitions, endorsements and conversation. `ideo` stays as the composite summary.
// Each area: [id, name, what the stance decides in the simulation, five stances from -2 to +2]
const POL=[
 ["tax","Taxation","Tax rates, brackets, credits and exemptions",["Raise taxes substantially on high earners and corporations","Moderately higher taxes on the wealthy","Keep the tax balance roughly as it is","Cut taxes moderately","Cut taxes deeply and simplify the code"]],
 ["spend","Public spending","How much government should spend and on what",["Invest heavily in public programs","Expand programs that work","Spend about what we spend now","Trim spending and demand results","Shrink government spending sharply"]],
 ["labor","Labor and wages","Minimum wage, contractor pay and union strength",["Strong unions and a high minimum wage","Raise the minimum wage and protect workers","Balance workers and employers","Flexible rules with a modest wage floor","Right-to-work and no mandated wages"]],
 ["health","Health care","Coverage, hospital funding and public insurance",["Public coverage for everyone","Expand public coverage and subsidies","Keep today’s mixed system","Market competition and private plans","A minimal government role in health"]],
 ["housing","Housing","Rent rules, public building and zoning",["Rent control and large public housing","Tenant protections and subsidized building","A mixed approach","Loosen zoning and let builders build","Free-market housing, no rent rules"]],
 ["edu","Education","School funding, teachers and school choice",["Big investment in public schools and college","More school funding and teacher pay","Steady funding with accountability","School choice and vouchers","Parents choose first; less public funding"]],
 ["crime","Criminal justice","Policing, sentencing and prisons",["Prevention and reform over punishment","Reduce incarceration and expand diversion","Balance policing with rehabilitation","Tougher sentences and more police","Strict enforcement and long sentences"]],
 ["civil","Civil liberties","Privacy, speech and police powers",["Liberty first, even against security","Strong privacy and speech protections","Weigh each case","Security and public order first","Broad powers to keep order"]],
 ["immig","Immigration","Pathways, enforcement and intake",["Open and generous pathways","Pathways to citizenship, lenient enforcement","Balanced enforcement and legal paths","Stricter enforcement, limited intake","Very restrictive, maximum enforcement"]],
 ["foreign","Foreign policy and trade","Alliances, tariffs and engagement abroad",["Multilateral cooperation and open trade","Alliances and trade with standards","Selective engagement","America-first bargaining, tariffs where useful","Nationalist: protect industry, avoid entanglements"]],
 ["defense","Defense","Military spending and use of force",["Cut defense substantially","Trim defense","Maintain current defense","Increase defense","A large military buildup"]],
 ["env","Environment and energy","Climate rules and energy production",["Aggressive climate action and strict limits","Strong environmental standards","Balanced standards","Energy production first","Minimal environmental regulation"]],
 ["reg","Business regulation","Oversight of firms and markets",["Strict oversight of business","Stronger rules in key sectors","Keep current rules","Streamline regulation","Deregulate broadly"]],
 ["gov","Role of government","The size and reach of the state itself",["Active, expansive government","Government should lead on big problems","Pragmatic: size follows need","Limit the state’s reach","Small, tightly constrained government"]]];
// The same five stances as somebody says them aloud: each one finishes "we should ...", so it reads after a colon, after "I think" and in the middle of a sentence. The labels in POL are for screens.
const POLSAY={
 tax:["raise taxes a good deal on high earners and corporations","ask the wealthy to pay somewhat more in taxes","leave the tax balance roughly where it is","cut taxes, within reason","cut taxes deeply and make the code simple"],
 spend:["put a lot more money into public programs","expand the programs that work","go on spending about what we spend now","trim spending and ask what we get for it","cut government spending sharply"],
 labor:["have strong unions and a high minimum wage","raise the minimum wage and protect workers","keep a balance between workers and employers","keep the wage floor modest and the rules flexible","have right-to-work and no mandated wages"],
 health:["cover everyone with public insurance","expand public coverage and help more people pay for it","keep the mix of public and private care we have","let private plans compete","keep government mostly out of health care"],
 housing:["have rent control and build a lot of public housing","protect tenants and help pay for new building","try some of everything on housing","loosen the zoning rules and let builders build","leave housing to the market, with no rent rules"],
 edu:["put big money into public schools and college","give the schools more money and pay teachers better","keep school money steady and check the results","let parents choose the school, with vouchers","let parents choose first and spend less on public schools"],
 crime:["put prevention and reform ahead of punishment","lock up fewer people and offer more second chances","have both good policing and good rehabilitation","have tougher sentences and more police","enforce the law strictly and keep sentences long"],
 civil:["put liberty first, even ahead of security","protect privacy and free speech strongly","take each case as it comes","put public order first","give the police broad powers to keep order"],
 immig:["open more ways for people to come here legally","give people here a path to citizenship and go easier on enforcement","enforce the law and keep the legal paths open","enforce the border more strictly and take in fewer people","take in very few people and enforce the law to the limit"],
 foreign:["work with other countries and keep trade open","stand by our allies and trade with standards","choose carefully where we get involved abroad","put America first and use tariffs where they help","protect our own industry and stay out of other countries’ quarrels"],
 defense:["take a good deal out of the military budget","trim the military budget","keep the military about the size it is","give the military more to work with","build up the military in a big way"],
 env:["act fast on the climate and set strict limits","hold to strong environmental standards","balance clean air and water against the cost","produce more energy before anything else","keep environmental rules to a minimum"],
 reg:["watch business closely, with strict rules","tighten the rules where the risk is greatest","leave the rules on business as they are","make the rules on business simpler and fewer","get rid of most of the rules on business"],
 gov:["have a government that takes on more","let government lead on the big problems","make government as big as the job and no bigger","put limits on what government can reach into","keep government small and on a short leash"]};
const stSay=(i,v)=>"we should "+POLSAY[POL[i][0]][stanceOf(v)],stArea=i=>POL[i][0]=="gov"?"the role of government":POL[i][0]=="env"?"energy and the environment":POL[i][0]=="labor"?"wages and unions":POL[i][1].toLowerCase();
const POLN=POL.length,POLX={};POL.forEach((p,i)=>POLX[p[0]]=i);
const POLW=[1,1,.8,.8,.5,.5,.6,.5,.6,.3,.5,.7,.8,.8],POLL=[2,2,1.8,1.8,1.4,1.3,1.5,1.2,1.4,.9,1.2,1.6,1.8,1.7];
const posIdeo=p=>Math.max(-1,Math.min(1,p.reduce((a,v,i)=>a+POLW[i]*v,0)/(2*POLW.reduce((a,b)=>a+b,0))));
const stanceOf=v=>Math.max(0,Math.min(4,Math.round(v)+2));
// district archetypes pull a politician's positions a little toward their voters
const ARP={core:{civil:-.4,crime:-.3,immig:-.6,housing:-.5,env:-.3,labor:-.3},inner:{edu:-.3,env:-.3,civil:-.2,health:-.2},outer:{tax:.3,crime:.2,edu:.1},town:{labor:-.2,health:-.1,spend:-.1},farm:{env:.6,immig:.4,reg:.4,gov:.4,tax:.2,foreign:.2,housing:.3,civil:.2},resort:{tax:.4,reg:.3,housing:.2,health:.1}};
// named starting identities for the player (and templates for NPC independents): positions in POL order
const IDN={
 D:[["prog","Progressive","Bold public investment and social change; the party’s activist wing.",[-2,-2,-2,-2,-2,-2,-2,-2,-2,-1,-2,-2,-2,-2],-.3],["labor","Labor Democrat","Wages, unions and working families first; protective on trade and borders.",[-1,-1,-2,-1,-1,-1,0,0,1,1,0,0,-1,-1],0],["mainD","Mainstream Democrat","Pragmatic liberal: expand opportunity and protect the safety net.",[-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,-1,-1,-1],0],["blue","Blue Dog","Fiscally careful and culturally moderate; wary of big programs.",[0,1,0,0,0,0,1,0,1,0,1,1,0,1],.1],["reformD","Reform Democrat","Clean government and growth-minded liberalism.",[-1,0,-1,-1,-1,-1,0,-1,-1,-1,0,-1,0,0],.1]],
 R:[["fisc","Fiscal Conservative","Low taxes, balanced budgets and lighter regulation.",[2,2,1,1,1,1,1,0,0,0,1,1,2,2],0],["mainR","Mainstream Republican","Traditional conservatism: markets, order and strong defense.",[1,1,1,1,1,1,1,1,1,1,2,1,1,1],0],["soccon","Social Conservative","Faith, family and community values come first.",[1,0,0,1,0,1,2,2,2,1,1,1,0,1],.1],["pop","Populist","Protective on jobs and trade, restrictive on immigration, hostile to elites.",[-1,0,-1,0,0,0,1,1,2,2,0,0,-1,0],.5],["modR","Moderate Republican","Pragmatic and suburban; plays well with independents.",[1,0,0,0,0,0,0,-1,0,-1,1,0,0,0],-.1]],
 I:[["ilib","Libertarian","Free markets and personal freedom; skeptical of both parties.",[2,2,1,2,2,1,-1,-2,-1,-1,-1,1,2,2],.4],["ipop","Populist independent","Fights the establishment of both parties for ordinary workers.",[-1,-1,-2,-1,0,0,1,0,2,2,0,0,-1,0],.7],["icent","Centrist reformer","Splits differences, fixes procedure and trusts nobody’s base.",[0,1,0,0,0,0,0,0,0,0,0,-1,0,0],.3],["iprog","Left independent","To the left of the Democratic leadership, outside its discipline.",[-2,-2,-2,-2,-2,-2,-1,-2,-1,-1,-2,-2,-2,-1],.5]]};
const IDN_ALL=IDN.D.concat(IDN.R,IDN.I);
// a person's positions: from their record if set, otherwise derived (deterministically) from id, ideology, district and temperament
// derived beliefs are a pure function of a person's stored fields; the cache lives outside saved state so a loaded game replays identically
const PSC={},SSC={};
// A new independent runs with p=I before election; after joining a caucus p is D/R and aff remains I.
const independentBeliefs=m=>m.p==="I"||m.aff==="I"||!!m.ind;
function posOf(m){if(m.P&&m.pos)return m.pos;const id=m.id,c=PSC[id];if(c&&c.i===m.ideo&&c.a===m.ar&&c.f===independentBeliefs(m))return c.p;const out=posOf0(m);PSC[id]={i:m.ideo,a:m.ar,f:independentBeliefs(m),p:out};return out}
function posOf0(m){const id=m.id||0,base=m.ideo||0,ar=ARP[m.ar]||{},ind=independentBeliefs(m),amp=ind?1.1:.72,tw=hs(id,400),out=[];
 for(let a=0;a<POLN;a++){const g=hs(id,300+a)+hs(id,340+a)+hs(id,380+a)-1.5;let v=base*POLL[a]+(ar[POL[a][0]]||0)+g*2*amp;
  if(tw<.16){const pop={labor:-.9,spend:-.3,immig:.9,foreign:.9,civil:.4,reg:-.5,tax:-.3}[POL[a][0]];if(pop)v+=pop}      // populist streak
  else if(tw<.3){const lib={civil:-.9,crime:-.5,tax:.5,reg:.6,gov:.6,immig:-.4,spend:.3}[POL[a][0]];if(lib)v+=lib}   // libertarian streak
  out.push(Math.round(Math.max(-2,Math.min(2,v))*10)/10)}
 return out}
// how much a person cares about each area (their signature issues): district concern, committee-style category, plus personality
const CAT2POL={edu:["edu"],hlt:["health"],inf:["spend"],wel:["labor","spend"],hou:["housing"]};
function salOf(m){const c=SSC[m.id];if(c&&c.c===m.cat&&c.a===m.ar)return c.s;const s2=salOf0(m);SSC[m.id]={c:m.cat,a:m.ar,s:s2};return s2}
function salOf0(m){const id=m.id||0,s=[];for(let a=0;a<POLN;a++)s.push(.7+hs(id,500+a)*.7);
 for(const k of CAT2POL[m.cat]||[])s[POLX[k]]+=.6;const ar=ARP[m.ar]||{};for(const k in ar)s[POLX[k]]+=Math.min(.3,Math.abs(ar[k]));
 return s.map(v=>Math.round(v*100)/100)}
function signature(m,n=3){const p=posOf(m),s=salOf(m);return POL.map((a,i)=>[i,s[i]*(.6+Math.abs(p[i])/2)]).sort((x,y)=>y[1]-x[1]).slice(0,n).map(x=>x[0])}
// ---- how voters take a law (sources, dates and simplifications: docs/research/law-effects.md)
// [Democrats for, Democrats against, Republicans for, Republicans against], in percent, from published national polls. A change with no poll behind it is absent and leaves voters neutral.
// Pew printed the share who would raise each kind of spending and said that no more than about a quarter would cut any of them, so 25 stands for "against" there.
const VPOLL={mw:[87,13,28,72],edu:[72,25,72,25],inf:[64,25,57,25],hlt:[73,25,27,25],wel:[60,25,60,25],high:[74,19,43,27],corp:[81,19,43,32],tax:[3,49,3,60],reg:[40,20,6,68],rentcap:[86,14,79,21],
 police:[34,25,61,5],defense:[26,31,56,10],tariff:[7,93,71,28],immig:[41,16,10,48],ctax:[70,30,70,30],erps:[61,39,61,39],decrim:[85,15,40,60],lenient:[63,32,63,32],treat:[67,26,67,26]},
 VHIGH=2e5,VAREA={edu:"schools",hlt:"health care",inf:"roads and bridges",wel:"help for the poor",hou:"housing"};
// One provision: [poll, +1 when it does what the poll asks or -1 when it does the opposite, size 0 to 1, plain name], or null when no poll covers it.
function voterItem(p,cost){const d=p.d||0,up=d>0,u1=up?1:-1,sz=(x,k)=>cl(Math.abs(x)/k,.15,1),T=VPOLL;
 switch(p.t){
  case"mw":case"cmw":return[T.mw,u1,sz(d,2),up?"the higher minimum wage":"the lower minimum wage"];
  case"sp":case"program":case"grant":{const k=p.k||p.area,x=cost||d;return T[k]?[T[k],x>0?1:-1,sz(x,30),(x>0?"more money for ":"the cuts to ")+VAREA[k]]:null}
  case"tax":case"bracket":{if(!d)return null;const co=p.k=="corp";return co||p.t=="bracket"&&p.above>=VHIGH?[co?T.corp:T.high,u1,sz(d,2),(up?"higher":"lower")+" taxes on "+(co?"corporations":"high incomes")]:[T.tax,u1,sz(d,1),up?"the tax increase":"the tax cut"]}
  case"credit":case"exempt":return[T.tax,-1,sz(cost,60),"the tax break"];
  case"reg":return[T.reg,u1,sz(d,1.5),up?"the tighter rules on business":"the looser rules on business"];
  case"rentcap":return[T.rentcap,1,1,"the cap on rents"];
  case"jus":return p.k=="police"?[T.police,u1,sz(d,20),up?"more money for police":"the cuts to police"]:p.k=="rehab"?[T.treat,u1,sz(d,10),up?"more treatment and rehabilitation":"the cuts to rehabilitation"]:null;
  case"sent":return p.cat=="d"?[T.lenient,p.m<1?1:-1,1,p.m<1?"shorter drug sentences":"longer drug sentences"]:null;
  case"mand":return p.cat=="d"?[T.lenient,p.rm?1:-1,1,p.rm?"the end of mandatory drug sentences":"mandatory drug sentences"]:null;
  case"divert":return(p.cats||[]).includes("d")?[T.treat,1,1,"treatment instead of prison"]:null;
  case"decrim":return p.sub=="m"?[T.decrim,1,1,"the end of marijuana arrests"]:null;
  case"defense":return[T.defense,u1,sz(d,10),up?"more money for defense":"the defense cuts"];
  case"tariff":return[T.tariff,u1,sz(d,5),up?"the higher tariffs":"the lower tariffs"];
  case"immig":return[T.immig,u1,sz(d,20),up?"more legal immigration":"less legal immigration"];
  case"ctax":return[T.ctax,1,1,"the carbon tax"];
  case"erps":return[T.erps,1,1,"the clean power rule"]}
 return null}
// The lean (+ = Democratic, in points of margin) of the voters who judge the player: the nation for a President, the state for a governor, the district for a member.
const voterLean=()=>G.off==2?0:G.off==1?(h0().lean||0):(G.me.dl||0);
// Getting something done is worth up to 2 by itself, less the more voters dislike it, and in step with the size of what was done: until 2027-01-02 a state program of $2 a person
// earned as much credit as one of $40. `size` is 0 to 1; a law no poll covers is sized by its cost, or counts in full when it is not about money.
const lawBit=(p,c)=>["sp","program","grant"].includes(p.t)?cl(Math.abs(c||p.d||0)/30,.15,1):1;
// How a law sits with those voters: net from -1 (nearly all against) to 1 (nearly all for), w its size in approval points, and the parts they liked and disliked most.
function voterMood(P,pc,lean){const D=cl(.5+(lean||0)/200,.1,.9),L=[];let n=0,sum=0,size=0;
 for(const p of P||[]){let c=0;try{c=pc?pc(p):0}catch(e){}const it=voterItem(p,c);size+=it?it[2]:lawBit(p,c);if(!it)continue;const[a,b,x,y]=it[0],v=it[1]*((a-b)*D+(x-y)*(1-D))/100;L.push([it[3],v*it[2],v]);n+=v*it[2];sum+=it[2]}
 const net=n/Math.max(1,sum),by=[...L].sort((a,b)=>b[1]-a[1]),t=by[0],b=by[by.length-1];
 size=L.length||(P||[]).length?Math.min(1,size):1;
 return{net,size,w:+cl(2*size*(1+2*Math.min(0,Math.max(net,-.5)))+5*net,-2,5).toFixed(1),like:t&&t[2]>.1?t[0]:"",dis:b&&b[2]<-.1?b[0]:""}}
const voterMoodOf=(P,f)=>{const s=f?natView(h0()):h0();return voterMood(P,p=>stat(s,[p]),voterLean())};
// The same reading as a clause for a sentence about the law; empty when voters have no strong view.
const voterSay=m=>m.like&&m.dis?`voters liked ${m.like} but not ${m.dis}`:m.like?`voters liked ${m.like}`:m.dis?`voters did not want ${m.dis}`:"";
// Broad tax increases past the first point cost approval on top (the first point is in the reaction above); taxes on high incomes and corporations do not, because most voters want them.
const broadTax=P=>(P||[]).reduce((a,p)=>a+(p.d>0&&(p.t=="tax"&&p.k!="corp"||p.t=="bracket"&&!(p.above>=VHIGH))?p.d*(p.t=="bracket"?.5:1):0),0);
// ---- what a bill pushes on each area (-1 toward the activist-government pole, +1 toward the market/order pole)
function pvOf(P,pc){const v=new Array(POLN).fill(0),add=(k,x)=>{v[POLX[k]]+=x},mag=(x,k)=>Math.max(0,Math.min(1,Math.abs(x)/k));
 for(const p of P||[]){const t=p.t,d=p.d||0,sg=Math.sign(d);let c=0;try{c=pc?pc(p):0}catch(e){}
  if(t=="tax"||t=="bracket"){add("tax",-sg*(.25+.75*mag(d,t=="bracket"?4:1.5)));add("spend",sg*.1)}
  else if(t=="credit"||t=="exempt"){add("tax",.3);add("spend",-.1*sg||.1)}
  else if(t=="sp"||t=="program"||t=="grant"){const m=.25+.75*mag(c||d,80),up=(c||d)>0?1:-1,k=p.k||p.area;add("spend",-up*m);if(k=="edu")add("edu",-up*m);if(k=="hlt")add("health",-up*m);if(k=="hou")add("housing",-up*m*.6);if(k=="wel")add("labor",-up*m*.4);if(k=="inf")add("gov",-up*m*.2)}
  else if(t=="mw"){add("labor",-sg*(.3+.7*mag(d,6)))}
  else if(t=="cmw"){add("labor",-.5)}
  else if(t=="reg"){add("reg",sg<0?.6:-.6);add("env",sg<0?.35:-.35);add("gov",sg<0?.3:-.3)}
  else if(t=="rentcap"){add("housing",-.8);add("reg",-.2)}
  else if(t=="housing"){add("housing",-.35);add("spend",-.2)}
  else if(t=="tariff"){add("foreign",sg>0?.8:-.8)}
  else if(t=="immig"){add("immig",sg>0?-.8:.8)}
  else if(t=="defense"){add("defense",sg>0?.7:-.7);add("spend",sg>0?-.2:.2)}
  else if(t=="jus"){const sg2=p.d>0?1:-1;if(p.k=="police")add("crime",.55*sg2);else if(p.k=="rehab"||p.k=="prev"){add("crime",-.45*sg2);add("spend",-.1*sg2)}else add("spend",-.1*sg2)}
  else if(t=="ctax"){add("env",-.7);add("tax",-.3)}
  else if(t=="ecredit"){const f=p.src.some(k=>k=="coal"||k=="gas")&&!p.src.some(k=>k=="sol"||k=="win"||k=="nuc");add("env",f?.5:-.45);add("spend",-.1)}
  else if(t=="erps"||t=="estd"){add("env",-.65);add("reg",-.25)}
  else if(t=="epermit"){add("env",p.d>0?.4:-.4);add("reg",p.d>0?.3:-.3)}
  else if(t=="eplant"){add("env",p.src=="coal"?.55:p.src=="gas"?.25:p.src=="nuc"?.0:-.35);add("spend",p.own=="pub"?-.3:0)}
  else if(t=="egrid"||t=="eeff"){add("env",-.25);add("spend",-.2)}
  else if(t=="eenv"){add("env",p.d>0?-.55:.55);add("reg",p.d>0?-.3:.3)}
  else if(t=="erate"){add("reg",-.45);add("labor",-.1)}
  else if(t=="prison"){add("crime",p.beds>0?.5:-.5);if(p.beds>0)add("spend",-.15)} // construction costs money; closing beds alone saves nothing
  else if(t=="sent"){add("crime",p.m>1?.6:-.6);add("civil",p.m>1?.2:-.2)}
  else if(t=="mand"){add("crime",p.rm?-.6:.6);add("civil",p.rm?-.25:.25)}
  else if(t=="decrim"){add("crime",-.55);add("civil",-.5)}
  else if(t=="divert"){add("crime",-.45)}
  else if(t=="repeal"){add("gov",.4)}}
 return v.map(x=>Math.max(-1,Math.min(1,x)))}
// the belief term for V(): sum over areas of salience x (position/2) x what the bill does there
// Vote-only path needs the identical numeric term, not the dominant-issue explanation.
function beliefValue(m,pv){const p=posOf(m),s=salOf(m);let t=0;for(let a=0;a<POLN;a++){if(!pv[a])continue;t+=s[a]*(p[a]/2)*pv[a]}return Math.max(-1.6,Math.min(1.6,.62*t))}
function beliefTerm(m,pv){const p=posOf(m),s=salOf(m);let t=0,best=0,bi=-1;for(let a=0;a<POLN;a++){if(!pv[a])continue;const c=s[a]*(p[a]/2)*pv[a];t+=c;if(Math.abs(c)>best){best=Math.abs(c);bi=a}}return[Math.max(-1.6,Math.min(1.6,.62*t)),bi]}
// ---- identities and labels
function nearestIdn(pos){let b=null,bd=1e9;for(const x of IDN_ALL){let d=0;for(let i=0;i<POLN;i++)d+=Math.abs(x[3][i]-pos[i])*POLW[i];if(d<bd){bd=d;b=x}}return{id:b[0],nm:b[1],d:bd/POLW.reduce((a,b)=>a+b,0)/2}}
// a politician's one-line profile: the stances that define them (their strongest, most-cared-about positions)
const stLab=(i,v)=>POL[i][3][stanceOf(v)];
function profileOf(m){const p=posOf(m);return signature(m,3).map(i=>`${POL[i][1].toLowerCase()}: ${stLab(i,p[i]).toLowerCase()}`)}
// where two people differ most / agree most (for conversations and coalitions)
function posGap(a,b){const p=posOf(a),q=posOf(b),s=salOf(a),t=salOf(b),L=[];for(let i=0;i<POLN;i++)L.push([i,Math.abs(p[i]-q[i]),(s[i]+t[i])/2]);return L}
function posDist(a,b){const p=posOf(a),q=posOf(b);let d=0,w=0;for(let i=0;i<POLN;i++){d+=POLW[i]*Math.abs(p[i]-q[i]);w+=POLW[i]}return d/w/4}
const cross=m=>{const p=posOf(m),L=[];for(let i=0;i<POLN;i++){const v=p[i]*(m.p=="D"?-1:1);if(v<-.9)L.push(i)}return L} // areas where they break with their party's usual line
