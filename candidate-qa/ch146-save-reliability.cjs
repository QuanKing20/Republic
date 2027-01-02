// CH146 save reliability tests on the actual packaged desktop (desktop-preview launcher, IndexedDB + save worker).
// Usage: node candidate-qa/ch146-save-reliability.cjs [root=desktop-preview] [--out=json]
// Covers: 12-quarter deterministic reload/replay, quota/storage failure and recovery, aborted write,
// corrupted and older saves (IDB and legacy localStorage), cross-tab conflicts, and unavailable storage.
"use strict";
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process"), crypto = require("node:crypto"), assert = require("node:assert/strict");
const { chromium } = require("playwright");
const args = process.argv.slice(2), root = path.resolve(args.find(a => !a.startsWith("--")) || "desktop-preview");
const opt = n => { const a = args.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const OUT = opt("out"), ORIGIN = "http://127.0.0.1:47725";
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const CFG = { st: "OH", pt: "D", sd: 42, nm: "Perf Tester", ix: -40, start: "office", se: "comp", pri: ["edu", "hlt"], age: 35 };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function startDesktop(r) { return new Promise((resolve, reject) => { const c = cp.spawn(process.execPath, [path.join(r, "tools/runtime-profile/desktop.cjs"), "--no-open", "--foreground"], { cwd: r, stdio: ["ignore", "pipe", "pipe"], windowsHide: true }); let o = "", e = ""; c.stdout.on("data", b => { o += b; if (/Snapshot [a-f0-9]{64}/.test(o) && /http:\/\/127/.test(o)) resolve(c); }); c.stderr.on("data", b => e += b); c.on("exit", x => { if (!/Snapshot /.test(o)) reject(Error("Launcher exited " + x + ": " + o + e)); }); setTimeout(() => reject(Error("Launcher timeout: " + o + e)), 30000); }); }
async function stopDesktop(c) { if (!c) return; const ex = new Promise(r => c.once("exit", r)); if (process.platform === "win32") { try { cp.execFileSync("taskkill.exe", ["/pid", String(c.pid), "/t", "/f"], { stdio: "ignore" }); } catch (e) { } } else c.kill("SIGTERM"); await Promise.race([ex, sleep(4000)]); }

async function ready(p) { await p.waitForFunction(() => typeof SB !== "undefined" && SB.ready && !SB.busy && !SB.pending && typeof render === "function"); await p.evaluate(() => document.fonts.ready); }
async function startCareer(p) {
  await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
  await p.evaluate(cfg => { newGame(cfg); G.intro = 0; if (G.en) G.en.seen = 1; MN.on = 0; MNU = 0; tab = "Office"; PRO = null; render(); }, CFG);
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}
async function advance(p, n = 1) {
  for (let i = 0; i < n; i++) {
    const expect = await p.evaluate(() => { const b = document.querySelector('#bar button[onclick="nq(1)"]'), q0 = G.n.q; if (!b) throw Error("Missing Advance button"); b.click(); { const g = document.querySelector('#bar button[onclick="advGo()"]'); if (g) g.click(); } return q0 + 1; });
    await p.waitForFunction(q => G.n.q >= q && SB.ready && !SB.busy && !SB.pending, expect);
    await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  }
}
async function clickContinue(p) {
  await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => /^Continue/.test(x.textContent.trim())); if (!b) throw Error("Missing Continue button"); b.click(); });
  await p.waitForFunction(() => typeof G !== "undefined" && G && !MN.on && SB.ready && !SB.busy && !SB.pending);
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}
async function reloadReady(p) { await p.reload({ waitUntil: "load" }); await ready(p); await p.evaluate(() => document.fonts.ready); }
async function installRawIdb(p) {
  // Installed before every navigation so Page.reload keeps the raw test helpers.
  await p.addInitScript(() => {
    window.__rawGet = k => new Promise((res, rej) => { const r = indexedDB.open("federalis-careers-v1", 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains("slots")) r.result.createObjectStore("slots"); }; r.onerror = () => rej(r.error); r.onsuccess = () => { const db = r.result, g = db.transaction("slots", "readonly").objectStore("slots").get(k); g.onsuccess = () => { const v = g.result === undefined ? null : g.result; db.close(); res(v); }; g.onerror = () => { db.close(); rej(g.error); }; }; });
    window.__rawPut = (k, v) => new Promise((res, rej) => { const r = indexedDB.open("federalis-careers-v1", 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains("slots")) r.result.createObjectStore("slots"); }; r.onerror = () => rej(r.error); r.onsuccess = () => { const db = r.result, tx = db.transaction("slots", "readwrite"); tx.objectStore("slots").put(v, k); tx.oncomplete = () => { db.close(); res(); }; tx.onabort = tx.onerror = () => { db.close(); rej(tx.error || r.error); }; }; });
  });
}

