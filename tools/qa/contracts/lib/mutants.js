"use strict";
// Deliberately injected defects (issue #53). Each mutant rewrites ONE source file as the page loads it (the checkout is never modified) and must turn at least one contract red.
// `from` is the correct code and must occur exactly once; if the source has drifted so that it does not, the mutant is BROKEN and the proof fails loudly instead of passing by accident.
// Mutants are applied to a game whose strict code is correct (PR #52's branch). On a branch that already has the defect, the contracts fail without any mutant.
const fs = require("fs"), path = require("path");
const MUTANTS = {
  // ---- the gallery
  "gallery-page-size-11": { file: "src/menu.js", why: "the gallery pages hold 11 portraits instead of 12", from: "const PF_PAGE=12;", to: "const PF_PAGE=11;" },
  "gallery-drops-last-item": { file: "src/menu.js", why: "every gallery page silently omits its last portrait", from: "PFL.slice(page*PF_PAGE,(page+1)*PF_PAGE)", to: "PFL.slice(page*PF_PAGE,(page+1)*PF_PAGE-1)" },
  "gallery-last-page-unreachable": { file: "src/menu.js", why: "Next stops one page early, so the last portraits cannot be reached", from: "function ngGalleryPage(d){const n=Math.max(1,Math.ceil(PFL.length/PF_PAGE))", to: "function ngGalleryPage(d){const n=Math.max(1,Math.ceil(PFL.length/PF_PAGE)-1)" },
  "thumbnails-lose-accessible-name": { file: "src/menu.js", why: "gallery buttons have no accessible name", from: 'aria-label="Choose portrait ${page*PF_PAGE+j+1}"', to: 'aria-label=""' },
  "gallery-layout-overflows-phones": { file: "src/ui3.css", why: "the gallery's minimum column width is wider than a phone", from: ".pf-gallery{grid-template-columns:repeat(auto-fill,minmax(112px,1fr))", to: ".pf-gallery{grid-template-columns:repeat(auto-fill,minmax(612px,1fr))" },
  // ---- choosing and keeping a portrait
  "pick-ignores-presentation": { file: "src/menu.js", why: "choosing a portrait does not update the character's presentation", from: "Object.assign(a,{pid:e.i,g:e.g,", to: "Object.assign(a,{pid:e.i," },
  "portrait-gate-removed": { file: "src/menu.js", why: "the creator behaves as though a portrait were always chosen", from: "const ngHasPortrait=()=>!!(NG.pl&&pfIdx().has(NG.app.pid));", to: "const ngHasPortrait=()=>true;" },
  "paging-clears-selection": { file: "src/menu.js", why: "changing gallery page forgets the chosen portrait", from: "(NG.pgp||0)+d));pfgUp()}", to: "(NG.pgp||0)+d));NG.pl=0;pfgUp()}" },
  "stepper-to-portrait-clears-selection": { file: "src/menu.js", why: "returning to the portrait step through the stepper forgets the choice", from: "function wzSet(n){MN.step=wzAllowed(n);render()}", to: "function wzSet(n){MN.step=wzAllowed(n);if(MN.step===0)NG.pl=0;render()}" },
  "reuse-resets-age": { file: "src/menu.js", why: "Reuse last character brings back the face and name but forgets the age", from: "NG=Object.assign(NGD(),o,{sd:\"\"});NG.app0={...NG.app};", to: "NG=Object.assign(NGD(),o,{sd:\"\",age:30});NG.app0={...NG.app};" },
  // ---- name and age
  "name-gate-removed": { file: "src/menu.js", why: "later steps open without a name", from: "if(n>1&&!NG.nm.trim())return 1", to: "" },
  "name-not-escaped-in-preview": { file: "src/menu.js", why: "the typed name is put into the preview unescaped", from: '${esc(NG.nm.trim()||"Your name")}</div><div class="pvt">', to: '${(NG.nm.trim()||"Your name")}</div><div class="pvt">' },
  "age-preview-not-refreshed": { file: "src/menu.js", why: "changing the age no longer re-draws the identity-step portrait, so the face stays at the old age", from: 'if(pfOn()){pfgUp();const p=$("pf-identity-preview");if(p)p.innerHTML=ngPort(112,0,1)}}', to: "if(pfOn()){pfgUp()}}" },
  "age-band-boundary-wrong": { file: "src/pface.js", why: "the third age stage starts three years early (62 instead of 65)", from: "age<50?1:age<65?2:age<79?3:4", to: "age<50?1:age<62?2:age<79?3:4" },
  // ---- carrying it into the game and saves
  "begin-drops-face": { file: "src/menu.js", why: "Begin your career does not carry the chosen face into the new game", from: "app:{...NG.app,...(pfOn()?{pid:(ngMe(),NG.app.pid)}:{})}", to: "app:{...NG.app,pid:undefined}" },
  "save-drops-face": { file: "src/sim.js", why: "the saved game forgets the player's painted face", from: "JSON.stringify({app:\"republic\",v:SAVE_VER,G,R})", to: "JSON.stringify({app:\"republic\",v:SAVE_VER,G,R},(k,v)=>k===\"pid\"?undefined:v)" },
  "fallback-removed": { file: "src/pface.js", why: "a missing painted image is left as a broken picture instead of the drawn face", from: "return ' data-pf-fallback=\"'+esc(encodeURIComponent(JSON.stringify([a,o])))+'\" onerror=\"pfRecover(this)\"'}", to: "return ''}" },
  "strict-matching-neutral-wildcard": { file: "src/pface.js", why: "the PR #52 original defect: Neutral counts as any presentation when the game places people", from: "return e.g===g&&Array.isArray(e.sk)", to: "return (g===1||e.g===g)&&Array.isArray(e.sk)" },
  "save-writes-wrong-slot": { file: "src/sim.js", why: "saving to slot 2 writes slot 3", from: 'localStorage.setItem("rps"+k,saveText())', to: 'localStorage.setItem("rps"+(k=="2"?"3":k),saveText())' },
  "load-skips-confirmation": { file: "src/menu.js", why: "loading a slot silently replaces the running career", from: "function mnLoad(k,ok){if(G&&ok!==1){", to: "function mnLoad(k,ok){if(false&&G&&ok!==1){" },
  "settings-not-persisted": { file: "src/menu.js", why: "changed settings are applied but never stored", from: 'function stSet(k,v,quiet){ST[k]=v;try{localStorage.setItem("rpsSet",JSON.stringify(ST))}catch(e){}', to: "function stSet(k,v,quiet){ST[k]=v;" },
};
/** the patched text of one file, or throws when the mutant does not apply exactly once */
function patch(id, file, text) {
  const m = MUTANTS[id]; if (!m) throw new Error("unknown mutant " + id); if (m.file !== file) return text;
  const n = text.split(m.from).length - 1; if (n !== 1) throw new Error(`mutant ${id} is BROKEN: expected the correct code to occur once in ${file}, found ${n} times (the source changed; update mutants.js)`);
  return text.replace(m.from, () => m.to);
}
/** does this mutant apply to the checkout at root? (used by the proof so a drifted mutant is reported as broken, not as 'survived') */
function applies(id, root) { const m = MUTANTS[id]; try { patch(id, m.file, fs.readFileSync(path.join(root, m.file), "utf8")); return { ok: true }; } catch (e) { return { ok: false, error: e.message }; } }
module.exports = { MUTANTS, patch, applies };
