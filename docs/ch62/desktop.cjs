"use strict";
// CH62 route-aware real Chromium desktop UI qualification (candidate CT and legacy parity).
// Uses actual page buttons, file picker, download and reload; compares continuation to a Node CT reference.
const fs = require("node:fs"), path = require("node:path"), { spawnSync } = require("node:child_process"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const TMP = process.env.CH62_TMP || "C:/Users/dquan/AppData/Local/Temp/ch60";
const OUTDIR = path.join(ROOT, "docs/ch62/raw/desktop");
const PLAY = path.join(ROOT, "docs/ch62/play.cjs");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const readJson = f => JSON.parse(fs.readFileSync(f, "utf8"));
const { loadCandidate } = require("./lib/harness.cjs");
const { startServer, startProductionServer } = require("./lib/server.cjs");
const { chromium } = require("playwright");
const env = { ...process.env, NODE_PATH: process.env.NODE_PATH || "D:/Documents/Republic/Graphics-QA-Dependencies/node_modules" };
fs.mkdirSync(TMP, { recursive: true }); fs.mkdirSync(OUTDIR, { recursive: true });
const jobs = readJson(path.join(ROOT, "docs/ch62/jobs.json"));
const N60_1 = jobs.holdout.find(j => j.id === "P62-1");
const jobFile = path.join(TMP, "desktop-P62-1.job.json"); fs.writeFileSync(jobFile, JSON.stringify(N60_1));

function runPlay(args) {
  const r = spawnSync(process.execPath, [PLAY, ...args], { cwd: ROOT, env, encoding: "utf8", timeout: 180000 });
  if (r.status !== 0) throw Error("play failed: " + (r.stderr || r.stdout).slice(0, 2000));
  return r;
}

// Fixtures: candidate CT q16 envelope and production legacy q16 plain save.
const ctQ16 = path.join(TMP, "desktop-ct-q16.json");
const ctDirectOut = path.join(TMP, "desktop-ct-direct.json");
const legacyQ16 = path.join(TMP, "desktop-legacy-q16.json");
const legacyOut = path.join(TMP, "desktop-legacy-direct.json");
runPlay(["--job", jobFile, "--arm", "opt", "--mode", "candidate", "--host", "node", "--runtime", "node26", "--q16out", ctQ16, "--out", ctDirectOut]);
runPlay(["--job", jobFile, "--arm", "opt", "--mode", "legacy", "--host", "chrome", "--runtime", "node26", "--q16out", legacyQ16, "--out", legacyOut]);
const ctEnvelopeText = fs.readFileSync(ctQ16, "utf8");
const ctEnvelope = JSON.parse(ctEnvelopeText);
if (ctEnvelope.app !== "republic-route" || ctEnvelope.schema !== "republic-route/1" || ctEnvelope.route.version !== "ch62-opt-1" || ctEnvelope.route.seed !== 620101) throw Error("bad candidate fixture envelope");
const legacyPayloadText = fs.readFileSync(legacyQ16, "utf8");
if (JSON.parse(legacyPayloadText).app !== "republic" || JSON.parse(legacyPayloadText).v !== 11) throw Error("bad legacy fixture");

// Node CT reference: route-open fixture and tick three quarters without bot actions (same as UI Advance a quarter).
const g = loadCandidate("opt");
const opened = g.run("RepublicRouting.open(__qaData.text,{expected:__qaData.expected})", { text: ctEnvelopeText, expected: { ruleset: "portable", version: "ch62-opt-1", seed: 620101 } });
if (!opened.ok || opened.route !== "candidate") throw Error("Node route open failed: " + JSON.stringify(opened));
g.run("RepublicRouting.enable(__qaData)", opened.metadata);
if (!g.run("loadText(__qaData)", opened.payload)) throw Error("Node loadText failed");
const ref = { schema: "ch62-desktop-reference/1", q16BeforeDismiss: null, q16: null, quarters: [], pendingMoments: 0 };
{
  const t0 = g.run("saveText()");
  ref.q16BeforeDismiss = { bytes: Buffer.byteLength(t0, "utf8"), sha256: hash(t0) };
  // Actual UI journey dismisses pending moment dialogs ("Your first law") before saving.
  ref.pendingMoments = g.run("G.mm?G.mm.length:0");
  g.run("while(G.mm&&G.mm.length)mmNext()");
  const t = g.run("saveText()");
  ref.q16 = { bytes: Buffer.byteLength(t, "utf8"), sha256: hash(t) };
  for (let q = 17; q <= 19; q++) {
    g.run("G.intro=0"); g.run("tick(1)");
    const u = g.run("saveText()");
    ref.quarters.push({ q, bytes: Buffer.byteLength(u, "utf8"), sha256: hash(u), stateQ: g.run("G.n.q") });
    if (g.run("G.n.q") !== q) throw Error("reference quarter mismatch");
  }
}
let directRef = null;
try { directRef = readJson(path.join(ROOT, "docs/ch62/raw/direct/opt/P62-1/node26-direct.json")); } catch (e) {}
const q16Direct = directRef ? directRef.trace.find(x => x.q === 16) : null;
const referenceCheck = { q16MatchesDirectRun: !!(q16Direct && q16Direct.sha256 === ref.q16BeforeDismiss.sha256 && q16Direct.bytes === ref.q16BeforeDismiss.bytes), ref };
fs.writeFileSync(path.join(OUTDIR, "reference.json"), JSON.stringify(referenceCheck, null, 1) + "\n");

// Bad fixtures for fail-closed rejection tests.
const badDir = path.join(TMP, "desktop-bad"); fs.mkdirSync(badDir, { recursive: true });
function writeBad(name, text) { const f = path.join(badDir, name + ".json"); fs.writeFileSync(f, text, "utf8"); return f; }
function cloneEnv(fn) { const e = JSON.parse(ctEnvelopeText); fn(e); return JSON.stringify(e); }
const badFiles = {
  unversioned_plain_legacy: writeBad("unversioned-plain-legacy", legacyPayloadText),
  candidate_in_legacy_ok: writeBad("candidate-valid", ctEnvelopeText),
  wrong_version: writeBad("wrong-version", cloneEnv(e => { e.route.version = "ch62-opt-2"; })),
  other_candidate_version: writeBad("other-candidate-version", cloneEnv(e => { e.route.version = "ch60-ct-1"; })),
  wrong_seed: writeBad("wrong-seed", cloneEnv(e => { e.route.seed = 620102; })),
  wrong_ruleset: writeBad("wrong-ruleset", cloneEnv(e => { e.route.ruleset = "other"; })),
  unknown_envelope_field: writeBad("unknown-envelope-field", cloneEnv(e => { e.extra = 1; })),
  unknown_route_field: writeBad("unknown-route-field", cloneEnv(e => { e.route.extra = 1; })),
  missing_route: writeBad("missing-route", cloneEnv(e => { delete e.route; })),
  malformed_json: writeBad("malformed-json", '{"app":"republic-route","schema":"republic-route/1","route":'),
  payload_metadata_injected: writeBad("payload-metadata-injected", cloneEnv(e => {
    const p = JSON.parse(e.payload); p.route = { ruleset: "portable", version: "ch62-opt-1", seed: 620101 }; e.payload = JSON.stringify(p);
  }))
};

async function stateHash(page) {
  return page.evaluate(() => {
    const t = saveText(); let h = 2166136261;
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return { q: G.n.q, R, sxr: G.sx ? G.sx.r : null, nm: G.me ? G.me.nm : null, len: t.length, fnv: h >>> 0 };
  });
}
async function saveTextSha(page) {
  const t = await page.evaluate(() => saveText());
  return { bytes: Buffer.byteLength(t, "utf8"), sha256: hash(t) };
}
async function dismissModals(page) {
  for (let i = 0; i < 30; i++) {
    const btn = page.locator(".mm button.big").first();
    if (!(await btn.count())) break;
    await btn.click();
    await page.waitForTimeout(20);
  }
}
async function gotoLoadScreen(page) {
  await dismissModals(page);
  // Close any open drawer, then use actual UI navigation to the load screen.
  if (await page.locator(".drawer").count()) { await page.locator(".drawer button.x").first().click(); await page.waitForSelector(".drawer", { state: "detached" }).catch(() => {}); }
  const st = await page.evaluate(() => ({ g: !!G, mnOn: typeof MN !== "undefined" ? !!MN.on : null, v: typeof MN !== "undefined" ? MN.v : null }));
  if (st.g) {
    if (!(st.mnOn && st.v === "load")) {
      const menu = page.locator('button[aria-label="Main menu"]').first();
      if (await menu.count()) { await menu.click(); await page.waitForTimeout(50); }
      const loadBtn = page.locator('button[onclick="mnGo(\'load\')"]').first();
      await loadBtn.waitFor({ state: "visible", timeout: 15000 });
      await loadBtn.click();
    }
  } else if (!(st.mnOn && st.v === "load")) {
    const loadBtn = page.locator('button[onclick="mnGo(\'load\')"]').first();
    if (await loadBtn.count()) await loadBtn.click();
  }
  await page.waitForSelector("#imp", { state: "attached", timeout: 15000 });
}
async function importNoConfirm(page, file, expectQ) {
  await gotoLoadScreen(page);
  await page.locator("#imp").setInputFiles(file);
  await page.waitForFunction(q => typeof G !== "undefined" && G && G.n.q === q, expectQ, { timeout: 30000 });
}
async function importWithConfirm(page, file) {
  await gotoLoadScreen(page);
  await page.locator("#imp").setInputFiles(file);
  const btn = page.locator("button", { hasText: "without saving" }).first();
  await btn.waitFor({ state: "visible", timeout: 15000 });
  await btn.click();
}
async function advanceQuarter(page, expectQ) {
  await dismissModals(page);
  if (await page.locator(".drawer").count()) { await page.locator(".drawer button.x").first().click(); await page.waitForSelector(".drawer", { state: "detached" }).catch(() => {}); }
  await page.locator('button[onclick="nq(1)"]').first().click();
  await page.waitForFunction(q => typeof G !== "undefined" && G && G.n.q === q, expectQ, { timeout: 30000 });
}
async function openDrawer(page) {
  await dismissModals(page);
  if (!(await page.locator(".drawer").count())) {
    await page.locator('button[aria-label="Save and load"]').first().click();
    await page.waitForSelector(".drawer", { timeout: 15000 });
  }
}
async function closeDrawer(page) {
  if (await page.locator(".drawer").count()) { await page.locator(".drawer button.x").first().click(); await page.waitForSelector(".drawer", { state: "detached" }).catch(() => {}); }
}
async function saveSlotUi(page, k) {
  await openDrawer(page);
  await page.locator("#sl").selectOption(k);
  await page.locator('button[onclick="sv($(\'sl\').value)"]').first().click();
  await page.waitForFunction(k => localStorage.getItem("rps" + k) != null, k, { timeout: 15000 });
  await page.waitForTimeout(50);
  await closeDrawer(page);
}
async function readSlot(page, k) {
  return page.evaluate(k => { const raw = localStorage.getItem("rps" + k); return raw == null ? null : { raw, text: unpackText(raw), rpm: localStorage.getItem("rpm" + k) }; }, k);
}
async function exportUi(page) {
  await openDrawer(page);
  const dlPromise = page.waitForEvent("download", { timeout: 30000 });
  await page.locator('.drawer button[onclick="exportSave()"]').first().click();
  const dl = await dlPromise;
  const p = await dl.path();
  const text = fs.readFileSync(p, "utf8");
  const suggested = dl.suggestedFilename();
  await closeDrawer(page);
  return { text, suggested };
}
function checkEnvelope(text, version, seed) {
  let o; try { o = JSON.parse(text); } catch (e) { return { ok: false, why: "json" }; }
  const keys = Object.keys(o).sort(), rkeys = o.route && typeof o.route === "object" ? Object.keys(o.route).sort() : [];
  const payload = typeof o.payload === "string" ? o.payload : null;
  const routeOk = o.app === "republic-route" && o.schema === "republic-route/1" &&
    JSON.stringify(keys) === JSON.stringify(["app", "payload", "route", "schema"]) &&
    JSON.stringify(rkeys) === JSON.stringify(["ruleset", "seed", "version"]) &&
    o.route.ruleset === "portable" && o.route.version === version && o.route.seed === seed &&
    payload != null && JSON.parse(payload).app === "republic" && JSON.parse(payload).v === 11;
  return { ok: !!routeOk, app: o.app, schema: o.schema, route: o.route || null, keys, rkeys,
    payloadBytes: payload ? Buffer.byteLength(payload, "utf8") : null, payloadSha256: payload ? hash(payload) : null };
}
async function launchPage(ctx) {
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", e => errors.push(e.message));
  await p.route("**/*", route => {
    const u = route.request().url();
    if (u.startsWith("http://127.0.0.1:")) return route.continue();
    errors.push("external request " + u); return route.abort();
  });
  return { p, errors };
}
async function waitApp(page) { await page.waitForFunction(() => typeof render === "function" && typeof saveText === "function" && typeof G !== "undefined", null, { timeout: 30000 }); }

const evidence = { schema: "ch62-desktop-ui/1", at: new Date().toISOString(), referenceCheck, flows: {}, rejections: {}, legacyParity: {}, errors: [] };
async function main() {
const ctServer = await startServer("opt"), prodServer = await startProductionServer();
const browser = await chromium.launch({ args: ["--disable-gpu"] });
try {
  // ---------- Candidate CT opt-in flow ----------
  {
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const { p, errors } = await launchPage(ctx);
    const flow = {};
    try {
      await p.goto(ctServer.url + "/index.html?rules=ch62-opt-1&seed=620101");
      await waitApp(p);
      flow.optIn = await p.evaluate(() => ch60RouteState());
      await importNoConfirm(p, ctQ16, 16);
      flow.importQ16 = { state: await stateHash(p), saveText: await saveTextSha(p) };
      flow.importQ16.matchesReferenceQ16 = flow.importQ16.saveText.sha256 === ref.q16BeforeDismiss.sha256;

      await saveSlotUi(p, "1");
      const slot1 = await readSlot(p, "1");
      const env1 = checkEnvelope(slot1.text, "ch62-opt-1", 620101);
      flow.saveSlot1 = { storedPacked: slot1.raw !== slot1.text, route: env1, matchesReferenceQ16: env1.payloadSha256 === ref.q16.sha256, rpmPresent: !!slot1.rpm };
      fs.writeFileSync(path.join(TMP, "desktop-slot1-envelope.json"), slot1.text);

      await advanceQuarter(p, 17);
      const auto17 = await readSlot(p, "A");
      const envA17 = checkEnvelope(auto17.text, "ch62-opt-1", 620101);
      flow.autosaveQ17 = { route: envA17, matchesReferenceQ17: envA17.payloadSha256 === ref.quarters[0].sha256, matchesReferenceBytes: envA17.payloadBytes === ref.quarters[0].bytes };
      const exported = await exportUi(p);
      const envExp = checkEnvelope(exported.text, "ch62-opt-1", 620101);
      const exportedPath = path.join(TMP, "desktop-export-q17.json");
      fs.writeFileSync(exportedPath, exported.text, "utf8");
      flow.exportQ17 = { suggested: exported.suggested, route: envExp, matchesReferenceQ17: envExp.payloadSha256 === ref.quarters[0].sha256, equalsUnpackedAutosave: exported.text === auto17.text, bytes: Buffer.byteLength(exported.text, "utf8") };

      // Reload, load candidate slot 1 via UI, then import exported q17 file through confirmation dialog.
      await p.reload();
      await waitApp(p);
      flow.afterReloadOptIn = await p.evaluate(() => ch60RouteState());
      await gotoLoadScreen(p);
      await p.locator('button[onclick="mnLoad(\'1\')"]').first().click();
      await p.waitForFunction(() => typeof G !== "undefined" && G && G.n.q === 16, null, { timeout: 30000 });
      flow.reloadLoadSlot1 = { state: await stateHash(p), saveText: await saveTextSha(p) };
      flow.reloadLoadSlot1.matchesReferenceQ16 = flow.reloadLoadSlot1.saveText.sha256 === ref.q16.sha256;

      await importWithConfirm(p, exportedPath);
      await p.waitForFunction(() => typeof G !== "undefined" && G && G.n.q === 17, null, { timeout: 30000 });
      flow.reloadImportExportQ17 = { state: await stateHash(p), saveText: await saveTextSha(p) };
      flow.reloadImportExportQ17.matchesReferenceQ17 = flow.reloadImportExportQ17.saveText.sha256 === ref.quarters[0].sha256;

      // Continue via UI: q18 and q19; compare autosave payload to Node direct reference.
      flow.continue = [];
      for (const q of [18, 19]) {
        await advanceQuarter(p, q);
        const a = await readSlot(p, "A");
        const e = checkEnvelope(a.text, "ch62-opt-1", 620101);
        const rq = ref.quarters.find(x => x.q === q);
        flow.continue.push({ q, routeOk: e.ok, sha256: e.payloadSha256, bytes: e.payloadBytes, matchesReference: e.payloadSha256 === rq.sha256 && e.payloadBytes === rq.bytes });
      }
      flow.appErrors = errors;
    } catch (e) { flow.fatal = e && e.stack || String(e); evidence.errors.push("candidate flow: " + (e && e.stack || e)); }
    evidence.flows.candidateOPT = flow;
    await ctx.close();
  }

  // ---------- Candidate mode rejection tests (active career untouched) ----------
  {
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1440, height: 900 } });
    const { p, errors } = await launchPage(ctx);
    const rej = { cases: {}, errors: [] };
    try {
      await p.goto(ctServer.url + "/index.html?rules=ch62-opt-1&seed=620101");
      await waitApp(p);
      await importNoConfirm(p, ctQ16, 16);
      await dismissModals(p);
      const before = await stateHash(p);
      rej.before = before;
      for (const [name, file] of Object.entries(badFiles)) {
        if (name === "candidate_in_legacy_ok") continue;
        await importWithConfirm(p, file);
        await p.waitForFunction(() => typeof MN !== "undefined" && MN.on === 1 && MN.v === "load" && !!(MN.importError || msg), null, { timeout: 20000 }).catch(() => {});
        await p.waitForTimeout(100);
        const after = await stateHash(p);
        const err = await p.evaluate(() => MN.importError || msg || "");
        const stateText = await p.evaluate(() => document.querySelector('[role="status"]') ? document.querySelector('[role="status"]').textContent : "");
        rej.cases[name] = { file, message: err, statusText: stateText, activeUnchanged: JSON.stringify(after) === JSON.stringify(before) && after.q === before.q, after: { q: after.q, fnv: after.fnv, len: after.len } };
      }
      rej.appErrors = errors;
    } catch (e) { rej.fatal = e && e.stack || String(e); evidence.errors.push("rejection flow: " + (e && e.stack || e)); }
    evidence.rejections.candidateMode = rej;
    await ctx.close();
  }

  // ---------- Legacy parity: production page vs candidate no-query page ----------
  async function legacyFlow(url, label) {
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const { p, errors } = await launchPage(ctx);
    const out = {};
    try {
      await p.goto(url + "/index.html");
      await waitApp(p);
      out.routeState = await p.evaluate(() => typeof ch60RouteState === "function" ? ch60RouteState().current : { ruleset: "legacy", productionNoCh60Wrapper: true });
      await importNoConfirm(p, legacyQ16, 16);
      out.importQ16 = { state: await stateHash(p), saveText: await saveTextSha(p) };
      await saveSlotUi(p, "1");
      const s1 = await readSlot(p, "1");
      out.slot1Raw = s1.raw; out.slot1Text = s1.text; out.slot1Packed = s1.raw !== s1.text; out.slot1Rpm = s1.rpm;
      await advanceQuarter(p, 17);
      const a = await readSlot(p, "A");
      out.autoRaw = a.raw; out.autoText = a.text;
      out.autoState = await stateHash(p);
      const ex = await exportUi(p);
      out.exportText = ex.text; out.exportSuggested = ex.suggested;
      out.exportSha = hash(ex.text); out.exportBytes = Buffer.byteLength(ex.text, "utf8");
      // Reload and load slot through UI.
      await p.reload(); await waitApp(p);
      await gotoLoadScreen(p);
      await p.locator('button[onclick="mnLoad(\'1\')"]').first().click();
      await p.waitForFunction(() => typeof G !== "undefined" && G && G.n.q === 16, null, { timeout: 30000 });
      out.loadedSlot1 = { state: await stateHash(p), saveText: await saveTextSha(p) };
      // Legacy mode must reject a candidate envelope and keep the active career untouched.
      await importWithConfirm(p, ctQ16);
      await p.waitForFunction(() => typeof MN !== "undefined" && MN.on === 1 && MN.v === "load" && !!(MN.importError || msg), null, { timeout: 20000 }).catch(() => {});
      await p.waitForTimeout(100);
      out.rejectCandidateEnvelope = { message: await p.evaluate(() => MN.importError || msg || ""), statusText: await p.evaluate(() => document.querySelector('[role="status"]') ? document.querySelector('[role="status"]').textContent : ""), active: await stateHash(p) };
      out.activeUnchangedAfterReject = JSON.stringify(out.rejectCandidateEnvelope.active) === JSON.stringify(out.loadedSlot1.state);
      out.appErrors = errors;
    } catch (e) { out.fatal = e && e.stack || String(e); evidence.errors.push(label + ": " + (e && e.stack || e)); }
    await ctx.close();
    return out;
  }
  const prod = await legacyFlow(prodServer.url, "production");
  const candLegacy = await legacyFlow(ctServer.url, "candidate-noquery");
  const parity = {
    slot1RawEqual: prod.slot1Raw === candLegacy.slot1Raw && prod.slot1Raw != null,
    slot1TextEqual: prod.slot1Text === candLegacy.slot1Text,
    autoRawEqual: prod.autoRaw === candLegacy.autoRaw && prod.autoRaw != null,
    exportTextEqual: prod.exportText === candLegacy.exportText,
    exportSuggestedEqual: prod.exportSuggested === candLegacy.exportSuggested,
    loadedSlot1Equal: JSON.stringify(prod.loadedSlot1) === JSON.stringify(candLegacy.loadedSlot1),
    importQ16Equal: JSON.stringify(prod.importQ16) === JSON.stringify(candLegacy.importQ16),
    routeStateLegacy: prod.routeState && candLegacy.routeState && prod.routeState.ruleset === "legacy" && candLegacy.routeState.ruleset === "legacy"
  };
  const slim = x => ({ fatal: x.fatal || null, routeState: x.routeState || null, importQ16: x.importQ16 || null, slot1RawBytes: x.slot1Raw ? Buffer.byteLength(x.slot1Raw, "utf8") : null,
    slot1RawSha256: x.slot1Raw ? hash(x.slot1Raw) : null, slot1Packed: x.slot1Packed, slot1RpmPresent: !!x.slot1Rpm,
    autoRawBytes: x.autoRaw ? Buffer.byteLength(x.autoRaw, "utf8") : null, autoRawSha256: x.autoRaw ? hash(x.autoRaw) : null,
    autoState: x.autoState || null, exportSha: x.exportSha || null, exportBytes: x.exportBytes || null, exportSuggested: x.exportSuggested || null,
    loadedSlot1: x.loadedSlot1 || null, rejectCandidateEnvelope: x.rejectCandidateEnvelope || null, activeUnchangedAfterReject: x.activeUnchangedAfterReject || null, appErrors: x.appErrors || [] });
  evidence.legacyParity = { parity, production: slim(prod), candidateNoQuery: slim(candLegacy) };

  // Summary pass flags.
  const c = evidence.flows.candidateOPT;
  const rejOk = Object.values(evidence.rejections.candidateMode.cases || {}).every(x => x.activeUnchanged);
  evidence.summary = {
    candidateFlowPass: !!c && !c.fatal && c.importQ16 && c.importQ16.matchesReferenceQ16 && c.saveSlot1 && c.saveSlot1.route.ok && c.saveSlot1.matchesReferenceQ16 &&
      c.autosaveQ17 && c.autosaveQ17.route.ok && c.autosaveQ17.matchesReferenceQ17 && c.exportQ17 && c.exportQ17.route.ok && c.exportQ17.matchesReferenceQ17 && c.exportQ17.equalsUnpackedAutosave &&
      c.reloadLoadSlot1 && c.reloadLoadSlot1.matchesReferenceQ16 && c.reloadImportExportQ17 && c.reloadImportExportQ17.matchesReferenceQ17 &&
      (c.continue || []).length === 2 && c.continue.every(x => x.routeOk && x.matchesReference) && (c.appErrors || []).length === 0,
    rejectionPass: rejOk && Object.keys(evidence.rejections.candidateMode.cases || {}).length === Object.keys(badFiles).length - 1,
    legacyParityPass: Object.values(parity).every(Boolean) && candLegacy.activeUnchangedAfterReject === true && (prod.appErrors || []).length === 0 && (candLegacy.appErrors || []).length === 0,
    referenceQ16MatchesDirect: referenceCheck.q16MatchesDirectRun,
    appErrors: evidence.errors
  };
} finally {
  await browser.close().catch(() => {});
  await ctServer.close().catch(() => {});
  await prodServer.close().catch(() => {});
}
fs.writeFileSync(path.join(OUTDIR, "ui.json"), JSON.stringify(evidence, null, 1) + "\n");
console.log(JSON.stringify(evidence.summary, null, 1));
if (!evidence.summary.candidateFlowPass || !evidence.summary.rejectionPass || !evidence.summary.legacyParityPass || !evidence.summary.referenceQ16MatchesDirect) process.exitCode = 1;
}
main().catch(e => { console.error(e && e.stack || String(e)); process.exitCode = 1; });
