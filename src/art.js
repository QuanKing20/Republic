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
 gavel:'<path d="M14 5l5 5M11.500 7.500l5 5M5 19l7-7M3.500 20.500h8M10 4l5 5-3 3-5-5z"/>',
 save:'<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/>',
 chart:'<path d="M4 4v16h16M8 15l3.500-4 3 2.500L20 7"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M9 21h6"/>',
 fire:'<path d="M12 3c1 4 5 5.500 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .2 1.500 1 2 2 2 0-3-.500-5 1-8z"/>'
};
const ic=(n,s=18,c="")=>`<svg class="ic ${c}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]||""}</svg>`;

// ---- Generated portraits (deterministic from the politician's id; flat illustrated style)
const SKIN=["#f1cfb1","#e6b98f","#cf9568","#ab724b","#7f5033","#5b3822"],HAIRC=["#17120f","#2f2018","#5a3a20","#8a6130","#b79862","#8c8c8c","#cfcfcf"],SUITC=["#26314a","#34343c","#213a35","#4a2f37","#2b2f3a","#3d392f","#1d2a3d"],BGC=[["#3a4766","#232c44"],["#4a3d2c","#2d241a"],["#2f4c45","#1b2e29"],["#4b3946","#2d2029"],["#3a4558","#222936"],["#4f4636","#2f2a20"]];
const FEMN=new Set("Dana Robin Elena Priya Grace Hannah Nora Carmen Ingrid Maya Rosa Tamika Leah Imani Celeste Ada Noor Wendy Lila Joan Beth Yasmin Opal Thea Marisol Frances".split(" ")),MALN=new Set("Marcus Tomas Omar Luis Jerome Walter Felix Dwight Harold Gus Victor Ray Boris Calvin Silas Andre Mateo Kofi Raul Cliff Hugo Stan Dev".split(" "));
const hs=(id,k)=>{const x=Math.sin((id+1)*12.9898+k*78.233)*43758.5453;return x-Math.floor(x)};
const isF=m=>{const f=(m.nm||"").split(" ")[0];return FEMN.has(f)?1:MALN.has(f)?0:hs(m.id||0,99)<.5};
const ageOf=m=>Math.round(34+(m.yrs||0)*1.6+hs(m.id||0,5)*16);
function portrait(m,sz=64,cls=""){if(!m)return"";const id=m.id||0,r=k=>hs(id,k),pk=(a,k)=>a[Math.floor(r(k)*a.length)],f=isF(m),age=ageOf(m),sk=pk(SKIN,1),bg=pk(BGC,2),su=pk(SUITC,3),grey=age>58||(age>50&&r(8)<.4),hc=grey?pk(HAIRC.slice(5),9):pk(HAIRC.slice(0,5),4),dk="rgba(0,0,0,.28)",D=m.p=="D";
 const tie=D?"#2f5d9e":m.p=="R"?"#a8392f":"#8a7a4a",style=Math.floor(r(6)*4),fh=f?`<path d="M30 52c-2-22 8-34 20-34s22 12 20 34c0 12 2 20-4 30h-32c-6-10-4-18-4-30z" fill="${hc}"/>`:"";
 let hair="";
 if(f)hair=[`<path d="M30 54c-3-24 8-35 20-35s23 11 20 35c-4-12-8-18-20-18s-16 6-20 18z" fill="${hc}"/><path d="M31 54c0 10-2 18-6 24l8 2c2-8 2-16-2-26z M69 54c0 10 2 18 6 24l-8 2c-2-8-2-16 2-26z" fill="${hc}"/>`,`<path d="M30 52c-3-23 9-34 20-34s23 11 20 34c-3-9-8-14-20-14s-17 5-20 14z" fill="${hc}"/><circle cx="50" cy="15" r="7" fill="${hc}"/>`,`<path d="M30 54c-4-24 8-36 20-36s24 12 20 36c-2-10-6-17-14-19-6 5-18 6-26 2-1 5-1 12 0 17z" fill="${hc}"/>`,`<g fill="${hc}"><circle cx="34" cy="38" r="9"/><circle cx="44" cy="30" r="10"/><circle cx="56" cy="30" r="10"/><circle cx="66" cy="38" r="9"/><circle cx="31" cy="50" r="7"/><circle cx="69" cy="50" r="7"/></g>`][style];
 else hair=[`<path d="M31 50c-3-20 7-31 19-31s22 11 19 31c-2-8-6-12-8-13-8 3-22 3-30-1-1 3-1 8 0 14z" fill="${hc}"/>`,`<path d="M31 51c-4-22 6-33 19-33s23 11 19 33c-1-9-3-14-8-17-10 5-19 3-28 0-1 4-2 10-2 17z" fill="${hc}"/>`,`<path d="M31 46c0-12 7-18 19-18s19 6 19 18c-2-5-5-8-8-9-8 4-22 3-30 0-1 2-1 6 0 9z" fill="${hc}" opacity=".9"/>`,`<path d="M32 44c0-14 7-22 18-22s18 8 18 22c-2-4-5-6-8-6-6 3-20 3-28 0-2 1-1 4 0 6z" fill="${hc}"/>`][style];
 const brow=`<path d="M36 45q5-3 10 0M54 45q5-3 10 0" stroke="${hc}" stroke-width="2.200" fill="none" stroke-linecap="round"/>`,eyes=`<circle cx="41.500" cy="51" r="1.900" fill="#1a1411"/><circle cx="58.500" cy="51" r="1.900" fill="#1a1411"/>`,nose=`<path d="M50 52c-2.500 6-3.500 8 0 9.500" stroke="${dk}" stroke-width="1.600" fill="none" stroke-linecap="round"/>`,sm=r(11),mouth=`<path d="M43.500 67q6.500 ${sm<.35?2:sm<.75?4.500:6.500} 13 0" stroke="#7b3a3a" stroke-width="2" fill="none" stroke-linecap="round"/>`;
 const glass=r(12)<.28?`<g stroke="#222" stroke-width="1.400" fill="rgba(255,255,255,.12)"><circle cx="41.500" cy="51" r="6.500"/><circle cx="58.500" cy="51" r="6.500"/><path d="M48 51h4M35 50l-4-1.500M65 50l4-1.500" fill="none"/></g>`:"";
 const beard=!f&&r(13)<.24?(r(14)<.5?`<path d="M32 58c0 16 8 22 18 22s18-6 18-22c-3 8-8 11-18 11s-15-3-18-11z" fill="${hc}"/>`:`<path d="M42 64q8-4 16 0q-8 3-16 0z" fill="${hc}"/>`):"";
 const body=`<path d="M6 120c0-24 20-32 44-32s44 8 44 32z" fill="${su}"/><path d="M38 90l12 20 12-20z" fill="#eef0f3"/>${f?`<path d="M38 90l12 12 12-12" fill="none" stroke="${tie}" stroke-width="3"/>`:`<path d="M47.500 96l2.500 3 2.500-3-1-6h-3z M49 99l-3 17 4 4 4-4-3-17z" fill="${tie}"/>`}<path d="M38 90L26 120M62 90L74 120" stroke="rgba(255,255,255,.12)" stroke-width="2"/>`;
 return`<svg class="pt ${cls}" width="${sz}" height="${Math.round(sz*1.2)}" viewBox="0 0 100 120" role="img" aria-label="Portrait of ${esc(m.nm||"")}"><rect width="100" height="120" fill="${bg[1]}"/><circle cx="50" cy="48" r="46" fill="${bg[0]}"/>${fh}${body}<rect x="42" y="68" width="16" height="22" fill="${sk}"/><rect x="42" y="68" width="16" height="22" fill="${dk}" opacity=".5"/><ellipse cx="31" cy="54" rx="3.600" ry="5.500" fill="${sk}"/><ellipse cx="69" cy="54" rx="3.600" ry="5.500" fill="${sk}"/><ellipse cx="50" cy="52" rx="19" ry="23" fill="${sk}"/>${hair}${brow}${eyes}${glass}${nose}${beard}${mouth}</svg>`}

