"use strict";
// Local art: icons, generated portraits, charts, chamber hemicycle and the US map. No external assets or network.
const ICO={
 office:'<rect x="3" y="8" width="18" height="12" rx="1.5"/><path d="M9 8V5.5h6V8M3 13h18M11 13v2h2v-2"/>',
 chamber:'<path d="M3 20h18M5 20v-8M9 20v-8M15 20v-8M19 20v-8M4 12h16M7 12a5 5 0 0 1 10 0M12 7V3.5M12 3.5h3"/>',
 people:'<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6M16 5.6a3 3 0 0 1 0 5.8M18.5 14.4c1.6.8 2.5 2.600 2.500 5.600"/>',
 draft:'<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6M9 8.500h2"/>',
 map:'<path d="M3 6.500l6-2.500 6 2.500 6-2.500v13.500l-6 2.500-6-2.500-6 2.500zM9 4v13.500M15 6.500V20"/>',
 laws:'<path d="M12 3v17M7 20h10M5 7h14M7.500 7L4.500 14a3.500 3.500 0 0 0 6 0zM16.500 7l-3 7a3.500 3.500 0 0 0 6 0z"/>',
 ballot:'<path d="M4 11h16v9H4zM8 11V4h8v7M9.500 15.500l2 2 3.500-3.500"/>',
 news:'<path d="M5 4h12v16H7a2 2 0 0 1-2-2zM17 8h3v10a2 2 0 0 1-2 2M8 8h6M8 12h6M8 16h4"/>',
 bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 20a2 2 0 0 0 4 0"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.400-1 .9-1 1.700M12 17v.1"/>',
 star:'<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.800L12 16.800 6.800 19.600l1-5.800L3.500 9.700l5.900-.8z"/>',
 coin:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v10M9.500 9.500c0-1 1-1.700 2.500-1.700s2.500.7 2.500 1.700-1 1.500-2.500 1.700-2.500.7-2.500 1.800 1 1.700 2.500 1.700 2.500-.7 2.500-1.700"/>',
 clock:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
 mail:'<rect x="3" y="5.500" width="18" height="13" rx="1.500"/><path d="M3.500 7l8.500 6 8.500-6"/>',
 quill:'<path d="M20 4c-8 0-13 5-14 14l-2 2M20 4c0 6-4 10-11 10M9 14h5"/>',
 flag:'<path d="M5 21V4M5 5h12l-2.500 3.500L17 12H5"/>',
 bolt:'<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
 gavel:'<path d="M14 5l5 5M11.500 7.500l5 5M5 19l7-7M3.500 20.500h8M10 4l5 5-3 3-5-5z"/>',
 save:'<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/>',
 chart:'<path d="M4 4v16h16M8 15l3.500-4 3 2.500L20 7"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M9 21h6"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.800v3M12 18.200v3M2.800 12h3M18.200 12h3M5.500 5.500l2.100 2.100M16.400 16.400l2.100 2.100M5.500 18.500l2.100-2.100M16.400 7.600l2.100-2.100"/><circle cx="12" cy="12" r="6.800"/>',
 home:'<path d="M3.500 11.500L12 4l8.500 7.500M6 10v10h12V10M10 20v-5.500h4V20"/>',
 book:'<path d="M4 5.500C6.600 4 9.600 4 12 5.500c2.400-1.500 5.400-1.500 8 0V19c-2.600-1.500-5.600-1.500-8 0-2.400-1.500-5.400-1.500-8 0zM12 5.500V19"/>',
 shield:'<path d="M12 3l7 3v5.500c0 4.500-3 8-7 9.500-4-1.500-7-5-7-9.500V6zM9 12l2 2 4-4"/>',
 history:'<path d="M4 12a8 8 0 1 0 2.500-5.800M4 4v4h4M12 8v4l3 2"/>',
 dot:'<circle cx="12" cy="12" r="3"/>',
 search:'<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500v.5"/>',
 trend:'<path d="M3 17l6-6 4 4 8-9M15 6h6v6"/>',
 pin:'<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z"/>',
 handshake:'<path d="M3 12l4-4 4 2 4-2 6 6-5 5-3-2-3 2-5-4zM8 14l2 2"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.500"/>',
 fire:'<path d="M12 3c1 4 5 5.500 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .2 1.500 1 2 2 2 0-3-.500-5 1-8z"/>'
};
const ic=(n,s=18,c="")=>`<svg class="ic ${c}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]||""}</svg>`;