async function scenarioDeterministic(server) {
  const results = {};
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "ch146-det-"));
  const ctx = await chromium.launchPersistentContext(profileDir, { executablePath:process.env.CHROMIUM_EXECUTABLE||undefined, viewport: { width: 1440, height: 900 } });
  try {
    const p = ctx.pages()[0] || await ctx.newPage(), errors = []; p.on("pageerror", e => errors.push(String(e))); p.on("dialog", d => d.accept());
    await installRawIdb(p); await p.goto(ORIGIN + "/", { waitUntil: "load" }); await ready(p); await startCareer(p);
    await advance(p, 6);
    const q6 = await p.evaluate(() => ({ q: G.n.q, r: R, text: saveText() }));
    await advance(p, 6);
    const q12 = await p.evaluate(() => ({ q: G.n.q, r: R, text: saveText() }));
    assert.equal(q6.q, 6); assert.equal(q12.q, 12);
    const stored = await p.evaluate(() => __rawGet("A"));
    assert.equal(stored.revision, 12, "twelve committed autosaves"); assert.equal(stored.text, q12.text, "stored autosave equals live save text");
    // replay from the Q6 checkpoint in the same live page
    const replay = await p.evaluate(async ({ text6 }) => { const ok = loadText(text6); if (!ok) return { ok: false }; for (let i = 0; i < 6; i++) { { document.querySelector('#bar button[onclick="nq(1)"]').click(); const g = document.querySelector('#bar button[onclick="advGo()"]'); if (g) g.click(); } await new Promise(resolve => { const chk = () => (SB.ready && !SB.busy && !SB.pending) ? requestAnimationFrame(resolve) : requestAnimationFrame(chk); chk(); }); } return { ok: true, q: G.n.q, r: R, text: saveText() }; }, { text6: q6.text });
    assert.equal(replay.ok, true, "checkpoint loads"); assert.equal(replay.q, 12); assert.equal(replay.text, q12.text, "six-quarter replay is byte-identical"); assert.equal(replay.r, q12.r, "RNG state is identical");
    results.replayFromQ6Exact = replay.text === q12.text && replay.r === q12.r && replay.q === 12;
    // reload the page and Continue from the committed Q12 autosave
    await reloadReady(p);
    await clickContinue(p);
    const after = await p.evaluate(() => ({ q: G.n.q, r: R, text: saveText() }));
    assert.equal(after.q, 12); assert.equal(after.text, q12.text, "Continue after reload is byte-identical"); assert.equal(after.r, q12.r, "Continue RNG matches");
    assert.equal(errors.length, 0, "no page errors: " + errors.join(" | "));
    results.reloadQ12Exact = after.text === q12.text && after.r === q12.r;
    results.q12Hash = sha(q12.text); results.q12Chars = q12.text.length; results.q12R = q12.r;
    results.errors = errors;
    // a second fresh profile with the same seed produces the same Q12 save
    const profile2 = fs.mkdtempSync(path.join(os.tmpdir(), "ch146-det2-")), ctx2 = await chromium.launchPersistentContext(profile2, { executablePath:process.env.CHROMIUM_EXECUTABLE||undefined, viewport: { width: 1440, height: 900 } });
    try {
      const p2 = ctx2.pages()[0] || await ctx2.newPage();
      await p2.goto(ORIGIN + "/", { waitUntil: "load" }); await ready(p2); await startCareer(p2); await advance(p2, 12);
      const second = await p2.evaluate(() => saveText());
      assert.equal(sha(second), sha(q12.text), "second fresh profile with same seed matches Q12 save bytes");
      results.freshProfileQ12Exact = second === q12.text;
    } finally { await ctx2.close(); fs.rmSync(profile2, { recursive: true, force: true }); }
  } finally { await ctx.close(); fs.rmSync(profileDir, { recursive: true, force: true }); }
  return results;
}

