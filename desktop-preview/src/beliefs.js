// Republic — Milestone 13: multidimensional political positions.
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