// ---- Generated portraits (deterministic from the politician's id; flat illustrated style)
const SKIN=["#f1cfb1","#e6b98f","#cf9568","#ab724b","#7f5033","#5b3822"],HAIRC=["#17120f","#2f2018","#5a3a20","#8a6130","#b79862","#8c8c8c","#cfcfcf"],SUITC=["#26314a","#34343c","#213a35","#4a2f37","#2b2f3a","#3d392f","#1d2a3d"],BGC=[["#3a4766","#232c44"],["#4a3d2c","#2d241a"],["#2f4c45","#1b2e29"],["#4b3946","#2d2029"],["#3a4558","#222936"],["#4f4636","#2f2a20"]];
const FEMN=new Set("Dana Robin Elena Priya Grace Hannah Nora Carmen Ingrid Maya Rosa Tamika Leah Imani Celeste Ada Noor Wendy Lila Joan Beth Yasmin Opal Thea Marisol Frances".split(" ")),MALN=new Set("Marcus Tomas Omar Luis Jerome Walter Felix Dwight Harold Gus Victor Ray Boris Calvin Silas Andre Mateo Kofi Raul Cliff Hugo Stan Dev".split(" "));
const hs=(id,k)=>{const x=Math.sin((id+1)*12.9898+k*78.233)*43758.5453;return x-Math.floor(x)};
const isF=m=>{const f=(m.nm||"").split(" ")[0];return FEMN.has(f)?1:MALN.has(f)?0:nmNew()&&nmLists().F.has(f)?1:nmNew()&&nmLists().M.has(f)?0:hs(m.id||0,99)<.5};
// Birth years are fixed at creation. Service, party changes and promotions never reset the clock.
const careerYear=()=>2027+Math.floor((typeof G!=="undefined"&&G&&G.n?G.n.q:0)/4);
const legacyAge=m=>Math.round(34+(m.yrs||0)*1.6+hs(m.id||0,5)*16);
function ageOf(m){
 if(m.P&&Number.isFinite(m.age0))return m.age0+careerYear()-2027;
 if(Number.isSafeInteger(m.birthYear)){
  const q=m.out&&m.out.how==="died"?m.out.q:null;
  return (Number.isFinite(q)?2027+Math.floor(q/4):careerYear())-m.birthYear;
 }
 return legacyAge(m);
}
function bornAt(m,age){
 m.birthYear=careerYear()-Math.floor(age);
 return m;
}
function generationMember(m,ch){
 const min=lifeMin(ch,ch==="GOV"&&m.st||G.home);
 const seed=hs(m.id,161),years=Math.max(0,Math.floor(m.yrs||0));
 // Some first-time challengers come from local organizing instead of a long term in office.
 const rising=seed<.18&&ch!=="PRES"&&ch!=="GOV";
 const age=min+years+(rising?Math.floor(seed*24):7+Math.floor(hs(m.id,162)*32));
 if(rising&&age<35&&m.amb>=.7)m.rising=1;
 bornAt(m,age);
 if(age<26)m.job=hs(m.id,165)<.5?"community organizer":"district aide";
 return lifeFit(m,rising);
}
// One migration per old career. New entrants are dated by their creation path.
function dateCareer(legacy){
 if(G.generations===1)return;
 const seen=new Map();
 function date(m,ch){
  if(!m||m.P||!m.nm)return;
  if(seen.has(m.id)&&Number.isInteger(m.id)){m.birthYear=seen.get(m.id);return}
  if(legacy){
   const age=m.jlv&&Number.isFinite(m.age0)&&Number.isFinite(m.qj)?Math.round(m.age0+(G.n.q-m.qj)/4):legacyAge(m);
   bornAt(m,age);
   if(m.out&&m.out.how==="died")m.birthYear=2027+Math.floor(m.out.q/4)-age;
  }else if(ch)generationMember(m,ch);
  else if(!Number.isInteger(m.birthYear))bornAt(m,legacyAge(m));
  if(!legacy&&m.fw==null)m.fw=careerYear()-Math.floor(m.yrs||0); // the year of the first win, fixed for good
  seen.set(m.id,m.birthYear);
 }
 for(const ch of CHALL)for(const m of members(ch))date(m,ch);
 date(G.gov,"GOV");date(G.prs,"PRES");
 for(const m of Object.values(G.pool||{}))date(m);
 for(const bench of Object.values(G.ct?.sc||{}))for(const m of bench)date(m);

 const crew=G.me.crew;
 if(crew){for(const l of [...(crew.ld||[]),...(crew.cd?.l||[])])date(l.m);date(crew.riv?.m)}
 if(!Number.isFinite(G.me.age0))G.me.age0=Math.max(18,legacyAge(G.me)-Math.floor(G.n.q/4));
 G.me.birthYear=2027-G.me.age0;
 G.generations=1;
}
function portrait(m,sz=64,cls=""){if(!m)return"";return portraitSvg(m,sz,cls)}