async function scenarioQuotaAndAbort(server) {
  const results = {};
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "ch146-quota-"));
  const ctx = await chromium.launchPersistentContext(profileDir, { executablePath:process.env.CHROMIUM_EXECUTABLE||undefined, viewport: { width: 1440, height: 900 } });
  try {
    const p = ctx.pages()[0] || await ctx.newPage(), errors = []; p.on("pageerror", e => errors.push(String(e))); p.on("dialog", d => d.accept());
    await installRawIdb(p); await p.goto(ORIGIN + "/", { waitUntil: "load" }); await ready(p); await startCareer(p);
    await advance(p, 1);
    const q1 = await p.evaluate(async () => ({ q: G.n.q, r: R, text: saveText(), rec: await __rawGet("A") }));
    assert.equal(q1.q, 1); assert.equal(q1.rec.revision, 1); assert.equal(q1.rec.text, q1.text);
    // one failed autosave: quota error thrown by put inside the readwrite transaction
    const failure = await p.evaluate(async () => {
      const orig = IDBObjectStore.prototype.put, state = { armed: true, calls: 0 };
      IDBObjectStore.prototype.put = function (...a) { state.calls++; if (state.armed) { state.armed = false; const e = Error("quota exceeded"); e.name = "QuotaExceededError"; throw e; } return orig.apply(this, a); };
      { document.querySelector('#bar button[onclick="nq(1)"]').click(); const g = document.querySelector('#bar button[onclick="advGo()"]'); if (g) g.click(); }
      await new Promise(resolve => { const chk = () => (G.n.q === 2 && SB.ready && !SB.busy && !SB.pending) ? resolve() : requestAnimationFrame(chk); chk(); });
      IDBObjectStore.prototype.put = orig;
      const ev = new Event("beforeunload", { cancelable: true }); window.dispatchEvent(ev);
      return { q: G.n.q, calls: state.calls, svfail: SVFAIL, svwarn: SVWARN, err: SB.errors.A, pending: SB.pending, guarded: ev.defaultPrevented, text2: saveText(), r: R, stored: await __rawGet("A") };
    });
    assert.equal(failure.q, 2); assert.ok(failure.calls >= 1); assert.match(failure.svfail, /Save failed/i); assert.match(failure.err, /Save failed/i); assert.equal(failure.svwarn, 1); assert.equal(failure.pending, 0);
    assert.equal(failure.guarded, true, "failed autosave protects the quarter on unload");
    assert.deepEqual(failure.stored, q1.rec, "previous committed autosave is preserved byte-for-byte");
    assert.notEqual(failure.text2, q1.text, "live career advanced while the previous save stayed committed");
    results.quotaFailure = { reported: true, guarded: failure.guarded, previousPreserved: JSON.stringify(failure.stored) === JSON.stringify(q1.rec) };
    // reload: Continue must load the previous committed Q1 save, never a partial Q2
    await reloadReady(p);
    const menu = await p.evaluate(() => ({ metas: SB.metas, errors: SB.errors, continueBtn: [...document.querySelectorAll("button")].some(b => /^Continue/.test(b.textContent.trim())) }));
    assert.equal(menu.continueBtn, true, "Continue offered from the preserved Q1 autosave");
    await clickContinue(p);
    const loaded = await p.evaluate(() => ({ q: G.n.q, r: R, text: saveText(), svfail: SVFAIL }));
    assert.equal(loaded.q, 1); assert.equal(loaded.text, q1.text, "reload loads the previous committed save exactly"); assert.equal(loaded.r, q1.r);
    results.reloadAfterFailure = { q: loaded.q, exact: loaded.text === q1.text, rng: loaded.r === q1.r };
    // retry from Q1 with storage restored: Q2 must match the failed-attempt live state byte-for-byte
    await advance(p, 1);
    const retry = await p.evaluate(async () => ({ q: G.n.q, r: R, text: saveText(), svfail: SVFAIL, svwarn: SVWARN, err: SB.errors.A, rec: await __rawGet("A") }));
    assert.equal(retry.q, 2); assert.equal(retry.text, failure.text2, "deterministic Q2 after retry matches the failed attempt's live state");
    assert.equal(retry.r, failure.r); assert.equal(retry.svfail, ""); assert.equal(retry.svwarn, 0); assert.equal(retry.err, undefined);
    assert.equal(retry.rec.text, retry.text, "retry commits Q2"); assert.equal(retry.rec.revision, 2);
    results.retryRecovered = { q: retry.q, revision: retry.rec.revision, exactDeterministic: retry.text === failure.text2, noticeCleared: retry.svfail === "" && retry.svwarn === 0 };
    // aborted transaction (interrupted write) on a manual slot must not create or alter the slot
    const abort = await p.evaluate(async () => {
      const orig = IDBObjectStore.prototype.put; let calls = 0;
      IDBObjectStore.prototype.put = function (...a) { calls++; try { this.transaction.abort(); } catch (e) { } throw Error("write interrupted"); };
      let ok, message = "";
      try { ok = await saveBrowserWrite("2", 1); } catch (e) { ok = false; message = String(e); }
      IDBObjectStore.prototype.put = orig;
      return { ok, calls, message, slot2: await __rawGet("2"), err: SB.errors["2"], pending: SB.pending, autosave: await __rawGet("A") };
    });
    assert.equal(abort.ok, false, "aborted transaction fails cleanly"); assert.equal(abort.slot2, null, "aborted write leaves the slot empty"); assert.equal(abort.pending, 0);
    assert.match(abort.err, /Save failed/i); assert.deepEqual(abort.autosave, retry.rec, "other committed slot untouched");
    results.abortedWrite = { rejected: !abort.ok, slotEmpty: abort.slot2 === null, notice: abort.err };
    // reload after the aborted attempt: Continue still loads Q2
    await reloadReady(p); await clickContinue(p);
    const final = await p.evaluate(() => ({ q: G.n.q, text: saveText() })); assert.equal(final.q, 2); assert.equal(final.text, retry.text);
    assert.equal(errors.length, 0, "no page errors: " + errors.join(" | ")); results.errors = errors;
  } finally { await ctx.close(); fs.rmSync(profileDir, { recursive: true, force: true }); }
  return results;
}

