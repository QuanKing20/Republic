// CH148 follow-up review test: two real tabs of the packaged desktop saving to the same slot.
// Tests the supplied desktop package. Optional --head= identifies the exact revision under test.
// Usage: node candidate-qa/ch148-two-tab-save-review.cjs [root] [--out=json]
// Fresh temporary Chromium profile only. Uses the launcher default IndexedDB + save worker (strict durability).
// Checks conflict protection on autosave slot A and manual slot 1, archive refresh in the other tab,
// then saving to different slots (slot 2 from tab 2, slot 3 from tab 1) and exact Continue reload.
"use strict";
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process"), crypto = require("node:crypto"), assert = require("node:assert/strict");
const { chromium } = require("playwright");
const args = process.argv.slice(2), root = path.resolve(args.find(a => !a.startsWith("--")) || "desktop-preview");
const opt = n => { const a = args.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const OUT = opt("out"), ORIGIN = "http://127.0.0.1:47725";
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CFG1 = { st: "OH", pt: "D", sd: 42, nm: "First Tabber", ix: -40, start: "office", se: "comp", pri: ["edu", "hlt"], age: 35 };
const CFG2 = { ...CFG1, sd: 77, nm: "Second Tabber" };

function packageState(r) {
  const m = name => { try { return sha(fs.readFileSync(path.join(r, name))); } catch (e) { return null; } };
  const launch = fs.readFileSync(path.join(r, "tools/runtime-profile/launch.cjs"), "utf8");
  const inv = JSON.parse(fs.readFileSync(path.join(r, "tools/runtime-profile/inventory.json"), "utf8"));
  const pin = (launch.match(/const INVENTORY_SHA="([a-f0-9]{64})"/) || [])[1] || null;
  const stale = Object.entries(inv).filter(([k, v]) => { try { return sha(fs.readFileSync(path.join(r, k))) !== v; } catch (e) { return true; } }).map(([k]) => k);
  return {
    root: r, inventoryPin: pin, inventoryPinValid: pin ? sha(fs.readFileSync(path.join(r, "tools/runtime-profile/inventory.json"))) === pin : false,
    inventoryEntries: Object.keys(inv).length, staleInventoryEntries: stale,
    files: Object.fromEntries(["index.html", "src/sim.js", "src/save-store.js", "src/save-browser.js", "src/save-worker.js", "src/pack.js", "src/menu.js", "src/main.js"].map(k => [k, m(k)])),
  };
}
function startDesktop(r) { return new Promise((resolve, reject) => { const c = cp.spawn(process.execPath, [path.join(r, "tools/runtime-profile/desktop.cjs"), "--no-open", "--foreground"], { cwd: r, stdio: ["ignore", "pipe", "pipe"], windowsHide: true }); let o = "", e = ""; c.stdout.on("data", b => { o += b; if (/Snapshot [a-f0-9]{64}/.test(o) && /http:\/\/127/.test(o)) resolve(c); }); c.stderr.on("data", b => e += b); c.on("exit", x => { if (!/Snapshot /.test(o)) reject(Error("Launcher exited " + x + ": " + o + e)); }); setTimeout(() => reject(Error("Launcher timeout: " + o + e)), 30000); }); }
async function stopDesktop(c) { if (!c) return; const ex = new Promise(r => c.once("exit", r)); if (process.platform === "win32") { try { cp.execFileSync("taskkill.exe", ["/pid", String(c.pid), "/t", "/f"], { stdio: "ignore" }); } catch (e) { } } else c.kill("SIGTERM"); await Promise.race([ex, sleep(4000)]); }
async function ready(p) { await p.waitForFunction(() => typeof SB !== "undefined" && SB.ready && !SB.busy && !SB.pending && typeof render === "function"); await p.evaluate(() => document.fonts.ready); }
async function idle(p) { await p.waitForFunction(() => typeof SB !== "undefined" && SB.ready && !SB.busy && SB.pending === 0); await settle(p); }
async function settle(p) { await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); }
async function installRawIdb(p) {
  await p.addInitScript(() => {
    window.__rawGet = k => new Promise((res, rej) => { const r = indexedDB.open("federalis-careers-v1", 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains("slots")) r.result.createObjectStore("slots"); }; r.onerror = () => rej(r.error); r.onsuccess = () => { const db = r.result, g = db.transaction("slots", "readonly").objectStore("slots").get(k); g.onsuccess = () => { const v = g.result === undefined ? null : g.result; db.close(); res(v); }; g.onerror = () => { db.close(); rej(g.error); }; }; });
  });
}
async function startCareer(p, cfg) {
  await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
  await p.evaluate(cfg => { newGame(cfg); G.intro = 0; if (G.en) G.en.seen = 1; MN.on = 0; MNU = 0; tab = "Office"; PRO = null; render(); }, cfg);
  await settle(p);
}
async function advance(p, n = 1) {
  for (let i = 0; i < n; i++) {
    const expect = await p.evaluate(() => { const b = document.querySelector('#bar button[onclick="nq(1)"]'), q0 = G.n.q; if (!b) throw Error("Missing Advance button"); b.click(); { const g = document.querySelector('#bar button[onclick="advGo()"]'); if (g) g.click(); } return q0 + 1; });
    await p.waitForFunction(q => G.n.q >= q && SB.ready && !SB.busy && !SB.pending, expect);
    await settle(p);
  }
}
async function openSaveView(p) { await p.evaluate(() => mnGo("load")); await idle(p); }
async function clickSaveHere(p, k) {
  const idx = k === "A" ? 0 : Number(k);
  const found = await p.evaluate(idx => {
    const cards = [...document.querySelectorAll(".slotc")], card = cards[idx];
    if (!card) return { ok: false, cards: cards.length };
    const b = [...card.querySelectorAll("button")].find(x => /Save here/.test(x.textContent));
    if (!b) return { ok: false, reason: "no Save here button", text: card.textContent.slice(0, 120) };
    b.click(); return { ok: true };
  }, idx);
  assert.equal(found.ok, true, "Save here button for " + k + ": " + JSON.stringify(found));
  await p.waitForTimeout(120);
  await idle(p);
}
async function labels(p) { return p.evaluate(() => ({ metas: JSON.parse(JSON.stringify(SB.metas)), cards: [...document.querySelectorAll(".slotc")].map((c, i) => ({ label: ["Autosave", "Slot 1", "Slot 2", "Slot 3"][i] || "card" + i, text: ((c.querySelector(".t") || c).textContent || "").replace(/\s+/g, " ").trim().slice(0, 220), loadDisabled: !!(([...c.querySelectorAll("button")].find(x => /^Load$/.test(x.textContent.trim())) || {}).disabled) })) })); }
async function live(p) { return p.evaluate(() => ({ q: G.n.q, name: G.me.nm, r: R, text: saveText(), hash: null })); }
async function reloadAndContinue(p) {
  await p.reload({ waitUntil: "load" }); await ready(p); await p.evaluate(() => document.fonts.ready);
  const menu = await p.evaluate(() => ({ labels: ["A", "1", "2", "3"].map(k => [k, SB.metas[k] || null]), continueBtn: (() => { const b = [...document.querySelectorAll("button")].find(x => /^Continue/.test(x.textContent.trim())); return b ? b.textContent.trim().slice(0, 120) : null; })() }));
  assert.ok(menu.continueBtn, "Continue button offered after reload");
  await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => /^Continue/.test(x.textContent.trim())); b.click(); });
  await p.waitForFunction(() => typeof G !== "undefined" && G && !MN.on && SB.ready && !SB.busy && !SB.pending);
  await settle(p);
  const after = await p.evaluate(() => ({ q: G.n.q, name: G.me.nm, r: R, text: saveText(), errors: JSON.parse(JSON.stringify(SB.errors)) }));
  return { menu, after };
}