// ---- Charts
// Editorial quantitative graphics: no interpolated missing observations or invented data.
const vizFinite=v=>typeof v==="number"&&Number.isFinite(v);
function vizRuns(values){const runs=[];let run=[];values.forEach((v,i)=>{if(vizFinite(v))run.push([i,v]);else if(run.length){runs.push(run);run=[]}});if(run.length)runs.push(run);return runs}
function lineChart(ser,o={}){
 const all=ser.flatMap(s=>s.d).filter(vizFinite);if(!all.length)return '<p class="m viz-empty">The chart fills in as quarters pass.</p>';
 const w=o.w||560,h=o.h||170,B=26,T=12,R=14,n=Math.max(...ser.map(s=>s.d.length));
 const fm=o.fmt||(v=>Math.abs(v)>=1e4?Math.round(v/100)/10+"k":Math.abs(v)>=100?Math.round(v):Math.round(v*10)/10),fmt=v=>esc(String(fm(v)).replace(/^-/,"−"));
 let mn=Math.min(o.min??Infinity,...all),mx=Math.max(o.max??-Infinity,...all);if(mx-mn<1e-6){mx+=1;mn-=1}const pad=(mx-mn)*.08;if(o.min==null)mn-=pad;if(o.max==null)mx+=pad;
 if(!ser.some(s=>vizRuns(s.d).some(run=>run.length>=2))){
  const note=n<2?"A second quarter draws the line.":"No consecutive quarterly readings to draw a line.";
  return '<div class="onept">'+ser.map(s=>{const points=s.d.map((v,i)=>[i,v]).filter(x=>vizFinite(x[1]));if(!points.length)return "";const last=points.at(-1),label=(o.labels||[])[last[0]];return '<div class="viz-current"><small>'+esc(s.n)+'</small><b>'+fmt(last[1])+'</b>'+(label?'<small>'+esc(label)+'</small>':"")+(points.length>1?'<small class="m">'+points.length+' recorded readings</small>':"")+'</div>'}).join("")+'<small class="m">'+esc(note)+'</small></div>';
 }
 const L=Math.max(34,Math.max(...[mn,(mn+mx)/2,mx].map(v=>String(fm(v)).length))*6.5+12),X=i=>L+i/(n-1)*(w-L-R),Y=v=>T+(1-(v-mn)/(mx-mn))*(h-T-B);
 const grid=[0,.5,1].map(t=>{const v=mn+(mx-mn)*t,y=Y(v);return '<line x1="'+L+'" x2="'+(w-R)+'" y1="'+y+'" y2="'+y+'" class="gl"/><text x="'+(L-7)+'" y="'+(y+4)+'" text-anchor="end" class="ax">'+fmt(v)+'</text>'}).join("");
 const labels=(o.labels||[]).slice(0,n).map((t,i,a)=>{const k=Math.max(1,Math.ceil(a.length/5)),last=a.length-1,show=i===last||i%k===0&&last-i>=Math.ceil(k*.8);return show?'<text x="'+X(i)+'" y="'+(h-6)+'" text-anchor="'+(i===0?"start":i===last?"end":"middle")+'" class="ax">'+esc(t)+'</text>':""}).join("");
 const dashes=["","7 3","2 3","9 3 2 3","3 2 1 2"];
 const series=ser.map((s,si)=>vizRuns(s.d).map(run=>{const pts=run.map(([i,v])=>[X(i),Y(v)]),p=pts.map(a=>a.map(v=>v.toFixed(2)).join(",")).join(" "),first=pts[0],last=pts.at(-1),c=esc(s.c),dash=dashes[si%dashes.length];
 if(run.length===1)return '<rect class="viz-isolated" x="'+(first[0]-2.5)+'" y="'+(first[1]-2.5)+'" width="5" height="5" rx="1" fill="'+c+'"><title>'+esc(s.n)+': '+fmt(run[0][1])+'</title></rect>';
 const gid="vz"+c.replace(/[^0-9a-z]/gi,"");return (o.area!==false&&ser.length===1?'<defs><linearGradient id="'+gid+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+c+'" stop-opacity=".42"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></linearGradient></defs><path class="viz-area" d="M'+first[0]+','+(h-B)+' L'+p.replace(/ /g," L")+' L'+last[0]+','+(h-B)+' Z" fill="url(#'+gid+')" opacity="1"/>':"")+'<rect class="viz-end" x="'+(last[0]-3)+'" y="'+(last[1]-3)+'" width="6" height="6" rx="3" fill="'+c+'" stroke="#0d141c" stroke-width="1.5"/>'+'<polyline class="viz-line" fill="none" stroke="'+c+'" '+(dash?'stroke-dasharray="'+dash+'" ':"")+'points="'+p+'"><title>'+esc(s.n)+'</title></polyline>'
 }).join("")).join("");
 const summary=ser.map((s,i)=>{const points=s.d.map((v,j)=>[j,v]).filter(x=>vizFinite(x[1]));if(!points.length)return "";const last=points.at(-1),label=(o.labels||[])[last[0]],prev=points.at(-2),delta=prev&&prev[0]===last[0]-1?last[1]-prev[1]:null;
 return '<div class="viz-current"><small><svg class="viz-swatch" width="18" height="8" aria-hidden="true"><path d="M0 4H18" stroke="'+esc(s.c)+'" stroke-width="2" stroke-dasharray="'+dashes[i%dashes.length]+'"/></svg>'+esc(s.n)+'</small><b>'+fmt(last[1])+'</b>'+(label?'<small>'+esc(label)+'</small>':"")+(delta!=null?'<small class="viz-change">'+(/[1-9]/.test(fmt(delta))?'From the last quarter: '+(delta>0?"+":"")+fmt(delta).replace(/%$/,' points'):'No real change')+'</small>':"")+'</div>'}).join("");
 return '<div class="viz-chart"><div class="viz-summary">'+summary+'</div><svg class="chart" viewBox="0 0 '+w+' '+h+'" width="100%" role="img" aria-label="'+esc(o.title||"Chart")+'">'+grid+labels+series+'</svg></div>'
}
function gauge(v,max,label,c){const p=Number.isFinite(v)&&max>0?cl(v/max,0,1):0;return '<div class="viz-gauge" role="img" aria-label="'+esc(label)+': '+esc(String(Math.round(v)))+' out of '+esc(String(max))+'"><div class="viz-gauge-track"><i style="width:'+(p*100)+'%;background:'+esc(c||"var(--br)")+'"></i><span style="left:'+(p*100)+'%"></span></div><small><span>0</span><span>'+esc(String(max))+'</span></small></div>'}
const hbar=(v,mx,c)=>'<span class="hb"><i style="width:'+(mx>0?cl(v/mx,0,1)*100:0)+'%;background:'+esc(c||"var(--br)")+'"></i></span>';