async function scenarioCorruptOlderAndLegacy(server) {
  const results = {};
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "ch146-legacy-"));
  const ctx = await chromium.launchPersistentContext(profileDir, { executablePath:process.env.CHROMIUM_EXECUTABLE||undefined, viewport: { width: 1440, height: 900 } });
  try {
    const p = ctx.pages()[0] || await ctx.newPage(), errors = []; p.on("pageerror", e => errors.push(String(e))); p.on("dialog", d => d.accept());
    await installRawIdb(p); await p.goto(ORIGIN + "/", { waitUntil: "load" }); await ready(p); await startCareer(p);
    await advance(p, 1);
    const q1 = await p.evaluate(async () => ({ text: saveText(), r: R }));
    // slot 2: corrupted IDB record; slot 3: corrupted packed legacy; slot 1: valid plain legacy save
    const seeded = await p.evaluate(async q1text => {
      const m = JSON.parse(q1text), old = JSON.parse(q1text); old.v = 10; delete old.G.cau;
      await __rawPut("2", { format: 1, text: "{not a save", meta: null });
      localStorage.setItem("rps1", q1text);
      localStorage.setItem("rpm1", JSON.stringify({ nm: "Legacy Leader", off: "State Representative", home: "OH", when: "Q2 2027", p: "D", ts: 1 }));
      localStorage.setItem("rps3", "RPP1:not-a-valid-payload");
      return { oldVersion: JSON.stringify(old), plain: q1text };
    }, q1.text);
    assert.match(seeded.oldVersion, /"v":10/);
    await reloadReady(p);
    const labels = await p.evaluate(() => ({ metas: SB.metas, errors: SB.errors, legacyRaw: localStorage.getItem("rps1") }));
    assert.equal(labels.metas["1"].nm, "Legacy Leader", "legacy slot label decoded from localStorage rpm");
    assert.equal(labels.metas["2"].bad, 1, "corrupted IDB slot is marked unreadable"); assert.equal(labels.metas["3"].bad, 1, "corrupted packed legacy slot is marked unreadable");
    assert.match(labels.errors["3"], /could not be read/i);
    // load the legacy plain save
    const loadedLegacy = await p.evaluate(async () => { const ok = await saveBrowserLoad("1"); return { ok, q: G.n.q, r: R, text: saveText(), legacyStill: localStorage.getItem("rps1") }; });
    assert.equal(loadedLegacy.ok, true); assert.equal(loadedLegacy.text, seeded.plain, "plain legacy save loads byte-identically"); assert.equal(loadedLegacy.legacyStill, seeded.plain, "legacy original is not deleted or changed");
    results.legacyPlainLoad = { loaded: loadedLegacy.ok, exact: loadedLegacy.text === seeded.plain };
    // loading corrupted slots must not replace the live career
    const beforeBad = await p.evaluate(() => saveText());
    const badAttempts = await p.evaluate(async () => { const a = await saveBrowserLoad("2"), b = await saveBrowserLoad("3"); return { a, b, err2: SB.errors["2"], err3: SB.errors["3"], text: saveText() }; });
    assert.equal(badAttempts.a, false); assert.equal(badAttempts.b, false); assert.equal(badAttempts.text, beforeBad, "live career untouched by corrupted saves");
    assert.ok(badAttempts.err2 && badAttempts.err3, "corrupted load attempts report an error");
    results.corruptIdbRefused = badAttempts.a === false && badAttempts.text === beforeBad;
    results.corruptLegacyRefused = badAttempts.b === false;
    // older save version 10 is migrated by loadText, keeping the career and adding cau
    const oldLoad = await p.evaluate(async old => { const ok = loadText(old); return { ok, q: G.n.q, r: R, cauIsArray: Array.isArray(G.cau), text: saveText() }; }, seeded.oldVersion);
    assert.equal(oldLoad.ok, true, "version 10 save loads"); assert.equal(oldLoad.q, 1); assert.equal(oldLoad.cauIsArray, true); assert.match(oldLoad.text, /"v":11/);
    results.olderVersionMigrated = { loaded: oldLoad.ok, cauArray: oldLoad.cauIsArray, upgradedVersion: /"v":11/.test(oldLoad.text) };
    // cross-tab legacy change: after reading slot 1, another tab changes the legacy payload; first write must conflict and not overwrite
    const legacyRace = await p.evaluate(async () => {
      // reading slot 1 authorizes its current legacy payload
      const rec = await SB.store.read("1");
      localStorage.setItem("rps1", JSON.stringify({ changed: true }));
      const ok = await SB.store.write("1", saveText(), { nm: "Overwrite attempt" }).then(() => true, e => e.name || String(e));
      return { ok, err: SB.errors["1"], raw: localStorage.getItem("rps1") };
    });
    assert.equal(legacyRace.ok, "SaveConflictError", "stale legacy overwrite is refused"); assert.equal(legacyRace.raw, JSON.stringify({ changed: true }), "other tab's legacy payload untouched");
    results.crossTabLegacyConflict = { conflict: legacyRace.ok === "SaveConflictError", legacyPreserved: legacyRace.raw === JSON.stringify({ changed: true }) };
    // cross-tab IDB change on the active slot: a stale tab cannot overwrite the newer committed record
    const idbRace = await p.evaluate(async () => {
      const current = await __rawGet("A");
      // the live tab has observed this revision through its slot reads (refresh it identically)
      await SB.store.read("A");
      // another tab commits a newer revision directly
      const other = { ...current, revision: (current.revision || 0) + 1, meta: { ...(current.meta || {}), nm: "Other tab" } };
      await __rawPut("A", other);
      const ok = await saveBrowserWrite("A", 1);
      return { ok, err: SB.errors.A, after: await __rawGet("A"), expectedRevision: other.revision };
    });
    assert.equal(idbRace.ok, false, "stale tab write is refused"); assert.match(idbRace.err, /changed in another tab/i);
    assert.equal(idbRace.after.revision, idbRace.expectedRevision, "other tab's newer record is retained");
    assert.equal(idbRace.after.meta.nm, "Other tab");
    results.crossTabIdbConflict = { refused: idbRace.ok === false, newerRetained: idbRace.after.revision === idbRace.expectedRevision && idbRace.after.meta.nm === "Other tab", notice: idbRace.err };
    // restore a known clean state by reloading; the app must not have corrupted the record
    await reloadReady(p);
    const afterRace = await p.evaluate(() => ({ ready: SB.ready, errors: Object.keys(SB.errors) }));
    assert.equal(afterRace.ready, true);
    assert.equal(errors.length, 0, "no page errors: " + errors.join(" | ")); results.errors = errors;
  } finally { await ctx.close(); fs.rmSync(profileDir, { recursive: true, force: true }); }
  return results;
}

