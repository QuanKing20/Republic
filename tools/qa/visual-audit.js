#!/usr/bin/env node
"use strict";
// Objective visual audit. Playwright + the facts in visual/collect.js + the judgement in visual/core.js. No model, no network, no paid service.
//   node tools/qa/visual-audit.js --calibrate                 labelled clean/defective fixtures: precision, recall, localisation, false positives (exit 1 below the bar)
//   node tools/qa/visual-audit.js --game [--scenarios=a,b]    the real game, pinned seeds, four views per scenario (initial, end of page, 200 % zoom, 200 % text)
//   node tools/qa/visual-audit.js --recheck=findings.json     re-run the scenarios of a findings file and report which assertions now hold
//   node tools/qa/visual-audit.js --pack=findings.json        write the targeted inspection pack for a vision model (candidates, crops, evidence ids)
//   node tools/qa/visual-audit.js --validate-answer=pack.json,answer.json   hold a model answer to the pack (omissions, unknown ids, empty answers)
// Options: --root=DIR (audit another checkout of the game, e.g. a worktree at an exact revision) --out=DIR (default qa-report/visual) --revision=SHA (refuse to run on another checkout) --browser=chromium|msedge|chrome --channel=NAME --json
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const { pathToFileURL } = require("node:url");
const ROOT = path.resolve(__dirname, "../..");
const C = require("./visual/core"), PNG = require("./visual/png"), COL = require("./visual/collect"), LOC = require("./visual/locate"), VIS = require("./visual/vision");
const arg = n => { const a = process.argv.find(x => x === "--" + n || x.startsWith("--" + n + "=")); return a === undefined ? null : a.includes("=") ? a.slice(n.length + 3) : true; };
const OUT = path.resolve(arg("out") || path.join(ROOT, "qa-report", "visual"));
const GAME = path.resolve(arg("root") && arg("root") !== true ? arg("root") : ROOT); // the checkout whose game is audited (defaults to this one)
const head = () => { try { return cp.execSync("git rev-parse HEAD", { cwd: GAME, stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch (e) { return null; } };
const TOOL = { name: "republic-visual-audit", version: 1, thresholds: C.THRESHOLDS };
const AUDIT_INPUTS = ["visual-audit.js", "visual/design-evidence.js", "visual/core.js", "visual/collect.js",
  "visual/scenarios.js", "visual/scenarios-career.js", "visual/png.js", "visual/locate.js", "visual/vision.js"];
const auditDigest = design => design.sha256(AUDIT_INPUTS.map(file => design.hashFile(path.join(__dirname, file))).join(""));
const trackedChanges = () => cp.execFileSync("git", ["status", "--porcelain", "--untracked-files=no"], { cwd: GAME, encoding: "utf8" }).trim();

const launch = async () => {
  const { chromium } = require("playwright"), ch = arg("channel") || (arg("browser") && arg("browser") !== "chromium" ? arg("browser") : null);
  const b = await chromium.launch({ args: ["--allow-file-access-from-files", "--force-color-profile=srgb", "--font-render-hinting=none"], ...(ch ? { channel: ch } : {}) });
  return b;
};
const shot = async (page, clip) => PNG.decode(await page.screenshot({ type: "png", ...(clip ? { clip } : {}) }));

/** Judge the current view of `page`. state = {label, viewport, scroll, scale}. Returns {findings, review, facts, screenshot}. */
async function auditView(page, ctx, o = {}) {
  await page.evaluate(COL.freeze);
  const facts = await page.evaluate(COL.collect, { scope: o.scope || null, critical: o.critical || null });
  ctx = { ...ctx, state: { ...ctx.state, scroll: facts.scroll, viewport: facts.viewport } };
  const buf0 = await page.screenshot({ type: "png" }), img0 = PNG.decode(buf0);
  await page.evaluate(COL.hideText); const img1 = PNG.decode(await page.screenshot({ type: "png" })); await page.evaluate(COL.showText);
  // can a person bring a covered control into the clear? (below the fold is not a defect; trapped is)
  if (!o.noControls) for (const c of facts.controls) if ((c.hits.length && c.hits.filter(h => h.hit === "self").length / c.hits.length < 1 && c.vis > 0.3) || (c.vis < 0.98 && c.vis > 0.05)) c.reach = await page.evaluate(COL.reach, c.sel);
  const k = judgeAll(facts, img1, ctx, img0, o);
  // a real click, as Playwright would perform it: only for controls the hit test doubts, plus a stable sample
  const doubt = facts.controls.filter(c => c.hits.length && c.hits.filter(h => h.hit === "self").length / c.hits.length < 1 && c.vis > 0.3).slice(0, 12);
  if (!o.noTrial) for (const c of doubt) {
    const y0 = await page.evaluate(() => scrollY);
    try { await page.locator(c.sel).first().click({ trial: true, timeout: 600 }); }
    catch (e) { const m = String(e.message), by = (m.match(/(<[^>]{1,120}>[^\n]{0,80}) intercepts pointer events/) || [])[1]; if (by) c.trial = { blocked: true, by: by.slice(0, 120) }; }
    await page.evaluate(y => scrollTo(0, y), y0);
  }
  const trialFindings = C.judgeControls(facts.controls.filter(c => c.trial), ctx).filter(f => f.check === "occlusion.click");
  k.findings.push(...trialFindings);
  return { ...k, facts, img0, buf0, ctx };
}
function judgeAll(facts, imgHidden, ctx, imgText, o = {}) {
  const readings = arg("design") ? [] : null;
  const t = C.judgeContrast(facts.texts, imgHidden, ctx, imgText, readings ? reading => readings.push(reading) : undefined);
  if (readings) facts.contrastReadings = readings;
  const f = [...t.findings];
  // the scrolled-pane pass measures text, clipping, state and headings inside one pane; controls keep being judged by the
  // whole-page views, whose reach test can tell "below the fold" from "trapped".
  if (!o.noControls) f.push(...C.judgeControls(facts.controls, ctx).filter(x => x.check !== "occlusion.click"));
  f.push(...C.judgeClips(facts.clips, ctx), ...C.judgeStates(facts.groups, ctx), ...C.judgeHeadings(facts.headings, ctx));
  if (facts.overflowX > 2) f.push(C.finding({ scenario: ctx.scenario, state: ctx.state, check: "clip.page-overflow", severity: "medium", selector: "html", measurement: { metric: "horizontal-overflow", value: facts.overflowX, unit: "px" }, threshold: { op: "<=", value: 2 }, standard: "WCAG 2.2 1.4.10 reflow", message: `the page is ${facts.overflowX}px wider than the window`, rect: { x: 0, y: 0, w: facts.viewport[0], h: 40 } }));
  return { findings: f, review: t.review, hidden: t.hidden, measured: t.measured };
}

/** Walk the Tab order: for each stop, the focused and unfocused pixels of the control and its surroundings are compared. */
async function focusPass(page, ctx, max = 40) {
  const stops = [], seen = new Set(); await page.evaluate(() => { document.activeElement && document.activeElement.blur(); const m = document.querySelector(".shell > .main"); if (m) m.scrollTop = 0; else scrollTo(0, 0); });
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab"); const f = await page.evaluate(COL.focusFacts); if (!f) continue; const key = f.tag + "|" + f.name + "|" + Math.round(f.rect.x) + "," + Math.round(f.rect.y);
    if (seen.has(key)) break; seen.add(key);
    const pad = 8, vw = await page.evaluate(() => [innerWidth, innerHeight]), r = f.rect, x = Math.max(0, Math.floor(r.x - pad)), y = Math.max(0, Math.floor(r.y - pad)), w = Math.min(vw[0] - x, Math.ceil(r.w + 2 * pad)), h = Math.min(vw[1] - y, Math.ceil(r.h + 2 * pad));
    if (w < 4 || h < 4 || r.w < 2) { stops.push({ ...f, changedPx: 99, maxRatio: 21, ring: "n/a" }); continue; }
    const on = await shot(page, { x, y, width: w, height: h });
    await page.evaluate(() => { window.__qaLast = document.activeElement; document.activeElement.blur(); }); const off = await shot(page, { x, y, width: w, height: h });
    await page.evaluate(() => { window.__qaLast.focus({ preventScroll: true }); });
    let changed = 0, maxR = 1; for (let p = 0; p < on.w * on.h; p++) { const o = p * 4, d = Math.abs(on.data[o] - off.data[o]) + Math.abs(on.data[o + 1] - off.data[o + 1]) + Math.abs(on.data[o + 2] - off.data[o + 2]); if (d > 24) { changed++; const q = C.ratio([on.data[o], on.data[o + 1], on.data[o + 2]], [off.data[o], off.data[o + 1], off.data[o + 2]]); if (q > maxR) maxR = q; } }
    stops.push({ sel: await selectorOfActive(page), name: f.name, rect: { x: r.x, y: r.y, w: r.w, h: r.h }, changedPx: changed, maxRatio: maxR, ring: f.outline.replace(/rgb\([^)]*\)/, "").trim() + (f.shadow !== "none" ? " +shadow" : ""), fullyVisible: f.fullyVisible, coveredBy: f.coveredBy });
  }
  return C.judgeFocus(stops, ctx).concat([]).map(x => x);
}
const selectorOfActive = page => page.evaluate(() => { const e = document.activeElement; if (!e) return "?"; if (e.id) return "#" + CSS.escape(e.id); let p = e.tagName.toLowerCase(); const c = (typeof e.className === "string" ? e.className : "").trim().split(/\s+/).filter(Boolean).slice(0, 2); if (c.length) p += "." + c.map(x => CSS.escape(x)).join("."); const par = e.parentElement; if (par) { const same = [...par.children].filter(x => x.tagName === e.tagName); if (same.length > 1) p += `:nth-of-type(${same.indexOf(e) + 1})`; } return p; });

const dedupe = list => { const m = new Map(); for (const f of list) if (!m.has(f.id)) m.set(f.id, f); return [...m.values()]; };
function attachEvidence(fs_, view, dir, base) {
  for (const f of fs_) {
    if (f.evidence && f.evidence.cropFile) continue; const c = f.evidence && f.evidence.crop; if (!c || !view.img0) continue;
    const w = Math.max(1, Math.min(view.img0.w - c.x, c.w)), h = Math.max(1, Math.min(view.img0.h - c.y, c.h)); if (c.x >= view.img0.w || c.y >= view.img0.h) continue;
    const sub = { w, h, data: Buffer.alloc(w * h * 4) }; for (let y = 0; y < h; y++) view.img0.data.copy(sub.data, y * w * 4, ((c.y + y) * view.img0.w + c.x) * 4, ((c.y + y) * view.img0.w + c.x + w) * 4);
    const name = f.id.replace(/[^a-z0-9.-]/gi, "_") + ".png"; fs.mkdirSync(path.join(dir, "crops"), { recursive: true }); fs.writeFileSync(path.join(dir, "crops", name), PNG.encode(sub));
    f.evidence = { screenshot: base, crop: c, cropFile: "crops/" + name, cropSha256: require("./visual/design-evidence").hashFile(path.join(dir, "crops", name)) };
  }
}
const REPLAY = ctx => ({ scenario: ctx.scenario, fixture: ctx.fixture || null, state: ctx.state.label });

// ---------------------------------------------------------------------------------------------------------------- calibration
async function scrollCalibration(browser) {
  const page = await browser.newPage({ viewport: { width: 500, height: 300 } });
  await page.setContent(`<style>
    body { font: 16px/20px sans-serif }
    #pane { position: relative; height: 100px; width: 360px; overflow-y: auto; border: 8px solid gold }
    #lines, #fixed, #later { position: absolute; margin: 0 }
    #lines { top: 64px }
    #fixed { top: 87px; left: 150px; height: 6px; overflow: hidden }
    #later { top: 150px }
    #spacer { height: 240px }
  </style><div id="pane"><p id="lines">Visible line<br>Edge line</p>
  <p id="fixed">Permanently clipped</p><p id="later">Below the fold</p><div id="spacer"></div></div>`);
  const initial = await page.evaluate(COL.collect);
  await page.locator("#pane").evaluate(pane => { pane.scrollTop = 100; });
  const scrolled = await page.evaluate(COL.collect);
  await page.close();
  const sampled = (facts, selector) => facts.texts.find(t => t.sel === selector);
  return {
    visibleLineMeasured: sampled(initial, "#lines")?.rects.length === 1,
    scrollEdgeDoesNotClip: !initial.clips.some(c => c.sel === "#lines"),
    nestedPermanentClipDetected: initial.clips.some(c => c.sel === "#fixed" && c.overY > 8),
    lowerTextMeasuredAfterScroll: !sampled(initial, "#later") && !!sampled(scrolled, "#later"),
  };
}
/** A collapsed card is not on the screen: the summary inside it keeps its layout box (a closed details hides its content with
 *  content-visibility, not display:none), so the nearest-closed-details test alone still collected it. The same summary inside an
 *  open card must stay collected: this is a false-negative guard, not an exclusion. */
async function closedCalibration(browser) {
  const page = await browser.newPage({ viewport: { width: 500, height: 300 } });
  await page.setContent(`<style>body{margin:0;background:#fff;color:#111;font:14px/20px sans-serif}</style>
    <details id="card"><summary>Bill record</summary><div style="background:#2b2b2b;padding:6px"><details><summary id="inner-history">History (3 events)</summary><p>Three events.</p></details></div></details>
    <details id="shown-card" open><summary>Open card</summary><div><details><summary id="shown-history">History (4 events)</summary><p>Four events.</p></details></div></details>`);
  const facts = await page.evaluate(COL.collect); await page.close();
  const has = id => facts.texts.some(t => t.sel === "#" + id);
  return { collapsedCardSummaryNotCollected: !has("inner-history"), openCardSummaryStillCollected: has("shown-history") };
}
async function svgPaintCalibration(browser) {
  const page = await browser.newPage({ viewport: { width: 680, height: 330 } });
  await page.setContent(`<svg width="640" height="300" viewBox="0 0 320 300">
    <defs><linearGradient id="ink"><stop stop-color="#555"/><stop offset="1" stop-color="#ccc"/></linearGradient></defs>
    <g style="font:24px Arial;fill:black;stroke:white;stroke-width:3;paint-order:stroke">
      <text id="opaque" x="10" y="30">Opaque halo</text>
      <text id="foreground" x="10" y="70" style="paint-order:fill stroke">Foreground stroke</text>
      <text id="gradient" x="10" y="110" style="fill:url(#ink)">Gradient ink</text>
      <g opacity=".5"><text id="translucent" x="10" y="150">Translucent group</text></g>
      <text id="stroke-only" x="10" y="190" style="fill:none">Stroke only</text>
      <text id="scaled" x="10" y="460" transform="scale(.5)" style="stroke:none">Small transformed label</text>
    </g>
  </svg>`);
  const { texts } = await page.evaluate(COL.collect);
  await page.close();
  const fact = id => texts.find(t => t.sel === "#" + id);
  return {
    solidOpaqueHaloMeasuredAtPaintedSize: Array.isArray(fact("opaque")?.halo) && fact("opaque").size === 24,
    foregroundStrokeIsNotHalo: fact("foreground")?.halo === null,
    gradientFillRemainsForReview: fact("gradient")?.svg === true && fact("gradient").halo === null,
    translucentStrokeIsNotOpaqueHalo: fact("translucent")?.alpha === 0.5 && fact("translucent").halo === null,
    strokeOnlyCannotBeItsOwnHalo: fact("stroke-only")?.halo === null && fact("stroke-only").color[0] === 255,
    localTransformDeterminesTextSize: fact("scaled")?.size === 12,
  };
}
async function calibrate() {
  const dir = path.join(ROOT, "tools/qa/visual/fixtures"), L = JSON.parse(fs.readFileSync(path.join(dir, "labels.json"), "utf8"));
  const b = await launch(), preds = [], docs = {}; const all = [];
  for (const [name, file] of Object.entries(L.fixtures)) {
    const page = await b.newPage({ viewport: { width: L.viewport[0], height: L.viewport[1] }, deviceScaleFactor: 1 });
    await page.goto("file://" + path.join(dir, file)); await page.waitForTimeout(100);
    const ctx = { scenario: "fixture:" + name, fixture: name, state: { label: "initial", viewport: L.viewport } };
    const v = await auditView(page, ctx); const fs_ = [...v.findings, ...await focusPass(page, ctx, 12)];
    // the in-view scroll states and scaled views do not apply to the fixed-size fixtures
    for (const f of fs_) preds.push({ fixture: name, check: f.check, selector: f.selector, rect: f.rect });
    docs[name] = { findings: fs_, review: v.review }; all.push(...fs_);
    await page.close();
  }
  const scrollChecks = await scrollCalibration(b), closedChecks = await closedCalibration(b), svgChecks = await svgPaintCalibration(b);
  await b.close();
  const sc = VIS.score(L.labels, preds, { ignore: ["contrast.comfort", "target.small", "state.colour-only", "clip.truncated"], cleanFixtures: L.clean });
  // strictLocalisation is the measured baseline of the labelled set: a change that makes the reported regions coarser
  // fails here even when recall stays 1. Adding or relabelling fixtures means recording the new baseline deliberately.
  const bar = { precision: 1, recall: 1, falsePositiveOnClean: 0, strictLocalisation: 17 }, pass = sc.precision >= bar.precision && sc.recall >= bar.recall && sc.falsePositiveOnClean <= bar.falsePositiveOnClean && sc.localisation.located === sc.localisation.of && sc.localisation.strict >= bar.strictLocalisation && Object.values(scrollChecks).every(Boolean) && Object.values(closedChecks).every(Boolean) && Object.values(svgChecks).every(Boolean);
  const res = { schema: "republic.visual.calibration/1", tool: TOOL, revision: head(), pass, bar, score: sc, scrollChecks, closedChecks, svgChecks, perCheck: perCheck(L.labels, preds), documents: Object.fromEntries(Object.entries(docs).map(([k, d]) => [k, C.summarize(d.findings)])) };
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, "calibration.json"), JSON.stringify(res, null, 1) + "\n");
  if (arg("json")) console.log(JSON.stringify(res, null, 1)); else {
    console.log(`calibration on ${L.labels.length} labelled defects and ${L.clean.length} clean fixture(s)`);
    console.log(`  precision ${sc.precision}  recall ${sc.recall}  false positives ${sc.falsePositives} (on clean: ${sc.falsePositiveOnClean})  located ${sc.localisation.located}/${sc.localisation.of}  strict ${sc.localisation.strict}/${sc.localisation.of} (IoU >= ${sc.localisation.strictIoU})  mean IoU ${sc.localisation.meanIoU}`);
    for (const m of sc.localisation.matched.filter(m => m.iou < sc.localisation.strictIoU)) console.log(`  coarse: ${m.label} ${m.check} IoU ${m.iou}  reported ${JSON.stringify(m.rect)}  labelled ${JSON.stringify(m.region)}`);
    for (const r of res.perCheck) console.log(`  ${r.check.padEnd(22)} labelled ${r.labelled}  found ${r.found}${r.missed.length ? "  MISSED " + r.missed.join(",") : ""}`);
    if (sc.falsePositiveList.length) console.log("  false positives: " + sc.falsePositiveList.join("; "));
    for (const [check, ok] of Object.entries(scrollChecks)) console.log(`  ${check}: ${ok ? "PASS" : "FAIL"}`);
    for (const [check, ok] of Object.entries({...closedChecks, ...svgChecks})) console.log(`  ${check}: ${ok ? "PASS" : "FAIL"}`);
    console.log(pass ? "PASS" : "FAIL");
  }
  process.exit(pass ? 0 : 1);
}
function perCheck(labels, preds) { const out = {}; for (const l of labels) (out[l.check] = out[l.check] || { check: l.check, labelled: 0, found: 0, missed: [] }).labelled++; const s = VIS.score(labels, preds, { ignore: ["contrast.comfort", "target.small", "state.colour-only", "clip.truncated"] }); for (const m of s.missed) { const l = labels.find(x => x.id === m); out[l.check].missed.push(m); } for (const o of Object.values(out)) { o.found = o.labelled - o.missed.length; const own = labels.filter(l => l.check === o.check), sc = VIS.score(own, preds, { ignore: ["contrast.comfort", "target.small", "state.colour-only", "clip.truncated"] }); o.located = sc.localisation.located; o.strict = sc.localisation.strict; o.meanIoU = sc.localisation.meanIoU; } return Object.values(out); }

