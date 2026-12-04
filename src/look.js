"use strict";
// Milestone 12: appearance model and portrait renderer. Every person (player and NPC) is an `app` object; portraits are layered SVG with shaded
// skin, hair highlights, aging and clothing. The player's `app` is chosen in character creation and saved with the career; NPCs derive one from their id.
const LK={
 skin:[["#f7e0cd","#e4bb9d","#c99677"],["#f1cfb1","#dba982","#bd8660"],["#e3b690","#c98f66","#a76e48"],["#cf9a6c","#b0784c","#8d5c36"],["#a9754c","#8a5834","#6a3f22"],["#80523a","#653c27","#4a2a19"],["#5e3c29","#472a1b","#321c11"],["#432a1c","#321e13","#22140c"]],
 hair:[["#1a1512","#3a302a","Black"],["#2e2018","#54402f","Dark brown"],["#4a3022","#77543a","Brown"],["#6b4428","#9a6a40","Chestnut"],["#7b3a22","#b05a35","Auburn"],["#a5532b","#d4824a","Ginger"],["#bf9a52","#e6cb86","Blonde"],["#d9c58a","#f2e6b8","Light blonde"],["#8f9195","#bfc2c6","Gray"],["#dfe0e2","#ffffff","White"]],
 eye:[["#5a3a22","Brown"],["#2a1b12","Dark"],["#7a6030","Hazel"],["#3f7a50","Green"],["#4a7aa8","Blue"],["#7a8794","Gray"]],
 cloth:[["#1f2c4a","Navy"],["#2b2f38","Charcoal"],["#15171c","Black"],["#5a1f2a","Burgundy"],["#1f3f33","Forest"],["#8a735a","Tan"],["#6b7280","Slate"],["#2f5d9e","Blue"],["#a8392f","Red"],["#d8cdb2","Cream"]],
 faces:["Oval","Round","Square","Long","Heart"],eyes:["Almond","Round","Narrow","Wide","Hooded"],brows:["Soft","Straight","Arched","Thick","Thin"],noses:["Narrow","Medium","Broad"],mouths:["Neutral","Warm smile","Serious"],
 hairs:["Bald","Crop","Side part","Buzz cut","Slicked back","Curls","Afro","Bob","Long straight","Long waves","Updo","Ponytail","Short fade","Pixie cut","Shoulder layers","Locs"],
 facial:["Clean-shaven","Stubble","Moustache","Goatee","Short beard","Full beard"],
 clothes:["Suit and tie","Blazer and blouse","Cardigan","Open collar","Vest","Turtleneck"],glasses:["None","Round","Rectangular","Half-rim"],accs:["None","Flag pin","Pearls","Earrings","Ribbon"],
 bgs:["Navy","Capitol","Flag","Library","Sage"],gender:["Feminine","Neutral","Masculine"]
};
// Starting looks for each presentation. Choosing one sets hair, facial hair, clothing, accessory, brows, expression and face shape; skin, eyes and
// hair color are left alone, and every feature can still be changed afterwards.
LK.presets=[
 [{n:"Polished",hair:7,facial:0,cloth:1,acc:2,brows:0,mouth:1,face:4,glasses:0},{n:"Natural",hair:5,facial:0,cloth:1,acc:3,brows:1,mouth:1,face:0,glasses:0},{n:"Executive",hair:10,facial:0,cloth:1,acc:1,brows:2,mouth:0,face:1,glasses:2},{n:"Classic",hair:9,facial:0,cloth:2,acc:3,brows:0,mouth:1,face:4,glasses:0}],
 [{n:"Modern",hair:1,facial:0,cloth:3,acc:0,brows:1,mouth:0,face:0,glasses:0},{n:"Soft",hair:2,facial:0,cloth:2,acc:0,brows:0,mouth:1,face:1,glasses:0},{n:"Sharp",hair:3,facial:0,cloth:4,acc:1,brows:2,mouth:0,face:2,glasses:3},{n:"Relaxed",hair:5,facial:0,cloth:5,acc:0,brows:1,mouth:1,face:0,glasses:1}],
 [{n:"Traditional",hair:2,facial:0,cloth:0,acc:1,brows:3,mouth:2,face:2,glasses:0},{n:"Rugged",hair:1,facial:4,cloth:3,acc:0,brows:3,mouth:0,face:2,glasses:0},{n:"Statesman",hair:4,facial:0,cloth:0,acc:0,brows:1,mouth:2,face:0,glasses:3},{n:"Casual",hair:5,facial:1,cloth:5,acc:0,brows:1,mouth:1,face:1,glasses:0}]];
