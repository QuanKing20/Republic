"use strict";
// Appearance data still drives matching and remains part of saved careers.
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
// All portrait sizes share one non-figurative fallback. No mutable game state or per-ID cache.
function portraitSeal({nm,sz,cls}={}){
 const name=typeof nm==="string"?nm.trim():"", words=name.match(/[\p{L}\p{N}]+/gu)||[];
 const letters=words.length>1?[words[0],words[words.length-1]]:words;
 const mark=letters.map(w=>Array.from(w.toUpperCase())[0]).join("")||"★";
 const width=lkClamp(Math.round(Number(sz)||64),1,1024);
 return `<svg class="pt portrait-seal ${esc(cls||"")}" data-portrait-kind="monogram" role="img" aria-label="${esc(name?"Initials for "+name:"Portrait unavailable")}" width="${width}" height="${Math.round(width*1.2)}" viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg">
 <rect width="100" height="120" rx="6" fill="#132131"/>
 <circle cx="50" cy="60" r="44" fill="#213449" stroke="#bb9760" stroke-width="3"/>
 <circle cx="50" cy="60" r="38" fill="none" stroke="#977f58"/>
 <path d="M43 35h14M43 85h14" stroke="#e1bb7c" stroke-width="2"/>
 <text x="50" y="72" text-anchor="middle" fill="#ffe4ae" font-family="Georgia,serif" font-size="34" font-weight="bold">${esc(mark)}</text></svg>`
}
const lkCache=new Map();
function lookOf(m){if(m.P&&m.app)return m.app;if(m.ap2)return m.ap2;const id=m.id||0,k=id+(isF(m)?"f":"m");let a=lkCache.get(k);if(!a){a=lkRand(id*7+13,isF(m)?0:2);lkCache.set(k,a)}return a}
function ageFor(m){if(m.agx!=null)return m.agx;if(m.P&&m.age0!=null)return m.age0+Math.floor(((G&&G.n&&G.n.q)||0)/4);return ageOf(m)}
function portraitSvg(m,sz,cls){
 const pi=typeof pfImg==="function"?pfImg(m,sz,cls):null;
 return pi||portraitSeal({nm:m&&m.nm,sz,cls})
}