// ---------------------------------------------------------------------------------------------------------------- the real game
const VIEWS = [{ label: "initial", w: 1440, h: 900 }, { label: "end-of-page", w: 1440, h: 900, end: true }, { label: "zoom200", w: 720, h: 450, zoom: 2 }, { label: "text200", w: 1440, h: 900, text: 2 }];
// --views=desktop adds the three review resolutions and the two common text scales; the default set above stays the
// CI baseline, so nothing about the gate changes when this option is absent.
const DESKTOP_VIEWS = [{ label: "w1440", w: 1440, h: 900 }, { label: "w1920", w: 1920, h: 1080 }, { label: "w2560", w: 2560, h: 1440 }, { label: "text125", w: 1440, h: 900, text: 1.25 }, { label: "text150", w: 1440, h: 900, text: 1.5 }, { label: "panes", w: 1440, h: 900, panes: true }];

/** Scrolled-pane pass. A pane shows only its top at first sight, and collect() deliberately does not measure text parked
 *  outside a scrollable box (measuring it against the window edge read as a fake clip). So the content further down a pane
 *  has never been judged. Here each pane a person can scroll is walked to its top, middle and bottom and measured where it
 *  is actually visible; controls are left to the whole-page views, which own the reach test.
 *  Returns the findings merged with the pane walk; `panes` lists what was walked, so a view with nothing scrollable is
 *  visibly empty rather than silently skipped. */
