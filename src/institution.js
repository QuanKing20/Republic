"use strict";
// ============================================================================================================
// Institutional presentation kit (visual pass). Shared by the Executive, Nation, Economy, Energy and Press
// workspaces so the five read as one printed set: a masthead plate with the approved painted scene, a ruled
// "figure" for every chart, engraved instruments for single numbers and a small typographic scale for labels.
//
// Everything here is presentational and pure: it reads the arguments it is given, calls the approved scene
// loader, and returns markup. It never mutates G, never creates people, never consumes rnd() and never moves a
// simulation value. Callers pass already-formatted values, so the same number cannot be rounded two ways.
// ============================================================================================================
const RP_INST={
  Executive:{icon:"flag",scene:null,kicker:"The executive branch",rule:"Appointments, orders, money and litigation"},
  State:{icon:"map",scene:"national-atlas",kicker:"The Nation",rule:"Conditions, budgets and the public record"},
  Press:{icon:"news",scene:"news-room",kicker:"The press",rule:"Newspapers, wire and the poll of record"}
};
// The masthead plate: painted room on the right, institutional identity on the left, an issue block and a
// ruled footer that names the body of the document. `title` and `sub` are injected by the caller (already
// escaped or intentionally marked up); `aside` replaces the default quarter block.
function rpMastH(o){
  o=o||{};
  const art=o.scene?scenePaintH(o.scene,"rp-mast-art"):"",
   aside=o.aside||`<div class="rp-issue"><small>Reporting period</small><time>${esc(dt())}</time><span>${esc(qlab(G.n.q))}</span></div>`;
  // A mast may drop its foot line: when the issue date and the administration are already stated beside the
  // title, repeating them at the bottom costs a band of height on a working screen and says nothing new.
  const noFoot=o.foot===false;
  return `<header class="rp-mast${o.compact?" compact":""}${noFoot?" bare":""}${o.wide?" wide":""}"${o.kind?` data-institution="${esc(o.kind)}"`:""}>
 ${art}<span class="rp-mast-wash" aria-hidden="true"></span>
 <div class="rp-mast-main"><div class="rp-crest" aria-hidden="true">${ic(o.icon||"flag",26)}</div>
  <div class="rp-mast-copy"><small class="rp-kicker">${esc(o.kicker||"")}</small><h2>${o.title||""}</h2>${o.sub?`<p>${esc(o.sub)}</p>`:""}</div></div>
 <div class="rp-mast-side">${aside}</div>
 ${noFoot?"":`<div class="rp-mast-foot"><span>${esc(o.foot||"Republic · Public record")}</span><span class="rp-mast-seal">${esc(o.seal||"REPUBLIC")}</span></div>`}
</header>`;
}
// A row of engraved instruments. Each item: {label, value, sub, tone:"ok|bad|warn|"}.
function rpStatsH(items){
  if(!items||!items.length)return"";
  return `<div class="rp-stats">${items.map(x=>`<div class="rp-stat${x.tone?" "+x.tone:""}"><small>${esc(x.label)}</small><b>${x.value}</b>${x.sub?`<span>${x.sub}</span>`:""}</div>`).join("")}</div>`;
}
// A ruled plate around a chart. The figure number is decorative; the caption carries the reading.
function rpFigureH(o){
  o=o||{};
  return `<figure class="rp-figure${o.wide?" wide":""}">
 <figcaption><div><small>${esc(o.kicker||"Figure")}</small><h4>${esc(o.title||"")}</h4></div>${o.unit?`<span class="rp-unit">${esc(o.unit)}</span>`:""}</figcaption>
 ${o.body||""}${o.note?`<div class="rp-note">${o.note}</div>`:""}
</figure>`;
}
// A compact performance ring. Purposefully one measure: 0–100, the same scale as agency performance.
function rpRingH(v,size){
  const s=size||56,r=(s-9)/2,c=2*Math.PI*r,p=cl(Number(v)||0,0,100)/100,
   tone=p>=.72?"high":p>=.5?"mid":"low";
  return `<span class="rp-ring ${tone}" role="img" aria-label="Performance ${Math.round(Number(v)||0)} out of 100"><svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" aria-hidden="true"><circle class="rp-ring-track" cx="${s/2}" cy="${s/2}" r="${r}"/><circle class="rp-ring-fill" cx="${s/2}" cy="${s/2}" r="${r}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c*(1-p)).toFixed(2)}" transform="rotate(-90 ${s/2} ${s/2})"/></svg><b>${Math.round(Number(v)||0)}</b></span>`;
}
// A labelled micro-bar for staffing, morale and similar bounded percentages.
function rpBarH(v,label,tone){
  const p=cl(Number(v)||0,0,100);
  return `<span class="rp-bar${tone?" "+tone:""}"><span class="rp-bar-track"><i style="width:${p.toFixed(1)}%"></i></span><small>${esc(label)}</small></span>`;
}
// A ruled ledger row: label, bar (optional), value, note. Used for budgets and money flows.
function rpLedgerRowH(o){
  return `<div class="rp-ledger-row"><span class="rp-lr-label">${esc(o.label)}</span>${o.bar?`<span class="rp-lr-bar">${o.bar}</span>`:""}<b class="rp-lr-value">${o.value}</b>${o.note?`<small class="rp-lr-note">${esc(o.note)}</small>`:""}</div>`;
}
