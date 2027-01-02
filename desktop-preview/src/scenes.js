"use strict";
// Milestone 12: procedurally drawn illustrated scenes (no external assets). Each returns an SVG string used as an atmospheric banner or backdrop.
const SC={
 flag:(x,y,w,h,wave)=>{const cw=w*.4,ch=h*7/13,R=ch*.0308/.5385*1.0,st=(cx,cy)=>{let d="";for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=k%2?R*.382:R;d+=(k?"L":"M")+(cx+r*Math.cos(a)).toFixed(2)+" "+(cy+r*Math.sin(a)).toFixed(2)}return d+"Z"};let stars="";for(let r=0;r<9;r++){const n=r%2?5:6;for(let c=0;c<n;c++){const fx=(r%2?.126:.063)+c*.126;stars+=st(cw*fx/.76,ch*.054*(r+1)/.5385)}}return `<g class="${wave?"flagw":""}" transform="translate(${x} ${y})"><rect width="${w}" height="${h}" fill="#e9e4d6"/>${Array.from({length:7},(_,i)=>`<rect y="${i*2*h/13}" width="${w}" height="${h/13}" fill="#a8392f"/>`).join("")}<rect width="${cw}" height="${ch}" fill="#27365a"/><path d="${stars}" fill="#e9e4d6"/></g><rect x="${x-3}" y="${y-4}" width="3" height="${h*3}" fill="#c9a24e"/>`},
 stars:(n,seed,w,h)=>Array.from({length:n},(_,i)=>`<circle class="star" cx="${hs(seed,i)*w}" cy="${hs(seed,i+99)*h}" r="${.5+hs(seed,i+7)*1.3}" fill="#f4efe0" style="animation-delay:${(hs(seed,i+3)*4).toFixed(1)}s"/>`).join(""),
 dome:(cx,base,s,c1,c2)=>`<g fill="${c1}"><rect x="${cx-90*s}" y="${base-34*s}" width="${180*s}" height="${34*s}"/><rect x="${cx-62*s}" y="${base-64*s}" width="${124*s}" height="${30*s}"/>${Array.from({length:9},(_,i)=>`<rect x="${cx-58*s+i*14.5*s}" y="${base-62*s}" width="${5*s}" height="${26*s}" fill="${c2}"/>`).join("")}<path d="M${cx-46*s} ${base-64*s}A${46*s} ${46*s} 0 0 1 ${cx+46*s} ${base-64*s}Z"/><rect x="${cx-9*s}" y="${base-122*s}" width="${18*s}" height="${14*s}"/><path d="M${cx-9*s} ${base-122*s}L${cx} ${base-140*s}L${cx+9*s} ${base-122*s}Z"/></g><rect x="${cx-130*s}" y="${base-22*s}" width="${260*s}" height="${22*s}" fill="${c1}"/>`,
 col:(x,y,h,w,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/><rect x="${x-w*.25}" y="${y}" width="${w*1.5}" height="${w*.4}" fill="${c}"/><rect x="${x-w*.25}" y="${y+h-w*.4}" width="${w*1.5}" height="${w*.4}" fill="${c}"/>`,
 books:(x,y,w,h,seed)=>{let o="",cx=x;for(let i=0;cx<x+w-6;i++){const bw=5+hs(seed,i)*7,bh=h*(.62+hs(seed,i+40)*.34),col=["#5a2a30","#2b4a7a","#3a5a3a","#7a6a2b","#4a3a5a","#6a3a2a"][Math.floor(hs(seed,i+80)*6)];o+=`<rect x="${cx}" y="${y+h-bh}" width="${bw}" height="${bh}" fill="${col}" opacity=".85"/>`;cx+=bw+1}return o+`<rect x="${x}" y="${y+h}" width="${w}" height="4" fill="#2a1d12"/>`},
 lamp:(x,y,c)=>`<ellipse cx="${x}" cy="${y+40}" rx="46" ry="30" fill="${c}" opacity=".14"/><path d="M${x-14} ${y}L${x+14} ${y}L${x+20} ${y+16}L${x-20} ${y+16}Z" fill="#c9a24e"/><rect x="${x-2}" y="${y+16}" width="4" height="26" fill="#6b5116"/><rect x="${x-12}" y="${y+42}" width="24" height="4" fill="#6b5116"/>`
};
const SCN=(body,id,defs="")=>`<svg class="bgs" viewBox="0 0 1200 240" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;
// the night sky behind the main menu and character creation
function skySvg(seed=3){const W=1600,H=900,cx=800,gy=700,L=(a,b)=>a+(b-a)*0.5;
 // the Capitol building (drawn once, used again upside down as its reflection)
 const lit=(x,y,w,h,n,s)=>Array.from({length:n},(_,i)=>`<rect x="${x+i*(w+9)}" y="${y}" width="${w}" height="${h}" fill="${hs(seed,s+i)<.42?"#e6b35a":"#0e1624"}" opacity="${hs(seed,s+i)<.42?".78":".9"}"/>`).join("");
 const cols=(x0,x1,n,y,h,w)=>Array.from({length:n},(_,i)=>{const x=x0+i*(x1-x0)/(n-1);return`<rect x="${x-w/2}" y="${y}" width="${w}" height="${h}" fill="#26324a"/><rect x="${x-w/2}" y="${y}" width="${w*.28}" height="${h}" fill="#3a4866" opacity=".7"/>`}).join("");
 const ribs=Array.from({length:9},(_,i)=>{const x=708+i*23;return`<path d="M${x} 440Q${L(x,cx)} 350 ${cx} 306" fill="none" stroke="#3a4866" stroke-width="1.4" opacity=".6"/>`}).join("");
 const cap=`<g>
  <rect x="360" y="${gy-14}" width="880" height="14" fill="#1a2336"/><rect x="380" y="${gy-26}" width="840" height="12" fill="#222d45"/>
  <rect x="396" y="590" width="250" height="${gy-26-590}" fill="#18213a"/><rect x="954" y="590" width="250" height="${gy-26-590}" fill="#18213a"/>
  <rect x="390" y="582" width="262" height="10" fill="#26324a"/><rect x="948" y="582" width="262" height="10" fill="#26324a"/>
  ${lit(412,606,10,16,10,11)}${lit(412,640,10,16,10,41)}${lit(970,606,10,16,10,71)}${lit(970,640,10,16,10,101)}
  <rect x="640" y="552" width="320" height="${gy-26-552}" fill="#1c2640"/>
  ${cols(664,936,11,566,gy-26-566,9)}
  <path d="M628 552L972 552L800 504Z" fill="#26324a"/><path d="M652 548L948 548L800 512Z" fill="#1c2640"/><rect x="628" y="550" width="344" height="8" fill="#2f3c58"/>
  <rect x="690" y="470" width="220" height="36" fill="#1c2640"/><rect x="682" y="${504-12}" width="236" height="10" fill="#26324a"/>
  <rect x="706" y="432" width="188" height="42" fill="#1a2338"/>${cols(716,884,17,438,32,4)}<rect x="698" y="426" width="204" height="8" fill="#2f3c58"/>
  <path d="M704 428C704 352 748 312 ${cx} 304C852 312 896 352 896 428Z" fill="url(#dm)"/>${ribs}
  <rect x="${cx-13}" y="276" width="26" height="30" fill="#26324a"/><rect x="${cx-9}" y="284" width="4" height="14" fill="#e6b35a" opacity=".7"/><rect x="${cx+5}" y="284" width="4" height="14" fill="#e6b35a" opacity=".7"/>
  <path d="M${cx-15} 276Q${cx} 252 ${cx+15} 276Z" fill="#3a4866"/><rect x="${cx-1.5}" y="236" width="3" height="20" fill="#3a4866"/><circle cx="${cx}" cy="234" r="3" fill="#e6b35a"/>
  <rect x="650" y="${gy-26}" width="300" height="3" fill="#e6b35a" opacity=".45"/>
 </g>`;
 // a ridge of trees: an irregular crown line, not a row of circles
 const ridge=(y,amp,col,off)=>{let d=`M-20 ${gy+4}`;for(let x=-20;x<=W+40;x+=10){const a=Math.sin(x/(61+off*3)+off)*.5+Math.sin(x/23+off*2)*.28+Math.sin(x/9.5+off)*.12+(hs(seed+off,x/10)-.5)*.12;d+=`L${x} ${(y-amp*(.62+a)).toFixed(1)}`}return`<path d="${d}L${W+40} ${gy+4}Z" fill="${col}"/>`};
 const lamps=[-1,1].flatMap(sd=>[0,1,2,3,4].map(i=>{const t=(i+1)/5,y=gy+36+t*t*150,x=cx+sd*(330+t*t*280),s=.5+t*1.1;return`<g transform="translate(${x} ${y}) scale(${s.toFixed(2)})"><rect x="-1.5" y="-46" width="3" height="46" fill="#0c1220"/><circle cy="-48" r="9" fill="#e6b35a" opacity=".16"/><circle cy="-48" r="3.4" fill="#f3d58a"/></g>`})).join("");
 return`<svg class="sky" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
 <linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050912"/><stop offset=".5" stop-color="#101c34"/><stop offset=".8" stop-color="#32344f"/><stop offset="1" stop-color="#7a5240"/></linearGradient>
 <radialGradient id="gl" cx=".5" cy="1" r=".62"><stop offset="0" stop-color="#e6b35a" stop-opacity=".5"/><stop offset="1" stop-color="#e6b35a" stop-opacity="0"/></radialGradient>
 <linearGradient id="dm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#18213a"/><stop offset=".62" stop-color="#26324a"/><stop offset="1" stop-color="#4a4c64"/></linearGradient>
 <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1420"/><stop offset="1" stop-color="#05080d"/></linearGradient>
 <linearGradient id="pl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2840"/><stop offset="1" stop-color="#0a101c"/></linearGradient>
 <clipPath id="rf"><rect x="0" y="${gy+4}" width="${W}" height="${H-gy-4}"/></clipPath></defs>
 <rect width="${W}" height="${H}" fill="url(#sk)"/>${SC.stars(130,seed,W,H*.55)}
 <ellipse cx="${cx}" cy="${gy+10}" rx="${W*.55}" ry="${H*.42}" fill="url(#gl)"/>
 <g fill="#8a7a9a"><path class="cloud" opacity=".06" d="M120 470C320 440 520 452 700 470C560 486 300 490 120 470Z"/><path class="cloud" opacity=".05" d="M980 430C1180 404 1400 416 1540 440C1380 458 1120 462 980 430Z"/><path class="cloud" opacity=".04" d="M360 560C560 540 800 548 980 566C800 580 540 584 360 560Z"/></g>
 ${ridge(gy-6,34,"#0c1626",1)}${ridge(gy+2,22,"#0a111d",5)}
 <g transform="translate(60 0) translate(${cx} ${gy}) scale(.84) translate(${-cx} ${-gy})">${cap}</g>
 <rect y="${gy}" width="${W}" height="${H-gy}" fill="url(#gr)"/>
 <g clip-path="url(#rf)"><rect x="500" y="${gy+4}" width="600" height="120" fill="url(#pl)"/><g transform="translate(60 0) translate(${cx} ${gy+4}) scale(.84 -.84) translate(${-cx} ${-gy})" opacity=".16">${cap}</g>${Array.from({length:12},(_,i)=>`<rect x="${540+hs(seed,i+300)*460}" y="${gy+12+i*9}" width="${30+hs(seed,i+330)*80}" height="1.5" fill="#e6c878" opacity="${(.12+hs(seed,i+360)*.14).toFixed(2)}"/>`).join("")}</g>
 ${lamps}
 </svg>`}
// banner scenes by kind
function sceneArt(kind,seed=1){const W=1200,H=240,wall="#16202e";let b="",d="";
 if(kind=="office"){ // a legislator's office at dusk: window onto the Capitol, bookshelf, flag, desk lamp
  d=`<linearGradient id="of" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2a40"/><stop offset="1" stop-color="#0f1622"/></linearGradient><linearGradient id="ws" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22345a"/><stop offset="1" stop-color="#b97a45"/></linearGradient>`;
  b=`<rect width="${W}" height="${H}" fill="url(#of)"/><rect x="600" y="26" width="360" height="170" fill="url(#ws)" stroke="#6b5116" stroke-width="6"/><g clip-path="inset(26px 240px 44px 600px)">${SC.dome(780,196,.9,"#0e1420","#1a2332")}${SC.stars(18,seed,1200,120)}</g><path d="M780 26V196M600 110H960" stroke="#6b5116" stroke-width="4"/>${SC.books(60,40,300,150,seed)}${SC.books(60,100,300,90,seed+4)}${SC.flag(1010,40,106,56,true)}<rect y="200" width="${W}" height="40" fill="#2a1d12"/><rect x="520" y="186" width="460" height="14" fill="#4a3320"/>${SC.lamp(1100,150,"#ffd98a")}<g opacity=".9"><rect x="560" y="166" width="70" height="20" fill="#e9e4d6"/><rect x="580" y="160" width="60" height="6" fill="#b9ab88"/></g>`}
 else if(kind=="chamber"){ // legislative chamber: curved rows, rostrum, flags, dome light
  d=`<linearGradient id="ch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2740"/><stop offset="1" stop-color="#0c121c"/></linearGradient>`;
  b=`<rect width="${W}" height="${H}" fill="url(#ch)"/>${[0,1,2,3,4,5,6,7,8].map(i=>SC.col(70+i*128,10,170,16,"#222f47")).join("")}<ellipse cx="600" cy="30" rx="260" ry="14" fill="#e6c878" opacity=".12"/><rect x="520" y="86" width="160" height="70" fill="#4a3320" stroke="#c9a24e"/><rect x="550" y="56" width="100" height="30" fill="#2a1d12" stroke="#c9a24e"/>${SC.flag(430,50,72,38,true)}${SC.flag(710,50,72,38,true)}${[0,1,2,3].map(r=>`<path d="M${60-r*10} ${236-r*14}Q600 ${120-r*8} ${1140+r*10} ${236-r*14}" fill="none" stroke="${r%2?"#2a3a58":"#33496e"}" stroke-width="10" opacity=".8"/>`).join("")}${Array.from({length:60},(_,i)=>{const r=i%4,t=(i/60)*Math.PI*.96+.04;return`<circle cx="${600-Math.cos(t)*(540-r*40)}" cy="${232-Math.sin(t)*(100-r*14)-r*10}" r="6" fill="${hs(seed,i)<.5?"#3f6aa8":"#a8453d"}" opacity=".85"/>`}).join("")}`}
 else if(kind=="court"){ // courtroom: bench, columns, scales, seal
  d=`<linearGradient id="ct" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3a28"/><stop offset="1" stop-color="#1a130c"/></linearGradient><radialGradient id="ctl" cx=".5" cy=".3" r=".6"><stop offset="0" stop-color="#ffd98a" stop-opacity=".38"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>`
  const SK=["#e4bb9d","#c99677","#a76e48","#7a4a2c","#5a3a22"],HR=["#2a2018","#6b4428","#8f9195","#dfe0e2","#3a302a"];
  b=`<rect width="${W}" height="${H}" fill="url(#ct)"/>${[0,1,2,3,4,5,6].map(i=>SC.col(30+i*190,0,208,20,"#6a5434")).join("")}<rect x="0" y="120" width="${W}" height="90" fill="#2a1f14" opacity=".55"/><ellipse cx="600" cy="90" rx="420" ry="150" fill="url(#ctl)"/>${[0,1,2,3,4].map(i=>{const x=440+i*80,sk=SK[Math.floor(hs(seed,i)*5)],hr=HR[Math.floor(hs(seed,i+9)*5)];return`<rect x="${x-24}" y="58" width="48" height="52" rx="10" fill="#2a1d12" stroke="#8a6a1f"/><path d="M${x-21} 112q0-32 21-32t21 32z" fill="#0f0d0b"/><circle cx="${x}" cy="76" r="11" fill="${sk}"/><path d="M${x-11} 74q0-14 11-14t11 14q-11-6-22 0z" fill="${hr}"/>`}).join("")}<rect x="370" y="108" width="460" height="104" fill="#5a4026" stroke="#c9a24e" stroke-width="2"/><rect x="364" y="100" width="472" height="14" fill="#7a5a34"/><g transform="translate(600 160)" fill="#c9a24e" opacity=".9"><circle r="24" fill="none" stroke="#c9a24e" stroke-width="2"/><path d="M0 -14l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/></g><g transform="translate(600 22)" stroke="#e6c878" stroke-width="3" fill="none"><path d="M0 0V30M-34 6H34M-34 6l-14 22h28zM34 6l-14 22h28z"/></g><rect y="210" width="${W}" height="30" fill="#1c150d"/>`}
 else if(kind=="hq"){ // campaign headquarters: banner, bunting, phone bank, poster
  d=`<linearGradient id="hq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2a4a"/><stop offset="1" stop-color="#0d1524"/></linearGradient>`;
  b=`<rect width="${W}" height="${H}" fill="url(#hq)"/><path d="M0 30Q150 70 300 30T600 30T900 30T1200 30" fill="none" stroke="#a8392f" stroke-width="3"/>${Array.from({length:16},(_,i)=>`<path d="M${i*80+10} ${42+Math.sin(i*1.05)*10}l30 8l-10 28z" fill="${["#a8392f","#e9e4d6","#2f5d9e"][i%3]}" opacity=".85"/>`).join("")}<rect x="420" y="80" width="360" height="70" rx="6" fill="#e9e4d6"/><rect x="430" y="88" width="340" height="54" rx="3" fill="#27365a"/><g fill="#e9e4d6">${Array.from({length:7},(_,i)=>`<polygon points="${470+i*44},120 ${474+i*44},112 ${480+i*44},112 ${476+i*44},106 ${478+i*44},98 ${470+i*44},104 ${462+i*44},98 ${464+i*44},106 ${460+i*44},112 ${466+i*44},112"/>`).join("")}</g>${[0,1,2,3,4,5,6].map(i=>`<rect x="${80+i*150}" y="170" width="100" height="30" fill="#2a1d12"/><rect x="${96+i*150}" y="156" width="68" height="16" fill="#0b111a" stroke="#4a5a78"/>`).join("")}<rect y="204" width="${W}" height="36" fill="#0a0f17"/>`}
 else if(kind=="press"){ // newsroom / studio: monitors, ON AIR light, desk
  d=`<linearGradient id="pr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1a1230"/><stop offset="1" stop-color="#0a1020"/></linearGradient>`;
  b=`<rect width="${W}" height="${H}" fill="url(#pr)"/>${[0,1,2,3,4].map(i=>`<rect x="${70+i*220}" y="26" width="190" height="104" rx="4" fill="#0a1424" stroke="#3a4a78" stroke-width="3"/><rect x="${78+i*220}" y="34" width="174" height="88" fill="${["#27365a","#4a2330","#244a44","#3a2f5a","#4a3a22"][i]}" opacity=".7"/><path d="M${90+i*220} 100l30 -30l24 18l34 -40l30 24" stroke="#e9e4d6" stroke-width="2.500" fill="none" opacity=".7"/>`).join("")}<rect x="480" y="150" width="240" height="14" fill="#2a2a3a"/><rect x="520" y="164" width="160" height="40" fill="#14182a"/><g transform="translate(1060 14)"><rect width="110" height="34" rx="6" fill="#a8392f"/><text x="55" y="23" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="700" fill="#fff" letter-spacing="3">ON AIR</text></g><rect y="208" width="${W}" height="32" fill="#0a0d18"/>`}
 else if(kind=="ceremony"){ // bill signing: desk, flags, pens, gold light
  d=`<radialGradient id="cm" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#6b5116"/><stop offset="1" stop-color="#0d121a"/></radialGradient>`;
  b=`<rect width="${W}" height="${H}" fill="url(#cm)"/>${SC.flag(180,40,175,92,true)}${SC.flag(870,40,175,92,true)}<rect x="440" y="150" width="320" height="22" fill="#4a3320" stroke="#c9a24e"/><rect x="480" y="136" width="130" height="14" fill="#e9e4d6"/><path d="M640 140l50 -26" stroke="#c9a24e" stroke-width="4" stroke-linecap="round"/><circle cx="600" cy="80" r="46" fill="none" stroke="#e6c878" stroke-width="2" opacity=".5"/><path d="M600 40l8 24h26l-21 15 8 25-21 -15-21 15 8-25-21-15h26z" fill="#e6c878" opacity=".6"/>${SC.stars(24,seed,1200,200)}<rect y="204" width="${W}" height="36" fill="#0a0f17"/>`}
 else if(kind=="crisis"){ // breaking crisis: red alert wash
  d=`<linearGradient id="cr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a0f14"/><stop offset="1" stop-color="#0d121a"/></linearGradient>`;
  b=`<rect width="${W}" height="${H}" fill="url(#cr)"/>${Array.from({length:14},(_,i)=>`<path d="M${i*100-40} 240L${i*100+20} 0" stroke="#a8392f" stroke-width="22" opacity=".12"/>`).join("")}${SC.dome(900,236,1.3,"#10151e","#1a2332")}<path d="M120 190L180 70L240 190Z" fill="none" stroke="#e0584f" stroke-width="5"/><rect x="176" y="112" width="8" height="40" fill="#e0584f"/><rect x="176" y="162" width="8" height="8" fill="#e0584f"/>`}
 else if(kind=="people"){ // dossier wall: pinned portraits and string
  d=`<linearGradient id="pp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2418"/><stop offset="1" stop-color="#15110a"/></linearGradient>`;
  b=`<rect width="${W}" height="${H}" fill="url(#pp)"/>${Array.from({length:10},(_,i)=>`<g transform="translate(${70+i*112} ${40+(i%2)*30}) rotate(${(hs(seed,i)-.5)*10})"><rect width="72" height="92" fill="#e3d8bd" stroke="#8a6a1f"/><rect x="6" y="6" width="60" height="64" fill="${["#27365a","#3a4a2f","#4a2f37","#33343c"][i%4]}"/><circle cx="36" cy="30" r="14" fill="${["#e0b088","#a9754c","#cf9a6c","#7f5033"][i%4]}"/><path d="M12 70q24 -26 48 0z" fill="${["#1f2c4a","#2b2f38"][i%2]}"/><circle cx="36" cy="-2" r="4" fill="#a8392f"/></g>`).join("")}<path d="M106 40Q300 150 440 70T800 110T1100 60" fill="none" stroke="#a8392f" stroke-width="2" opacity=".7"/>`}
 return SCN(b,kind,d)}
// the banner with a caption; `who` is optional right-hand HTML (a portrait, a stat)
// The civic-screen stylesheet is attached here, last in <head>, so index.html (pinned by the V7/V8 integrity manifests) stays untouched.
if(typeof document!=="undefined"&&document.head&&typeof document.createElement==="function"&&typeof document.querySelector==="function"&&!document.querySelector('link[data-vw-civic]')){const l=document.createElement("link");l.rel="stylesheet";l.href="src/vw-civic.css";l.setAttribute("data-vw-civic","");document.head.appendChild(l)}
// Newsprint plate for the Press hero: three folded broadsheets with columns, a halftone plate and rules. Procedural, no binary asset;
// the news-room painting stays on election night, where a broadcast studio is the right setting.
function pressPlateH(){
 const page=(x,y,r,w,h,n)=>{let c="";for(let i=0;i<3;i++){const cx=x+14+i*((w-28)/3);for(let j=0;j<n;j++)c+=`<rect x="${cx.toFixed(1)}" y="${y+58+j*9}" width="${((w-28)/3-8-((j*7+i*5)%13)).toFixed(1)}" height="2.4" rx="1.2" fill="#6d6657"/>`}
  return `<g transform="rotate(${r} ${x+w/2} ${y+h/2})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e9e1cd" stroke="#9b845f" stroke-width="1.5"/><rect x="${x+14}" y="${y+12}" width="${w-28}" height="9" fill="#2a2a2a"/><rect x="${x+14}" y="${y+27}" width="${w-28}" height="1.5" fill="#6d6657"/><rect x="${x+14}" y="${y+34}" width="${(w-28)*.52}" height="14" fill="#8b8472"/><rect x="${x+14+(w-28)*.56}" y="${y+34}" width="${(w-28)*.44}" height="14" fill="#a79f8b"/>${c}</g>`};
 return `<svg class="press-plate" viewBox="0 0 640 220" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false"><defs><linearGradient id="ppg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16212e"/><stop offset="1" stop-color="#2b3947"/></linearGradient></defs><rect width="640" height="220" fill="url(#ppg)"/>${page(250,34,-7,170,186,12)}${page(350,18,3,180,196,13)}${page(462,40,9,160,180,11)}</svg>`}
function hqFactsH(){const v=(f,d)=>{try{return f()}catch(e){return d}};const fl=v(()=>filingOpen(),false),nid=v(()=>Math.round(pwNid())+"%","—");
 const cell=(a,b,c)=>`<div><small>${a}</small><strong>${b}</strong>${c?`<span>${c}</span>`:""}</div>`;
 return `<dl class="hq-facts" aria-label="Campaign at a glance">${cell("Election cycle",NEXTY(),fl?"Filing open":"Filing closed")}${cell("Name recognition",esc(nid),"Among likely voters")}</dl>`}
function sceneH(kind,kick,title,text,who,seed){
 const special=!!title&&(kind==="hq"||kind==="nation"||kind==="press");
 const folio=!special?"":kind==="hq"?hqFactsH():kind==="nation"?`<div class="hero-folio"><small>Union</small><strong>${Object.keys(G.S).length}</strong><span>${ch103On()&&tab==="State"&&!(+ST.nat)?esc(sn(SSEL&&G.S[SSEL]?SSEL:G.home))+" inspected":"States · "+esc(sn(G.home))+" selected at home"}</span></div>`:kind==="press"?`<div class="hero-folio"><small>Current edition</small><strong>${esc(dt())}</strong><span>Domestic affairs</span></div>`:"";
 const art=kind==="press"&&title?(scenePaintH("press-desk")||pressPlateH()):decorativeSceneH(kind);
 return `<header class="scene${special?" editorial-hero":""}" data-k="${kind}">${art}<div class="cap">${kind==="hq"&&who?`<div class="campaign-hero-portrait">${who}</div>`:""}<div class="scene-heading"><small>${kick}</small><h2>${title}</h2>${text?`<p>${text}</p>`:""}</div>${kind!=="hq"&&who?`<div class="who2">${who}</div>`:""}${folio}</div></header>`;
}
// UI completion pass: banners whose art says what the section is. Focal art lives on the right half (the left half carries the title on a calm panel).
function sceneArt2(kind,seed=1){const W=1200,H=240;let b="",d="";
 if(kind=="chamber"){ // a legislature: two parties facing each other across an aisle, rostrum at the center
  d=`<linearGradient id="chm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2640"/><stop offset="1" stop-color="#0b1019"/></linearGradient><radialGradient id="chl" cx=".75" cy=".95" r=".6"><stop offset="0" stop-color="#e6c878" stop-opacity=".25"/><stop offset="1" stop-color="#e6c878" stop-opacity="0"/></radialGradient>`;
  const cx=900,cy=215,rows=[[58,13],[84,19],[110,25],[136,31],[162,37]];let seats="";
  rows.forEach(([r,n],ri)=>{for(let k=0;k<n;k++){const a=Math.PI*(.05+.9*k/(n-1)),x=cx-Math.cos(a)*r*1.9,y=cy-Math.sin(a)*r*.95,left=k<(n-1)/2,c=left?(hs(seed,ri*40+k)<.1?"#d0605a":"#5d8fd4"):(hs(seed,ri*40+k+500)<.1?"#5d8fd4":"#d0605a");seats+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(3.6+ri*.4).toFixed(1)}" fill="${c}" opacity="${(.55+ri*.09).toFixed(2)}"/>`}});
  b=`<rect width="${W}" height="${H}" fill="url(#chm)"/><rect width="${W}" height="${H}" fill="url(#chl)"/>${[0,1,2,3,4,5].map(i=>SC.col(600+i*110,0,120,14,"#1f2c46")).join("")}${seats}<rect x="${cx-46}" y="${cy-42}" width="92" height="38" rx="3" fill="#4a3320" stroke="#c9a24e" stroke-width="1.5"/><rect x="${cx-26}" y="${cy-64}" width="52" height="24" rx="2" fill="#2a1d12" stroke="#c9a24e" stroke-width="1.5"/>${SC.flag(cx-205,cy-140,57,30,true)}${SC.flag(cx+159,cy-140,57,30,true)}`}
 else if(kind=="career"){ // the career ladder: steps from the state house to the White House
  d=`<linearGradient id="cr2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2640"/><stop offset="1" stop-color="#0d1420"/></linearGradient><linearGradient id="st2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b4a68"/><stop offset="1" stop-color="#1a2438"/></linearGradient>`;
  let st="";
  for(let i=0;i<5;i++){const x=630+i*112,y=200-i*26,gx=x+54,gy=y;st+=`<rect x="${x}" y="${y}" width="108" height="${H-y}" fill="url(#st2)" stroke="#c9a24e" stroke-width="1.5"/><rect x="${x}" y="${y}" width="108" height="5" fill="#c9a24e"/>`;
   st+=i==0?`<rect x="${gx-22}" y="${gy-24}" width="44" height="24" fill="#e9e4d6"/><path d="M${gx-27} ${gy-24}L${gx} ${gy-42}L${gx+27} ${gy-24}Z" fill="#d6cdb4"/>`:i==1?SC.dome(gx,gy,.28,"#e9e4d6","#8a8f9c"):i==2?SC.dome(gx,gy,.34,"#e9e4d6","#8a8f9c"):i==3?`<rect x="${gx-26}" y="${gy-26}" width="52" height="26" fill="#e9e4d6"/><rect x="${gx-30}" y="${gy-32}" width="60" height="6" fill="#c9a24e"/>`:`<rect x="${gx-40}" y="${gy-24}" width="80" height="24" fill="#f1ede1"/><rect x="${gx-14}" y="${gy-40}" width="28" height="16" fill="#f1ede1"/>${SC.flag(gx+30,gy-56,30,16,true)}`}
  b=`<rect width="${W}" height="${H}" fill="url(#cr2)"/>${SC.stars(36,seed,1200,150)}${st}<path d="M640 190L752 164L864 138L976 112L1088 86" fill="none" stroke="#e6c878" stroke-width="2.5" stroke-dasharray="3 8" opacity=".85"/><circle cx="640" cy="190" r="7" fill="#e6c878"/>`}
 else if(kind=="almanac"){ // the almanac: an open ledger above a timeline of years
  d=`<linearGradient id="alg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2418"/><stop offset="1" stop-color="#120f09"/></linearGradient>`;
  let ln="";for(let r=0;r<6;r++){const y=76+r*14;ln+=`<rect x="690" y="${y}" width="${190-hs(seed,r)*50}" height="3" rx="1.5" fill="#7a6e55"/><rect x="926" y="${y}" width="${190-hs(seed,r+9)*60}" height="3" rx="1.5" fill="#7a6e55"/>`}
  b=`<rect width="${W}" height="${H}" fill="url(#alg)"/><path d="M670 62Q790 48 910 62L910 172Q790 158 670 172Z" fill="#efe7d3" stroke="#8a6a1f" stroke-width="1.5"/><path d="M910 62Q1030 48 1150 62L1150 172Q1030 158 910 172Z" fill="#e6dcc2" stroke="#8a6a1f" stroke-width="1.5"/><path d="M910 62V172" stroke="#8a6a1f" stroke-width="2"/>${ln}<path d="M650 200H1170" stroke="#c9a24e" stroke-width="2"/>${[0,1,2,3,4,5,6,7,8].map(i=>`<circle cx="${670+i*60}" cy="200" r="${i%4==0?6:3.5}" fill="${i%4==0?"#e6c878":"#8a6a1f"}"/>`).join("")}`}
 else return null;
 return SCN(b,kind,d)}
const sceneArt1=sceneArt;sceneArt=function(kind,seed){return sceneArt2(kind,seed)||sceneArt1(kind,seed)};

// ---- more scene kinds: economy, grid, nation, justice, drafting, lawbook (procedural, no assets)
function sceneArt3(kind,seed=1){const W=1200,H=240;let b="",d="";
 const bg=(id,a,c)=>`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
 if(kind=="econ"){ // a skyline whose towers rise like a bar chart, with a trend line
  d=bg("ecg","#10243a","#0a121c");let t="",pts=[];
  for(let i=0;i<13;i++){const x=600+i*46,h=50+i*9+hs(seed,i)*34,y=H-h;pts.push([x+18,y-14]);t+=`<rect x="${x}" y="${y}" width="36" height="${h}" fill="#1c3350" stroke="#3f6a9a" stroke-width="1"/>`;for(let r=0;r<Math.floor(h/18);r++)for(let c=0;c<2;c++)if(hs(seed,i*30+r*3+c)>.35)t+=`<rect x="${x+7+c*14}" y="${y+7+r*17}" width="8" height="8" fill="#e6c878" opacity=".75"/>`}
  b=`<rect width="${W}" height="${H}" fill="url(#ecg)"/>${SC.stars(24,seed,1200,120)}${t}<path d="M${pts.map(p=>p.join(" ")).join("L")}" fill="none" stroke="#e6c878" stroke-width="2.5"/>${pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="#e6c878"/>`).join("")}`}
 else if(kind=="grid"){ // pylons carrying wires across a dusk sky, a cooling tower and a turbine
  d=bg("grg","#16233c","#3a2f3f")+`<radialGradient id="grs" cx=".8" cy="1" r=".7"><stop offset="0" stop-color="#e6b35a" stop-opacity=".45"/><stop offset="1" stop-color="#e6b35a" stop-opacity="0"/></radialGradient>`;let p="",w="";
  for(let i=0;i<5;i++){const x=640+i*130,y=70+i*6;p+=`<path d="M${x} ${H}L${x+10} ${y}L${x+20} ${H}M${x+4} ${y+40}H${x+16}M${x-18} ${y+8}H${x+38}M${x-12} ${y+22}H${x+32}" fill="none" stroke="#9fb0c6" stroke-width="2"/>`;if(i)w+=`<path d="M${x-120} ${y-4}Q${x-55} ${y+22} ${x+10} ${y+8}M${x-120} ${y+8}Q${x-55} ${y+34} ${x+10} ${y+22}" fill="none" stroke="#c9d4e4" stroke-width="1.2" opacity=".8"/>`}
  const fan=`<g transform="translate(1135 120)"><path d="M0 0V120" stroke="#cfd8e6" stroke-width="4"/>${[0,120,240].map(a=>`<path d="M0 0L${(Math.cos((a-90)*Math.PI/180)*52).toFixed(1)} ${(Math.sin((a-90)*Math.PI/180)*52).toFixed(1)}" stroke="#e8edf5" stroke-width="3" stroke-linecap="round"/>`).join("")}<circle r="5" fill="#e6c878"/></g>`;
  b=`<rect width="${W}" height="${H}" fill="url(#grg)"/><rect width="${W}" height="${H}" fill="url(#grs)"/>${SC.stars(18,seed,1200,90)}<path d="M520 240C530 170 560 120 574 70H606C620 120 650 170 660 240Z" fill="#2b3447" opacity=".0"/>${w}${p}${fan}<rect y="226" width="${W}" height="14" fill="#0b0f16"/>`}
 else if(kind=="nation"){ // a dotted map of the country under a night sky
  d=bg("nag","#14223a","#0a1019");let dots="";
  for(let y=0;y<9;y++)for(let x=0;x<22;x++){const px=640+x*24,py=40+y*20,ex=(x-10.5)/10.5,ey=(y-4)/4.6;if(ex*ex+ey*ey*1.1<1&&hs(seed,y*30+x)>.12){const c=hs(seed,y*30+x+700)<.5?"#5d8fd4":"#d0605a";dots+=`<circle cx="${px}" cy="${py}" r="5" fill="${c}" opacity="${(.45+hs(seed,y*30+x+300)*.5).toFixed(2)}"/>`}}
  b=`<rect width="${W}" height="${H}" fill="url(#nag)"/>${SC.stars(30,seed,1200,100)}${dots}`}
 else if(kind=="justice"){ // the scales of justice on a column
  d=bg("jug","#1b2236","#0b0f18");
  b=`<rect width="${W}" height="${H}" fill="url(#jug)"/>${SC.stars(20,seed,1200,100)}<g transform="translate(900 0)" stroke="#e6c878" stroke-width="3" fill="none" stroke-linecap="round"><path d="M0 40V212M-40 212H40M-26 222H26"/><path d="M-130 66L130 52"/><path d="M-130 66L-170 140M-130 66L-90 140M130 52L90 126M130 52L170 126"/><path d="M-176 140Q-130 176 -84 140Z" fill="#2b3a56"/><path d="M84 126Q130 162 176 126Z" fill="#2b3a56"/><circle cx="0" cy="38" r="8" fill="#e6c878"/></g>`}
 else if(kind=="draft"){ // a sheet of paper, a quill and an inkwell by lamplight
  d=bg("drg","#2a2217","#100c07")+`<radialGradient id="drl" cx=".78" cy=".1" r=".55"><stop offset="0" stop-color="#f1d28a" stop-opacity=".4"/><stop offset="1" stop-color="#f1d28a" stop-opacity="0"/></radialGradient>`;let l="";
  for(let r=0;r<8;r++)l+=`<rect x="740" y="${58+r*17}" width="${220-hs(seed,r)*70}" height="3" rx="1.5" fill="#7a6e55"/>`;
  b=`<rect width="${W}" height="${H}" fill="url(#drg)"/><rect width="${W}" height="${H}" fill="url(#drl)"/><rect x="716" y="34" width="270" height="176" rx="3" fill="#efe7d3" stroke="#8a6a1f" transform="rotate(-2 850 120)"/><g transform="rotate(-2 850 120)">${l}</g><path d="M1010 30C1090 70 1100 150 1040 200C1060 130 1040 80 1010 30Z" fill="#e8dec3" stroke="#8a6a1f"/><path d="M1040 200L1020 226" stroke="#8a6a1f" stroke-width="2"/><rect x="1080" y="176" width="40" height="34" rx="6" fill="#1b2433" stroke="#c9a24e"/>`}
 else if(kind=="laws"){ // a shelf of bound volumes of statutes
  d=bg("lwg","#2a1d16","#0f0a07");let v="";
  for(let r=0;r<2;r++){let x=620;for(let i=0;i<14;i++){const w=22+hs(seed,r*20+i)*16,h=70+hs(seed,r*20+i+90)*26,y=(r?208:112)-h,c=["#6b2a2a","#2a3f6b","#3a5a3a","#5a4a2a","#4a2a5a"][Math.floor(hs(seed,r*20+i+5)*5)];v+=`<rect x="${x}" y="${y}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${c}" stroke="#c9a24e" stroke-width="1"/><rect x="${x}" y="${y+10}" width="${w.toFixed(0)}" height="3" fill="#c9a24e"/>`;x+=w+4}v+=`<rect x="610" y="${r?208:112}" width="560" height="6" fill="#4a3320"/>`}
  b=`<rect width="${W}" height="${H}" fill="url(#lwg)"/>${v}`}
 else return null;
 return SCN(b,kind,d)}
const sceneArt2b=sceneArt;sceneArt=function(kind,seed){return sceneArt3(kind,seed)||sceneArt2b(kind,seed)};

// Optional original painted office assets. Never store art in a career save.
// Missing or corrupt art falls back to a quiet CSS surface, never the rejected vector scenery.
const OPTIONAL_SCENE_KEYS=["wide-evening","wide-flag","wide-street","wide-span","wide-school","wide-clinic","wide-shop","wide-hall-chairs","wide-kitchen","wide-window","campaign-hq","legislative-chamber","judicial-chamber","news-room","archives","national-atlas","economic-office","power-grid","justice-institution","press-desk","drafting-room","law-library","people-hall","situation-room"];
// Banner strips crop a 16:9 painting to a wide band: say which band shows the subject.
const SCENE_FOCUS={"people-hall":"50% 52%","situation-room":"50% 52%","justice-institution":"50% 80%"};
const officeSceneKey=off=>off===2?"president-office":off===1?"governor-office":off<0?"citizen-office":off===4?"house-office":off===5?"senate-office":"legislative-office";
function scenePaintH(key,cls="scene-paint"){
 const asset=typeof SCENE_PAINT!=="undefined"&&SCENE_PAINT[key];
 if(!["citizen-office","legislative-office","house-office","senate-office","governor-office","president-office",...OPTIONAL_SCENE_KEYS].includes(key)||!asset||asset.file!==key+".webp")return"";
 // `--scene-w` is the picture's own width from the approved manifest. A plate never draws it wider than that, so the
 // browser does not enlarge an 830 px painting to fill a 1184 px column (see `.scene>.scene-paint` in ui3.css).
 const priority=["judicial-chamber","archives","power-grid"].includes(key)?' fetchpriority="high"':"";
 return `<img class="${cls}" data-scene="${key}"${priority} style="--scene-w:${asset.width}px${SCENE_FOCUS[key]?`;object-position:${SCENE_FOCUS[key]} !important`:""}" src="assets/scenes/${key}.webp" alt="" aria-hidden="true" decoding="async" draggable="false" onload="this.classList.add('is-ready')" onerror="this.remove()">`;
}
// Until the oath, the office is still the player's: the room stays the one they held.
const officeSceneOff=off=>off<0&&typeof ltOff==="function"?ltOff():off;
function officeSceneH(off,kind,seed){return scenePaintH(officeSceneKey(officeSceneOff(off)))}
// Keep the retired vector renderer available solely as a negative calibration fixture.
function decorativeSceneH(kind){const distinct={hq:"campaign-hq",chamber:"legislative-chamber",draft:"drafting-room",laws:"law-library",nation:"national-atlas",press:"press-desk",people:"people-hall",crisis:typeof G!=="undefined"&&G&&G.off===2?"situation-room":typeof G!=="undefined"&&G&&G.off<0?"campaign-hq":"citizen-office"}[kind];if(distinct){const paint=scenePaintH(distinct);if(paint)return paint}const key=kind==="people"?officeSceneKey(typeof G!=="undefined"&&G?G.off:-1):kind==="chamber"||kind==="draft"||kind==="laws"?"legislative-office":kind==="office"||kind==="ceremony"?officeSceneKey(typeof G!=="undefined"&&G?G.off:-1):null;return key?scenePaintH(key):""}
function gameplayStageH(screen){return screen==="Office"||screen==="People"?scenePaintH(officeSceneKey(typeof G!=="undefined"&&G?officeSceneOff(G.off):-1),"view-stage"):screen==="Legislature"?scenePaintH("legislative-office","view-stage"):""}