async function panePass(page, s, v, base, dir) {
  const list = await page.evaluate(COL.panes, 4), findings = [], review = [], bases = { halo: 0, glyph: 0, box: 0 };
  let texts = 0, controls = 0, first = null, scrolls = 0;
  const design = arg("design") ? require("./visual/design-evidence") : null;
  const designSamples = [];
  async function capturePane(view, ctx) {
    if (!design) return "screens/" + s.id + "-panes.png";
    const name = s.id + "-" + ctx.state.label + "-" + scrolls;
    const screenshot = "screens/" + name + ".png";
    fs.writeFileSync(path.join(dir, screenshot), view.buf0);
    const trace = [{ action: "scroll", selector: ctx.state.pane || null, fraction: ctx.state.at }];
    const evidence = await design.capture(page, view.facts, s, dir, name, trace, screenshot);
    designSamples.push({ state: ctx.state, screenshot, evidence });
    return screenshot;
  }
  const countBasis = m => { if (m) for (const k of ["halo", "glyph", "box"]) bases[k] += m[k] || 0; };
  // the document first: the desktop views only ever judged the first screenful, so everything below it went unmeasured
  const room = await page.evaluate(COL.pageRoom);
  if (room > 20) for (const frac of [0.5, 1]) {
    await page.evaluate(([y, to]) => { const m = document.querySelector(".shell > .main"), e = m && m.scrollHeight > m.clientHeight + 1 ? m : (document.scrollingElement || document.documentElement); e.scrollTop = y; return Math.round(e.scrollTop); }, [Math.round(room * frac), null]);
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const ctx = { ...base, state: { ...base.state, label: "scrolled", at: frac } };
    const view = await auditView(page, ctx, { noTrial: true, noControls: true });
    texts += view.facts.texts.length; controls += view.facts.controls.length; scrolls++; countBasis(view.measured);
    const all = [...view.findings, ...view.review];
    attachEvidence(all, view, dir, await capturePane(view, ctx));
    for (const f of all) f.source = LOC.locate(GAME, f.check, f.selector);
    findings.push(...view.findings); review.push(...view.review);
    if (!first) first = view.buf0;
  }
  await page.evaluate(() => { const m = document.querySelector(".shell > .main"); if (m) m.scrollTop = 0; else scrollTo(0, 0); });
  for (const p of list) for (const frac of [0, 0.5, 1]) {
    scrolls++;
    if ((await page.evaluate(COL.paneTo, { sel: p.sel, frac })) === null) continue;
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const ctx = { ...base, state: { ...base.state, label: "panes", pane: p.sel, at: frac } };
    const view = await auditView(page, ctx, { scope: p.sel, noTrial: true, noControls: true });
    texts += view.facts.texts.length; controls += view.facts.controls.length; countBasis(view.measured);
    const all = [...view.findings, ...view.review];
    attachEvidence(all, view, dir, await capturePane(view, ctx));
    for (const f of all) f.source = LOC.locate(GAME, f.check, f.selector);
    findings.push(...view.findings); review.push(...view.review);
    if (!first) first = view.buf0;
  }
  await page.evaluate(COL.paneReset);
  const shotName = `screens/${s.id}-panes.png`;
  if (first) { fs.mkdirSync(path.join(dir, "screens"), { recursive: true }); fs.writeFileSync(path.join(dir, shotName), first); }
  return { findings, review, texts, controls, scrolls, pageRoom: room, contrastBasis: bases, designSamples, panes: list.map(p => ({ sel: p.sel, hiddenPx: p.hiddenPx })), screenshot: first ? shotName : null };
}
const DESIGN_VIEWS = [...DESKTOP_VIEWS.filter(v => !v.text), { label: "windowed", w: 1200, h: 760 },
  ...VIEWS.filter(v => v.zoom || v.text)];