// ---- Infographic parts shared by Economy and History (pure SVG/HTML, no assets). parts: [value,color,label]
function donutH(parts,o={}){const tot=parts.reduce((s,p)=>s+Math.max(0,p[0]),0),R=44,C=2*Math.PI*R;let acc=0;
 const arcs=tot>0?parts.filter(p=>p[0]>0).map(p=>{const len=p[0]/tot*C,seg='<circle class="gv-arc" cx="60" cy="60" r="'+R+'" fill="none" stroke="'+esc(p[1])+'" stroke-width="15" stroke-dasharray="'+len.toFixed(2)+' '+(C-len).toFixed(2)+'" stroke-dashoffset="'+(-acc).toFixed(2)+'" transform="rotate(-90 60 60)"><title>'+esc(p[2])+': '+p[0]+'</title></circle>';acc+=len;return seg}).join(""):'<circle cx="60" cy="60" r="'+R+'" fill="none" stroke="#33414d" stroke-width="15"/>';
 const lg=parts.map(p=>'<li><i style="background:'+esc(p[1])+'"></i><span>'+esc(p[2])+'</span><b>'+p[0]+'</b></li>').join("");
 return '<div class="gv-donut"><svg viewBox="0 0 120 120" role="img" aria-label="'+esc(o.title||"Breakdown")+'"><circle cx="60" cy="60" r="'+R+'" fill="none" stroke="#1d2833" stroke-width="15"/>'+arcs+'<text x="60" y="58" text-anchor="middle" class="gv-big">'+esc(String(o.center==null?tot:o.center))+'</text><text x="60" y="74" text-anchor="middle" class="gv-sub">'+esc(o.sub||"")+'</text></svg><ul class="gv-legend">'+lg+'</ul></div>'}
