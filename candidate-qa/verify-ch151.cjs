"use strict";
// CH151 verifier: package inventory/launcher pins, CH151 links in index.html,
// and the evidence receipt + screenshots under docs/ch151-draft-laws-legislature.
// Usage: node candidate-qa/verify-ch151.cjs [desktop-preview] [receipt.json]
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const root = path.resolve(process.argv[2] || "desktop-preview");
const receiptFile = path.resolve(process.argv[3] || "docs/ch151-draft-laws-legislature/receipt.json");
function read(file) {
  let target = root;
  for (const part of file.split("/")) {
    assert(part && part !== "." && part !== ".." && !part.includes("\\"));
    target = path.join(target, part);
    assert(!fs.lstatSync(target).isSymbolicLink(), target);
  }
  return fs.readFileSync(target);
}
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const profile = "tools/runtime-profile/";
const raw = read(profile + "inventory.json");
const launch = read(profile + "launch.cjs").toString();
const pin = (launch.match(/const INVENTORY_SHA="([a-f0-9]{64})"/) || [])[1];
assert(pin, "launcher INVENTORY_SHA present");
assert.equal(sha(raw), pin, "inventory pin");
const files = Object.entries(JSON.parse(raw));
assert.equal(files.length, 2089, "inventory entries");
assert(files.some(([name]) => name === "src/ch151-focus.css"), "CH151 CSS listed");
assert(files.some(([name]) => name === "src/ch151-focus.js"), "CH151 JS listed");
for (const [name, digest] of files) assert.equal(sha(read(name)), digest, "hash " + name);
const html = read("index.html").toString();
assert(html.includes('<link rel="stylesheet" href="src/ch151-focus.css">'), "CH151 CSS linked");
assert(html.indexOf('src/ch151-focus.css') > html.indexOf('src/ch149-interface-refinement.css'), "CH151 CSS is loaded last");
assert(html.includes('<script src="src/ch151-focus.js"></script>'), "CH151 focus script linked");
assert(html.indexOf('src/ch151-focus.js') > html.indexOf('src/ch149-interface-refinement.js'), "CH151 script loads last");
const receipt = JSON.parse(fs.readFileSync(receiptFile, "utf8"));
assert.equal(receipt.base, "b76f931125477db4f5e2cbd51a1f94b59eca430a");
assert.deepEqual(receipt.configs, ["1280x720-ts100", "1280x720-ts125", "1440x900-ts100", "1440x900-ts125"]);
assert.equal(receipt.failureCount, 0, "receipt has no failures");
assert.equal(receipt.failures.length, 0);
assert(receipt.checkCount >= 418, "receipt check count");
const shotsDir = path.join(path.dirname(receiptFile), "shots");
assert.equal(receipt.screenshots.length, 74, "before/after screenshots recorded");
for (const s of receipt.screenshots) assert(fs.existsSync(path.join(shotsDir, s.file)), "missing screenshot " + s.file);
// Defects proven on the base and closed in the build (measured in the receipt itself).
const focusActions = ["draftAnalyze", "draftReview", "draftReturn", "draftSave", "draftOpen", "draftDelete", "draftNew", "draftAccept", "projectVote", "campaignOpen", "campaignClose", "filterTrust", "drawerCloseEsc", "drawerCloseX"];
for (const k of receipt.configs) {
  const { before, after } = receipt.results[k];
  assert.equal(before.errors.length, 0, k + " before errors");
  assert.equal(after.errors.length, 0, k + " after errors");
  for (const n of focusActions) {
    assert.equal(before.focus[n].tag, "BODY", `${k} base ${n} loses focus`);
    assert.notEqual(after.focus[n].tag, "BODY", `${k} after ${n} restores focus`);
    assert(after.focus[n].inMain && after.focus[n].fv && after.focus[n].ring && after.focus[n].inVp, `${k} after ${n} visible focus`);
  }
  assert(before.stg.clipped.length >= 2, k + " base stage labels clipped");
  assert.equal(after.stg.clipped.length, 0, k + " stage labels visible");
  assert(after.ushSeats && after.ushSeats.count === 435 && after.ushSeats.minW >= 4.4 && after.ushSeats.minH >= 4.4 && after.ushSeats.minCentreDist > after.ushSeats.maxDim + 0.8 && after.ushSeats.inside === true, `${k} U.S. House seat tiles readable and separate`);
  assert(before.ushSeats && before.ushSeats.minW <= 3.0 && before.ushSeats.minH <= 3.6, `${k} base U.S. House seat tiles too small`);
  assert.equal(after.stg.overlap, 0, k + " stage labels do not overlap");
  assert(!after.lawsGeom.top.innerScroll && after.lawsGeom.top.clippedInWrap.length === 0 && after.lawsGeom.visibleAtBottom, k + " Laws buttons visible");
  const openRow = after.savedRows.find(r => r.openNow);
  assert(openRow && openRow.sameLine && openRow.insideRow, k + " saved draft actions on one line");
  assert(before.sig.length === after.sig.length, k + " parity checkpoints");
  for (let i = 0; i < after.sig.length; i++) {
    assert.equal(before.sig[i].saveHash, after.sig[i].saveHash, `${k} save parity ${after.sig[i].label}`);
    assert.equal(before.sig[i].saveLen, after.sig[i].saveLen, `${k} save length ${after.sig[i].label}`);
    assert.equal(before.sig[i].rng, after.sig[i].rng, `${k} RNG parity ${after.sig[i].label}`);
    assert.equal(before.sig[i].viewHash, after.sig[i].viewHash, `${k} view text parity ${after.sig[i].label}`);
  }
  for (const [name, w] of Object.entries(after.walks)) assert(w.stops >= 5 && w.badCount === 0, `${k} walk ${name}`);
  assert(after.clips.draftEditor && after.clips.draftEditor.mainOver <= 1 && after.clips.draftEditor.own.length === 0 && after.clips.draftEditor.anc.length === 0, `${k} Draft editor clips`);
  assert(after.clips.draftLongSaved && after.clips.draftLongSaved.mainOver <= 1 && after.clips.draftLongSaved.own.length === 0, `${k} Draft long saved clips`);
  assert(after.lawsNoMatch && after.lawsNoMatch.count === 0 && after.lawsNoMatch.active === true, `${k} Laws no-match search`);
  assert(after.clips.lawsNoMatch && after.clips.lawsNoMatch.own.length === 0 && after.clips.lawsNoMatch.anc.length === 0, `${k} Laws no-match clips`);
  assert(after.deleteSteps && after.deleteSteps.length >= 1 && after.deleteSteps[after.deleteSteps.length - 1].left === 0 && after.deleteSteps[after.deleteSteps.length - 1].focus.txt === "New draft", `${k} delete last saved draft focus`);
  assert(Array.isArray(after.stgAll) && after.stgAll.length >= 1 && after.stgAll.every(c => c.spans === 5 && c.clipped.length === 0 && c.overlap === 0 && c.inCard), `${k} all stage trackers`);
  const EG = after.editorGeom;
  assert(EG && EG.ttl.top >= EG.main.top - 1 && EG.ttl.bottom <= EG.main.bottom - 2, `${k} title in first screen`);
  assert(EG.tx.top >= EG.main.top - 1 && EG.tx.bottom <= EG.main.bottom - 2 && EG.tx.h >= 150, `${k} legislative text box fully in first screen`);
  assert(EG.actions.bottom <= EG.main.bottom - 2 && EG.btns.length === 4 && EG.btns.every(b => b.inVp && b.h >= 28), `${k} action bar in first screen`);
  assert(EG.dst.bottom <= EG.main.bottom - 2, `${k} status line in first screen`);
  assert(EG.bannerTitle && EG.bannerTitle.visible && EG.bannerTitle.t === "Write the law" && EG.banner.h >= 30 && EG.banner.h <= 145, `${k} banner title visible`);
  assert(before.editorGeom.txFont === EG.txFont && before.editorGeom.labelFont === EG.labelFont, `${k} base text sizes kept`);
  assert(Array.isArray(after.commAlign) && after.commAlign.length >= 1 && after.commAlign.every(r => r.n >= 2 && r.spread <= 1), `${k} committee disclosure alignment`);
  assert(Array.isArray(after.bizRows) && after.bizRows.length >= 1 && after.bizRows.every(r => r.mainW >= r.rowW - 2 && r.btnBelow && !r.overlaps && r.btnRight <= r.rowRight + 1), `${k} Chamber business rows`);
  assert(after.votes && after.votes.cells.length === 4 && after.votes.cells.map(c => c.label).join(",") === "Yea,Nay,Present,Not voting" && after.votes.cells.every(c => c.inside && c.sw <= c.cw + 1 && c.lines === 1 && c.csSW <= c.csCW + 1) && after.votes.collide === 0, `${k} Recorded division count labels fit their cells`);
  assert(before.votes && before.votes.cells.some(c => c.sw > c.cw + 1 || c.lines > 1 || !c.inside || c.csSW > c.csCW + 1), `${k} base Recorded division count labels overflow`);
  assert(after.reviewBottomGeom && after.reviewBottomGeom.headInVp && after.reviewBottomGeom.btnsInVp && after.reviewBottomGeom.focused && after.focus.draftReview2 && after.focus.draftReview2.txt === "File this bill" && after.focus.draftReview2.inVp && after.focus.draftReview2.fv && after.focus.draftReview2.ring, `${k} final check heading and buttons visible after Review`);
  assert(Array.isArray(after.lawsRows) && after.lawsRows.length >= 6 && after.lawsRows.every(r => r.lines === 1 && r.cellOver === 0) && after.lawsHeadOver === 0, `${k} Laws register single-line titles`);
  assert(after.gateGeom && after.gateGeom.smallLines === 1 && after.gateGeom.smallInside, `${k} committee name on one line`);
  assert(after.figures && after.figures.cards === 4 && after.figures.balanced && after.figures.inside, `${k} Chamber figures balanced`);
  assert(after.figures && after.figures.aligned === true && after.figures.numSpread <= 1, `${k} Chamber figure numbers aligned`);
  assert(before.figures && before.figures.aligned === false && before.figures.numSpread > 1, `${k} base Chamber figure numbers misaligned`);
  assert(after.tplGeom && after.tplGeom.chips === 10 && after.tplGeom.allInVp === true && after.tplGeom.minH >= 24, `${k} Draft suggestion chips fit above the bottom bar`);
  assert(before.tplGeom && before.tplGeom.allInVp === false, `${k} base Draft suggestion rows cut`);
  assert(Array.isArray(after.lgxSummaries) && after.lgxSummaries.length >= 3 && after.lgxSummaries.every(t => t.h >= 24), `${k} Legislature disclosures meet the 24px floor`);
  assert(Array.isArray(before.lgxSummaries) && before.lgxSummaries.some(t => t.h < 24), `${k} base Legislature summaries under 24px`);
  assert(after.lgxSummaries.some(t => /^History \(1 event\)$/.test(t.t)) && !after.lgxSummaries.some(t => /\b1 events\b/.test(t.t)), `${k} History summary singular`);
  assert(Array.isArray(after.lawsTargets) && after.lawsTargets.length >= 1 && after.lawsTargets.every(t => t.h >= 24), `${k} Laws evidence disclosure meets the 24px floor`);
  if (k === "1280x720-ts100" || k === "1440x900-ts100") assert(Array.isArray(before.lawsTargets) && before.lawsTargets.length >= 1 && before.lawsTargets.some(t => t.h < 24), `${k} base Laws evidence disclosure under 24px`);
  assert(after.figures && after.figures.projClean, `${k} projected bill name ends on a word boundary`);
  assert(after.chamberCue && /gradient/.test(after.chamberCue.bgImg || "") && after.chamberCue.weight >= 700, `${k} chamber tab selection has fill and weight`);
  assert(before.chamberCue && before.chamberCue.weight < 700 && !/gradient/.test(before.chamberCue.bgImg || ""), `${k} base chamber tab selection relies on colour alone`);
  assert(Array.isArray(after.lgxTargets) && after.lgxTargets.length >= 2 && after.lgxTargets.every(t => t.h >= 24), `${k} Legislature disclosures meet the 24px floor`);
  assert(Array.isArray(before.lgxTargets) && before.lgxTargets.length >= 2 && before.lgxTargets.some(t => t.h < 24), `${k} base Legislature disclosures under 24px`);
  assert(Array.isArray(after.panelDefer) && after.panelDefer.length >= 1 && after.panelDefer.every(v => v === "visible"), `${k} panel headings and notes are not deferred`);
  assert(Array.isArray(before.panelDefer) && before.panelDefer.some(v => v === "auto"), `${k} base panel headings and notes deferred`);
  assert(/raise income tax by 1 point on incomes over \$200,000/.test(after.lawsDetailText || "") && !/\b1 pts\b/.test(after.lawsDetailText || ""), `${k} Laws provision uses singular point`);
  assert(before.analysisGeom && before.analysisGeom.inVp === false && before.analysisGeom.focused === false, `${k} base analysis lands below the screen`);
  assert(after.analysisGeom && after.analysisGeom.inVp === true && after.analysisGeom.focused === true && after.analysisGeom.activeTag === "DIV", `${k} Analyze lands on the analysis heading`);
  assert(after.savedRows.every(r => r.metaLines === 1), `${k} saved-draft meta stays on one line`);
}
const r125 = receipt.results["1280x720-ts125"];
assert(r125.before.commAlign.some(r => r.badges > 0 && r.spread > 10), "base committee rows misalign");
assert(r125.before.bizRows.some(r => r.mainW < r.rowW - 30 && !r.btnBelow), "base business row squeezes sponsor");
assert(receipt.results["1280x720-ts125"].before.lawsRows.filter(r => r.lines >= 2).length >= 2, "base Laws titles wrap");
assert(receipt.results["1280x720-ts125"].before.gateGeom && receipt.results["1280x720-ts125"].before.gateGeom.smallLines >= 2, "base committee name breaks at 1280x720 125%");
assert(receipt.results["1440x900-ts125"].before.gateGeom && receipt.results["1440x900-ts125"].before.gateGeom.smallLines >= 2, "base committee name breaks at 1440x900 125%");
assert(receipt.results["1280x720-ts125"].before.figures && !receipt.results["1280x720-ts125"].before.figures.balanced, "base Chamber figures leave an orphan card at 1280x720 125%");
assert(receipt.results["1280x720-ts100"].before.figures && !receipt.results["1280x720-ts100"].before.figures.balanced, "base Chamber figures leave an orphan card at 1280x720 100%");
assert(receipt.results["1280x720-ts100"].before.lawsRows.filter(r => r.lines >= 2).length >= 2, "base Laws titles wrap at 100%");
const fs100 = receipt.results["1280x720-ts100"].after.editorGeom.bannerTitle.fs, fs125 = r125.after.editorGeom.bannerTitle.fs;
assert(Math.abs(fs125 / fs100 - 1.25) < 0.01, "banner headline scales with text size");
assert(receipt.results["1280x720-ts125"].before.editorGeom.tx.bottom > receipt.results["1280x720-ts125"].before.editorGeom.main.bottom + 20, "base text box cut off at 1280x720 125%");
assert(receipt.results["1280x720-ts100"].before.editorGeom.tx.bottom > receipt.results["1280x720-ts100"].before.editorGeom.main.bottom + 20, "base text box cut off at 1280x720 100%");
assert.equal(receipt.results["1440x900-ts100"].after.editorGeom.banner.h, 128, "1440x900 keeps the full banner");
const lawsB = receipt.results["1280x720-ts125"].before.lawsGeom;
assert(lawsB.top.innerScroll && lawsB.top.clippedInWrap.includes("Open the Legislature"), "base 1280x720 125% Laws inner-scroll clip proven");
assert.equal(receipt.results["1280x720-ts125"].before.savedRows.find(r => r.openNow).sameLine, false, "base 1280x720 125% saved-draft stack proven");
assert(receipt.results["1280x720-ts125"].before.savedRows.find(r => r.openNow).metaLines >= 2, "base 1280x720 125% saved-draft meta split proven");
for (const k of receipt.configs) assert(receipt.results[k].before.reviewBottomGeom && receipt.results[k].before.reviewBottomGeom.btnsInVp === false, k + " base final check buttons below screen after Review");
assert(receipt.results["1280x720-ts125"].before.reviewReady && receipt.results["1280x720-ts125"].before.reviewReady.btn[1] > receipt.results["1280x720-ts125"].before.reviewReady.main[1], "base 1280x720 125% Review button cut by the command bar");
// App Settings (interface scale and text size): separate matrix, same fixture.
const ss = receipt.settingsScale;
assert(ss && Array.isArray(ss.configs), "settings scale matrix recorded");
assert.deepEqual(ss.configs, ["1280x720-ts100-sc125", "1280x720-ts125-sc125", "1440x900-ts125-sc125", "1920x1080-ts125-sc125", "1280x720-ts140"], "settings scale configs");
for (const k of ss.configs) {
  const { before, after } = ss.results[k];
  assert.equal(before.errors.length, 0, k + " before errors");
  assert.equal(after.errors.length, 0, k + " after errors");
  const EG = after.editorGeom;
  assert(EG && EG.ttl.top >= EG.main.top - 1 && EG.ttl.bottom <= EG.main.bottom - 2, k + " title in first screen");
  assert(EG.tx.top >= EG.main.top - 1 && EG.tx.bottom <= EG.main.bottom - 2 && EG.tx.h >= 90, k + " legislative text box in first screen");
  assert(EG.actions.bottom <= EG.main.bottom - 2 && EG.dst.bottom <= EG.main.bottom - 2 && EG.btns.length === 4 && EG.btns.every(b => b.inVp && b.h >= 28), k + " action bar and status in first screen");
  assert(EG.bannerTitle && EG.bannerTitle.visible && EG.bannerTitle.t === "Write the law" && EG.banner.h >= 30 && EG.banner.h <= 145, k + " banner title visible");
  assert(after.tplGeom && after.tplGeom.chips === 10 && after.tplGeom.allInVp === true && after.tplGeom.minH >= 24, k + " Draft suggestion chips above the bottom bar");
  if (k.startsWith("1280x720")) assert(before.editorGeom.tx.bottom > before.editorGeom.main.bottom + 20 || (before.tplGeom && before.tplGeom.allInVp === false), k + " base Draft editor or chips cut by the bottom bar");
  assert(before.focus.draftAnalyze.tag === "BODY" && before.focus.draftReview.tag === "BODY", k + " base Analyze and Review lose focus");
  assert(after.analysisGeom && after.analysisGeom.inVp === true && after.analysisGeom.focused === true && after.analysisGeom.activeTag === "DIV", k + " Analyze lands on the analysis heading");
  assert(after.focus.draftReview && after.focus.draftReview.tag === "BUTTON" && after.focus.draftReview.txt === "File this bill" && after.focus.draftReview.inMain && after.focus.draftReview.fv && after.focus.draftReview.ring && after.focus.draftReview.inVp, k + " Review focuses File this bill");
  assert(Array.isArray(after.lawsRows) && after.lawsRows.length >= 6 && after.lawsRows.every(r => r.linesR === 1 && r.qlines === 1 && r.cellOver === 0) && after.lawsHeadOver === 0, k + " Laws register titles and dates stay on one line");
  if (k === "1280x720-ts100-sc125" || k === "1280x720-ts125-sc125") assert(Array.isArray(before.lawsRows) && before.lawsRows.some(r => r.linesR >= 2 || r.qlines >= 2 || r.cellOver > 0), k + " base Laws register wraps titles or dates");
  assert(after.lawsGeom && !after.lawsGeom.top.innerScroll && after.lawsGeom.top.clippedInWrap.length === 0 && after.lawsGeom.top.clippedInDet.length === 0 && after.lawsGeom.bottom.clippedInWrap.length === 0 && after.lawsGeom.bottom.clippedInDet.length === 0 && after.lawsGeom.visibleAtBottom, k + " Laws buttons visible");
  assert(after.votes && after.votes.cells.length === 4 && after.votes.cells.map(c => c.label).join(",") === "Yea,Nay,Present,Not voting" && after.votes.cells.every(c => c.inside && c.sw <= c.cw + 1 && c.lines === 1 && c.csSW <= c.csCW + 1) && after.votes.collide === 0, k + " Recorded division count labels fit their cells");
  assert(after.figures && after.figures.cards === 4 && after.figures.balanced && after.figures.inside && after.figures.aligned === true, k + " Chamber figures balanced, inside and aligned");
  for (const n of ["draftEditor", "draftAnalysis", "draftReview", "laws", "draftLongSaved"]) assert(after.clips[n] && after.clips[n].mainOver <= 1 && after.clips[n].viewOver <= 1 && after.clips[n].own.length === 0 && after.clips[n].anc.length === 0, k + " clips " + n);
  assert(before.sig.length === after.sig.length && before.sig.every((s, i) => s.saveHash === after.sig[i].saveHash && s.saveLen === after.sig[i].saveLen && s.rng === after.sig[i].rng && s.viewHash === after.sig[i].viewHash), k + " save and view parity");
}
// U.S. Senate member figures (five cards): separate fixture, seat moved to the U.S. Senate.
const ce = receipt.chambersExtra;
assert(ce && Array.isArray(ce.configs), "U.S. Senate member figure matrix recorded");
assert.deepEqual(ce.configs, ["1280x720-ts125", "1440x900-ts100", "1920x1080-ts100"], "U.S. Senate member figure configs");
for (const k of ce.configs) {
  const { before, after } = ce.results[k];
  assert.equal(before.errors.length, 0, k + " senate before errors");
  assert.equal(after.errors.length, 0, k + " senate after errors");
  assert(after.fig && after.fig.ch === "USS" && after.fig.count === 5 && after.fig.mine === true, k + " five U.S. Senate figure cards");
  assert(after.fig.balanced === true && after.fig.inCol === true, k + " U.S. Senate figures balanced inside the column");
  if (k === "1920x1080-ts100") assert(after.fig.rows.length === 1 && after.fig.rows[0] === 5, k + " five U.S. Senate figures across on wide screens");
  else assert(after.fig.rows.length === 2 && after.fig.rows.join(",") === "3,2", k + " U.S. Senate figures 3 + 2 on medium screens");
}
const sb = ce.results["1440x900-ts100"].before.fig;
assert(sb && sb.balanced === false && sb.rows.join(",") === "4,1", "base 1440x900 U.S. Senate figures leave an orphan card");
console.log(`Verified all 2089 runtime files, launcher pin, CH151 links, and ${receipt.checkCount} checks / ${receipt.screenshots.length} screenshots in the receipt (including ${ss.configs.length} App Settings scale/text configs and ${ce.configs.length} U.S. Senate member configs).`);