const lkBlend=(a,b,t)=>{const h=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),A=h(a),B=h(b);return"#"+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,"0")).join("")};
const lkClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function lkRand(seed,g){const r=k=>hs(seed,k+200),n=(k,m)=>Math.floor(r(k)*m),gd=g!=null?g:(r(1)<.5?0:2),tone=r(2),sk=tone<.34?n(3,3):tone<.62?2+n(3,2):tone<.84?3+n(3,3):5+n(3,3),
 hb=r(4),hairC=hb<.28?0:hb<.55?1+n(5,2):hb<.78?3+n(5,2):hb<.9?5+n(5,2):2;
 return{g:gd,sk,face:n(6,5),eyes:n(7,5),eyeC:r(8)<.5?n(9,2):n(9,6),brows:n(10,5),nose:n(11,3),mouth:n(12,3),hair:gd==0?[1,2,2,4,5,7,7,8,9,10,11][n(13,11)]:gd==1?[1,2,4,5,7,8,9][n(13,7)]:[1,1,2,2,3,4,4,5,6,0][n(13,10)],hairC,facial:gd==2&&r(14)<.34?1+n(15,5):0,
  cloth:gd==0?[1,1,2,5,1][n(16,5)]:[0,0,0,3,4,5][n(16,6)],clothC:[0,1,2,3,4,6,7][n(17,7)],glasses:r(18)<.28?1+n(19,3):0,acc:gd==0&&r(20)<.5?[2,3,1,4][n(21,4)]:r(22)<.2?1:0,bg:n(23,5),gr:+r(24).toFixed(2),age:40}}