const viewsOf = () => { const v = arg("views"); return v === "design" ? DESIGN_VIEWS : v === "desktop" ? DESKTOP_VIEWS : v === "panes" ? DESKTOP_VIEWS.filter(x => x.panes) : VIEWS; };
async function game() {
  const design = arg("design") ? require("./visual/design-evidence") : null;
  const requested = design ? design.scenarios() : require("./visual/scenarios").SCENARIOS;
  const only = (arg("scenarios") || "").split(",").filter(Boolean);
  const list = requested.filter(s => !only.length || only.includes(s.id));
  if (only.length && !list.length) { console.error(`no scenario matched ${only.join(",")}: known ids are ${requested.map(s => s.id).join(",")}`); process.exit(2); }
  const unknown = only.filter(id => !requested.some(s => s.id === id));
  if (unknown.length) throw Error("Unknown scenarios: " + unknown.join(", "));
  const rev = head(), want = arg("revision");
  if (want && rev !== want) throw Error("Revision mismatch: expected " + want + ", checkout is " + rev);
  if (design && (!want || !arg("out") || fs.existsSync(OUT))) {
    throw Error("Design evidence requires --revision and a fresh --out directory");
  }
  const runStarted = Date.now();
  const auditSha256 = design ? auditDigest(design) : null;
  const pkg = design ? design.verifiedPackage(GAME, path.join(OUT, "package")) : null;
  const root = design ? path.join(OUT, "package") : GAME;
  const b = await launch(), findings = [], review = [], scen = [], errors = [], viewsRun = [];
  const VIEWS = arg("views") ? viewsOf() : design ? DESIGN_VIEWS : viewsOf();
  const url = pathToFileURL(path.join(root, "index.html")).href;
  try {
  fs.mkdirSync(path.join(OUT, "screens"), { recursive: true });
  for (const s of list) for (const v of VIEWS) {
    const page = await b.newPage({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: 1, ...(design ? { offline: true, locale: "en-US", timezoneId: "UTC" } : {}) }); page.on("pageerror", e => errors.push(`${s.id}/${v.label}: ${e.message}`));
    try {
      await page.goto(url); await page.waitForFunction(() => typeof newGame === "function" && typeof render === "function", null, { timeout: 15000 });
      const trace = [{ action: "boot-package" }];
      if (s.boot) { await page.evaluate(s.boot); trace.push({ action: "seed-engine", scenario: s.id }); }
      if (s.setup) { await page.evaluate(s.setup, s.arg); trace.push({ action: "setup-fixture", scenario: s.id }); }
      if (s.action) { const steps = await s.action(page, s.arg); trace.push({ action: "browser-interaction", scenario: s.id, argument: s.arg }); if (Array.isArray(steps)) trace.push(...steps); }
      if (design) await design.settle(page);
      if (v.text) await page.evaluate(k => { const st = document.createElement("style"); st.id = "__qa_text"; st.textContent = `html{font-size:${100 * k}% !important}`; document.head.appendChild(st); }, v.text);
      await page.evaluate(async () => { if (document.fonts && document.fonts.ready) await document.fonts.ready; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
      if (v.end) await page.evaluate(COL.pageEnd);
      const paneScroll = s.scrollPane ? await page.locator(s.scrollPane).evaluate(pane => {
        pane.scrollTop = pane.scrollHeight;
        return pane.scrollTop;
      }) : null;
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      const ctx = { scenario: s.id, state: { label: v.label, viewport: [v.w, v.h], scale: v.zoom || v.text || 1, scaleKind: v.zoom ? "zoom" : v.text ? "text" : null } };
      if (v.panes) {
        const pv = await panePass(page, s, v, ctx, OUT);
        findings.push(...pv.findings); review.push(...pv.review);
        viewsRun.push({ scenario: s.id, view: v.label, screenshot: pv.screenshot, texts: pv.texts, controls: pv.controls, scrolls: pv.scrolls, pageRoom: pv.pageRoom, contrastBasis: pv.contrastBasis, panes: pv.panes, ...(design ? { samples: pv.designSamples } : {}) });
        await page.close(); continue;
      }
      const view = await auditView(page, ctx, { critical: s.critical || null, noTrial: !!design });
      const shotName = `screens/${s.id}-${v.label}.png`; fs.writeFileSync(path.join(OUT, shotName), view.buf0);
      const evidence = design ? await design.capture(page, view.facts, s, OUT, s.id + "-" + v.label, trace, shotName) : null;
      const extra = v.label === "initial" || (design && v.label === "windowed") ? await focusPass(page, view.ctx, 40) : [];
      const all = [...view.findings, ...extra, ...view.review];
      attachEvidence(all, view, OUT, shotName);
      for (const f of all) f.source = LOC.locate(GAME, f.check, f.selector);
      findings.push(...view.findings, ...extra); review.push(...view.review); viewsRun.push({ scenario: s.id, view: v.label, screenshot: shotName, texts: view.facts.texts.length, controls: view.facts.controls.length, textBehindOtherContent: view.hidden, contrastBasis: view.measured, ...(evidence ? { evidence } : {}), ...(paneScroll === null ? {} : { paneScroll }) });
    } catch (e) { errors.push(`${s.id}/${v.label}: ${String(e.message).split("\n")[0]}`); }
    await page.close();
  }
  } finally { await b.close(); }
  // text and zoom views only add what scaling itself breaks, so the same defect is not counted four times
  if (design && (head() !== rev || trackedChanges() || auditDigest(design) !== auditSha256)) {
    errors.push("Checkout revision, tracked files or audit inputs changed during capture");
  }
  const doc = finish(findings, review, scen, viewsRun, errors, list.length * VIEWS.length, rev);
  if (design) doc.design = {
    package: pkg, runStarted: new Date(runStarted).toISOString(), elapsedMs: Date.now() - runStarted,
    browserVersion: b.version(), playwrightVersion: require("playwright/package.json").version,
    osRelease: require("node:os").release(),
    auditSha256,
    scenarioInventory: requested.map(x => ({ id: x.id, source: x.source })),
    deferred: requested.filter(s => !list.includes(s)).map(s => s.id),
    performed: list.map(s => s.id), views: VIEWS.map(v => v.label), scope: only.length ? "targeted" : "periodic",
    semanticContractCases: viewsRun.flatMap(row => row.evidence?.contracts ?? []).length,
    semanticContractFailures: viewsRun.flatMap(row => (row.evidence?.contracts ?? []).filter(c => !c.passed)
      .map(contract => ({ scenario: row.scenario, view: row.view, ...contract }))),
  };
  write(doc);
}
function finish(findings, review, scen, viewsRun, errors, expectedViews, revision = head()) {
  // one defect seen in several views of the same scenario is one finding that lists where it was seen (the first view's id and evidence are kept)
  const merged = new Map(); for (const x of dedupe(findings)) { const k = x.check + "|" + x.scenario + "|" + x.selector; const m = merged.get(k); if (!m) { merged.set(k, { ...x, alsoIn: [] }); continue; } m.alsoIn.push(x.state.label); if (C.SEVERITY.indexOf(x.severity) < C.SEVERITY.indexOf(m.severity)) { m.severity = x.severity; m.measurement = x.measurement; m.message = x.message; } }
  const f = C.sortFindings([...merged.values()]), r = dedupe(review);
  return { schema: C.SCHEMA, revision, tool: TOOL, environment: { node: process.version, platform: process.platform, browser: "chromium (Playwright)", deviceScaleFactor: 1 }, scenarios: viewsRun, coverage: { views: viewsRun.length, expected: expectedViews, complete: viewsRun.length === expectedViews && !errors.length, errors }, findings: f, review: r, summary: C.summarize(f) };
}
function write(doc) {
  const probs = C.validateDocument(doc); if (probs.length) { console.error("findings document is invalid:\n  " + probs.slice(0, 10).join("\n  ")); process.exit(3); }
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, "visual-findings.json"), JSON.stringify(doc, null, 1) + "\n");
  const pack = VIS.buildPack(doc); fs.writeFileSync(path.join(OUT, "inspection-pack.json"), JSON.stringify(pack, null, 1) + "\n");
  if (arg("json")) { console.log(JSON.stringify(doc.summary)); } else {
    console.log(`${doc.coverage.views}/${doc.coverage.expected} views · ${doc.summary.total} findings · ${doc.review.length} for review · coverage ${doc.coverage.complete ? "complete" : "INCOMPLETE"}`);
    for (const [k, v] of Object.entries(doc.summary.bySeverity)) if (v) console.log(`  ${k.padEnd(8)} ${v}`);
    for (const f of doc.findings.slice(0, 25)) console.log(`  [${f.severity}] ${f.scenario}/${f.state && f.state.label} ${f.check} ${f.selector}\n      ${f.message}${f.source && f.source.css[0] ? `\n      → ${f.source.css[0].file}:${f.source.css[0].line} ${f.source.css[0].selector}` : ""}`);
    if (doc.coverage.errors.length) console.log("  errors: " + doc.coverage.errors.slice(0, 5).join(" | "));
    console.log("written " + path.relative(ROOT, OUT));
  }
  const acc = VIS.acceptance(doc); process.exitCode = acc.pass && !doc.design?.semanticContractFailures.length ? 0 : 1;
}
// ---------------------------------------------------------------------------------------------------------------- model answer handling (no model is called here)
function pack() { const doc = JSON.parse(fs.readFileSync(arg("pack"), "utf8")), p = VIS.buildPack(doc); const o = path.join(path.dirname(arg("pack")), "inspection-pack.json"); fs.writeFileSync(o, JSON.stringify(p, null, 1) + "\n"); console.log(`${p.count} candidates → ${o}`); }
function validateAnswer() { const [pk, an] = String(arg("validate-answer")).split(","); const v = VIS.validateAnswer(JSON.parse(fs.readFileSync(pk, "utf8")), fs.existsSync(an) ? fs.readFileSync(an, "utf8") : ""); console.log(JSON.stringify({ status: v.status, ok: v.ok, problems: v.problems, omitted: v.omitted.length, classified: Object.keys(v.decisions).length }, null, 1)); process.exit(v.ok ? 0 : 1); }
// ---------------------------------------------------------------------------------------------------------------- recheck
async function recheck() {
  const old = JSON.parse(fs.readFileSync(arg("recheck"), "utf8")), scen = [...new Set(old.findings.map(f => f.scenario))].filter(s => !s.startsWith("fixture:"));
  process.argv.push("--scenarios=" + scen.join(",")); const prev = process.exitCode;
  const { SCENARIOS } = require("./visual/scenarios"); void SCENARIOS;
  console.error("recheck: re-running " + scen.join(", ")); await game(); const now = JSON.parse(fs.readFileSync(path.join(OUT, "visual-findings.json"), "utf8")), still = new Set(now.findings.map(f => f.id));
  const rows = old.findings.map(f => ({ id: f.id, check: f.check, selector: f.selector, holds: !still.has(f.id) })); console.log(JSON.stringify({ revisionBefore: old.revision, revisionNow: head(), root: GAME, fixed: rows.filter(r => r.holds).length, stillOpen: rows.filter(r => !r.holds).length, rows: rows.slice(0, 50) }, null, 1)); void prev;
}
(async () => {
  if (arg("design-retest")) {
    const paths = String(arg("design-retest")).split(",");
    if (paths.length !== 2 || !arg("finding")) throw Error("Supply --design-retest=BEFORE,AFTER and --finding=ID");
    const result = require("./visual/design-retest").compare(paths[0], paths[1], arg("finding"));
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.status === "remeasured-clear" ? 0 : 1;
  } else if (arg("design-holdout")) {
    if (!arg("out")) throw Error("Supply --out for held-out evidence");
    const b = await launch();
    try {
      const result = await require("./visual/design-calibration").calibrate(b, auditView, OUT, head());
      console.log(JSON.stringify({ total: result.total, abstentions: result.abstentions, targetsMet: result.targetsMet }));
      process.exitCode = result.targetsMet ? 0 : 1;
    } finally { await b.close(); }
  } else if (arg("design-inspect")) {
    const dir = path.resolve(arg("design-inspect")), findingId = arg("finding");
    if (!findingId || !/^[a-z0-9.:-]+$/i.test(findingId)) throw Error("Supply an exact --finding id");
    const output = path.join(dir, "inspection-" + findingId.replaceAll(":", "_") + ".json");
    const result = await require("./visual/design-review").inspect({ dir, model: arg("model") || "qwen3-vl:4b-instruct", output, findingId });
    console.log(JSON.stringify({ revision: result.revision, status: result.answer.status, remainsOpen: result.reconciliation.entries.some(f => f.open) }));
    process.exitCode = result.answer.ok ? 0 : 1;
  } else if (arg("design-pairs")) {
    const dir = path.resolve(arg("design-pairs"));
    const result = await require("./visual/design-review").compare({ dir, model: arg("model") || "qwen3-vl:4b-instruct",
      count: Number(arg("variants") || 1), output: path.join(dir, "pair-review.json") });
    console.log(JSON.stringify(result.summaries));
    process.exitCode = result.rows.some(row => row.choice === "unreviewed") ? 1 : 0;
  } else if (arg("design-review")) {
    const dir = path.resolve(arg("design-review"));
    const result = await require("./visual/design-review").review({ dir, model: arg("model") || "qwen3-vl:4b-instruct",
      screens: (arg("scenarios") || "").split(",").filter(Boolean), root: ROOT, output: path.join(dir, "design-review.json") });
    console.log(JSON.stringify({ revision: result.revision, expected: result.expected,
      reviewed: result.rows.filter(row => row.status !== "unreviewed").length, candidates: result.triage.length }));
    process.exitCode = result.rows.some(row => row.status === "unreviewed") ? 1 : 0;
  } else if (arg("calibrate")) await calibrate(); else if (arg("recheck")) await recheck(); else if (arg("pack")) pack(); else if (arg("validate-answer")) validateAnswer(); else if (arg("game")) await game();
  else { console.log("usage: node tools/qa/visual-audit.js --calibrate | --game [--scenarios=a,b] | --recheck=file | --pack=file | --validate-answer=pack,answer   (see docs/VISUAL-QA.md)"); process.exit(2); }
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