// ---- Charts
function lineChart(ser,o={}){const w=o.w||560,h=o.h||170,L=36,B=22,T=10,R=10,all=ser.flatMap(s=>s.d).filter(v=>v!=null&&isFinite(v));if(!all.length)return`<p class="m">The chart fills in as quarters pass.</p>`;
 let mn=o.min!=null?o.min:Math.min(...all),mx=o.max!=null?o.max:Math.max(...all);if(mx-mn<1e-6){mx+=1;mn-=1}const pad=(mx-mn)*.08;if(o.min==null)mn-=pad;if(o.max==null)mx+=pad;const n=Math.max(...ser.map(s=>s.d.length)),X=i=>L+(n<2?0:i/(n-1))*(w-L-R),Y=v=>T+(1-(v-mn)/(mx-mn))*(h-T-B),fm=o.fmt||(v=>Math.round(v*10)/10);
 const gl=[0,.5,1].map(t=>{const v=mn+(mx-mn)*t,y=Y(v);return`<line x1="${L}" x2="${w-R}" y1="${y}" y2="${y}" class="gl"/><text x="${L-5}" y="${y+3}" text-anchor="end" class="ax">${fm(v)}</text>`}).join(""),
 xl=(o.labels||[]).map((t,i,a)=>{const k=Math.max(1,Math.ceil(a.length/6));return i%k==0||i==a.length-1?`<text x="${X(i)}" y="${h-6}" text-anchor="${i==0?"start":i==a.length-1?"end":"middle"}" class="ax">${esc(t)}</text>`:""}).join("");
 const lines=ser.map(s=>{const pts=s.d.map((v,i)=>v==null?null:[X(i),Y(v)]).filter(Boolean);if(!pts.length)return"";const last=pts[pts.length-1];return`${o.area&&ser.length==1?`<path d="M${pts[0][0]},${h-B} L${pts.map(p=>p.join(",")).join(" L")} L${last[0]},${h-B}Z" fill="${s.c}" opacity=".13"/>`:""}<polyline fill="none" stroke="${s.c}" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round" points="${pts.map(p=>p.join(",")).join(" ")}"><title>${esc(s.n)}</title></polyline><circle cx="${last[0]}" cy="${last[1]}" r="3.200" fill="${s.c}"/>`}).join("");
 return`<svg class="chart" viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(o.title||"Chart")}">${gl}${xl}${lines}</svg>${ser.length>1?`<div class="lg">${ser.map(s=>`<span><i style="background:${s.c}"></i>${esc(s.n)}</span>`).join("")}</div>`:""}`}
