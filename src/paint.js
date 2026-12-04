"use strict";
// Portrait painter (milestone 18). The first renderer drew every face as flat, hard-edged vector shapes. This one models light instead: the skin is
// built from overlapping soft shadows and highlights (a key light from the upper left), eyes have lids, lashes, an iris with a limbal ring and
// catchlights, brows and hair are made of strands under a mask, and the backdrop is an out-of-focus room. It reads the same `app` object
// (see look.js) so every saved look still produces the same person. It is pure: no random numbers from the game, no state.
function lkHairParts(a,w,t,uid,hc,hh){
 const hv=a.hair,back=[""
  ,"","","","","",`<circle cx="100" cy="92" r="66" fill="url(#hr${uid})"/>`,
  `<path d="M${100-w-8} 118C${100-w-12} 60 ${100-w+4} ${t-8} 100 ${t-10}C${100+w-4} ${t-8} ${100+w+12} 60 ${100+w+8} 118C${100+w+6} 150 ${100+w-6} 160 ${100+w-14} 162L${100-w+14} 162C${100-w-6} 160 ${100-w-6} 150 ${100-w-8} 118Z" fill="url(#hr${uid})"/>`,
  `<path d="M${100-w-10} 214C${100-w-16} 140 ${100-w-12} 60 100 ${t-10}C${100+w+12} 60 ${100+w+16} 140 ${100+w+10} 214Z" fill="url(#hr${uid})"/>`,
  `<path d="M${100-w-12} 196C${100-w-18} 130 ${100-w-8} 60 100 ${t-12}C${100+w+8} 60 ${100+w+18} 130 ${100+w+12} 196Q${100+w} 210 ${100+w-10} 198Q${100+w-14} 170 ${100+w-8} 150L${100-w+8} 150Q${100-w+14} 170 ${100-w+10} 198Q${100-w} 210 ${100-w-12} 196Z" fill="url(#hr${uid})"/>`,
  `<circle cx="100" cy="${t-18}" r="19" fill="url(#hr${uid})"/>`,
  `<path d="M${100+w-4} 80Q${100+w+22} 100 ${100+w+10} 170Q${100+w+2} 140 ${100+w-10} 110Z" fill="url(#hr${uid})"/>`][hv]||"";
 const gnd=hv,hy=t,front=["",
  `<path d="M${100-w-2} 90C${100-w-6} 50 ${100-w*.5} ${hy-6} 100 ${hy-7}C${100+w*.5} ${hy-6} ${100+w+6} 50 ${100+w+2} 90Q${100+w-8} 66 100 ${hy+10}Q${100-w+8} 66 ${100-w+2} 90Z" fill="url(#hr${uid})"/>`,
  `<path d="M${100-w-3} 98C${100-w-9} 44 ${100-w*.4} ${hy-9} 100 ${hy-9}C${100+w*.6} ${hy-9} ${100+w+8} 48 ${100+w+3} 98Q${100+w-6} 62 ${100+w*.2} ${hy+6}Q${100-w*.2} 70 ${100-w+8} 86Z" fill="url(#hr${uid})"/><path d="M${100-w*.2} ${hy-2}Q${100-w*.5} 60 ${100-w+6} 88" stroke="${hh}" stroke-width="1.6" fill="none" opacity=".5"/>`,
  `<path d="M${100-w+1} 86C${100-w-2} 50 ${100-w*.5} ${hy-3} 100 ${hy-3}C${100+w*.5} ${hy-3} ${100+w+2} 50 ${100+w-1} 86Q100 ${hy+8} ${100-w+1} 86Z" fill="url(#hr${uid})" opacity=".92"/>`,
  `<path d="M${100-w-2} 92C${100-w-7} 40 ${100-w*.3} ${hy-11} ${100+w*.3} ${hy-11}C${100+w+8} ${hy-6} ${100+w+8} 60 ${100+w+2} 92Q${100+w-6} 56 100 ${hy+2}Q${100-w+6} 60 ${100-w+2} 92Z" fill="url(#hr${uid})"/>`,
  `<g fill="url(#hr${uid})">${[[-.8,.58],[-.45,.38],[-.1,.3],[.28,.32],[.62,.4],[.88,.62]].map(p=>`<circle cx="${100+w*p[0]*1.1}" cy="${hy+10+p[1]*14-8}" r="${14+Math.abs(p[0])*3}"/>`).join("")}<path d="M${100-w} 90Q${100-w-4} ${hy+4} 100 ${hy-4}Q${100+w+4} ${hy+4} ${100+w} 90Q100 ${hy+14} ${100-w} 90Z"/></g>`,
  `<path d="M${100-w-4} 100C${100-w-12} 40 ${100-w*.3} ${hy-26} 100 ${hy-26}C${100+w*.3} ${hy-26} ${100+w+12} 40 ${100+w+4} 100Q${100+w-6} 70 100 ${hy+8}Q${100-w+6} 70 ${100-w-4} 100Z" fill="url(#hr${uid})"/>`,
  `<path d="M${100-w-6} 130C${100-w-12} 52 ${100-w*.5} ${hy-8} 100 ${hy-8}C${100+w*.5} ${hy-8} ${100+w+12} 52 ${100+w+6} 130Q${100+w+4} 96 ${100+w-8} 80Q100 ${hy+6} ${100-w+8} 80Q${100-w-4} 96 ${100-w-6} 130Z" fill="url(#hr${uid})"/>`,
  `<path d="M${100-w-8} 150C${100-w-12} 54 ${100-w*.5} ${hy-8} 100 ${hy-8}C${100+w*.5} ${hy-8} ${100+w+12} 54 ${100+w+8} 150Q${100+w+2} 100 ${100+w*.1} ${hy+10}Q${100-w*.4} 82 ${100-w+6} 90Q${100-w-4} 120 ${100-w-8} 150Z" fill="url(#hr${uid})"/>`,
  `<path d="M${100-w-10} 190C${100-w-14} 54 ${100-w*.5} ${hy-8} 100 ${hy-8}C${100+w*.5} ${hy-8} ${100+w+14} 54 ${100+w+10} 190Q${100+w+2} 100 100 ${hy+12}Q${100-w-2} 100 ${100-w-10} 190Z" fill="url(#hr${uid})"/>`,
  `<path d="M${100-w-2} 92C${100-w-6} 48 ${100-w*.5} ${hy-8} 100 ${hy-8}C${100+w*.5} ${hy-8} ${100+w+6} 48 ${100+w+2} 92Q${100+w-8} 62 100 ${hy+6}Q${100-w+8} 62 ${100-w+2} 92Z" fill="url(#hr${uid})"/><path d="M${100-w+6} 70Q100 ${hy+2} ${100+w-6} 70" stroke="${hh}" stroke-width="1.6" fill="none" opacity=".5"/>`,
  `<path d="M${100-w-2} 94C${100-w-6} 48 ${100-w*.5} ${hy-8} 100 ${hy-8}C${100+w*.5} ${hy-8} ${100+w+6} 48 ${100+w+2} 94Q${100+w-8} 60 100 ${hy+8}Q${100-w+8} 60 ${100-w+2} 94Z" fill="url(#hr${uid})"/>`,
  `<path d="M${100-w+2} 86C${100-w-1} 56 ${100-w*.4} ${hy-14} ${100+w*.2} ${hy-15}C${100+w*.8} ${hy-14} ${100+w+1} 58 ${100+w-2} 86Q${100+w-5} 64 100 ${hy+2}Q${100-w+5} 64 ${100-w+2} 86Z" fill="url(#hr${uid})"/><path d="M${100-w+1} 94Q${100-w-3} 74 ${100-w+2} 84L${100-w+8} 98ZM${100+w-1} 94Q${100+w+3} 74 ${100+w-2} 84L${100+w-8} 98Z" fill="${hc}" opacity=".4"/>`,
  `<path d="M${100-w-1} 98C${100-w-6} 48 ${100-w*.4} ${hy-9} ${100+w*.1} ${hy-10}C${100+w*.7} ${hy-10} ${100+w+6} 52 ${100+w+1} 98Q${100+w-4} 76 ${100+w*.45} ${hy+10}Q${100-w*.05} ${hy+20} ${100-w+12} 80Q${100-w+4} 90 ${100-w-1} 98Z" fill="url(#hr${uid})"/>`,
  `<path d="M${100-w-8} 174C${100-w-13} 54 ${100-w*.5} ${hy-8} 100 ${hy-8}C${100+w*.5} ${hy-8} ${100+w+13} 54 ${100+w+8} 174Q${100+w+3} 168 ${100+w-6} 176Q${100+w} 110 ${100+w*.4} ${hy+12}Q${100-w*.3} 86 ${100-w+6} 96Q${100-w} 150 ${100-w+6} 176Q${100-w-3} 168 ${100-w-8} 174Z" fill="url(#hr${uid})"/>`,
  `<path d="M${100-w-5} 100C${100-w-9} 46 ${100-w*.4} ${hy-14} 100 ${hy-14}C${100+w*.4} ${hy-14} ${100+w+9} 46 ${100+w+5} 100Q${100+w-6} 70 100 ${hy+4}Q${100-w+6} 70 ${100-w-5} 100Z" fill="url(#hr${uid})"/>${[-.9,-.55,-.2,.2,.55,.9].map(k=>`<path d="M${100+w*k} ${hy+6}Q${100+w*k*1.05} ${hy-8} ${100+w*k*.9} ${hy-14}" stroke="${hh}" stroke-width="2.4" fill="none" opacity=".5"/>`).join("")}`][gnd]||"";
 return{hv,hy,back,front}}
