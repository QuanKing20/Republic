// CH149 reliability and determinism tests on the packaged desktop preview
// (desktop-preview launcher: IndexedDB + save worker/direct adaptive snapshot).
// Usage: node candidate-qa/ch149-reliability.cjs [root=desktop-preview] [--out=json]
"use strict";
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process"), crypto = require("node:crypto"), assert = require("node:assert/strict");
const { chromium } = require("playwright");
const args = process.argv.slice(2), root = path.resolve(args.find(a => !a.startsWith("--")) || "desktop-preview");
const opt = n => { const a = args.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const COMBINED = args.includes("--combined-gameplay");
const OUT = opt("out"), ORIGIN = "http://127.0.0.1:47725";
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const CFG = { st: "OH", pt: "D", sd: 42, nm: "Perf Tester", ix: -40, start: "office", se: "comp", pri: ["edu", "hlt"], age: 35 };
const ANCHOR_Q200 = { hash: "f45308a31cadf7bd83dfdeb82912f9a355cd3ed2ff94d0c8f2e35cdc332e0cea", r: -1121878240, chars: 5968575 };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function startDesktop(r) { return new Promise((resolve, reject) => { const c = cp.spawn(process.execPath, [path.join(r, "tools/runtime-profile/desktop.cjs"), "--no-open", "--foreground"], { cwd: r, stdio: ["ignore", "pipe", "pipe"], windowsHide: true }); let o = "", e = ""; c.stdout.on("data", b => { o += b; if (/Snapshot [a-f0-9]{64}/.test(o) && /http:\/\/127/.test(o)) resolve(c); }); c.stderr.on("data", b => e += b); c.on("exit", x => { if (!/Snapshot /.test(o)) reject(Error("Launcher exited " + x + ": " + o + e)); }); setTimeout(() => reject(Error("Launcher timeout: " + o + e)), 30000); }); }
async function stopDesktop(c) { if (!c) return; const ex = new Promise(r => c.once("exit", r)); if (process.platform === "win32") { try { cp.execFileSync("taskkill.exe", ["/pid", String(c.pid), "/t", "/f"], { stdio: "ignore" }); } catch (e) { } } else c.kill("SIGTERM"); await Promise.race([ex, sleep(4000)]); }
async function ready(p) { await p.waitForFunction(() => typeof SB !== "undefined" && SB.ready && !SB.busy && !SB.pending && typeof render === "function"); await p.evaluate(() => document.fonts.ready); }
async function startCareer(p, cfg = CFG) {
  await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
  await p.evaluate(c => { newGame(c); G.intro = 0; if (G.en) G.en.seen = 1; MN.on = 0; MNU = 0; tab = "Office"; PRO = null; render(); }, cfg);
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}
async function clickContinue(p) {
  await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => /^Continue/.test(x.textContent.trim())); if (!b) throw Error("Missing Continue button"); b.click(); });
  await p.waitForFunction(() => typeof G !== "undefined" && G && !MN.on && SB.ready && !SB.busy && !SB.pending);
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}
async function reloadReady(p) { await p.reload({ waitUntil: "load" }); await ready(p); await p.evaluate(() => document.fonts.ready); }
async function installRawIdb(p) {
  await p.addInitScript(() => {
    window.__rawGet = k => new Promise((res, rej) => { const r = indexedDB.open("federalis-careers-v1", 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains("slots")) r.result.createObjectStore("slots"); }; r.onerror = () => rej(r.error); r.onsuccess = () => { const db = r.result, g = db.transaction("slots", "readonly").objectStore("slots").get(k); g.onsuccess = () => { const v = g.result === undefined ? null : g.result; db.close(); res(v); }; g.onerror = () => { db.close(); rej(g.error); }; }; });
    window.__rawPut = (k, v) => new Promise((res, rej) => { const r = indexedDB.open("federalis-careers-v1", 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains("slots")) r.result.createObjectStore("slots"); }; r.onerror = () => rej(r.error); r.onsuccess = () => { const db = r.result, tx = db.transaction("slots", "readwrite"); tx.objectStore("slots").put(v, k); tx.oncomplete = () => { db.close(); res(); }; tx.onabort = tx.onerror = () => { db.close(); rej(tx.error || r.error); }; }; });
  });
}
async function digest(p) {
  return p.evaluate(async () => {
    const t = saveText(), h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
    return {
      q: G.n.q, r: R, chars: t.length, hash: [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join(""),
      nodes: document.getElementById("app").getElementsByTagName("*").length,
      heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 104857.6) / 10 : null,
      workerId: typeof SBWorkerId !== "undefined" ? SBWorkerId : null,
      lastChars: typeof SBLastSnapshotChars !== "undefined" ? SBLastSnapshotChars : 0,
      statusEl: !!document.getElementById("sb-status")
    };
  });
}
async function advanceFast(p, n = 1) {
  for (let i = 0; i < n; i++) {
    const expect = await p.evaluate(() => { const b = document.querySelector('#bar button[onclick="nq(1)"]'), q0 = G.n.q; if (!b) throw Error("Missing Advance button"); b.click(); { const g = document.querySelector('#bar button[onclick="advGo()"]'); if (g) g.click(); } return q0 + 1; });
    await p.waitForFunction(q => G.n.q >= q && SB.ready && !SB.busy && !SB.pending, expect);
  }
}
async function advanceClick1(p) {
  const expect = await p.evaluate(() => { const b = document.querySelector('#bar button[onclick="nq(1)"]'), q0 = G.n.q; if (!b) throw Error("Missing Advance button"); b.click(); { const g = document.querySelector('#bar button[onclick="advGo()"]'); if (g) g.click(); } return q0 + 1; });
  await p.waitForFunction(q => G.n.q >= q && SB.ready && !SB.busy && !SB.pending, expect);
}
async function freshCtx(tag) { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ch149-" + tag + "-")); const ctx = await chromium.launchPersistentContext(dir, { executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, viewport: { width: 1440, height: 900 }, ...(COMBINED ? {reducedMotion:"reduce"} : {}) }); return { dir, ctx }; }

async function scenarioDeterministicAndAdaptive() {
  const results = {};
  const first = await freshCtx("det1"), second = await freshCtx("det2");
  try {
    const run = async (bundle, tag) => {
      const p = bundle.ctx.pages()[0] || await bundle.ctx.newPage(), errors = [];
      p.on("pageerror", e => errors.push(String(e))); p.on("dialog", d => d.accept());
      await installRawIdb(p); await p.goto(ORIGIN + "/", { waitUntil: "load" }); await ready(p);
      await startCareer(p);
      await p.evaluate(() => { window.__ch149Renders = 0; window.__ch149RenderSources = {}; const r0 = render; render = function () { window.__ch149Renders++; const caller=(new Error().stack||"").split("\n")[2]||"unknown";window.__ch149RenderSources[caller]=(window.__ch149RenderSources[caller]||0)+1;return r0(); }; });
      const cp = {};
      let advanced = 0;
      for (const q of [1, 12, 50, 100, 200]) {
        await advanceFast(p, q - advanced); advanced = q;
        await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
        const d = await digest(p), renders = await p.evaluate(() => window.__ch149Renders);
        const raw = await p.evaluate(() => __rawGet("A"));
        assert.equal(d.q, q, tag + " Q" + q); assert.equal(d.statusEl, false, tag + " status node cleared after autosave at Q" + q);
        const sources=await p.evaluate(()=>window.__ch149RenderSources);
        assert.equal(renders, q, tag + " exactly one render per quarter (no completion render) at Q" + q+" callers "+JSON.stringify(sources));
        assert.equal(raw.revision, q, tag + " autosave revision at Q" + q);
        if (q === 1) assert.ok(d.workerId >= 1, tag + " small save uses the worker");
        if (q === 12) { assert.ok(d.lastChars >= 1500000, tag + " snapshot crossed direct threshold"); cp.workerAt12 = d.workerId; }
        if (q > 12) assert.equal(d.workerId, cp.workerAt12, tag + " large saves use direct serialization (worker id stable) at Q" + q);
        cp["q" + q] = { q: d.q, r: d.r, chars: d.chars, hash: d.hash, renders, nodes: d.nodes, heapMB: d.heapMB, workerId: d.workerId };
        if (q === 200) {
          await p.evaluate(() => document.fonts.ready);
          await reloadReady(p); await clickContinue(p);
          const after = await p.evaluate(async () => { const t = saveText(), h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return { q: G.n.q, r: R, hash: [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("") }; });
          assert.equal(after.q, 200); assert.equal(after.hash, d.hash, tag + " reload Continue exact"); assert.equal(after.r, d.r);
          cp.reloadExact = true;
        }
      }
      assert.equal(errors.length, 0, tag + " no page errors: " + errors.join(" | "));
      cp.errors = errors; return cp;
    };
    const a = await run(first, "run1"), b = await run(second, "run2");
    for (const q of [50, 100, 200]) {
      assert.equal(a["q" + q].hash, b["q" + q].hash, "deterministic Q" + q + " save bytes across fresh profiles");
      assert.equal(a["q" + q].r, b["q" + q].r, "deterministic Q" + q + " RNG");
      assert.equal(a["q" + q].chars, b["q" + q].chars, "deterministic Q" + q + " size");
    }
    // The original performance-only PR's exact historical Q200 anchor is
    // retained by default. Integrated gameplay intentionally changes outcomes;
    // in that mode require two exact fresh-profile replays and exact reload instead.
    const combined = COMBINED;
    if (!combined) {
      assert.equal(a.q200.hash, ANCHOR_Q200.hash, "Q200 deterministic anchor matches the base build");
      assert.equal(a.q200.r, ANCHOR_Q200.r, "Q200 RNG anchor matches the base build");
      assert.equal(a.q200.chars, ANCHOR_Q200.chars, "Q200 save size anchor matches the base build");
    }
    results.run1 = a; results.run2 = b;
    results.deterministic = { checkpoints: [50, 100, 200], identicalAcrossProfiles: true, baseAnchorQ200: !combined, combinedGameplay: combined };
    results.memory = { domNodes: [a.q50.nodes, a.q100.nodes, a.q200.nodes], note: "heap growth is measured in candidate-qa/ch149-performance.cjs" };
  } finally { await first.ctx.close(); await second.ctx.close(); fs.rmSync(first.dir, { recursive: true, force: true }); fs.rmSync(second.dir, { recursive: true, force: true }); }
  return results;
}

async function scenarioStatusAndFailureRecovery() {
  const results = {}; const bundle = await freshCtx("status");
  try {
    const p = bundle.ctx.pages()[0] || await bundle.ctx.newPage(), errors = [];
    p.on("pageerror", e => errors.push(String(e))); p.on("dialog", d => d.accept());
    await installRawIdb(p); await p.goto(ORIGIN + "/", { waitUntil: "load" }); await ready(p); await startCareer(p);
    await p.evaluate(() => { window.__ch149Renders = 0; window.__ch149RenderSources = {}; const r0 = render; render = function () { window.__ch149Renders++; const caller=(new Error().stack||"").split("\n")[2]||"unknown";window.__ch149RenderSources[caller]=(window.__ch149RenderSources[caller]||0)+1;return r0(); }; });
    // Pending indicator is painted in place and removed without a second full render.
    await p.evaluate(() => {
      const orig = SB.store.write.bind(SB.store);
      window.__origWrite = orig; let delay = true;
      SB.store.write = function (...a) { if (!delay) return orig(...a); delay = false; return new Promise((res, rej) => setTimeout(() => orig(...a).then(res, rej), 250)); };
    });
    await p.evaluate(() => { document.querySelector('#bar button[onclick="nq(1)"]').click(); { const g = document.querySelector('#bar button[onclick="advGo()"]'); if (g) g.click(); } });
    await p.waitForFunction(() => G.n.q === 1 && SB.pending === 1);
    const pendingUi = await p.evaluate(() => { const el = document.getElementById("sb-status"), small = el && el.querySelector("small"); return { exists: !!el, role: el && el.getAttribute("role"), text: small && small.textContent, renders: window.__ch149Renders }; });
    assert.equal(pendingUi.exists, true, "pending status node exists while saving"); assert.equal(pendingUi.role, "status");
    assert.match(pendingUi.text, /1 save pending/); assert.equal(pendingUi.renders, 1, "pending status comes from the quarter render");
    await p.waitForFunction(() => G.n.q === 1 && SB.ready && !SB.pending && !SB.busy);
    const doneUi = await p.evaluate(() => ({ exists: !!document.getElementById("sb-status"), renders: window.__ch149Renders, rec: null }));
    assert.equal(doneUi.exists, false, "status node removed in place after autosave"); assert.equal(doneUi.renders, 1, "no completion render after autosave");
    const q1 = await p.evaluate(async () => ({ text: saveText(), r: R, rec: await __rawGet("A") }));
    assert.equal(q1.rec.revision, 1); assert.equal(q1.rec.text, q1.text);
    results.pendingInPlace = { pendingText: pendingUi.text, rendersDuringSave: pendingUi.renders, statusCleared: !doneUi.exists, rendersAfterSave: doneUi.renders };
    // Quota failure: alert renders, previous committed save survives, retry commits exact live state.
    await p.evaluate(() => { let fail = true; SB.store.write = function (...a) { if (fail) { fail = false; return Promise.reject(new DOMException("The quota has been exceeded.", "QuotaExceededError")); } return window.__origWrite(...a); }; });
    await p.evaluate(() => { document.querySelector('#bar button[onclick="nq(1)"]').click(); { const g = document.querySelector('#bar button[onclick="advGo()"]'); if (g) g.click(); } });
    await p.waitForFunction(() => G.n.q === 2 && SB.ready && !SB.pending && !SB.busy);
    const failed = await p.evaluate(async () => ({ q: G.n.q, r: R, text: saveText(), svfail: SVFAIL, svwarn: SVWARN, err: SB.errors.A, renders: window.__ch149Renders, alert: !!document.querySelector('[role="alert"]'), rec: await __rawGet("A") }));
    assert.ok(failed.svfail); assert.equal(failed.svwarn, 1); assert.match(failed.err, /Save failed/i); assert.equal(failed.alert, true);
    assert.equal(failed.renders, 3, "failure completion renders the alert");
    assert.equal(failed.rec.revision, 1); assert.equal(failed.rec.text, q1.text, "failed write kept previous committed autosave");
    await p.evaluate(() => { SB.store.write = window.__origWrite; document.querySelector('button[onclick="sv(\'A\')"]').click(); });
    await p.waitForFunction(() => SB.ready && !SB.pending && !SB.busy && !SB.errors.A);
    const retried = await p.evaluate(async () => ({ text: saveText(), r: R, svfail: SVFAIL, svwarn: SVWARN, err: SB.errors.A, renders: window.__ch149Renders, alert: !!document.querySelector('[role="alert"]'), rec: await __rawGet("A") }));
    assert.equal(retried.svfail, ""); assert.equal(retried.svwarn, 0); assert.equal(retried.err, undefined); assert.equal(retried.alert, false, "retry clears the alert banner");
    assert.equal(retried.text, failed.text, "retry commits identical live state"); assert.equal(retried.r, failed.r); assert.equal(retried.rec.revision, 2); assert.equal(retried.rec.text, failed.text);
    results.quotaRecovery = { alertShown: failed.alert, previousPreserved: failed.rec.text === q1.text, retryRevision: retried.rec.revision, retryExact: retried.rec.text === failed.text };
    await reloadReady(p); await clickContinue(p);
    const loaded = await p.evaluate(async () => { const t = saveText(), h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return { q: G.n.q, r: R, hash: [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("") }; });
    assert.equal(loaded.q, 2); assert.equal(loaded.r, failed.r); assert.equal(loaded.hash, sha(failed.text));
    assert.equal(errors.length, 0, "no page errors: " + errors.join(" | ")); results.errors = errors;
  } finally { await bundle.ctx.close(); fs.rmSync(bundle.dir, { recursive: true, force: true }); }
  return results;
}

async function scenarioWorkerFailureRetry() {
  const results = {}; const bundle = await freshCtx("worker");
  try {
    const p = bundle.ctx.pages()[0] || await bundle.ctx.newPage(), errors = [];
    p.on("pageerror", e => errors.push(String(e))); p.on("dialog", d => d.accept());
    await p.route("**/src/save-worker.js", r => r.abort());
    await installRawIdb(p); await p.goto(ORIGIN + "/", { waitUntil: "load" }); await ready(p); await startCareer(p);
    await p.evaluate(() => { document.querySelector('#bar button[onclick="nq(1)"]').click(); { const g = document.querySelector('#bar button[onclick="advGo()"]'); if (g) g.click(); } });
    await p.waitForFunction(() => G.n.q === 1 && SB.ready && !SB.pending && !SB.busy);
    const failed = await p.evaluate(async () => ({ unavailable: !!SB.workerUnavailable, enabled: saveWorkerEnabled(), svfail: SVFAIL, svwarn: SVWARN, err: SB.errors.A, alert: !!document.querySelector('[role="alert"]'), rec: await __rawGet("A"), text: saveText(), r: R }));
    assert.equal(failed.unavailable, true, "worker script failure marks the worker unavailable"); assert.equal(failed.enabled, false);
    assert.match(failed.svfail, /Background saving is unavailable/i); assert.equal(failed.svwarn, 1); assert.match(failed.err, /background saving is unavailable/i); assert.equal(failed.alert, true); assert.equal(failed.rec, null, "failed worker write leaves slot A empty");
    const retry = await p.evaluate(async () => { const ok = await sv("A"); return { ok, svfail: SVFAIL, svwarn: SVWARN, err: SB.errors.A, alert: !!document.querySelector('[role="alert"]'), rec: await __rawGet("A"), text: saveText(), r: R }; });
    assert.equal(retry.ok, true, "retry serializes directly in this tab"); assert.equal(retry.svfail, ""); assert.equal(retry.svwarn, 0); assert.equal(retry.err, undefined); assert.equal(retry.alert, false);
    assert.equal(retry.rec.revision, 1); assert.equal(retry.rec.text, failed.text); assert.equal(retry.r, failed.r);
    await advanceClick1(p);
    const q2 = await p.evaluate(async () => ({ q: G.n.q, rec: await __rawGet("A"), text: saveText(), r: R }));
    assert.equal(q2.q, 2); assert.equal(q2.rec.revision, 2); assert.equal(q2.rec.text, q2.text);
    results.workerFailure = { rejected: true, notice: failed.svfail, retryDirect: retry.ok, retryRevision: retry.rec.revision, q2Committed: q2.rec.revision === 2 };
    await reloadReady(p); await clickContinue(p);
    const loaded = await p.evaluate(() => ({ q: G.n.q, r: R, text: saveText() })); assert.equal(loaded.q, 2); assert.equal(loaded.r, q2.r); assert.equal(loaded.text, q2.text);
    assert.equal(errors.length, 0, "no page errors: " + errors.join(" | ")); results.errors = errors;
  } finally { await bundle.ctx.close(); fs.rmSync(bundle.dir, { recursive: true, force: true }); }
  return results;
}

async function scenarioInterruptedTabClose() {
  const results = {}; const bundle = await freshCtx("interrupt");
  try {
    let p = bundle.ctx.pages()[0] || await bundle.ctx.newPage(), errors = [];
    const watch = page => { page.on("pageerror", e => errors.push(String(e))); page.on("dialog", d => d.accept()); };
    watch(p); await installRawIdb(p); await p.goto(ORIGIN + "/", { waitUntil: "load" }); await ready(p); await startCareer(p);
    await advanceFast(p, 1);
    const q1 = await p.evaluate(async () => ({ text: saveText(), r: R, rec: await __rawGet("A") }));
    assert.equal(q1.rec.revision, 1); assert.equal(q1.rec.text, q1.text);
    // Hold the next autosave in a delayed write, advance once, then close the tab mid-save.
    await p.evaluate(() => {
      const orig = SB.store.write.bind(SB.store); window.__delayed = 0;
      SB.store.write = function (...a) { window.__delayed++; return new Promise((res, rej) => setTimeout(() => orig(...a).then(res, rej), 700)); };
    });
    const live = await p.evaluate(() => { document.querySelector('#bar button[onclick="nq(1)"]').click(); { const g = document.querySelector('#bar button[onclick="advGo()"]'); if (g) g.click(); } return { q: G.n.q, r: R, text: saveText() }; });
    await p.waitForFunction(() => G.n.q === 2 && SB.pending === 1 && window.__delayed === 1);
    await p.close({ runBeforeUnload: false });
    p = await bundle.ctx.newPage(); watch(p); await installRawIdb(p); await p.goto(ORIGIN + "/", { waitUntil: "load" }); await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z")); await ready(p);
    const afterClose = await p.evaluate(async () => ({ q: typeof G !== "undefined" && G ? G.n.q : null, rec: await __rawGet("A"), continueBtn: [...document.querySelectorAll("button")].some(b => /^Continue/.test(b.textContent.trim())), errors: Object.keys(SB.errors) }));
    assert.equal(afterClose.rec.revision, 1, "interrupted save did not advance the committed slot"); assert.equal(afterClose.rec.text, q1.text, "previous committed save is intact"); assert.equal(afterClose.continueBtn, true); assert.deepEqual(afterClose.errors, []);
    await clickContinue(p);
    const loaded = await p.evaluate(() => ({ q: G.n.q, r: R, text: saveText() })); assert.equal(loaded.q, 1); assert.equal(loaded.r, q1.r); assert.equal(loaded.text, q1.text);
    await advanceFast(p, 1);
    const replay = await p.evaluate(async () => ({ q: G.n.q, r: R, text: saveText(), rec: await __rawGet("A") }));
    assert.equal(replay.q, 2); assert.equal(replay.r, live.r, "replayed quarter matches the interrupted live RNG"); assert.equal(replay.text, live.text, "replayed quarter matches the interrupted live state byte-for-byte");
    assert.equal(replay.rec.revision, 2); assert.equal(replay.rec.text, replay.text);
    results.interruptedClose = { committedAfterInterrupt: afterClose.rec.revision, reloadedQ: loaded.q, replayExact: replay.text === live.text, nextRevision: replay.rec.revision };
    assert.equal(errors.length, 0, "no page errors: " + errors.join(" | ")); results.errors = errors;
  } finally { await bundle.ctx.close(); fs.rmSync(bundle.dir, { recursive: true, force: true }); }
  return results;
}

async function scenarioCrossTabBroadcast() {
  const results = {}; const bundle = await freshCtx("xtab");
  try {
    const errors = [], watch = p => { p.on("pageerror", e => errors.push(String(e))); p.on("dialog", d => d.accept()); };
    const a = await bundle.ctx.newPage(), b = await bundle.ctx.newPage(); watch(a); watch(b);
    await installRawIdb(a); await installRawIdb(b);
    await a.goto(ORIGIN + "/", { waitUntil: "load" }); await ready(a); await b.goto(ORIGIN + "/", { waitUntil: "load" }); await ready(b);
    // Tab B is on the main menu when tab A starts and saves its first quarter.
    await startCareer(a);
    await a.evaluate(() => { window.__renders = 0; const r0 = render; render = function () { window.__renders++; return r0(); }; });
    await advanceFast(a, 1);
    await b.waitForFunction(() => SB.metas.A && SB.metas.A.nm === "Perf Tester", null, { timeout: 4000 });
    const menuUi = await b.evaluate(() => ({ meta: SB.metas.A, continueBtn: [...document.querySelectorAll("button")].some(x => /^Continue/.test(x.textContent.trim())), label: [...document.querySelectorAll("button")].find(x => /^Continue/.test(x.textContent.trim()))?.textContent || "" }));
    assert.equal(menuUi.continueBtn, true, "other tab's main menu gets Continue without manual refresh"); assert.match(menuUi.label, /Perf Tester/);
    const aRenders = await a.evaluate(() => window.__renders);
    assert.equal(aRenders, 1, "in-game tab A is not re-rendered by its own commit announcement");
    results.broadcastMenu = { continueOffered: menuUi.continueBtn, label: menuUi.label.replace(/\s+/g, " ").trim(), tabARenders: aRenders };
    // Tab B opens the new-career wizard and types. Tab A commits a slot; B keeps focus and input.
    await b.evaluate(() => { startFresh(); MN.step = 1; render(); });
    const wiz = await b.evaluate(() => { const inp = document.querySelector('#stp input'); if (!inp) return { ok: false }; inp.focus(); inp.value = "Keep My Typing"; window.__wizNode = inp; window.__wizRenders = 0; const r0 = render; render = function () { window.__wizRenders++; return r0(); }; return { ok: true, step: MN.step }; });
    assert.equal(wiz.ok, true, "wizard identity input rendered");
    await a.evaluate(async () => { const orig = SB.store.write.bind(SB.store); let d = true; SB.store.write = function (...x) { if (!d) return orig(...x); d = false; return new Promise((res, rej) => setTimeout(() => orig(...x).then(res, rej), 100)); }; });
    await a.evaluate(async () => { await saveBrowserWrite("1", 0); });
    await sleep(500);
    const wizAfter = await b.evaluate(() => { const inp = document.querySelector('#stp input'); return { sameNode: inp === window.__wizNode, value: inp && inp.value, focused: document.activeElement === inp, step: MN.step, v: MN.v, renders: window.__wizRenders }; });
    assert.equal(wizAfter.sameNode, true, "wizard DOM not replaced by cross-tab save"); assert.equal(wizAfter.value, "Keep My Typing"); assert.equal(wizAfter.focused, true); assert.equal(wizAfter.step, 1); assert.equal(wizAfter.v, "new"); assert.equal(wizAfter.renders, 0, "wizard did not re-render on broadcast");
    results.wizardSafe = wizAfter;
    // The wizard deliberately cannot refresh its archive. On the combined
    // revision-aware game the first stale selection is refused, then the
    // refreshed label may be selected deliberately. No career was opened.
    if(COMBINED){
      const stale=await b.evaluate(async()=>{MN.v="load";render();const ok=await saveBrowserLoad("1");return {ok,empty:G===null,note:SB.errors["1"],version:SBDisplayed["1"]}});
      assert.equal(stale.ok,false,"unseen revision must not load");assert.equal(stale.empty,true);assert.match(stale.note,/slot changed/i);assert.ok(Number.isSafeInteger(stale.version));
      results.staleArchiveRefusal=stale;
    }
    // Tab B explicitly loads the refreshed slot, then A commits a newer revision.
    const bLoaded = await b.evaluate(async () => { const ok = await saveBrowserLoad("1"); return { ok, q: G?.n.q, r: R, text: G?saveText():null, meta: SB.metas["1"] }; });
    assert.equal(bLoaded.ok, true); assert.equal(bLoaded.q, 1, "slot 1 from tab A is at Q1");
    // Tab B is in-game and switches tab; tab A advances to Q2. B must not be re-rendered or moved.
    await b.evaluate(() => { tab = "Stories"; PRO = null; render(); window.__inGameNode = document.querySelector('main.view'); window.__inGameRenders = 0; const r0 = render; render = function () { window.__inGameRenders++; return r0(); }; window.__before = saveText(); });
    await advanceFast(a, 1);
    await sleep(400);
    const inGame = await b.evaluate(() => ({ tab, connected: window.__inGameNode === document.querySelector('main.view'), renders: window.__inGameRenders, textSame: saveText() === window.__before }));
    assert.equal(inGame.tab, "Stories", "in-game tab keeps its screen on cross-tab save"); assert.equal(inGame.connected, true, "in-game view not replaced"); assert.equal(inGame.renders, 0, "in-game tab not re-rendered by broadcast"); assert.equal(inGame.textSame, true, "in-game career state untouched");
    results.inGameSafe = inGame;
    // Tab A commits slot 1 revision 3; stale tab B cannot overwrite it even after broadcast/background peeks.
    await a.evaluate(async () => { await saveBrowserWrite("1", 0); });
    await sleep(300);
    const rec3 = await a.evaluate(() => __rawGet("1"));
    const conflict = await b.evaluate(async () => { const ok = await saveBrowserWrite("1", 0); return { ok, err: SB.errors["1"], rec: await __rawGet("1") }; });
    assert.equal(conflict.ok, false, "stale cross-tab slot write is refused"); assert.match(conflict.err, /changed in another tab/i); assert.equal(conflict.rec.revision, rec3.revision); assert.equal(conflict.rec.text, rec3.text);
    results.conflictProtection = { refused: conflict.ok === false, preservedRevision: conflict.rec.revision, notice: conflict.err };
    assert.equal(errors.length, 0, "no page errors: " + errors.join(" | ")); results.errors = errors;
  } finally { await bundle.ctx.close(); fs.rmSync(bundle.dir, { recursive: true, force: true }); }
  return results;
}

async function scenarioLegacyAndBackup() {
  const results = {};
  const seed = await freshCtx("legacy"), restore = await freshCtx("restore");
  const exportFile = path.join(os.tmpdir(), "ch149-backup-" + process.pid + ".json");
  try {
    const p = seed.ctx.pages()[0] || await seed.ctx.newPage(), errors = [];
    p.on("pageerror", e => errors.push(String(e))); p.on("dialog", d => d.accept());
    await installRawIdb(p); await p.goto(ORIGIN + "/", { waitUntil: "load" }); await ready(p); await startCareer(p);
    await advanceFast(p, 6);
    const q6 = await p.evaluate(() => ({ q: G.n.q, r: R, text: saveText() }));
    // Export from the live UI download action.
    const downloadPromise = p.waitForEvent("download");
    await p.evaluate(() => exportSave());
    const dl = await downloadPromise, dlPath = await dl.path();
    const exported = fs.readFileSync(dlPath, "utf8").replace(/\r\n/g, "\n");
    fs.writeFileSync(exportFile, exported + (exported.endsWith("\n") ? "" : "\n"));
    assert.equal(exported.replace(/\n$/, ""), q6.text, "export file equals the live save text");
    assert.equal(sha(exported.replace(/\n$/, "")), sha(q6.text));
    results.export = { bytes: Buffer.byteLength(exported), exact: exported.replace(/\n$/, "") === q6.text };
    // Seed a valid packed legacy slot 1 (older localStorage format) and a plain v10 slot 2.
    const packed = await p.evaluate(text => ({ packed: packText(text), meta: { nm: "Packed Legacy", off: "State Representative", home: "OH", when: "Q3 2028", p: "D", ts: 1700000000000 } }), q6.text);
    assert.ok(packed.packed.startsWith("RPP1:"), "legacy packed save payload generated");
    const old10 = await p.evaluate(text => { const o = JSON.parse(text); o.v = 10; delete o.G.cau; return JSON.stringify(o); }, q6.text);
    await p.evaluate(({ packed, packedMeta, old10 }) => { localStorage.setItem("rps1", packed); localStorage.setItem("rpm1", JSON.stringify(packedMeta)); localStorage.setItem("rps2", old10); localStorage.setItem("rpm2", JSON.stringify({ nm: "Old Ten", off: "State Representative", home: "OH", when: "Q3 2028", p: "D", ts: 1700000000000 })); }, { packed: packed.packed, packedMeta: packed.meta, old10 });
    await reloadReady(p);
    const legacyLabels = await p.evaluate(() => ({ metas: SB.metas, errors: Object.keys(SB.errors), rps1: localStorage.getItem("rps1"), rps2: localStorage.getItem("rps2") }));
    assert.equal(legacyLabels.metas["1"].nm, "Packed Legacy"); assert.equal(legacyLabels.metas["2"].nm, "Old Ten"); assert.deepEqual(legacyLabels.errors, []); assert.equal(legacyLabels.rps1, packed.packed);
    const loadedPacked = await p.evaluate(async () => { const ok = await saveBrowserLoad("1"); return { ok, q: G.n.q, r: R, text: saveText(), stillPacked: localStorage.getItem("rps1") === undefined ? null : localStorage.getItem("rps1") }; });
    assert.equal(loadedPacked.ok, true); assert.equal(loadedPacked.q, 6); assert.equal(loadedPacked.r, q6.r); assert.equal(loadedPacked.text, q6.text, "packed legacy save loads byte-identically"); assert.equal(loadedPacked.stillPacked, packed.packed, "packed legacy original is not deleted");
    // Saving the loaded legacy slot shadows it in IDB and keeps the legacy key untouched.
    const shadow = await p.evaluate(async () => { const ok = await saveBrowserWrite("1", 0); return { ok, raw: await __rawGet("1"), legacy: localStorage.getItem("rps1") === null ? null : localStorage.getItem("rps1") }; });
    assert.equal(shadow.ok, true); assert.equal(shadow.legacy, packed.packed, "legacy key preserved after migration shadow"); assert.equal(shadow.raw.revision, 1); assert.equal(shadow.raw.text, q6.text);
    results.legacyPacked = { label: legacyLabels.metas["1"].nm, loadedExact: loadedPacked.text === q6.text, legacyPreserved: loadedPacked.stillPacked === packed.packed, shadowRevision: shadow.raw.revision };
    // v10 payload loads through loadText migration to v11.
    const oldLoad = await p.evaluate(old => { const ok = loadText(old); return { ok, q: G.n.q, cau: Array.isArray(G.cau), text: saveText() }; }, old10);
    assert.equal(oldLoad.ok, true); assert.equal(oldLoad.q, 6); assert.equal(oldLoad.cau, true); assert.match(oldLoad.text, /"v":11/);
    results.legacyV10 = { loaded: oldLoad.ok, cauArray: oldLoad.cau, upgraded: /"v":11/.test(oldLoad.text) };
    // Backup restoration in a clean profile from the exported file.
    const r = restore.ctx.pages()[0] || await restore.ctx.newPage(), rErrors = [];
    r.on("pageerror", e => rErrors.push(String(e))); r.on("dialog", d => d.accept());
    await installRawIdb(r); await r.goto(ORIGIN + "/", { waitUntil: "load" }); await ready(r);
    await r.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
    await r.evaluate(() => { MN.on = 1; MN.v = "load"; render(); });
    assert.ok(await r.locator("#imp").count(), "load screen has a file import input");
    await r.setInputFiles("#imp", exportFile);
    await r.waitForFunction(() => typeof G !== "undefined" && G && !MN.on && SB.ready && !SB.busy && !SB.pending);
    const restored = await r.evaluate(async () => { const t = saveText(), h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return { q: G.n.q, r: R, text: t, hash: [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join(""), rec: await __rawGet("A"), unsaved: SBUnsavedImports.has(G) }; });
    assert.equal(restored.q, 6); assert.equal(restored.r, q6.r); assert.equal(restored.text, q6.text, "imported backup restores exact state and RNG"); assert.equal(restored.rec.revision, 1, "empty-archive import is autosaved"); assert.equal(restored.rec.text, q6.text); assert.equal(restored.unsaved, false);
    await reloadReady(r); await clickContinue(r);
    const restoredAgain = await r.evaluate(() => ({ q: G.n.q, r: R, text: saveText() })); assert.equal(restoredAgain.q, 6); assert.equal(restoredAgain.r, q6.r); assert.equal(restoredAgain.text, q6.text, "restored backup reloads Continue exactly");
    results.backupRestore = { fileMatchesLive: exported.replace(/\n$/, "") === q6.text, restoredQ: restored.q, restoredExact: restored.text === q6.text, autoSavedRevision: restored.rec.revision, reloadExact: restoredAgain.text === q6.text };
    assert.equal(errors.length, 0, "no legacy page errors: " + errors.join(" | ")); assert.equal(rErrors.length, 0, "no restore page errors: " + rErrors.join(" | "));
    results.errors = errors.concat(rErrors);
  } finally { await seed.ctx.close(); await restore.ctx.close(); fs.rmSync(seed.dir, { recursive: true, force: true }); fs.rmSync(restore.dir, { recursive: true, force: true }); try { fs.unlinkSync(exportFile); } catch (e) { } }
  return results;
}

(async () => {
  const server = await startDesktop(root);
  const out = { schema: "federalis.ch149.reliability/1", root, generatedAt: new Date().toISOString(), platform: process.platform, node: process.version, scenarios: {} };
  try {
    for (const [name, fn] of [["deterministicAdaptive", scenarioDeterministicAndAdaptive], ["statusFailure", scenarioStatusAndFailureRecovery], ["workerFailure", scenarioWorkerFailureRetry], ["interruptedTabClose", scenarioInterruptedTabClose], ["crossTabBroadcast", scenarioCrossTabBroadcast], ["legacyBackup", scenarioLegacyAndBackup]]) {
      const t0 = Date.now();
      try { out.scenarios[name] = { ok: true, result: await fn(server) }; }
      catch (e) { out.scenarios[name] = { ok: false, error: String(e && e.message || e) }; }
      out.scenarios[name].ms = Date.now() - t0;
      process.stderr.write(`${name}: ${out.scenarios[name].ok ? "PASS" : "FAIL " + out.scenarios[name].error} (${out.scenarios[name].ms} ms)\n`);
    }
  } finally { await stopDesktop(server); }
  out.ok = Object.values(out.scenarios).every(s => s.ok);
  if (OUT) { fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true }); fs.writeFileSync(path.resolve(OUT), JSON.stringify(out, null, 2) + "\n"); }
  console.log(JSON.stringify(out.scenarios, null, 2));
  if (!out.ok) process.exitCode = 1;
})().catch(e => { console.error(e.stack || e); process.exitCode = 2; });