function gauge(v,max,label,c){const p=cl(v/max,0,1),a=Math.PI*(1-p),x=50+38*Math.cos(a),y=52-38*Math.sin(a);return`<svg class="gg" viewBox="0 0 100 62" width="96" aria-label="${esc(label)}"><path d="M12 52A38 38 0 0 1 88 52" class="gt"/><path d="M12 52A38 38 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="${c||"var(--br)"}" stroke-width="7" stroke-linecap="round"/><text x="50" y="50" text-anchor="middle" class="gv">${Math.round(v)}</text></svg>`}
const hbar=(v,mx,c)=>`<span class="hb"><i style="width:${cl(v/mx,0,1)*100}%;background:${c||"var(--br)"}"></i></span>`;

// ---- Chamber hemicycle: every seat is a politician, selectable. mode: party | vote | trust
function hemi(ch,o={}){const M=members(ch).slice().sort((a,b)=>a.ideo-b.ideo||a.id-b.id),N=M.length;if(!N)return"";const R=cl(Math.round(Math.sqrt(N/2.3)),2,9),rad=[],tot=[];for(let i=0;i<R;i++)rad.push(.42+.58*(i/(R-1||1)));const sr=rad.reduce((a,b)=>a+b,0);let left=N;const per=rad.map((r,i)=>{const k=i==R-1?left:Math.round(N*r/sr);left-=k;return k});
 const W=640,H=350,cx=W/2,cy=H-26,RO=W/2-24,seats=[];per.forEach((k,i)=>{const r=rad[i]*RO;for(let j=0;j<k;j++){const a=Math.PI*(1-(k==1?.5:j/(k-1)));seats.push({a,x:cx+r*Math.cos(a),y:cy-r*Math.sin(a)})}});seats.sort((p,q)=>q.a-p.a||p.y-q.y);
 const gap=RO*(1-.42)/(R-1||1),sz=cl(Math.min(gap*.46,Math.PI*RO/N*1.05),2.4,12),vf=o.bill?(m=>V(m,bv(o.bill,o.bill.ver[ch]||o.bill.p))):null;
 const col=m=>{if(vf){const v=vf(m);return v>.12?"var(--ok)":v<-.12?"var(--no)":"var(--un)"}if(o.mode=="trust"){const r=m.rel||0;return r>=15?"var(--ok)":r<=-15?"var(--no)":"var(--un)"}const l=Math.abs(m.ideo);return m.p=="D"?`hsl(213 ${42+l*30}% ${58-l*18}%)`:`hsl(5 ${48+l*28}% ${56-l*16}%)`};
 return`<svg class="hemi" viewBox="0 0 ${W} ${H}" width="100%" role="group" aria-label="${esc(CHN[ch])} seating">${M.map((m,i)=>{const s=seats[i],sel=PRO==m.id;return`<g class="seat${sel?" sel":""}${m.P?" me":""}" onclick="openPro(${m.id})" tabindex="0" onkeydown="if(event.key=='Enter')openPro(${m.id})"><circle cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="${(m.P?sz*1.25:sz).toFixed(1)}" fill="${col(m)}"><title>${esc(m.nm)} (${m.p}) · ${esc(FNAME(m.fac))}${m.st?" · "+m.st:""}</title></circle>${m.P?`<text x="${s.x.toFixed(1)}" y="${(s.y+sz*.5).toFixed(1)}" text-anchor="middle" class="sm" style="font-size:${(sz*1.4).toFixed(1)}px">★</text>`:""}${sel?`<circle cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="${(sz+3).toFixed(1)}" class="ring"/>`:""}</g>`}).join("")}<text x="${cx}" y="${cy-10}" text-anchor="middle" class="hc">${N}</text><text x="${cx}" y="${cy+8}" text-anchor="middle" class="hs">${esc(CHN[ch])}</text></svg>`}

// ---- US map (US Census cartographic boundaries via us-atlas; see src/mapdata.js)
function usMap(o={}){const ids=Object.keys(MAPD);return`<svg class="usmap" viewBox="0 0 975 610" width="100%" role="group" aria-label="Map of the United States">${ids.map(id=>{const s=MAPD[id],f=o.fill?o.fill(id):"var(--un)",on=o.sel==id,home=o.home==id;return`<path data-id="${id}" d="${s.d}" fill="${f}" class="st${on?" on":""}${home?" home":""}" ${o.click?`onclick="${o.click}('${id}')" tabindex="0" onkeydown="if(event.key=='Enter')${o.click}('${id}')"`:""}><title>${esc(o.tip?o.tip(id):id)}</title></path>`}).join("")}${o.labels===false?"":ids.filter(id=>!["DC","RI","DE","CT","NJ","MA","MD","NH","VT"].includes(id)).map(id=>`<text x="${MAPD[id].c[0]}" y="${MAPD[id].c[1]+4}" text-anchor="middle" class="sl">${id}</text>`).join("")}</svg>`}