function stackBarH(parts,o={}){const tot=parts.reduce((s,p)=>s+Math.max(0,p[0]),0)||1;
 return '<div class="gv-stack" role="img" aria-label="'+esc((o.title||"Shares")+": "+parts.map(p=>p[2]+" "+(o.fmt?o.fmt(p[0]):Math.round(p[0]/tot*100)+"%")).join(", "))+'">'+parts.map(p=>'<span style="flex:'+Math.max(.0001,p[0]/tot).toFixed(4)+';background:'+esc(p[1])+'" title="'+esc(p[2]+': '+(o.fmt?o.fmt(p[0]):Math.round(p[0]/tot*100)+'%'))+'">'+(p[0]/tot>.22?'<em style="color:'+((c=>c&&relLum(c)<.22)(cssRgb(p[1]))?'#f2ede0':'#0f1720')+'">'+esc(p[2])+'</em>':"")+'</span>').join("")+'</div>'}
function barsH(items,o={}){const mx=Math.max(...items.map(i=>i.v),1e-9),W=60*items.length+20,H=130,T=18;
 return '<svg class="gv-bars" viewBox="0 0 '+W+' '+(T+H+34)+'" role="img" aria-label="'+esc(o.title||"Bars")+'">'+items.map((it,i)=>{const h=Math.max(2,it.v/mx*H),x=14+i*60;return '<rect x="'+x+'" y="'+(T+H-h)+'" width="40" height="'+h+'" rx="3" fill="'+esc(it.c||"#d9bb81")+'"><title>'+esc(it.l+': '+it.t)+'</title></rect><text x="'+(x+20)+'" y="'+(T+H-h-5)+'" text-anchor="middle" class="gv-val">'+esc(it.t)+'</text><text x="'+(x+20)+'" y="'+(T+H+14)+'" text-anchor="middle" class="gv-cat">'+esc(it.l)+'</text>'+(it.s?'<text x="'+(x+20)+'" y="'+(T+H+28)+'" text-anchor="middle" class="gv-sub2" fill="'+esc(it.sc||"#c4d1db")+'">'+esc(it.s)+'</text>':"")}).join("")+'</svg>'}