const lkFace=s=>[{w:46,jw:40,cw:15,t:46,y:164,d:6},{w:52,jw:49,cw:25,t:50,y:158,d:3},{w:50,jw:49,cw:31,t:48,y:160,d:-1},{w:42,jw:37,cw:15,t:42,y:172,d:6},{w:48,jw:34,cw:10,t:46,y:168,d:6}][s%5];
// Gradient ids must be unique per rendered face: two faces on one page (or one person at two ages) sharing ids would borrow each other's colors.
const lkHash=t=>{let h=5381;for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))>>>0;return h.toString(36)};
function lkSvgFlat(a,o={}){a=Object.assign({},lkRand(1),a||{});const age=lkClamp(o.age||a.age||40,21,95),sz=o.sz||64,uid="k"+lkHash(JSON.stringify([a,Math.round(age),o.p])),S=LK.skin[a.sk%8],f=lkFace(a.face),fem=a.g==0,mas=a.g==2,
  grey=lkClamp((age-46)/32+(a.gr-.5)*.35,0,1),hc0=LK.hair[a.hairC%10],hc=a.hairC>=8?hc0[0]:lkBlend(hc0[0],"#a9acb0",grey*.95),hh=a.hairC>=8?hc0[1]:lkBlend(hc0[1],"#e6e8ea",grey*.95),
  cc=LK.cloth[a.clothC%10][0],cd=lkBlend(cc,"#000000",.35),ec=LK.eye[a.eyeC%6][0],P=o.p,tie=P=="D"?"#2f5d9e":P=="R"?"#b13a30":"#8a7a4a",
  w=f.w*(fem?.93:mas?1.04:1),jw=f.jw*(fem?.88:mas?1.1:1),cw=f.cw*(fem?.85:mas?1.1:1),t=f.t,cy=f.y,cdp=f.d,cx=100,sh=lkBlend(S[2],"#000000",.0);
 const facePath=`M100 ${t}C${100+w*.62} ${t} ${100+w} ${t+24} ${100+w} 106C${100+w} 128 ${100+jw} ${cy-20} ${100+cw} ${cy-5}Q100 ${cy+cdp+3} ${100-cw} ${cy-5}C${100-jw} ${cy-20} ${100-w} 128 ${100-w} 106C${100-w} ${t+24} ${100-w*.62} ${t} 100 ${t}Z`;
 const bgs=[["#27365a","#101828"],["#3a4a6e","#1b2438"],["#5a2a30","#1c1417"],["#4d3b2a","#1d1812"],["#3d5649","#18231f"]][a.bg%5];
 let s=`<defs><linearGradient id="bg${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bgs[0]}"/><stop offset="1" stop-color="${bgs[1]}"/></linearGradient><radialGradient id="fc${uid}" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="${S[0]}"/><stop offset=".65" stop-color="${S[1]}"/><stop offset="1" stop-color="${S[2]}"/></radialGradient><radialGradient id="ew${uid}" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#f7f3ec"/><stop offset=".7" stop-color="#e6dfd5"/><stop offset="1" stop-color="#bdb2a6"/></radialGradient><linearGradient id="lt${uid}" x1="0" y1=".1" x2="1" y2=".9"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient><linearGradient id="sh${uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient><radialGradient id="vg${uid}" cx=".5" cy=".42" r=".72"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient><radialGradient id="gl${uid}" cx=".5" cy=".38" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="hr${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hh}"/><stop offset=".5" stop-color="${hc}"/><stop offset="1" stop-color="${lkBlend(hc,"#000000",.3)}"/></linearGradient><linearGradient id="cl${uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${lkBlend(cc,"#ffffff",.12)}"/><stop offset=".5" stop-color="${cc}"/><stop offset="1" stop-color="${cd}"/></linearGradient><clipPath id="cf${uid}"><path d="${facePath}"/></clipPath></defs>`;
 s+=`<rect width="200" height="240" fill="url(#bg${uid})"/>`;
 if(a.bg==1)s+=`<g opacity=".22" fill="#c9a24e"><rect x="14" y="30" width="6" height="140"/><rect x="30" y="30" width="6" height="140"/><rect x="164" y="30" width="6" height="140"/><rect x="180" y="30" width="6" height="140"/><path d="M8 24h184l-8 10H16z"/></g>`;
 if(a.bg==2)s+=`<g opacity=".13">${[0,1,2,3,4,5,6].map(i=>`<rect x="0" y="${i*34}" width="200" height="17" fill="${i%2?"#e9e4d6":"#a8392f"}"/>`).join("")}<rect width="86" height="120" fill="#27365a"/></g>`;
 if(a.bg==3)s+=`<g opacity=".16">${[0,1,2].map(i=>`<rect x="0" y="${30+i*54}" width="200" height="5" fill="#c9a24e"/>${Array.from({length:9},(_,j)=>`<rect x="${6+j*22}" y="${8+i*54}" width="${10+(j*7+i*3)%8}" height="${22}" fill="${["#7a2b2b","#2b4a7a","#2b5a3a","#6a5a2b"][(i+j)%4]}"/>`).join("")}`).join("")}</g>`;
 s+=`<ellipse cx="100" cy="96" rx="96" ry="104" fill="url(#gl${uid})"/><rect width="200" height="240" fill="url(#vg${uid})"/>`;
 // ---- hair, back layer
 const hv=a.hair,back=[""
  ,"","","","","",`<circle cx="100" cy="92" r="66" fill="url(#hr${uid})"/>`,
  `<path d="M${100-w-8} 118C${100-w-12} 60 ${100-w+4} ${t-8} 100 ${t-10}C${100+w-4} ${t-8} ${100+w+12} 60 ${100+w+8} 118C${100+w+6} 150 ${100+w-6} 160 ${100+w-14} 162L${100-w+14} 162C${100-w-6} 160 ${100-w-6} 150 ${100-w-8} 118Z" fill="url(#hr${uid})"/>`,
  `<path d="M${100-w-10} 214C${100-w-16} 140 ${100-w-12} 60 100 ${t-10}C${100+w+12} 60 ${100+w+16} 140 ${100+w+10} 214Z" fill="url(#hr${uid})"/>`,
  `<path d="M${100-w-12} 196C${100-w-18} 130 ${100-w-8} 60 100 ${t-12}C${100+w+8} 60 ${100+w+18} 130 ${100+w+12} 196Q${100+w} 210 ${100+w-10} 198Q${100+w-14} 170 ${100+w-8} 150L${100-w+8} 150Q${100-w+14} 170 ${100-w+10} 198Q${100-w} 210 ${100-w-12} 196Z" fill="url(#hr${uid})"/>`,
  `<circle cx="100" cy="${t-18}" r="19" fill="url(#hr${uid})"/>`,
  `<path d="M${100+w-4} 80Q${100+w+22} 100 ${100+w+10} 170Q${100+w+2} 140 ${100+w-10} 110Z" fill="url(#hr${uid})"/>`][hv]||"";
 s+=back;
 // ---- neck and clothing
 const nw=fem?15:mas?20:17.5;
 s+=`<path d="M${100-nw} 140V196H${100+nw}V140Z" fill="${S[1]}"/><path d="M${100-nw} 140V196H${100+nw}V140Z" fill="url(#sh${uid})" opacity=".7"/><ellipse cx="100" cy="${cy+8}" rx="${nw+3}" ry="15" fill="#000" opacity=".3"/><path d="M${100-nw} 150Q100 ${176+(mas?4:0)} ${100+nw} 150V170Q100 190 ${100-nw} 170Z" fill="${S[2]}" opacity=".55"/>`;
 const sho=mas?1.06:fem?.92:1,L=100-96*sho,R=100+96*sho,cl=a.cloth;
 s+=`<path d="M${L} 240C${L+2} 200 ${L+30} 184 ${100-nw-8} 180L${100+nw+8} 180C${R-30} 184 ${R-2} 200 ${R} 240Z" fill="url(#cl${uid})"/><path d="M${L} 240C${L+2} 200 ${L+30} 184 ${100-nw-8} 180L${100+nw+8} 180C${R-30} 184 ${R-2} 200 ${R} 240Z" fill="url(#sh${uid})"/><path d="M${100-nw-8} 180Q100 ${188+(mas?3:0)} ${100+nw+8} 180" fill="none" stroke="#000" stroke-width="3" opacity=".25"/>`;
 const sk2=S[1];
 if(cl==0||cl==4||cl==3||cl==1){ // shirt/collar V
  const shirt=cl==1?lkBlend(S[1],"#ffffff",0):"#eef0f3",vw=cl==3?20:cl==1?26:17;
  if(cl==1)s+=`<path d="M${100-vw} 182L100 ${214}L${100+vw} 182Z" fill="${S[1]}"/><path d="M${100-vw} 182L100 214L${100+vw} 182" fill="none" stroke="${S[2]}" stroke-width="1" opacity=".7"/>`;
  else s+=`<path d="M${100-vw} 182L100 ${cl==3?208:206}L${100+vw} 182Z" fill="${shirt}"/><path d="M${100-vw} 182L${100-3} 196L${100-vw-10} 198Z M${100+vw} 182L${100+3} 196L${100+vw+10} 198Z" fill="#dfe3e8"/>`;
  if(cl==0)s+=`<path d="M96 186h8l3 8-7 28-7-28z" fill="${tie}"/><path d="M93 186h14l-3 6h-8z" fill="${lkBlend(tie,"#000000",.25)}"/>`;
  if(cl==4)s+=`<path d="M${100-vw-6} 184L100 232L${100+vw+6} 184L${100+vw+30} 240H${100-vw-30}Z" fill="${lkBlend(cc,"#000000",.2)}"/><path d="M${100-vw+4} 192L100 214L${100+vw-4} 192" fill="none" stroke="#000" opacity=".25"/>`;
  if(cl==0||cl==1||cl==3)s+=`<path d="M${100-vw-2} 182L${100-vw-18} 240H${100-4}L${100-4} 214Z M${100+vw+2} 182L${100+vw+18} 240H${100+4}L${100+4} 214Z" fill="${lkBlend(cc,"#000000",.18)}" opacity=".55"/>`;
 }
 if(cl==2)s+=`<path d="M${100-26} 182Q100 214 ${100+26} 182L${100+30} 240H${100-30}Z" fill="${lkBlend(cc,"#ffffff",.18)}"/><path d="M100 200V240" stroke="#000" opacity=".2"/>${[206,220,234].map(y=>`<circle cx="100" cy="${y}" r="2" fill="#e6c878"/>`).join("")}`;
 if(cl==5)s+=`<path d="M${100-nw-6} 176Q100 192 ${100+nw+6} 176V198Q100 210 ${100-nw-6} 198Z" fill="${lkBlend(cc,"#ffffff",.1)}"/>`;
 // accessories on clothes
 if(a.acc==1)s+=`<g transform="translate(${100+34} 206)"><rect x="-6" y="-4" width="12" height="8" fill="#e9e4d6"/><rect x="-6" y="-4" width="12" height="2.6" fill="#a8392f"/><rect x="-6" y="1.4" width="12" height="2.6" fill="#a8392f"/><rect x="-6" y="-4" width="5" height="4.6" fill="#27365a"/></g>`;
 if(a.acc==2)s+=`<path d="M${100-nw-2} 180Q100 ${206} ${100+nw+2} 180" fill="none" stroke="#f1ece0" stroke-width="3.5" stroke-dasharray="1 3.6" stroke-linecap="round"/>`;
 if(a.acc==4)s+=`<g transform="translate(${100+30} 204)"><path d="M0 0l-5 12M0 0l5 12" stroke="${tie}" stroke-width="3.6" fill="none"/><circle r="4" fill="${tie}"/></g>`;
 // ---- ears, face
 const ey=fem?104:103,earY=108,sp0=w*.43;
 s+=`<ellipse cx="${100-w-1}" cy="${earY}" rx="6" ry="11" fill="${S[1]}"/><ellipse cx="${100+w+1}" cy="${earY}" rx="6" ry="11" fill="${S[1]}"/>`;
 if(a.acc==3)s+=`<circle cx="${100-w-1}" cy="${earY+13}" r="3.2" fill="#e6c878"/><circle cx="${100+w+1}" cy="${earY+13}" r="3.2" fill="#e6c878"/>`;
 s+=`<path d="${facePath}" fill="url(#fc${uid})"/><g clip-path="url(#cf${uid})"><rect x="0" y="0" width="200" height="240" fill="url(#lt${uid})"/><ellipse cx="${100-w*.18}" cy="${t+26}" rx="${w*.5}" ry="12" fill="#fff" opacity=".07"/><ellipse cx="${100-w*.5}" cy="${ey+14}" rx="10" ry="6" fill="#fff" opacity=".06"/><ellipse cx="${100-sp0}" cy="${ey-3}" rx="14" ry="7" fill="${S[2]}" opacity=".2"/><ellipse cx="${100+sp0}" cy="${ey-3}" rx="14" ry="7" fill="${S[2]}" opacity=".26"/><path d="M${100-3} ${ey-8}L${100-3.5} ${ey+22}" stroke="#fff" stroke-width="3" opacity=".07" stroke-linecap="round"/><path d="M${100+w-6} 78Q${100+w+2} 120 ${100+jw-4} ${cy-12}" stroke="#000" stroke-width="7" opacity=".1" fill="none"/></g>`;
 s+=`<g clip-path="url(#cf${uid})"><ellipse cx="100" cy="${cy+4}" rx="${cw+14}" ry="14" fill="${S[2]}" opacity=".35"/><path d="M${100+w-10} 70Q${100+w+4} 110 ${100+jw-6} ${cy-14}L${100+w+10} ${cy}L${100+w+10} 60Z" fill="${S[2]}" opacity=".28"/><ellipse cx="${100-w*.45}" cy="${ey+17}" rx="11" ry="7" fill="#e8756a" opacity="${fem?.16:.08}"/><ellipse cx="${100+w*.45}" cy="${ey+17}" rx="11" ry="7" fill="#e8756a" opacity="${fem?.16:.08}"/></g>`;
 // ---- wrinkles with age
 const wr=lkClamp((age-47)/42,0,1);
 if(wr>.02)s+=`<g stroke="${S[2]}" stroke-width="1.2" fill="none" opacity="${(.2+.5*wr).toFixed(2)}" stroke-linecap="round"><path d="M${100-w*.62} 66Q100 ${61-wr*2} ${100+w*.62} 66"/>${wr>.25?`<path d="M${100-w*.55} 72Q100 ${69-wr*2} ${100+w*.55} 72"/>`:""}<path d="M${100-w*.72} ${ey+8}q-5 5-3 12M${100+w*.72} ${ey+8}q5 5 3 12"/>${wr>.4?`<path d="M${100-18} ${ey+30}q-4 12 2 24M${100+18} ${ey+30}q4 12-2 24"/>`:""}</g>`;

 // deeper aging: under-eye bags, nasolabial folds, jowls, a third forehead line and neck creases
 if(wr>.22){const o2=(.18+.5*wr).toFixed(2);s+=`<g fill="none" stroke="${S[2]}" stroke-linecap="round" opacity="${o2}"><path d="M${100-w*.43-9} ${ey+9}q9 5 18 0M${100+w*.43-9} ${ey+9}q9 5 18 0" stroke-width="1"/><path d="M${100-21} ${ey+24}q-5 11-3 22M${100+21} ${ey+24}q5 11 3 22" stroke-width="1.5"/>${wr>.4?`<path d="M${100-w*.5} 79Q100 ${76-wr*2} ${100+w*.5} 79" stroke-width="1"/><path d="M${100-nw} 162Q100 168 ${100+nw} 162" stroke-width="1.2"/>`:""}</g><path d="M${100-jw+3} ${cy-18}Q${100-cw-6} ${cy+2} ${100-cw+2} ${cy+3}M${100+jw-3} ${cy-18}Q${100+cw+6} ${cy+2} ${100+cw-2} ${cy+3}" fill="none" stroke="${S[2]}" stroke-width="2.4" opacity="${(wr*.45).toFixed(2)}" stroke-linecap="round"/>`}
 // ---- nose, mouth
 const nz=[8,10.5,14][a.nose%3];
 s+=`<path d="M${100-2.2} ${ey+4}Q${100-3} ${ey+20} ${100-nz*.55} ${ey+26}Q100 ${ey+31} ${100+nz*.55} ${ey+26}Q${100+3} ${ey+20} ${100+2.2} ${ey+4}" fill="none" stroke="${S[2]}" stroke-width="2.4" stroke-linecap="round" opacity=".62"/><path d="M${100-nz*.5} ${ey+27}Q100 ${ey+31} ${100+nz*.5} ${ey+27}" stroke="${lkBlend(S[2],"#000000",.3)}" stroke-width="1.6" fill="none" opacity=".5" stroke-linecap="round"/>`;
 const my=ey+44+(cy>166?3:0),sm=[0,5,-1.5][a.mouth%3],lipC=fem?"#b4585a":lkBlend(S[2],"#7a3030",.35),mw=fem?15:16;
 s+=`<path d="M${100-mw} ${my}Q100 ${my+sm+2} ${100+mw} ${my}Q100 ${my+7+sm*.4+(fem?2:0)} ${100-mw} ${my}Z" fill="${lipC}"/><path d="M${100-mw} ${my}Q100 ${my+sm+2} ${100+mw} ${my}" stroke="${lkBlend(lipC,"#000000",.4)}" stroke-width="1.3" fill="none" stroke-linecap="round"/>${sm>2?`<path d="M${100-mw+2} ${my+5}Q100 ${my+12} ${100+mw-2} ${my+5}" fill="#fff" opacity=".9" transform="translate(0 -2.5) scale(1 .5) translate(0 ${my*1.0})"/>`:""}`;
 // ---- eyes
 const sp=w*.43,ex=[100-sp,100+sp],es=[[1.12,1.12],[1.04,1.32],[1.17,.82],[1.22,1.26],[1.17,.95]][a.eyes%5],lw=fem?1:.9;
 const eye=(x,sd)=>{const hw=10.4*es[0],up=7.4*es[1],lo=4.6*es[1],ir=Math.min(4.4,3.5*Math.min(1.15,es[1]+.15)),id="ey"+uid+(sd>0?1:0),ep=`M${x-hw} ${ey}Q${x} ${ey-up*1.7} ${x+hw} ${ey}Q${x} ${ey+lo*1.5} ${x-hw} ${ey}Z`,ld=lkBlend(hc,"#000000",.55);return`<g><clipPath id="${id}"><path d="${ep}"/></clipPath><path d="${ep}" fill="url(#ew${uid})"/><g clip-path="url(#${id})"><circle cx="${x+sd*-.3}" cy="${ey-.4}" r="${ir}" fill="${ec}"/><circle cx="${x+sd*-.3}" cy="${ey-.4}" r="${ir}" fill="none" stroke="${lkBlend(ec,"#000000",.55)}" stroke-width="1"/><circle cx="${x+sd*-.3}" cy="${ey-.4}" r="${ir*.55}" fill="${lkBlend(ec,"#000000",.25)}" opacity=".6"/><circle cx="${x+sd*-.3}" cy="${ey-.4}" r="${ir*.38}" fill="#0b0908"/><circle cx="${x-1.2}" cy="${ey-1.9}" r=".95" fill="#fff" opacity=".85"/><rect x="${x-hw}" y="${ey-up*1.7}" width="${hw*2}" height="${up*.9}" fill="#000" opacity=".26"/></g><path d="M${x-hw} ${ey}Q${x} ${ey-up*1.7} ${x+hw} ${ey}" fill="none" stroke="${ld}" stroke-width="${fem?1.9:1.5}" stroke-linecap="round"/><path d="M${x-hw+1} ${ey+.6}Q${x} ${ey+lo*1.5} ${x+hw-1} ${ey+.6}" fill="none" stroke="${S[2]}" stroke-width=".9" opacity=".55" stroke-linecap="round"/><path d="M${x-hw*.85} ${ey-up*1.05-2.2}Q${x} ${ey-up*1.7-4} ${x+hw*.85} ${ey-up*1.05-2.2}" fill="none" stroke="${S[2]}" stroke-width="1" opacity=".5" stroke-linecap="round"/>${fem?`<path d="M${x+sd*hw} ${ey}l${sd*3.2} -2.6" stroke="#17120f" stroke-width="1.4" stroke-linecap="round"/>`:""}</g>`};
 s+=eye(ex[0],-1)+eye(ex[1],1);
 // presentation cues: lashes, a heavier brow ridge and jaw shading
 if(fem||a.g==1){const lwd=fem?2.4:1.1;s+=[ex[0],ex[1]].map((x,i)=>`<path d="M${x-11*es[0]} ${ey}Q${x} ${ey-9*es[1]-1} ${x+11*es[0]} ${ey}" fill="none" stroke="#17120f" stroke-width="${lwd}" stroke-linecap="round"/>${fem?`<path d="M${i?x+11*es[0]:x-11*es[0]} ${ey}l${i?4:-4} -3" stroke="#17120f" stroke-width="1.6" stroke-linecap="round"/>`:""}`).join("")}
 if(mas)s+=`<path d="M${ex[0]-14} ${ey-10}Q100 ${ey-14} ${ex[1]+14} ${ey-10}" stroke="${S[2]}" stroke-width="5" opacity=".2" fill="none"/><path d="M${100-jw} ${cy-22}L${100-cw-4} ${cy-4}M${100+jw} ${cy-22}L${100+cw+4} ${cy-4}" stroke="${S[2]}" stroke-width="2" opacity=".3" stroke-linecap="round"/>`;
 // ---- brows
 const bw=fem?2.6:mas?3.8:3.2,by=ey-15-(a.brows==2?1:0),bc=lkBlend(hc,"#000000",.2),bk=a.brows;
 const brow=(x,sd)=>{const x0=x-12,x1=x+12,pk=[[0,-2,0],[0,0,0],[0,-5,1],[0,-2,0],[0,-2,0]][bk],th=(bk==3?bw*1.5:bk==4?bw*.5:bw)*.95,y0=by+(sd<0?2:0)+3,y1=by+(sd<0?0:2)+(bk==2?2:3),cx=x+sd*-3,cy2=by+pk[1]-1;return sd<0?`<path d="M${x0} ${y0}Q${cx} ${cy2} ${x1} ${y1}L${x1} ${y1+th}Q${cx} ${cy2+th*1.1} ${x0} ${y0}Z" fill="${bc}" opacity=".93"/>`:`<path d="M${x0} ${y0}Q${cx} ${cy2} ${x1} ${y1}Q${cx} ${cy2+th*1.1} ${x0} ${y0+th}Z" fill="${bc}" opacity=".93"/>`};
 s+=brow(ex[0],-1)+brow(ex[1],1);
 // ---- facial hair
 const fh=a.facial,fc=lkBlend(hc,"#000000",.1);
 if(fh==1)s+=`<g clip-path="url(#cf${uid})"><path d="M${100-w+4} 112Q${100-w+6} ${cy+6} 100 ${cy+8}Q${100+w-6} ${cy+6} ${100+w-4} 112L${100+w-12} 120Q100 ${my-8} ${100-w+12} 120Z" fill="${fc}" opacity=".3"/></g>`;
 if(fh==2||fh==3||fh==4||fh==5)s+=`<path d="M${100-17} ${my-4}Q${100-9} ${my-12} 100 ${my-8}Q${100+9} ${my-12} ${100+17} ${my-4}Q${100+9} ${my-3} 100 ${my-4}Q${100-9} ${my-3} ${100-17} ${my-4}Z" fill="${fc}"/>`;
 if(fh==3)s+=`<path d="M${100-9} ${my+8}Q100 ${my+4} ${100+9} ${my+8}Q${100+8} ${cy+4} 100 ${cy+6}Q${100-8} ${cy+4} ${100-9} ${my+8}Z" fill="${fc}"/>`;
 if(fh==4||fh==5){const d=fh==5?16:7;s+=`<g clip-path="url(#cf${uid})"><path d="M${100-w-2} 100Q${100-w+4} ${cy+d} 100 ${cy+d+4}Q${100+w-4} ${cy+d} ${100+w+2} 100L${100+w-8} 118Q${100+w-14} ${my-2} ${100+16} ${my-3}Q100 ${my-9} ${100-16} ${my-3}Q${100-w+14} ${my-2} ${100-w+8} 118Z" fill="${fc}"/></g>`;s+=`<path d="M${100-mw-1} ${my}Q100 ${my+sm+2} ${100+mw+1} ${my}" stroke="${lipC}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`}
 // ---- hair, front layer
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
 s+=front;
 if(hv>0&&hv!=3&&hv!=6){const hy2=hy,sg=[-.55,-.2,.2,.55].map(i=>`<path d="M${100+w*i*1.25} ${hy2+16}Q${100+w*i*.85} ${hy2+1} ${100+w*i*.35} ${hy2-6}"/>`).join(""),sd=hv==8||hv==9||hv==14?[-1,1].map(k=>`<path d="M${100+k*(w+3)} 104Q${100+k*(w+6)} 140 ${100+k*(w+4)} 166"/>`).join(""):"";s+=`<g fill="none" stroke="${hh}" stroke-width="1.4" stroke-linecap="round" opacity=".34">${sg}${sd}</g><path d="M${100-w+4} ${hy2+14}Q100 ${hy2+4} ${100+w-4} ${hy2+14}" fill="none" stroke="#000" stroke-width="5" opacity=".06"/>`}
 if(hv==0&&age>45&&a.g!=0)s+=`<path d="M${100-w+2} 86Q${100-w} 66 ${100-w*.6} 58M${100+w-2} 86Q${100+w} 66 ${100+w*.6} 58" stroke="${hc}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".55"/>`;
 // ---- glasses
 const gl=a.glasses;if(gl){const gx=[ex[0],ex[1]],gw=gl==1?13:15,gh=gl==1?13:10.5,fr=gl==3?"#6a5a3a":"#222a35";s+=`<g fill="rgba(180,210,240,.12)" stroke="${fr}" stroke-width="2.2">${gx.map(x=>gl==1?`<circle cx="${x}" cy="${ey}" r="${gw}"/>`:`<rect x="${x-gw}" y="${ey-gh+1}" width="${gw*2}" height="${gh*2-2}" rx="${gl==2?4:6}"${gl==3?` stroke-dasharray="${gw*2+gh} ${gw+gh*2}"`:""}/>`).join("")}</g><path d="M${ex[0]+gw} ${ey}Q100 ${ey-4} ${ex[1]-gw} ${ey}M${ex[0]-gw} ${ey-1}L${100-w-3} ${ey-3}M${ex[1]+gw} ${ey-1}L${100+w+3} ${ey-3}" stroke="${fr}" stroke-width="2" fill="none"/><path d="M${ex[0]-6} ${ey-6}l5 -2M${ex[1]-6} ${ey-6}l5 -2" stroke="#fff" stroke-width="1.4" opacity=".5" stroke-linecap="round"/>`}
 // soft vignette
 s+=`<rect width="200" height="240" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="10"/>`;
 const h=Math.round(sz*1.2);return`<svg class="pt ${o.cls||""}" width="${sz}" height="${h}" viewBox="24 14 152 188" role="img" aria-label="${esc(o.nm?"Portrait of "+o.nm:"Portrait")}">${s}</svg>`}