function lkPaint(a,o={}){
 a=Object.assign({},lkRand(1),a||{});
 const age=lkClamp(o.age||a.age||40,21,95),sz=o.sz||64,lite=sz<84,uid="k"+lkHash(JSON.stringify([a,Math.round(age),o.p,lite?1:0])),
  S=LK.skin[a.sk%8],f=lkFace(a.face),fem=a.g==0,mas=a.g==2,P=o.p,
  grey=lkClamp((age-46)/32+(a.gr-.5)*.35,0,1),hc0=LK.hair[a.hairC%10],hc=a.hairC>=8?hc0[0]:lkBlend(hc0[0],"#a9acb0",grey*.95),hh=a.hairC>=8?hc0[1]:lkBlend(hc0[1],"#e6e8ea",grey*.95),
  cc=LK.cloth[a.clothC%10][0],cd=lkBlend(cc,"#000000",.38),ec=LK.eye[a.eyeC%6][0],tie=P=="D"?"#2f5d9e":P=="R"?"#b13a30":"#8a7a4a",
  jr=n=>(((parseInt(lkHash(JSON.stringify(a)+"j"+n),36)||5)>>>0)%1000)/1000-.5,  // a lasting, personal variation of the skull and jaw: no two heads share the same proportions
  w=(f.w+jr(1)*5)*(fem?.93:mas?1.04:1),jw=(f.jw+jr(2)*7)*(fem?.88:mas?1.1:1),cw=Math.max(9,f.cw+jr(3)*9)*(fem?.85:mas?1.1:1),t=f.t+jr(4)*3,cy=f.y+jr(5)*5,cdp=f.d+jr(6)*3,
  sk0=S[0],sk1=S[1],sk2=S[2],dk=lkBlend(sk2,"#1a0c08",.35),warm=lkBlend(sk1,"#c4504a",.32),
  sr=(()=>{let h=parseInt(lkHash(JSON.stringify(a)),36)||7;return()=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296}})(),
  F=(x)=>(+x).toFixed(1);
 const facePath=`M100 ${t}C${100+w*.62} ${t} ${100+w} ${t+24} ${100+w} 106C${100+w} 128 ${100+jw} ${cy-20} ${100+cw} ${cy-5}Q100 ${cy+cdp+3} ${100-cw} ${cy-5}C${100-jw} ${cy-20} ${100-w} 128 ${100-w} 106C${100-w} ${t+24} ${100-w*.62} ${t} 100 ${t}Z`;
 const bgs=[["#2a3b63","#0e1626","#5f7fb8"],["#3d4c70","#161e31","#d9b867"],["#5b2a31","#190f13","#d97a6c"],["#503c28","#18130d","#e0a85a"],["#3d5a4b","#121d18","#9ccfae"]][a.bg%5];
 const ey=(fem?104:103)+jr(8)*3.2,sp=w*(.43+jr(7)*.07),ex=[100-sp,100+sp],nw=fem?15:mas?20:17.5;
 const H=lkHairParts(a,w,t,uid,hc,hh),hv=H.hv;
 const blur=(id,sd)=>`<filter id="${id}${uid}" x="0" y="0" width="200" height="240" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="${sd}"/></filter>`;
 let d=`<defs>
  <linearGradient id="bg${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bgs[0]}"/><stop offset="1" stop-color="${bgs[1]}"/></linearGradient>
  <radialGradient id="bk${uid}" cx=".5" cy=".36" r=".55"><stop offset="0" stop-color="${bgs[2]}" stop-opacity=".55"/><stop offset="1" stop-color="${bgs[2]}" stop-opacity="0"/></radialGradient>
  <radialGradient id="fc${uid}" cx=".4" cy=".34" r=".78"><stop offset="0" stop-color="${lkBlend(sk0,"#ffffff",.08)}"/><stop offset=".55" stop-color="${sk1}"/><stop offset="1" stop-color="${sk2}"/></radialGradient>
  <linearGradient id="nk${uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${lkBlend(sk1,sk2,.3)}"/><stop offset=".6" stop-color="${lkBlend(sk1,sk2,.55)}"/><stop offset="1" stop-color="${lkBlend(sk2,"#000000",.2)}"/></linearGradient>
  <linearGradient id="hr${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hh}"/><stop offset=".45" stop-color="${hc}"/><stop offset="1" stop-color="${lkBlend(hc,"#000000",.42)}"/></linearGradient>
  <linearGradient id="cl${uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${lkBlend(cc,"#ffffff",.16)}"/><stop offset=".45" stop-color="${cc}"/><stop offset="1" stop-color="${cd}"/></linearGradient>
  <radialGradient id="ir${uid}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${lkBlend(ec,"#000000",.25)}"/><stop offset=".45" stop-color="${lkBlend(ec,"#ffffff",.22)}"/><stop offset=".82" stop-color="${ec}"/><stop offset="1" stop-color="${lkBlend(ec,"#000000",.62)}"/></radialGradient>
  <radialGradient id="sc${uid}" cx=".5" cy=".5" r=".6"><stop offset=".35" stop-color="#ebe5dc"/><stop offset="1" stop-color="#a99d92"/></radialGradient>
  <radialGradient id="vg${uid}" cx=".5" cy=".44" r=".72"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".46"/></radialGradient>
  <linearGradient id="lg${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
  ${blur("b9",9)}${blur("b5",4.6)}${blur("b2",2.1)}${blur("b1",.9)}${blur("b6",6)}
  <filter id="rg${uid}" x="0" y="0" width="200" height="240" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="${Math.floor(sr()*90)+1}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation=".28"/></filter>
  <filter id="gr${uid}" x="0" y="0" width="200" height="240" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${Math.floor(sr()*90)+1}"/><feColorMatrix values="0 0 0 0 .1  0 0 0 0 .06  0 0 0 0 .05  0 0 0 -1.5 .95"/></filter>
  <filter id="st${uid}" x="0" y="0" width="200" height="240" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="${Math.floor(sr()*90)+1}"/><feColorMatrix values="0 0 0 0 .08  0 0 0 0 .06  0 0 0 0 .05  13 0 0 0 -7.1"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  <clipPath id="cf${uid}"><path d="${facePath}"/></clipPath>
  <mask id="hm${uid}"><g fill="#fff" stroke="none">${H.front.split(`url(#hr${uid})`).join("#fff")}</g></mask><mask id="hk${uid}"><g fill="#fff" stroke="none">${H.back.split(`url(#hr${uid})`).join("#fff")}</g></mask>
  
  <pattern id="wv${uid}" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="3" height="3" fill="none"/><path d="M0 0h3" stroke="#000" stroke-opacity=".16" stroke-width=".8"/></pattern>
 </defs>`;
 let s=d;
 // ---- backdrop: an out-of-focus room, lit from behind the subject
 s+=`<rect width="200" height="240" fill="url(#bg${uid})"/>`;
 {const bgx=[];
  if(a.bg==0)for(let i=0;i<5;i++)bgx.push(`<ellipse cx="${30+i*40}" cy="${24+(i%2)*14}" rx="${22+i%3*6}" ry="${30+i%2*10}" fill="#9db4e0" opacity="${i%2?.1:.16}"/>`);
  if(a.bg==1){for(let i=0;i<4;i++)bgx.push(`<rect x="${i<2?6+i*26:146+(i-2)*26}" y="26" width="14" height="150" fill="#e6cf92" opacity=".3"/>`);bgx.push(`<path d="M0 22h200l-8 12H8z" fill="#e6cf92" opacity=".24"/>`)}
  if(a.bg==2){for(let i=0;i<8;i++)bgx.push(`<rect x="0" y="${i*32}" width="200" height="16" fill="${i%2?"#efe9da":"#c24b43"}" opacity=".26"/>`);bgx.push(`<rect width="92" height="124" fill="#2b4a8c" opacity=".4"/>`);for(let i=0;i<14;i++)bgx.push(`<circle cx="${10+(i%5)*17}" cy="${14+Math.floor(i/5)*34}" r="2.4" fill="#fff" opacity=".4"/>`)}
  if(a.bg==3){for(let r=0;r<3;r++){bgx.push(`<rect x="0" y="${30+r*52}" width="200" height="4" fill="#d6b266" opacity=".35"/>`);let x=2;while(x<200){const wd=7+Math.floor(sr()*10);bgx.push(`<rect x="${x}" y="${6+r*52}" width="${wd}" height="${24+Math.floor(sr()*8)}" fill="${["#8a3a34","#34588a","#3f6a4a","#9a7a3a","#5a4478"][Math.floor(sr()*5)]}" opacity=".5"/>`);x+=wd+1}}}
  if(a.bg==4){for(let i=0;i<6;i++)bgx.push(`<ellipse cx="${sr()*200}" cy="${40+sr()*160}" rx="${14+sr()*20}" ry="${22+sr()*30}" fill="${i%2?"#6aa57c":"#2f5a45"}" opacity=".4"/>`);}
  s+=`<g filter="url(#b6${uid})" opacity=".42">${bgx.join("")}</g>`}
 s+=`<rect width="200" height="240" fill="url(#bk${uid})"/>`;
 // ---- hair behind the head
 const roughOn=lite?"":` filter="url(#rg${uid})"`;
 if(H.back){s+=`<g${roughOn}>${H.back}</g>`;if(!lite){let bs="";for(let i=0;i<34;i++){const x=100-w-14+sr()*(2*w+28),y0=t+10+sr()*40;bs+=`<path d="M${F(x)} ${F(y0)}Q${F(x+(sr()-.5)*10)} ${F(y0+60)} ${F(x+(sr()-.5)*14)} ${F(y0+110+sr()*40)}" stroke="${sr()<.5?hh:"#000"}" stroke-opacity="${(.12+sr()*.2).toFixed(2)}" stroke-width="${(.5+sr()*.8).toFixed(2)}" fill="none"/>`}s+=`<g mask="url(#hk${uid})">${bs}</g>`}}
 // ---- neck and clothes
 const sho=mas?1.06:fem?.92:1,L=100-96*sho,R=100+96*sho,cl=a.cloth;
 const neckP=`M${100-nw} 134C${100-nw} 166 ${100-nw-2} 174 ${100-nw-7} 184L${100+nw+7} 184C${100+nw+2} 174 ${100+nw} 166 ${100+nw} 134Z`;s+=`<path d="${neckP}" fill="url(#nk${uid})"/>`;
 s+=`<g clip-path="url(#cf${uid})"></g>`;
 const body=`M${L} 240C${L+2} 202 ${L+28} 184 ${100-nw-8} 177Q100 187 ${100+nw+8} 177C${R-28} 184 ${R-2} 202 ${R} 240Z`;
 s+=`<path d="${body}" fill="url(#cl${uid})"/>`;
 if(!lite)s+=`<path d="${body}" fill="url(#wv${uid})" opacity=".55"/>`;
 // shirt / collar / tie / lapels by garment
 const shirtC=cl==1?lkBlend(cc,"#ffffff",.78):"#eef0f3",shirtD=lkBlend(shirtC,"#000000",.14);
 const vw=cl==3?20:cl==1?27:cl==4?19:17;
 if(cl==5){s+=`<path d="M${100-nw-7} 172Q100 190 ${100+nw+7} 172V199Q100 211 ${100-nw-7} 199Z" fill="${lkBlend(cc,"#ffffff",.1)}"/><path d="M${100-nw-7} 184Q100 202 ${100+nw+7} 184" stroke="#000" stroke-opacity=".22" fill="none" stroke-width="1.2"/>`}
 else if(cl==2){s+=`<path d="M${100-28} 181Q100 216 ${100+28} 181L${100+34} 240H${100-34}Z" fill="${lkBlend(cc,"#ffffff",.2)}"/><path d="M100 202V240" stroke="#000" opacity=".25"/>${[210,224,238].map(y=>`<circle cx="100" cy="${y}" r="2.3" fill="#d8bd72"/><circle cx="99.3" cy="${y-.7}" r=".8" fill="#fff" opacity=".7"/>`).join("")}`}
 else{
  if(cl==1)s+=`<path d="M${100-vw} 181L100 216L${100+vw} 181Z" fill="${sk1}"/><path d="M${100-vw+4} 181L100 211" stroke="${sk2}" stroke-opacity=".5" fill="none"/>`;
  else s+=`<path d="M${100-vw} 181L100 ${cl==3?208:207}L${100+vw} 181Z" fill="${shirtC}"/><path d="M${100-vw} 181L${100-3} 198L${100-vw-11} 200Z M${100+vw} 181L${100+3} 198L${100+vw+11} 200Z" fill="${shirtD}"/>`;
  if(cl==3)s+=`<path d="M${100-vw+3} 181L100 198L${100+vw-3} 181" fill="${sk1}" opacity=".0"/>`;
  if(cl==0)s+=`<path d="M95 184h10l3 9-8 36-8-36z" fill="${tie}"/><path d="M94.5 183h11l-2.2 6h-6.6z" fill="${lkBlend(tie,"#000000",.3)}"/><path d="M97 196l1 30" stroke="#fff" stroke-opacity=".18"/>`;
  if(cl==4)s+=`<path d="M${100-vw-5} 183L100 234L${100+vw+5} 183L${100+vw+32} 240H${100-vw-32}Z" fill="${lkBlend(cc,"#000000",.16)}"/><path d="M${100-vw+3} 190L100 216L${100+vw-3} 190" fill="none" stroke="#000" opacity=".28"/>${[216,228].map(y=>`<circle cx="100" cy="${y}" r="1.8" fill="#222" opacity=".6"/>`).join("")}`;
  if(cl==0||cl==1||cl==3){const lp=lkBlend(cc,"#ffffff",.07),ld=lkBlend(cc,"#000000",.26);
   s+=`<path d="M${100-vw-3} 181L${100-vw-22} 240H${100-3}L${100-3} 212Z" fill="${lp}"/><path d="M${100+vw+3} 181L${100+vw+22} 240H${100+3}L${100+3} 212Z" fill="${ld}"/><path d="M${100-vw-3} 181L${100-3} 212" stroke="#000" stroke-opacity=".3" fill="none"/><path d="M${100+vw+3} 181L${100+3} 212" stroke="#000" stroke-opacity=".3" fill="none"/>`}
 }
 // shading on the garment: neck shadow, the dark right side and the rim of light on the left shoulder
 s+=`<g clip-path="url(#cb${uid})"><ellipse cx="102" cy="184" rx="${nw+10}" ry="14" fill="#000" opacity=".42" filter="url(#b5${uid})"/><rect x="${R-70}" y="150" width="80" height="100" fill="#000" opacity=".26" filter="url(#b9${uid})"/><path d="M${L+2} 238C${L+3} 204 ${L+29} 188 ${100-nw-9} 183" stroke="#fff" stroke-opacity=".22" stroke-width="2.4" fill="none" filter="url(#b1${uid})"/></g>`;
 s=s.replace("<clipPath id=\"cf"+uid+"\">",`<clipPath id="cb${uid}"><path d="${body}"/></clipPath><clipPath id="cf${uid}">`);
 // neck shading (under the jaw) and the throat
 s+=`<g clip-path="url(#cn${uid})"><ellipse cx="100" cy="${cy+2}" rx="${nw+10}" ry="21" fill="#1a0a06" opacity=".62" filter="url(#b5${uid})"/><rect x="${100+nw*.35}" y="130" width="30" height="80" fill="${sk2}" opacity=".45" filter="url(#b5${uid})"/>${mas?`<ellipse cx="100" cy="${cy+24}" rx="3.2" ry="5" fill="${sk0}" opacity=".18" filter="url(#b1${uid})"/>`:""}</g>`;
 s=s.replace("<clipPath id=\"cf"+uid+"\">",`<clipPath id="cn${uid}"><path d="${neckP}"/></clipPath><clipPath id="cf${uid}">`);
 // accessories on the clothes
 if(a.acc==1)s+=`<g transform="translate(${100+34} 207)"><rect x="-6" y="-4" width="12" height="8" fill="#efe9da"/><rect x="-6" y="-4" width="12" height="2.6" fill="#b9382f"/><rect x="-6" y="1.4" width="12" height="2.6" fill="#b9382f"/><rect x="-6" y="-4" width="5" height="4" fill="#2b4a8c"/><rect x="-6.5" y="-4.5" width="13" height="9" fill="none" stroke="#c9a24e" stroke-width=".8"/></g>`;
 if(a.acc==2){let pr="";for(let i=0;i<19;i++){const u=i/18,x=100-nw-5+u*(2*nw+10),y=182+Math.sin(u*Math.PI)*21;pr+=`<circle cx="${F(x)}" cy="${F(y)}" r="2.5" fill="#f3eee2"/><circle cx="${F(x-.7)}" cy="${F(y-.8)}" r=".9" fill="#fff"/><circle cx="${F(x+.6)}" cy="${F(y+.8)}" r="1.2" fill="#b9ae98" opacity=".4"/>`}s+=`<g>${pr}</g>`}
 if(a.acc==4)s+=`<g transform="translate(${100+30} 205)"><path d="M0 0l-5 12M0 0l5 12" stroke="${tie}" stroke-width="3.6" fill="none"/><circle r="4" fill="${tie}"/><circle cx="-1" cy="-1" r="1.2" fill="#fff" opacity=".35"/></g>`;
 // ---- ears
 const earY=108;
 for(const sd of[-1,1]){const x=100+sd*(w+1);s+=`<ellipse cx="${x}" cy="${earY}" rx="6.2" ry="11.5" fill="${sk1}"/><ellipse cx="${x+sd*.8}" cy="${earY}" rx="3" ry="7" fill="${warm}" opacity=".5" filter="url(#b1${uid})"/><path d="M${x+sd*1} ${earY-6}Q${x+sd*3.4} ${earY} ${x+sd*1} ${earY+7}" stroke="${sk2}" stroke-opacity=".6" fill="none" stroke-width="1"/>`;
  if(a.acc==3)s+=`<circle cx="${x}" cy="${earY+14}" r="3.4" fill="#d9b85e"/><circle cx="${x-.8}" cy="${earY+13}" r="1.1" fill="#fff" opacity=".7"/>`}
 // ---- the face: base, then layers of soft light and shade, each blurred to a different degree
 s+=`<path d="${facePath}" fill="url(#fc${uid})"/>`;
 const wr=lkClamp((age-47)/42,0,1),Q=(x,y,rx,ry,c,op,r)=>`<ellipse cx="${F(x)}" cy="${F(y)}" rx="${F(rx)}" ry="${F(ry)}" fill="${c}" opacity="${op}"${r?` transform="rotate(${r} ${F(x)} ${F(y)})"`:""}/>`;
 const nz=[8,10.5,14][a.nose%3]+jr(10)*2.6,my=ey+44+(cy>166?3:0)+jr(9)*3,sm=[0,4.2,-1.4][a.mouth%3],mw=(fem?15.5:16.5)+jr(11)*2.6;
 const big=[],mid=[],fine=[],hi=[];
 // large forms: the dark side of the face, the jaw and chin, the hairline shadow, the forehead sheen
 big.push(`<path d="M${100+w*.45} ${t-4}Q${100+w+16} 90 ${100+w+10} 130L${100+jw} ${cy-4}Q${100+w*.7} 140 ${100+w*.5} 100Z" fill="${lkBlend(sk2,"#8a2c1c",.28)}" opacity=".5"/>`,Q(100,t+30,w*.7,22,warm,.12),Q(100-w*.55,ey+30,w*.45,26,warm,.1));
 big.push(Q(100,cy+1,cw+22,13,dk,.5),Q(100-w*.2,t+24,w*.55,13,"#fff",.17),Q(100-w*.38,ey+14,w*.3,16,"#fff",.09),Q(100+w*.62,ey+22,w*.3,26,dk,.22));
 if(hv>0)big.push(Q(100,t+10,w*.92,15,"#000",.34));
 big.push(Q(100-w*.52,ey+26,w*.22,18,"#fff",.06));
 // eye sockets, cheekbones, cheeks
 for(const sd of[-1,1]){const x=100+sd*sp;mid.push(Q(x,ey-1,13.5,8.5,dk,.34+wr*.18),Q(x+sd*2,ey+9,11,4.5,lkBlend(sk2,"#3a4a7a",.2),.22+wr*.22),Q(100+sd*w*.55,ey+13,12,6,"#fff",sd<0?.12:.05),Q(100+sd*w*.56,ey+27,13,8.5,fem?"#d9626a":"#cf6a5a",fem?.2:.13));
  if(mas||wr>.3)mid.push(Q(100+sd*w*.62,ey+36,10,7,dk,.16+wr*.1))}
 // nose: a modelled form. Bridge shadow on the dark side, a lit ridge, the soft shadow of each side wall, wings (alae), nostrils, columella and tip highlight
 mid.push(`<path d="M${100+3.2} ${ey-9}Q${100+nz*.9} ${ey+9} ${100+nz*1.05} ${ey+24}L${100+2} ${ey+25}Z" fill="${dk}" opacity=".42"/>`,`<path d="M${100-3.4} ${ey-6}Q${100-nz*.8} ${ey+10} ${100-nz*.95} ${ey+24}L${100-2} ${ey+25}Z" fill="${dk}" opacity=".16"/>`,Q(100-1.3,ey+7,2.6,17,"#fff",.24),Q(100,ey+32,nz*.95,3.8,dk,.46),Q(100-.6,ey+22.5,nz*.55,5.2,"#fff",.16));
 fine.push(Q(100-nz*.7,ey+25,2.9,3.6,sk2,.58,-20),Q(100+nz*.7,ey+25,2.9,3.6,sk2,.62,20),Q(100-nz*.42,ey+28.8,2.6,1.4,"#1c0d0a",.58),Q(100+nz*.42,ey+28.8,2.6,1.4,"#1c0d0a",.58),Q(100-.8,ey+21.3,3.2,2.6,"#fff",.34),Q(100,ey+26.6,1.9,1.1,dk,.34));
 fine.push(`<path d="M${100-3} ${ey+4}Q${100-3.4} ${ey+19} ${100-nz*.75} ${ey+25}" stroke="${sk2}" stroke-opacity=".5" stroke-width="1.3" fill="none"/><path d="M${100+3.4} ${ey+4}Q${100+3.8} ${ey+19} ${100+nz*.78} ${ey+25}" stroke="${dk}" stroke-opacity=".4" stroke-width="1.5" fill="none"/>`);
 // the nose is warmer than the cheeks, the brow ridge casts a shadow into the eye sockets, and the cheekbone catches the light on the lit side
 mid.push(Q(100,ey+24,nz*1.15,7,warm,.2),Q(100,ey-7,w*.62,4.5,dk,.22),Q(100-w*.58,ey+17,10,5.5,"#fff",.16,-18),Q(100+w*.6,ey+19,9,10,dk,.18));
 // mouth: the philtrum, the shadow under the lower lip, the folds that run from nose to mouth
 const fold=(.2+wr*.4+(a.mouth==1?.12:0)).toFixed(2);
 fine.push(`<path d="M${100-nz*.95} ${ey+25}Q${100-mw*1.05} ${ey+34} ${100-mw-1.5-(a.mouth==1?2:0)} ${my-1.5}M${100+nz*.95} ${ey+25}Q${100+mw*1.05} ${ey+34} ${100+mw+1.5+(a.mouth==1?2:0)} ${my-1.5}" stroke="${dk}" stroke-opacity="${fold}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`,Q(100,my+10.5,10.5,3.4,dk,.4),Q(100-w*.1,cy-3,8,5,"#fff",.1));
 fine.push(`<path d="M${100-2.2} ${ey+31}Q${100-2.8} ${my-5} ${100-3} ${my-4.4}M${100+2.2} ${ey+31}Q${100+2.8} ${my-5} ${100+3} ${my-4.4}" stroke="${dk}" stroke-opacity=".22" stroke-width="1.2" fill="none"/>`);
 // age: under-eye bags, jowls, forehead and crow's-feet creases, softened
 if(wr>.05){const o2=(.22+.7*wr).toFixed(2);
  for(const sd of[-1,1]){const x=100+sd*sp;hi.push(`<path d="M${x-9} ${ey+9.5}Q${x} ${ey+14.5} ${x+9} ${ey+9.5}" stroke="${dk}" stroke-opacity="${o2}" stroke-width="1.6" fill="none"/>`,`<path d="M${x+sd*13} ${ey-1}l${sd*7} -3M${x+sd*13} ${ey+2}l${sd*8} 1M${x+sd*12.5} ${ey+5}l${sd*7} 4" stroke="${dk}" stroke-opacity="${o2}" stroke-width="1" fill="none" stroke-linecap="round"/>`)}
  hi.push(`<g stroke="${dk}" stroke-opacity="${o2}" stroke-width="1.1" fill="none" stroke-linecap="round"><path d="M${100-w*.55} ${t+22}Q100 ${t+17-wr*3} ${100+w*.55} ${t+22}"/><path d="M${100-w*.5} ${t+29}Q100 ${t+25-wr*3} ${100+w*.5} ${t+29}"/>${wr>.4?`<path d="M${100-w*.42} ${t+36}Q100 ${t+33-wr*2} ${100+w*.42} ${t+36}"/>`:""}<path d="M${100-3} ${ey-20}Q${100-4} ${ey-15} ${100-3} ${ey-12}M${100+3} ${ey-20}Q${100+4} ${ey-15} ${100+3} ${ey-12}"/></g>`);
  if(wr>.25)mid.push(Q(100-jw*.78,cy-12,8,10,dk,.18*wr+.08,20),Q(100+jw*.78,cy-12,8,10,dk,.22*wr+.08,-20))}
 mid.push(`<path d="${facePath}" fill="none" stroke="${dk}" stroke-width="9" opacity=".34"/>`);
 if(hv>0)fine.push(`<g transform="translate(0 3.5)" opacity=".42">${H.front.split(`url(#hr${uid})`).join("#000")}</g>`);
 const sheet=`<g clip-path="url(#cf${uid})"><g filter="url(#b9${uid})">${big.join("")}</g><g filter="url(#b5${uid})">${mid.join("")}</g><g filter="url(#b2${uid})">${fine.join("")}</g><g filter="url(#b1${uid})">${hi.join("")}</g></g>`;
 s+=sheet;
 // skin texture and a little warmth: pores/grain over the face (large portraits only)
 if(!lite)s+=`<g clip-path="url(#cf${uid})"><rect width="200" height="240" filter="url(#gr${uid})" opacity=".085"/>${Q(100,ey+28,nz*.9,6,warm,.14)}</g>`;
 // facial hair beneath the lips and on the chin: strands for beards, noise for stubble
 const fh=a.facial,fcol=lkBlend(hc,"#000000",.08);
 const beard=(path,op)=>`<g clip-path="url(#cf${uid})"><path d="${path}" fill="${fcol}" opacity="${op}" filter="url(#b1${uid})"/></g>`;
 if(fh==1)s+=`<g clip-path="url(#cf${uid})"><path d="M${100-w+3} 108Q${100-w+4} ${cy+4} 100 ${cy+9}Q${100+w-4} ${cy+4} ${100+w-3} 108L${100+w-9} 124Q100 ${my-9} ${100-w+9} 124Z" fill="#000" ${lite?"":`filter="url(#st${uid})"`} opacity="${lite?0:.55}"/><path d="M${100-w+3} 108Q${100-w+4} ${cy+4} 100 ${cy+9}Q${100+w-4} ${cy+4} ${100+w-3} 108L${100+w-9} 124Q100 ${my-9} ${100-w+9} 124Z" fill="${fcol}" opacity=".16" filter="url(#b2${uid})"/></g>`;
 if(fh>=2){s+=`<path d="M${100-18} ${my-3.5}Q${100-9} ${my-12.5} 100 ${my-8.2}Q${100+9} ${my-12.5} ${100+18} ${my-3.5}Q${100+9} ${my-4} 100 ${my-5}Q${100-9} ${my-4} ${100-18} ${my-3.5}Z" fill="${fcol}"${roughOn}/>`}
 if(fh==3)s+=`<path d="M${100-8} ${my+9}Q100 ${my+5} ${100+8} ${my+9}Q${100+7} ${cy+4} 100 ${cy+6}Q${100-7} ${cy+4} ${100-8} ${my+9}Z" fill="${fcol}"${roughOn}/>`;
 if(fh==4||fh==5){const dp=fh==5?16:7;s+=`<g clip-path="url(#cf${uid})"><g${roughOn}><path d="M${100-w-1} 102Q${100-w+3} ${cy+dp} 100 ${cy+dp+5}Q${100+w-3} ${cy+dp} ${100+w+1} 102L${100+w-7} 120Q${100+w-13} ${my-3} ${100+17} ${my-4}Q100 ${my-10} ${100-17} ${my-4}Q${100-w+13} ${my-3} ${100-w+7} 120Z" fill="url(#hr${uid})" opacity=".96"/></g></g>`;
  if(!lite)s+=`<g clip-path="url(#cf${uid})"><g stroke="${hh}" stroke-width=".7" stroke-opacity=".3" fill="none">${Array.from({length:26},(_,i)=>{const x=100-w+6+i*(2*w-12)/25,y0=my+8+Math.abs(x-100)*.1;return`<path d="M${F(x)} ${F(y0)}q${F((sr()-.5)*3)} ${F(8+sr()*8)} ${F((sr()-.5)*4)} ${F(14+sr()*8)}"/>`}).join("")}</g></g>`}
 // ---- mouth: modelled lips. The upper lip has a cupid's bow and sits in shadow; the lower lip is fuller and catches the light; the corners tuck into the cheek
 {const lipC=fem?lkBlend("#a0505a",sk1,.5):lkBlend(sk2,"#7a3a38",.5),lipD=lkBlend(lipC,"#000000",.4),lipL=lkBlend(lipC,"#ffffff",.16),cl2=my-sm*.55,mh=fem?1.12:1,lw=mw*.94,
   up=`M${100-lw} ${cl2}Q${100-lw*.6} ${my-5.4*mh} ${100-3.4} ${my-5.2*mh}Q${100-1.6} ${my-6.4*mh} 100 ${my-5*mh}Q${100+1.6} ${my-6.4*mh} ${100+3.4} ${my-5.2*mh}Q${100+lw*.6} ${my-5.4*mh} ${100+lw} ${cl2}Q${100+lw*.5} ${my+.5+sm*.1} 100 ${my+.3}Q${100-lw*.5} ${my+.5+sm*.1} ${100-lw} ${cl2}Z`,
   lo=`M${100-lw} ${cl2}Q${100-lw*.5} ${my+.5+sm*.1} 100 ${my+.3}Q${100+lw*.5} ${my+.5+sm*.1} ${100+lw} ${cl2}Q${100+lw*.55} ${my+6.6*mh} 100 ${my+7*mh}Q${100-lw*.55} ${my+6.6*mh} ${100-lw} ${cl2}Z`;
  s+=`<path d="${lo}" fill="${lipL}"/><path d="${up}" fill="${lipC}" opacity=".97"/><path d="${up}" fill="${lipD}" opacity=".22"/>`;
  s+=`<g filter="url(#b1${uid})"><ellipse cx="${100-1.5}" cy="${my+3.6*mh}" rx="${5*mh}" ry="1.3" fill="#fff" opacity=".3"/><path d="M${100-lw*.55} ${my+8.4*mh}Q100 ${my+10.6*mh} ${100+lw*.55} ${my+8.4*mh}" stroke="${lipD}" stroke-opacity=".3" stroke-width="1.5" fill="none"/></g>`;
  s+=`<path d="M${100-lw-.4} ${cl2}Q${100-lw*.5} ${my+.5+sm*.1} 100 ${my+.3}Q${100+lw*.5} ${my+.5+sm*.1} ${100+lw+.4} ${cl2}" stroke="${lipD}" stroke-width="1.1" fill="none" stroke-linecap="round"/><circle cx="${100-lw-1}" cy="${cl2-.2}" r=".9" fill="${lipD}" opacity=".4"/><circle cx="${100+lw+1}" cy="${cl2-.2}" r=".9" fill="${lipD}" opacity=".4"/>${sm>2?`<path d="M${100-lw*.45} ${my+.6}Q100 ${my+3.6} ${100+lw*.45} ${my+.6}Q100 ${my+1.3} ${100-lw*.45} ${my+.6}Z" fill="#f4efe6" opacity=".82"/>`:""}`}
 // ---- eyes
 const es=[[1.04,1.05],[.96,1.22],[1.08,.82],[1.1,1.15],[1.05,.92]][a.eyes%5],hw0=8.1*es[0],up0=5.1*es[1],lo0=3.6*es[1],ir0=Math.min(4.2,3.7*Math.min(1.1,es[1]+.15));
 const eye=(x,sd)=>{const hw=hw0,up=up0,lo=lo0,ox=x+sd*hw,ix=x-sd*hw,oy=ey-1.1-(a.eyes==0?1:0),iy=ey+.6,id="e"+(sd>0?1:0)+uid,
   upper=`M${F(ox)} ${F(oy)}C${F(ox-sd*hw*.45)} ${F(ey-up*1.32)} ${F(ix+sd*hw*.5)} ${F(ey-up*1.3)} ${F(ix)} ${F(iy)}`,lower=`C${F(ix+sd*hw*.5)} ${F(ey+lo*1.5)} ${F(ox-sd*hw*.45)} ${F(ey+lo*1.5)} ${F(ox)} ${F(oy)}Z`,ep=upper+lower,
   gx=x+sd*.5,iy2=ey-.5,ir=ir0,hood=a.eyes==4,fl=fem?1.55:1.15;
  let g=`<clipPath id="${id}"><path d="${ep}"/></clipPath>`;
  // lid fold (the shadow above the eye) and the skin of the upper lid
  g+=`<path d="M${F(ox+sd*1.5)} ${F(oy-up*(hood?.7:1.15))}Q${F(x)} ${F(ey-up*(hood?2.0:2.45))} ${F(ix-sd*1)} ${F(iy-up*(hood?.55:.85))}" stroke="${dk}" stroke-opacity="${hood?.5:.62}" stroke-width="${hood?2.2:1.3}" fill="none" stroke-linecap="round" filter="url(#b1${uid})"/>`;
  g+=`<path d="${ep}" fill="url(#sc${uid})"/>`;
  g+=`<g clip-path="url(#${id})"><circle cx="${F(gx)}" cy="${F(iy2)}" r="${F(ir)}" fill="url(#ir${uid})"/><circle cx="${F(gx)}" cy="${F(iy2)}" r="${F(ir)}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width=".8"/>`;
  if(!lite)g+=`<g stroke="${lkBlend(ec,"#ffffff",.35)}" stroke-opacity=".35" stroke-width=".35">${Array.from({length:14},(_,i)=>{const an=i/14*6.283,c=Math.cos(an),s2=Math.sin(an);return`<path d="M${F(gx+c*ir*.4)} ${F(iy2+s2*ir*.4)}L${F(gx+c*ir*.88)} ${F(iy2+s2*ir*.88)}"/>`}).join("")}</g>`;
  g+=`<circle cx="${F(gx)}" cy="${F(iy2)}" r="${F(ir*.42)}" fill="#07080a"/><ellipse cx="${F(gx-ir*.38)}" cy="${F(iy2-ir*.4)}" rx="${F(ir*.3)}" ry="${F(ir*.26)}" fill="#fff" opacity=".92"/><circle cx="${F(gx+ir*.38)}" cy="${F(iy2+ir*.38)}" r="${F(ir*.13)}" fill="#fff" opacity=".5"/>`;
  // the upper lid casts a soft shadow on the eyeball; the inner corner is warm
  g+=`<path d="${upper}L${F(ix)} ${F(ey-up*1.8)}L${F(ox)} ${F(ey-up*1.8)}Z" fill="#000" opacity=".3" filter="url(#b1${uid})"/><ellipse cx="${F(ix)}" cy="${F(iy)}" rx="1.9" ry="1.5" fill="#c9645e" opacity=".5"/></g>`;
  // lash line, a faint waterline, and lashes
  g+=`<path d="${upper}" stroke="#15100d" stroke-width="${fl}" fill="none" stroke-linecap="round"/><path d="M${F(ox-sd*.4)} ${F(oy+.3)}Q${F(ox+sd*2.6)} ${F(oy-1.2)} ${F(ox+sd*3.4)} ${F(oy-2.3)}" stroke="#15100d" stroke-width="${fem?1.1:.7}" fill="none" stroke-linecap="round" opacity="${fem?.9:.45}"/>`;
  g+=`<path d="M${F(ix)} ${F(iy)}C${F(ix+sd*hw*.5)} ${F(ey+lo*1.5)} ${F(ox-sd*hw*.45)} ${F(ey+lo*1.5)} ${F(ox)} ${F(oy)}" stroke="${dk}" stroke-opacity=".5" stroke-width=".8" fill="none"/>`;
  if(fem&&!lite)g+=`<g stroke="#15100d" stroke-width=".7" stroke-linecap="round" fill="none">${[.4,.6,.8].map((u,i)=>{const px=ox+(ix-ox)*u,py=ey-up*1.28*Math.sin(u*3.14159)*.92+oy*(1-u)*0+(iy-oy)*u*.15+ (oy-ey)*(1-u)*.3;return`<path d="M${F(px)} ${F(py)}q${F(-sd*.6)} ${F(-2.6)} ${F(-sd*(.2+i*.25))} ${F(-3.6)}"/>`}).join("")}</g>`;
  return g};
 s+=eye(ex[0],-1)+eye(ex[1],1);
 // ---- brows: strands over a soft base
 {const bk=a.brows,bw=[1,1.1,1,1.55,.7][bk]*(fem?.85:mas?1.15:1),bc=lkBlend(hc,"#000000",.18),arch=[3.2,1.2,5.8,2.6,3.6][bk],by=ey-16-(bk==2?1:0),len=[1,1,1,1.05,.95][bk];
  for(const sd of[-1,1]){const x=100+sd*sp,xi=x-sd*(hw0+.5),xo=x+sd*(hw0+5.5*len),yi=by+2.6,yo=by+3.8,xm=x+sd*2,ym=by-arch,hairs=[],N=lite?12:22;
   const bz=u=>{const a1=(1-u)*(1-u),b1=2*u*(1-u),c1=u*u;return[a1*xi+b1*xm+c1*xo,a1*yi+b1*ym+c1*yo]};
   const base=`M${F(xi)} ${F(yi)}Q${F(xm)} ${F(ym)} ${F(xo)} ${F(yo)}`;
   for(let i=0;i<N;i++){const u=i/(N-1),[px,py]=bz(u),px2=px+(sr()-.5)*1.4,py2=py+(sr()-.5)*bw*2.4,ang=(-.5+u*.9+(sr()-.5)*.3)*(-sd)*0+( -.55+u*.95),dx=sd*Math.cos(ang)*(3.6+sr()*2.2),dy=Math.sin(ang)*(3.6+sr()*2.2)*.55;
    hairs.push(`<path d="M${F(px2)} ${F(py2+bw*.8)}l${F(dx)} ${F(dy)}" stroke="${bc}" stroke-opacity="${(.55+sr()*.4).toFixed(2)}" stroke-width="${(.7+sr()*.55*bw).toFixed(2)}" stroke-linecap="round" fill="none"/>`)}
   s+=`<path d="${base}" stroke="${bc}" stroke-opacity=".34" stroke-width="${(2.2*bw).toFixed(1)}" fill="none" stroke-linecap="round" filter="url(#b1${uid})"/><g>${hairs.join("")}</g>`}}
 // ---- hair in front: a mask holds the shape; strands, curls and sheen are drawn inside it
 {const R=H.front,tx=hv==5||hv==6||hv==15?"curl":hv==9||hv==11?"wave":"str";
  s+=`<g${roughOn}>${R}</g>`;
  if(hv>0){let st="";const N=lite?14:hv==3||hv==12?60:hv==6?0:46,cx0=100-w*.16,cy0=t+2;
   if(tx=="curl"){const n=lite?10:hv==6?70:34;for(let i=0;i<n;i++){const an=-.15*3.1416+sr()*1.3*3.1416,rr=hv==6?20+sr()*68:18+sr()*60,x=cx0+Math.cos(an+3.14)*rr*(1+w/80),y=cy0+34-Math.sin(an)*rr*.7+sr()*8,r2=3+sr()*3.4;st+=`<circle cx="${F(x)}" cy="${F(y)}" r="${F(r2)}" fill="none" stroke="${i%3?hh:"#000"}" stroke-opacity="${i%3?.28:.2}" stroke-width="1.3"/>`}}
   else for(let i=0;i<N;i++){const an=3.1416*(.04+sr()*.92),r1=6+sr()*14,r2=hv==8||hv==9||hv==14||hv==7?52+sr()*80:hv==3||hv==12?46+sr()*20:46+sr()*30,ox=cx0+Math.cos(an)*r1,oy=cy0+22-Math.sin(an)*r1*.5,ex2=cx0+Math.cos(an)*r2*(1+(hv==8?.15:0))*(w/46)*(an>1.57?1:1),ey2=oy+Math.sin(an)*0+(sr()*.4+.3)*r2*(tx=="wave"?.9:.8),mx=(ox+ex2)/2+(tx=="wave"?Math.sin(i)*3:0),my2=oy-6-sr()*8;st+=`<path d="M${F(ox)} ${F(oy)}Q${F(mx)} ${F(my2)} ${F(ex2)} ${F(ey2)}" stroke="${sr()<.5?hh:"#000"}" stroke-opacity="${(.14+sr()*.2).toFixed(2)}" stroke-width="${(.5+sr()*.7).toFixed(2)}" fill="none"/>`}
   s+=`<g mask="url(#hm${uid})"><g>${st}</g><ellipse cx="${F(100-w*.3)}" cy="${t+8}" rx="${F(w*.62)}" ry="10" fill="#fff" opacity="${grey>.6?.2:.28}" filter="url(#b5${uid})"/>${(hv==3||hv==12)&&!lite?`<rect width="200" height="240" filter="url(#st${uid})" opacity=".35"/>`:""}</g>`}
  if(hv==0&&age>45&&a.g!=0)s+=`<path d="M${100-w+2} 88Q${100-w} 68 ${100-w*.62} 60M${100+w-2} 88Q${100+w} 68 ${100+w*.62} 60" stroke="${hc}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".5"${roughOn}/>`}
 // ---- glasses
 const gl=a.glasses;
 if(gl){const gw=gl==1?12.4:14.5,gh=gl==1?12.4:10.4,fr=gl==3?"#7a6742":"#1d242e",rr=gl==1?gh:3;
  const lens=ex.map(x=>gl==1?`<circle cx="${F(x)}" cy="${ey}" r="${gw}"/>`:`<rect x="${F(x-gw)}" y="${F(ey-gh)}" width="${gw*2}" height="${gh*2-(gl==3?0:0)}" rx="${rr}"/>`);
  s+=`<g fill="${P=="D"?"rgba(200,225,250,.05)":"rgba(200,225,250,.045)"}" stroke="${fr}" stroke-width="${gl==3?1.3:1.6}">${lens.join("")}<path d="M${F(ex[0]+gw)} ${ey-1}Q100 ${ey-4} ${F(ex[1]-gw)} ${ey-1}" fill="none"/><path d="M${F(ex[0]-gw)} ${ey-1}L${F(100-w-3)} ${ey-3}M${F(ex[1]+gw)} ${ey-1}L${F(100+w+3)} ${ey-3}" fill="none"/></g>`;
  s+=`<g fill="#fff" opacity=".12">${ex.map(x=>`<path d="M${F(x-gw*.55)} ${F(ey-gh*.7)}l${F(gw*.5)} 0l${F(-gw*.4)} ${F(gh*1.1)}h${F(-gw*.3)}z"/>`).join("")}</g>`}
 // ---- finish: depth-of-field vignette, fine film grain, and a thin edge
 s+=`<rect width="200" height="240" fill="url(#vg${uid})"/>`;
 if(!lite)s+=`<rect width="200" height="240" filter="url(#gr${uid})" opacity=".05"/>`;
 s+=`<rect width="200" height="240" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="10"/>`;
 const h=Math.round(sz*1.2);
 return`<svg class="pt ${o.cls||""}" width="${sz}" height="${h}" viewBox="24 14 152 188" role="img" aria-label="${esc(o.nm?"Portrait of "+o.nm:"Portrait")}">${s}</svg>`}