// ---- Chamber hemicycle: every seat is a politician, selectable. mode: party | vote | trust
// Drawn legislative room (no assets): carpet, wainscot wall with pilasters and a cornice, tiered wooden desks, a stepped dais with rostrum, flags and a seal.
function hemiDeco(cx,cy,RO,radii,gap,W,H){
 const arc=(r,y0)=>"M"+(cx-r)+" "+(cy+(y0||0))+" A"+r+" "+r+" 0 0 1 "+(cx+r)+" "+(cy+(y0||0)),band=(r1,r2)=>"M"+(cx-r2)+" "+cy+" A"+r2+" "+r2+" 0 0 1 "+(cx+r2)+" "+cy+" L"+(cx+r1)+" "+cy+" A"+r1+" "+r1+" 0 0 0 "+(cx-r1)+" "+cy+"Z";
 const WI=RO+14,WO=RO+58;let pil="";
 for(let k=0;k<=18;k++){const a=Math.PI*k/18,c=Math.cos(a),sn=Math.sin(a);pil+='<path d="M'+(cx+WI*c).toFixed(1)+' '+(cy-WI*sn).toFixed(1)+' L'+(cx+(WO-8)*c).toFixed(1)+' '+(cy-(WO-8)*sn).toFixed(1)+'" stroke="#c9a566" stroke-width="3" opacity=".55"/>'}
 let arch="";for(let k=0;k<18;k++){const a=Math.PI*(k+.5)/18,r=(WI+WO)/2;arch+='<rect x="-9" y="-15" width="18" height="30" rx="9" fill="#e9c98a" opacity=".13" transform="translate('+(cx+r*Math.cos(a)).toFixed(1)+' '+(cy-r*Math.sin(a)).toFixed(1)+') rotate('+(90-a*180/Math.PI).toFixed(1)+')"/>'}
 const desks=radii.map(r=>'<path d="'+arc(r,gap*.5)+'" fill="none" stroke="#1d130a" stroke-width="'+(gap*.78).toFixed(1)+'" opacity=".55"/><path d="'+arc(r,gap*.36)+'" fill="none" stroke="url(#hmDesk)" stroke-width="'+(gap*.5).toFixed(1)+'"/><path d="'+arc(r,gap*.08)+'" fill="none" stroke="#e0b878" stroke-width="1.1" opacity=".5"/>').join("");
 // a U.S. flag at rest on its staff: the union at the top, the stripes falling in folds
 const flag=x=>'<path d="M'+(x-3)+' '+(cy-64)+'l3.200-7 3.200 7z" fill="#e6c06a"/><rect x="'+(x-1)+'" y="'+(cy-64)+'" width="2.400" height="60" fill="#c9a566"/><path d="M'+(x+1.4)+' '+(cy-61)+'q9 2 12 20l5 30-5 2-3-2-4 2.500-5-2z" fill="#efe3cb"/><path d="M'+(x+3.5)+' '+(cy-40)+'l2 30.500h2.600l-1.600-31zM'+(x+9)+' '+(cy-42)+'l3 31 2.500-.6-3.300-31zM'+(x+13)+' '+(cy-43)+'l4 31 1.400-.6-4.600-31z" fill="#b43f38"/><path d="M'+(x+1.4)+' '+(cy-61)+'q9 2 12 20l-1 3-11 1z" fill="#24466b"/>';
 return '<defs><radialGradient id="hmSpot" cx="50%" cy="100%" r="80%"><stop offset="0" stop-color="#ffe7b0" stop-opacity=".42"/><stop offset=".6" stop-color="#ffe7b0" stop-opacity=".08"/><stop offset="1" stop-color="#ffe7b0" stop-opacity="0"/></radialGradient><radialGradient id="hmCarpet" cx="50%" cy="100%" r="100%"><stop offset="0" stop-color="#2d5560"/><stop offset=".55" stop-color="#1c3a47"/><stop offset="1" stop-color="#122733"/></radialGradient><linearGradient id="hmWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b2a1b"/><stop offset="1" stop-color="#241810"/></linearGradient><linearGradient id="hmDesk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6238"/><stop offset="1" stop-color="#4a3220"/></linearGradient><linearGradient id="hmGild" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ecd49a"/><stop offset="1" stop-color="#9a7b3e"/></linearGradient></defs>'
 +'<g class="hemi-deco" aria-hidden="true" pointer-events="none"><path d="'+band(0,WO+10)+'" fill="url(#hmWall)"/><path d="'+band(WI,WO)+'" fill="#4a3420" opacity=".9"/>'+arch+pil+'<path d="'+arc(WO)+'" fill="none" stroke="url(#hmGild)" stroke-width="3"/><path d="'+arc(WO+6)+'" fill="none" stroke="#c9a566" stroke-width="1" opacity=".6"/><path d="'+arc(WI)+'" fill="none" stroke="url(#hmGild)" stroke-width="2"/>'
 +'<path d="'+band(0,WI)+'" fill="url(#hmCarpet)"/>'+desks
 +'<path d="'+band(0,112)+'" fill="#3b2a1b"/><path d="'+band(0,100)+'" fill="#5a4129"/><path d="'+band(0,88)+'" fill="#7a5a38"/><path d="'+arc(100)+'" fill="none" stroke="#e0b878" stroke-width="1" opacity=".6"/>'+flag(cx-78)+flag(cx+54)
 +'<path d="'+band(0,WO+10)+'" fill="url(#hmSpot)"/></g>'}