// ---- who looks like what: the player's chosen look, or a stable one derived from an NPC's id
// The flat vector renderer above is kept for reference and as a fallback; portraits are painted by paint.js.
function lkSvg(a,o){return typeof lkPaint=="function"?lkPaint(a,o):lkSvgFlat(a,o)}
const lkCache=new Map();
function lookOf(m){if(m.P&&m.app)return m.app;if(m.ap2)return m.ap2;const id=m.id||0,k=id+(isF(m)?"f":"m");let a=lkCache.get(k);if(!a){a=lkRand(id*7+13,isF(m)?0:2);lkCache.set(k,a)}return a}
function ageFor(m){if(m.agx!=null)return m.agx;if(m.P&&m.age0!=null)return m.age0+Math.floor(((G&&G.n&&G.n.q)||0)/4);return ageOf(m)}
const lkMem=new Map();
function portraitSvg(m,sz,cls){const pi=typeof pfImg=="function"?pfImg(m,sz,cls):null;if(pi)return pi;const a=lookOf(m),age=ageFor(m),key=[m.id||0,m.P?JSON.stringify(a):"",age,m.p,sz,cls].join("|");let v=lkMem.get(key);if(!v){v=lkSvg(a,{age,p:m.p,sz,cls,nm:m.nm});if(lkMem.size>600)lkMem.clear();lkMem.set(key,v)}return v}
