"use strict";
// Verify the extracted single-folder Chamber Consolidated V8 copy itself without a server.
const assert = require("assert/strict"), fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const root = path.resolve(process.argv[2]), m = JSON.parse(fs.readFileSync(path.join(root, "MANIFEST.json")));
assert.equal(m.schema, "federalis-graphics-comparison-v8_4_1");
assert.match(m.revision, /^[0-9a-f]{40}$/);
for (const [k, v] of [["286", "d8ba303724e1a4ecb9200b8ad5a18474b6da8274"], ["266", "9c2b61e0a7c558863b8dfaa62545a84e3a303156"], ["283", "aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df"], ["281", "c0f9bac6d27e95f2192f725cfd7cf8c4e6f2de96"], ["284", "79e732ca06a77dc5ec2020216ad8f72ecd5db10e"], ["285", "f0adfc9834b11cdc342d61ab4e2223da0193254e"], ["287", "529e9109adaa7ffd057e1694889d9330bdd1f69c"], ["289", "839fbfa1567f5dee7275219ed57f3c6d14489b67"], ["288", "eed83de2ff525ec22c005cbb52bfbbb640afafc2"], ["ch05", "b488f1a9bb71e36896d1a9832631f3ab3c63ddbf"], ["291", "86cba824b1a40a801fd003c285edb5bb4aa4e2c1"], ["v5", "db53b58f72a5ec0a0b09a1e314c99d9ba6044775"], ["v6", "a7886c038996f8bf8387b0b150f49980ef3cb253"], ["294", "41c07b10601ee0aa509d675022e508b6ee922e45"], ["297", "7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f"], ["293", "b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461"], ["296", "57a8a2055a306a78dde3646d87a11ba229951bb7"], ["v7r", "e1c3474e8ccd2aa9b0cd01934afe8762ad8e9f5b"], ["301", "a0b8577ee60a0455a6e707a6938f8d9ae90d0b80"], ["ch19", "b0e8203a6519f23cc7668857ae49bd101a2be53a"], ["ch22", "055c5c4ba0ca571cbecc894db7a48113a9994a49"], ["ch27base", "e18805c086e50fcbec8b33a98bfa426f17d65900"], ["ch27", "fe31296817858cc228562f36752520ec03d3d9d2"], ["ch34base", "156f6d1efd98c27453448afc173e7e9ff5dcf71f"], ["ch34", "7329462a4ae9f49b53a0fddbab5cd71c6bc6f83a"], ["ch47base", "a123fd90a5824280687cce33259e7b43e8d21651"], ["ch40", "5b492b051a0186652116c2f6241fb549647ca990"], ["ch47", "12e991719b05b218d92ed6592dfe80b1caf5f23f"], ["ch51base", "08f66e3f02497f8b4f6b5b552387d9db3cb3c309"]]) assert.equal(m.inputs.pins[k], v, "pin " + k);
assert.equal(m.inputs.securityClosure.pr, 284); assert.equal(m.inputs.securityClosure.status, "integrated_on_branch");
assert.deepEqual(m.inputs.securityClosure.files, ["tests/courts-judicial-classification.test.js", "tests/desktop-security-closure.test.js", "tools/qa/save/old-save.js"]);
assert.equal(m.inputs.carryFix.pr, 285); assert.equal(m.inputs.carryFix.status, "integrated_on_branch"); assert.equal(m.inputs.carryFix.file, "src/screens.js");
assert.equal(m.inputs.openingC.commit, "9c2b61e0a7c558863b8dfaa62545a84e3a303156"); assert.equal(m.inputs.openingC.status, "approved_artistic_reference");
assert.equal(m.inputs.lanes.schema, "federalis.chamber-lanes/2");
for (const lane of ["shell", "theme", "art", "peopleCourts", "storiesLaws", "institutional", "national"]) assert.equal(m.inputs.lanes[lane].status, "integrated_in_preview", "lane " + lane);
assert.equal(m.inputs.lanes.national.pr, 306); assert.equal(m.inputs.lanes.national.head, "b0e8203a6519f23cc7668857ae49bd101a2be53a");
assert.deepEqual(m.inputs.lanes.shell.prs, [294, 297]); assert.equal(m.inputs.lanes.shell.head, "7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f");
assert.equal(m.inputs.shellIntegration.head, "7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f"); assert.equal(m.inputs.shellIntegration.status, "integrated_in_preview");
assert.equal(m.inputs.careerNavigationIntegration.pr, 293); assert.equal(m.inputs.careerNavigationIntegration.head, "b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461");
assert.equal(m.inputs.careerNavigationIntegration.evidenceClosure.pr, 296); assert.equal(m.inputs.careerNavigationIntegration.evidenceClosure.head, "57a8a2055a306a78dde3646d87a11ba229951bb7");
assert.equal(m.inputs.sourceIntegrity.chamber, 18); assert.equal(m.inputs.sourceIntegrity.pr, 305);
assert.equal(m.inputs.sourceIntegrity.files["src/natview.js"].ch19.gitBlob, "4e1d373fc3d12232049da15f178201e170369972");
assert.equal(m.inputs.sourceIntegrity.files["src/lg-paper.css"].lfSha256, "9dcf9d89188e8bf2842ddeb09a91a1f749507f115b504a554a3d5a7f88cd2bf7");
assert.equal(m.inputs.ch19Integration.pr, 306); assert.equal(m.inputs.ch19Integration.head, "b0e8203a6519f23cc7668857ae49bd101a2be53a"); assert.equal(m.inputs.ch19Integration.status, "integrated_in_preview");
assert.equal(m.inputs.ch19Integration.ch22Integration.pr, 309); assert.equal(m.inputs.ch19Integration.ch22Integration.commit, "055c5c4ba0ca571cbecc894db7a48113a9994a49"); assert.equal(m.inputs.ch19Integration.ch22Integration.releaseMarker, false);
assert.equal(m.inputs.ch19Integration.a11yFix.file, "src/natview.js"); assert.equal(m.inputs.ch19Integration.a11yFix.defects.length, 2); assert.equal(m.inputs.ch19Integration.a11yFix.preserved.lfSha256, "539e4ab5e28eaab0f82ada47e1347adc230feb78e7c0a588f7e04b3665368d84");
assert.deepEqual(m.inputs.ch19Integration.sources, ["src/natview.js", "src/natview.css"]);
assert.equal(m.inputs.ch19Integration.ch27Integration.pr, 312); assert.equal(m.inputs.ch19Integration.ch27Integration.commit, "fe31296817858cc228562f36752520ec03d3d9d2"); assert.equal(m.inputs.ch19Integration.ch27Integration.releaseMarker, false);
assert.equal(m.inputs.ch19Integration.ch27Integration.guidanceText, "Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.");
assert.equal(m.sha256["Game/src/lg-floor.css"], m.inputs.ch19Integration.ch27Integration.packagedCssSha256);
assert.equal(m.inputs.graphicsReviewFixes.length, 10); assert.equal(m.inputs.graphicsReviewFixes[8].id, "v84-creator-integration"); assert.equal(m.inputs.graphicsReviewFixes[9].id, "v84-accessibility-closure"); assert.equal(m.inputs.graphicsReviewFixes[0].id, "executive-selection-hierarchy"); assert.equal(m.inputs.graphicsReviewFixes[1].id, "people-office-overlap"); assert.equal(m.inputs.graphicsReviewFixes[2].id, "dispatch-rail-focus-overlay"); assert.equal(m.inputs.graphicsReviewFixes[3].id, "dispatch-rail-pin-accessible-name"); assert.equal(m.inputs.graphicsReviewFixes[4].id, "designs-dialog-auto-zoom"); assert.equal(m.inputs.graphicsReviewFixes[5].id, "v82-perf-identity"); assert.equal(m.inputs.graphicsReviewFixes[6].id, "v82-overlay-scope"); assert.equal(m.inputs.graphicsReviewFixes[7].id, "v83-chart-accessibility");
assert.equal(m.inputs.v81Predecessor.zip.sha256, "8a6de568960a9e61e3089149a7765000876d2e3963144cc7885f796f289a48f1");
assert.equal(m.inputs.ch34Integration.pr, 320); assert.equal(m.inputs.ch34Integration.commit, "7329462a4ae9f49b53a0fddbab5cd71c6bc6f83a"); assert.equal(m.inputs.ch34Integration.releaseMarker, false);
assert.equal(m.sha256["Game/src/chamber-office-national.css"], m.inputs.ch34Integration.overlaySha256["chamber-office-national.css"]);
assert.equal(m.sha256["Game/src/chamber-office-national.js"], m.inputs.ch34Integration.overlaySha256["chamber-office-national.js"]);
assert.equal(m.inputs.ch34Integration.guidanceText, "Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.");
assert.ok(m.inputs.ch34Integration.defaultNational.startsWith("original"));
assert.equal(m.inputs.v82Predecessor.head, "1c7f21ccc2cf7673ad13c6965641998ad5b1553c");
assert.equal(m.inputs.v82Predecessor.zip.sha256, "01cca02b7d2d5168bbc35dd6f873497d7688bf37484b1c8c5dbdc1f37b34c385");
assert.equal(m.inputs.v82Predecessor.zip.bytes, 38302489);
assert.equal(m.inputs.ch43Integration.baseHead, "1c7f21ccc2cf7673ad13c6965641998ad5b1553c");
assert.equal(m.inputs.ch43Integration.overlaySha256["chamber-v83-charts.css"], "43980e178708c87f6c1d5e8e8ddf790ab8cc73ba8ed8ef06c01f9cc6dd68f983");
assert.equal(m.inputs.ch43Integration.overlaySha256["chamber-v83-charts.js"], "aff6429e007b13d2ab3fe349bd63a07881d79c6fecc46f4b4f3f8305f873353d");
assert.equal(m.sha256["Game/src/chamber-v83-charts.css"], m.inputs.ch43Integration.overlaySha256["chamber-v83-charts.css"]);
assert.equal(m.sha256["Game/src/chamber-v83-charts.js"], m.inputs.ch43Integration.overlaySha256["chamber-v83-charts.js"]);
assert.equal(m.inputs.ch43Integration.corrections.length, 6);
assert.equal(m.inputs.v83Predecessor.head, "a123fd90a5824280687cce33259e7b43e8d21651");
assert.equal(m.inputs.v83Predecessor.zip.sha256, "c399a6944329dab024965bb485481d8e19a8549c5c1eb80c20e329eb87fef7e5");
assert.equal(m.inputs.v83Predecessor.zip.bytes, 38307403);
assert.equal(m.inputs.ch47Integration.head, "12e991719b05b218d92ed6592dfe80b1caf5f23f");
assert.equal(m.inputs.ch47Integration.ch40Head, "5b492b051a0186652116c2f6241fb549647ca990");
assert.equal(m.inputs.ch47Integration.baseHead, "a123fd90a5824280687cce33259e7b43e8d21651");
assert.equal(m.inputs.ch47Integration.releaseMarker, false);
assert.ok(m.inputs.ch47Integration.default.startsWith("off"));
assert.equal(m.inputs.ch47Integration.sources["chamber-ch42.css"].sha256, "af4ea34a73945e0dc1285ab1bd0cc028edbccf0575ad921e52060e5b924f9d28");
assert.equal(m.inputs.ch47Integration.sources["chamber-ch42-info.css"].sha256, "79595f86dd918e6a9a8a5dfbff1ef7955af2a2ff38f05ecadc8c64359a5a11cf");
assert.equal(m.inputs.ch47Integration.sources["chamber-ch42.js"].sha256, "b4fb447156d798fd2a912dea9ff6df32faf38ec3afc0a61bdb000dd7f8733b39");
assert.equal(m.inputs.ch47Integration.sources["chamber-ch40.css"].sha256, "c71ada13f7ec613de1b91f559c47748144908440a03de83a7166c3d79e4bdf0d");
assert.equal(m.inputs.ch47Integration.sources["chamber-ch40.js"].sha256, "c576fde6215bd99859487b00e23e2f3eb338357c763fadb7e5eb105369c6971e");
for (const [k, e] of Object.entries(m.inputs.ch47Integration.sources)) assert.equal(m.sha256["Game/src/" + k], e.sha256, "CH47 payload " + k);
assert.equal(m.inputs.ch51Integration.baseHead, "08f66e3f02497f8b4f6b5b552387d9db3cb3c309");
assert.equal(m.inputs.ch51Integration.releaseMarker, false);
assert.equal(m.inputs.ch51Integration.sources["chamber-v84-a11y.js"].sha256, "1a812ad8296d6735b54c7e446087942b200f824d2559a242d52543bb34caffca");
assert.equal(m.sha256["Game/src/chamber-v84-a11y.js"], m.inputs.ch51Integration.sources["chamber-v84-a11y.js"].sha256);
assert.equal(m.inputs.v84Predecessor.head, "08f66e3f02497f8b4f6b5b552387d9db3cb3c309");
assert.equal(m.inputs.v84Predecessor.zip.sha256, "a0987ff3ff2db9a29798400811234a64c56b982548232fe5d76f4e3b0bfe6be2");
assert.equal(m.inputs.v84Predecessor.zip.bytes, 39655398);
assert.equal(m.inputs.predecessor.release, "e1c3474e8ccd2aa9b0cd01934afe8762ad8e9f5b"); assert.equal(m.inputs.predecessor.preservedZip.sha256, "d305422001d81d1b487deb33238fe8b411adc9c209200272d04c15aa09afb24e");
assert.equal(m.inputs.predecessor.previousZip.sha256, "726c993b3e82187da0e0c7522a1a104a77a92eec35647bb21ee0c3deebfa74e2");
assert.equal(m.inputs.lanes.theme.pr, 287); assert.equal(m.inputs.lanes.art.pr, 289); assert.equal(m.inputs.lanes.peopleCourts.pr, 288); assert.equal(m.inputs.lanes.institutional.pr, 291);
assert.equal(m.inputs.lanes.storiesLaws.head, "b488f1a9bb71e36896d1a9832631f3ab3c63ddbf");
assert.equal(m.inputs.chamber01Integration.pr, 287); assert.equal(m.inputs.chamber01Integration.status, "integrated_in_preview");
assert.equal(m.inputs.chamber02Integration.pr, 289); assert.equal(m.inputs.chamber02Integration.status, "integrated_in_preview");
assert.equal(m.inputs.peopleCourtsIntegration.pr, 288); assert.equal(m.inputs.peopleCourtsIntegration.status, "integrated_in_preview");
assert.equal(m.inputs.storiesLawsIntegration.head, "b488f1a9bb71e36896d1a9832631f3ab3c63ddbf"); assert.equal(m.inputs.storiesLawsIntegration.status, "integrated_in_preview");
assert.equal(m.inputs.institutionalIntegration.pr, 291); assert.equal(m.inputs.institutionalIntegration.status, "integrated_in_preview");
assert.deepEqual(m.inputs.chamber01Integration.transferred, ["src/chamber01.css"]);
assert.deepEqual(m.inputs.chamber02Integration.transferred, ["src/chamber-art.css", "src/chamber-art.js"]);
assert.deepEqual(m.inputs.peopleCourtsIntegration.transferred, ["src/people-courts.css"]);
assert.deepEqual(m.inputs.storiesLawsIntegration.transferred, ["src/stories-laws.css"]);
assert.deepEqual(m.inputs.institutionalIntegration.transferred, ["src/chamber-institutional.css", "src/chamber-institutional.js"]);
for (const [key, file, field] of [["peopleCourts", "Game/src/people-courts.css", "transferredSha256"], ["storiesLaws", "Game/src/stories-laws.css", "transferredSha256"]]) {
 const info = m.inputs[key + "Integration"]; assert.equal(m.sha256[file], info[field], key + " transfer hash");
}
assert.equal(m.sha256["Game/src/chamber-institutional.css"], m.inputs.institutionalIntegration.files["tools/qa/chamber-institutional-refinement/chamber-institutional.css"].transferredSha256);
assert.equal(m.sha256["Game/src/chamber-institutional.js"], m.inputs.institutionalIntegration.files["tools/qa/chamber-institutional-refinement/chamber-institutional.js"].transferredSha256);
assert.equal(m.sha256["Game/src/chamber-art.css"], m.inputs.lanes.art.files["tools/qa/chamber-art-coherence/chamber-art.css"].transferredSha256);
assert.equal(m.sha256["Game/src/chamber-art.js"], m.inputs.lanes.art.files["tools/qa/chamber-art-coherence/chamber-art.js"].transferredSha256);
assert.equal(m.inputs.lanes.theme.imported, undefined); assert.equal(m.inputs.lanes.art.imported, undefined);
assert.equal(m.inputs.adapterBoundary.schema, "federalis.chamber-adapter/1");
assert.deepEqual(m.inputs.adapterBoundary.viewSlots, ["office", "elections", "press", "poll", "legislature", "executive", "night"]);
assert.equal(m.inputs.namespace.preview, "federalis.compare12.");
assert.deepEqual(m.inputs.namespace.previousPreviews, ["federalis.compare11.", "federalis.compare10.", "federalis.compare09.", "federalis.compare08.", "federalis.compare07.", "federalis.compare06.", "federalis.compare05."]);
assert.deepEqual(m.inputs.unifiedDesignControls.fields, ["opening", "shell", "elections", "press", "legislature", "executive", "night", "theme", "people", "courts", "stories", "laws", "refine", "national"]);
assert.equal(m.inputs.pending["295"].status, "not_imported"); assert.equal(m.inputs.pending["299"].status, "not_imported"); assert.equal(m.inputs.pending["293"], undefined);
for (const [k, hash] of Object.entries(m.sha256)) {
 const bytes = fs.readFileSync(path.join(root, k));
 assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"), hash, k);
 assert(!k.toLowerCase().endsWith(".zip") && bytes.subarray(0, 4).toString("hex") !== "504b0304", k);
}
assert.equal(m.payloadFiles, Object.keys(m.sha256).length + 1);
assert(-1 === Object.keys(m.sha256).findIndex(k => /old-save[.]js|courts-judicial-classification|desktop-security-closure[.]test/.test(k)), "host tooling is excluded");
for (const f of ["Game/src/nightview.js", "Game/src/night.css", "Game/src/chamber-adapter.js", "Game/src/chamber-foundation.css", "Game/src/chamber-lanes.js", "Game/src/people-courts.css", "Game/src/stories-laws.css", "Game/src/chamber-institutional.css", "Game/src/chamber-institutional.js", "Game/src/comparison-v8.css", "Game/src/natview.js", "Game/src/natview.css", "Game/src/install.js", "Game/src/preview.js"]) assert.ok(m.sha256[f], f + " present");
assert.equal(m.sha256["Game/src/natview.js"], m.inputs.sourceIntegrity.files["src/natview.js"].lfSha256, "CH19 natview.js transfer hash");
assert.equal(m.sha256["Game/src/natview.css"], m.inputs.sourceIntegrity.files["src/natview.css"].lfSha256, "CH19 natview.css transfer hash");
assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(root, "Game/src/opening.css"))).digest("hex"), m.inputs.openingC.files["opening.css"].sha256, "Opening C opening.css");
assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(root, "Game/src/opening.js"))).digest("hex"), m.inputs.openingC.files["opening.js"].previewSha256, "Opening C preview dispatcher opening.js");
assert.equal(m.inputs.openingC.files["opening.js"].sha256, "c4eb1a9d302a2e99a1537a9a8564ab2ca04a6793ec29fc44d157930cac0acb30", "Opening C source opening.js pin");
assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(root, "Game/assets/scenes/legislative-chamber.webp"))).digest("hex"), m.inputs.openingC.files["legislative-chamber.webp"].sha256, "Opening C plate");
const presets = ["original", "ink", "studio", "dusk"], scenes = ["title", "office", "elections", "press", "poll", "executive", "legislature", "night"];
for (const w of ["1280", "1440"]) {
 for (const p of presets) for (const s of scenes) assert.ok(m.sha256[`Screens/${w}-${p}-${s}.jpg`], `${w}-${p}-${s}`);
 for (const s of scenes) assert.ok(m.sha256[`Screens/${w}-foundation-${s}.jpg`], `${w}-foundation-${s}`);
 for (const l of ["original", "M1", "M2", "A", "B"]) assert.ok(m.sha256[`Screens/${w}-leg-${l}.jpg`], `${w}-leg-${l}`);
 for (const e of ["original", "a", "b"]) assert.ok(m.sha256[`Screens/${w}-exec-${e}.jpg`], `${w}-exec-${e}`);
 for (const n of ["original", "a", "b"]) assert.ok(m.sha256[`Screens/${w}-night-${n}.jpg`], `${w}-night-${n}`);
 for (const c of ["chamber-a-office", "chamber-b-office"]) assert.ok(m.sha256[`Screens/${w}-${c}.jpg`], `${w}-${c}`);
 for (const c of ["elections-D", "elections-E", "press-C", "press-D", "poll-C", "poll-D"]) assert.ok(m.sha256[`Screens/${w}-${c}.jpg`], `${w}-${c}`);
 for (const c of ["people-A", "people-B", "courts-A", "courts-B", "stories-A", "stories-B", "laws-A", "laws-B", "draft-A", "draft-B", "leg-A-classic", "exec-a-classic", "shell-a-office", "shell-b-office", "foundation-executive-b"]) assert.ok(m.sha256[`Screens/${w}-${c}.jpg`], `${w}-${c}`);
 for (const c of ["national-A-nation", "national-A-economy", "national-A-energy", "national-A-justice", "national-A-history", "national-B-nation"]) assert.ok(m.sha256[`Screens/${w}-${c}.jpg`], `${w}-${c}`);
}
const { runToNight } = require("./election-night-fixtures.js");
const nightSave = runToNight(1, "OH", "D", "ush", "strong").save;
const govFixture = `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;`;
(async () => {
 const b = await require("playwright").chromium.launch({ args: ["--disable-gpu"] });
 try {
  const p = await b.newPage({ offline: true, viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(20000);
  const errors = [];
  p.on("pageerror", e => errors.push(e.message)); p.on("console", e => { if (e.type() === "error") errors.push(e.text()); });
  p.on("request", r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
  const file = pathToFileURL(path.join(root, m.entry)).href;
  const game = pathToFileURL(path.join(root, "Game/index.html")).href;
  await p.goto(file);
  for (const size of ["1440", "1280"]) for (const scene of scenes) {
   await p.selectOption("#size", size); await p.selectOption("#scene", scene);
   assert(await p.evaluate(async () => {
    const groups = ["#presets .shot img", "#found-grid .shot img", "#leg-grid .shot img", "#exec-grid .shot img", "#night-grid .shot img", "#chamber01-grid .shot img", "#chamber02-grid .shot img", "#people-grid .shot img", "#sl-grid .shot img", "#refine-grid .shot img", "#national-grid .shot img"];
    const counts = [];
    for (const g of groups) { const imgs = [...document.querySelectorAll(g)]; await Promise.all(imgs.map(i => i.decode())); counts.push(imgs.length); }
    return JSON.stringify(counts) === JSON.stringify([4, 1, 5, 3, 3, 2, 6, 4, 6, 6, 6]) && document.body.scrollWidth <= innerWidth;
   }), `gallery ${size} ${scene}`);
  }
  await p.locator(".shot").first().click(); await p.keyboard.press("ArrowRight");
  assert.equal(await p.locator("dialog[open]").count(), 1, "lightbox opens"); await p.keyboard.press("Escape");
  assert.equal(await p.locator("dialog[open]").count(), 0, "Escape closes the lightbox");
  assert.equal(await p.locator("a.primary").count(), 1);
  for (const [attr, count] of [["look", 4], ["foundation", 1], ["leg", 5], ["exec", 3], ["night", 3], ["chamber01", 2], ["chamber02", 6], ["people", 2], ["courts", 2], ["stories", 2], ["laws", 2], ["draft", 2], ["refine", 6], ["national", 6]]) assert.equal(await p.locator(`a[data-${attr}]`).count(), count, "gallery links " + attr);
  for (const key of presets) {
   await p.goto(file); await p.locator(`a[data-look="${key}"]`).click(); await p.waitForURL(new RegExp("look=" + key));
   assert(await p.evaluate(k => MN.on && Preview.fields.every((f, i) => Preview[f] === Preview.presets[k][i]) && Preview.fields.length === 14 && Preview.national === "original", key), "preset " + key);
   const lanes = await p.evaluate(() => ({ pp: document.body.getAttribute("data-pp"), pc: document.body.getAttribute("data-pc"), ss: document.body.getAttribute("data-ss"), sl: document.body.getAttribute("data-sl") }));
   const exp = key === "original" ? ["null", "null", "null", "null"] : key === "studio" ? ["b", "b", "b", "b"] : ["a", "a", "a", "a"];
   assert.deepEqual([String(lanes.pp), String(lanes.pc), String(lanes.ss), String(lanes.sl)], exp, key + " lane attributes at menu");
   if (key === "original") assert(await p.evaluate(() => !document.documentElement.hasAttribute("data-ch-theme") && Chamber.status().theme === null), "original removes foundation theme");
   else assert(await p.evaluate(() => document.documentElement.getAttribute("data-ch-theme") === "foundation" && Chamber.status().theme === "foundation" && window.__NIGHT_VARIANT__ === (Preview.night === "original" ? "" : Preview.night)), "preset " + key + " foundation");
   await p.keyboard.press("Alt+g"); await p.click('#designs [value="original"]'); await p.click('#designs [value="apply"]');
   assert(await p.locator(".mn-title").isVisible(), key + " original switch");
   assert(await p.evaluate(() => !document.documentElement.hasAttribute("data-ch-theme") && Chamber.status().theme === null && !document.body.hasAttribute("data-pp") && !document.body.hasAttribute("data-pc") && !document.body.hasAttribute("data-ss") && !document.body.hasAttribute("data-sl")), key + " original removes lanes");
   await p.click(".baseline-look"); await p.click('#designs [value="dusk"]'); await p.click('#designs [value="apply"]');
   assert(await p.locator(".op-C").isVisible(), key + " dusk switch"); assert(await p.evaluate(() => document.documentElement.getAttribute("data-ch-theme") === "foundation"));
  }
  await p.goto(file); await p.locator('a[data-foundation="foundation"]').click(); await p.waitForURL(/theme=foundation/);
  assert(await p.evaluate(() => Preview.theme === "foundation" && Chamber.status().theme === "foundation"), "foundation link applies foundation");
  await p.goto(game + "?look=dusk");
  const opening = await p.evaluate(() => {
   const el = document.querySelector(".op-C"), h = document.querySelector(".op-C h1");
   const read = () => { const c = getComputedStyle(el), hc = getComputedStyle(h); return { plate: new RegExp("legislative-chamber[.]webp").test(c.backgroundImage), color: c.color, hColor: hc.color, hFont: hc.fontFamily, theme: document.documentElement.getAttribute("data-ch-theme") }; };
   const a = read(); document.documentElement.removeAttribute("data-ch-theme"); const clean = read(); document.documentElement.setAttribute("data-ch-theme", "foundation"); const back = read();
   return { opC: !!el, a, clean, back, same: a.plate === clean.plate && a.color === clean.color && a.hColor === clean.hColor && a.hFont === clean.hFont && JSON.stringify([a.color, a.hColor, a.hFont]) === JSON.stringify([back.color, back.hColor, back.hFont]) };
  });
  assert.equal(opening.opC, true); assert.equal(opening.a.plate, true, "Opening C uses the approved legislative-chamber.webp"); assert.equal(opening.same, true, "Opening C unchanged by foundation tokens");
  const openingCh = await p.evaluate(() => { const read = () => { const el = document.querySelector(".op-C"), h = document.querySelector(".op-C h1"); const c = getComputedStyle(el), hc = getComputedStyle(h); return { plate: new RegExp("legislative-chamber[.]webp").test(c.backgroundImage), color: c.color, hColor: hc.color, hFont: hc.fontFamily }; }; const a = read(); const out = []; for (const th of ["chamber-a", "chamber-b"]) { Preview.theme = th; render(); out.push({ same: JSON.stringify(read()) === JSON.stringify(a), body: document.body.classList.contains("chm"), chm: document.body.getAttribute("data-chm") }); } Preview.theme = "foundation"; render(); return out; });
  assert(openingCh.every(x => x.same && x.body), "Opening C unchanged under Chamber 01 themes"); assert.equal(openingCh[0].chm, "a"); assert.equal(openingCh[1].chm, "b");
  await p.keyboard.press("Alt+g");
  const note = await p.locator("#lanes-note").innerText();
  for (const text of ["Interface shell: Claude (Chamber 08/11) — integrated in this preview (PRs #294 + #297)", "Shared theme: Claude (Chamber 01) — integrated in this preview (PR #287)", "Scene art: Freebuff 2 (Chamber 02) — integrated in this preview (PR #289)", "People and Courts: Claude (Chamber 04) — integrated in this preview (PR #288)", "Stories, laws and drafting: Claude (Chamber 05) — integrated in this preview (commit b488f1a9)", "Institutional refinement: Freebuff 2 (Chamber 06) — integrated in this preview (PR #291)", "National screens: Claude (Chamber 16/19) — integrated in this preview (PR #306)"]) assert.ok(note.includes(text), "Designs lane note " + text);
  await p.locator('#designs [name="theme"]').selectOption("original"); await p.click('#designs [value="apply"]');
  assert(await p.evaluate(() => !document.documentElement.hasAttribute("data-ch-theme") && Chamber.status().theme === null), "dialog removes theme");
  await p.keyboard.press("Alt+g"); await p.locator('#designs [name="theme"]').selectOption("foundation"); await p.click('#designs [value="apply"]');
  assert(await p.evaluate(() => document.documentElement.getAttribute("data-ch-theme") === "foundation" && Chamber.status().theme === "foundation"), "dialog applies theme");
  // CH19 national screens in the extracted build: Designs field, Settings sync and ?nat override.
  await p.evaluate(() => { newGame({ st:"OH", pt:"D", sd:42, ix:-40, se:"comp", nm:"National Check", age:36, bg:"teacher", pri:["edu","hlt"], start:"office" }); G.intro=0; G.inbox=[]; G.off=0; syncSeat(); for (let i=0;i<6;i++) tick(1); G.cap=4; MN.on=0; tab="State"; Preview.theme="original"; Preview.national="original"; render(); });
  await p.keyboard.press("Alt+g"); await p.locator('#designs [name="national"]').selectOption("A"); await p.click('#designs [value="apply"]');
  assert(await p.evaluate(() => Preview.national === "A" && ST.nat === 1 && !!document.querySelector(".nv-head")), "extracted Designs National A renders");
  await p.keyboard.press("Alt+g"); await p.locator('#designs [name="national"]').selectOption("B"); await p.click('#designs [value="apply"]');
  assert(await p.evaluate(() => Preview.national === "B" && ST.nat === 2 && document.querySelectorAll(".nv-tile").length === 50), "extracted Designs National B tile map renders");
  await p.keyboard.press("Alt+g"); await p.locator('#designs [name="national"]').selectOption("A"); await p.click('#designs [value="apply"]');
  await p.evaluate(() => { tab = "Economy"; render(); });
  assert(await p.evaluate(() => document.querySelectorAll(".nv-bv").length >= 3), "CH22 Economy bar value labels render");
  await p.evaluate(() => { tab = "Justice"; render(); });
  assert(await p.evaluate(() => !!document.querySelector(".nv-attr") && /Of every 100 offenses/.test(document.querySelector(".nv-attr").textContent) && document.querySelectorAll(".nv-attr tbody tr").length === 4), "CH22 Justice attrition table renders");
  await p.evaluate(() => { tab = "History"; HSUB = "world"; render(); });
  const hist = await p.evaluate(() => ({ stops: document.querySelectorAll(".nv-ev[tabindex='0']").length, evs: document.querySelectorAll(".nv-ev").length }));
  assert.equal(hist.stops, 1, "CH22 History roving tab stop: " + JSON.stringify(hist));
  if (hist.evs > 1) {
   await p.locator(".nv-ev").first().focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(100);
   const a = await p.evaluate(() => NVEV); await p.keyboard.press("ArrowRight"); await p.waitForTimeout(100);
   const b = await p.evaluate(() => ({ ev: NVEV, focus: document.activeElement && document.activeElement.id }));
   assert.ok(b.ev !== a && b.focus === "nvev-" + b.ev, "CH22 History arrow navigation: " + JSON.stringify({ a, b }));
  }
  await p.keyboard.press("Alt+g"); await p.locator('#designs [name="national"]').selectOption("original"); await p.click('#designs [value="apply"]');
  assert(await p.evaluate(() => Preview.national === "original" && ST.nat === 0 && !document.querySelector(".nv-head")), "extracted Designs Original restores standard screen");
  await p.goto(game + "?nat=2&look=original");
  await p.evaluate(() => { newGame({ st:"OH", pt:"D", sd:42, ix:-40, se:"comp", nm:"National Check", age:36, bg:"teacher", pri:["edu","hlt"], start:"office" }); G.intro=0; G.inbox=[]; G.off=0; syncSeat(); for (let i=0;i<6;i++) tick(1); G.cap=4; MN.on=0; tab="State"; render(); });
  assert(await p.evaluate(() => Preview.national === "B" && ST.nat === 2 && !!document.querySelector(".nv-tilemap")), "extracted ?nat=2 opens National B");
  await p.goto(game + "?look=dusk");
  // Real carry decision click.
  await p.evaluate(() => {
   newGame({ st: "OH", pt: "D", sd: 41, ix: -40, se: "comp", nm: "Carry Check", start: "office" });
   G.intro = 0; G.off = 0; syncSeat(); G.cap = 4; G.inbox = []; MN.on = 0;
   const b = mkB("Carrier Test Act", [{ t: "sp", k: "inf", d: 40, o: 1 }], { id: 0, p: G.me.p }, h0(), G.bid++); fileBill(b, "SH", false); b.org = "SH"; b.ch = "SS"; b.st = "committee"; carryPick(b, "SS"); tab = "Office"; render();
  });
  const carryBtn = p.locator('.office-desk button[onclick^="inboxAct("]').filter({ hasText: /Keep / }).first();
  assert.equal(await carryBtn.count(), 1, "carry decision visible in extracted build"); await carryBtn.click();
  assert(await p.evaluate(() => { const it = G.inbox.find(i => i.k === "carry" && i.st === "done"); return !!it && /will carry it in the State Senate/.test(it.res); }), "carry decision resolves through the real control");
  // Chamber 01 Office themes and reversibility.
  await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 42, ix: -40, se: "comp", nm: "Dana Whitfield", start: "office" }); G.intro = 0; G.off = 0; syncSeat(); G.cap = 4; MN.on = 0; tab = "Office"; Preview.theme = "chamber-a"; render(); });
  for (const th of ["chamber-a", "chamber-b"]) {
   await p.keyboard.press("Alt+g"); await p.locator('#designs [name="theme"]').selectOption(th); await p.click('#designs [value="apply"]');
   const got = await p.evaluate(() => ({ theme: Chamber.status().theme, attr: document.documentElement.getAttribute("data-ch-theme"), body: document.body.classList.contains("chm"), chm: document.body.getAttribute("data-chm"), office: !!document.querySelector(".view[data-screen=Office] .office-head"), proto: document.documentElement.classList.contains("proto") || document.documentElement.classList.contains("proto-a") || document.documentElement.classList.contains("proto-b") }));
   assert.equal(got.theme, th); assert.equal(got.attr, th); assert.equal(got.body, true); assert.equal(got.chm, th === "chamber-a" ? "a" : "b"); assert.equal(got.office, true, "Chamber 01 Office renders " + th); assert.equal(got.proto, false, "Chamber 01 suppresses older proto shell classes");
  }
  await p.keyboard.press("Alt+g"); await p.locator('#designs [name="theme"]').selectOption("original"); await p.click('#designs [value="apply"]');
  assert(await p.evaluate(() => Chamber.status().theme === null && !document.body.classList.contains("chm") && document.body.getAttribute("data-chm") === null && !document.documentElement.hasAttribute("data-ch-theme") && Preview.shell === "A" && document.body.getAttribute("data-shell") === "a"), "Original removes Chamber 01 attributes and keeps the chosen shared Ledger shell");
  // Chamber 02 Elections/Press.
  await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 21, ix: -40, start: "citizen", pri: ["edu", "hlt"], se: "comp" }); G.intro = 0; MN.on = 0; G.me.gr.sig = grSigNeed() + 50; G.cash = 60; setRun("seat"); G.cap = 4; tab = "Elections"; Preview.elections = "D"; Preview.press = "original"; render(); });
  await p.evaluate(() => { window.__s0 = saveText(); });
  for (const mode of ["D", "E"]) {
   await p.keyboard.press("Alt+g"); await p.locator('#designs [name="elections"]').selectOption(mode); await p.click('#designs [value="apply"]');
   const info = await p.evaluate(() => ({ console: !!document.querySelector(".ca-el.ca-el-console"), folio: !!document.querySelector(".ca-el.ca-el-folio"), save: saveText() === window.__s0 }));
   assert.equal(info.console, mode === "D"); assert.equal(info.folio, mode === "E"); assert.equal(info.save, true);
  }
  await p.keyboard.press("Alt+g"); await p.locator('#designs [name="elections"]').selectOption("original"); await p.click('#designs [value="apply"]'); await p.locator('.rail [aria-label="Press"]').click();
  for (const [mode, plate] of [["C", true], ["D", false]]) {
   await p.keyboard.press("Alt+g"); await p.locator('#designs [name="press"]').selectOption(mode); await p.click('#designs [value="apply"]');
   const info = await p.evaluate(() => ({ press: !!document.querySelector(".ca-press"), plate: !!document.querySelector(".ca-plate-img"), save: saveText() === window.__s0 }));
   assert(info.press, "Press " + mode + " mounted"); assert.equal(info.plate, plate); assert.equal(info.save, true);
   await p.locator('[data-ca="poll"]').first().click();
   assert(await p.evaluate(() => !!document.querySelector(".ca-press") && !!document.querySelector(".ca-poll-grid") && saveText() === window.__s0), "Poll " + mode + " mounted");
  }
  await p.keyboard.press("Alt+g"); await p.locator('#designs [name="press"]').selectOption("original"); await p.click('#designs [value="apply"]');
  // Gallery links for transferred lanes and refinement.
  await p.goto(file);
  for (const [attr, val, field, expected] of [["people", "A", "people", "A"], ["people", "B", "people", "B"], ["courts", "A", "courts", "A"], ["courts", "B", "courts", "B"], ["stories", "A", "stories", "A"], ["stories", "B", "stories", "B"], ["laws", "A", "laws", "A"], ["laws", "B", "laws", "B"], ["draft", "A", "laws", "A"], ["draft", "B", "laws", "B"], ["refine", "leg-A", "legislature", "A"], ["refine", "leg-B", "legislature", "B"], ["refine", "exec-a", "executive", "a"], ["refine", "exec-b", "executive", "b"], ["refine", "leg-A-classic", "refine", "classic"], ["refine", "exec-a-classic", "refine", "classic"]]) {
   await p.goto(file); await p.locator(`a[data-${attr}="${val}"]`).click(); await p.waitForURL(/Game\/index\.html/); await p.waitForFunction(() => typeof Preview !== "undefined" && typeof MN !== "undefined");
   const got = await p.evaluate(f => ({ field: Preview[f], refine: Preview.refine }), field);
   assert.equal(got.field, expected, `gallery link ${attr}=${val} sets ${field}`);
   if (attr === "refine") assert.equal(got.refine, val.endsWith("classic") ? "classic" : "on", `gallery link refine=${val}`);
  }
  // Extracted Legislature links and classic/refined behavior with real Project vote click.
  for (const leg of ["original", "M1", "M2", "A", "B"]) {
   await p.goto(file); await p.locator(`a[data-leg="${leg}"]`).click(); await p.waitForURL(new RegExp("leg=" + leg));
   assert.equal(await p.evaluate(() => Preview.legislature), leg);
   await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 42, ix: -40, se: "comp", nm: "Extract Check", age: 36, app: lkRand(42, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.off = 0; syncSeat(); G.cap = 4; MN.on = 0; tab = "Legislature"; CHV = "SH"; HM = "party"; render(); });
   const info = await p.evaluate(() => { const v = document.querySelector("main.view"); return { lgx: v.querySelector(".lgx")?.getAttribute("data-lg") || null, m1: !!v.querySelector(".lgs-M1"), m2: !!v.querySelector(".lgs-M2"), tabs: v.querySelectorAll(".tabs").length, seats: v.querySelectorAll("g.seat").length, cir: !!v.querySelector(".lgx.cir-refined"), oldMast: !!v.querySelector(".lgx-a-mast,.lgx-b-mast") }; });
   if (leg === "original") assert(info.tabs === 1 && !info.lgx && !info.m1 && !info.m2 && !info.cir); if (leg === "M1") assert(info.m1 && !info.m2 && !info.lgx && !info.cir); if (leg === "M2") assert(info.m2 && !info.m1 && !info.lgx && !info.cir); if (leg === "A") assert.equal(info.lgx, "institutional"); if (leg === "B") assert.equal(info.lgx, "operations");
   if (leg === "A" || leg === "B") assert(info.cir && !info.oldMast, leg + " refined by default");
   assert.equal(info.seats, 99, leg + " seats");
   if (leg === "A") {
    const before = await p.evaluate(() => saveText());
    const click = await p.evaluate(() => { const b = document.querySelector(".lgx-biz-row .lgx-btn"); return b ? { text: b.textContent.trim(), aria: b.getAttribute("aria-label") } : null; });
    if (click) { assert.ok(click.aria.includes("Project vote"), "Project vote aria-label includes visible text: " + JSON.stringify(click)); await p.locator(".lgx-biz-row .lgx-btn").first().click(); assert.match(await p.evaluate(() => HM), /^b[0-9]+$/); assert.equal(await p.evaluate(t => saveText() === t, before), true, "Project vote does not mutate save"); }
   }
  }
  await p.goto(file); await p.locator('a[data-refine="leg-A-classic"]').click(); await p.waitForURL(/Game\/index\.html/); await p.waitForFunction(() => typeof Preview !== "undefined" && typeof newGame !== "undefined");
  await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 42, ix: -40, se: "comp", nm: "Extract Check", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.off = 0; syncSeat(); G.cap = 4; MN.on = 0; tab = "Legislature"; CHV = "SH"; HM = "party"; render(); });
  assert(await p.evaluate(() => Preview.refine === "classic" && !!document.querySelector(".lgx-a-mast") && !document.querySelector(".lgx.cir-refined")), "classic gallery link restores released Legislature A");
  await p.keyboard.press("Alt+g"); await p.locator('#designs [name="refine"]').selectOption("on"); await p.click('#designs [value="apply"]');
  assert(await p.evaluate(() => !!document.querySelector(".lgx.cir-refined") && !document.querySelector(".lgx-a-mast")), "Designs Refinement On restores institutional refinement");
  // Executive links, refined/classic and real Sign/Veto decisions.
  for (const ex of ["original", "a", "b"]) {
   await p.goto(file); await p.locator(`a[data-exec="${ex}"]`).click(); await p.waitForURL(new RegExp("executive=" + ex));
   assert.equal(await p.evaluate(() => Preview.executive), ex);
   await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.inbox = []; for (let i = 0; i < 13; i++) tick(1); G.en = null; G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 4; MN.on = 0; tab = "Executive"; render(); });
   const info = await p.evaluate(() => { const v = document.querySelector("main.view"); return { xg: v.querySelector(".xg")?.getAttribute("data-xg") || null, a: !!v.querySelector(".xg-a"), b: !!v.querySelector(".xg-b"), hero: v.querySelectorAll(".xhero").length, stexg: ST.exg, cir: !!v.querySelector(".xg.cir-exec") }; });
   if (ex === "original") assert(!info.xg && !info.a && !info.b && info.hero >= 1 && !info.cir); if (ex === "a") assert(info.a && !info.b && info.xg === "a" && info.hero === 1 && info.stexg === "a" && info.cir); if (ex === "b") assert(info.b && !info.a && info.xg === "b" && info.hero === 1 && info.stexg === "b" && info.cir);
  }
  await p.goto(file); await p.locator('a[data-refine="exec-a-classic"]').click(); await p.waitForURL(/Game\/index\.html/); await p.waitForFunction(() => typeof Preview !== "undefined" && typeof newGame !== "undefined");
  await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.inbox = []; for (let i = 0; i < 13; i++) tick(1); G.en = null; G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 4; MN.on = 0; tab = "Executive"; render(); });
  assert(await p.evaluate(() => Preview.refine === "classic" && !!document.querySelector(".xg-a") && !document.querySelector(".xg.cir-exec")), "classic gallery link restores released Executive A");
  await p.evaluate(() => { Preview.refine = "on"; render(); });
  const sign = await p.evaluate(() => { const b = [...document.querySelectorAll(".xg-a button")].find(x => /^Sign/.test(x.textContent.trim())); if (!b) return null; const m = (b.getAttribute("onclick") || "").match(/x([0-9]+)/); b.click(); return { id: m && m[1], act: m ? G.act["x" + m[1]] : null }; });
  assert(sign && sign.id && sign.act === 1, "Executive A Sign records the real decision");
  const veto = await p.evaluate(() => { const b = [...document.querySelectorAll(".xg-a button")].find(x => /^Veto/.test(x.textContent.trim())); if (!b) return null; const m = (b.getAttribute("onclick") || "").match(/x([0-9]+)/); b.click(); return { id: m && m[1], act: m ? G.act["x" + m[1]] : null }; });
  assert(veto && veto.id && veto.act === 0, "Executive A Veto records the real decision");
  await p.evaluate(() => { Preview.executive = "b"; render(); });
  const signB = await p.evaluate(() => { const b = [...document.querySelectorAll(".xg-b button")].find(x => /^Sign/.test(x.textContent.trim())); if (!b) return null; const m = (b.getAttribute("onclick") || "").match(/x([0-9]+)/); b.click(); return { id: m && m[1], act: m ? G.act["x" + m[1]] : null }; });
  assert(signB && signB.id && signB.act === 1, "Executive B Sign records the real decision");
  // People, Courts, Stories, Laws, Drafting live in the extracted build.
  await p.evaluate(govFixture); await p.evaluate(() => { window.__g0 = saveText(); });
  for (const mode of ["A", "B"]) {
   await p.keyboard.press("Alt+g"); await p.locator('#designs [name="people"]').selectOption(mode); await p.click('#designs [value="apply"]');
   await p.locator('.rail [aria-label="People"]').click();
   const info = await p.evaluate(() => ({ attr: document.body.getAttribute("data-pp"), cards: document.querySelectorAll(".person-card").length, pts: document.querySelectorAll(".person-card .pt").length, labelled: document.querySelectorAll(".person-card[aria-label]").length, save: saveText() === window.__g0 }));
   assert.equal(info.attr, mode.toLowerCase()); assert.ok(info.cards >= 9); assert.equal(info.pts, info.cards, "People " + mode + " portrait per colleague"); assert.equal(info.labelled, 0, "People " + mode + " content-named cards"); assert.equal(info.save, true);
   await p.locator(".person-card").first().click(); await p.waitForTimeout(200);
   assert(await p.evaluate(() => !!document.querySelector(".drawer") && /Profile|relationship/i.test(document.body.innerText)), "People " + mode + " dossier opens");
   await p.evaluate(() => { PRO = null; if (typeof closeDw === "function") closeDw(); else render(); });
  }
  for (const mode of ["A", "B"]) {
   await p.keyboard.press("Alt+g"); await p.locator('#designs [name="courts"]').selectOption(mode); await p.click('#designs [value="apply"]');
   await p.locator('.rail [aria-label="Courts"]').click();
   const info = await p.evaluate(() => ({ attr: document.body.getAttribute("data-pc"), justices: document.querySelectorAll(".jus").length, pts: document.querySelectorAll(".jus .pt").length, cases: document.querySelectorAll(".judicial-case button").length, save: saveText() === window.__g0 }));
   assert.equal(info.attr, mode.toLowerCase()); assert.ok(info.justices >= 9); assert.equal(info.pts, info.justices, "Courts " + mode + " portrait per justice"); assert.equal(info.save, true);
   if (info.cases > 0) { await p.locator(".judicial-case button").first().click(); await p.waitForTimeout(200); assert(await p.evaluate(() => !!document.querySelector(".drawer, .case-file, .court-case") || /Case|docket|ruling/i.test(document.querySelector("main.view")?.innerText || "")), "Courts " + mode + " case detail opens"); await p.evaluate(() => { if (typeof closeDw === "function") closeDw(); else { PRO = null; render(); } }); }
  }
  for (const mode of ["A", "B"]) {
   await p.keyboard.press("Alt+g"); await p.locator('#designs [name="stories"]').selectOption(mode); await p.click('#designs [value="apply"]');
   await p.locator('.rail [aria-label="Stories"]').click();
   const info = await p.evaluate(() => ({ attr: document.body.getAttribute("data-ss"), side: !!document.querySelector(".side-files"), options: document.querySelectorAll(".case .opts button.av").length, save: saveText() === window.__g0 }));
   assert.equal(info.attr, mode.toLowerCase()); assert(info.side, "Stories " + mode + " side files"); assert.ok(info.options > 0, "Stories " + mode + " real options: " + info.options); assert.equal(info.save, true);
   await p.locator(".side-files>summary").first().click(); assert.equal(await p.evaluate(() => document.querySelector(".side-files").open), true, "Stories " + mode + " side files open");
  }
  for (const mode of ["A", "B"]) {
   await p.keyboard.press("Alt+g"); await p.locator('#designs [name="laws"]').selectOption(mode); await p.click('#designs [value="apply"]');
   await p.locator('.rail [aria-label="Laws"]').click();
   const info = await p.evaluate(() => ({ attr: document.body.getAttribute("data-sl"), details: document.querySelectorAll("main details").length, save: saveText() === window.__g0 }));
   assert.equal(info.attr, mode.toLowerCase()); assert.ok(info.details > 0, "Laws " + mode + " has real details"); assert.equal(info.save, true);
   await p.locator("main details summary").first().click(); assert.equal(await p.evaluate(() => !!document.querySelector("main details[open]")), true, "Laws " + mode + " details open");
   await p.locator('.rail [aria-label="Drafting"]').click();
   assert.equal(await p.evaluate(() => document.body.getAttribute("data-sl")), mode.toLowerCase(), "Draft follows laws");
   const draftStyle = await p.evaluate(() => { const cs = e => e ? getComputedStyle(e) : null, ttl = document.querySelector("#ttl"), tx = document.querySelector("#tx"); return { cmd: cs(document.querySelector(".draft-command"))?.borderRadius || "", ttl: cs(ttl)?.fontSize || "", tx: cs(tx)?.backgroundImage || "" }; });
   assert.equal(draftStyle.cmd, "0px", "Draft " + mode + " bill-paper command rule"); assert.equal(draftStyle.ttl, "28px", "Draft " + mode + " serif title field"); assert.ok(draftStyle.tx.includes("repeating-linear-gradient"), "Draft " + mode + " ruled legislative paper");
   await p.fill("#ttl", "Tenant Protection Act"); await p.fill("#tx", "Cap rent increases at 3 percent a year.");
   await p.getByRole("button", { name: "Analyze bill" }).first().click(); await p.waitForTimeout(350);
   assert(await p.evaluate(() => /rent/i.test(document.querySelector("main").innerText) && !!document.querySelector("#dst") && saveText() === window.__g0), "Draft " + mode + " analyzes the bill without mutating save");
   await p.evaluate(() => { dfReset(); render(); });
  }
  await p.keyboard.press("Alt+g"); await p.locator('#designs [name="people"]').selectOption("original"); await p.locator('#designs [name="courts"]').selectOption("original"); await p.locator('#designs [name="stories"]').selectOption("original"); await p.locator('#designs [name="laws"]').selectOption("original"); await p.click('#designs [value="apply"]');
  assert(await p.evaluate(() => !document.body.hasAttribute("data-pp") && !document.body.hasAttribute("data-pc") && !document.body.hasAttribute("data-ss") && !document.body.hasAttribute("data-sl")), "Original removes every lane body attribute");
  // Night links and live switch.
  for (const key of ["original", "a", "b"]) {
   await p.goto(file); await p.locator(`a[data-night="${key}"]`).click(); await p.waitForURL(new RegExp("night=" + (key === "original" ? "original" : key.toUpperCase())));
   const expect = key === "original" ? "original" : key.toUpperCase(); assert.equal(await p.evaluate(() => Preview.night), expect);
   await p.evaluate(t => { const r0 = render; render = function () {}; try { if (!loadText(t)) throw Error("night fixture"); G.en.seen = 0; G.en.t = 99; tab = "Elections"; MN.on = 0; } finally { render = r0; } render(); if (typeof ENT !== "undefined" && ENT) { clearInterval(ENT); ENT = null; } }, nightSave);
   const info = await p.evaluate(() => ({ variant: document.querySelector(".night")?.getAttribute("data-night-variant") || null, shipped: !!document.querySelector(".night.broadcast-night"), done: !!document.querySelector(".night .broadcast-result button"), text: document.querySelector(".night")?.textContent || "" }));
   if (key === "original") { assert.equal(info.variant, null); assert.ok(info.shipped); } else { assert.equal(info.variant, key.toUpperCase()); assert.ok(!info.shipped); assert.ok(info.text.includes("wins")); }
   assert.ok(info.done, "Night Continue present");
   await p.keyboard.press("Alt+g"); await p.locator('#designs [name="night"]').selectOption(key === "a" ? "B" : "A"); await p.click('#designs [value="apply"]');
   assert.equal(await p.evaluate(() => document.querySelector(".night")?.getAttribute("data-night-variant") || null), key === "a" ? "B" : "A", "dialog applies Election night change in place");
  }
  await p.keyboard.press("Escape");
  // CH29: extracted package keeps the CH27 playability corrections and the visible legislative guidance.
  await p.goto(game + "?look=original");
  await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 42, ix: -40, se: "comp", nm: "CH29 Check", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.inbox = []; G.off = 0; syncSeat(); for (let i = 0; i < 5; i++) tick(1); G.en = null; G.off = 0; syncSeat(); G.cap = 4; MN.on = 0; tab = "Elections"; render(); });
  await p.waitForTimeout(250);
  const ch27e = await p.evaluate(() => [...document.querySelectorAll(".view .career-task")].map(t => { const d = t.firstElementChild.getBoundingClientRect(), b = t.querySelector("button").getBoundingClientRect(), s = t.querySelector("small"); return { w: d.width, lines: s ? Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight)) : 0, below: b.top >= d.bottom - 1 }; }));
  assert.ok(ch27e.length >= 4 && ch27e.every(x => x.w >= 200 && x.lines <= 3 && x.below), "CH27 Elections tiles " + JSON.stringify(ch27e));
  await p.evaluate(() => { tab = "Legislature"; PRO = null; render(); }); await p.waitForTimeout(250);
  const ch27l = await p.evaluate(() => { const a = document.querySelector(".view .career-brief").getBoundingClientRect(), h = document.querySelector(".view .career-brief-head").getBoundingClientRect(), f = document.querySelector(".view svg").closest(".c").getBoundingClientRect(), g = document.querySelector(".view .career-brief-head p"), pr = g.getBoundingClientRect(), cs = getComputedStyle(g); return { agenda: a.height, head: h.height, floorTop: f.top, display: cs.display, visibility: cs.visibility, w: pr.width, h2: pr.height, text: g.textContent.trim() }; });
  assert.ok(ch27l.head <= 70 && ch27l.agenda <= 190 && ch27l.floorTop <= 500, "CH27 Legislature layout " + JSON.stringify(ch27l));
  assert.strictEqual(ch27l.text, "Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.");
  assert.ok(ch27l.display !== "none" && ch27l.visibility === "visible" && ch27l.w >= 120 && ch27l.h2 >= 16, "CH29 legislative guidance hidden " + JSON.stringify(ch27l));
  await p.evaluate(() => { tab = "News"; PRO = null; render(); }); await p.waitForTimeout(250);
  const ch27p = await p.evaluate(() => { const items = [...document.querySelectorAll(".ticker>span")].map(e => e.getBoundingClientRect()), tk = document.querySelector(".ticker"), lead = document.querySelector(".press-lead-title h3").getBoundingClientRect(); return { grid: getComputedStyle(tk).display, cols: new Set(items.map(i => Math.round(i.left))).size, n: items.length, leadBottom: lead.bottom }; });
  assert.ok(ch27p.grid === "grid" && ch27p.cols === 2 && ch27p.n >= 2 && ch27p.leadBottom <= 800, "CH27 Press layout " + JSON.stringify(ch27p));
  // CH37: extracted package keeps the V8.2 overlay wiring and the unique guidance visible; default national stays original.
  assert.equal(await p.evaluate(() => Object.values(Preview.presets).every(p => p[Preview.fields.indexOf("national")] === "original")), true, "presets keep national original");
  assert.equal(await p.evaluate(() => typeof officePressH === "function" && /excerpt/.test(officePressH.toString())), true, "CH37 overlay wraps officePressH in the extracted package");
  const ch37 = await p.evaluate(() => {
   const out = { theme: document.documentElement.getAttribute("data-ch-theme") };
   Preview.theme = "foundation"; Preview.national = "A"; tab = "Office"; PRO = null; render();
   const press = [...document.querySelectorAll(".office-press article p")].map(p => p.textContent);
   const main = document.querySelector(".office-main"), rail = document.querySelector(".office-rail");
   out.press = press; out.moved = document.querySelectorAll(".office-main [data-balanced]").length;
   out.gapAbs = main && rail ? Math.round(Math.abs(main.getBoundingClientRect().height - rail.getBoundingClientRect().height)) : -1;
   const heads = {};
   for (const [t, k] of [["State","nation"],["Economy","economy"],["Justice","justice"],["History","history"]]) { tab = t; render(); const h = document.querySelector(".nv-head"); heads[k] = h ? getComputedStyle(h, "::before").backgroundImage : ""; }
   tab = "Energy"; render(); const sky = document.querySelector(".nv-skywrap"); out.sky = sky ? getComputedStyle(sky, "::before").backgroundImage : "";
   const eh = document.querySelector(".nv-sky-ov h2"), ep = document.querySelector(".nv-sky"); out.energyClear = !eh || !ep || eh.getBoundingClientRect().bottom <= ep.getBoundingClientRect().top + 1;
   out.heads = heads;
   Preview.national = "original"; Preview.theme = "original"; tab = "Office"; render();
   out.noHeadAfterOriginal = !document.querySelector(".nv-head");
   return out;
  });
  assert.ok(ch37.press.every(t => t.length <= 230 || !t.endsWith("…")), "CH37 paper excerpts are not 150-char cut: " + JSON.stringify(ch37.press));
  assert.ok(ch37.gapAbs <= 400, "CH37 Office columns remain balanced: gap " + ch37.gapAbs);
  for (const [k, plate] of [["nation", "national-atlas.webp"], ["economy", "economic-office.webp"], ["history", "archives.webp"]]) assert.ok(ch37.heads[k].includes(plate), "CH37 painted header " + k + ": " + ch37.heads[k]);
  assert.equal(ch37.energyClear, true, "CH37 Energy title clears the pictogram");
  assert.ok(ch37.sky.includes("power-grid.webp"), "CH37 Energy painted grid band: " + ch37.sky);
  assert.ok(/radial-gradient/.test(ch37.heads.justice) || ch37.heads.justice !== "none", "CH37 justice procedural header: " + ch37.heads.justice);
  assert.ok(ch37.sky.includes("power-grid.webp"), "CH37 Energy grid painted band: " + ch37.sky);
  assert.equal(ch37.noHeadAfterOriginal, true, "CH37 original national untouched");
  const ch43 = await p.evaluate(async () => {
   const out = {};
   Preview.theme = "foundation"; Preview.national = "A"; tab = "Office"; PRO = null; render();
   const it = document.querySelector(".office-desk .it");
   const btn = document.querySelector('button[onclick*="pledge"]');
   out.itAnim = it ? getComputedStyle(it).animationName : "missing";
   out.btn = btn ? { fg: getComputedStyle(btn).color, bg: getComputedStyle(btn).backgroundColor } : null;
   tab = "State"; render();
   const rk = document.querySelector('.nv-rk[role="button"] .nv-rkl')?.closest(".nv-rk");
   out.rank = rk ? { visible: rk.querySelector(".nv-rkl").textContent.trim(), aria: rk.getAttribute("aria-label"), vb: rk.closest("svg").getAttribute("viewBox") } : null;
   tab = "Energy"; render();
   const es = document.querySelector(".nv-energy svg.nv-stack"), et = [...document.querySelectorAll(".nv-energy svg.nv-stack text")];
   const er = es ? es.getBoundingClientRect() : null;
   out.energy = es ? { vb: es.getAttribute("viewBox"), overflow: et.filter(t => { const b = t.getBoundingClientRect(); return b.width > 0 && (b.right > er.right + 1 || b.left < er.left - 1 || b.bottom > er.bottom + 1 || b.top < er.top - 1); }).map(t => t.textContent.slice(0, 30)) } : null;
   HSUB = "world"; tab = "History"; render();
   const hs = document.querySelector(".nv-hist svg.nv-tl"), ht = [...document.querySelectorAll(".nv-hist svg.nv-tl text")];
   out.historyFound = !!hs;
   const hr = hs ? hs.getBoundingClientRect() : null;
   out.history = hs ? { vb: hs.getAttribute("viewBox"), overflow: ht.filter(t => { const b = t.getBoundingClientRect(); return b.width > 0 && (b.right > hr.right + 1 || b.left < hr.left - 1 || b.bottom > hr.bottom + 1 || b.top < hr.top - 1); }).length } : null;
   Preview.national = "original"; Preview.theme = "original"; tab = "Office"; render();
   return out;
  });
  assert.equal(ch43.itAnim, "none", "CH43 Office decision animation disabled under foundation: " + JSON.stringify(ch43));
  assert.equal(ch43.btn && ch43.btn.bg, "rgb(244, 205, 133)", "CH43 pledge button keeps static brass background");
  assert.equal(ch43.btn && ch43.btn.fg, "rgb(38, 26, 16)", "CH43 pledge button keeps static dark text");
  assert.ok(ch43.rank && ch43.rank.visible && ch43.rank.aria.startsWith(ch43.rank.visible + " — "), "CH43 rank-strip accessible name starts with visible label: " + JSON.stringify(ch43.rank));
  assert.match(ch43.rank.vb, /^0 0 1000 124$/, "CH43 rank-strip viewBox bottom margin");
  assert.match(ch43.energy.vb || "", /^0 0 584 \d+$/, "CH43 Energy mix viewBox widened: " + JSON.stringify(ch43.energy));
  assert.deepEqual(ch43.energy.overflow, [], "CH43 Energy chart labels fit inside SVG");
  assert.equal(ch43.history.overflow, 0, "CH43 History timeline labels fit inside SVG: " + JSON.stringify(ch43.history));
  assert.deepEqual(errors, [], "errors: " + errors.slice(0, 4).join(" | "));
  // CH47 V8.4 overlays: default off, creator A/B and R information work, existing switches stay independent.
  await p.goto(game); await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
  assert(await p.evaluate(() => !document.documentElement.hasAttribute("data-ch40") && !document.documentElement.hasAttribute("data-ch42") && !document.documentElement.hasAttribute("data-ch42i") && typeof window.CH42 === "object" && typeof window.CH40 === "object"), "CH47 overlays loaded and default off");
  await p.evaluate(() => { MN.v = "new"; NG = NGD(); render(); });
  assert(await p.evaluate(() => !document.querySelector(".ch42-years") && !document.querySelector(".ch42-file")), "CH47 default creator unchanged");
  await p.goto(game + "?ch42=A"); await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
  await p.evaluate(() => { MN.v = "new"; NG = NGD(); render(); });
  await p.waitForFunction(() => !!document.querySelector(".ch42-file"));
  assert(await p.evaluate(() => document.documentElement.getAttribute("data-ch42") === "A" && !!document.querySelector(".ch42-file") && !document.querySelector(".ch42-years")), "CH47 creator A candidate file renders");
  await p.locator("#pfg button.pfo").nth(1).click(); await p.locator("#wnext").click();
  await p.waitForFunction(() => !!document.querySelector(".ch42-years"));
  assert(await p.evaluate(() => document.documentElement.getAttribute("data-ch42") === "A" && !!document.querySelector(".ch42-file") && !!document.querySelector(".ch42-years")), "CH47 creator A aging strip appears on Identity");
  await p.goto(game + "?ch42=B"); await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
  await p.evaluate(() => { MN.v = "new"; NG = NGD(); render(); });
  await p.waitForTimeout(250);
  assert(await p.evaluate(() => document.documentElement.getAttribute("data-ch42") === "B" && !document.querySelector(".ch42-file") && !document.querySelector(".ch42-years")), "CH47 creator B studio strip renders");
  await p.locator("#pfg button.pfo").nth(1).click(); await p.locator("#wnext").click();
  await p.waitForFunction(() => !!document.querySelector(".ch42-years"));
  assert(await p.evaluate(() => document.documentElement.getAttribute("data-ch42") === "B" && !document.querySelector(".ch42-file") && !!document.querySelector(".ch42-years")), "CH47 creator B aging strip appears on Identity");
  await p.goto(game + "?look=dusk&ch42i=R"); await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
  await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.inbox = []; for (let i = 0; i < 13; i++) tick(1); G.en = null; G.off = 0; syncSeat(); tab = "Office"; render(); });
  await p.waitForFunction(() => !!document.querySelector(".office-press .ch42-fold"));
  assert(await p.evaluate(() => document.documentElement.getAttribute("data-ch42i") === "R" && document.documentElement.getAttribute("data-ch40") === "A" && !!document.querySelector(".office-press .ch42-fold")), "CH47 R information overlay builds on CH40 A and folds press echo");
  await p.evaluate(() => { tab = "State"; Preview.theme = "foundation"; Preview.national = "original"; render(); });
  assert(await p.evaluate(() => !document.querySelector(".nv-head") && ST.nat === 0), "CH47 default national remains original under overlays");
  // CH51 V8.4.1: default-off creator preview is keyboard reachable only while it scrolls (no extra tab stop at 1280x720).
  await p.setViewportSize({ width: 1280, height: 720 });
  await p.goto(game + "?ch42=off"); await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function" && typeof window.CH51 === "object");
  await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); }); await p.waitForTimeout(400);
  const ch51wide = await p.evaluate(() => { const v = document.querySelector("#pv"); return { tab: v.getAttribute("tabindex"), own: v.dataset.a11yScroll || null }; });
  assert.equal(ch51wide.tab, null, "CH51 no extra tab stop when preview does not scroll");
  await p.setViewportSize({ width: 720, height: 450 }); await p.waitForTimeout(450);
  await p.locator("#pfg button.pfo").nth(1).click();
  await p.waitForFunction(() => document.querySelector("#pv")?.getAttribute("tabindex") === "0");
  const ch51zoom = await p.evaluate(() => { const v = document.querySelector("#pv"); return { attr: v.getAttribute("data-a11y-scroll"), scrolls: v.scrollHeight > v.clientHeight + 1, focusables: v.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]').length, ch42: document.documentElement.hasAttribute("data-ch42") }; });
  assert.equal(ch51zoom.attr, "1", "CH51 preview marked as keyboard-scrollable"); assert.equal(ch51zoom.scrolls, true, "CH51 preview scrolls at 720x450"); assert.equal(ch51zoom.focusables, 0, "CH51 preview has no focusable content"); assert.equal(ch51zoom.ch42, false, "CH51 applies with every overlay off");
  await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => document.querySelector("#pv").getAttribute("tabindex")), null, "CH51 tab stop removed when preview no longer scrolls");
  console.log(m.revision, Object.keys(m.sha256).length, "hashes, V8.4.1 images, 14 fields, Opening C lock, V7/V6/V5 preserved, CH19/CH22 national screens, CH27 playability + visible legislative guidance, shell/Executive hierarchy/People/Courts/Stories/Laws/Drafting + refinement interactions, CH43 corrections, CH47 creator/info overlays and CH51 default-creator scroll focus OK");
 } finally { await b.close(); }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