// ---- Chamber hemicycle: every seat is a politician, selectable. mode: party | vote | trust
function hemi(ch,o={}){
 const M=members(ch).slice().sort((a,b)=>a.ideo-b.ideo||a.id-b.id),N=M.length;if(!N)return "";
 const R=cl(Math.round(Math.sqrt(N/2.3)),2,9),W=720,H=392,cx=360,cy=366,RO=292,radii=Array.from({length:R},(_,i)=>RO*(.42+.58*i/(R-1))),total=radii.reduce((a,b)=>a+b,0);
 let remaining=N;const seats=[],arcs=[];
 radii.forEach((r,i)=>{const k=i===R-1?remaining:Math.max(0,Math.min(remaining,Math.round(N*r/total)));remaining-=k;arcs.push('<path class="chamber-aisle" d="M'+(cx-r)+' '+cy+' A'+r+' '+r+' 0 0 1 '+(cx+r)+' '+cy+'"/>');for(let j=0;j<k;j++){const a=Math.PI*(1-(k===1?.5:j/(k-1)));seats.push({a,x:cx+r*Math.cos(a),y:cy-r*Math.sin(a)})}});
 seats.sort((a,b)=>b.a-a.a||a.y-b.y);
 // The same bill version is projected for every seat in this synchronous draw.
 // Build it once; a new draw always recomputes it from the current state.
 const gap=RO*.58/(R-1),sz=cl(Math.min(gap*.46,Math.PI*RO/N*1.18),2.4,13),projected=o.bill?bv(o.bill,o.bill.ver[ch]||o.bill.p):null,vf=projected?(m=>V(m,projected)):null;
 const state=m=>{if(vf){const v=vf(m);return v>.12?["#8fd6ae","Likely yea"]:v<-.12?["#cf5a4b","Likely nay"]:["#26323e","Undecided"]}if(o.mode==="trust"){const r=m.rel||0;return r>=15?["#8fd6ae","Trusts you"]:r<=-15?["#cf5a4b","Distrusts you"]:["#26323e","Neutral"]}const l=cl(Math.abs(m.ideo),0,1);return [m.p==="D"?'hsl(210 38% '+(68-l*23)+'%)':'hsl(9 42% '+(68-l*23)+'%)',m.p==="D"?"Democrat":"Republican"]};
 const marks=M.map((m,i)=>{const s=seats[i],sel=PRO===m.id,[color,meaning]=state(m),label=esc(m.nm+" · "+meaning+" · "+FNAME(m.fac)+(m.st?" · "+m.st:"")),a=90-s.a*180/Math.PI;
 return '<g class="seat'+(sel?" sel":"")+(m.P?" me":"")+'" role="button" aria-label="'+label+'" aria-pressed="'+sel+'" onclick="openPro('+m.id+')" tabindex="0" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();openPro('+m.id+')}" transform="translate('+s.x.toFixed(2)+' '+s.y.toFixed(2)+') rotate('+a.toFixed(2)+')"><title>'+label+'</title><rect class="seat-hit" x="'+(-sz*1.05)+'" y="'+(-sz*1.05)+'" width="'+(sz*2.1)+'" height="'+(sz*2.1)+'" fill="transparent"/><rect class="seat-tile" x="'+(-sz*.84)+'" y="'+(-sz*.66)+'" width="'+(sz*1.68)+'" height="'+(sz*1.32)+'" rx="'+(sz*.25)+'" fill="'+color+'"'+(color==="#26323e"?' stroke="#c3ced8" stroke-width="'+(sz*.16).toFixed(2)+'"':"")+'/><path class="seat-edge" d="M'+(-sz*.57)+' '+(sz*.37)+' H'+(sz*.57)+'"/>'+(sel||m.P?'<rect class="seat-ring" x="'+(-sz-1)+'" y="'+(-sz*.85-1)+'" width="'+(2*sz+2)+'" height="'+(1.7*sz+2)+'" rx="3"/>':"")+(m.P?'<path class="seat-player" d="M0 -3 L3 0 L0 3 L-3 0 Z"/>':"")+'</g>'}).join("");
 return '<div class="chamber-plan"><div class="chamber-plan-title"><span>Assembly floor</span><small>'+(vf?"Projected vote":o.mode==="trust"?"Relationship view":"Party alignment")+' · '+N+' seats</small></div><svg class="hemi" viewBox="0 0 '+W+' '+H+'" width="100%" role="group" aria-label="'+esc(CHN[ch])+' seating">'+hemiDeco(cx,cy,RO,radii,gap,W,H)+'<g aria-hidden="true" pointer-events="none">'+arcs.join("")+'<path class="chamber-floor" d="M'+(cx-70)+' '+(cy-6)+' A70 70 0 0 1 '+(cx+70)+' '+(cy-6)+'Z"/><rect class="chamber-rostrum" x="'+(cx-45)+'" y="'+(cy-17)+'" width="90" height="19" rx="3" fill="url(#hmGild)"/></g>'+marks+'<g pointer-events="none" aria-hidden="true"><text x="'+cx+'" y="'+(cy-44)+'" text-anchor="middle" class="hc">'+(vf?M.filter(m=>vf(m)>.12).length:N)+'</text><text x="'+cx+'" y="'+(cy-27)+'" text-anchor="middle" class="hs">'+esc(vf?"likely Yea":CHN[ch])+'</text></g></svg></div>'
}