(async () => {
  const pkg = packageState(root);
  assert.equal(pkg.inventoryPinValid, true, "package inventory pin valid");
  assert.equal(pkg.staleInventoryEntries.length, 0, "no stale inventory entries: " + pkg.staleInventoryEntries.slice(0, 5).join(", "));
  const out = { schema: "federalis.ch148.two-tab-save-review/1", testedHead: opt("head") || null, root, package: pkg, generatedAt: new Date().toISOString(), platform: process.platform, node: process.version, results: {} };
  const server = await startDesktop(root);
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "ch148-twotab-"));
  let ctx = null;
  try {
    ctx = await chromium.launchPersistentContext(profileDir, { executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, viewport: { width: 1440, height: 900 } });
    const p1 = ctx.pages()[0] || await ctx.newPage(), p2 = await ctx.newPage();
    const errors = [];
    for (const [name, p] of [["tab1", p1], ["tab2", p2]]) {
      await installRawIdb(p);
      p.on("pageerror", e => errors.push(name + ": " + String(e)));
      p.on("dialog", d => d.accept());
      await p.goto(ORIGIN + "/", { waitUntil: "load" }); await ready(p);
    }
    // Both tabs start on the same fresh empty archive and observe the empty slots.
    const initial = { lang: await p1.evaluate(() => navigator.language), tab1: await labels(p1), tab2: await labels(p2) };
    assert.ok(Object.values(initial.tab1.metas).every(m => m === null || m === undefined), "tab1 starts empty");
    assert.ok(Object.values(initial.tab2.metas).every(m => m === null || m === undefined), "tab2 starts empty");
    out.results.initial = { emptyBothTabs: true, worker: await p1.evaluate(() => saveWorkerEnabled()), idb: await p1.evaluate(() => SB.enabled) };

    // Tab 1: fixed-seed career, one quarter (autosave A), then Save here to Slot 1 through the real UI button.
    await startCareer(p1, CFG1); await advance(p1, 1);
    const tab1Q1 = await p1.evaluate(() => ({ q: G.n.q, name: G.me.nm, r: R, text: saveText() }));
    await openSaveView(p1); await clickSaveHere(p1, "1");
    const recA1 = await p1.evaluate(() => __rawGet("A")), rec1 = await p1.evaluate(() => __rawGet("1"));
    assert.equal(recA1.revision, 1); assert.equal(recA1.meta.nm, CFG1.nm); assert.equal(recA1.text, tab1Q1.text);
    assert.equal(rec1.revision, 1); assert.equal(rec1.meta.nm, CFG1.nm); assert.equal(rec1.text, tab1Q1.text);
    assert.equal(await p1.evaluate(() => SB.errors["1"]), undefined);
    out.results.tab1FirstSave = { autosaveRevision: recA1.revision, slot1Revision: rec1.revision, slot1Hash: sha(rec1.text), slot1Name: rec1.meta.nm, tab1Hash: sha(tab1Q1.text), quarter: tab1Q1.q, r: tab1Q1.r };

    // Tab 2: archive refresh through Load career shows tab 1's committed saves.
    await openSaveView(p2);
    const refreshed = await labels(p2);
    assert.equal(refreshed.metas.A.nm, CFG1.nm, "archive refresh shows autosave label from tab 1");
    assert.equal(refreshed.metas["1"].nm, CFG1.nm, "archive refresh shows slot 1 label from tab 1");
    assert.equal(refreshed.metas["2"], null, "slot 2 is still empty");
    const cardA = refreshed.cards.find(c => c.label === "Autosave"), card1 = refreshed.cards.find(c => c.label === "Slot 1"), card2 = refreshed.cards.find(c => c.label === "Slot 2");
    assert.ok(cardA && /First Tabber/.test(cardA.text) && cardA.loadDisabled === false, "autosave card shows tab 1 label and is loadable");
    assert.ok(card1 && /First Tabber/.test(card1.text) && card1.loadDisabled === false, "slot 1 card shows tab 1 label and is loadable");
    assert.ok(card2 && /Empty/.test(card2.text), "slot 2 card is empty");
    out.results.archiveRefresh = { metas: { A: refreshed.metas.A.nm, "1": refreshed.metas["1"].nm, "2": refreshed.metas["2"] }, cards: refreshed.cards.map(c => c.label + ": " + c.text) };

    // Tab 2: second fixed-seed career. Its first quarter autosave must conflict, not overwrite tab 1's autosave.
    await startCareer(p2, CFG2); await advance(p2, 1);
    const tab2Q1 = await p2.evaluate(() => ({ q: G.n.q, name: G.me.nm, r: R, text: saveText(), errA: SB.errors.A || "", svfail: SVFAIL, svwarn: SVWARN, metaA: SB.metas.A && SB.metas.A.nm }));
    const recAafterConflict = await p2.evaluate(() => __rawGet("A"));
    assert.equal(tab2Q1.q, 1, "tab 2 live career advanced");
    assert.match(tab2Q1.errA, /another tab/i, "tab 2 autosave reports cross-tab conflict");
    assert.match(tab2Q1.svfail, /another tab/i, "tab 2 autosave failure notice names the conflict");
    assert.equal(tab2Q1.svwarn, 1);
    assert.deepEqual(recAafterConflict, recA1, "tab 1 autosave record is byte-identical after tab 2 conflict");
    assert.equal(tab2Q1.metaA, CFG1.nm, "tab 2 archive label refreshed to tab 1's committed autosave");
    assert.notEqual(tab2Q1.text, tab1Q1.text);
    out.results.autosaveConflict = { refused: /another tab/i.test(tab2Q1.errA), notice: tab2Q1.errA, previousRecordPreserved: JSON.stringify(recAafterConflict) === JSON.stringify(recA1), refreshedLabel: tab2Q1.metaA, liveQuarter: tab2Q1.q, liveHash: sha(tab2Q1.text) };

    // Tab 2: saving to the same manual slot 1 must conflict and keep tab 1's slot 1 record.
    await openSaveView(p2); await clickSaveHere(p2, "1");
    const slot1Attempt = await p2.evaluate(() => ({ err: SB.errors["1"] || "", meta: SB.metas["1"] && SB.metas["1"].nm, notice: [...document.querySelectorAll(".toast,[role=alert]")].map(x => x.textContent).join(" | "), q: G.n.q, name: G.me.nm }));
    const rec1after = await p2.evaluate(() => __rawGet("1"));
    assert.match(slot1Attempt.err, /another tab/i, "same-slot manual save refused");
    assert.match(slot1Attempt.notice, /another tab/i, "same-slot manual save shows conflict message");
    assert.equal(slot1Attempt.meta, CFG1.nm, "slot 1 label refreshed to tab 1's committed save");
    assert.deepEqual(rec1after, rec1, "tab 1 slot 1 record is byte-identical after tab 2 refused overwrite");
    assert.equal(slot1Attempt.name, CFG2.nm, "tab 2 live career stays open");
    out.results.sameSlotConflict = { refused: /another tab/i.test(slot1Attempt.err), notice: slot1Attempt.err, visibleNotice: slot1Attempt.notice, refreshedLabel: slot1Attempt.meta, slot1Preserved: JSON.stringify(rec1after) === JSON.stringify(rec1), liveCareerKept: slot1Attempt.name === CFG2.nm && slot1Attempt.q === 1 };

    // Tab 2: saving to a different (empty) slot 2 succeeds without changing tab 1's slots.
    await clickSaveHere(p2, "2");
    const rec2 = await p2.evaluate(() => __rawGet("2"));
    const slot2State = await p2.evaluate(() => ({ err: SB.errors["2"], meta: SB.metas["2"] && SB.metas["2"].nm, notice: [...document.querySelectorAll(".toast,[role=alert]")].map(x => x.textContent).join(" | "), q: G.n.q }));
    assert.ok(rec2, "slot 2 committed");
    assert.equal(rec2.revision, 1); assert.equal(rec2.meta.nm, CFG2.nm); assert.equal(rec2.text, tab2Q1.text, "slot 2 stores tab 2's exact snapshot");
    assert.equal(slot2State.err, undefined, "slot 2 has no error");
    assert.equal(slot2State.meta, CFG2.nm);
    const recAAfterSlot2 = await p2.evaluate(() => __rawGet("A")), rec1AfterSlot2 = await p2.evaluate(() => __rawGet("1"));
    assert.deepEqual(recAAfterSlot2, recA1, "autosave untouched by tab 2 slot 2 save");
    assert.deepEqual(rec1AfterSlot2, rec1, "slot 1 untouched by tab 2 slot 2 save");
    out.results.differentSlotSave = { slot2Revision: rec2.revision, slot2Name: rec2.meta.nm, slot2Hash: sha(rec2.text), matchesLiveTab2: rec2.text === tab2Q1.text, autosavePreserved: JSON.stringify(recAAfterSlot2) === JSON.stringify(recA1), slot1Preserved: JSON.stringify(rec1AfterSlot2) === JSON.stringify(rec1), visibleNotice: slot2State.notice };

    // Tab 2 reload: archive lists all three saves; Continue loads tab 2's newer slot 2 byte-exactly.
    const tab2Reload = await reloadAndContinue(p2);
    assert.deepEqual(tab2Reload.menu.labels.map(x => x[1] && x[1].nm), [CFG1.nm, CFG1.nm, CFG2.nm, null], "reloaded tab 2 labels");
    assert.equal(tab2Reload.after.q, 1); assert.equal(tab2Reload.after.name, CFG2.nm);
    assert.equal(tab2Reload.after.text, rec2.text, "Continue after reload loads slot 2 exactly");
    assert.equal(tab2Reload.after.r, JSON.parse(rec2.text).R, "Continue restores exact RNG state");
    const recAAfterTab2Continue = await p2.evaluate(() => __rawGet("A"));
    assert.deepEqual(recAAfterTab2Continue, recA1, "tab 2 Continue does not alter autosave");
    out.results.tab2ReloadContinue = { menuLabels: tab2Reload.menu.labels.map(x => [x[0], x[1] && x[1].nm]), continueButton: tab2Reload.menu.continueBtn, loaded: { q: tab2Reload.after.q, name: tab2Reload.after.name, exact: tab2Reload.after.text === rec2.text, rng: tab2Reload.after.r === JSON.parse(rec2.text).R } };

    // Tab 1: slot 2 is now another tab's save. Saving there must conflict; a different slot 3 succeeds.
    await openSaveView(p1); await clickSaveHere(p1, "2");
    const tab1Conflict = await p1.evaluate(() => ({ err: SB.errors["2"] || "", meta: SB.metas["2"] && SB.metas["2"].nm, notice: [...document.querySelectorAll(".toast,[role=alert]")].map(x => x.textContent).join(" | ") }));
    const rec2AfterTab1 = await p1.evaluate(() => __rawGet("2"));
    assert.match(tab1Conflict.err, /another tab/i, "tab 1 overwrite of tab 2 slot 2 refused");
    assert.equal(tab1Conflict.meta, CFG2.nm, "tab 1 label refreshed to tab 2's slot 2");
    assert.deepEqual(rec2AfterTab1, rec2, "tab 2 slot 2 record is byte-identical after tab 1 refused overwrite");
    out.results.reverseConflict = { refused: /another tab/i.test(tab1Conflict.err), notice: tab1Conflict.err, refreshedLabel: tab1Conflict.meta, slot2Preserved: JSON.stringify(rec2AfterTab1) === JSON.stringify(rec2) };

    await clickSaveHere(p1, "3");
    const rec3 = await p1.evaluate(() => __rawGet("3"));
    const slot3State = await p1.evaluate(() => ({ err: SB.errors["3"], meta: SB.metas["3"] && SB.metas["3"].nm, notice: [...document.querySelectorAll(".toast,[role=alert]")].map(x => x.textContent).join(" | "), text: saveText() }));
    assert.ok(rec3, "slot 3 committed");
    assert.equal(rec3.revision, 1); assert.equal(rec3.meta.nm, CFG1.nm); assert.equal(rec3.text, slot3State.text, "slot 3 stores tab 1's exact snapshot");
    assert.equal(slot3State.err, undefined);
    const rec1AfterSlot3 = await p1.evaluate(() => __rawGet("1"));
    assert.deepEqual(rec1AfterSlot3, rec1, "slot 1 untouched by tab 1 slot 3 save");
    out.results.tab1DifferentSlotSave = { slot3Revision: rec3.revision, slot3Name: rec3.meta.nm, slot3Hash: sha(rec3.text), matchesLiveTab1: rec3.text === slot3State.text, slot1Preserved: JSON.stringify(rec1AfterSlot3) === JSON.stringify(rec1), visibleNotice: slot3State.notice };

    // Tab 1 reload: Continue loads its newer slot 3 byte-exactly; tab 2's slot 2 stays intact.
    const tab1Reload = await reloadAndContinue(p1);
    assert.equal(tab1Reload.after.q, 1); assert.equal(tab1Reload.after.name, CFG1.nm);
    assert.equal(tab1Reload.after.text, rec3.text, "Continue after reload loads tab 1 slot 3 exactly");
    assert.equal(tab1Reload.after.r, JSON.parse(rec3.text).R);
    const finalRecords = { A: await p1.evaluate(() => __rawGet("A")), "1": await p1.evaluate(() => __rawGet("1")), "2": await p1.evaluate(() => __rawGet("2")), "3": await p1.evaluate(() => __rawGet("3")) };
    assert.deepEqual(finalRecords.A, recA1); assert.deepEqual(finalRecords["1"], rec1); assert.deepEqual(finalRecords["2"], rec2); assert.deepEqual(finalRecords["3"], rec3);
    out.results.tab1ReloadContinue = { menuLabels: tab1Reload.menu.labels.map(x => [x[0], x[1] && x[1].nm]), continueButton: tab1Reload.menu.continueBtn, loaded: { q: tab1Reload.after.q, name: tab1Reload.after.name, exact: tab1Reload.after.text === rec3.text, rng: tab1Reload.after.r === JSON.parse(rec3.text).R } };
    out.results.finalRecords = Object.fromEntries(Object.entries(finalRecords).map(([k, r]) => [k, { revision: r.revision, name: r.meta && r.meta.nm, hash: sha(r.text) }]));
    out.results.errors = errors;
    assert.equal(errors.length, 0, "no page errors: " + errors.join(" | "));
    out.ok = true;
  } catch (e) {
    out.ok = false; out.error = String(e && e.stack || e);
    process.stderr.write("FAIL " + out.error + "\n");
  } finally {
    if (ctx) await ctx.close();
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch (e) { }
    await stopDesktop(server);
  }
  if (OUT) { fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true }); fs.writeFileSync(path.resolve(OUT), JSON.stringify(out, null, 2) + "\n"); }
  console.log(JSON.stringify({ ok: out.ok, error: out.error, results: out.results }, null, 2));
  if (!out.ok) process.exitCode = 1;
})().catch(e => { console.error(e.stack || e); process.exitCode = 2; });
