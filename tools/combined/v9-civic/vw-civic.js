// V9 civic overlay (Elections, Office, Press). Loaded after src/scenes.js; replaces sceneH for the campaign and press heroes only.
// Reads state without writing it, consumes no rnd(), creates no people.
(function(){
// Newsprint plate for the Press hero: three folded broadsheets with columns, a halftone plate and rules. Procedural, no binary asset;
// the news-room painting stays on election night, where a broadcast studio is the right setting.
function pressPlateH(){
 const page=(x,y,r,w,h,n)=>{let c="";for(let i=0;i<3;i++){const cx=x+14+i*((w-28)/3);for(let j=0;j<n;j++)c+=`<rect x="${cx.toFixed(1)}" y="${y+58+j*9}" width="${((w-28)/3-8-((j*7+i*5)%13)).toFixed(1)}" height="2.4" rx="1.2" fill="#6d6657"/>`}
  return `<g transform="rotate(${r} ${x+w/2} ${y+h/2})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e9e1cd" stroke="#9b845f" stroke-width="1.5"/><rect x="${x+14}" y="${y+12}" width="${w-28}" height="9" fill="#2a2a2a"/><rect x="${x+14}" y="${y+27}" width="${w-28}" height="1.5" fill="#6d6657"/><rect x="${x+14}" y="${y+34}" width="${(w-28)*.52}" height="14" fill="#8b8472"/><rect x="${x+14+(w-28)*.56}" y="${y+34}" width="${(w-28)*.44}" height="14" fill="#a79f8b"/>${c}</g>`};
 return `<svg class="press-plate" viewBox="0 0 640 220" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false"><defs><linearGradient id="ppg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16212e"/><stop offset="1" stop-color="#2b3947"/></linearGradient></defs><rect width="640" height="220" fill="url(#ppg)"/>${page(250,34,-7,170,186,12)}${page(350,18,3,180,196,13)}${page(462,40,9,160,180,11)}</svg>`}
function hqFactsH(){const v=(f,d)=>{try{return f()}catch(e){return d}};const fl=v(()=>filingOpen(),false),funds=v(()=>hqMoney(G.cash),"$"+Math.round(G.cash)+"k"),nid=v(()=>Math.round(pwNid())+"%","—"),slots=v(()=>G.cap,"—");
 const cell=(a,b,c)=>`<div><small>${a}</small><strong>${b}</strong>${c?`<span>${c}</span>`:""}</div>`;
 return `<dl class="hq-facts" aria-label="Campaign at a glance">${cell("Election cycle",NEXTY(),fl?"Filing open":"Filing closed")}${cell("Campaign funds",esc(funds),"Cash on hand")}${cell("Name recognition",esc(nid),"Among likely voters")}${cell("Schedule",esc(String(slots)),"Slots this quarter")}</dl>`}
const baseSceneH=sceneH;
sceneH=function(kind,kick,title,text,who,seed){
 const special=!!title&&(kind==="hq"||kind==="nation"||kind==="press");
 const folio=!special?"":kind==="hq"?hqFactsH():kind==="nation"?`<div class="hero-folio"><small>Union</small><strong>${Object.keys(G.S).length}</strong><span>States · ${esc(sn(G.home))} selected at home</span></div>`:kind==="press"?`<div class="hero-folio"><small>Current edition</small><strong>${esc(dt())}</strong><span>Domestic affairs</span></div>`:"";
 const art=kind==="press"&&title?pressPlateH():decorativeSceneH(kind);
 return `<header class="scene${special?" editorial-hero":""}" data-k="${kind}">${art}<div class="cap">${kind==="hq"&&who?`<div class="campaign-hero-portrait">${who}</div>`:""}<div class="scene-heading"><small>${kick}</small><h2>${title}</h2>${text?`<p>${text}</p>`:""}</div>${kind!=="hq"&&who?`<div class="who2">${who}</div>`:""}${folio}</div></header>`;
};
})();