// ---- Map label ink: the fill painted under a state's abbreviation decides white or near-black ink, so a pale state is never
// lettered white-on-cream. Halo stroke stays in both cases (paint-order:stroke), so the glyph is separated from a busy edge.
const MAPVAR={"--un":[108,122,142],"--br":[201,162,78],"--br2":[230,200,120],"--D":[93,143,212],"--R":[208,96,90]};
function cssRgb(s){
 s=String(s||"").trim(); const v=/^var\((--[\w-]+)\)$/.exec(s); if(v&&MAPVAR[v[1]])return MAPVAR[v[1]];
 const h=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s); if(h){const x=h[1].length===3?h[1].split("").map(c=>c+c).join(""):h[1];return [0,2,4].map(i=>parseInt(x.slice(i,i+2),16))}
 const r=/^rgba?\(([^)]+)\)$/i.exec(s); if(r){const a=r[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return a.slice(0,3)}
 const m=/^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%/i.exec(s);
 if(m){const H=+m[1],S=+m[2]/100,L=+m[3]/100,k=n=>(n+H/30)%12,a=S*Math.min(L,1-L),f=n=>L-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return [f(0),f(8),f(4)].map(x=>x*255)}
 return null}
const relLum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:rPower((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
function mapInk(fill){const c=cssRgb(fill);if(!c)return "";const L=relLum(c),dark=relLum([0,0,0]),light=relLum([241,238,229]);
 return (light+.05)/(L+.05)>=(L+.05)/(dark+.05)?"":" dk"}

// ---- US map (US Census cartographic boundaries via us-atlas; see src/mapdata.js)
function usMap(o={}){
 const ids=Object.keys(MAPD),tip=id=>esc(o.tip?o.tip(id):id),paths=ids.map(id=>{const s=MAPD[id],f=o.fill?o.fill(id):"var(--un)",on=o.sel===id,home=o.home===id,click=o.click?('role="button" tabindex="0" aria-label="'+tip(id)+'" aria-pressed="'+on+'" onclick="'+o.click+'(\''+id+'\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();'+o.click+'(\''+id+'\')}"'):'role="img" aria-label="'+tip(id)+'"';return '<path data-id="'+id+'" d="'+s.d+'" fill="'+esc(f)+'" class="st'+(on?" on":"")+(home?" home":"")+'" '+click+'><title>'+tip(id)+'</title></path>'}).join("");
 const outlines=ids.filter(id=>id===o.sel||id===o.home).map(id=>'<path class="atlas-outline '+(id===o.sel?"selected":"home-state")+'" d="'+MAPD[id].d+'" fill="none" pointer-events="none"/>').join("");
 const labels=o.labels===false?"":ids.filter(id=>!["DC","RI","DE","CT","NJ","MA","MD","NH","VT"].includes(id)).map(id=>'<text x="'+MAPD[id].c[0]+'" y="'+(MAPD[id].c[1]+4)+'" text-anchor="middle" class="sl'+mapInk(o.fill?o.fill(id):"var(--un)")+'">'+id+'</text>').join("");
 return '<svg class="usmap atlas-map'+(o.small?" sm-map":"")+'" viewBox="0 0 975 610" width="100%" role="group" aria-label="Map of the United States"><defs><radialGradient id="mpSea" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#1d3a4b"/><stop offset=".7" stop-color="#12242f"/><stop offset="1" stop-color="#0a141b"/></radialGradient><linearGradient id="mpShine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient><filter id="mpRelief" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="b"/><feConvolveMatrix in="b" order="3" kernelMatrix="-2 -1 0 -1 1 1 0 1 2" divisor="1" bias=".5" preserveAlpha="false" result="e"/><feColorMatrix in="e" type="matrix" values="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 0 0 1" result="g"/><feBlend in="g" in2="SourceGraphic" mode="overlay" result="m"/><feComposite in="m" in2="SourceGraphic" operator="in" result="c"/><feDropShadow in="c" dx="0" dy="3" stdDeviation="3" flood-color="#02060a" flood-opacity=".6"/></filter><pattern id="mpGrid" width="48.75" height="38" patternUnits="userSpaceOnUse"><rect width="48.75" height=".7" fill="#7fa6bd" fill-opacity=".08"/><rect width=".7" height="38" fill="#7fa6bd" fill-opacity=".08"/></pattern></defs><rect class="atlas-water" x="0" y="0" width="975" height="610" rx="8" fill="url(#mpSea)"/><rect class="atlas-grid" x="0" y="0" width="975" height="610" rx="8" fill="url(#mpGrid)" pointer-events="none"/><g class="atlas-states" filter="url(#mpRelief)">'+paths+'</g><g aria-hidden="true" pointer-events="none">'+outlines+labels+'</g></svg>'
}