async function scenarioStorageUnavailable(server) {
  const results = {};
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "ch146-nostore-"));
  const ctx = await chromium.launchPersistentContext(profileDir, { executablePath:process.env.CHROMIUM_EXECUTABLE||undefined, viewport: { width: 1440, height: 900 } });
  try {
    const p = ctx.pages()[0] || await ctx.newPage(), errors = []; p.on("pageerror", e => errors.push(String(e)));
    await p.addInitScript(() => { try { Object.defineProperty(window, "indexedDB", { value: undefined, configurable: true }); } catch (e) { } });
    await p.goto(ORIGIN + "/", { waitUntil: "load" }); await ready(p);
    const init = await p.evaluate(() => ({ idb: SB.enabled, ready: SB.ready, errors: SB.errors, hasStore: !!SB.store }));
    assert.equal(init.idb, true); assert.equal(init.ready, true);
    for (const k of ["A", "1", "2", "3"]) assert.match(init.errors[k], /unavailable|could not be read/i);
    await startCareer(p);
    await advance(p, 1);
    const after = await p.evaluate(() => ({ q: G.n.q, svfail: SVFAIL, err: SB.errors.A, pending: SB.pending, textChars: saveText().length, hasG: !!G }));
    assert.equal(after.q, 1, "career advances with storage unavailable"); assert.equal(after.hasG, true);
    assert.match(after.svfail, /Save failed|unavailable/i); assert.equal(after.pending, 0); assert.ok(after.textChars > 0, "career can still be exported");
    results.storageUnavailable = { menuShown: init.ready, slotsReported: Object.keys(init.errors).length, careerKept: after.hasG && after.q === 1, failureReported: !!after.svfail, exportable: after.textChars > 0 };
    assert.equal(errors.length, 0, "no page errors: " + errors.join(" | ")); results.errors = errors;
  } finally { await ctx.close(); fs.rmSync(profileDir, { recursive: true, force: true }); }
  return results;
}

(async () => {
  const server = await startDesktop(root);
  const out = { schema: "federalis.ch146.save-reliability/1", root, generatedAt: new Date().toISOString(), platform: process.platform, node: process.version, scenarios: {} };
  try {
    for (const [name, fn] of [["deterministic", scenarioDeterministic], ["quotaAndAbort", scenarioQuotaAndAbort], ["corruptOlderLegacy", scenarioCorruptOlderAndLegacy], ["storageUnavailable", scenarioStorageUnavailable]]) {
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
